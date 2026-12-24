// Mirrors the legacy WYSID flow: export HTML+shortcodes → `dynamics/replaceDummy` → isolated iframe.
import React, { useEffect, useState } from 'react';
import { renderToStaticMarkup as baseRenderToStaticMarkup } from 'react-dom/server';
import { Box, CircularProgress, Typography } from '@mui/material';

import Reader, { TReaderDocument } from '../../editor/Reader/core';
import { useDocument, useGlobalStyles } from '../../documents/editor/EditorContext';
import { generateStylesheet } from '../../documents/editor/globalStylesTypes';
import { usePhpConfig } from '../../PhpConfigContext';
import { previewBodyHtml } from '../../services/dynamicService';

function renderExportHtml(document: TReaderDocument, globalStyles: ReturnType<typeof useGlobalStyles>): string {
  const css = generateStylesheet(globalStyles);
  return baseRenderToStaticMarkup(
    <html>
      {css && (
        <head>
          <style dangerouslySetInnerHTML={{ __html: css }} />
        </head>
      )}
      <body style={{ margin: 0, padding: 0 }}>
        <Reader document={document} rootBlockId="root" />
      </body>
    </html>
  );
}

export default function PreviewPanel() {
  const document = useDocument();
  const globalStyles = useGlobalStyles();
  const config = usePhpConfig();
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    // Editor/reader docs share the same runtime shape — cross schemas via `unknown` (avoids `any`).
    const rawHtml = renderExportHtml(document as unknown as TReaderDocument, globalStyles);

    previewBodyHtml(config, rawHtml).then((html) => {
      if (cancelled) return;
      setPreviewHtml('<!DOCTYPE html>' + html);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [document, globalStyles, config]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 2 }}>
        <CircularProgress size={32} />
        <Typography variant="body2" color="text.secondary">{t('ACYM_LOADING_PREVIEW')}</Typography>
      </Box>
    );
  }

  return (
    // srcDoc, not doc.write: a remounted iframe gets its content even when the HTML did not change.
    // Sandboxed without scripts: the mail's own HTML must not run with the viewer's session.
    <iframe
      srcDoc={previewHtml ?? ''}
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      style={{ width: '100%', height: '100%', border: 'none' }}
      title={t('ACYM_PREVIEW')}
    />
  );
}
