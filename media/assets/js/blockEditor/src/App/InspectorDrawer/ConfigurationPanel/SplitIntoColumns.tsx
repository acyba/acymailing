import React from 'react';

import { Box, Button, InputLabel, Stack } from '@mui/material';

import { TEditorConfiguration } from '@/documents/editor/core';
import { replaceDocument, setSelectedBlockId, useDocument } from '@/documents/editor/EditorContext';
import { generateBlockId } from '@/documents/blocks/helpers/blockTree';
import { transformChildrenIds } from '@/documents/blocks/helpers/block-wrappers/TuneMenu';
import {
  LAYOUT_PRESETS,
  TLayoutPreset,
  createColumnsBlock,
} from '@/documents/blocks/helpers/EditorChildrenIds/AddBlockMenu/buttons';

// Every block is already a full-width column: splitting wraps it in a ColumnsContainer and keeps it in the
// first one, so the layout is built from the content instead of being chosen before it exists.
export function splitIntoColumns(
  document: TEditorConfiguration,
  blockId: string,
  preset: TLayoutPreset,
): string {
  const containerId = generateBlockId();
  const container = createColumnsBlock(preset);
  const columns = container.data.props?.columns;
  if (columns) {
    columns[0] = { childrenIds: [blockId] };
  }
  // An empty columns block inserted from the "+" menu comes with the default padding; wrapping a block
  // that is already placed must not move it.
  container.data.style = null;

  const nDocument = transformChildrenIds(
    { ...document, [containerId]: container },
    new Set([containerId]),
    (ids) => ids.map((id) => (id === blockId ? containerId : id)),
  );

  replaceDocument(nDocument);

  return containerId;
}

const SPLITTABLE_PRESETS = LAYOUT_PRESETS.filter((preset) => preset.columnsCount > 1);

export default function SplitIntoColumns({ blockId }: { blockId: string }) {
  const document = useDocument();

  return (
    <Box px={2} pt={1.5} mb={1.5}>
      <Stack spacing={1} alignItems="flex-start">
        <InputLabel shrink>{t('ACYM_SPLIT_IN_COLUMNS')}</InputLabel>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {SPLITTABLE_PRESETS.map((preset) => (
            <Button
              key={preset.label}
              size="small"
              variant="outlined"
              onClick={() => setSelectedBlockId(splitIntoColumns(document, blockId, preset))}
              sx={{ fontSize: 11, minWidth: 0, px: 1, py: 0.5 }}
            >
              {preset.label}
            </Button>
          ))}
        </Box>
      </Stack>
    </Box>
  );
}
