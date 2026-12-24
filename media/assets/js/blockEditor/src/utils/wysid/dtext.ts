import { escapeHtml, generateDTextId, parseLinkTag } from '../dtext/builders';
import { DTEXT_REMOVE_CLASS, DTEXT_SPAN_CLASS } from '../dtext/types';

// Both editors mark dynamic text with a span carrying the tag in `data-dynamic`, but the
// class names and the remove-button markup differ:
//
//   WYSID  <span class="acym_dynamic mceNonEditable" data-dynamic="{user:name}">Name<em class="acym_remove_dynamic acymicon-close">…</em></span>
//   Block  <span class="acym_dynamic_text" contenteditable="false" data-dynamic="{user:name}" data-dtext-id="…">Name<em class="acym_dynamic_remove">×</em></span>
//
// Rewriting them in place keeps the tags editable (and removable) after conversion instead of
// leaving inert legacy markup inside Text/Heading blocks.

const WYSID_DTEXT_SELECTOR = 'span.acym_dynamic, span.acym_dynamic_thumbnail';
const WYSID_DTEXT_REMOVE_SELECTOR = 'em.acym_remove_dynamic, .acym_remove_dynamic';

function readDisplayText(span: Element): string {
  const clone = span.cloneNode(true) as Element;
  clone.querySelectorAll(WYSID_DTEXT_REMOVE_SELECTOR).forEach((el) => el.remove());
  return (clone.textContent ?? '').replace(/‍/g, '').trim();
}

export function migrateDTextSpans(root: Element): void {
  root.querySelectorAll(WYSID_DTEXT_SELECTOR).forEach((span) => {
    const tag = span.getAttribute('data-dynamic');
    if (!tag) {
      // No tag to carry over — unwrap so the visible text survives as plain content.
      span.replaceWith(...Array.from(span.childNodes));
      return;
    }

    const displayText = readDisplayText(span);
    const { openTag, closeTag } = parseLinkTag(tag);

    span.className = DTEXT_SPAN_CLASS;
    span.setAttribute('contenteditable', 'false');
    span.setAttribute('data-dynamic', openTag);
    span.setAttribute('data-dtext-id', generateDTextId());
    if (closeTag) {
      span.setAttribute('data-dynamic-end', closeTag);
      span.setAttribute('data-dynamic-text', displayText);
    }
    span.removeAttribute('id');

    span.innerHTML = `${escapeHtml(displayText)}<em class="${DTEXT_REMOVE_CLASS}">×</em>`;
  });
}
