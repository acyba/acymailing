import { describe, expect, it } from 'vitest';

import { DEFAULT_GLOBAL_STYLES, generateStylesheet, parseSettingsFromWysid, serializeSettingsToWysid } from './globalStylesTypes';

const withDarkMode = (enabled: boolean) => ({
  ...DEFAULT_GLOBAL_STYLES,
  darkMode: { enabled, backgroundColor: '#101014', textColor: '#F5F5F5', linkColor: '#8AB4F8' },
});

describe('dark mode stylesheet', () => {
  it('emits nothing while it is off — MailerHelper then sends `color-scheme: only light`', () => {
    expect(generateStylesheet(withDarkMode(false))).not.toContain('prefers-color-scheme');
  });

  it('paints the two page surfaces and the elements of the Typography section', () => {
    const css = generateStylesheet(withDarkMode(true));

    expect(css).toContain('@media (prefers-color-scheme: dark) {');
    expect(css).toContain('.acym-email-wrapper, #acym-email-canvas { background-color: #101014 !important; }');
    expect(css).toContain('.acym-email-wrapper p');
    expect(css).toContain('color: #F5F5F5 !important;');
    expect(css).toContain('color: #8AB4F8 !important;');
  });

  it('steps around the button, which paints its own colours in both schemes', () => {
    const css = generateStylesheet(withDarkMode(true));

    expect(css).toContain('a:not(.acym-button)');
    expect(css).toContain('span:not(.acym_link):not(.acym-button-label)');
  });

  it('survives the round-trip through the mail.settings column', () => {
    const { settings, mainColors } = serializeSettingsToWysid(withDarkMode(true));

    expect(parseSettingsFromWysid(settings, mainColors).darkMode).toEqual(withDarkMode(true).darkMode);
  });

  it('falls back to the defaults when the stored settings know nothing about it', () => {
    expect(parseSettingsFromWysid('{"p":{"font-size":"12px"}}', '').darkMode).toEqual(DEFAULT_GLOBAL_STYLES.darkMode);
  });
});
