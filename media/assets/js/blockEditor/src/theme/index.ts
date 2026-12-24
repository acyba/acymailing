import { createTheme } from '@mui/material/styles';

import { BASE_THEME, PALETTE_EXTENSION } from './palette';
import { SHADOWS_EXTENSION, buildComponentsOverrides, buildTypographyExtension } from './components';

const THEME = createTheme(BASE_THEME, {
  palette: PALETTE_EXTENSION,
  components: buildComponentsOverrides(BASE_THEME),
  typography: buildTypographyExtension(BASE_THEME),
  shadows: SHADOWS_EXTENSION,
});

export function getTheme() {
  return THEME;
}

// A tooltip attaches to document.body by default: outside the shadow root it gets none of the editor's styles and stays invisible
export function getEditorTheme(container: HTMLElement) {
  return createTheme(THEME, {
    components: { MuiTooltip: { defaultProps: { PopperProps: { container: () => container } } } },
  });
}
