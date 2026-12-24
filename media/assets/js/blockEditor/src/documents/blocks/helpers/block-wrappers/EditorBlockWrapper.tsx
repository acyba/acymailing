import React, { CSSProperties } from 'react';

import { Box } from '@mui/material';

import { useCurrentBlockId } from '../../../editor/EditorBlock';
import { setHoveredBlockId, setSelectedBlockId, useHoveredBlockId, useSelectedBlockId } from '../../../editor/EditorContext';

import TuneMenu from './TuneMenu';

type TEditorBlockWrapperProps = {
  children: JSX.Element;
};

export default function EditorBlockWrapper({ children }: TEditorBlockWrapperProps) {
  const selectedBlockId = useSelectedBlockId();
  const hoveredBlockId = useHoveredBlockId();
  const blockId = useCurrentBlockId();

  const selected = selectedBlockId === blockId;
  const hovered = hoveredBlockId === blockId;

  let outline: CSSProperties['outline'];
  if (selected) {
    outline = '2px solid rgba(0,164,255, 1)';
  } else if (hovered) {
    outline = '2px solid rgba(0,164,255, 0.3)';
  }

  // The toolbar belongs to the selection, not to the cursor: it stays put until another block is clicked
  // or the backdrop deselects. Only one block is ever selected, so there is never a second toolbar.

  return (
    <Box
      sx={{
        position: 'relative',
        maxWidth: '100%',
        outlineOffset: '-1px',
        outline,
      }}
      onMouseOver={(ev) => {
        setHoveredBlockId(blockId);
        ev.stopPropagation();
      }}
      onMouseLeave={() => {
        if (hovered) {
          setHoveredBlockId(null);
        }
      }}
      onClick={(ev) => {
        setSelectedBlockId(blockId);
        ev.stopPropagation();
        ev.preventDefault();
      }}
    >
      {selected && <TuneMenu blockId={blockId} />}
      {children}
    </Box>
  );
}
