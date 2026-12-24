import React from 'react';
import { z } from 'zod';

export const SpacerPropsSchema = z.object({
  props: z
    .object({
      height: z.number().gte(0).optional().nullish(),
    })
    .optional()
    .nullable(),
});

export type SpacerProps = z.infer<typeof SpacerPropsSchema>;

export const SpacerPropsDefaults = {
  height: 16,
};

export function Spacer({ props }: SpacerProps) {
  const height = props?.height ?? SpacerPropsDefaults.height;
  // Outlook's Word engine collapses empty divs; a td with a `height` attribute is the one spacer
  // every client honors. The nbsp keeps old Gmail from collapsing the cell, font-size/line-height 0
  // (with mso-line-height-rule for Word) keep it from adding height of its own.
  return (
    <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" border={0} style={{ borderCollapse: 'collapse' }}>
      <tbody>
        <tr>
          <td height={height} style={{ height: `${height}px`, fontSize: 0, lineHeight: 0, msoLineHeightRule: 'exactly' } as React.CSSProperties}>
            {'\u00A0'}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
