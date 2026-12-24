import React from 'react';

import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { AddOutlined, DeleteOutlined, PhotoSizeSelectLargeOutlined, SpaceBarOutlined } from '@mui/icons-material';
import {
  FollowProps,
  FollowPropsDefaults,
  FollowPropsSchema,
  NetworkEntry,
  SOCIAL_NETWORKS,
  getSocialLabel,
} from '@/editor/blocks/follow';
import { useShadowRoot } from '@/ShadowRootContext';
import { usePhpConfig } from '@/PhpConfigContext';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SidebarSection from './helpers/SidebarSection';
import SliderInput from './helpers/inputs/SliderInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type FollowSidebarPanelProps = {
  data: FollowProps;
  setData: (v: FollowProps) => void;
};

export default function FollowSidebarPanel({ data, setData }: FollowSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(FollowPropsSchema, setData, data);
  const containerElement = useShadowRoot();

  const networks = data.props?.networks ?? FollowPropsDefaults.networks;
  const iconSize = data.props?.iconSize ?? FollowPropsDefaults.iconSize;
  const gap = data.props?.gap ?? FollowPropsDefaults.gap;

  const { socialNames } = usePhpConfig();

  const updateNetwork = (index: number, field: keyof NetworkEntry, value: string) => {
    setProps({ networks: networks.map((n, i) => (i === index ? { ...n, [field]: value } : n)) });
  };

  const removeNetwork = (index: number) => {
    setProps({ networks: networks.filter((_, i) => i !== index) });
  };

  const addNetwork = () => {
    const usedTypes = new Set(networks.map((n) => n.type));
    const nextType = SOCIAL_NETWORKS.find((t) => !usedTypes.has(t)) ?? SOCIAL_NETWORKS[0];
    setProps({ networks: [...networks, { type: nextType, url: '' }] });
  };

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_FOLLOW')}>
      <SidebarSection title={t('ACYM_SOCIAL_NETWORKS')} defaultOpen>
        {networks.map((network, index) => (
          <Box key={index} sx={{ mb: 1.5, p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <TextField
                select
                size="small"
                value={network.type}
                onChange={(e) => updateNetwork(index, 'type', e.target.value)}
                sx={{ flex: 1 }}
                SelectProps={{
                  MenuProps: {
                    container: () => containerElement,
                  },
                }}
              >
                {SOCIAL_NETWORKS.map((type) => (
                  <MenuItem key={type} value={type}>
                    {getSocialLabel(type, socialNames)}
                  </MenuItem>
                ))}
              </TextField>
              <IconButton size="small" onClick={() => removeNetwork(index)} disabled={networks.length <= 1} aria-label={t('ACYM_DELETE')} sx={{ color: 'error.main' }}>
                <DeleteOutlined fontSize="small" />
              </IconButton>
            </Stack>
            <TextField
              size="small"
              fullWidth
              placeholder="https://..."
              value={network.url ?? ''}
              onChange={(e) => updateNetwork(index, 'url', e.target.value)}
            />
          </Box>
        ))}

        <Button
          size="small"
          startIcon={<AddOutlined />}
          onClick={addNetwork}
          disabled={networks.length >= SOCIAL_NETWORKS.length}
          sx={{ mb: 2 }}
        >
          {t('ACYM_ADD_NETWORK')}
        </Button>
      </SidebarSection>

      <SidebarSection title={t('ACYM_LAYOUT')}>
        <SliderInput
          label={t('ACYM_ICON_SIZE')}
          iconLabel={<PhotoSizeSelectLargeOutlined sx={{ color: 'text.secondary' }} />}
          units="px"
          step={4}
          min={16}
          max={64}
          defaultValue={iconSize}
          onChange={(iconSize) => setProps({ iconSize })}
        />

        <SliderInput
          label={t('ACYM_SPACING')}
          iconLabel={<SpaceBarOutlined sx={{ color: 'text.secondary' }} />}
          units="px"
          step={2}
          min={0}
          max={32}
          defaultValue={gap}
          onChange={(gap) => setProps({ gap })}
        />
        <MultiStylePropertyPanel
          names={['textAlign', 'padding']}
          value={data.style}
          onChange={setStyle}
        />
      </SidebarSection>

      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
