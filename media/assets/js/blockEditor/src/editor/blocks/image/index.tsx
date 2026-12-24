import React, {CSSProperties} from 'react';
import {z} from 'zod';
import {PADDING_SCHEMA, getPadding, zBackground} from '../../../documents/blocks/helpers/zod';
import {getBackgroundStyle} from '../shared';
import {AvailableWidth} from '../vmlBackground';
import {FLUID_IMAGES_CLASS} from '../../../documents/editor/globalStylesTypes';
import BlockSection from '../BlockSection';

export const ImagePropsSchema = z.object({
    style: z
        .object({
            padding: PADDING_SCHEMA,
            backgroundColor: z
                .string()
                .regex(/^#[0-9a-fA-F]{6}$/)
                .optional()
                .nullable(),
            textAlign: z.enum(['center', 'left', 'right']).optional().nullable(),
            ...zBackground(),
        })
        .optional()
        .nullable(),
    props: z
        .object({
            width: z.number().optional().nullable(),
            height: z.number().optional().nullable(),
            url: z.string().optional().nullable(),
            alt: z.string().optional().nullable(),
            title: z.string().optional().nullable(),
            caption: z.string().optional().nullable(),
            linkHref: z.string().optional().nullable(),
            contentAlignment: z.enum(['top', 'middle', 'bottom']).optional().nullable(),
        })
        .optional()
        .nullable(),
});

export type ImageProps = z.infer<typeof ImagePropsSchema>;

export function Image({style, props}: ImageProps) {
    const sectionStyle: CSSProperties = {
        padding: getPadding(style?.padding),
        backgroundColor: style?.backgroundColor ?? undefined,
        textAlign: style?.textAlign ?? undefined,
        ...getBackgroundStyle(style),
    };

    const linkHref = props?.linkHref ?? null;
    // Word ignore `max-width` : une largeur déclarée au-delà du canvas étire toute la table Outlook. On
    // la ramène à la largeur utile du conteneur (AvailableWidth), ce que les autres clients affichent déjà
    // via max-width. Même bridage que la miniature Video.
    const maxWidth = Math.max(React.useContext(AvailableWidth) - (style?.padding?.left ?? 0) - (style?.padding?.right ?? 0), 1);
    const declaredWidth = props?.width ?? undefined;
    const scale = declaredWidth && declaredWidth > maxWidth ? maxWidth / declaredWidth : 1;
    const width = declaredWidth ? Math.round(declaredWidth * scale) : undefined;
    // La hauteur suit le même facteur, sinon brider la largeur déformerait l'image.
    const height = props?.height ? Math.round(props.height * scale) : undefined;
    const textAlign = style?.textAlign ?? null;

    const imageElement = (
        <img
            alt={props?.alt ?? ''}
            title={props?.title || undefined}
            src={props?.url ?? ''}
            width={width}
            height={height}
            style={{
                width,
                height: height ?? 'auto',
                outline: 'none',
                border: 'none',
                textDecoration: 'none',
                // `display: block` kills the phantom gap under inline images (Gmail, Outlook.com),
                // but a block no longer follows the wrapper's text-align: auto margins take over.
                // Outlook's Word engine ignores both and falls back to the wrapper's text-align +
                // vertical-align, which is why those stay.
                verticalAlign: props?.contentAlignment ?? 'middle',
                display: 'block',
                marginLeft: textAlign === 'center' || textAlign === 'right' ? 'auto' : undefined,
                marginRight: textAlign === 'center' ? 'auto' : undefined,
                maxWidth: '100%',
            }}
        />
    );

    // Outside the link like WYSID's .acym__wysid__media_caption, it follows the section's text-align
    const caption = props?.caption ? <p style={{margin: '5px 0 0'}}>{props.caption}</p> : null;

    return (
        <BlockSection className={FLUID_IMAGES_CLASS} style={sectionStyle}>
            {linkHref ? (
                <a href={linkHref} style={{textDecoration: 'none'}} target="_blank" rel="noopener noreferrer">
                    {imageElement}
                </a>
            ) : (
                imageElement
            )}
            {caption}
        </BlockSection>
    );
}
