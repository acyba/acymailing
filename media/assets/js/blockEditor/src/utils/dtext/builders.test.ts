import { describe, expect, it } from 'vitest';

import { buildDTextSpanHtmlFromShortcode, parseLinkTag } from './builders';
import { stripDTextSpansRegex, updateDTextTagById } from './helpers';

// The host picker hands over an arbitrary shortcode built by the PHP integrations: whatever it emits
// must come back byte for byte once the editor span is stripped on export.
const SHORTCODES = [
  '{subscriber:email}',
  '{subscriber:name|part:first|ucfirst}',
  '{usertag:username|type:custom|info:receiver}',
  '{date:3}',
  '{unsubscribe}Se désinscrire{/unsubscribe}',
  '{disable_tracking}Stop tracking me{/disable_tracking}',
  '{unsubscribeall|redirect:https%3A%2F%2Fx.test%2F%3Fa%3D1%26b%3D2}Tout{/unsubscribeall}',
  '{subscribe|lists:1,2,3}S\'inscrire{/subscribe}',
  '{readonline|theme:0}Voir en ligne{/readonline}',
  '{info:site_name}https://x.test{/info}',
  '{unsubscribe}Bonjour {subscriber:name}{/unsubscribe}',
  '{confirm}{/confirm}',
];

describe('buildDTextSpanHtmlFromShortcode', () => {
  it.each(SHORTCODES)('round-trips %s', (shortcode) => {
    const { html } = buildDTextSpanHtmlFromShortcode(shortcode);

    expect(stripDTextSpansRegex(html)).toBe(shortcode);
  });

  it('exports a link text as text: the editor shows it escaped, the mail must too', () => {
    const { html } = buildDTextSpanHtmlFromShortcode('{unsubscribe}Terms & <b>{/unsubscribe}');

    expect(stripDTextSpansRegex(html)).toBe('{unsubscribe}Terms &amp; &lt;b&gt;{/unsubscribe}');
  });

  it('keeps an empty link readable in the editor without changing the shortcode', () => {
    const { html } = buildDTextSpanHtmlFromShortcode('{confirm}{/confirm}');

    expect(html).toContain('data-dynamic-text=""');
    expect(html).toContain('>{confirm}<em');
  });
});

describe('parseLinkTag', () => {
  it('pairs a tag with its family, not with its whole name', () => {
    expect(parseLinkTag('{info:site_name}x{/info}')).toEqual({
      openTag: '{info:site_name}',
      closeTag: '{/info}',
      text: 'x',
    });
    expect(parseLinkTag('{subscribe|lists:1,2}x{/subscribe}').closeTag).toBe('{/subscribe}');
  });

  it('refuses a mismatched pair rather than inventing one', () => {
    expect(parseLinkTag('{unsubscribe}x{/readonline}').closeTag).toBe('');
  });

  it('leaves a simple tag alone', () => {
    expect(parseLinkTag('{date:d/m/Y}')).toEqual({ openTag: '{date:d/m/Y}', closeTag: '', text: '' });
  });
});

describe('updateDTextTagById', () => {
  it('updates open and closing tags in the DOM for an existing dynamic text span', () => {
    const editable = document.createElement('div');
    editable.innerHTML = '<span class="acym_dynamic_text" data-dynamic="{user:name}" data-dynamic-end="{/user}" data-dynamic-text="Name" data-dtext-id="abc">Name</span>';

    updateDTextTagById(editable, 'abc', '{subscriber:email}', '{/subscriber}');

    const span = editable.querySelector('span.acym_dynamic_text') as HTMLElement;
    expect(span.getAttribute('data-dynamic')).toBe('{subscriber:email}');
    expect(span.getAttribute('data-dynamic-end')).toBe('{/subscriber}');
  });
});
