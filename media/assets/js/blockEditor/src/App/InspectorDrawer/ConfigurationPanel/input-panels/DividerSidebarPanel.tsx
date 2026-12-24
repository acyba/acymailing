import React from 'react';

import { HeightOutlined, WidthFullOutlined } from '@mui/icons-material';
import { ToggleButton } from '@mui/material';
import { DividerProps, DividerPropsDefaults, DividerPropsSchema } from '@/editor/blocks/divider';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import ColorInput from './helpers/inputs/ColorInput';
import RadioGroupInput from './helpers/inputs/RadioGroupInput';
import SliderInput from './helpers/inputs/SliderInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type DividerSidebarPanelProps = {
  data: DividerProps;
  setData: (v: DividerProps) => void;
};
export default function DividerSidebarPanel({ data, setData }: DividerSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(DividerPropsSchema, setData, data);

  const lineColor = data.props?.lineColor ?? DividerPropsDefaults.lineColor;
  const lineHeight = data.props?.lineHeight ?? DividerPropsDefaults.lineHeight;
  const lineStyle = data.props?.lineStyle ?? DividerPropsDefaults.lineStyle;
  const lineWidth = data.props?.lineWidth ?? DividerPropsDefaults.lineWidth;

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_DIVIDER')}>
      <RadioGroupInput
        label={t('ACYM_STYLE')}
        defaultValue={lineStyle}
        onChange={(lineStyle) => setProps({ lineStyle })}
      >
        <ToggleButton value="solid">{t('ACYM_SOLID')}</ToggleButton>
        <ToggleButton value="dashed">{t('ACYM_DASHED')}</ToggleButton>
        <ToggleButton value="dotted">{t('ACYM_DOTTED')}</ToggleButton>
        <ToggleButton value="double">{t('ACYM_DOUBLE')}</ToggleButton>
      </RadioGroupInput>
      <ColorInput
        label={t('ACYM_COLOR')}
        defaultValue={lineColor}
        onChange={(lineColor) => setProps({ lineColor })}
      />
      <SliderInput
        label={t('ACYM_THICKNESS')}
        iconLabel={<HeightOutlined sx={{ color: 'text.secondary' }} />}
        units="px"
        step={1}
        min={1}
        max={24}
        defaultValue={lineHeight}
        onChange={(lineHeight) => setProps({ lineHeight })}
      />
      <SliderInput
        label={t('ACYM_WIDTH')}
        iconLabel={<WidthFullOutlined sx={{ color: 'text.secondary' }} />}
        units="%"
        step={5}
        min={10}
        max={100}
        defaultValue={lineWidth}
        onChange={(lineWidth) => setProps({ lineWidth })}
      />
      <MultiStylePropertyPanel
        names={['padding']}
        value={data.style}
        onChange={setStyle}
      />
      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
