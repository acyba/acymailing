import React, { CSSProperties } from 'react';
import { z } from 'zod';
import { COLOR_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { getBackgroundStyle } from '../shared';
import { AvailableWidth } from '../vmlBackground';
import BlockSection from '../BlockSection';

export const VideoPropsSchema = z.object({
  style: z
    .object({
      backgroundColor: COLOR_SCHEMA,
      padding: PADDING_SCHEMA,
      textAlign: z.enum(['left', 'center', 'right']).optional().nullable(),
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      videoUrl: z.string().optional().nullable(),
      thumbnailUrl: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type VideoProps = z.infer<typeof VideoPropsSchema>;

export const VideoPropsDefaults = {
  videoUrl: '',
  thumbnailUrl: '',
};

export function Video({ style, props }: VideoProps) {
  // Before the placeholder's early return: a hook after it is React's "Rendered more hooks than during the
  // previous render" as soon as the URL is filled in.
  const availableWidth = React.useContext(AvailableWidth);
  const videoUrl = props?.videoUrl ?? VideoPropsDefaults.videoUrl;
  const thumbnailUrl = props?.thumbnailUrl ?? VideoPropsDefaults.thumbnailUrl;

  const wrapperStyle: CSSProperties = {
    backgroundColor: style?.backgroundColor ?? undefined,
    textAlign: style?.textAlign ?? 'center',
    padding: getPadding(style?.padding),
    ...getBackgroundStyle(style),
  };

  if (!thumbnailUrl) {
    return (
      <div style={wrapperStyle}>
        <div
          style={{
            width: '100%',
            minHeight: 200,
            backgroundColor: '#f0f0f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px dashed #ccc',
            borderRadius: 4,
          }}
        >
          <span style={{ color: '#999', fontSize: 14, fontFamily: 'Arial, sans-serif' }}>
            {t('ACYM_PASTE_VIDEO_URL_FOR_THUMBNAIL')}
          </span>
        </div>
      </div>
    );
  }

  // The thumbnail comes at whatever size YouTube/Vimeo serve (480–1280px) and Word ignores max-width:
  // the width attribute pins it to the container minus this block's gutters.
  const displayWidth = Math.max(availableWidth - (style?.padding?.left ?? 0) - (style?.padding?.right ?? 0), 1);

  return (
    <BlockSection style={wrapperStyle}>
      <a href={videoUrl || '#'} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
        <img
          src={thumbnailUrl}
          alt={t('ACYM_THUMBNAIL')}
          width={displayWidth}
          style={{ width: displayWidth, maxWidth: '100%', height: 'auto', display: 'block', margin: '0 auto', border: 'none' }}
        />
      </a>
    </BlockSection>
  );
}
