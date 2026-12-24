import React from 'react';
import { MenuItem, TextField } from '@mui/material';
import { HeadingProps, HeadingPropsDefaults, HeadingPropsSchema } from '@/editor/blocks/heading';
import { useShadowRoot } from '@/ShadowRootContext';
import { getGlobalStyles } from '@/documents/editor/EditorContext';
import { TElementType } from '@/documents/editor/globalStylesTypes';
import useBlockData from '@/hooks/useBlockData';
import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import EditableTextControls from './helpers/EditableTextControls';

type HeadingSidebarPanelProps = {
  data: HeadingProps;
  setData: (v: HeadingProps) => void;
};

export default function HeadingSidebarPanel({ data, setData }: HeadingSidebarPanelProps) {
  const { setProps, setStyle, updateData } = useBlockData(HeadingPropsSchema, setData, data);
  const containerElement = useShadowRoot();
  const level = data.props?.level ?? HeadingPropsDefaults.level;

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_HEADING')}>
      <TextField
        select size="small" label={t('ACYM_LEVEL')} value={level}
        onChange={(e) => setProps({ level: e.target.value })}
        SelectProps={{ MenuProps: { container: () => containerElement } }}>
        <MenuItem value="h1">{t('ACYM_HEADING_LEVEL_X').replace('%s', '1')}</MenuItem>
        <MenuItem value="h2">{t('ACYM_HEADING_LEVEL_X').replace('%s', '2')}</MenuItem>
        <MenuItem value="h3">{t('ACYM_HEADING_LEVEL_X').replace('%s', '3')}</MenuItem>
        <MenuItem value="h4">{t('ACYM_HEADING_LEVEL_X').replace('%s', '4')}</MenuItem>
        <MenuItem value="h5">{t('ACYM_HEADING_LEVEL_X').replace('%s', '5')}</MenuItem>
        <MenuItem value="h6">{t('ACYM_HEADING_LEVEL_X').replace('%s', '6')}</MenuItem>
      </TextField>

      <EditableTextControls
        style={data.style}
        onStyleChange={setStyle}
        onBlockAlign={(style, text) => updateData({ ...data, style, props: { ...data.props, text } })}
        globalElementStyle={getGlobalStyles().elements[level as TElementType]}
        defaultLineHeight={1.2}
        blockHtml={data.props?.text || ''}
      />
    </BaseSidebarPanel>
  );
}
