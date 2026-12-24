import { describe, expect, it } from 'vitest';

import { fitShortcodeToWidth } from './index';

const resized = '{woocommerce:15|display:title,price|pict:resized|maxwidth:150|maxheight:150|format:TOP_LEFT}';

// What AcymPlugin::replaceOne saves as the defaults of the next block: orig_<name> put back, empty = absent
function savedDefaults(shortcode: string): Record<string, string> {
  const params = Object.fromEntries(shortcode.replace(/^{[^|]*\|?|}$/g, '').split('|').filter(Boolean).map((p) => {
    const [name, ...value] = p.split(':');
    return [name, value.join(':')];
  }));
  for (const name of Object.keys(params).filter((n) => n.startsWith('orig_'))) {
    const setting = name.slice(5);
    if (params[name] === '') delete params[setting];
    else params[setting] = params[name];
    delete params[name];
  }
  return params;
}

describe('fitShortcodeToWidth (B-030)', () => {
  it('brings the resize down to the width of a narrow column, float margin included', () => {
    expect(fitShortcodeToWidth(resized, 120)).toBe(resized.replace('maxwidth:150', 'maxwidth:113').replace('}', '|orig_maxwidth:150}'));
    expect(fitShortcodeToWidth(resized.replace('TOP_LEFT', 'TOP_IMG'), 120)).toContain('maxwidth:120');
  });

  it('leaves the shortcode alone when the image already fits', () => {
    expect(fitShortcodeToWidth(resized, 580)).toBe(resized);
  });

  it('uses the server default of 150px when maxwidth is missing', () => {
    expect(fitShortcodeToWidth('{woocommerce:15|pict:resized|format:TOP_IMG}', 100)).toBe('{woocommerce:15|pict:resized|format:TOP_IMG|maxwidth:100|orig_maxwidth:}');
  });

  it('bounds an original-size image by the width only', () => {
    expect(fitShortcodeToWidth('{woocommerce:15|pict:1|format:TOP_IMG}', 260))
      .toBe('{woocommerce:15|pict:resized|format:TOP_IMG|orig_pict:1|maxwidth:260|orig_maxwidth:|maxheight:9999|orig_maxheight:}');
  });

  it('does not touch a content without pictures, or with no picture option', () => {
    expect(fitShortcodeToWidth('{woocommerce:15|pict:0|maxwidth:150}', 100)).toBe('{woocommerce:15|pict:0|maxwidth:150}');
    expect(fitShortcodeToWidth('{rss:https://example.org/feed|max:3}', 100)).toBe('{rss:https://example.org/feed|max:3}');
    expect(fitShortcodeToWidth('', 100)).toBe('');
  });
});

describe('fitShortcodeToWidth keeps the user values for the saved defaults (B-031)', () => {
  it('gives back the user maxwidth, not the column one', () => {
    expect(savedDefaults(fitShortcodeToWidth(resized, 120))).toEqual(savedDefaults(resized));
  });

  it('gives back an original-size image as it was chosen', () => {
    const original = '{woocommerce:15|pict:1|format:TOP_IMG}';
    expect(savedDefaults(fitShortcodeToWidth(original, 260))).toEqual(savedDefaults(original));
  });

  it('gives back a missing maxwidth as missing', () => {
    const noWidth = '{woocommerce:15|pict:resized|format:TOP_IMG}';
    expect(savedDefaults(fitShortcodeToWidth(noWidth, 100))).toEqual(savedDefaults(noWidth));
  });
});
