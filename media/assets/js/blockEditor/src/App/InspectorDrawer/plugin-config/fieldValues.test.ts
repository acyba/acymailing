import { describe, expect, it } from 'vitest';

import { PluginField } from '@/services/dynamicService';
import { carryBlockStyles, missingMainField, seedFields, shortcodeValues } from './fieldValues';

const field = (over: Partial<PluginField>): PluginField =>
  ({ name: 'x', label: 'X', type: 'text', default: null, section: 'main', ...over }) as PluginField;

const PICTURES = field({ name: 'pictures', type: 'pictures', default: 'resized', maxwidth: 150, maxheight: 150, caption: true });
const DISPLAY = field({ name: 'display', type: 'checkbox', default: 'title,intro', hasFormat: true, formatDefault: 'TOP_IMG' });

describe('seedFields', () => {
  it('seeds a tab from its own fields only, so no key of another tab can leak in', () => {
    const { values } = seedFields([field({ name: 'order', default: 'id,desc' })], null);

    expect(values).toEqual({ order: 'id,desc' });
  });

  it('expands a pictures field into the four keys it owns', () => {
    const { values } = seedFields([PICTURES], null);

    expect(values).toEqual({ pict: 'resized', maxwidth: '150', maxheight: '150', caption: '0' });
  });

  it('lets the saved shortcode win over the declared defaults', () => {
    const { values, format } = seedFields([DISPLAY, PICTURES], { ids: ['3'], values: { display: 'full' }, flags: [], format: 'COL_LEFT' });

    expect(values.display).toBe('full');
    expect(format).toBe('COL_LEFT');
  });

  it('falls back to the display field format', () => {
    expect(seedFields([DISPLAY], null).format).toBe('TOP_IMG');
    expect(seedFields([field({ name: 'wrap' })], null).format).toBe('TOP_LEFT');
  });
});

// Without the carry-over, switching tab silently wipes the user's typography
describe('carryBlockStyles', () => {
  it('follows the user from tab to tab', () => {
    const current = { title_color: '#ff0000', desc_size: '18', img_radius: '4', display: 'title' };
    const entering = { order: 'id,desc' };

    expect(carryBlockStyles(current, entering)).toEqual({
      order: 'id,desc', title_color: '#ff0000', desc_size: '18', img_radius: '4',
    });
  });

  it('leaves the entered tab own keys alone', () => {
    expect(carryBlockStyles({ display: 'full' }, { display: 'title' })).toEqual({ display: 'title' });
  });

  it('carries an emptied style so the tab default cannot resurrect it', () => {
    expect(carryBlockStyles({ title_color: '' }, { title_color: '#000' }).title_color).toBe('');
  });
});

// A shortcode built without the add-on's required field is inert: nothing replaces it, so the raw
// tag is what the recipient reads. RSS (its feed URL) is the only add-on declaring one today.
describe('missingMainField', () => {
  const URL_FIELD = field({ name: 'url', section: 'main' });
  const DISPLAY_FIELD = field({ name: 'display', section: 'ACYM_OTHER_OPTIONS' });

  it('holds the shortcode back while the required field is empty', () => {
    expect(missingMainField([URL_FIELD, DISPLAY_FIELD], { display: 'title' })).toBe(true);
    expect(missingMainField([URL_FIELD], { url: '' })).toBe(true);
  });

  it('lets it through once the field is filled', () => {
    expect(missingMainField([URL_FIELD, DISPLAY_FIELD], { url: 'https://example.org/feed', display: 'title' })).toBe(false);
  });

  it('waits for nothing when the add-on declares no required field', () => {
    expect(missingMainField([DISPLAY_FIELD], {})).toBe(false);
    expect(missingMainField([], {})).toBe(false);
  });
});

describe('shortcodeValues', () => {
  it('emits the sizes only with a resize, like echoOptionJs', () => {
    expect(shortcodeValues({ pict: 'resized', maxwidth: '300', maxheight: '200' }, [], 'TOP_LEFT')).toEqual({
      pict: 'resized', maxwidth: '300', maxheight: '200',
    });
    expect(shortcodeValues({ pict: '0', maxwidth: '300', maxheight: '200' }, [], 'TOP_LEFT')).toEqual({ pict: '0' });
  });

  it('emits format only when a display checkbox asked for one', () => {
    expect(shortcodeValues({}, [DISPLAY], 'COL_RIGHT').format).toBe('COL_RIGHT');
    expect(shortcodeValues({}, [field({ name: 'wrap' })], 'COL_RIGHT').format).toBeUndefined();
  });
});
