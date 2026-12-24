import React, {CSSProperties} from 'react';
import {z} from 'zod';
import { COLOR_SCHEMA, FONT_FAMILY_SCHEMA, PADDING_SCHEMA, zBackground } from '../../../documents/blocks/helpers/zod';
import { stripDTextSpansRegex, handleDTextRemoveClick, ensureDTextBoundaries } from '../../../utils/dtext';
import { getRichTextBaseStyles, syncEditableHtml } from '../shared';
import BlockSection from '../BlockSection';

export const HeadingPropsSchema = z.object({
    props: z
        .object({
            text: z.string().optional().nullable(),
            level: z.enum(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']).optional().nullable(),
        })
        .optional()
        .nullable(),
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
            textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional().nullable(),
            textIndent: z.number().min(0).max(160).optional().nullable(),
            // Like TinyMCE's ltr / rtl buttons in WYSID, set on the block
            direction: z.enum(['ltr', 'rtl']).optional().nullable(),
        })
        .optional()
        .nullable(),
});

export type HeadingProps = z.infer<typeof HeadingPropsSchema>;

export const HeadingPropsDefaults = {
    level: 'h2',
    text: '',
} as const;

type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

// Used only when global styles are missing.
const HEADING_SIZE_FALLBACKS: Record<HeadingLevel, number> = {
    h1: 34, h2: 30, h3: 28, h4: 24, h5: 20, h6: 18,
};

// editable=true → editor mode (globals via CSS, inline = overrides).
// editable=false → reader/export mode (globals baked inline for email-client compat).
function getHeadingStyle(style: HeadingProps['style'], level: HeadingLevel, editable?: boolean): CSSProperties {
    return {
        ...getRichTextBaseStyles(style, editable ? undefined : level, HEADING_SIZE_FALLBACKS[level]),
        margin: 0,
    };
}

type HeadingComponentProps = HeadingProps & {
    editable?: boolean;
    editableRef?: React.RefObject<HTMLElement | null>;
    onBlur?: () => void;
};

export function Heading({props, style, editable, editableRef, onBlur}: HeadingComponentProps) {
    const level = props?.level ?? HeadingPropsDefaults.level;
    const text = props?.text ?? HeadingPropsDefaults.text;
    const Tag = level as HeadingLevel;
    const hStyle = getHeadingStyle(style, level as HeadingLevel, editable);

    if (editable) {
        return (
            <Tag
                ref={(el: HTMLElement | null) => {
                    if (editableRef && 'current' in editableRef) {
                        (editableRef as React.MutableRefObject<HTMLElement | null>).current = el;
                    }
                    if (el) syncEditableHtml(el, text, ensureDTextBoundaries);
                }}
                contentEditable
                suppressContentEditableWarning
                style={{...hStyle, outline: 'none', cursor: 'text'}}
                onBlur={onBlur}
                onClick={(e: React.MouseEvent) => handleDTextRemoveClick(e)}
                onInput={(e: React.FormEvent<HTMLElement>) => ensureDTextBoundaries(e.currentTarget as HTMLElement)}
            />
        );
    }

    // La marge part sur le td (Word ignore celle d'un h1), le reste demeure sur la balise de titre :
    // c'est elle que visent les règles globales h1..h6 qu'Emogrifier inline à l'envoi.
    const {padding, ...headingStyle} = hStyle;
    if (!text) return <BlockSection style={{padding}} />;
    const exportHtml = stripDTextSpansRegex(text);
    return (
        <BlockSection style={{padding}}>
            <Tag dir={style?.direction ?? undefined} style={headingStyle} dangerouslySetInnerHTML={{__html: exportHtml}} />
        </BlockSection>
    );
}
