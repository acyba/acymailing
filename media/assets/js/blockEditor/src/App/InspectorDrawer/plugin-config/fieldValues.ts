import { PluginField, parseShortcode } from '@/services/dynamicService';

import { STYLE_KEYS } from './ElementStyleControls';

type ParsedShortcode = ReturnType<typeof parseShortcode>;

export function seedFields(fields: PluginField[], parsed: ParsedShortcode | null) {
  const values: Record<string, string> = {};

  for (const field of fields) {
    if (field.type === 'pictures') {
      const def = field.default != null ? String(field.default) : '';
      values.pict = ['1', 'resized', '0'].includes(def) ? def : 'resized';
      if (field.maxwidth != null) values.maxwidth = String(field.maxwidth);
      if (field.maxheight != null) values.maxheight = String(field.maxheight);
      if (field.caption) values.caption = String(field.captionDefault ?? '0');
    } else if (field.default != null) {
      values[field.name] = String(field.default);
    }
  }
  if (parsed) Object.assign(values, parsed.values);

  const displayField = fields.find((field) => field.hasFormat);

  return { values, format: parsed?.format ?? displayField?.formatDefault ?? 'TOP_LEFT' };
}

// No add-on declares the style keys, so seeding a tab can never bring them back
export function carryBlockStyles(current: Record<string, string>, entering: Record<string, string>) {
  const carried = { ...entering };

  STYLE_KEYS.forEach((key) => {
    if (current[key] != null) carried[key] = current[key];
  });

  return carried;
}

// PluginHelper flattens the add-on's `'main' => true` flag into `section: 'main'`: that marks the one
// field the shortcode is worthless without — today only the RSS feed URL. An add-on that declares none
// has nothing to wait for.
export function missingMainField(fields: PluginField[], values: Record<string, string>): boolean {
  return fields.some((field) => field.section === 'main' && !values[field.name]);
}

export function shortcodeValues(values: Record<string, string>, fields: PluginField[], format: string) {
  const emitted = { ...values };

  if (emitted.pict !== 'resized') {
    delete emitted.maxwidth;
    delete emitted.maxheight;
  }
  if (fields.some((field) => field.hasFormat)) {
    emitted.format = format;
  }

  return emitted;
}
