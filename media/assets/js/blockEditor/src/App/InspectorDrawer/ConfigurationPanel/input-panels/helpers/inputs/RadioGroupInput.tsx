import React from 'react';

import { InputLabel, Stack, ToggleButtonGroup } from '@mui/material';

type Props = {
  label: string | JSX.Element;
  children: JSX.Element | JSX.Element[];
  defaultValue: string;
  onChange: (v: string) => void;
};
export default function RadioGroupInput({ label, children, defaultValue, onChange }: Props) {
  return (
    <Stack alignItems="flex-start">
      <InputLabel shrink>{label}</InputLabel>
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={defaultValue}
        size="small"
        onChange={(_, v: unknown) => onChange(typeof v === 'string' ? v : defaultValue)}
      >
        {children}
      </ToggleButtonGroup>
    </Stack>
  );
}
