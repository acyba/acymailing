import React, { useState } from 'react';

import { AddOutlined } from '@mui/icons-material';
import { Box, ButtonBase, IconButton } from '@mui/material';

import { TEditorBlock, TEditorConfiguration } from '@/documents/editor/core';
import { PluginIntegration } from '@/services/dynamicService';

import BlocksMenu from './BlocksMenu';

type Props = {
  placeholder?: boolean;
  visible?: boolean;
  onSelect: (block: TEditorBlock) => void;
  onSelectSubtree: (blocks: TEditorConfiguration, rootId: string) => void;
};

export default function AddBlockButton({ onSelect, onSelectSubtree, placeholder, visible }: Props) {
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const [buttonElement, setButtonElement] = useState<HTMLElement | null>(null);

  const handleButtonClick = () => {
    setMenuAnchorEl(buttonElement);
  };

  const handlePluginClick = (plugin: PluginIntegration) => {
    setMenuAnchorEl(null);
    onSelect({
      type: 'DynamicContent',
      data: {
        props: { shortcode: '', plugin: plugin.plugin, pluginName: plugin.name },
        style: { padding: { top: 16, bottom: 16, left: 24, right: 24 } },
      },
    });
  };

  return (
    <>
      <div ref={setButtonElement} style={{ position: 'relative' }}>
        {placeholder ? (
          <PlaceholderButton onClick={handleButtonClick} />
        ) : (
          <DividerButton onClick={handleButtonClick} visible={visible || menuAnchorEl !== null} />
        )}
      </div>
      <BlocksMenu
        anchorEl={menuAnchorEl}
        setAnchorEl={setMenuAnchorEl}
        onSelect={onSelect}
        onSelectSubtree={onSelectSubtree}
        onPluginClick={handlePluginClick}
      />
    </>
  );
}

function DividerButton({ onClick, visible }: { onClick: () => void; visible?: boolean }) {
  return (
    <Box
      sx={{
        position: 'relative',
        height: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 2,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 64,
          height: 24,
          pointerEvents: 'auto',
          '&:hover .acym-add-btn': { opacity: 1 },
          '&:hover ~ .acym-add-line': { opacity: 1 },
        }}
        onClick={(ev) => ev.stopPropagation()}
      >
        <IconButton
          className="acym-add-btn"
          aria-label={t('ACYM_ADD_BLOCK')}
          size="small"
          sx={{
            p: 0.25,
            opacity: visible ? 1 : 0,
            transition: 'opacity 0.15s',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            '&:hover': {
              bgcolor: 'primary.dark',
              color: 'primary.contrastText',
              opacity: 1,
            },
          }}
          onClick={(ev) => {
            ev.stopPropagation();
            onClick();
          }}
        >
          <AddOutlined sx={{ fontSize: 14 }} />
        </IconButton>
      </Box>
      <Box
        className="acym-add-line"
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '1px',
          bgcolor: 'primary.main',
          opacity: 0,
          transition: 'opacity 0.15s',
        }}
      />
    </Box>
  );
}

function PlaceholderButton({ onClick }: { onClick: () => void }) {
  return (
    <ButtonBase
      aria-label={t('ACYM_ADD_BLOCK')}
      onClick={(ev) => {
        ev.stopPropagation();
        onClick();
      }}
      sx={{
        display: 'flex',
        alignContent: 'center',
        justifyContent: 'center',
        height: 48,
        width: '100%',
        bgcolor: 'brand.lightBlue',
        borderRadius: 1,
      }}
    >
      <AddOutlined sx={{ color: 'brand.navy' }} fontSize="small" />
    </ButtonBase>
  );
}
