import React, { useState } from 'react';

import { HtmlProps, HtmlPropsSchema } from '@/editor/blocks/html';
import useBlockData from '@/hooks/useBlockData';
import { repairHtml } from '@/utils/repairHtml';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import TextInput from './helpers/inputs/TextInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type HtmlSidebarPanelProps = {
  data: HtmlProps;
  setData: (v: HtmlProps) => void;
};
export default function HtmlSidebarPanel({ data, setData }: HtmlSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(HtmlPropsSchema, setData, data);
  // Broken HTML is repaired when the user leaves the field, so the field shows what will be sent
  const [repaired, setRepaired] = useState(false);

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_HTML')}>
      <TextInput
        label={t('ACYM_CONTENT')}
        rows={5}
        dynamicText
        defaultValue={data.props?.contents ?? ''}
        onChange={(contents) => {
          setRepaired(false);
          setProps({ contents });
        }}
        onBlur={(contents) => {
          const fixed = repairHtml(contents);
          if (fixed === contents) return;
          setRepaired(true);
          setProps({ contents: fixed });
        }}
        helperText={repaired ? t('ACYM_HTML_REPAIRED') : undefined}
      />
      <MultiStylePropertyPanel
        names={['color', 'fontFamily', 'fontSize', 'textAlign', 'padding']}
        value={data.style}
        onChange={setStyle}
      />
      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
