import React from 'react';

import { HeightOutlined } from '@mui/icons-material';
import { SpacerProps, SpacerPropsDefaults, SpacerPropsSchema } from '@/editor/blocks/spacer';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SliderInput from './helpers/inputs/SliderInput';

type SpacerSidebarPanelProps = {
  data: SpacerProps;
  setData: (v: SpacerProps) => void;
};
export default function SpacerSidebarPanel({ data, setData }: SpacerSidebarPanelProps) {
  const { setProps } = useBlockData(SpacerPropsSchema, setData, data);

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_SPACER')}>
      <SliderInput
        label={t('ACYM_HEIGHT')}
        iconLabel={<HeightOutlined sx={{ color: 'text.secondary' }} />}
        units="px"
        step={4}
        min={4}
        max={128}
        defaultValue={data.props?.height ?? SpacerPropsDefaults.height}
        onChange={(height) => setProps({ height })}
      />
    </BaseSidebarPanel>
  );
}
