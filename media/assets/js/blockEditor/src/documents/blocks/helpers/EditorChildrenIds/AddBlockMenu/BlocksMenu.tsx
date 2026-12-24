import React, { useEffect, useRef, useState } from 'react';

import { Box, ButtonBase, CircularProgress, Divider, IconButton, Menu, TextField, Tooltip, Typography } from '@mui/material';
import { DashboardCustomizeOutlined, DeleteOutline, ExtensionOutlined } from '@mui/icons-material';

import { TEditorBlock, TEditorConfiguration } from '@/documents/editor/core';
import { useShadowRoot } from '@/ShadowRootContext';
import { usePhpConfig } from '@/PhpConfigContext';
import { PluginIntegration } from '@/services/dynamicService';
import PluginIcon from '@/components/PluginIcon';
import { ZoneSummary, deleteZone, getZoneForInsertion, listZones } from '@/services/zoneService';
import { cloneSubtreeWithNewIds } from '../../blockTree';

import BlockButton from './BlockButton';
import { getButtonCategories, LAYOUT_PRESETS, TLayoutPreset, createColumnsBlock, getTemplatePresets, TTemplatePreset } from './buttons';
import { useIsNested } from '../NestedContext';
import { EMAIL_CANVAS_WIDTH } from '@/documents/editor/emailDefaults';

function LayoutIcon({ preset }: { preset: TLayoutPreset }) {
  const cols: number[] = [];
  const total = 12;
  for (let i = 0; i < preset.columnsCount; i++) {
    cols.push(total / preset.columnsCount);
  }
  if (preset.fixedWidths[0] && preset.columnsCount === 2) {
    const ratio = preset.fixedWidths[0] / EMAIL_CANVAS_WIDTH;
    cols[0] = Math.round(total * ratio);
    cols[1] = total - cols[0];
  }
  if (preset.fixedWidths[0] && preset.fixedWidths[1] && preset.columnsCount === 3) {
    const r0 = preset.fixedWidths[0] / EMAIL_CANVAS_WIDTH;
    const r1 = preset.fixedWidths[1] / EMAIL_CANVAS_WIDTH;
    cols[0] = Math.round(total * r0);
    cols[1] = Math.round(total * r1);
    cols[2] = total - cols[0] - cols[1];
  }

  return (
    <Box sx={{ display: 'flex', gap: '2px', width: 48, height: 24 }}>
      {cols.map((w, i) => (
        <Box
          key={i}
          sx={{
            flex: w,
            backgroundColor: 'action.disabled',
            borderRadius: '2px',
          }}
        />
      ))}
    </Box>
  );
}

type BlocksMenuProps = {
  anchorEl: HTMLElement | null;
  setAnchorEl: (v: HTMLElement | null) => void;
  onSelect: (block: TEditorBlock) => void;
  onSelectSubtree: (blocks: TEditorConfiguration, rootId: string) => void;
  onPluginClick: (plugin: PluginIntegration) => void;
};
const NESTED_HIDDEN_BLOCK_TYPES = ['Container'];

