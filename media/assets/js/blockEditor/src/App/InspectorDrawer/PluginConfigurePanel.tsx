import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  Alert,
  Box,
  CircularProgress,
  Divider,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';

import { useDocument, useSelectedBlockId, setDocument } from '../../documents/editor/EditorContext';
import { DynamicContentProps, DynamicContentPropsSchema } from '../../editor/blocks/DynamicContent';
import { usePhpConfig } from '../../PhpConfigContext';
import {
  getInsertionOptionsJson,
  buildShortcode,
  parseShortcode,
  findIntegration,
  InsertionOptionsResponse,
} from '../../services/dynamicService';

import BaseSidebarPanel from './ConfigurationPanel/input-panels/helpers/BaseSidebarPanel';
import { SectionGroup } from './ConfigurationPanel/input-panels/helpers/sectionGroup';
import FieldRenderer, { FormatSelector } from './plugin-config/FieldRenderer';
import ElementListing from './plugin-config/ElementListing';
import ElementStyleControls from './plugin-config/ElementStyleControls';
import { carryBlockStyles, missingMainField, seedFields, shortcodeValues } from './plugin-config/fieldValues';
import useShortcodePreview from '@/hooks/useShortcodePreview';

// The drawer is 320px wide: a default Alert takes three lines for one sentence
const COMPACT_ALERT = {
  fontSize: 11,
  py: 0,
  mb: 1,
  alignItems: 'center',
  '& .MuiAlert-icon': { fontSize: 18, mr: 1 },
  '& .MuiAlert-message': { py: 0.75 },
} as const;

