import React from 'react';

import { FormatBold, FormatItalic, FormatUnderlined } from '@mui/icons-material';
import { InputLabel, Stack, ToggleButton } from '@mui/material';

export type TextStyle = 'bold' | 'italic' | 'underline';

type Props = {
  label?: string;
  // A style left undefined has no button: each caller only offers what its element can apply
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  onChange: (style: TextStyle, enabled: boolean) => void;
};

const BUTTONS = [
  { style: 'bold', Icon: FormatBold, label: 'ACYM_BOLD' },
  { style: 'italic', Icon: FormatItalic, label: 'ACYM_ITALIC' },
  { style: 'underline', Icon: FormatUnderlined, label: 'ACYM_UNDERLINE' },
] as const;

// One B / I / U row everywhere bold, italic and underline are set
export default function TextStyleInput({ label, onChange, ...values }: Props) {
  return (
    <Stack alignItems="flex-start">
      {label && <InputLabel shrink>{label}</InputLabel>}
      <Stack direction="row" spacing={0.5}>
        {BUTTONS.filter(({ style }) => values[style] !== undefined).map(({ style, Icon, label: labelKey }) => (
          <ToggleButton
            key={style}
            size="small"
            value={style}
            selected={values[style]}
            aria-label={t(labelKey)}
            title={t(labelKey)}
            onChange={() => onChange(style, !values[style])}
          >
            <Icon fontSize="small" />
          </ToggleButton>
        ))}
      </Stack>
    </Stack>
  );
}
