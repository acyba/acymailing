import { beforeEach, describe, expect, it } from 'vitest';

import { getDynamicContext, getPreviewLanguage } from './hostContext';

const host = window.document;

function page(fields: Record<string, string>) {
  host.body.innerHTML = `
    <input id="acym__campaign__recipients__form__campaign" value="${fields.campaignId ?? ''}">
    <input name="campaign_type" value="${fields.campaignType ?? ''}">
    <input id="acym__followup__trigger" value="${fields.followupTrigger ?? ''}">
    ${fields.versionType ? `<input name="version_type" value="${fields.versionType}">` : ''}
    ${fields.version ? `<input id="current_version" value="${fields.version}">` : ''}
  `;
}

describe('getDynamicContext', () => {
  beforeEach(() => page({}));

  it('drops what the page does not carry', () => {
    expect(getDynamicContext()).toEqual({});
  });

  it('reads the campaign context WYSID reads', () => {
    page({ campaignId: '12', campaignType: 'auto', followupTrigger: 'woocommerce_purchase' });

    expect(getDynamicContext()).toEqual({
      campaignId: '12',
      campaign_type: 'auto',
      followupTrigger: 'woocommerce_purchase',
    });
  });

  // |language:main filters on a language no element has: every add-on would return nothing
  it('never sends a language that is not one', () => {
    page({ version: 'main', versionType: 'multilingual' });
    expect(getDynamicContext().language).toBeUndefined();

    page({ version: 'B', versionType: 'abtest' });
    expect(getDynamicContext().language).toBeUndefined();

    page({ version: 'fr_FR' });
    expect(getDynamicContext().language).toBeUndefined();
  });

  it('sends the language of a translation', () => {
    page({ version: 'fr_FR', versionType: 'multilingual' });

    expect(getDynamicContext().language).toBe('fr_FR');
  });
});

describe('getPreviewLanguage', () => {
  // createDummyEmailObject maps "main" to the default newsletter language
  it('keeps main for a translation and falls back everywhere else', () => {
    page({ version: 'main', versionType: 'multilingual' });
    expect(getPreviewLanguage()).toBe('main');

    page({ version: 'fr_FR', versionType: 'multilingual' });
    expect(getPreviewLanguage()).toBe('fr_FR');

    page({ version: 'B', versionType: 'abtest' });
    expect(getPreviewLanguage()).toBe('main');
  });
});
