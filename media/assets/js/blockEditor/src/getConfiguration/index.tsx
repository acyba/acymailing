import { TEditorConfiguration } from '../documents/editor/core';
import { EMAIL_LAYOUT_DEFAULTS } from '../documents/editor/emailDefaults';
import { deserializeDocument } from '../documents/editor/schema';

const EMPTY_EMAIL_MESSAGE: TEditorConfiguration = {
  root: {
    type: 'EmailLayout',
    data: {
      backdropColor: EMAIL_LAYOUT_DEFAULTS.backdropColor,
      canvasColor: EMAIL_LAYOUT_DEFAULTS.canvasColor,
      textColor: EMAIL_LAYOUT_DEFAULTS.textColor,
      fontFamily: EMAIL_LAYOUT_DEFAULTS.fontFamily,
      childrenIds: [],
    },
  },
};

export default function getConfiguration(): TEditorConfiguration {
  const savedEmail = document.getElementById('acym_opened_email') as HTMLInputElement;

  if (savedEmail && savedEmail.value) {
    // Accepts both the versioned envelope and legacy bare records; migrates on read.
    const parsed = deserializeDocument(savedEmail.value);
    if (parsed) {
      return parsed;
    }
    console.error('Failed to load editor configuration: unrecognized document payload');
  }

  return EMPTY_EMAIL_MESSAGE;
}
