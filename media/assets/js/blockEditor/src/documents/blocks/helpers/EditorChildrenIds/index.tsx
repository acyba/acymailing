import React, { Fragment } from 'react';

import { TEditorBlock, TEditorConfiguration } from '../../../editor/core';
import EditorBlock from '../../../editor/EditorBlock';
import { useActiveBlockId } from '../../../editor/EditorContext';
import { generateBlockId } from '../blockTree';
import { openMediaWhenPanelShows } from '../../../../utils/mediaManager';

import AddBlockButton from './AddBlockMenu';

export type EditorChildrenChange = {
  blockId: string;
  block: TEditorBlock;
  /** Extra blocks merged alongside `block` when inserting a saved zone sub-tree (includes the primary block). */
  additionalBlocks?: TEditorConfiguration;
  childrenIds: string[];
};

export type EditorChildrenIdsProps = {
  childrenIds: string[] | null | undefined;
  onChange: (val: EditorChildrenChange) => void;
};
export default function EditorChildrenIds({ childrenIds, onChange }: EditorChildrenIdsProps) {
  const activeBlockId = useActiveBlockId();

  const appendBlock = (block: TEditorBlock) => {
    const blockId = generateBlockId();
    if (block.type === 'Image') openMediaWhenPanelShows(blockId);
    return onChange({
      blockId,
      block,
      childrenIds: [...(childrenIds || []), blockId],
    });
  };

  const insertBlock = (block: TEditorBlock, index: number) => {
    const blockId = generateBlockId();
    if (block.type === 'Image') openMediaWhenPanelShows(blockId);
    const newChildrenIds = [...(childrenIds || [])];
    newChildrenIds.splice(index, 0, blockId);
    return onChange({
      blockId,
      block,
      childrenIds: newChildrenIds,
    });
  };

  const appendSubtree = (blocks: TEditorConfiguration, rootId: string) => {
    return onChange({
      blockId: rootId,
      block: blocks[rootId],
      additionalBlocks: blocks,
      childrenIds: [...(childrenIds || []), rootId],
    });
  };

  const insertSubtree = (blocks: TEditorConfiguration, rootId: string, index: number) => {
    const newChildrenIds = [...(childrenIds || [])];
    newChildrenIds.splice(index, 0, rootId);
    return onChange({
      blockId: rootId,
      block: blocks[rootId],
      additionalBlocks: blocks,
      childrenIds: newChildrenIds,
    });
  };

  if (!childrenIds || childrenIds.length === 0) {
    return (
      <AddBlockButton
        placeholder
        onSelect={appendBlock}
        onSelectSubtree={appendSubtree}
      />
    );
  }

  return (
    <>
      {childrenIds.map((childId, i) => (
        <Fragment key={childId}>
          <AddBlockButton
            visible={activeBlockId === childId || activeBlockId === childrenIds[i - 1]}
            onSelect={(block) => insertBlock(block, i)}
            onSelectSubtree={(blocks, rootId) => insertSubtree(blocks, rootId, i)}
          />
          <EditorBlock id={childId} />
        </Fragment>
      ))}
      <AddBlockButton
        visible={activeBlockId === childrenIds[childrenIds.length - 1]}
        onSelect={appendBlock}
        onSelectSubtree={appendSubtree}
      />
    </>
  );
}
