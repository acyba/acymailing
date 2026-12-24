// The editor preview looks fine because the browser repairs what it displays, but an unclosed <table> or <div>
// sent as typed from an HTML block can break the rest of the email.

const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

// True when the tags do not pair up: an element left open, a closing tag with no opening one, crossed tags, or a tag
// cut before its `>`. Comments are skipped, so Outlook conditional comments are left alone.
// ponytail: optional closing tags (a <p> or <li> left open) count as broken too; the repair then closes them
// explicitly, which is harmless.
export function isBrokenHtml(html: string): boolean {
  const source = html.replace(/<!--[\s\S]*?-->/g, '');
  if (/<\/?[a-zA-Z][^>]*$/.test(source)) return true;

  const open: string[] = [];
  for (const [tag, closing, rawName] of source.matchAll(/<(\/?)([a-zA-Z][\w:-]*)\b[^>]*>/g)) {
    const name = rawName.toLowerCase();
    if (VOID_ELEMENTS.has(name) || tag.endsWith('/>')) continue;
    if (!closing) open.push(name);
    else if (open.pop() !== name) return true;
  }

  return open.length > 0;
}

// The browser's own parser closes and reorders the tags, the way it already did for the preview. Valid HTML
// is returned untouched: a reserialisation would rewrite code that was right (quotes, entities, letter case).
export function repairHtml(html: string): string {
  if (!isBrokenHtml(html)) return html;

  const template = document.createElement('template');
  template.innerHTML = html;

  return template.innerHTML;
}
