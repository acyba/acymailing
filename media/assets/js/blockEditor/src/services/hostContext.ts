import { getCurrentVersion, getVersionType } from './hostVersions';

const globalDocument = window.document;

const readValue = (selector: string): string =>
  (globalDocument.querySelector(selector) as HTMLInputElement | HTMLSelectElement | null)?.value?.trim() ?? '';

function getContentLanguage(): string {
  if (getVersionType() !== 'multilingual') return '';
  const version = getCurrentVersion();

  return version === 'main' ? '' : version;
}

export function getDynamicContext(): Record<string, string> {
  const context: Record<string, string> = {
    campaignId: readValue('#acym__campaign__recipients__form__campaign'),
    campaign_type: readValue('[name="campaign_type"]'),
    followupTrigger: readValue('#acym__followup__trigger'),
    language: getContentLanguage(),
  };

  Object.keys(context).forEach((key) => {
    if (!context[key]) delete context[key];
  });

  return context;
}

export function getPreviewLanguage(): string {
  return getVersionType() === 'multilingual' ? getCurrentVersion() : 'main';
}

export function getPreviewBody(): string {
  return readValue('.acym__hidden__mail__content') || readValue('#editor_content');
}
