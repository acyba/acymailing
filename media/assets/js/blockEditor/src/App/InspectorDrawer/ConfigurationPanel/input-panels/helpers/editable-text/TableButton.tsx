import React, { useState } from 'react';
import { Button, Divider, IconButton, Popover, Stack, TextField } from '@mui/material';
import { TableChartOutlined } from '@mui/icons-material';

import type { TKey } from '@/i18n/t';
import { useShadowRoot } from '@/ShadowRootContext';
import { clearSavedSelection, getActiveEditable, getEditableSelection, saveSelection } from '@/utils/editableSelection';
import { insertTableAtSelection } from '@/utils/inlineStyles';
import { TTableAction, applyTableAction, findCell } from '@/utils/textTable';

const ACTIONS: { action: TTableAction; label: TKey }[] = [
  { action: 'rowBefore', label: 'ACYM_TABLE_ROW_BEFORE' },
  { action: 'rowAfter', label: 'ACYM_TABLE_ROW_AFTER' },
  { action: 'columnBefore', label: 'ACYM_TABLE_COLUMN_BEFORE' },
  { action: 'columnAfter', label: 'ACYM_TABLE_COLUMN_AFTER' },
  { action: 'deleteRow', label: 'ACYM_TABLE_DELETE_ROW' },
  { action: 'deleteColumn', label: 'ACYM_TABLE_DELETE_COLUMN' },
  { action: 'deleteTable', label: 'ACYM_TABLE_DELETE' },
];

const clamp = (value: string) => Math.min(Math.max(parseInt(value, 10) || 1, 1), 10);

// Inserts a table at the caret, and edits the one the caret is in (WYSID's TinyMCE table button)
export default function TableButton() {
  const containerElement = useShadowRoot();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [cell, setCell] = useState<HTMLTableCellElement | null>(null);
  const [rows, setRows] = useState(2);
  const [columns, setColumns] = useState(2);

  const open = (e: React.MouseEvent<HTMLButtonElement>) => {
    const editable = getActiveEditable();
    const selection = getEditableSelection();
    const node = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
    setCell(editable ? findCell(node, editable) : null);
    saveSelection();
    setAnchorEl(e.currentTarget);
  };

  const close = () => {
    setAnchorEl(null);
    clearSavedSelection();
  };

  const insert = () => {
    setAnchorEl(null);
    insertTableAtSelection(rows, columns);
  };

  const act = (action: TTableAction) => {
    if (cell) {
      applyTableAction(cell, action);
      getActiveEditable()?.dispatchEvent(new Event('input', { bubbles: true }));
    }
    close();
  };

  return (
    <>
      <IconButton size="small" title={t('ACYM_TABLE')} onMouseDown={(e) => e.preventDefault()} onClick={open}>
        <TableChartOutlined fontSize="small" />
      </IconButton>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={close}
        container={() => containerElement}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        disableAutoFocus
        disableEnforceFocus
        disableRestoreFocus
      >
        <Stack spacing={1} sx={{ p: 1.5, width: 240 }}>
          <Stack direction="row" spacing={1} alignItems="flex-end">
            <TextField type="number" size="small" variant="standard" label={t('ACYM_ROWS')} value={rows} sx={{ flex: 1 }}
              inputProps={{ min: 1, max: 10 }} onChange={(e) => setRows(clamp(e.target.value))} />
            <TextField type="number" size="small" variant="standard" label={t('ACYM_COLUMNS')} value={columns} sx={{ flex: 1 }}
              inputProps={{ min: 1, max: 10 }} onChange={(e) => setColumns(clamp(e.target.value))} />
            <Button size="small" variant="contained" onClick={insert}>{t('ACYM_INSERT')}</Button>
          </Stack>
          {cell && (
            <>
              <Divider />
              {ACTIONS.map(({ action, label }) => (
                <Button key={action} size="small" onClick={() => act(action)} sx={{ justifyContent: 'flex-start' }}
                  color={action.startsWith('delete') ? 'error' : 'primary'}>
                  {t(label)}
                </Button>
              ))}
            </>
          )}
        </Stack>
      </Popover>
    </>
  );
}
