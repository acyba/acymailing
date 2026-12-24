import React from 'react';

import { AddOutlined, DeleteOutlined, SpaceBarOutlined } from '@mui/icons-material';
import { Box, Button, IconButton, Stack, TextField, ToggleButton } from '@mui/material';
import { MenuProps, MenuPropsDefaults, MenuPropsSchema } from '@/editor/blocks/menu';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SidebarSection from './helpers/SidebarSection';
import ColorInput from './helpers/inputs/ColorInput';
import { NullableFontFamily } from './helpers/inputs/FontFamily';
import FontSizeInput from './helpers/inputs/FontSizeInput';
import RadioGroupInput from './helpers/inputs/RadioGroupInput';
import TextStyleInput from './helpers/inputs/TextStyleInput';
import SliderInput from './helpers/inputs/SliderInput';
import TextAlignInput from './helpers/inputs/TextAlignInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type MenuSidebarPanelProps = {
  data: MenuProps;
  setData: (v: MenuProps) => void;
};
export default function MenuSidebarPanel({ data, setData }: MenuSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(MenuPropsSchema, setData, data);

  const links = data.props?.links ?? MenuPropsDefaults.links;

  const updateLink = (index: number, field: 'text' | 'url', value: string) => {
    setProps({ links: links.map((link, i) => (i === index ? { ...link, [field]: value } : link)) });
  };

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_MENU_BLOCK')}>
      <SidebarSection title={t('ACYM_LINKS')} defaultOpen>
        {links.map((link, index) => (
          <Box key={index} sx={{ mb: 1.5, p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <TextField
                size="small"
                sx={{ flex: 1 }}
                label={t('ACYM_TEXT')}
                value={link.text}
                onChange={(e) => updateLink(index, 'text', e.target.value)}
              />
              <IconButton
                size="small"
                onClick={() => setProps({ links: links.filter((_, i) => i !== index) })}
                disabled={links.length <= 1}
                aria-label={t('ACYM_DELETE')}
                sx={{ color: 'error.main' }}
              >
                <DeleteOutlined fontSize="small" />
              </IconButton>
            </Stack>
            <TextField
              size="small"
              fullWidth
              placeholder="https://..."
              value={link.url ?? ''}
              onChange={(e) => updateLink(index, 'url', e.target.value)}
            />
          </Box>
        ))}

        <Button
          size="small"
          startIcon={<AddOutlined />}
          onClick={() => setProps({ links: [...links, { text: '', url: '' }] })}
          sx={{ mb: 2 }}
        >
          {t('ACYM_ADD_LINK')}
        </Button>
      </SidebarSection>

      <SidebarSection title={t('ACYM_LAYOUT')}>
        <RadioGroupInput
          label={t('ACYM_LAYOUT')}
          defaultValue={data.props?.layout ?? MenuPropsDefaults.layout}
          onChange={(layout) => setProps({ layout })}
        >
          <ToggleButton value="horizontal">{t('ACYM_HORIZONTAL')}</ToggleButton>
          <ToggleButton value="vertical">{t('ACYM_VERTICAL')}</ToggleButton>
        </RadioGroupInput>

        <TextField
          size="small"
          fullWidth
          label={t('ACYM_SEPARATOR')}
          value={data.props?.separator ?? MenuPropsDefaults.separator}
          onChange={(e) => setProps({ separator: e.target.value })}
          sx={{ mb: 2 }}
        />

        <SliderInput
          label={t('ACYM_SPACING')}
          iconLabel={<SpaceBarOutlined sx={{ fontSize: 16 }} />}
          units="px"
          step={2}
          min={0}
          max={60}
          defaultValue={data.props?.gap ?? MenuPropsDefaults.gap}
          onChange={(gap) => setProps({ gap })}
        />

        <TextAlignInput
          label={t('ACYM_ALIGNMENT')}
          defaultValue={data.props?.textAlign ?? MenuPropsDefaults.textAlign}
          onChange={(textAlign) => setProps({ textAlign })}
        />
      </SidebarSection>

      <SidebarSection title={t('ACYM_STYLE')}>
        <NullableFontFamily
          label={t('ACYM_FONT_FAMILY')}
          defaultValue={data.props?.fontFamily ?? null}
          onChange={(fontFamily) => setProps({ fontFamily })}
        />

        <FontSizeInput
          label={t('ACYM_FONT_SIZE')}
          defaultValue={data.props?.fontSize ?? MenuPropsDefaults.fontSize}
          onChange={(fontSize) => setProps({ fontSize })}
        />


        <ColorInput
          label={t('ACYM_COLOR')}
          defaultValue={data.props?.linkColor ?? MenuPropsDefaults.linkColor}
          onChange={(linkColor) => setProps({ linkColor })}
        />

        <TextStyleInput
          label={t('ACYM_FONT_STYLE')}
          bold={(data.props?.fontWeight ?? MenuPropsDefaults.fontWeight) === 'bold'}
          underline={data.props?.underline ?? MenuPropsDefaults.underline}
          onChange={(style, enabled) => setProps(style === 'bold' ? { fontWeight: enabled ? 'bold' : 'normal' } : { underline: enabled })}
        />

        <MultiStylePropertyPanel
          names={['padding']}
          value={data.style}
          onChange={setStyle}
        />
      </SidebarSection>
      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
