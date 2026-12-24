import React, { useState } from 'react';

import {
  ArrowDownwardOutlined,
  ArrowUpwardOutlined,
  CodeOutlined,
  ContentCopyOutlined,
  DeleteOutlined,
  SaveOutlined,
  SelectAllOutlined,
} from '@mui/icons-material';
import { IconButton, Paper, Stack, SxProps, Tooltip } from '@mui/material';

import { TEditorBlock, TEditorConfiguration } from '../../../editor/core';
import { replaceDocument, setSelectedBlockId, useDocument } from '../../../editor/EditorContext';
import { ColumnsContainerProps } from '../../ColumnsContainer/ColumnsContainerPropsSchema';
import { usePhpConfig } from '@/PhpConfigContext';
import { collectSubtree, cloneSubtreeWithNewIds, findParentId } from '../blockTree';
import { copyBlock, takeCopiedBlock } from '@/utils/blockClipboard';
import { saveZone } from '@/services/zoneService';
import ZoneSaveDialog from '@/components/ZoneSaveDialog';
import { renderBlockMarkup } from '@/editor/renderers/renderToStaticMarkup';
import { TReaderDocument } from '@/editor/Reader/core';

const sx: SxProps = {
  position: 'absolute',
  top: 0,
  left: -56,
  borderRadius: 64,
  paddingX: 0.5,
  paddingY: 1,
  zIndex: 'fab',
  border: 1,
  borderColor: 'divider',
  boxShadow: 'none',
};

export function transformChildrenIds(
  doc: TEditorConfiguration,
  skipIds: Set<string>,
  transform: (ids: string[]) => string[],
): TEditorConfiguration {
  const result: TEditorConfiguration = { ...doc };

  for (const [id, b] of Object.entries(result)) {
    if (skipIds.has(id)) continue;
    const block = b as TEditorBlock;

    switch (block.type) {
      case 'EmailLayout':
        result[id] = {
          ...block,
          data: { ...block.data, childrenIds: transform(block.data.childrenIds ?? []) },
        };
        break;
      case 'Container':
        result[id] = {
          ...block,
          data: {
            ...block.data,
            props: { ...block.data.props, childrenIds: transform(block.data.props?.childrenIds ?? []) },
          },
        };
        break;
      case 'ColumnsContainer':
        result[id] = {
          type: 'ColumnsContainer',
          data: {
            style: block.data.style,
            props: {
              ...block.data.props,
              columns: block.data.props?.columns?.map((c) => ({
                childrenIds: transform(c.childrenIds ?? []),
              })),
            },
          } as ColumnsContainerProps,
        };
        break;
      default:
        result[id] = block;
    }
  }

  return result;
}

// Shared by the tune menu and the Delete/Backspace shortcut. Returns false when the user cancels.
export function deleteBlock(document: TEditorConfiguration, blockId: string): boolean {
  if (blockId === 'root' || !document[blockId]) return false;

  const subtreeIds = Object.keys(collectSubtree(document, blockId));
  if (subtreeIds.length > 1 && !window.confirm(t('ACYM_DELETE_NESTED_BLOCKS_X').replace('%s', String(subtreeIds.length - 1)))) {
    return false;
  }

  const nDocument = transformChildrenIds(
    document,
    new Set([blockId]),
    (ids) => ids.filter((id) => id !== blockId),
  );
  // The nested blocks go too, or they stay in the stored document forever, unreachable
  for (const id of subtreeIds) delete nDocument[id];
  replaceDocument(nDocument);
  setSelectedBlockId(null);

  return true;
}

type Props = { blockId: string };

export function copySelectedBlock(document: TEditorConfiguration, blockId: string): void {
  copyBlock(document, blockId);
}

// Same insertion as the duplicate action, from the clipboard snapshot instead of the live block
export function pasteBlockAfter(document: TEditorConfiguration, blockId: string): boolean {
  const pasted = takeCopiedBlock();
  if (!pasted) {
    return false;
  }

  const merged: TEditorConfiguration = { ...document, ...pasted.blocks };

  // With the email itself selected (a click on the backdrop) the block goes at the end, instead of nowhere
  const root = merged.root;
  if (blockId === 'root') {
    if (root?.type !== 'EmailLayout') return false;
    replaceDocument({
      ...merged,
      root: { ...root, data: { ...root.data, childrenIds: [...(root.data.childrenIds ?? []), pasted.newRootId] } },
    });
    setSelectedBlockId(pasted.newRootId);

    return true;
  }

  const nDocument = transformChildrenIds(
    merged,
    new Set([blockId, pasted.newRootId]),
    (ids) => {
      const index = ids.indexOf(blockId);
      if (index < 0) return ids;
      const result = [...ids];
      result.splice(index + 1, 0, pasted.newRootId);
      return result;
    },
  );

  replaceDocument(nDocument);
  setSelectedBlockId(pasted.newRootId);

  return true;
}

