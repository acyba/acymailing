import React from 'react';

import { IconButton, InputAdornment, Tooltip } from '@mui/material';
import { CodeOutlined } from '@mui/icons-material';

import { isDTextPickerAvailable, openDTextPicker } from '../services/dtextPickerHost';

type Props = {
  onInsert: (shortcode: string) => void;
};

// Plain text fields take the raw shortcode: the editing span of `utils/dtext` only makes sense inside a
// contenteditable block, where it can be clicked and removed.
export default function DynamicTextButton({ onInsert }: Props) {
  if (!isDTextPickerAvailable()) {
    return null;
  }

  return (
    <InputAdornment position="end">
      <Tooltip title={t('ACYM_INSERT_DYNAMIC_TEXT')}>
        <IconButton
          size="small"
          edge="end"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => openDTextPicker(onInsert)}
        >
          <CodeOutlined fontSize="small" />
        </IconButton>
      </Tooltip>
    </InputAdornment>
  );
}
