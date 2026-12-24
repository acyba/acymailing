import React, { CSSProperties } from 'react';
import { z } from 'zod';
import { resolveFontFamily } from '../../../documents/blocks/helpers/fontFamily';
import { COLOR_SCHEMA, FONT_FAMILY_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { stripDTextSpansRegex } from '../../../utils/dtext';
import { getBackgroundStyle } from '../shared';
import BlockSection from '../BlockSection';
import { repairHtml } from '../../../utils/repairHtml';

export const HtmlPropsSchema = z.object({
  style: z
    .object({
      color: COLOR_SCHEMA,
      backgroundColor: COLOR_SCHEMA,
      fontFamily: FONT_FAMILY_SCHEMA,
      fontSize: z.number().min(0).optional().nullable(),
      textAlign: z.enum(['left', 'right', 'center']).optional().nullable(),
      padding: PADDING_SCHEMA,
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      contents: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type HtmlProps = z.infer<typeof HtmlPropsSchema>;

export function Html({ style, props }: HtmlProps) {
  const children = props?.contents;
  const cssStyle: CSSProperties = {
    color: style?.color ?? undefined,
    backgroundColor: style?.backgroundColor ?? undefined,
    fontFamily: resolveFontFamily(style?.fontFamily),
    fontSize: style?.fontSize ?? undefined,
    textAlign: style?.textAlign ?? undefined,
    padding: getPadding(style?.padding),
    ...getBackgroundStyle(style),
  };
  if (!children) {
    return <BlockSection style={cssStyle} />;
  }
  // A WYSID conversion can drop a dynamic text in here: without the strip its editing span and its
  // remove button would be sent with the email.
  // repairHtml: safety net for broken HTML that reached the document without the panel (WYSID conversion)
  return <BlockSection style={cssStyle} html={repairHtml(stripDTextSpansRegex(children))} />;
}
