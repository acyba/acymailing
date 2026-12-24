// Matches WYSID, which builds on Foundation for Emails ($global-width: 580px — see
// media/assets/scss/libraries/foundation-emails/settings/_settings.scss and
// global/editor_wysid/_templateDesign.scss). Keeping the two editors identical means a converted
// email keeps its proportions, and column widths derived from this stay in step.
export const EMAIL_CANVAS_WIDTH = 580;

// Foundation's stacking breakpoint (WYSID inherits it — see foundation_email.min.css,
// `@media only screen and (max-width:596px)`). Same value so a converted email stacks
// at the same width it always did.
export const EMAIL_MOBILE_BREAKPOINT = 596;

export const EMAIL_LAYOUT_DEFAULTS = {
  backdropColor: '#F5F5F5',
  canvasColor: '#FFFFFF',
  textColor: '#262626',
  fontFamily: 'MODERN_SANS',
} as const;
