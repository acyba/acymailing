import React from 'react';

import { ReaderBlock } from '../../Reader/core';
import { getFontFamily } from '../../../documents/blocks/helpers/fontFamily';
import { EMAIL_CANVAS_WIDTH, EMAIL_LAYOUT_DEFAULTS } from '../../../documents/editor/emailDefaults';
import { getBackgroundStyle } from '../shared';
import { EmailLayoutProps } from '../../../documents/blocks/EmailLayout/EmailLayoutPropsSchema';

// Maps the layout's `backdrop*` fields onto the CSS background shorthand pieces.
export function getBackdropStyle(props: EmailLayoutProps) {
  return getBackgroundStyle({
    backgroundImage: props.backdropImage,
    backgroundSize: props.backdropSize,
    backgroundRepeat: props.backdropRepeat,
    backgroundPosition: props.backdropPosition,
  });
}

// Maps the layout's `background*` (580px canvas) fields onto the CSS background shorthand pieces.
export function getCanvasStyle(props: EmailLayoutProps) {
  return getBackgroundStyle({
    backgroundImage: props.backgroundImage,
    backgroundSize: props.backgroundSize,
    backgroundRepeat: props.backgroundRepeat,
    backgroundPosition: props.backgroundPosition,
  });
}

function getBorder({ borderColor }: EmailLayoutProps) {
  if (!borderColor) {
    return undefined;
  }
  return `1px solid ${borderColor}`;
}

export default function EmailLayoutReader(props: EmailLayoutProps) {
  const childrenIds = props.childrenIds ?? [];
  const backdropColor = props.backdropColor ?? EMAIL_LAYOUT_DEFAULTS.backdropColor;
  // The legacy `background` attribute is not in React's table typings; the spread is the same
  // dodge the column tds use for `bgcolor`. Old clients read the attribute, and embedImages()'s
  // `(src|background)=` regex embeds the file when « embed images » is on.
  const backdropAttr = { background: props.backdropImage ?? undefined };
  const canvasAttr = { background: props.backgroundImage ?? undefined };
  return (
    // Outlook's Word engine does not paint a background on a full-width <div>: the backdrop has to
    // be a table carrying a `bgcolor` attribute. The text/font defaults sit on the td so the children
    // inherit them. EmailLayoutEditor keeps a clickable <div>: the editor canvas only renders in a browser.
    <table
      className="acym-email-wrapper"
      align="center"
      width="100%"
      bgcolor={backdropColor}
      {...backdropAttr}
      role="presentation"
      cellSpacing="0"
      cellPadding="0"
      border={0}
      style={{
        backgroundColor: backdropColor,
        ...getBackdropStyle(props),
        minHeight: '100%',
        width: '100%',
      }}
    >
      <tbody>
        <tr>
          <td
            // Carries the « Marges du contenu » (generateStylesheet) — on the backdrop, as WYSID
            // does on .acym__wysid__template__content, so the margin takes the backdrop colour.
            className="acym-email-backdrop"
            style={{
              color: props.textColor ?? EMAIL_LAYOUT_DEFAULTS.textColor,
              fontFamily: getFontFamily(props.fontFamily),
              fontSize: '16px',
              fontWeight: '400',
              letterSpacing: '0.15008px',
              lineHeight: '1.5',
            }}
          >
      {/* Pas de v:rect sur le backdrop ni sur le canvas : une shape Word qui enveloppe tout le mail ne
          sait pas calculer sa hauteur et se peint par-dessus le contenu. Word garde donc le `bgcolor` ;
          l'image reste servie par le CSS, et `background=` la fait embarquer par embedImages(). */}
      <table
        // Les règles qui visent le canvas (`[if mso]` de MailerHelper, @media de generateStylesheet())
        // passent par l'*id* : HtmlPruner supprime la classe `acym-email-canvas` après inlining. Même
        // astuce que WYSID avec #acym__wysid__template.
        id="acym-email-canvas"
        className="acym-email-canvas"
        align="center"
        // La largeur en attribut HTML : seule forme que Word n'ignore pas (il ignore `max-width`).
        // generateStylesheet() rend la fluidité sous le point de rupture.
        width={EMAIL_CANVAS_WIDTH}
        bgcolor={props.canvasColor ?? EMAIL_LAYOUT_DEFAULTS.canvasColor}
        {...canvasAttr}
        style={{
          margin: '0 auto',
          maxWidth: `${EMAIL_CANVAS_WIDTH}px`,
          backgroundColor: props.canvasColor ?? EMAIL_LAYOUT_DEFAULTS.canvasColor,
          borderRadius: props.borderRadius ?? undefined,
          border: getBorder(props),
          ...getCanvasStyle(props),
        }}
        role="presentation"
        cellSpacing="0"
        cellPadding="0"
        border={0}
      >
              <tbody>
                <tr style={{ width: '100%' }}>
                  <td>
                    {childrenIds.map((childId) => (
                      <ReaderBlock key={childId} id={childId} />
                    ))}
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