export default function TuneMenu({ blockId }: Props) {
  const document = useDocument();
  const config = usePhpConfig();
  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  const parentId = findParentId(document, blockId);

  const handleDeleteClick = () => {
    deleteBlock(document, blockId);
  };

  const handleMoveClick = (direction: 'up' | 'down') => {
    const nDocument = transformChildrenIds(
      document,
      new Set([blockId]),
      (ids) => {
        const index = ids.indexOf(blockId);
        if (index < 0) return ids;
        const moved = [...ids];
        if (direction === 'up' && index > 0) {
          [moved[index], moved[index - 1]] = [moved[index - 1], moved[index]];
        } else if (direction === 'down' && index < moved.length - 1) {
          [moved[index], moved[index + 1]] = [moved[index + 1], moved[index]];
        }
        return moved;
      },
    );
    replaceDocument(nDocument);
    setSelectedBlockId(blockId);
  };

  const handleDuplicateClick = () => {
    const { blocks, newRootId } = cloneSubtreeWithNewIds(document, blockId);

    const merged: TEditorConfiguration = { ...document, ...blocks };
    const nDocument = transformChildrenIds(
      merged,
      new Set([blockId, newRootId]),
      (ids) => {
        const index = ids.indexOf(blockId);
        if (index < 0) return ids;
        const result = [...ids];
        result.splice(index + 1, 0, newRootId);
        return result;
      },
    );

    replaceDocument(nDocument);
    setSelectedBlockId(newRootId);
  };

  // Like WYSID's "Edit block's HTML": the block becomes an Html block holding what it sends, then the code is edited
  // in that block's panel. Its options are lost, the undo brings them back.
  const handleEditHtmlClick = () => {
    if (!window.confirm(t('ACYM_EDIT_BLOCK_HTML_CONFIRM'))) return;

    const contents = renderBlockMarkup(document as TReaderDocument, blockId, config);
    const nDocument: TEditorConfiguration = { ...document };
    for (const id of Object.keys(collectSubtree(document, blockId))) delete nDocument[id];
    nDocument[blockId] = {
      type: 'Html',
      data: { style: { padding: { top: 0, bottom: 0, left: 0, right: 0 } }, props: { contents } },
    };
    replaceDocument(nDocument);
    setSelectedBlockId(blockId);
  };

  const handleSaveAsZone = async (name: string) => {
    const subtree = collectSubtree(document, blockId);
    await saveZone(config, name, {
      format: 'blockEditor',
      version: 1,
      rootId: blockId,
      blocks: subtree,
    });
  };

  return (
    <>
      <Paper sx={sx} onClick={(ev) => ev.stopPropagation()}>
        <Stack>
          {parentId && (
            <Tooltip title={t('ACYM_SELECT_PARENT_ZONE')} placement="left-start">
              <IconButton onClick={() => setSelectedBlockId(parentId)} sx={{ color: 'brand.blue' }}>
                <SelectAllOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t('ACYM_MOVE_UP')} placement="left-start">
            <IconButton onClick={() => handleMoveClick('up')} sx={{ color: 'brand.blue' }}>
              <ArrowUpwardOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('ACYM_MOVE_DOWN')} placement="left-start">
            <IconButton onClick={() => handleMoveClick('down')} sx={{ color: 'brand.blue' }}>
              <ArrowDownwardOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('ACYM_DUPLICATE')} placement="left-start">
            <IconButton onClick={handleDuplicateClick} sx={{ color: 'brand.blue' }}>
              <ContentCopyOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          {document[blockId]?.type !== 'Html' && (
            <Tooltip title={t('ACYM_EDIT_BLOCK_HTML')} placement="left-start">
              <IconButton onClick={handleEditHtmlClick} sx={{ color: 'brand.blue' }}>
                <CodeOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {/* Back-end only, like WYSID: the front zones controller does not allow the save task */}
          {!config.ctrl.startsWith('front') && (
            <Tooltip title={t('ACYM_SAVE_AS_CUSTOM_ZONE')} placement="left-start">
              <IconButton onClick={() => setZoneDialogOpen(true)} sx={{ color: 'brand.blue' }}>
                <SaveOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t('ACYM_DELETE')} placement="left-start">
            <IconButton onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
              <DeleteOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Paper>
      <ZoneSaveDialog
        open={zoneDialogOpen}
        onClose={() => setZoneDialogOpen(false)}
        onSave={handleSaveAsZone}
      />
    </>
  );
}
