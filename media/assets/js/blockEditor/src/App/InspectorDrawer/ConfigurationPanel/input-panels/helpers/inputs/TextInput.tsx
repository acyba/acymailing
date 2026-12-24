import React, { useRef } from 'react';

import { InputProps, TextField } from '@mui/material';

import DynamicTextButton from '@/components/DynamicTextButton';

type Props = {
  label: string;
  rows?: number;
  placeholder?: string;
  helperText?: string | JSX.Element;
  InputProps?: InputProps;
  dynamicText?: boolean;
  defaultValue: string;
  onChange: (v: string) => void;
  onBlur?: (v: string) => void;
};
export default function TextInput({ helperText, label, placeholder, rows, InputProps, dynamicText, defaultValue, onChange, onBlur }: Props) {
  const isMultiline = typeof rows === 'number' && rows > 1;
  // The caret is lost when the picker modal takes focus, so it is kept from the last blur.
  const selection = useRef<[number, number] | null>(null);

  const insertShortcode = (shortcode: string) => {
    const [start, end] = selection.current ?? [defaultValue.length, defaultValue.length];
    onChange(defaultValue.slice(0, start) + shortcode + defaultValue.slice(end));
    selection.current = [start + shortcode.length, start + shortcode.length];
  };

  return (
    <TextField
      fullWidth
      multiline={isMultiline}
      minRows={rows}
      variant={isMultiline ? 'outlined' : 'standard'}
      label={label}
      placeholder={placeholder}
      helperText={helperText}
      InputProps={{
        ...InputProps,
        endAdornment: dynamicText ? <DynamicTextButton onInsert={insertShortcode} /> : InputProps?.endAdornment,
      }}
      value={defaultValue}
      onBlur={(ev) => {
        const field = ev.target as HTMLInputElement | HTMLTextAreaElement;
        selection.current = [field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length];
        onBlur?.(field.value);
      }}
      onChange={(ev) => {
        onChange(ev.target.value);
      }}
    />
  );
}
