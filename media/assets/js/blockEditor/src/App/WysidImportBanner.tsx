import React, { useEffect, useState } from 'react';

import { Button, Portal, Snackbar } from '@mui/material';

import { useShadowRoot } from '../ShadowRootContext';
import { getGlobalStyles, resetDocument, setGlobalStyles, useDocument } from '../documents/editor/EditorContext';
import { convertWysidHtmlToBlocks, isWysidHtml } from '../utils/wysid';

// Editor lives in a Shadow DOM, so `document` resolves to the shadow root; use window.document
// to reach the host-page hidden inputs seeded by PHP.
const globalDocument = window.document;

// #editor_content holds mail.body: still WYSID markup, with no blocksJson to hydrate from, when a WYSID mail is
// opened with `type_editor=BlocksEditor` (the "convert to the new editor" entry point).
function readWysidSource(): string | null {
  const bodyInput = globalDocument.getElementById('editor_content') as HTMLInputElement | null;
  const html = bodyInput?.value ?? '';
  return isWysidHtml(html) ? html : null;
}

function conversionWasAskedFor(): boolean {
  return globalDocument.getElementById('acym_editor_container')?.getAttribute('data-acym-convert-wysid') === '1';
}

// autoConvert: the content comes from a WYSID template picked for a multilingual / A/B version — a fresh copy, nothing to
// protect, so it is converted right away instead of offering an empty canvas
export default function WysidImportBanner({ autoConvert = false }: { autoConvert?: boolean }) {
  const containerElement = useShadowRoot();
  const editorDocument = useDocument();
  const [source] = useState(readWysidSource);
  const [dismissed, setDismissed] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  // Offering the conversion once the user has content would silently discard their work; the
  // prompt only stands while the document is still the empty one PHP falls back to.
  const documentIsEmpty = (editorDocument.root?.data as { childrenIds?: string[] } | undefined)?.childrenIds?.length === 0;

  const handleConvert = () => {
    if (!source) return;
    const converted = convertWysidHtmlToBlocks(source);
    setDismissed(true);

    if (!converted || converted.blockCount === 0) {
      setResult(t('ACYM_WYSID_CONVERT_FAILED'));
      return;
    }

    resetDocument(converted.document);

    // Fonts and palette already came from mail.settings when the store was created; only what
    // WYSID keeps as inline CSS on the template cell has to be merged in here.
    if (Object.keys(converted.globalStyles).length > 0) {
      setGlobalStyles({ ...getGlobalStyles(), ...converted.globalStyles });
    }

    setResult(converted.warnings.length > 0 ? t('ACYM_WYSID_CONVERT_PARTIAL') : t('ACYM_WYSID_CONVERT_DONE'));

    if (converted.warnings.length > 0) {
      console.warn('[AcyMailing] WYSID conversion warnings:', converted.warnings);
    }
    if (converted.fallbacks.length > 0) {
      // Printed as a table so the markup that defeated the converter can be pasted into a report.
      console.warn('[AcyMailing] content kept as raw HTML:');
      console.table(converted.fallbacks);
    }
  };

  useEffect(() => {
    if ((autoConvert || conversionWasAskedFor()) && source !== null && documentIsEmpty) handleConvert();
    // Once, on mount: the banner is remounted for each version switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Portal container={containerElement}>
        <Snackbar
          open={source !== null && documentIsEmpty && !dismissed}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          message={t('ACYM_WYSID_CONVERT_PROMPT')}
          action={
            <>
              <Button color="inherit" size="small" onClick={() => setDismissed(true)}>
                {t('ACYM_CANCEL')}
              </Button>
              <Button color="primary" size="small" variant="contained" onClick={handleConvert}>
                {t('ACYM_WYSID_CONVERT')}
              </Button>
            </>
          }
        />
      </Portal>
      <Portal container={containerElement}>
        <Snackbar
          open={result !== null}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          autoHideDuration={5000}
          onClose={() => setResult(null)}
          message={result}
        />
      </Portal>
    </>
  );
}
