import { TEditorConfiguration } from './core';

// The persisted document travels in a versioned envelope { schemaVersion, document } so shape changes
// can be migrated on read. The in-memory store keeps the bare record; only the persistence boundary
// (save / autosave / import / export / hydrate) deals with the envelope.

// Bump with a matching MIGRATIONS entry whenever the persisted shape changes. Unversioned legacy
// documents are v0.
export const CURRENT_SCHEMA_VERSION = 1;

export type SerializedDocument = {
  schemaVersion: number;
  document: TEditorConfiguration;
};

type Migration = (document: TEditorConfiguration) => TEditorConfiguration;

// Keyed by the version upgraded FROM. v0 → v1 is absent on purpose: legacy documents are already
// v1-shaped.
const MIGRATIONS: Record<number, Migration> = {};

function migrate(fromVersion: number, document: TEditorConfiguration): TEditorConfiguration {
  let doc = document;
  for (let v = fromVersion; v < CURRENT_SCHEMA_VERSION; v++) {
    const step = MIGRATIONS[v];
    if (step) doc = step(doc);
  }
  return doc;
}

function isEnvelope(value: unknown): value is SerializedDocument {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SerializedDocument).schemaVersion === 'number' &&
    typeof (value as SerializedDocument).document === 'object' &&
    (value as SerializedDocument).document !== null
  );
}

function isLegacyDocument(value: unknown): value is TEditorConfiguration {
  return typeof value === 'object' && value !== null && 'root' in value;
}

export function normalizeDocument(parsed: unknown): TEditorConfiguration | null {
  if (isEnvelope(parsed)) return migrate(parsed.schemaVersion, parsed.document);
  if (isLegacyDocument(parsed)) return migrate(0, parsed);
  return null;
}

export function deserializeDocument(raw: string): TEditorConfiguration | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  return normalizeDocument(parsed);
}

export function toEnvelope(document: TEditorConfiguration): SerializedDocument {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, document };
}

export function serializeDocument(document: TEditorConfiguration, pretty = false): string {
  return JSON.stringify(toEnvelope(document), null, pretty ? 2 : undefined);
}

// Diff checks compare in this canonical form: a legacy bare baseline would never equal a fresh
// enveloped serialization.
export function canonicalizeStoredDocument(raw: string): string | null {
  const doc = deserializeDocument(raw);
  return doc ? serializeDocument(doc) : null;
}