import React, { CSSProperties } from 'react';
import { z } from 'zod';
import { COLOR_SCHEMA, FONT_FAMILY_SCHEMA, PADDING_SCHEMA, zBackground } from '../../../documents/blocks/helpers/zod';
import { stripDTextSpansRegex, handleDTextRemoveClick, ensureDTextBoundaries } from '../../../utils/dtext';
import { getRichTextBaseStyles, syncEditableHtml } from '../shared';
import BlockSection from '../BlockSection';

export const TextPropsSchema = z.object({
  style: z
    .object({
      color: COLOR_SCHEMA,
      backgroundColor: COLOR_SCHEMA,
      ...zBackground(),
      fontSize: z.number().gte(0).optional().nullable(),
      fontFamily: FONT_FAMILY_SCHEMA,
      fontWeight: z.enum(['bold', 'normal']).optional().nullable(),
      fontStyle: z.enum(['normal', 'italic']).optional().nullable(),
      textAlign: z.enum(['left', 'center', 'right', 'justify']).optional().nullable(),
      padding: PADDING_SCHEMA,
      lineHeight: z.number().min(0.5).max(3).optional().nullable(),
      letterSpacing: z.number().min(-2).max(10).optional().nullable(),
      textDecoration: z.enum(['none', 'underline', 'line-through']).optional().nullable(),
      textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional().nullable(),
      textIndent: z.number().min(0).max(160).optional().nullable(),
      // Like TinyMCE's ltr / rtl buttons in WYSID, set on the block
      direction: z.enum(['ltr', 'rtl']).optional().nullable(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      text: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type TextProps = z.infer<typeof TextPropsSchema>;

export const TextPropsDefaults = {
  text: '',
};

// editable=true → editor mode (globals via CSS cascade, inline = overrides).
// editable=false → reader/export mode (globals baked inline for email-client compat).
export function getTextBlockStyle(style: TextProps['style'], editable?: boolean): CSSProperties {
  return {
    ...getRichTextBaseStyles(style, editable ? undefined : 'p'),
    textDecoration: style?.textDecoration ?? undefined,
  };
}

type TextComponentProps = TextProps & {
  editable?: boolean;
  editableRef?: React.RefObject<HTMLDivElement | null>;
  onBlur?: () => void;
};

export function Text({ style, props, editable, editableRef, onBlur }: TextComponentProps) {
  const wStyle = getTextBlockStyle(style, editable);
  const text = props?.text ?? TextPropsDefaults.text;

  if (editable) {
    return (
      <div
        className="acym-text-block"
        ref={(el) => {
          if (editableRef && 'current' in editableRef) {
            (editableRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
          }
          if (el) syncEditableHtml(el, text, ensureDTextBoundaries);
        }}
        contentEditable
        suppressContentEditableWarning
        style={{ ...wStyle, outline: 'none', minHeight: '1em', cursor: 'text' }}
        onBlur={onBlur}
        onClick={(e) => handleDTextRemoveClick(e)}
        onInput={(e) => ensureDTextBoundaries(e.currentTarget)}
      />
    );
  }

  if (!text) return <BlockSection style={wStyle} />;
  const exportHtml = stripDTextSpansRegex(text);
  // The attribute too: some clients ignore the CSS direction
  return <BlockSection style={wStyle} html={exportHtml} attrs={{ dir: style?.direction ?? undefined }} />;
}
