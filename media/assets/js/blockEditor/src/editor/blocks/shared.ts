import { CSSProperties } from 'react';

import { resolveFontFamily } from '../../documents/blocks/helpers/fontFamily';
import { getPadding } from '../../documents/blocks/helpers/zod';
import { getGlobalStyles, getHistoryMoves } from '../../documents/editor/EditorContext';
import { TElementType } from '../../documents/editor/globalStylesTypes';

type BackgroundSource = {
  backgroundImage?: string | null;
  backgroundSize?: 'cover' | 'contain' | 'auto' | null;
  backgroundRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y' | null;
  backgroundPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right' | null;
};

function cssUrl(url: string): string {
  const escaped = url.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, '');
  return `url("${escaped}")`;
}

export function getBackgroundStyle(source: BackgroundSource | null | undefined): Pick<
  CSSProperties,
  'backgroundImage' | 'backgroundSize' | 'backgroundRepeat' | 'backgroundPosition'
> {
  const url = source?.backgroundImage;
  if (!url) {
    return { backgroundImage: undefined, backgroundSize: undefined, backgroundRepeat: undefined, backgroundPosition: undefined };
  }
  return {
    backgroundImage: cssUrl(url),
    backgroundSize: source?.backgroundSize ?? 'cover',
    backgroundRepeat: source?.backgroundRepeat ?? 'no-repeat',
    backgroundPosition: source?.backgroundPosition ?? 'center',
  };
}

type SharedTextStyle = {
  color?: string | null;
  backgroundColor?: string | null;
  backgroundImage?: string | null;
  backgroundSize?: 'cover' | 'contain' | 'auto' | null;
  backgroundRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y' | null;
  backgroundPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right' | null;
  fontSize?: number | null;
  fontFamily?: string | null;
  fontWeight?: 'bold' | 'normal' | null;
  fontStyle?: 'normal' | 'italic' | null;
  textAlign?: 'left' | 'center' | 'right' | 'justify' | null;
  padding?: { top: number; right: number; bottom: number; left: number } | null;
  lineHeight?: number | null;
  letterSpacing?: number | null;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize' | null;
  textIndent?: number | null;
  direction?: 'ltr' | 'rtl' | null;
};

// `globalElement` undefined = editor mode (globals via CSS cascade).
// Set to 'p' | 'h1'..'h6' in reader/export mode to bake globals inline for email clients.
// `fontSizeFallback` keeps h1>h2>...>h6 ordering when no globals are defined.
export function getRichTextBaseStyles(
  style: SharedTextStyle | null | undefined,
  globalElement: TElementType | undefined,
  fontSizeFallback?: number,
): CSSProperties {
  const g = globalElement ? getGlobalStyles().elements[globalElement] : undefined;
  const globalFontSize = g?.fontSize ? parseInt(g.fontSize, 10) : fontSizeFallback;

  return {
    color: style?.color ?? g?.color ?? undefined,
    backgroundColor: style?.backgroundColor ?? undefined,
    ...getBackgroundStyle(style),
    fontSize: style?.fontSize ?? globalFontSize,
    fontFamily: resolveFontFamily(style?.fontFamily) ?? resolveFontFamily(g?.fontFamily),
    fontWeight: style?.fontWeight ?? g?.fontWeight ?? undefined,
    fontStyle: style?.fontStyle ?? (g?.fontStyle !== 'normal' ? g?.fontStyle : undefined),
    textAlign: style?.textAlign ?? undefined,
    padding: getPadding(style?.padding),
    lineHeight: style?.lineHeight ?? (g?.lineHeight && g.lineHeight !== 'inherit' ? parseFloat(g.lineHeight) : undefined),
    letterSpacing: style?.letterSpacing != null ? `${style.letterSpacing}px` : undefined,
    textTransform: style?.textTransform ?? undefined,
    marginLeft: style?.textIndent ? `${style.textIndent}px` : undefined,
    direction: style?.direction ?? undefined,
  };
}

const syncedEditableHtml = new WeakMap<HTMLElement, { html: string; historyMoves: number }>();

// The editable Text / Heading own their HTML while the user types. A document replaced from outside (JSON import,
// draft restore, undo, another multilingual / A/B version) keeps the same block ids and so the same elements: its
// text is written as soon as it differs from the last one written, unless the user is typing in that block and the
// change is not an undo / redo (Ctrl+Z pressed in the text).
export function syncEditableHtml(el: HTMLElement, html: string, afterWrite: (el: HTMLElement) => void): void {
  const root = el.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  const isTyping = !!active && (active === el || el.contains(active));
  const synced = syncedEditableHtml.get(el);
  if (synced && (synced.html === html || (isTyping && synced.historyMoves === getHistoryMoves()))) return;

  el.innerHTML = html || '<br>';
  afterWrite(el);
  rememberEditableHtml(el, html);
  if (isTyping) {
    // The write dropped the caret: put it back at the end of the text
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
  }
}

// Typed text is in the element too: without this, putting back the last written HTML (cancel, discarding a draft)
// compares equal and leaves the typed text on screen while the document no longer has it
export function rememberEditableHtml(el: HTMLElement, html: string): void {
  syncedEditableHtml.set(el, { html, historyMoves: getHistoryMoves() });
}
