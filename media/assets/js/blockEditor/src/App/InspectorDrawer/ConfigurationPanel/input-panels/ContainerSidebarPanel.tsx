import React from 'react';

import ContainerPropsSchema, { ContainerProps } from '@/documents/blocks/Container/ContainerPropsSchema';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import TextInput from './helpers/inputs/TextInput';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type ContainerSidebarPanelProps = {
  data: ContainerProps;
  setData: (v: ContainerProps) => void;
};

export default function ContainerSidebarPanel({ data, setData }: ContainerSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(ContainerPropsSchema, setData, data);

  const htmlId = data.props?.htmlId ?? '';

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_CONTAINER')}>
      <TextInput
        label={t('ACYM_HTML_ID_OPTIONAL')}
        defaultValue={htmlId}
        onChange={(htmlId) => setProps({ htmlId: htmlId || null })}
      />

      <MultiStylePropertyPanel
        names={['borderColor', 'borderWidth', 'borderRadius', 'padding']}
        value={data.style}
        onChange={setStyle}
      />

      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
