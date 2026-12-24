import { buildTableHtml } from './textTable';
import { getActiveEditable, getEditableSelection, restoreSelection, hasSavedSelection, clearSavedSelection, saveSelection } from './editableSelection';

function prepareSelection(): HTMLElement | null {
  const editable = getActiveEditable();
  if (!editable) return null;

  if (hasSavedSelection()) {
    restoreSelection();
  }

  const sel = getEditableSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;

  const range = sel.getRangeAt(0);
  if (!editable.contains(range.commonAncestorContainer)) return null;

  // Only now: focusing the text when there is nothing to style would pull a keyboard user off the slider at each step
  editable.focus();
  return editable;
}

// execCommand('fontSize') only accepts 1-7 and fontName quotes stacks its own way: we emit a marker value, then swap
// each <font> for a <span style> carrying the real value.
function styleSelectionThroughFont(command: 'fontSize' | 'fontName', marker: string, attribute: 'size' | 'face', property: string, value: string): boolean {
  const editable = prepareSelection();
  if (!editable) return false;

  // styleSelection() leaves styleWithCSS on for the document: the command would then emit a span, not the <font>
  // swapped below, and the fallback would wrap the text a second time
  document.execCommand('styleWithCSS', false, 'false');
  document.execCommand(command, false, marker);

  let spans: HTMLElement[] = [];
  const fonts = editable.querySelectorAll(`font[${attribute}="${marker}"]`);
  if (fonts.length > 0) {
    fonts.forEach((font) => {
      const span = document.createElement('span');
      span.style.setProperty(property, value);
      span.innerHTML = font.innerHTML;
      font.parentNode?.replaceChild(span, font);
      spans.push(span);
    });
  } else {
    // execCommand can no-op on some selections (e.g. inside a link); wrap manually.
    const sel = getEditableSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const contents = range.extractContents();
      const span = document.createElement('span');
      span.style.setProperty(property, value);
      span.appendChild(contents);
      range.insertNode(span);
      spans.push(span);
    }
  }

  // A slider drag re-applies on every step: drop the previous values instead of nesting one span per step
  spans = spans.map((span) => mergeStyledSpan(editable, span, property, value));

  // Swapping the nodes loses the selection: without reselecting, the next slider step styles the whole block
  const sel = getEditableSelection();
  if (sel && spans.length > 0) {
    const range = document.createRange();
    range.setStartBefore(spans[0]);
    range.setEndAfter(spans[spans.length - 1]);
    sel.removeAllRanges();
    sel.addRange(range);
    saveSelection();
  } else {
    clearSavedSelection();
  }
  editable.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

function mergeStyledSpan(editable: HTMLElement, span: HTMLElement, property: string, value: string): HTMLElement {
  span.querySelectorAll<HTMLElement>('[style]').forEach((el) => {
    el.style.removeProperty(property);
    if (el.tagName === 'SPAN' && !el.getAttribute('style')) el.replaceWith(...Array.from(el.childNodes));
  });

  const parent = span.parentElement;
  if (parent && parent !== editable && parent.tagName === 'SPAN' && parent.childNodes.length === 1) {
    parent.style.setProperty(property, value);
    span.replaceWith(...Array.from(span.childNodes));
    return parent;
  }

  return span;
}

export function applyFontSizeToSelection(size: number): boolean {
  return styleSelectionThroughFont('fontSize', '7', 'size', 'font-size', `${size}px`);
}

export function applyFontFamilyToSelection(fontFamily: string): boolean {
  return styleSelectionThroughFont('fontName', 'acym-font-marker', 'face', 'font-family', fontFamily);
}

const JUSTIFY_COMMANDS: Record<string, string> = {
  left: 'justifyLeft',
  center: 'justifyCenter',
  right: 'justifyRight',
  justify: 'justifyFull',
};

// Aligns the paragraphs the selection touches, like TinyMCE in WYSID: the browser puts text-align on each of them
export function applyAlignmentToSelection(align: string): boolean {
  const command = JUSTIFY_COMMANDS[align];
  const editable = command ? prepareSelection() : null;
  if (!editable) return false;

  document.execCommand('styleWithCSS', false, 'true');
  document.execCommand(command, false);

  clearSavedSelection();
  editable.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

export function removeTextAlign(html: string): string {
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll<HTMLElement>('[style]').forEach((el) => {
    el.style.removeProperty('text-align');
    if (!el.getAttribute('style')) el.removeAttribute('style');
  });
  return template.innerHTML;
}

function focusEditableForCommand(): HTMLElement | null {
  const editable = getActiveEditable();
  if (!editable) return null;

  if (hasSavedSelection()) {
    restoreSelection();
  }
  editable.focus();
  return editable;
}

function styleSelection(cmd: 'foreColor' | 'hiliteColor', cssProperty: string, value: string): boolean {
  const editable = focusEditableForCommand();
  if (!editable) return false;

  document.execCommand('styleWithCSS', false, 'true');
  let applied = document.execCommand(cmd, false, value);
  if (!applied && cmd === 'hiliteColor') {
    applied = document.execCommand('backColor', false, value);
  }

  if (!applied) {
    const sel = getEditableSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const contents = range.extractContents();
      const span = document.createElement('span');
      span.style.setProperty(cssProperty, value);
      span.appendChild(contents);
      range.insertNode(span);
    }
  }

  saveSelection();
  editable.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

export function applyColorToSelection(color: string): boolean {
  return styleSelection('foreColor', 'color', color);
}

export function applyHighlightToSelection(color: string): boolean {
  return styleSelection('hiliteColor', 'background-color', color);
}

export function clearColorFromSelection(): boolean {
  const editable = focusEditableForCommand();
  if (!editable) return false;

  document.execCommand('styleWithCSS', false, 'true');
  document.execCommand('foreColor', false, 'inherit');
  document.execCommand('hiliteColor', false, 'transparent');

  clearSavedSelection();
  editable.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

// Insertions only need a caret, which hasSavedSelection() ignores: the saved range is put back even when collapsed
function focusAtSavedCaret(): HTMLElement | null {
  const editable = getActiveEditable();
  if (!editable) return null;
  if (!restoreSelection()) editable.focus();
  return editable;
}

export function insertHtmlAtSelection(html: string): boolean {
  const editable = focusAtSavedCaret();
  if (!editable) return false;

  document.execCommand('insertHTML', false, html);

  clearSavedSelection();
  editable.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

export function insertTableAtSelection(rows: number, columns: number): boolean {
  return insertHtmlAtSelection(buildTableHtml(rows, columns));
}

const escapeAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Image inside the text, like TinyMCE's image button in WYSID. Word ignores max-width, so the width is written in
// pixels, capped to the text block.
export function insertImageAtSelection(url: string, alt: string, naturalWidth: number): boolean {
  const editable = getActiveEditable();
  if (!editable) return false;

  // clientWidth includes the block's own padding, which the image cannot use
  const computed = getComputedStyle(editable);
  const textWidth = Math.floor(editable.clientWidth - parseFloat(computed.paddingLeft || '0') - parseFloat(computed.paddingRight || '0'));
  const width = Math.min(naturalWidth || textWidth, textWidth > 0 ? textWidth : naturalWidth);
  const size = width > 0 ? ` width="${width}" style="width: ${width}px; max-width: 100%; height: auto;"` : ' style="max-width: 100%; height: auto;"';
  return insertHtmlAtSelection(`<img src="${escapeAttribute(url)}" alt="${escapeAttribute(alt)}"${size}>`);
}
