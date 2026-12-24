import { SxProps, Theme, alpha } from '@mui/material/styles';

import { BRAND_BLUE, BRAND_GREEN, BRAND_LIGHT_BLUE, MONOSPACE_FONT_FAMILY } from './palette';

// Figma mockup's segmented tabs (Styles / Inspect, top bar): bordered group, the active tab filled light blue
export const SEGMENTED_TABS_SX: SxProps<Theme> = {
  minHeight: 0,
  border: 1,
  borderColor: 'divider',
  borderRadius: 1.5,
  '& .MuiTabs-indicator': { display: 'none' },
  '& .MuiTab-root': { minHeight: 32, py: 0.5, px: 2 },
  '& .MuiTab-root.Mui-selected': { bgcolor: BRAND_LIGHT_BLUE, color: 'primary.main', fontWeight: 700 },
};

// Built from the base theme rather than frozen against the light one: every `theme.palette.*` below
// then follows the colour mode, which is most of what makes the dark interface work.
export const buildComponentsOverrides = (theme: Theme) => ({
  MuiCssBaseline: {
    styleOverrides: `
      address {
        font-style: normal;
      }
      fieldset {
        border: none;
        padding: 0;
      }
      pre {
        font-family: ${MONOSPACE_FONT_FAMILY};
        white-space: pre-wrap;
        font-size: 12px;
      }
    `,
  },
  MuiAlert: {
    styleOverrides: {
      root: { fontSize: theme.typography.pxToRem(14) },
      action: { paddingTop: 0, marginRight: 0 },
      filledSuccess: { backgroundColor: BRAND_GREEN },
    },
  },
  MuiStepLabel: {
    styleOverrides: {
      label: { fontWeight: theme.typography.fontWeightMedium },
    },
  },
  MuiDialog: {
    defaultProps: { fullWidth: true },
  },
  MuiDialogContent: {
    styleOverrides: {
      root: {
        paddingTop: theme.spacing(1),
        paddingBottom: theme.spacing(2),
      },
    },
  },
  MuiDialogTitle: {
    defaultProps: { variant: 'h4' },
    styleOverrides: {
      root: {
        paddingTop: theme.spacing(3),
        paddingBottom: theme.spacing(1),
      },
    },
  },
  MuiDialogActions: {
    styleOverrides: {
      root: {
        borderTop: '1px solid',
        borderTopColor: theme.palette.divider,
        marginTop: theme.spacing(2.5),
        padding: `${theme.spacing(1.5)} ${theme.spacing(3)}`,
      },
    },
  },
  MuiTableCell: {
    styleOverrides: {
      root: {
        ...theme.typography.body2,
        borderColor: theme.palette.divider,
      },
      head: {
        ...theme.typography.overline,
        fontWeight: theme.typography.fontWeightMedium,
        letterSpacing: '0.075em',
        color: theme.palette.text.secondary,
      },
    },
  },
  MuiTableRow: {
    styleOverrides: {
      root: { '&:last-child td': { borderBottom: 0 } },
    },
  },
  MuiAvatar: {
    styleOverrides: {
      root: {
        textTransform: 'uppercase',
        fontSize: theme.typography.pxToRem(14),
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        '&.MuiChip-filledError, &.MuiChip-filledSuccess': {
          fill: theme.palette.primary.contrastText,
        },
      },
      sizeSmall: { borderRadius: theme.spacing(0.5), fontSize: 12 },
      iconSmall: { fontSize: 14, marginLeft: theme.spacing(1) },
      colorSecondary: {
        borderColor: theme.palette.grey[400],
        color: theme.palette.text.secondary,
      },
      label: { fontWeight: theme.typography.fontWeightMedium },
    },
  },
  MuiDrawer: {
    defaultProps: { PaperProps: { elevation: 2 } },
  },
  // Menus, select lists and the color picker are Popovers: their scroll lock hides the side panel's scrollbar and
  // widens the panel by its width. They close on any outside click anyway.
  MuiPopover: {
    defaultProps: { disableScrollLock: true },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: {
        fontSize: theme.typography.pxToRem(12),
        backgroundColor: alpha(theme.palette.text.primary, 0.9),
      },
    },
  },
  MuiSlider: {
    styleOverrides: {
      root: { height: 1 },
      track: { height: 1, border: 'none' },
      rail: { height: 1, backgroundColor: theme.palette.grey[500] },
      mark: { backgroundColor: theme.palette.grey[500] },
      markActive: { height: 0 },
      thumb: {
        height: 16,
        width: 16,
        cursor: 'col-resize',
        '&:hover, &.Mui-active, &.Mui-focusVisible': {
          boxShadow: `0 0 0 4px ${alpha(BRAND_BLUE, 0.2)}`,
        },
        '&:before': { display: 'none' },
      },
    },
  },
  MuiPaper: {
    defaultProps: { elevation: 2, square: true },
  },
  MuiButtonBase: {
    defaultProps: { disableTouchRipple: true, focusRipple: true },
    styleOverrides: {
      root: {
        '&.MuiButton-containedSecondary.Mui-disabled': {
          backgroundColor: theme.palette.action.disabledBackground,
        },
      },
    },
  },
  MuiButtonGroup: {
    defaultProps: { disableElevation: true },
  },
  MuiIconButton: {
    styleOverrides: {
      edgeStart: { marginLeft: theme.spacing(-1) },
      colorSecondary: { color: theme.palette.grey[500] },
    },
  },
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      textPrimary: { color: theme.palette.text.primary },
      textSecondary: { color: theme.palette.text.secondary },
      outlinedPrimary: {
        borderColor: theme.palette.divider,
        color: theme.palette.text.primary,
        '&:hover, &:active, &:focus': {
          borderColor: theme.palette.grey[500],
          color: theme.palette.text.primary,
        },
      },
      containedSecondary: {
        backgroundColor: theme.palette.background.paper,
        border: `1px solid ${theme.palette.divider}`,
        color: theme.palette.text.primary,
        '&:hover, &:active, &:focus': {
          backgroundColor: theme.palette.background.paper,
          borderColor: theme.palette.grey[500],
          color: theme.palette.text.primary,
        },
      },
    },
  },
  // Figma mockup: light bordered group, the chosen option light blue with bold navy text
  MuiToggleButton: {
    styleOverrides: {
      root: {
        paddingLeft: theme.spacing(1.5),
        paddingRight: theme.spacing(1.5),
        borderColor: theme.palette.divider,
        color: theme.palette.text.primary,
        '&.Mui-selected, &.Mui-selected:hover': {
          backgroundColor: BRAND_LIGHT_BLUE,
          color: theme.palette.primary.main,
          fontWeight: 700,
        },
      },
    },
  },
  // Standard fields drawn as boxes (Figma mockup). Styled here rather than switching the 26 fields to
  // "outlined": the standard variant keeps its label above the field, as in the mockup.
  MuiInput: {
    styleOverrides: {
      root: {
        border: `1px solid ${theme.palette.grey[300]}`,
        borderRadius: 6,
        paddingLeft: theme.spacing(1),
        paddingRight: theme.spacing(1),
        backgroundColor: theme.palette.background.paper,
        transition: 'border-color 0.2s',
        '&:before, &:after': { display: 'none' },
        '&:hover:not(.Mui-disabled)': { borderColor: theme.palette.grey[400] },
        '&.Mui-focused': { borderColor: theme.palette.primary.main },
        '&.Mui-error': { borderColor: theme.palette.error.main },
      },
      input: { paddingTop: 6, paddingBottom: 6 },
    },
  },
  MuiInputBase: {
    styleOverrides: {
      root: {
        '&:not(.Mui-disabled, .Mui-error):before': {
          borderBottom: `1px solid ${theme.palette.grey[400]}`,
        },
        '&:hover:not(.Mui-disabled, .Mui-error):before': {
          borderBottom: `1px solid ${theme.palette.grey[500]} !important`,
        },
        '&:after': {
          borderBottom: `1px solid ${theme.palette.text.primary} !important`,
        },
        '&.MuiOutlinedInput-root:not(.Mui-error)': {
          '& fieldset': {
            borderColor: theme.palette.grey[300],
            transition: 'border-color 0.2s',
          },
        },
        '&.MuiOutlinedInput-root:not(.Mui-disabled, .Mui-error)': {
          '&:hover fieldset': { borderColor: theme.palette.grey[400] },
          '&.Mui-focused fieldset': {
            borderColor: theme.palette.text.secondary,
            borderWidth: 1,
          },
        },
      },
      input: {
        fontSize: theme.typography.pxToRem(14),
        '&.Mui-disabled': {
          WebkitTextFillColor: 'inherit',
          color: theme.palette.text.secondary,
        },
      },
      inputSizeSmall: {},
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      notchedOutline: {
        '& legend': { fontSize: '0.85em', maxWidth: '100%' },
      },
    },
  },
  MuiInputAdornment: {
    styleOverrides: {
      root: {
        '& .MuiTypography-root': {
          fontSize: theme.typography.pxToRem(14),
          color: theme.palette.text.secondary,
        },
      },
    },
  },
  MuiInputLabel: {
    defaultProps: { shrink: true },
    styleOverrides: {
      shrink: {
        transform: 'scale(0.85)',
        fontWeight: theme.typography.fontWeightMedium,
        '&.Mui-focused': { color: theme.palette.text.primary },
        '&.MuiInputLabel-standard': {
          transform: 'translate(0, -4px) scale(0.85)',
          color: theme.palette.text.secondary,
        },
        '&.MuiInputLabel-outlined': {
          transform: 'translate(15px, -8px) scale(0.85)',
        },
      },
    },
  },
  MuiTabs: {
    defaultProps: { variant: 'scrollable' },
    styleOverrides: {
      indicator: { height: 1, backgroundColor: theme.palette.text.primary },
    },
  },
  MuiTab: {
    styleOverrides: {
      root: {
        textTransform: 'none',
        minWidth: theme.spacing(2),
        paddingLeft: theme.spacing(1.5),
        paddingRight: theme.spacing(1.5),
        fontSize: theme.typography.pxToRem(14),
        fontFamily: theme.typography.fontFamily,
        lineHeight: 1.5,
        fontWeight: theme.typography.fontWeightMedium,
        transition: 'color 0.2s',
        '&.Mui-selected': { color: theme.palette.text.primary },
        '&:hover': { color: theme.palette.text.primary },
      },
    },
  },
  MuiCard: {
    styleOverrides: { root: { borderRadius: 0 } },
  },
  MuiCardHeader: {
    styleOverrides: {
      title: {
        fontSize: theme.typography.pxToRem(18),
        fontWeight: theme.typography.fontWeightMedium,
      },
    },
  },
});

