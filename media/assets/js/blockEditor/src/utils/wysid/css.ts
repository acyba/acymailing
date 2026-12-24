// Readers for the inline CSS WYSID leaves on its markup.
//
// Every helper returns `undefined` when the value is absent, inherited, or not expressible
// in the block schemas — callers spread the result so the block defaults apply instead.
// Colors are always normalised to `#rrggbb` because COLOR_SCHEMA rejects anything else.

const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  gray: '#808080',
  grey: '#808080',
  silver: '#c0c0c0',
  yellow: '#ffff00',
  orange: '#ffa500',
  purple: '#800080',
  navy: '#000080',
  teal: '#008080',
  olive: '#808000',
  maroon: '#800000',
  lime: '#00ff00',
  aqua: '#00ffff',
  cyan: '#00ffff',
  fuchsia: '#ff00ff',
  magenta: '#ff00ff',
  pink: '#ffc0cb',
  brown: '#a52a2a',
  beige: '#f5f5dc',
  ivory: '#fffff0',
  gold: '#ffd700',
};

const UNSET_VALUES = new Set(['', 'none', 'inherit', 'initial', 'unset', 'auto', 'transparent']);

function clampByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
}

export function toHexColor(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const raw = value.trim().toLowerCase();
  if (UNSET_VALUES.has(raw)) return undefined;

  if (NAMED_COLORS[raw]) return NAMED_COLORS[raw];

  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`;
    if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`;
    // 8-digit hex: drop the alpha channel, or the whole color when fully transparent.
    if (/^[0-9a-f]{8}$/.test(hex)) return hex.slice(6) === '00' ? undefined : `#${hex.slice(0, 6)}`;
    return undefined;
  }

  const rgb = raw.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/);
  if (rgb) {
    // A fully transparent color is "no color", not black.
    if (rgb[4] !== undefined && parseFloat(rgb[4]) === 0) return undefined;
    return `#${clampByte(parseFloat(rgb[1]))}${clampByte(parseFloat(rgb[2]))}${clampByte(parseFloat(rgb[3]))}`;
  }

  return undefined;
}

export function toPx(value: string | null | undefined): number | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (UNSET_VALUES.has(raw.toLowerCase())) return undefined;
  const match = raw.match(/^(-?[\d.]+)\s*px$/i) ?? raw.match(/^(-?[\d.]+)$/);
  if (!match) return undefined;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) ? Math.round(parsed) : undefined;
}

export function toPercent(value: string | null | undefined): number | undefined {
  if (!value) return undefined;
  const match = value.trim().match(/^([\d.]+)\s*%$/);
  if (!match) return undefined;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) ? Math.round(parsed) : undefined;
}

export type TPadding = { top: number; right: number; bottom: number; left: number };

// The CSSOM expands the `padding` shorthand for us, so the four longhands are always readable.
// Returns undefined when every side is 0/absent, to avoid writing no-op padding on every block.
// `fallback` is the value a side takes when the inline style leaves it to the stylesheet.
export function parsePadding(style: CSSStyleDeclaration, fallback = 0): TPadding | undefined {
  const padding = {
    top: toPx(style.paddingTop) ?? fallback,
    right: toPx(style.paddingRight) ?? fallback,
    bottom: toPx(style.paddingBottom) ?? fallback,
    left: toPx(style.paddingLeft) ?? fallback,
  };
  const isEmpty = padding.top === 0 && padding.right === 0 && padding.bottom === 0 && padding.left === 0;
  return isEmpty ? undefined : padding;
}

// Blocks have no margin of their own, so a margin in the source can only survive as padding.
export function parseMarginAsPadding(style: CSSStyleDeclaration | undefined): TPadding | undefined {
  if (!style) return undefined;

  const padding = {
    top: toPx(style.marginTop) ?? 0,
    right: toPx(style.marginRight) ?? 0,
    bottom: toPx(style.marginBottom) ?? 0,
    left: toPx(style.marginLeft) ?? 0,
  };
  const isEmpty = padding.top === 0 && padding.right === 0 && padding.bottom === 0 && padding.left === 0;
  return isEmpty ? undefined : padding;
}

export function parseTextAlign(value: string | null | undefined): 'left' | 'center' | 'right' | 'justify' | undefined {
  const raw = value?.trim().toLowerCase();
  if (raw === 'left' || raw === 'center' || raw === 'right' || raw === 'justify') return raw;
  return undefined;
}

// Image/Button/Follow schemas accept only these three.
export function parseHorizontalAlign(value: string | null | undefined): 'left' | 'center' | 'right' | undefined {
  const align = parseTextAlign(value);
  return align === 'justify' ? undefined : align;
}

