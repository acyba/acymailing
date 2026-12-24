import React from 'react';

import { CodeOutlined, DataObjectOutlined, EditOutlined, PreviewOutlined } from '@mui/icons-material';
import { Tab, Tabs, Tooltip } from '@mui/material';

import { setSelectedMainTab, useSelectedMainTab } from '../../documents/editor/EditorContext';
import { SEGMENTED_TABS_SX } from '../../theme/components';

export default function MainTabsGroup() {
  const selectedMainTab = useSelectedMainTab();
  const handleChange = (_: unknown, v: unknown) => {
    switch (v) {
      case 'json':
      case 'preview':
      case 'editor':
      case 'html':
        setSelectedMainTab(v);
        return;
      default:
        setSelectedMainTab('editor');
    }
  };

  return (
    <Tabs value={selectedMainTab} onChange={handleChange} sx={SEGMENTED_TABS_SX}>
      <Tab
        value="editor"
        aria-label={t('ACYM_EDIT')}
        label={
          <Tooltip title={t('ACYM_EDIT')}>
            <EditOutlined fontSize="small" />
          </Tooltip>
        }
      />
      <Tab
        value="preview"
        aria-label={t('ACYM_PREVIEW')}
        label={
          <Tooltip title={t('ACYM_PREVIEW')}>
            <PreviewOutlined fontSize="small" />
          </Tooltip>
        }
      />
      <Tab
        value="html"
        aria-label={t('ACYM_HTML_OUTPUT')}
        label={
          <Tooltip title={t('ACYM_HTML_OUTPUT')}>
            <CodeOutlined fontSize="small" />
          </Tooltip>
        }
      />
      <Tab
        value="json"
        aria-label={t('ACYM_JSON_OUTPUT')}
        label={
          <Tooltip title={t('ACYM_JSON_OUTPUT')}>
            <DataObjectOutlined fontSize="small" />
          </Tooltip>
        }
      />
    </Tabs>
  );
}
