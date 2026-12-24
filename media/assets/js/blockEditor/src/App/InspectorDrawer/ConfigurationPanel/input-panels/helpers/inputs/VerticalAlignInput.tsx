import React from 'react';
import {
  VerticalAlignBottomOutlined,
  VerticalAlignCenterOutlined,
  VerticalAlignTopOutlined,
} from '@mui/icons-material';
import { ToggleButton } from '@mui/material';

import RadioGroupInput from './RadioGroupInput';

export type TVerticalAlign = 'top' | 'middle' | 'bottom';

type Props = {
  label?: string;
  defaultValue?: TVerticalAlign;
  onChange: (v: TVerticalAlign) => void;
};

export default function VerticalAlignInput({ label, defaultValue = 'middle', onChange }: Props) {
  label = label ?? t('ACYM_ALIGNMENT');
  return (
    <RadioGroupInput label={label} defaultValue={defaultValue} onChange={(v) => onChange(v as TVerticalAlign)}>
      <ToggleButton value="top" aria-label={t('ACYM_POSITION_TOP')}><VerticalAlignTopOutlined fontSize="small" /></ToggleButton>
      <ToggleButton value="middle" aria-label={t('ACYM_CENTER')}><VerticalAlignCenterOutlined fontSize="small" /></ToggleButton>
      <ToggleButton value="bottom" aria-label={t('ACYM_POSITION_BOTTOM')}><VerticalAlignBottomOutlined fontSize="small" /></ToggleButton>
    </RadioGroupInput>
  );
}