export function parseFontWeight(value: string | null | undefined): 'bold' | 'normal' | undefined {
  const raw = value?.trim().toLowerCase();
  if (!raw) return undefined;
  if (raw === 'bold' || raw === 'bolder') return 'bold';
  if (raw === 'normal' || raw === 'lighter') return 'normal';
  const numeric = parseInt(raw, 10);
  if (Number.isFinite(numeric)) return numeric >= 600 ? 'bold' : 'normal';
  return undefined;
}

export function parseFontStyle(value: string | null | undefined): 'normal' | 'italic' | undefined {
  const raw = value?.trim().toLowerCase();
  if (raw === 'italic' || raw === 'oblique') return 'italic';
  if (raw === 'normal') return 'normal';
  return undefined;
}

// WYSID writes line-height either unitless ("1.5") or in px ("21px"); the block schema wants
// a unitless multiplier between 0.5 and 3, so px values are resolved against the font size.
export function parseLineHeight(value: string | null | undefined, fontSize?: number): number | undefined {
  if (!value) return undefined;
  const raw = value.trim().toLowerCase();
  if (UNSET_VALUES.has(raw) || raw === 'normal') return undefined;

  let ratio: number | undefined;
  const px = toPx(raw);
  if (raw.endsWith('px') && px !== undefined) {
    if (!fontSize) return undefined;
    ratio = px / fontSize;
  } else {
    const parsed = parseFloat(raw);
    ratio = Number.isFinite(parsed) ? parsed : undefined;
  }

  if (ratio === undefined) return undefined;
  return ratio >= 0.5 && ratio <= 3 ? Math.round(ratio * 100) / 100 : undefined;
}

export function parseTextTransform(
  value: string | null | undefined,
): 'none' | 'uppercase' | 'lowercase' | 'capitalize' | undefined {
  const raw = value?.trim().toLowerCase();
  if (raw === 'uppercase' || raw === 'lowercase' || raw === 'capitalize' || raw === 'none') return raw;
  return undefined;
}

export function parseLineStyle(value: string | null | undefined): 'solid' | 'dotted' | 'dashed' | 'double' | undefined {
  const raw = value?.trim().toLowerCase();
  if (raw === 'solid' || raw === 'dotted' || raw === 'dashed' || raw === 'double') return raw;
  return undefined;
}

// `url("foo.png")` → `foo.png`. Returns undefined for `none` and for unparseable values.
export function parseBackgroundImageUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const match = value.match(/url\(\s*['"]?(.+?)['"]?\s*\)/i);
  return match ? match[1] : undefined;
}

export function parseBackgroundSize(value: string | null | undefined): 'cover' | 'contain' | 'auto' | undefined {
  const raw = value?.trim().toLowerCase();
  if (raw === 'cover' || raw === 'contain' || raw === 'auto') return raw;
  return undefined;
}

export function parseBackgroundRepeat(
  value: string | null | undefined,
): 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y' | undefined {
  const raw = value?.trim().toLowerCase();
  if (raw === 'no-repeat' || raw === 'repeat' || raw === 'repeat-x' || raw === 'repeat-y') return raw;
  return undefined;
}

export function parseBackgroundPosition(
  value: string | null | undefined,
): 'center' | 'top' | 'bottom' | 'left' | 'right' | undefined {
  const raw = value?.trim().toLowerCase().split(/\s+/)[0];
  if (raw === 'center' || raw === 'top' || raw === 'bottom' || raw === 'left' || raw === 'right') return raw;
  return undefined;
}

// WYSID stores backgrounds both as the `bgcolor` attribute (for Outlook) and as inline CSS;
// the inline value wins because that is what the editor UI actually edits.
export function readBackgroundColor(element: Element): string | undefined {
  const inline = toHexColor((element as HTMLElement).style?.backgroundColor);
  return inline ?? toHexColor(element.getAttribute('bgcolor'));
}

export type TBackgroundImageStyle = {
  backgroundImage?: string;
  backgroundSize?: 'cover' | 'contain' | 'auto';
  backgroundRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
  backgroundPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
};

export function readBackgroundImage(element: Element): TBackgroundImageStyle {
  const style = (element as HTMLElement).style;
  const url = parseBackgroundImageUrl(style?.backgroundImage) ?? element.getAttribute('background') ?? undefined;
  if (!url) return {};
  return {
    backgroundImage: url,
    backgroundSize: parseBackgroundSize(style?.backgroundSize),
    backgroundRepeat: parseBackgroundRepeat(style?.backgroundRepeat),
    backgroundPosition: parseBackgroundPosition(style?.backgroundPosition),
  };
}

// Drops keys whose value is undefined so `{...spread}` never writes explicit undefined
// into a document that gets JSON-serialised.
export function compact<T extends object>(source: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) {
      out[key as keyof T] = value as T[keyof T];
    }
  }
  return out;
}

// Returns undefined instead of an empty object, so optional `style`/`props` stay absent.
export function compactOrUndefined<T extends object>(source: T): Partial<T> | undefined {
  const out = compact(source);
  return Object.keys(out).length === 0 ? undefined : out;
}
