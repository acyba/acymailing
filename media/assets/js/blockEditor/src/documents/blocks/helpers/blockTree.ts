import { TEditorBlock, TEditorConfiguration } from '../../editor/core';

export function generateBlockId(): string {
  return `block-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
}

function getChildIds(block: TEditorBlock): string[] {
  if (block.type === 'Container') {
    return block.data.props?.childrenIds ?? [];
  }
  if (block.type === 'ColumnsContainer') {
    return (block.data.props?.columns ?? []).flatMap((c) => c.childrenIds ?? []);
  }
  return [];
}

// Skips unresolved ids — defensive against half-loaded documents.
export function collectSubtree(doc: TEditorConfiguration, rootId: string): TEditorConfiguration {
  const out: TEditorConfiguration = {};
  const visit = (id: string) => {
    const block = doc[id];
    if (!block || out[id]) return;
    out[id] = block;
    for (const childId of getChildIds(block)) visit(childId);
  };
  visit(rootId);
  return out;
}

// The zone (Container or ColumnsContainer) holding a block, null at the top level of the mail. A block that fills
// its zone leaves nothing of the zone to click on: the tune menu uses this to select it.
export function findParentId(doc: TEditorConfiguration, childId: string): string | null {
  for (const [id, block] of Object.entries(doc)) {
    if (getChildIds(block as TEditorBlock).includes(childId)) return id;
  }
  return null;
}

export function cloneSubtreeWithNewIds(
  source: TEditorConfiguration,
  rootId: string,
): { blocks: TEditorConfiguration; newRootId: string } {
  const result: TEditorConfiguration = {};

  const clone = (sourceId: string): string => {
    const newId = generateBlockId();
    const src = source[sourceId];
    if (!src) {
      // Orphan reference: emit a placeholder so the rest of the subtree still inserts.
      return newId;
    }
    const cloned = JSON.parse(JSON.stringify(src)) as TEditorBlock;

    if (cloned.type === 'Container' && cloned.data.props?.childrenIds) {
      cloned.data.props = {
        ...cloned.data.props,
        childrenIds: cloned.data.props.childrenIds.map((cid: string) => clone(cid)),
      };
    } else if (cloned.type === 'ColumnsContainer' && cloned.data.props?.columns) {
      cloned.data.props = {
        ...cloned.data.props,
        // `.map` widens the 4-tuple to an array — reassert tuple shape.
        columns: cloned.data.props.columns.map((col: { childrenIds: string[] }) => ({
          childrenIds: (col.childrenIds ?? []).map((cid) => clone(cid)),
        })) as typeof cloned.data.props.columns,
      };
    }

    result[newId] = cloned;
    return newId;
  };

  const newRootId = clone(rootId);
  return { blocks: result, newRootId };
}
