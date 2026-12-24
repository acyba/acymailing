import type { TKey } from '@/i18n/t';

export const FONT_FAMILY_NAMES = [
    'ARIAL',
    'HELVETICA',
    'VERDANA',
    'TAHOMA',
    'TREBUCHET_MS',
    'GEORGIA',
    'TIMES_NEW_ROMAN',
    'COURIER_NEW',
    'IMPACT',
    'MODERN_SANS',
    'BOOK_SANS',
    'ORGANIC_SANS',
    'GEOMETRIC_SANS',
    'HEAVY_SANS',
    'ROUNDED_SANS',
    'MODERN_SERIF',
    'BOOK_SERIF',
    'MONOSPACE',
] as const;

export type FontFamilyKey = (typeof FONT_FAMILY_NAMES)[number];

type FontFamily = { key: FontFamilyKey; label: string; labelKey?: TKey; value: string };

const DEFS: Record<FontFamilyKey, { label: string; labelKey?: TKey; value: string }> = {
    ARIAL: { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
    HELVETICA: { label: 'Helvetica', value: 'Helvetica, Arial, sans-serif' },
    VERDANA: { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
    TAHOMA: { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
    TREBUCHET_MS: { label: 'Trebuchet MS', value: '"Trebuchet MS", Tahoma, sans-serif' },
    GEORGIA: { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
    TIMES_NEW_ROMAN: { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
    COURIER_NEW: { label: 'Courier New', value: '"Courier New", Courier, monospace' },
    IMPACT: { label: 'Impact', value: 'Impact, "Arial Black", sans-serif' },
    MODERN_SANS: { labelKey: 'ACYM_FONT_MODERN_SANS', label: 'Modern sans', value: '"Helvetica Neue", "Arial Nova", "Nimbus Sans", Arial, sans-serif' },
    BOOK_SANS: { labelKey: 'ACYM_FONT_BOOK_SANS', label: 'Book sans', value: 'Optima, Candara, "Noto Sans", source-sans-pro, sans-serif' },
    ORGANIC_SANS: { labelKey: 'ACYM_FONT_ORGANIC_SANS', label: 'Organic sans', value: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", source-sans-pro, sans-serif' },
    GEOMETRIC_SANS: { labelKey: 'ACYM_FONT_GEOMETRIC_SANS', label: 'Geometric sans', value: 'Avenir, "Avenir Next LT Pro", Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif' },
    HEAVY_SANS: { labelKey: 'ACYM_FONT_HEAVY_SANS', label: 'Heavy sans', value: 'Bahnschrift, "DIN Alternate", "Franklin Gothic Medium", "Nimbus Sans Narrow", sans-serif-condensed, sans-serif' },
    ROUNDED_SANS: { labelKey: 'ACYM_FONT_ROUNDED_SANS', label: 'Rounded sans', value: 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Comfortaa, Manjari, "Arial Rounded MT Bold", Calibri, source-sans-pro, sans-serif' },
    MODERN_SERIF: { labelKey: 'ACYM_FONT_MODERN_SERIF', label: 'Modern serif', value: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, serif' },
    BOOK_SERIF: { labelKey: 'ACYM_FONT_BOOK_SERIF', label: 'Book serif', value: '"Iowan Old Style", "Palatino Linotype", "URW Palladio L", P052, serif' },
    MONOSPACE: { labelKey: 'ACYM_FONT_MONOSPACE', label: 'Monospace', value: '"Nimbus Mono PS", "Courier New", "Cutive Mono", monospace' },
};

export const FONT_FAMILIES: readonly FontFamily[] = FONT_FAMILY_NAMES.map((key) => ({ key, ...DEFS[key] }));

// Real font names stay as they are; the generic stacks are described in the user's language (at render time, once translations are loaded)
export function getFontFamilyLabel(font: FontFamily): string {
    return font.labelKey ? t(font.labelKey, font.label) : font.label;
}

const DEFAULT_KEY: FontFamilyKey = 'MODERN_SANS';

const MAP: Record<string, string> = Object.fromEntries(FONT_FAMILIES.map((f) => [f.key, f.value]));

// Returns the CSS stack for a key, or undefined for null/'inherit' so the caller
// can omit the inline `font-family` and let the CSS cascade resolve it.
export function resolveFontFamily(key: string | null | undefined): string | undefined {
    if (!key || key === 'inherit') return undefined;
    return MAP[key];
}

// Always returns a CSS stack. Use only for the root wrapper where a concrete
// value must be emitted so descendants have something to inherit.
export function getFontFamily(key: string | null | undefined): string {
    return resolveFontFamily(key) ?? MAP[DEFAULT_KEY];
}

function headFont(stack: string): string {
    return (stack.split(',')[0] ?? '').toLowerCase().replace(/['"]/g, '').trim();
}

// Reverse-lookup used when loading legacy WYSID storage that may contain a raw
// CSS stack or a single font name instead of a key.
export function findFontFamilyKey(value: string | null | undefined): FontFamilyKey | null {
    if (!value) return null;
    if (MAP[value]) return value as FontFamilyKey;
    const exact = FONT_FAMILIES.find((f) => f.value === value);
    if (exact) return exact.key;
    const needle = value.toLowerCase().replace(/['"]/g, '').trim();
    if (!needle) return null;

    // "Helvetica" must resolve to HELVETICA, not to ARIAL — whose stack merely lists Helvetica
    // as a fallback. Label and head-of-stack matches therefore run before the substring scan.
    const byLabel = FONT_FAMILIES.find((f) => f.label.toLowerCase() === needle);
    if (byLabel) return byLabel.key;

    const head = headFont(needle);
    const byHead = FONT_FAMILIES.find((f) => headFont(f.value) === head);
    if (byHead) return byHead.key;

    return FONT_FAMILIES.find((f) => f.value.toLowerCase().includes(needle))?.key ?? null;
}
