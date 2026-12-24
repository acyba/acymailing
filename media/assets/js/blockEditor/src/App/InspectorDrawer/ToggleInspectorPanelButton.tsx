import React from 'react';

import { AppRegistrationOutlined, LastPageOutlined } from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';

import { toggleInspectorDrawerOpen, useInspectorDrawerOpen } from '../../documents/editor/EditorContext';

export default function ToggleInspectorPanelButton() {
  const inspectorDrawerOpen = useInspectorDrawerOpen();

  const handleClick = () => {
    toggleInspectorDrawerOpen();
  };
  return (
    <Tooltip title={t('ACYM_SHOW_HIDE')}>
      <IconButton onClick={handleClick} aria-label={t('ACYM_SHOW_HIDE')} aria-expanded={inspectorDrawerOpen}>
        {inspectorDrawerOpen ? <LastPageOutlined fontSize="small" /> : <AppRegistrationOutlined fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
}
