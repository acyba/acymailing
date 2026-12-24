import { describe, expect, it } from 'vitest';

import { getButtonHref } from './index';

describe('getButtonHref', () => {
  it('keeps a document saved before the explicit option on direct unsubscribe', () => {
    expect(getButtonHref({ buttonType: 'unsubscribe', redirectionUrl: 'https://x.test/merci' })).toBe(
      '{direct_unsubscribe|redirect:https%3A%2F%2Fx.test%2Fmerci}{/direct_unsubscribe}',
    );
  });

  it('keeps a document saved without redirection on the plain tag', () => {
    expect(getButtonHref({ buttonType: 'unsubscribe' })).toBe('{unsubscribe}{/unsubscribe}');
  });

  // Turning the option off must bring the confirmation page back, even when a redirection is still
  // stored on the block.
  it('honours the explicit option over the stored redirection', () => {
    expect(
      getButtonHref({ buttonType: 'unsubscribe', directUnsubscribe: false, redirectionUrl: 'https://x.test/merci' }),
    ).toBe('{unsubscribe}{/unsubscribe}');

    expect(getButtonHref({ buttonType: 'unsubscribe', directUnsubscribe: true })).toBe(
      '{direct_unsubscribe}{/direct_unsubscribe}',
    );
  });

  // PHP urldecodes the option value (PluginHelper::extractTag) before building the link, so the
  // redirection has to survive a decode untouched — a raw URL does not when it carries + or %.
  it('encodes the redirection so PHP decodes the original back', () => {
    const url = 'https://x.test/merci?a=1&b=2+3';
    const href = getButtonHref({ buttonType: 'unsubscribe', directUnsubscribe: true, redirectionUrl: url });
    const value = href.slice(href.indexOf('|redirect:') + '|redirect:'.length, href.indexOf('}'));

    expect(value).not.toContain('&');
    expect(decodeURIComponent(value)).toBe(url);
  });

  it('leaves the other button types alone', () => {
    expect(getButtonHref({ buttonType: 'confirmation' })).toBe('{confirm}{/confirm}');
    expect(getButtonHref({ buttonType: 'cta', url: 'https://x.test' })).toBe('https://x.test');
  });
});
