import React from 'react';

import { EMAIL_CANVAS_WIDTH } from '../../documents/editor/emailDefaults';

type TVmlSource = {
  backgroundImage?: string | null;
  backgroundRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y' | null;
};

// `>` too: the VML sits in a conditional comment, which a `-->` in the URL would close
const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const VML_CLOSE = '<!--[if gte mso 9]></v:textbox></v:rect><![endif]-->';

// react-dom/server n'émet un commentaire conditionnel qu'à travers un élément hôte, et ce <span> est
// mortel ici : Word referme le <v:rect>/<v:textbox> encore ouverts sur le </span> et la shape tombe
// vide. Le marqueur est remplacé par le commentaire brut dans renderToStaticMarkup.
export const MSO_RAW_ATTR = 'data-acym-mso';

export function MsoRaw({ html }: { html: string }) {
  return <span {...{ [MSO_RAW_ATTR]: html }} />;
}

type TVmlBackgroundProps = {
  source: TVmlSource | null | undefined;
  // Painted by v:fill while the image loads (and under a transparent one).
  color?: string | null;
  children: React.ReactNode;
};

// Outlook's Word engine ignores CSS background images: the only thing it draws behind content is a
// VML rect, as in WYSID's editor_wysid/outlook.js ::setBackgroundOutlook (mso-fit-shape-to-text grows
// the rect with its content). Inside `[if gte mso 9]` comments, so every other client sees nothing.
// embedImages() scans the raw body for `(src|background)=`, comments included, so the v:fill src also
// makes « embed images » cover background images.
// Word n'imbrique pas les shapes : un v:rect dans la textbox d'un autre ne sait plus calculer sa hauteur
// et se peint par-dessus le contenu. Une seule profondeur, donc : le conteneur le plus extérieur qui a une
// image de fond l'emporte, ceux qu'il contient n'en émettent pas.
const InsideVmlShape = React.createContext(false);

// Largeur utile du conteneur courant, en pixels. Word n'a pas de mise en page fluide : une shape en
// `mso-width-percent:1000` prend toute la page et étire le mail entier. La grille étant fixe, la largeur
// se calcule : chaque conteneur retranche ses propres marges et transmet le reste.
export const AvailableWidth = React.createContext(EMAIL_CANVAS_WIDTH);

export function VmlBackground({ source, color, children }: TVmlBackgroundProps) {
  const url = source?.backgroundImage;
  const nested = React.useContext(InsideVmlShape);
  const widthPx = React.useContext(AvailableWidth);
  if (!url || nested) {
    return <>{children}</>;
  }

  const sizing = `width:${Math.max(widthPx, 1)}px;`;
  const repeat = source?.backgroundRepeat;
  const fillType = repeat && repeat !== 'no-repeat' ? 'tile' : 'frame';
  const fillColor = color ? ` color="${escapeAttr(color)}"` : '';
  const open =
    `<!--[if gte mso 9]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="${sizing}">` +
    `<v:fill type="${fillType}" src="${escapeAttr(url)}"${fillColor} />` +
    '<v:textbox style="mso-fit-shape-to-text:true" inset="0,0,0,0"><![endif]-->';

  return (
    <InsideVmlShape.Provider value={true}>
      <MsoRaw html={open} />
      {children}
      <MsoRaw html={VML_CLOSE} />
    </InsideVmlShape.Provider>
  );
}
