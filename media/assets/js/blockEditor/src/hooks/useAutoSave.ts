import { useEffect, useRef } from 'react';
import { create } from 'zustand';

import { usePhpConfig } from '../PhpConfigContext';
import { useDocument } from '../documents/editor/EditorContext';
import { serializeDocument } from '../documents/editor/schema';
import { autoSaveDocument } from '../services/autosaveService';
import { getAutosaveLanguage, getCurrentVersion } from '../services/hostVersions';

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const useAutosaveStatusStore = create<{ status: AutosaveStatus }>(() => ({ status: 'idle' }));

export const useAutosaveStatus = (): AutosaveStatus => useAutosaveStatusStore((s) => s.status);

function setStatus(status: AutosaveStatus): void {
  useAutosaveStatusStore.setState({ status });
}

// Flush ~DEBOUNCE_MS after the last edit; MAX_WAIT_MS caps continuous editing so a long
// uninterrupted session still flushes periodically instead of never.
const DEBOUNCE_MS = 2000;
const MAX_WAIT_MS = 30000;

// Read live: the first save of a new mail writes its id to #mail_id. Only a POSITIVE id names a row: PHP seeds -1
// for a campaign mail not stored yet, which the server refuses (WYSID guards it too, editor_wysid/versioning.js).
function getLiveMailId(fallback: number): number {
  const el = window.document.getElementById('mail_id') as HTMLInputElement | null;
  const value = el ? parseInt(el.value || '0', 10) : 0;
  if (value > 0) return value;
  return fallback > 0 ? fallback : 0;
}

// Drives debounced recovery-draft saves of the document to mail.autosave. Mount once (in
// App). It never touches mail.body, never closes the editor and never refreshes the preview
// — that is the job of a real save, which also nulls mail.autosave server-side.
export default function useAutoSave(): void {
  const editorDocument = useDocument();
  const config = usePhpConfig();

  const latestJson = useRef<string>('');
  const savedJson = useRef<string | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxWaitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialized = useRef(false);
  const openedVersion = useRef(getCurrentVersion());

  useEffect(() => {
    const json = serializeDocument(editorDocument);
    latestJson.current = json;

    // First run is the just-loaded document: it is the baseline, never auto-saved. Same when another
    // multilingual / A/B version was just loaded, or its saved document would overwrite its own draft.
    // ponytail: a draft still pending for the previous version is dropped, its edits were not saved either
    const version = getCurrentVersion();
    if (!initialized.current || version !== openedVersion.current) {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (maxWaitTimer.current) clearTimeout(maxWaitTimer.current);
      debounceTimer.current = null;
      maxWaitTimer.current = null;
      initialized.current = true;
      openedVersion.current = version;
      savedJson.current = json;
      return;
    }

    if (!getLiveMailId(config.mailId)) return; // unsaved new mail → no id to attach the draft to
    if (json === savedJson.current) return;

    const flush = () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (maxWaitTimer.current) clearTimeout(maxWaitTimer.current);
      debounceTimer.current = null;
      maxWaitTimer.current = null;

      const payload = latestJson.current;
      const mailId = getLiveMailId(config.mailId);
      const language = getAutosaveLanguage();
      if (!mailId || language === null || payload === savedJson.current) return;

      savedJson.current = payload;
      setStatus('saving');
      autoSaveDocument(config, mailId, payload, language)
        .then(() => setStatus('saved'))
        .catch((error) => {
          // The status chip only has room for a generic message: the server's real reason
          // (missing id, denied access, DB error) would otherwise be lost entirely.
          console.error('[AcyMailing] Autosave refused:', error, {mailId, documentBytes: payload.length});
          savedJson.current = null; // force a retry on the next edit
          setStatus('error');
        });
    };

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(flush, DEBOUNCE_MS);
    if (!maxWaitTimer.current) maxWaitTimer.current = setTimeout(flush, MAX_WAIT_MS);
  }, [editorDocument, config]);

  useEffect(
    () => () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (maxWaitTimer.current) clearTimeout(maxWaitTimer.current);
    },
    [],
  );
}