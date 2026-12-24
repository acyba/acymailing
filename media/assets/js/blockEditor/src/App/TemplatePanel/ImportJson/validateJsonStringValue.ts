import { EditorConfigurationSchema, TEditorConfiguration } from '../../../documents/editor/core';
import { normalizeDocument } from '../../../documents/editor/schema';

type TResult = { error: string; data?: undefined } | { data: TEditorConfiguration; error?: undefined };

export default function validateTextAreaValue(value: string): TResult {
  let jsonObject = undefined;
  try {
    jsonObject = JSON.parse(value);
  } catch {
    return { error: t('ACYM_INVALID_JSON') };
  }

  // Unwrap the versioned envelope (and migrate) before validation, while still accepting a
  // legacy bare record pasted from an older export or the external template example.
  const normalized = normalizeDocument(jsonObject);
  if (!normalized) {
    return { error: t('ACYM_JSON_NOT_AN_EDITOR_EMAIL') };
  }

  const parseResult = EditorConfigurationSchema.safeParse(normalized);
  if (!parseResult.success) {
    return { error: t('ACYM_JSON_NOT_AN_EDITOR_EMAIL') };
  }

  if (!parseResult.data.root) {
    return { error: t('ACYM_JSON_NOT_AN_EDITOR_EMAIL') };
  }

  return { data: parseResult.data };
}
