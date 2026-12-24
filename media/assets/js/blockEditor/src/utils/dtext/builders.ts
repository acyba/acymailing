import { DTEXT_REMOVE_CLASS, DTEXT_SPAN_CLASS } from './types';

export function generateDTextId(): string {
  if (typeof crypto !== 'undefined' && typeof (crypto as Crypto).randomUUID === 'function') {
    return (crypto as Crypto).randomUUID();
  }
  return `dt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// A closing brace can never appear inside a shortcode: PluginHelper::extractTags matches lazily up to the
// first one and the paired tags use `(?:\|[^}]+)*`, so `[^}]` is the real alphabet on the PHP side too.
// The family is what closes the tag — `{info:site_name}` is closed by `{/info}`, `{subscribe|lists:1}` by
// `{/subscribe}` — and an unmatched pair is not a pair, it goes through as a plain tag.
export function parseLinkTag(fullTag: string): { openTag: string; closeTag: string; text: string } {
  const notPaired = { openTag: fullTag, closeTag: '', text: '' };
  const match = fullTag.match(/^\{([^}]+)\}([\s\S]*)\{\/([^}]+)\}$/);
  if (!match || match[1].split(/[:|]/)[0] !== match[3]) return notPaired;

  return { openTag: `{${match[1]}}`, closeTag: `{/${match[3]}}`, text: match[2] };
}

// `visibleText` only overrides what the editor shows, the shortcode written to the mail is always `fullTag`
export function buildDTextSpanHtmlFromShortcode(fullTag: string, visibleText?: string): { html: string; dtextId: string } {
  const removeBtn = `<em class="${DTEXT_REMOVE_CLASS}">×</em>`;
  const dtextId = generateDTextId();
  const { openTag, closeTag, text } = parseLinkTag(fullTag);

  if (closeTag) {
    // An empty link text is legitimate (PHP then emits the bare URL), so only the rendering falls back to the tag
    const displayText = visibleText ?? text;
    const html = `<span class="${DTEXT_SPAN_CLASS}" contenteditable="false" data-dynamic="${escapeAttr(openTag)}" data-dynamic-end="${escapeAttr(closeTag)}" data-dynamic-text="${escapeAttr(displayText)}" data-dtext-id="${escapeAttr(dtextId)}">${escapeHtml(displayText || openTag)}${removeBtn}</span>`;
    return { html, dtextId };
  }

  const html = `<span class="${DTEXT_SPAN_CLASS}" contenteditable="false" data-dynamic="${escapeAttr(fullTag)}" data-dtext-id="${escapeAttr(dtextId)}">${escapeHtml(visibleText || fullTag)}${removeBtn}</span>`;
  return { html, dtextId };
}

export function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function escapeAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function decodeAttr(str: string): string {
  return str.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
