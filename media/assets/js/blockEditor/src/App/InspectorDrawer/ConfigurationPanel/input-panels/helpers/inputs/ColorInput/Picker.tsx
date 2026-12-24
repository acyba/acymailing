import React from 'react';
import { HexColorInput, HexColorPicker } from 'react-colorful';

import { Box, InputLabel, Stack, SxProps } from '@mui/material';

import { useGlobalStyles } from '../../../../../../../documents/editor/EditorContext';
import Swatch from './Swatch';

const DEFAULT_PRESET_COLORS = [
  '#E11D48',
  '#DB2777',
  '#C026D3',
  '#9333EA',
  '#7C3AED',
  '#4F46E5',
  '#2563EB',
  '#0284C7',
  '#0891B2',
  '#0D9488',
  '#059669',
  '#16A34A',
  '#65A30D',
  '#CA8A04',
  '#D97706',
  '#EA580C',
  '#DC2626',
  '#FFFFFF',
  '#FAFAFA',
  '#F5F5F5',
  '#E5E5E5',
  '#D4D4D4',
  '#A3A3A3',
  '#737373',
  '#525252',
  '#404040',
  '#262626',
  '#171717',
  '#0A0A0A',
  '#000000',
];

const SX: SxProps = {
  p: 1,
  '.react-colorful': {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: 200,
    userSelect: 'none',
    cursor: 'default',
  },
  '.react-colorful__pointer ': {
    width: 16,
    height: 16,
  },
  '.react-colorful__interactive': {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    outline: 'none',
    touchAction: 'none',
  },
  '.react-colorful__saturation': {
    position: 'relative',
    flexGrow: 1,
    mb: 1,
    borderRadius: '4px',
    backgroundImage: 'linear-gradient(0deg, #000, transparent), linear-gradient(90deg, #fff, hsla(0, 0%, 100%, 0))',
    boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.05)',
  },
  '.react-colorful__hue': {
    position: 'relative',
    height: 24,
    borderRadius: '4px',
    background: 'linear-gradient(90deg, red 0, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, red)',
  },
  '.react-colorful__last-control': {
    borderRadius: '4px',
  },
  '.react-colorful__hue-pointer': {
    width: '4px',
    borderRadius: '4px',
    height: 24,
    cursor: 'col-resize',
  },
  '.react-colorful__saturation-pointer': {
    cursor: 'all-scroll',
  },
  input: {
    padding: 1,
    border: '1px solid',
    borderColor: 'grey.300',
    borderRadius: '4px',
    width: '100%',
  },
};

type Props = {
  value: string;
  onChange: (v: string) => void;
};
export default function Picker({ value, onChange }: Props) {
  const globalStyles = useGlobalStyles();
  const brandColors = Array.from(
    new Set(
      (globalStyles?.mainColors ?? []).filter(
        (c): c is string => typeof c === 'string' && c.trim() !== '',
      ),
    ),
  );
  // Hide the Brand row when the user hasn't customized the palette (single default grey).
  const showBrand =
    brandColors.length > 1 || (brandColors.length === 1 && brandColors[0].toLowerCase() !== '#999999');

  return (
    <Stack spacing={1} sx={SX}>
      <HexColorPicker color={value} onChange={onChange} />
      {showBrand && (
        <Stack spacing={0.5}>
          <InputLabel sx={{ fontSize: 11 }}>{t('ACYM_MAIN_COLORS')}</InputLabel>
          <Swatch paletteColors={brandColors} value={value} onChange={onChange} />
        </Stack>
      )}
      <Swatch paletteColors={DEFAULT_PRESET_COLORS} value={value} onChange={onChange} />
      <Box pt={1}>
        <HexColorInput prefixed color={value} onChange={onChange} />
      </Box>
    </Stack>
  );
}
