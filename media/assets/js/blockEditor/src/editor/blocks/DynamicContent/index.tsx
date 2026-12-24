import React, { CSSProperties, useContext } from 'react';
import { z } from 'zod';
import { PADDING_SCHEMA, getPadding } from '../../../documents/blocks/helpers/zod';
import useShortcodePreview from '../../../hooks/useShortcodePreview';
import { usePhpConfigOptional } from '../../../PhpConfigContext';
import { findIntegration } from '../../../services/dynamicService';
import PluginIcon from '../../../components/PluginIcon';
import { FLUID_IMAGES_CLASS } from '../../../documents/editor/globalStylesTypes';
import BlockSection from '../BlockSection';
import { AvailableWidth } from '../vmlBackground';

export const DynamicContentPropsSchema = z.object({
  style: z
    .object({
      padding: PADDING_SCHEMA,
    })
    .optional()
    .nullable(),
  props: z
    .object({
      shortcode: z.string().optional().nullable(),
      plugin: z.string().optional().nullable(),
      pluginName: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type DynamicContentProps = z.infer<typeof DynamicContentPropsSchema>;

function Placeholder({ props, loading, error }: { props: DynamicContentProps['props']; loading?: boolean; error?: string | null }) {
  const config = usePhpConfigOptional();
  const integration = findIntegration(config?.plugins ?? [], props ?? {});
  // An empty string is a failure without a server-side detail to append — the request went through,
  // the add-on just gave nothing back.
  const failed = error !== undefined && error !== null;

  const style: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '24px 16px',
    backgroundColor: failed ? '#fdecea' : '#f0f4f8',
    border: `1px dashed ${failed ? '#d32f2f' : '#90a4ae'}`,
    borderRadius: '4px',
    color: failed ? '#b71c1c' : '#546e7a',
    fontSize: '14px',
    textAlign: 'center',
  };

  return (
    <div style={style}>
      {integration && !failed && <PluginIcon plugin={integration} size={24} />}
      <span>
        {failed
          ? [t('ACYM_FAILED_LOAD_X').replace('%s', t('ACYM_PREVIEW').toLowerCase()), error].filter(Boolean).join(' — ')
          : loading ? t('ACYM_LOADING_PREVIEW') : (integration?.name || props?.pluginName || t('ACYM_DYNAMIC_CONTENT'))}
      </span>
    </div>
  );
}

// Formats where PluginHelper floats the image, with 7px between it and the text
const FLOAT_FORMATS = ['TOP_LEFT', 'TOP_RIGHT', 'TITLE_IMG', 'TITLE_IMG_RIGHT'];
const FLOAT_MARGIN = 7;
const SERVER_DEFAULT_MAX_WIDTH = 150;

// The server resizes the images to `maxwidth` (150px by default) whatever the column the block sits in. The shortcode
// is brought down to the width the block really has, so the server makes an image of that size (a real width, Outlook
// included). The server never enlarges: an image already narrower is left alone.
export function fitShortcodeToWidth(shortcode: string, availableWidth: number): string {
  const param = (name: string) => new RegExp(`\\|${name}:([^|}]*)`).exec(shortcode)?.[1];
  const pict = param('pict');
  if (!shortcode || pict === undefined || pict === '0') return shortcode;

  const floated = FLOAT_FORMATS.includes(param('format') || 'TOP_LEFT');
  const width = Math.max(Math.floor(availableWidth - (floated ? FLOAT_MARGIN : 0)), 1);
  const set = (code: string, name: string, value: string | number) => (param(name) === undefined
    ? code.replace(/}\s*$/, `|${name}:${value}}`)
    : code.replace(new RegExp(`(\\|${name}:)[^|}]*`), `$1${value}`));
  // The server saves the last rendered tag as the defaults of the next block (AcymPlugin::replaceOne). The user's
  // value rides along as orig_<name> (empty: absent) so it saves that one, not the column's. PluginHelper ignores it.
  const fit = (code: string, name: string, value: string | number) => set(set(code, name, value), `orig_${name}`, param(name) ?? '');

  if (pict === 'resized') {
    const maxWidth = Number(param('maxwidth')) || SERVER_DEFAULT_MAX_WIDTH;
    return maxWidth > width ? fit(shortcode, 'maxwidth', width) : shortcode;
  }

  // Original size: bounded by the width only, the height follows the ratio
  return fit(fit(fit(shortcode, 'pict', 'resized'), 'maxwidth', width), 'maxheight', 9999);
}

function useFittedShortcode(style: DynamicContentProps['style'], shortcode: string | null | undefined): string {
  const width = useContext(AvailableWidth) - (style?.padding?.left ?? 0) - (style?.padding?.right ?? 0);
  return fitShortcodeToWidth(shortcode ?? '', width);
}

export function DynamicContent({ style, props }: DynamicContentProps) {
  const wrapperStyle: CSSProperties = {
    padding: getPadding(style?.padding),
  };
  const shortcode = useFittedShortcode(style, props?.shortcode);
  const { html, loading, error } = useShortcodePreview(shortcode);

  // `replaceDummy` hands the code back untouched when the add-on could not resolve it (an unreachable RSS
  // feed…): shown as a failure rather than as a raw tag that reads like content.
  const unresolved = !!html && html.trim() === shortcode.trim();

  if (html && !unresolved) {
    // flow-root: the TOP_LEFT / TOP_RIGHT formats float the image (PluginHelper), and a plain div lets it hang out of
    // the block. The sent email needs nothing: the content lands in a table cell, which holds its floats.
    return <div className={FLUID_IMAGES_CLASS} style={{ ...wrapperStyle, display: 'flow-root' }} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return (
    <div style={wrapperStyle}>
      <Placeholder props={props} loading={loading} error={unresolved ? (error ?? '') : error} />
    </div>
  );
}

export function DynamicContentReader({ style, props }: DynamicContentProps) {
  const shortcode = useFittedShortcode(style, props?.shortcode);
  const wrapperStyle: CSSProperties = {
    padding: getPadding(style?.padding),
  };

  return <BlockSection className={FLUID_IMAGES_CLASS} style={wrapperStyle}>{shortcode}</BlockSection>;
}
