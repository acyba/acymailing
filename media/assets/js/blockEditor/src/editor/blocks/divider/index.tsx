import React, { CSSProperties } from 'react';
import { z } from 'zod';
import { COLOR_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { getBackgroundStyle } from '../shared';
import BlockSection from '../BlockSection';

export const LINE_STYLE_SCHEMA = z.enum(['solid', 'dotted', 'dashed', 'double']).optional().nullable();

export const DividerPropsSchema = z.object({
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
      lineColor: COLOR_SCHEMA,
      lineHeight: z.number().optional().nullable(),
      lineStyle: LINE_STYLE_SCHEMA,
      lineWidth: z.number().min(0).max(100).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type DividerProps = z.infer<typeof DividerPropsSchema>;

export const DividerPropsDefaults = {
  lineHeight: 1,
  lineColor: '#333333',
  lineStyle: 'solid',
  lineWidth: 100,
} as const;

export function Divider({ style, props }: DividerProps) {
  const st: CSSProperties = {
    padding: getPadding(style?.padding),
    backgroundColor: style?.backgroundColor ?? undefined,
    ...getBackgroundStyle(style),
  };
  const borderTopWidth = props?.lineHeight ?? DividerPropsDefaults.lineHeight;
  const borderTopColor = props?.lineColor ?? DividerPropsDefaults.lineColor;
  const lineStyle = props?.lineStyle ?? DividerPropsDefaults.lineStyle;
  const lineWidth = props?.lineWidth ?? DividerPropsDefaults.lineWidth;
  // Outlook's Word engine imposes its own margins on <hr>; a border-top on a td is the divider
  // every client draws the same way. The nbsp/zero-font dance is the same as the Spacer's.
  return (
    <BlockSection style={st}>
      <table
        role="presentation"
        align="center"
        width={`${lineWidth}%`}
        cellPadding="0"
        cellSpacing="0"
        border={0}
        style={{ width: `${lineWidth}%`, margin: '0 auto', borderCollapse: 'collapse' }}
      >
        <tbody>
          <tr>
            <td
              style={
                {
                  borderTop: `${borderTopWidth}px ${lineStyle} ${borderTopColor}`,
                  fontSize: 0,
                  lineHeight: 0,
                  msoLineHeightRule: 'exactly',
                } as CSSProperties
              }
            >
              {'\u00A0'}
            </td>
          </tr>
        </tbody>
      </table>
    </BlockSection>
  );
}
