import {createTheme, darken, lighten} from '@mui/material/styles';

// Figma « Feature - Editeur » palette: Bleu nuit, Bleu, Bleu clair
export const BRAND_NAVY = '#01095E';
export const BRAND_BLUE = '#00A4FF';
export const BRAND_LIGHT_BLUE = '#DAF0FE';
export const BRAND_GREEN = '#1F8466';
export const BRAND_RED = '#E81212';
export const BRAND_YELLOW = '#F6DC9F';
export const BRAND_PURPLE = '#6C0E7C';
export const BRAND_BROWN = '#CC996C';

// Lato is declared by AcyMailing's back_global.css (@font-face at document level, so the shadow root sees it)
export const STANDARD_FONT_FAMILY =
    'Lato, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"';
export const MONOSPACE_FONT_FAMILY =
    'ui-monospace, Menlo, Monaco, "Cascadia Mono", "Segoe UI Mono", "Roboto Mono", "Oxygen Mono", "Ubuntu Monospace", "Source Code Pro", "Fira Mono", "Droid Sans Mono", "Courier New", monospace';

export const BASE_THEME = createTheme({
    palette: {
        background: {default: '#f2f5f7'},
        // Here and not in PALETTE_EXTENSION: only createTheme's first pass derives light/dark/contrastText.
        // Navy, not the bright blue: white text on #00A4FF fails contrast.
        primary: {main: BRAND_NAVY},
        text: {primary: '#303E46', secondary: '#4F4F4F'},
    },
    typography: {fontFamily: STANDARD_FONT_FAMILY},
});

export const PALETTE_EXTENSION = {
    brand: {
        navy: BRAND_NAVY,
        blue: BRAND_BLUE,
        lightBlue: BRAND_LIGHT_BLUE,
        red: BRAND_RED,
        green: BRAND_GREEN,
        yellow: BRAND_YELLOW,
        purple: BRAND_PURPLE,
        brown: BRAND_BROWN,
    },
    success: {
        main: BRAND_GREEN,
        light: lighten(BRAND_GREEN, 0.15),
        dark: darken(BRAND_GREEN, 0.15),
    },
    error: {
        main: BRAND_RED,
        light: lighten(BRAND_RED, 0.15),
        dark: darken(BRAND_RED, 0.15),
    },
    cadet: {
        100: '#F9FAFB',
        200: '#F2F5F7',
        300: '#DCE4EA',
        400: '#A8BBCA',
        500: '#6A8BA4',
    },
    highlight: {
        100: lighten(BRAND_YELLOW, 0.8),
        200: lighten(BRAND_YELLOW, 0.6),
        300: lighten(BRAND_YELLOW, 0.4),
        400: lighten(BRAND_YELLOW, 0.2),
        500: BRAND_YELLOW,
    },
    info: {main: BRAND_BLUE},
};

