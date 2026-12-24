import React from 'react';

import { Alert, Box, Chip, CircularProgress, Typography } from '@mui/material';

import { DynamicContentProps } from '@/editor/blocks/DynamicContent';
import useShortcodePreview from '@/hooks/useShortcodePreview';
import { usePhpConfig } from '@/PhpConfigContext';
import { findIntegration } from '@/services/dynamicService';

import BaseSidebarPanel from './helpers/BaseSidebarPanel';

type DynamicContentSidebarPanelProps = {
  data: DynamicContentProps;
  setData: (v: DynamicContentProps) => void;
};

export default function DynamicContentSidebarPanel({ data }: DynamicContentSidebarPanelProps) {
  const config = usePhpConfig();
  const pluginName = findIntegration(config.plugins, data.props ?? {})?.name ?? data.props?.pluginName ?? '';
  const shortcode = data.props?.shortcode ?? '';
  const { html, loading, error } = useShortcodePreview(shortcode);

  return (
    <BaseSidebarPanel title={t('ACYM_DYNAMIC_CONTENT')}>
      <Chip label={pluginName} size="small" variant="outlined" />

      {shortcode ? (
        <Box>
          <Typography variant="caption" color="text.secondary">{t('ACYM_SHORTCODE')}</Typography>
          <Box sx={{ mt: 0.5, p: 1, backgroundColor: 'cadet.200', borderRadius: '4px', fontFamily: 'monospace', fontSize: '11px', wordBreak: 'break-all' }}>
            {shortcode}
          </Box>
        </Box>
      ) : (
        <Typography variant="body2" color="text.secondary">
          {t('ACYM_USE_CONFIGURE_TAB')}
        </Typography>
      )}

      {shortcode && (
        <Box>
          <Typography variant="caption" color="text.secondary">{t('ACYM_PREVIEW')}</Typography>
          <Box sx={{ mt: 0.5, p: 1, border: '1px solid', borderColor: 'divider', borderRadius: '4px', maxHeight: 200, overflow: 'auto' }}>
            {error ? (
              <Alert severity="error" sx={{ fontSize: 11 }}>{error}</Alert>
            ) : loading && !html ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={12} />
                <Typography variant="caption" color="text.secondary">{t('ACYM_LOADING_PREVIEW')}</Typography>
              </Box>
            ) : (
              <Box dangerouslySetInnerHTML={{ __html: html }} />
            )}
          </Box>
        </Box>
      )}
    </BaseSidebarPanel>
  );
}