export default function BlocksMenu({ anchorEl, setAnchorEl, onSelect, onSelectSubtree, onPluginClick }: BlocksMenuProps) {
  const containerElement = useShadowRoot();
  const isNested = useIsNested();
  const config = usePhpConfig();
  const { plugins } = config;

  const [zones, setZones] = useState<ZoneSummary[] | null>(null);
  const [insertingZoneId, setInsertingZoneId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (anchorEl === null) setSearch('');
  }, [anchorEl]);

  // Reloaded on each open, the list already shown stays meanwhile: a zone saved from a block since the last open must appear
  useEffect(() => {
    if (anchorEl === null) return;
    let cancelled = false;
    listZones(config)
      .then((list) => !cancelled && setZones(list))
      .catch(() => !cancelled && setZones((list) => list ?? []));
    return () => {
      cancelled = true;
    };
  }, [anchorEl, config]);
  const zonesLoading = anchorEl !== null && zones === null;

  const onClose = () => {
    setAnchorEl(null);
  };

  const onClick = (block: TEditorBlock) => {
    onSelect(block);
    setAnchorEl(null);
  };

  const handleZoneClick = async (zone: ZoneSummary) => {
    if (insertingZoneId !== null) return;
    setInsertingZoneId(zone.id);
    try {
      const payload = await getZoneForInsertion(config, zone.id);
      if (!payload) return;
      const { blocks, newRootId } = cloneSubtreeWithNewIds(payload.blocks, payload.rootId);
      onSelectSubtree(blocks, newRootId);
      setAnchorEl(null);
    } finally {
      setInsertingZoneId(null);
    }
  };

  // Back-end only, like WYSID (design.php): the front zones controller does not allow the delete task
  const canDeleteZones = !config.ctrl.startsWith('front');

  const handleZoneDelete = async (zone: ZoneSummary) => {
    if (!window.confirm(t('ACYM_CONFIRM_DELETION_ZONE'))) return;
    try {
      await deleteZone(config, zone.id);
      setZones((list) => (list ?? []).filter((one) => one.id !== zone.id));
    } catch (error) {
      console.error('Failed to delete the saved zone', error);
    }
  };

  const handlePresetClick = (preset: TTemplatePreset) => {
    const { blocks, rootId } = preset.build();
    const cloned = cloneSubtreeWithNewIds(blocks, rootId);
    onSelectSubtree(cloned.blocks, cloned.newRootId);
    setAnchorEl(null);
  };

  if (anchorEl === null) {
    return null;
  }

  const needle = search.trim().toLowerCase();
  const matches = (label: string) => needle === '' || label.toLowerCase().includes(needle);
  // A section whose title matches keeps all its items: the column layouts have no text label, so "columns" must
  // match their section title to find them
  const inSection = <T,>(title: string, items: T[], label: (item: T) => string) =>
    matches(title) ? items : items.filter((item) => matches(label(item)));

  const categories = getButtonCategories()
    .map((category) => ({
      ...category,
      buttons: inSection(
        category.label,
        category.buttons.filter((button) => !isNested || !NESTED_HIDDEN_BLOCK_TYPES.includes(button.block().type)),
        (button) => button.label
      ),
    }))
    .filter((category) => category.buttons.length > 0);
  const matchingPlugins = inSection(t('ACYM_DYNAMIC_CONTENT'), plugins, (plugin) => plugin.name);
  const matchingZones = inSection(t('ACYM_SAVED_ZONES'), zones ?? [], (zone) => zone.name);
  const matchingTemplates = isNested ? [] : inSection(t('ACYM_TEMPLATES'), getTemplatePresets(), (preset) => preset.label);
  const matchingLayouts = isNested ? [] : inSection(t('ACYM_COLUMNS'), LAYOUT_PRESETS, (preset) => preset.label);
  const hasResults =
    zonesLoading ||
    categories.length > 0 ||
    matchingPlugins.length > 0 ||
    matchingZones.length > 0 ||
    matchingTemplates.length > 0 ||
    matchingLayouts.length > 0;

  return (
    <Menu
      open
      autoFocus={false}
      // autoFocus on the field does not stick: the modal's focus trap takes focus on open. Focus it once the menu is in
      TransitionProps={{ onEntered: () => searchRef.current?.focus() }}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      container={() => containerElement}
      slotProps={{
        paper: {
          sx: {
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          },
        },
      }}
    >
      <Box sx={{ p: 1, width: 360, maxWidth: '100%' }}>
        <TextField
          inputRef={searchRef}
          fullWidth
          size="small"
          value={search}
          placeholder={t('ACYM_SEARCH')}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => event.stopPropagation()}
          sx={{ mb: 0.5, '& .MuiInputBase-input': { fontSize: 13, py: 0.75 } }}
        />

        {!hasResults && (
          <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 1, display: 'block' }}>
            {t('ACYM_NO_RESULTS_FOUND')}
          </Typography>
        )}

        {categories.map((category, catIndex) => (
          <Box key={category.label}>
            {catIndex > 0 && <Divider sx={{ my: 0.5 }} />}
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 0.25, display: 'block', fontWeight: 600 }}>
              {category.label}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr' }}>
              {category.buttons.map((k, i) => (
                <BlockButton key={i} label={k.label} icon={k.icon} onClick={() => onClick(k.block())} />
              ))}
            </Box>
          </Box>
        ))}

        {matchingPlugins.length > 0 && (
          <>
            <Divider sx={{ my: 0.5 }} />
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 0.25, display: 'block', fontWeight: 600 }}>
              {t('ACYM_DYNAMIC_CONTENT')}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr' }}>
              {matchingPlugins.map((plugin) => (
                <BlockButton
                  key={plugin.plugin}
                  label={plugin.name}
                  icon={plugin.icon ? <PluginIcon plugin={plugin} /> : <ExtensionOutlined />}
                  onClick={() => {
                    onPluginClick(plugin);
                  }}
                />
              ))}
            </Box>
          </>
        )}

        {(zonesLoading || matchingZones.length > 0) && (
          <>
            <Divider sx={{ my: 0.5 }} />
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 0.25, display: 'block', fontWeight: 600 }}>
              {t('ACYM_SAVED_ZONES')}
            </Typography>
            {zonesLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
                <CircularProgress size={20} />
              </Box>
            ) : (
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr' }}>
                {matchingZones.map((zone) => (
                  <Box key={zone.id} sx={{ position: 'relative' }}>
                    <BlockButton
                      label={zone.name}
                      icon={
                        zone.image
                          ? <img src={zone.image} alt="" style={{ width: 20, height: 20, objectFit: 'cover' }} />
                          : <DashboardCustomizeOutlined />
                      }
                      onClick={() => handleZoneClick(zone)}
                      disabled={insertingZoneId !== null}
                    />
                    {canDeleteZones && (
                      <IconButton
                        size="small"
                        aria-label={t('ACYM_DELETE')}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleZoneDelete(zone);
                        }}
                        sx={{ position: 'absolute', top: 0, right: 0, p: 0.25, color: 'error.main' }}
                      >
                        <DeleteOutline sx={{ fontSize: 16 }} />
                      </IconButton>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </>
        )}

        {matchingTemplates.length > 0 && (
          <>
            <Divider sx={{ my: 0.5 }} />
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 0.25, display: 'block', fontWeight: 600 }}>
              {t('ACYM_TEMPLATES')}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr' }}>
              {matchingTemplates.map((preset) => (
                <BlockButton key={preset.key} label={preset.label} icon={preset.icon} onClick={() => handlePresetClick(preset)} />
              ))}
            </Box>
          </>
        )}

        {matchingLayouts.length > 0 && (
          <>
            <Divider sx={{ my: 0.5 }} />
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, py: 0.25, display: 'block', fontWeight: 600 }}>
              {t('ACYM_COLUMNS')}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, px: 0.5, pb: 0.5 }}>
              {matchingLayouts.map((preset) => (
                <Tooltip key={preset.label} title={preset.label} arrow>
                  <ButtonBase
                    onClick={() => onClick(createColumnsBlock(preset))}
                    sx={{
                      p: 0.75,
                      borderRadius: '4px',
                      border: '1px solid',
                      borderColor: 'divider',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
                    }}
                  >
                    <LayoutIcon preset={preset} />
                  </ButtonBase>
                </Tooltip>
              ))}
            </Box>
          </>
        )}
      </Box>
    </Menu>
  );
}
