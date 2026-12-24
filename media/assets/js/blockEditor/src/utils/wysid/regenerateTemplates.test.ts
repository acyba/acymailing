import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { convertWysidHtmlToBlocks } from './convert';
import { serializeDocument } from '@/documents/editor/schema';

const TEMPLATES = ['Car', 'Company', 'Event', 'Food', 'Shop', 'Special_deals', 'Travel'];

const META_PATTERN = /<meta name="blocksJson" content="[^"]*" \/>/;

function templatePath(name: string): string {
  return path.resolve(process.cwd(), '../../../../back/templates', name, 'template.html');
}

describe('shipped templates', () => {
  it.runIf(process.env.ACYM_REGENERATE_TEMPLATES === '1')('carry the document the converter produces', () => {
    const rewritten: string[] = [];

    for (const name of TEMPLATES) {
      const file = templatePath(name);
      const source = readFileSync(file, 'utf8');

      const result = convertWysidHtmlToBlocks(source);
      expect(result, `${name} is not recognised as WYSID`).not.toBeNull();
      expect(result!.fallbacks, `${name} fell back to raw HTML`).toEqual([]);
      expect(result!.warnings, `${name} raised warnings`).toEqual([]);

      const payload = Buffer.from(serializeDocument(result!.document), 'utf8').toString('base64');
      const meta = `<meta name="blocksJson" content="${payload}" />`;
      expect(source, `${name} has no blocksJson meta to replace`).toMatch(META_PATTERN);

      const updated = source.replace(META_PATTERN, meta);
      if (updated === source) continue;

      writeFileSync(file, updated);
      rewritten.push(`${name} (${result!.blockCount} blocks)`);
    }

    console.info(rewritten.length === 0 ? 'already up to date' : `rewritten: ${rewritten.join(', ')}`);
  });
});
