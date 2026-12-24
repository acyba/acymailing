import React from 'react';
import { TextProps, TextPropsSchema } from '@/editor/blocks/text';
import { getGlobalStyles } from '@/documents/editor/EditorContext';
import useBlockData from '@/hooks/useBlockData';
import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import EditableTextControls from './helpers/EditableTextControls';

type TextSidebarPanelProps = {
  data: TextProps;
  setData: (v: TextProps) => void;
};

export default function TextSidebarPanel({ data, setData }: TextSidebarPanelProps) {
  const { setStyle, updateData } = useBlockData(TextPropsSchema, setData, data);

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_TEXT')}>
      <EditableTextControls
        style={data.style}
        onStyleChange={setStyle}
        onBlockAlign={(style, text) => updateData({ ...data, style, props: { ...data.props, text } })}
        globalElementStyle={getGlobalStyles().elements.p}
        defaultLineHeight={1.5}
        blockHtml={data.props?.text || ''}
      />
    </BaseSidebarPanel>
  );
}
