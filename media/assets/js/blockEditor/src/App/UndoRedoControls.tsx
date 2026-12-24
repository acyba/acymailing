import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { UndoOutlined, RedoOutlined } from '@mui/icons-material';

import { redo, undo, useCanRedo, useCanUndo } from '../documents/editor/EditorContext';

const SHORTCUT_HINT = navigator.platform.toLowerCase().includes('mac') ? '⌘' : 'Ctrl';

export default function UndoRedoControls() {
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();

  return (
    <>
      <Tooltip title={t('ACYM_UNDO_SHORTCUT').replace('%s', SHORTCUT_HINT)}>
        <span>
          <IconButton size="small" onClick={undo} disabled={!canUndo} aria-label={t('ACYM_UNDO_SHORTCUT').replace('%s', SHORTCUT_HINT)}>
            <UndoOutlined fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={t('ACYM_REDO_SHORTCUT').replace('%s', SHORTCUT_HINT)}>
        <span>
          <IconButton size="small" onClick={redo} disabled={!canRedo} aria-label={t('ACYM_REDO_SHORTCUT').replace('%s', SHORTCUT_HINT)}>
            <RedoOutlined fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </>
  );
}
