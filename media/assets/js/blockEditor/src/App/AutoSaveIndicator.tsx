import React from 'react';

import { CheckCircleOutline, ErrorOutline } from '@mui/icons-material';
import { Box, CircularProgress, Typography } from '@mui/material';

import { useAutosaveStatus } from '../hooks/useAutoSave';

export default function AutoSaveIndicator() {
  const status = useAutosaveStatus();
  if (status === 'idle') return null;

  let icon: React.ReactNode;
  let label: string;
  let color: string;

  switch (status) {
    case 'saving':
      icon = <CircularProgress size={14} color="inherit" />;
      label = t('ACYM_SAVING');
      color = 'text.secondary';
      break;
    case 'saved':
      icon = <CheckCircleOutline sx={{ fontSize: 16 }} />;
      label = t('ACYM_ALL_CHANGES_SAVED');
      color = 'success.main';
      break;
    case 'error':
      icon = <ErrorOutline sx={{ fontSize: 16 }} />;
      label = t('ACYM_ERROR_SAVING');
      color = 'error.main';
      break;
    default:
      return null;
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color, whiteSpace: 'nowrap' }}>
      {icon}
      <Typography variant="caption" sx={{ color }}>
        {label}
      </Typography>
    </Box>
  );
}