import React, { CSSProperties } from 'react';
import { z } from 'zod';
import {
  COLOR_SCHEMA,
  FONT_FAMILY_SCHEMA,
  PADDING_SCHEMA,
  getPadding,
  zBackground,
  zFontWeight,
  zTextAlign,
} from '../../../documents/blocks/helpers/zod';
import { getFontFamily } from '../../../documents/blocks/helpers/fontFamily';
import { getBackgroundStyle } from '../shared';
import BlockSection from '../BlockSection';

export const MenuLinkSchema = z.object({
  text: z.string(),
  url: z.string().optional().nullable(),
});

export const MenuPropsSchema = z.object({
  style: z
    .object({
      backgroundColor: COLOR_SCHEMA,
      padding: PADDING_SCHEMA,
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      links: z.array(MenuLinkSchema).optional().nullable(),
      layout: z.enum(['horizontal', 'vertical']).optional().nullable(),
      separator: z.string().optional().nullable(),
      gap: z.number().optional().nullable(),
      linkColor: COLOR_SCHEMA,
      fontFamily: FONT_FAMILY_SCHEMA,
      fontSize: z.number().optional().nullable(),
      fontWeight: zFontWeight().optional().nullable(),
      textAlign: zTextAlign().optional().nullable(),
      underline: z.boolean().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type MenuProps = z.infer<typeof MenuPropsSchema>;
export type MenuLink = z.infer<typeof MenuLinkSchema>;

export const MenuPropsDefaults = {
  links: [{ text: 'Home', url: '' }] as MenuLink[],
  layout: 'horizontal',
  separator: '',
  gap: 12,
  linkColor: '#333333',
  fontSize: 14,
  fontWeight: 'normal',
  textAlign: 'center',
  underline: false,
} as const;

export function Menu({ style, props }: MenuProps) {
  const links = (props?.links ?? MenuPropsDefaults.links).filter((link) => link.text !== '');
  const layout = props?.layout ?? MenuPropsDefaults.layout;
  const separator = props?.separator ?? MenuPropsDefaults.separator;
  const gap = props?.gap ?? MenuPropsDefaults.gap;
  const textAlign = props?.textAlign ?? MenuPropsDefaults.textAlign;

  const sectionStyle: CSSProperties = {
    padding: getPadding(style?.padding),
    backgroundColor: style?.backgroundColor ?? undefined,
    ...getBackgroundStyle(style),
  };

  const linkStyle: CSSProperties = {
    color: props?.linkColor ?? MenuPropsDefaults.linkColor,
    fontFamily: getFontFamily(props?.fontFamily),
    fontSize: `${props?.fontSize ?? MenuPropsDefaults.fontSize}px`,
    fontWeight: props?.fontWeight ?? MenuPropsDefaults.fontWeight,
    textDecoration: (props?.underline ?? MenuPropsDefaults.underline) ? 'underline' : 'none',
  };

  if (links.length === 0) {
    return <BlockSection style={sectionStyle} />;
  }

  // One cell per entry rather than inline-block links: Word lays tables out, not inline boxes.
  // A horizontal menu keeps its entries on one row, a vertical one gets a row each.
  const cells = links.map((link, index) => {
    const spacing = layout === 'horizontal'
      ? { paddingLeft: index === 0 ? 0 : gap / 2, paddingRight: index === links.length - 1 ? 0 : gap / 2 }
      : { paddingTop: index === 0 ? 0 : gap / 2, paddingBottom: index === links.length - 1 ? 0 : gap / 2 };

    return (
      <td key={index} align={textAlign} style={{ ...spacing, textAlign }}>
        <a href={link.url || '#'} target="_blank" rel="noopener noreferrer" style={linkStyle}>
          {link.text}
        </a>
      </td>
    );
  });

  const separatorCell = (index: number) => (
    <td key={`sep-${index}`} style={{ ...linkStyle, textDecoration: 'none' }}>
      {separator}
    </td>
  );

  const horizontalCells: JSX.Element[] = [];
  cells.forEach((cell, index) => {
    if (index > 0 && separator !== '') {
      horizontalCells.push(separatorCell(index));
    }
    horizontalCells.push(cell);
  });

  return (
    <BlockSection style={sectionStyle}>
      <table
        role="presentation"
        align={textAlign === 'center' ? 'center' : undefined}
        cellPadding="0"
        cellSpacing="0"
        border={0}
        style={{ borderCollapse: 'collapse', margin: textAlign === 'center' ? '0 auto' : undefined }}
      >
        <tbody>
          {layout === 'horizontal' ? (
            <tr>{horizontalCells}</tr>
          ) : (
            cells.map((cell, index) => <tr key={index}>{cell}</tr>)
          )}
        </tbody>
      </table>
    </BlockSection>
  );
}
