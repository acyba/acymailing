import { decodeAttr, escapeHtml } from './builders';
import { getSelectedDTextId, setSelectedDTextId } from '../dtextSelection';
import {
  DTEXT_BOUNDARY_CHAR,
  DTEXT_REMOVE_CLASS,
  DTEXT_SPAN_CLASS,
  DTextSpanInfo,
} from './types';

const BOUNDARY_RE = /​/g;

export function stripDTextSpansRegex(html: string): string {
  let result = html.replace(
    /<span[^>]*class="[^"]*acym_dynamic_text[^"]*"[^>]*data-dynamic="([^"]*)"[^>]*data-dynamic-end="([^"]*)"[^>]*data-dynamic-text="([^"]*)"[^>]*>[\s\S]*?<\/span>/gi,
    // The link text is plain text (the editor shows it escaped), unlike the tags themselves
    (_, open, close, text) => `${decodeAttr(open)}${escapeHtml(decodeAttr(text))}${decodeAttr(close)}`,
  );

  result = result.replace(
    /<span[^>]*class="[^"]*acym_dynamic_text[^"]*"[^>]*data-dynamic="([^"]*)"[^>]*>[\s\S]*?<\/span>/gi,
    (_, tag) => decodeAttr(tag),
  );

  return result.replace(BOUNDARY_RE, '');
}

export function handleDTextClick(e: React.MouseEvent | MouseEvent): boolean {
  const target = e.target as HTMLElement;

  if (target.classList?.contains(DTEXT_REMOVE_CLASS)) {
    e.preventDefault();
    e.stopPropagation();
    const span = target.closest(`.${DTEXT_SPAN_CLASS}`) as HTMLElement | null;
    if (span) {
      const removedId = span.getAttribute('data-dtext-id');
      if (removedId && removedId === getSelectedDTextId()) setSelectedDTextId(null);
      span.remove();
      const editable = e.currentTarget as HTMLElement;
      editable?.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return true;
  }

  const span = target.closest(`.${DTEXT_SPAN_CLASS}`) as HTMLElement | null;
  if (span) {
    const id = span.getAttribute('data-dtext-id');
    if (id) setSelectedDTextId(id);
    return true;
  }

  return false;
}

export const handleDTextRemoveClick = handleDTextClick;

// DText spans are contenteditable=false; without a trailing text node the caret
// cannot land between the span and the end of the parent line.
export function ensureDTextBoundaries(editable: HTMLElement): void {
  editable.querySelectorAll(`.${DTEXT_SPAN_CLASS}`).forEach((span) => {
    const next = span.nextSibling;
    const hasBoundary =
      next && next.nodeType === 3 && (next as Text).data.startsWith(DTEXT_BOUNDARY_CHAR);
    if (!hasBoundary) {
      span.parentNode?.insertBefore(document.createTextNode(DTEXT_BOUNDARY_CHAR), span.nextSibling);
    }
  });
}

export function findDTextSpansInHtml(html: string): DTextSpanInfo[] {
  const div = document.createElement('div');
  div.innerHTML = html;

  return Array.from(div.querySelectorAll(`span.${DTEXT_SPAN_CLASS}`)).map((span) => ({
    dtextId: span.getAttribute('data-dtext-id') || '',
    openTag: span.getAttribute('data-dynamic') || '',
    closeTag: span.getAttribute('data-dynamic-end') || undefined,
    displayText: span.getAttribute('data-dynamic-text') || undefined,
  }));
}

export function updateDTextTagById(
  editable: HTMLElement,
  dtextId: string,
  newOpenTag: string,
  newCloseTag?: string,
): void {
  const span = editable.querySelector(
    `span.${DTEXT_SPAN_CLASS}[data-dtext-id="${dtextId.replace(/"/g, '\\"')}"]`,
  ) as HTMLElement | null;
  if (!span) return;

  const openTag = newOpenTag.trim();
  if (openTag) {
    span.setAttribute('data-dynamic', openTag);
  }

  if (newCloseTag !== undefined) {
    const closeTag = newCloseTag.trim();
    if (closeTag) {
      span.setAttribute('data-dynamic-end', closeTag);
    } else {
      span.removeAttribute('data-dynamic-end');
    }
  }

  const hasCloseTag = span.hasAttribute('data-dynamic-end');
  const hasVisibleText = span.getAttribute('data-dynamic-text') !== null && span.getAttribute('data-dynamic-text') !== '';
  if (!hasCloseTag || !hasVisibleText) {
    const removeBtn = span.querySelector(`.${DTEXT_REMOVE_CLASS}`);
    Array.from(span.childNodes).forEach((child) => {
      if (child !== removeBtn) span.removeChild(child);
    });

    const textToShow = openTag || span.getAttribute('data-dynamic') || '';
    if (removeBtn) {
      span.insertBefore(document.createTextNode(textToShow), removeBtn);
    } else {
      span.appendChild(document.createTextNode(textToShow));
    }
  }

  editable.dispatchEvent(new Event('input', { bubbles: true }));
}

export function updateDTextDisplayTextById(editable: HTMLElement, dtextId: string, newText: string): void {
  const span = editable.querySelector(
    `span.${DTEXT_SPAN_CLASS}[data-dtext-id="${dtextId.replace(/"/g, '\\"')}"]`,
  ) as HTMLElement | null;
  if (!span) return;

  span.setAttribute('data-dynamic-text', newText);
  const removeBtn = span.querySelector(`.${DTEXT_REMOVE_CLASS}`);

  Array.from(span.childNodes).forEach((child) => {
    if (child !== removeBtn) span.removeChild(child);
  });

  if (removeBtn) {
    span.insertBefore(document.createTextNode(newText), removeBtn);
  } else {
    span.appendChild(document.createTextNode(newText));
  }

  editable.dispatchEvent(new Event('input', { bubbles: true }));
}
