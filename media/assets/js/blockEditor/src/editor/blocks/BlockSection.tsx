import React, { CSSProperties } from 'react';

// Le moteur Word ignore le `padding` d'un <div> : le contenu se colle aux bords du canvas et un fond VML
// calculé sur la largeur utile se retrouve plus étroit que son bloc. Il ne respecte les marges internes
// que d'une cellule de tableau (d'où les tableaux imbriqués de WYSID) : chaque bloc pose donc ses marges ici.
type TBlockSectionProps = {
  // Styles du bloc (marges, fond, alignement…) : ils vont sur le td, et les enfants en héritent.
  style?: CSSProperties;
  id?: string;
  className?: string;
  // bgcolor / background : attributs hors typings React, que Word lit quand il ignore le CSS.
  attrs?: Record<string, string | undefined>;
  // Contenu HTML brut (blocs Text et Html), posé sur le td pour ne pas ajouter d'élément parasite.
  html?: string;
  children?: React.ReactNode;
};

export default function BlockSection({ style, id, className, attrs, html, children }: TBlockSectionProps) {
  const cell = html !== undefined ? { dangerouslySetInnerHTML: { __html: html } } : { children };
  return (
    <table
      id={id}
      className={className}
      role="presentation"
      width="100%"
      cellPadding="0"
      cellSpacing="0"
      border={0}
      // A collapsed table ignores border-radius on its cells: rounded blocks need `separate` (cellSpacing=0 keeps it gapless)
      style={{ width: '100%', borderCollapse: style?.borderRadius ? 'separate' : 'collapse' }}
    >
      <tbody>
        <tr>
          <td style={style} {...attrs} {...cell} />
        </tr>
      </tbody>
    </table>
  );
}
