// Multilingual / A/B edition lives on the host page (back/Partial/editor/versions.php + editor_versions.js),
// outside the editor: these helpers are the React side of it.
const globalDocument = window.document;

type THostVersions = { storeCurrentValues?: () => void };

const readInput = (selector: string): string =>
  (globalDocument.querySelector(selector) as HTMLInputElement | null)?.value ?? '';

const readVersion = (code: string, field: string): string => readInput(`input[name="versions[${code}][${field}]"]`);

export function getVersionType(): 'multilingual' | 'abtest' | null {
  const type = readInput('input[name="version_type"]');
  return type === 'multilingual' || type === 'abtest' ? type : null;
}

export function getCurrentVersion(): string {
  return readInput('#current_version') || 'main';
}

// The autosave endpoint only knows translations: an A/B variant's draft would land in the main mail's row
export function getAutosaveLanguage(): string | null {
  const version = getCurrentVersion();
  return getVersionType() === 'abtest' && version !== 'main' ? null : version;
}

// Copies the open version (subject, body, document...) into its versions[code][...] inputs before a save
export function storeCurrentVersion(): void {
  (window as unknown as { acym_editorWysidVersions?: THostVersions }).acym_editorWysidVersions?.storeCurrentValues?.();
}

// The server saves the main mail from the editor_* fields and the other versions from versions[code][...]:
// while another version is open, the main one is posted from its stored copy.
export function applyMainVersion(formData: FormData): void {
  if (!getVersionType() || getCurrentVersion() === 'main') return;

  formData.set('editor_content', readVersion('main', 'content'));
  formData.set('editor_content_json', readVersion('main', 'content_json'));
  formData.set('editor_settings', readVersion('main', 'settings'));
  formData.set('mail[subject]', readVersion('main', 'subject'));
  formData.set('mail[preheader]', readVersion('main', 'preview'));
  formData.set('current_version', 'main');
}
