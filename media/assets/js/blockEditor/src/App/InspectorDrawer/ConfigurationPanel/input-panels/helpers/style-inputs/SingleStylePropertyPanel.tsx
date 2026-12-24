import React from 'react';

import { BorderStyleOutlined, RoundedCornerOutlined } from '@mui/icons-material';

import { TStyle } from '@/documents/blocks/helpers/TStyle';
import { NullableColorInput } from '../inputs/ColorInput';
import { NullableFontFamily } from '../inputs/FontFamily';
import FontSizeInput from '../inputs/FontSizeInput';
import PaddingInput from '../inputs/PaddingInput';
import SliderInput from '../inputs/SliderInput';
import TextAlignInput from '../inputs/TextAlignInput';

type StylePropertyPanelProps = {
  name: keyof TStyle;
  value: TStyle;
  onChange: (style: TStyle) => void;
};
export default function SingleStylePropertyPanel({ name, value, onChange }: StylePropertyPanelProps) {
  const update = <K extends keyof TStyle>(v: TStyle[K]) => onChange({ ...value, [name]: v });

  switch (name) {
    case 'borderColor':
      return <NullableColorInput label={t('ACYM_BORDER_COLOR')} defaultValue={value.borderColor ?? null} onChange={update} />;
    case 'borderRadius':
      return (
        <SliderInput
          iconLabel={<RoundedCornerOutlined />}
          units="px" step={4} marks min={0} max={48}
          label={t('ACYM_BORDER_RADIUS')}
          defaultValue={value.borderRadius ?? 0}
          onChange={update}
        />
      );
    case 'borderWidth':
      return (
        <SliderInput
          iconLabel={<BorderStyleOutlined />}
          units="px" step={1} marks min={0} max={10}
          label={t('ACYM_BORDER_WIDTH')}
          defaultValue={value.borderWidth ?? 1}
          onChange={update}
        />
      );
    case 'color':
      return <NullableColorInput label={t('ACYM_TEXT_COLOR')} defaultValue={value.color ?? null} onChange={update} />;
    case 'fontFamily':
      return <NullableFontFamily label={t('ACYM_FONT_FAMILY')} defaultValue={value.fontFamily ?? null} onChange={update} />;
    case 'fontSize':
      return <FontSizeInput label={t('ACYM_FONT_SIZE')} defaultValue={value.fontSize ?? 14} onChange={update} />;
    case 'textAlign':
      return <TextAlignInput label={t('ACYM_ALIGNMENT')} defaultValue={value.textAlign ?? null} onChange={update} />;
    case 'padding':
      return <PaddingInput label={t('ACYM_PADDING')} defaultValue={value.padding ?? null} onChange={update} />;
    default:
      // backgroundColor has BackgroundControls, fontWeight the B / I / U row: no panel asks for them here
      return null;
  }
}
