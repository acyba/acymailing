import { useCallback } from 'react';
import { useCurrentBlockId } from '../documents/editor/EditorBlock';
import { setDocument, setSelectedBlockId, useDocument } from '../documents/editor/EditorContext';
import { TEditorBlock, TEditorConfiguration } from '../documents/editor/core';

type EditorChildrenChange = {
  block: TEditorBlock;
  blockId: string;
  additionalBlocks?: TEditorConfiguration;
  childrenIds: string[];
};

export default function useChildrenChange(
  blockType: TEditorBlock['type'],
  buildData: (currentData: Record<string, unknown>, childrenIds: string[]) => Record<string, unknown>,
) {
  const document = useDocument();
  const currentBlockId = useCurrentBlockId();

  return useCallback(({ block, blockId, additionalBlocks, childrenIds }: EditorChildrenChange) => {
    setDocument({
      ...(additionalBlocks ?? {}),
      [blockId]: block,
      [currentBlockId]: {
        type: blockType,
        data: buildData(document[currentBlockId].data as Record<string, unknown>, childrenIds),
      } as TEditorBlock,
    });
    setSelectedBlockId(blockId);
  }, [document, currentBlockId, blockType, buildData]);
}
