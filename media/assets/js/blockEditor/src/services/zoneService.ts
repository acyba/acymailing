import { serverCtrl, type PhpConfig as FullPhpConfig } from '../PhpConfigContext';
import { TEditorBlock } from '../documents/editor/core';
import { acymFetchJson } from './acymFetch';

type PhpConfig = Pick<FullPhpConfig, 'ajax' | 'ctrl'>;

export type ZoneSummary = {
  id: number;
  name: string;
  image: string | null;
};

// Versioned envelope: WYSID shares the same table but saves raw HTML;
// PHP `getAll` filters those out so only blockEditor payloads reach us.
export type ZonePayload = {
  format: 'blockEditor';
  version: 1;
  rootId: string;
  blocks: Record<string, TEditorBlock>;
};

export async function listZones(config: PhpConfig): Promise<ZoneSummary[]> {
  const url = `${config.ajax}&ctrl=${serverCtrl(config, 'zones')}&task=getAll`;
  const data = await acymFetchJson<{ zones?: ZoneSummary[] }>(url, { method: 'POST' });
  return data?.zones ?? [];
}

export async function saveZone(
  config: PhpConfig,
  name: string,
  payload: ZonePayload,
): Promise<{ id: number; image?: string }> {
  const url = `${config.ajax}&ctrl=${serverCtrl(config, 'zones')}&task=save`;
  const fd = new FormData();
  fd.append('name', name);
  fd.append('content', JSON.stringify(payload));
  return acymFetchJson<{ id: number; image?: string }>(url, { method: 'POST', body: fd });
}

export async function deleteZone(config: PhpConfig, zoneId: number): Promise<void> {
  const url = `${config.ajax}&ctrl=${serverCtrl(config, 'zones')}&task=delete`;
  const fd = new FormData();
  fd.append('zoneId', String(zoneId));
  await acymFetchJson(url, { method: 'POST', body: fd });
}

// Returns null if a legacy WYSID HTML zone slipped past the server filter.
export async function getZoneForInsertion(
  config: PhpConfig,
  zoneId: number,
): Promise<ZonePayload | null> {
  const url = `${config.ajax}&ctrl=${serverCtrl(config, 'zones')}&task=getForInsertion`;
  const fd = new FormData();
  fd.append('zoneId', String(zoneId));
  const data = await acymFetchJson<{ content?: string }>(url, { method: 'POST', body: fd });
  const content = data?.content;
  if (!content) return null;
  try {
    const parsed = JSON.parse(content) as ZonePayload;
    if (parsed?.format !== 'blockEditor' || !parsed.rootId || !parsed.blocks) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
