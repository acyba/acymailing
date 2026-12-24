import React, { useState } from 'react';

import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';

import { useShadowRoot } from '@/ShadowRootContext';

type Props = {
  label: string;
  value: string;
  relativeDate: string;
  onChange: (value: string) => void;
};

const UNITS = [86400, 3600, 60];

export type RelativeDate = { isRelative: boolean; operator: string; amount: number; unit: number };

export function parseDateValue(value: string, relativeDate: string): RelativeDate {
  const isRelative = value === '' || value.startsWith('[time]');
  const seconds = Math.abs(parseInt(value.split(/[+-]/)[1] ?? '', 10) || 0);
  const unit = UNITS.find((one) => seconds >= one && seconds % one === 0) ?? 60;

  return {
    isRelative,
    operator: value.includes('-') ? '-' : value.includes('+') ? '+' : relativeDate,
    amount: seconds / unit,
    unit,
  };
}

export function buildRelativeDate(amount: number, unit: number, operator: string): string {
  const total = Math.max(0, amount) * unit;

  return total > 0 ? `[time]${operator}${total}` : '[time]';
}

// "" means no filter while "[time]" filters on now: the unit and the direction only reshape an existing relative
// value, on an empty field they wait for an amount instead of turning the filter on
export function reshapeRelativeDate(value: string, unit: number, operator: string): string {
  const { isRelative, amount } = parseDateValue(value, operator);

  return value === '' || !isRelative ? value : buildRelativeDate(amount, unit, operator);
}

function toLocalInput(unix: number): string {
  const date = new Date(unix * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function DateField({ label, value, relativeDate, onChange }: Props) {
  const containerElement = useShadowRoot();
  const parsed = parseDateValue(value, relativeDate);
  const { isRelative, amount } = parsed;
  // Switching mode must not pick a date on the user's behalf
  const [specific, setSpecific] = useState(!isRelative);
  // "" and "[time]" carry neither unit nor direction, the user's choice is kept here until an amount does
  const [pending, setPending] = useState({ unit: parsed.unit, operator: parsed.operator });
  const unit = amount > 0 ? parsed.unit : pending.unit;
  const operator = amount > 0 ? parsed.operator : pending.operator;

  const setShape = (nextUnit: number, nextOperator: string) => {
    setPending({ unit: nextUnit, operator: nextOperator });
    onChange(reshapeRelativeDate(value, nextUnit, nextOperator));
  };

  const selectProps = { MenuProps: { container: () => containerElement } };

  return (
    <Stack spacing={1}>
      <Typography variant="caption" color="text.secondary" fontWeight={600}>{label}</Typography>

      <TextField
        select size="small" variant="standard" fullWidth
        value={specific ? 'specific' : 'relative'}
        SelectProps={selectProps}
        onChange={(e) => setSpecific(e.target.value === 'specific')}
      >
        <MenuItem value="relative">{t('ACYM_RELATIVE_DATE')}</MenuItem>
        <MenuItem value="specific">{t('ACYM_SPECIFIC_DATE')}</MenuItem>
      </TextField>

      {!specific ? (
        <Stack direction="row" spacing={1}>
          <TextField
            size="small" variant="standard" type="number" sx={{ width: 70 }}
            inputProps={{ min: 0 }}
            value={value === '' ? '' : amount}
            onChange={(e) => onChange(e.target.value === '' ? '' : buildRelativeDate(parseInt(e.target.value, 10) || 0, unit, operator))}
          />
          <TextField
            select size="small" variant="standard" sx={{ flex: 1 }}
            value={String(unit)}
            SelectProps={selectProps}
            onChange={(e) => setShape(parseInt(e.target.value, 10), operator)}
          >
            <MenuItem value="60">{t('ACYM_MINUTES')}</MenuItem>
            <MenuItem value="3600">{t('ACYM_HOUR')}</MenuItem>
            <MenuItem value="86400">{t('ACYM_DAY')}</MenuItem>
          </TextField>
          <TextField
            select size="small" variant="standard" sx={{ flex: 1 }}
            value={operator}
            SelectProps={selectProps}
            onChange={(e) => setShape(unit, e.target.value)}
          >
            <MenuItem value="-">{t('ACYM_IN_PAST')}</MenuItem>
            <MenuItem value="+">{t('ACYM_IN_FUTURE')}</MenuItem>
          </TextField>
        </Stack>
      ) : (
        <TextField
          size="small" variant="standard" type="datetime-local" fullWidth
          InputLabelProps={{ shrink: true }}
          value={isRelative ? '' : toLocalInput(parseInt(value, 10))}
          onChange={(e) => {
            const picked = new Date(e.target.value);
            onChange(Number.isNaN(picked.getTime()) ? '' : String(Math.floor(picked.getTime() / 1000)));
          }}
        />
      )}

      {value !== '' && (
        <Button size="small" sx={{ alignSelf: 'flex-start', fontSize: 11 }} onClick={() => onChange('')}>
          {t('ACYM_CLEAR')}
        </Button>
      )}
    </Stack>
  );
}
