import React, { useState } from 'react';

import { Button, Portal, Snackbar } from '@mui/material';

import { usePhpConfig } from '../PhpConfigContext';
import { useShadowRoot } from '../ShadowRootContext';
import { resetDocument } from '../documents/editor/EditorContext';
import { TEditorConfiguration } from '../documents/editor/core';
import { canonicalizeStoredDocument, deserializeDocument, serializeDocument } from '../documents/editor/schema';
import { autoSaveDocument } from '../services/autosaveService';
import { getAutosaveLanguage } from '../services/hostVersions';

// Editor lives in a Shadow DOM, so `document` resolves to the shadow root; use window.document
// to reach the host-page hidden inputs seeded by PHP.
const globalDocument = window.document;

type RecoverableDraft = { document: TEditorConfiguration };

// Offered only when the draft (mail.autosave) is a valid document AND differs from the last save (#acym_opened_email),
// compared canonicalized so a legacy bare record does not look different from an equal enveloped one.
function readRecoverableDraft(): RecoverableDraft | null {
  const autosaveInput = globalDocument.getElementById('editor_autosave_content') as HTMLInputElement | null;
  const raw = autosaveInput?.value?.trim();
  if (!raw) return null;

  const draftDocument = deserializeDocument(raw);
  if (!draftDocument || !draftDocument.root) return null;

  const openedInput = globalDocument.getElementById('acym_opened_email') as HTMLInputElement | null;
  const lastSaved = openedInput?.value?.trim();
  const lastSavedCanonical = lastSaved ? canonicalizeStoredDocument(lastSaved) : null;
  if (lastSavedCanonical !== null && serializeDocument(draftDocument) === lastSavedCanonical) return null;

  return { document: draftDocument };
}

function getLiveMailId(fallback: number): number {
  const el = globalDocument.getElementById('mail_id') as HTMLInputElement | null;
  const value = el ? parseInt(el.value || '0', 10) : 0;
  return value || fallback;
}

export default function AutoSaveRecovery() {
  const config = usePhpConfig();
  const containerElement = useShadowRoot();
  const [draft] = useState(readRecoverableDraft);
  const [open, setOpen] = useState(draft !== null);

  if (!draft) return null;

  const handleRestore = () => {
    resetDocument(draft.document);
    setOpen(false);
  };

  const handleDiscard = () => {
    const mailId = getLiveMailId(config.mailId);
    const language = getAutosaveLanguage();
    if (mailId && language !== null) autoSaveDocument(config, mailId, '', language).catch(() => {});
    setOpen(false);
  };

  return (
    <Portal container={containerElement}>
      <Snackbar
        open={open}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        message={t('ACYM_AUTOSAVE_USE')}
        action={
          <>
            <Button color="inherit" size="small" onClick={handleDiscard}>
              {t('ACYM_DISCARD')}
            </Button>
            <Button color="primary" size="small" variant="contained" onClick={handleRestore}>
              {t('ACYM_RESTORE')}
            </Button>
          </>
        }
      />
    </Portal>
  );
}