export const buildTypographyExtension = (theme: Theme) => ({
  fontFamily: theme.typography.fontFamily,
  h1: {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.pxToRem(40),
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
    fontWeight: theme.typography.fontWeightMedium,
  },
  h2: {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.pxToRem(32),
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
    fontWeight: theme.typography.fontWeightMedium,
  },
  h3: {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.pxToRem(24),
    lineHeight: 1.5,
    letterSpacing: '-0.01em',
    fontWeight: theme.typography.fontWeightMedium,
  },
  h4: {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.pxToRem(20),
    lineHeight: 1.5,
    letterSpacing: '-0.01em',
    fontWeight: theme.typography.fontWeightMedium,
  },
  h5: {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.pxToRem(18),
    lineHeight: 1.5,
    letterSpacing: '-0.01em',
    fontWeight: theme.typography.fontWeightMedium,
  },
  h6: {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.pxToRem(16),
    lineHeight: 1.5,
    letterSpacing: '-0.005em',
    fontWeight: theme.typography.fontWeightMedium,
  },
  body1: { fontSize: theme.typography.pxToRem(14) },
  body2: { fontSize: theme.typography.pxToRem(12) },
  overline: {
    fontWeight: theme.typography.fontWeightMedium,
    letterSpacing: '0.05em',
  },
  button: {
    textTransform: 'none',
    fontWeight: theme.typography.fontWeightMedium,
    lineHeight: 1.5,
  },
  caption: { letterSpacing: 0, lineHeight: 1.5 },
});

export const SHADOWS_EXTENSION = [
  'none',
  '0px 4px 15px rgba(33, 36, 67, 0.04), 0px 0px 2px rgba(33, 36, 67, 0.04), 0px 0px 1px rgba(33, 36, 67, 0.04)',
  '0px 10px 20px rgba(33, 36, 67, 0.04), 0px 2px 6px rgba(33, 36, 67, 0.04), 0px 0px 1px rgba(33, 36, 67, 0.04)',
  '0px 16px 24px rgba(33, 36, 67, 0.05), 0px 2px 6px rgba(33, 36, 67, 0.05), 0px 0px 1px rgba(33, 36, 67, 0.05)',
  '0px 24px 32px rgba(33, 36, 67, 0.06), 0px 16px 24px rgba(33, 36, 67, 0.06), 0px 4px 8px rgba(33, 36, 67, 0.06)',
  ...Array(20).fill('none'),
];