export default function PluginConfigurePanel() {
  const config = usePhpConfig();
  const selectedBlockId = useSelectedBlockId();
  const document = useDocument();
  const [loading, setLoading] = useState(true);
  const [responseData, setResponseData] = useState<InsertionOptionsResponse | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [format, setFormat] = useState('TOP_LEFT');
  const [activeTab, setActiveTab] = useState(0);
  const [unknownTab, setUnknownTab] = useState<string | null>(null);
  const [flags, setFlags] = useState<string[]>([]);
  const userEdited = useRef(false);
  // The shortcode the panel last loaded or wrote: any other value in the block came from undo / redo
  const lastShortcode = useRef<string | null>(null);
  const tabState = useRef<Record<number, { values: Record<string, string>; format: string; selectedIds: string[]; flags: string[] }>>({});

  const block = selectedBlockId ? document[selectedBlockId] : null;
  const blockData = block?.type === 'DynamicContent' ? (block.data as DynamicContentProps) : null;
  const pluginId = blockData?.props?.plugin ?? findIntegration(config.plugins, blockData?.props ?? {})?.plugin ?? '';
  const { customView } = useShortcodePreview(blockData?.props?.shortcode);

  const optionsTabs = responseData?.options ?? [];
  const listings = responseData?.listings ?? [];
  const currentOptions = optionsTabs[activeTab] ?? null;
  const currentListing = listings[activeTab] ?? null;
  const currentType = currentOptions?.type ?? 'individual';
  const currentShortcodeId = currentOptions?.pluginId ?? pluginId;

  const imageCheckboxField = currentOptions?.fields.find(
    (f) => f.type === 'checkbox' && (f.options ?? []).some((o) => o.isImage),
  );
  const imageOption = imageCheckboxField?.options?.find((o) => o.isImage);
  const showPictures = !imageCheckboxField || !imageOption
    || (fieldValues[imageCheckboxField.name] ?? '').split(',').includes(imageOption.value);

  const seedFromShortcode = (tabs: InsertionOptionsResponse['options'], shortcode: string) => {
    lastShortcode.current = shortcode;
    const parsed = shortcode ? parseShortcode(shortcode) : null;
    const foundTab = (tabs ?? []).findIndex((option) => option.pluginId === parsed?.pluginId);
    setUnknownTab(parsed?.pluginId && foundTab === -1 ? parsed.pluginId : null);
    const tab = Math.max(0, foundTab);
    const seeded = seedFields(tabs?.[tab]?.fields ?? [], parsed);

    setActiveTab(tab);
    setSelectedIds(parsed?.ids ?? []);
    setFieldValues(seeded.values);
    setFlags(parsed?.flags ?? []);
    setFormat(seeded.format);
  };

  useEffect(() => {
    userEdited.current = false;
    lastShortcode.current = null;
    tabState.current = {};
    setResponseData(null);
    setUnknownTab(null);
    if (!pluginId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);

    const existingShortcode = blockData?.props?.shortcode ?? '';

    getInsertionOptionsJson(config, pluginId, existingShortcode)
      .then((data) => {
        if (cancelled) return;
        setResponseData(data);
        setLoading(false);
        seedFromShortcode(data.options ?? [], existingShortcode);
      })
      .catch(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [config, pluginId, selectedBlockId]);

  // Undo / redo put another shortcode in the block: without re-seeding, the next click would write the undone options back
  const blockShortcode = blockData?.props?.shortcode ?? '';
  useEffect(() => {
    if (!responseData || lastShortcode.current === null || blockShortcode === lastShortcode.current) return;
    userEdited.current = false;
    seedFromShortcode(responseData.options ?? [], blockShortcode);
  }, [blockShortcode, responseData]);

  useEffect(() => {
    if (!selectedBlockId || !blockData || !currentOptions || unknownTab) return;
    if (!userEdited.current && (blockData.props?.shortcode || currentType !== 'simple')) return;
    if (currentType === 'individual' && selectedIds.length === 0) return;

    const allValues = { ...shortcodeValues(fieldValues, currentOptions.fields, format), ...(currentOptions.fixedParams ?? {}) };
    // Nothing replaces a shortcode whose required field is empty: the add-on bails out and the raw
    // tag is what reaches the canvas, the preview and the saved body — so the recipient would read
    // `{rss:|display:title}`. An empty shortcode leaves the block on its placeholder instead.
    const shortcode = missingMainField(currentOptions.fields, allValues)
      ? ''
      : buildShortcode(currentShortcodeId, currentType, selectedIds, allValues, currentType === 'grouped' ? flags : []);

    const res = DynamicContentPropsSchema.safeParse({
      ...blockData,
      props: { ...blockData.props, plugin: pluginId, shortcode },
    });
    if (res.success) {
      lastShortcode.current = shortcode;
      setDocument({ [selectedBlockId]: { type: 'DynamicContent', data: res.data } });
    }
  }, [selectedIds, fieldValues, format, flags, currentShortcodeId, currentType]);

  const handleFieldChange = useCallback((name: string, value: any) => {
    userEdited.current = true;
    setFieldValues((prev) => ({ ...prev, [name]: String(value) }));
  }, []);

  const handleFormatChange = useCallback((value: string) => {
    userEdited.current = true;
    setFormat(value);
  }, []);

  const handleToggleId = useCallback((id: string, multiSelect: boolean) => {
    userEdited.current = true;
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((v) => v !== id);
      return multiSelect ? [...prev, id] : [id];
    });
  }, []);

  const handleTabChange = (tab: number) => {
    tabState.current[activeTab] = { values: fieldValues, format, selectedIds, flags };
    const next = tabState.current[tab]
      ?? { ...seedFields(optionsTabs[tab]?.fields ?? [], null), selectedIds: [], flags };

    userEdited.current = false;
    setActiveTab(tab);
    setSelectedIds(next.selectedIds);
    setFieldValues(carryBlockStyles(fieldValues, next.values));
    setFormat(next.format);
    setFlags(next.flags);
  };

  if (!block || block.type !== 'DynamicContent') return null;

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={24} /></Box>;
  }

  const notices = (responseData?.messages ?? []).map((notice, i) => (
    <Alert key={i} severity={notice.type === 'error' ? 'error' : 'warning'} sx={{ fontSize: 12, m: 1 }}>
      {notice.message}
    </Alert>
  ));

  if (!responseData?.options?.length) {
    return (
      <BaseSidebarPanel title={t('ACYM_CONFIGURE')}>
        {notices}
        {notices.length === 0 && (
          <Typography color="error">{t('ACYM_FAILED_LOAD_X').replace('%s', t('ACYM_OPTIONS').toLowerCase())}</Typography>
        )}
      </BaseSidebarPanel>
    );
  }

  if (unknownTab) {
    return <BaseSidebarPanel title={t('ACYM_CONFIGURE')}><Typography color="text.secondary">{t('ACYM_DCONTENT_TAB_UNAVAILABLE').replace('%s', unknownTab)}</Typography></BaseSidebarPanel>;
  }

  const tabLabels = optionsTabs.map((opt, i) =>
    responseData.tabTitles?.[i]
    || (opt.type === 'individual' ? t('ACYM_ONE_BY_ONE') : opt.type === 'grouped' ? t('ACYM_BY_CATEGORY') : t('ACYM_OPTIONS'))
  );

  return (
    <SectionGroup>
      {notices}

      {tabLabels.length > 1 && (
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 1 }}>
          <Tabs value={activeTab} onChange={(_, v) => handleTabChange(v)} variant="scrollable" scrollButtons={false}>
            {tabLabels.map((label, i) => <Tab key={i} label={label} sx={{ fontSize: 11, minWidth: 0, px: 1.5 }} />)}
          </Tabs>
        </Box>
      )}

      {currentListing && (
        <>
          <BaseSidebarPanel title={t('ACYM_CONTENT')}>
            <ElementListing
              key={activeTab}
              listing={currentListing}
              pluginId={pluginId}
              selectedIds={selectedIds}
              multiSelect={currentType === 'grouped'}
              onToggle={handleToggleId}
            />
          </BaseSidebarPanel>
          <Divider />
        </>
      )}

      {currentOptions && currentOptions.fields.length > 0 && (
        <>
          <BaseSidebarPanel title={`${t('ACYM_DISPLAY')} — ${t('ACYM_OPTIONS').toLowerCase()}`} defaultOpen={!currentListing}>
            {customView && (
              <Alert severity="warning" sx={COMPACT_ALERT}>{t('ACYM_CUSTOM_VIEW_OVERRIDES_OPTIONS')}</Alert>
            )}
            {/* Without a selection the shortcode cannot be built, so the options below change nothing yet */}
            {currentType === 'individual' && selectedIds.length === 0 && (
              <Alert severity="info" sx={COMPACT_ALERT}>{t('ACYM_SELECT_CONTENT_FOR_OPTIONS')}</Alert>
            )}
            <Stack spacing={2}>
              {currentOptions.fields.filter((field) => field.type !== 'pictures' || showPictures).map((field) => (
                <React.Fragment key={field.name}>
                  <FieldRenderer field={field} value={fieldValues[field.name] ?? field.default} values={fieldValues} onChange={handleFieldChange} />
                  {field.hasFormat && field.formats && (
                    <FormatSelector formats={field.formats} value={format} onChange={handleFormatChange} />
                  )}
                </React.Fragment>
              ))}
            </Stack>
          </BaseSidebarPanel>
          <Divider />
        </>
      )}

      {currentOptions && currentOptions.fields.some((f) => f.type === 'checkbox') && (
        <BaseSidebarPanel title={t('ACYM_STYLES')} defaultOpen={false}>
          <ElementStyleControls values={fieldValues} onChange={handleFieldChange} showImage={showPictures} />
        </BaseSidebarPanel>
      )}

    </SectionGroup>
  );
}
