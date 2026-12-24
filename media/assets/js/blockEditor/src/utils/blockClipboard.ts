import { TEditorConfiguration } from '@/documents/editor/core';
import { collectSubtree, cloneSubtreeWithNewIds } from '@/documents/blocks/helpers/blockTree';

// A snapshot, not a clone: cloning at copy time would reuse the same ids on a second paste, and
// the source block may well be deleted between the copy and the paste.
let copied: { blocks: TEditorConfiguration; rootId: string } | null = null;

export function copyBlock(document: TEditorConfiguration, blockId: string): void {
  // The root is the email itself: its snapshot would point at the live blocks and paste the whole email inside itself
  if (blockId === 'root' || !document[blockId]) return;
  copied = { blocks: collectSubtree(document, blockId), rootId: blockId };
}

export function takeCopiedBlock(): { blocks: TEditorConfiguration; newRootId: string } | null {
  if (!copied) {
    return null;
  }

  return cloneSubtreeWithNewIds(copied.blocks, copied.rootId);
}
