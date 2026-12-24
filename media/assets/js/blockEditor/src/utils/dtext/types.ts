export type DTextSpanInfo = {
  dtextId: string;
  openTag: string;
  closeTag?: string;
  displayText?: string;
};

export const DTEXT_SPAN_CLASS = 'acym_dynamic_text';
export const DTEXT_REMOVE_CLASS = 'acym_dynamic_remove';

// Zero-width space inserted after each DText span so the caret can land between
// a contenteditable=false span and the end of its parent line. Stripped on export.
export const DTEXT_BOUNDARY_CHAR = '​';
