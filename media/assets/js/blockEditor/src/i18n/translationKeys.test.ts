import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import translationKeys from '../../translation-keys.json';

// `TKey` already makes tsc refuse a `t()` key that is not in the JSON, so that half needs no test.
// The other half has nothing enforcing it: a key added here but forgotten in the .ini files ships as
// a raw `[ACYM_KEY]` in every language, because Editor\Language reads them at runtime.
function declaredKeys(language: string): Set<string> {
  const file = readFileSync(path.resolve(process.cwd(), '../../../../language', `${language}.com_acym.ini`), 'utf8');

  return new Set([...file.matchAll(/^([A-Z0-9_]+)\s*=/gm)].map((match) => match[1]));
}

describe.each(['en-US', 'fr-FR'])('%s', (language) => {
  it('declares every key the editor asks for', () => {
    const declared = declaredKeys(language);

    expect(translationKeys.filter((key) => !declared.has(key))).toEqual([]);
  });
});
