import React, { CSSProperties } from 'react';
import { z } from 'zod';

import { COLOR_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { getBackgroundStyle } from '../shared';
import { AvailableWidth, VmlBackground } from '../vmlBackground';
import BlockSection from '../BlockSection';

export const BaseContainerPropsSchema = z.object({
  style: z
    .object({
      backgroundColor: COLOR_SCHEMA,
      borderColor: COLOR_SCHEMA,
      borderRadius: z.number().optional().nullable(),
      borderWidth: z.number().optional().nullable(),
      padding: PADDING_SCHEMA,
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      htmlId: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type BaseContainerProps = {
  style?: z.infer<typeof BaseContainerPropsSchema>['style'];
  props?: z.infer<typeof BaseContainerPropsSchema>['props'];
  children?: JSX.Element | JSX.Element[] | null;
};

type BorderStyle = { borderColor?: string | null; borderWidth?: number | null } | null | undefined;

// Width of the border actually drawn, 0 without a color. Documents saved before borderWidth existed keep their 1px border
export function getBorderWidth(style: BorderStyle): number {
  const width = style?.borderWidth ?? 1;
  return style?.borderColor && width > 0 ? width : 0;
}

export function getBorder(style: BorderStyle) {
  const width = getBorderWidth(style);
  return width ? `${width}px solid ${style?.borderColor}` : undefined;
}

export function BaseContainer({ style, props, children }: BaseContainerProps) {
  // Word ne sait pas résoudre une largeur fluide : la shape VML et les blocs imbriqués ont besoin de pixels.
  // Chaque conteneur retranche ses marges et sa bordure, sinon un média pleine largeur déborde du canevas.
  const innerWidth = Math.max(
    React.useContext(AvailableWidth) - (style?.padding?.left ?? 0) - (style?.padding?.right ?? 0) - 2 * getBorderWidth(style),
    1
  );
  const wStyle: CSSProperties = {
    backgroundColor: style?.backgroundColor ?? undefined,
    border: getBorder(style),
    borderRadius: style?.borderRadius ?? undefined,
    padding: getPadding(style?.padding),
    ...getBackgroundStyle(style),
  };
  const htmlId = props?.htmlId || undefined;
  // bgcolor/background en attributs : Word les lit là où il ignore le CSS (même repli que les
  // colonnes), et embedImages() embarque l'image de fond par la même occasion.
  const outlookAttrs = {
    bgcolor: style?.backgroundColor ?? undefined,
    background: style?.backgroundImage ?? undefined,
  };
  if (!children) {
    return <BlockSection id={htmlId} style={wStyle} attrs={outlookAttrs} />;
  }
  // Deux cellules, et la shape entre les deux : enveloppée dans une table, la shape se replie en bande sous
  // le contenu, mais Word la gère comme contenu d'une cellule. La cellule externe, sans marge, couvre le bloc
  // entier ; l'interne porte la marge dans la textbox, pour que l'image passe aussi derrière elle.
  const {padding, ...frameStyle} = wStyle;
  return (
    <BlockSection id={htmlId} style={frameStyle} attrs={outlookAttrs}>
      <VmlBackground source={style} color={style?.backgroundColor}>
        <AvailableWidth.Provider value={innerWidth}>
          <BlockSection style={{padding}}>{children}</BlockSection>
        </AvailableWidth.Provider>
      </VmlBackground>
    </BlockSection>
  );
}
