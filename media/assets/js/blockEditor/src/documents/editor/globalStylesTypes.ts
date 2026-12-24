import { findFontFamilyKey, resolveFontFamily } from '../blocks/helpers/fontFamily';
import { EMAIL_MOBILE_BREAKPOINT } from './emailDefaults';

export type TElementStyle = {
  fontFamily?: string | null;
  fontSize?: string;
  fontWeight?: string;
  fontStyle?: string;
  lineHeight?: string;
  color?: string;
};

export type TElementType = 'p' | 'a' | 'span.acym_link' | 'li' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export const ELEMENT_TYPES: TElementType[] = ['p', 'a', 'span.acym_link', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

// The mail's backgrounds live on the EmailLayout root block, not here: they must be inline to survive
// clients that drop <style>.
// Opt-in: a mail that declares nothing is served `color-scheme: only light` by
// MailerHelper::finalizeHtmlStructure(), which stops clients from inverting it on their own terms.
// Enabling it swaps the two page surfaces and the Typography elements; colours set on a block are left alone.
export type TDarkMode = {
  enabled: boolean;
  backgroundColor: string;
  textColor: string;
  linkColor: string;
};

export type TGlobalStyles = {
  elements: Partial<Record<TElementType, TElementStyle>>;
  mainColors: [string, string, string];
  customCss: string;
  defaultFont: string;
  contentPadding: { top: number; bottom: number; left: number; right: number };
  darkMode: TDarkMode;
};

export const DEFAULT_GLOBAL_STYLES: TGlobalStyles = {
  elements: {
    p: { fontFamily: 'MODERN_SANS', fontSize: '14px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    a: { fontFamily: 'MODERN_SANS', fontSize: '14px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#0000F1' },
    'span.acym_link': { fontFamily: 'MODERN_SANS', fontSize: '14px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#0000F1' },
    li: { fontFamily: 'MODERN_SANS', fontSize: '14px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    h1: { fontFamily: 'MODERN_SANS', fontSize: '34px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    h2: { fontFamily: 'MODERN_SANS', fontSize: '30px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    h3: { fontFamily: 'MODERN_SANS', fontSize: '28px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    h4: { fontFamily: 'MODERN_SANS', fontSize: '24px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    h5: { fontFamily: 'MODERN_SANS', fontSize: '20px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
    h6: { fontFamily: 'MODERN_SANS', fontSize: '18px', fontWeight: 'normal', lineHeight: 'inherit', fontStyle: 'normal', color: '#000000' },
  },
  mainColors: ['#999999', '#999999', '#999999'],
  customCss: '',
  defaultFont: 'MODERN_SANS',
  // 32px: the backdrop padding before it became configurable, so new mails keep that look.
  contentPadding: { top: 32, bottom: 32, left: 0, right: 0 },
  darkMode: { enabled: false, backgroundColor: '#1F1F21', textColor: '#FFFFFF', linkColor: '#8AB4F8' },
};

// WYSID stores element styles keyed by selector (p, a, h1, …) with CSS property
// names (font-family, font-size, …). Font values may be a FONT_FAMILY_NAMES key
// or a legacy raw CSS stack/font name — both are accepted.
export function parseSettingsFromWysid(settingsJson: string, mainColors: string): TGlobalStyles {
  const defaultElements: Partial<Record<TElementType, TElementStyle>> = {};
  for (const key of ELEMENT_TYPES) {
    defaultElements[key] = { ...DEFAULT_GLOBAL_STYLES.elements[key] };
  }
  const styles: TGlobalStyles = { ...DEFAULT_GLOBAL_STYLES, elements: defaultElements };

  if (mainColors) {
    const parts = mainColors.split(',');
    styles.mainColors = [
      parts[0] || DEFAULT_GLOBAL_STYLES.mainColors[0],
      parts[1] || DEFAULT_GLOBAL_STYLES.mainColors[1],
      parts[2] || DEFAULT_GLOBAL_STYLES.mainColors[2],
    ];
  }

  if (!settingsJson) return styles;

  try {
    const parsed = JSON.parse(settingsJson);

    for (const key of ELEMENT_TYPES) {
      if (parsed[key]) {
        const src = parsed[key];
        const def = DEFAULT_GLOBAL_STYLES.elements[key];
        styles.elements[key] = {
          fontFamily: src['font-family'] ? (findFontFamilyKey(src['font-family']) ?? def?.fontFamily) : def?.fontFamily,
          fontSize: src['font-size'] ?? def?.fontSize,
          fontWeight: src['font-weight'] ?? def?.fontWeight,
          fontStyle: src['font-style'] ?? def?.fontStyle,
          lineHeight: src['line-height'] ?? def?.lineHeight,
          color: src['color'] ?? def?.color,
        };
      }
    }

    if (parsed['default']?.['font-family']) {
      styles.defaultFont = findFontFamilyKey(parsed['default']['font-family']) ?? DEFAULT_GLOBAL_STYLES.defaultFont;
    }

    if (parsed['contentPadding']) {
      styles.contentPadding = {
        top: parseInt(parsed['contentPadding']['top'] ?? '0', 10),
        bottom: parseInt(parsed['contentPadding']['bottom'] ?? '0', 10),
        left: parseInt(parsed['contentPadding']['left'] ?? '0', 10),
        right: parseInt(parsed['contentPadding']['right'] ?? '0', 10),
      };
    }

    // Block-editor-only key; WYSID never writes it and ignores it when it reads the same column.
    if (typeof parsed['customCss'] === 'string') {
      styles.customCss = parsed['customCss'];
    }

    if (parsed['darkMode']) {
      const src = parsed['darkMode'];
      const def = DEFAULT_GLOBAL_STYLES.darkMode;
      styles.darkMode = {
        enabled: src['enabled'] === true || src['enabled'] === 'true' || src['enabled'] === 1 || src['enabled'] === '1',
        backgroundColor: src['backgroundColor'] ?? def.backgroundColor,
        textColor: src['textColor'] ?? def.textColor,
        linkColor: src['linkColor'] ?? def.linkColor,
      };
    }
  } catch {
    // Invalid JSON, use defaults
  }

  return styles;
}

// Inverse of parseSettingsFromWysid. The block editor persists its global styles into the very
// same `mail.settings` column WYSID uses (as autosave reuses `mail.autosave`), so a converted
// email keeps its palette and fonts across reloads without a new storage location.
export function serializeSettingsToWysid(styles: TGlobalStyles): { settings: string; mainColors: string } {
  const settings: Record<string, unknown> = {
    default: { 'font-family': styles.defaultFont },
    contentPadding: {
      top: String(styles.contentPadding.top),
      bottom: String(styles.contentPadding.bottom),
      left: String(styles.contentPadding.left),
      right: String(styles.contentPadding.right),
    },
    customCss: styles.customCss,
    darkMode: styles.darkMode,
  };

  for (const key of ELEMENT_TYPES) {
    const element = styles.elements[key];
    if (!element) continue;
    settings[key] = {
      'font-family': element.fontFamily,
      'font-size': element.fontSize,
      'font-weight': element.fontWeight,
      'font-style': element.fontStyle,
      'line-height': element.lineHeight,
      color: element.color,
    };
  }

  return { settings: JSON.stringify(settings), mainColors: styles.mainColors.join(',') };
}

// Skips unset properties and no-op defaults (font-style: normal, line-height: inherit).
export function buildElementCssProps(el: TElementStyle | undefined): string[] {
  if (!el) return [];
  const props: string[] = [];
  const resolvedFont = resolveFontFamily(el.fontFamily);
  if (resolvedFont) props.push(`font-family: ${resolvedFont}`);
  if (el.fontSize) props.push(`font-size: ${el.fontSize}`);
  if (el.fontWeight) props.push(`font-weight: ${el.fontWeight}`);
  if (el.fontStyle && el.fontStyle !== 'normal') props.push(`font-style: ${el.fontStyle}`);
  if (el.lineHeight && el.lineHeight !== 'inherit') props.push(`line-height: ${el.lineHeight}`);
  if (el.color) props.push(`color: ${el.color}`);
  return props;
}

export function buildElementCssRule(selector: string, el: TElementStyle | undefined): string {
  const props = buildElementCssProps(el);
  return props.length > 0 ? `${selector} { ${props.join('; ')}; }\n` : '';
}

// Class of WYSID's "Don't apply 'a' tag style settings" (tinymce.js link_class_list), kept so converted emails keep it
export const NO_STYLE_LINK_CLASS = 'acym__wysid__content-no-settings-style';

// Stacks ColumnsContainer cells vertically. `!important` is required: display/width/gutters are
// inline on the tds, and only an !important stylesheet rule beats an inline style.
const STACK_DECLARATIONS = 'display: block !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;';

// Blocks whose images shrink with the screen on mobile
export const FLUID_IMAGES_CLASS = 'acym-fluid-images';

// Classes the dark @media has to step around: a button paints its own colours in both schemes.
export const BUTTON_LINK_CLASS = 'acym-button';
export const BUTTON_LABEL_CLASS = 'acym-button-label';

const DARK_SCOPE = '.acym-email-wrapper';
const DARK_TEXT_SELECTORS = ['td', 'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', `span:not(.acym_link):not(.${BUTTON_LABEL_CLASS})`];
const DARK_LINK_SELECTORS = [`a:not(.${BUTTON_LINK_CLASS})`, 'span.acym_link'];

const scoped = (selectors: string[]) => selectors.map((selector) => `${DARK_SCOPE} ${selector}`).join(', ');

// `!important` is what makes this work at all: every colour the renderer emits is an inline style,
// and only an important rule in a stylesheet beats one. The @media travels to the sent <head> by
// the same route as the mobile stacking one (see below), which is also what keeps these classes
// alive through HtmlPruner.
function buildDarkModeCss(dark: TDarkMode | undefined): string {
  if (!dark?.enabled) return '';

  return (
    '@media (prefers-color-scheme: dark) {\n' +
    `  ${DARK_SCOPE}, #acym-email-canvas { background-color: ${dark.backgroundColor} !important; }\n` +
    `  ${scoped(DARK_TEXT_SELECTORS)} { color: ${dark.textColor} !important; }\n` +
    `  ${scoped(DARK_LINK_SELECTORS)} { color: ${dark.linkColor} !important; }\n` +
    '}\n'
  );
}

export function generateStylesheet(styles: TGlobalStyles, includeDarkMode = true): string {
  let css = '';

  for (const key of ELEMENT_TYPES) {
    // :not() is inlinable by Emogrifier, which then lets HtmlPruner drop the class from the sent email
    css += buildElementCssRule(key === 'a' ? `a:not(.${NO_STYLE_LINK_CLASS})` : key, styles.elements[key]);
  }

  // Reset Outlook repris de WYSID (`foundation_email.scss`) : Word ajoute ses propres gouttières autour
  // de chaque table et recalcule les interlignes. Sélecteurs d'éléments, donc inlinés par Emogrifier :
  // ils survivent même si le <style> saute en route.
  css += 'table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }\n';
  css += 'img { -ms-interpolation-mode: bicubic; }\n';
  // `mso-hyphenate` : dans une textbox VML, Word applique sa césure et coupe les mots en plein milieu.
  // Aucun autre client ne connaît la propriété.
  css += 'td, div, p, h1, h2, h3, h4, h5, h6, a, li { mso-line-height-rule: exactly; mso-hyphenate: none; }\n';

  // Mobile stacking. The patched CssInliner hands the @media to $acymailingEmogrifiedMediaCSS and
  // MailerHelper::finalizeHtmlStructure() re-injects it into the sent <head>; it is also why HtmlPruner
  // keeps the .acym-stack-col classes. The .acym-force-mobile twin serves the editor's mobile preview,
  // where the viewport does not shrink; it matches nothing in a sent email.
  css += `@media only screen and (max-width: ${EMAIL_MOBILE_BREAKPOINT}px) { .acym-stack-col { ${STACK_DECLARATIONS} } }\n`;
  css += `.acym-force-mobile .acym-stack-col { ${STACK_DECLARATIONS} }\n`;
  // Le canvas porte sa largeur en attribut HTML, seule forme que le moteur Word n'ignore pas. Cette
  // règle lui rend sa fluidité sous le point de rupture, par le même chemin que l'empilement mobile.
  css += `@media only screen and (max-width: ${EMAIL_MOBILE_BREAKPOINT}px) { #acym-email-canvas { width: 100% !important; } }\n`;
  // Add-ons (ImageHelper) write `max-width:532px` inline on their images, which keeps the whole canvas at its desktop width
  // on a phone. Not on every img: a percentage max-width lets a table cell crush a small logo next to text.
  const fluidImage = `.${FLUID_IMAGES_CLASS} img { max-width: 100% !important; }`;
  // The height follows only when both sizes are set, else a shrunk image is squashed
  const fluidHeight = `.${FLUID_IMAGES_CLASS} img[width][height] { height: auto !important; }`;
  css += `@media only screen and (max-width: ${EMAIL_MOBILE_BREAKPOINT}px) { ${fluidImage} ${fluidHeight} }\n`;
  css += `.acym-force-mobile ${fluidImage} .acym-force-mobile ${fluidHeight}\n`;

  // Not in the editor canvas: it shows the mail as authored, and flipping it because the designer's
  // own OS is in dark mode would make the colours they are picking unreadable. The preview iframe
  // and the sent email both run the full sheet.
  if (includeDarkMode) {
    css += buildDarkModeCss(styles.darkMode);
  }

  const { top, bottom, left, right } = styles.contentPadding;
  if (top !== 0 || bottom !== 0 || left !== 0 || right !== 0) {
    // On the backdrop, not the canvas: WYSID pads .acym__wysid__template__content, so the margin
    // shows the backdrop colour. On the white canvas it read as blank bands above and below.
    css += `.acym-email-backdrop { padding: ${top}px ${right}px ${bottom}px ${left}px; }\n`;
  }

  if (styles.customCss) {
    css += '\n' + styles.customCss + '\n';
  }

  return css;
}
