import { describe, expect, it } from 'vitest';

import { Html } from './index';

// A WYSID conversion drops anything it cannot map into an Html block, dynamic texts included.
describe('Html', () => {
  it('sends the shortcode, not the editing span', () => {
    const span =
      '<span class="acym_dynamic_text" contenteditable="false" data-dynamic="{unsubscribe}" data-dynamic-end="{/unsubscribe}" data-dynamic-text="Stop" data-dtext-id="1">Stop<em class="acym_dynamic_remove">×</em></span>';

    const element = Html({ style: null, props: { contents: `<p>${span}</p>` } });

    expect(element.props.html).toBe('<p>{unsubscribe}Stop{/unsubscribe}</p>');
  });
});
