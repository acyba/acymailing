import React from 'react';
import { renderToStaticMarkup as baseRenderToStaticMarkup } from 'react-dom/server';

import Reader, { TReaderDocument } from '../Reader/core';
import { PhpConfig, PhpConfigProvider } from '../../PhpConfigContext';
import { TGlobalStyles, generateStylesheet } from '../../documents/editor/globalStylesTypes';
import { MSO_RAW_ATTR } from '../blocks/vmlBackground';

// Les blocs posent les commentaires conditionnels Outlook en marqueurs (`MsoRaw`) : un commentaire
// brut sorti de react-dom/server serait forcément enveloppé dans un élément, et le moteur Word
// referme les shapes VML encore ouvertes sur cette balise fermante. On les rend ici, dans la seule
// passe qui produit le HTML envoyé.
const MSO_RAW_MARKER = new RegExp(`<span ${MSO_RAW_ATTR}="([^"]*)"></span>`, 'g');

// L'inverse exact de l'échappement d'attribut de react-dom/server (`&amp;` en dernier).
const decodeAttribute = (value: string) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

type TOptions = {
  rootBlockId: string;
  globalStyles?: TGlobalStyles;
  // This is a detached `react-dom/server` pass, so the caller's context does not reach the Reader.
  // Pass the config to keep asset URLs absolute (social icons resolve against `mediaUrl`) —
  // relative paths would break once the email leaves the site.
  phpConfig?: PhpConfig | null;
};

export default function renderToStaticMarkup(document: TReaderDocument, { rootBlockId, globalStyles, phpConfig }: TOptions) {
  const css = globalStyles ? generateStylesheet(globalStyles) : '';
  const reader = <Reader document={document} rootBlockId={rootBlockId} />;

  const html =
    '<!DOCTYPE html>' +
    baseRenderToStaticMarkup(
      <html>
        {css && (
          <head>
            <style dangerouslySetInnerHTML={{ __html: css }} />
          </head>
        )}
        <body style={{ margin: 0, padding: 0 }}>
          {phpConfig ? <PhpConfigProvider config={phpConfig}>{reader}</PhpConfigProvider> : reader}
        </body>
      </html>
    );

  return html.replace(MSO_RAW_MARKER, (_match, raw: string) => decodeAttribute(raw));
}

// The HTML one block sends, for "Edit the block's HTML" (WYSID context.php). No <head>: the stylesheet stays global.
// ponytail: widths are computed for a block sitting directly in the canvas, an image inside a column is not narrowed
// to that column, the user edits the HTML anyway.
export function renderBlockMarkup(document: TReaderDocument, blockId: string, phpConfig?: PhpConfig | null): string {
  const reader = <Reader document={document} rootBlockId={blockId} />;
  const html = baseRenderToStaticMarkup(phpConfig ? <PhpConfigProvider config={phpConfig}>{reader}</PhpConfigProvider> : reader);

  return html.replace(MSO_RAW_MARKER, (_match, raw: string) => decodeAttribute(raw));
}
