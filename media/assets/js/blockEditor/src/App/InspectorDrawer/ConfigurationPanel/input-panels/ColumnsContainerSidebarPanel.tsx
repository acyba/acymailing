import React from 'react';

import { HeightOutlined, SpaceBarOutlined } from '@mui/icons-material';
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, InputLabel, Stack, TextField, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import ColumnsContainerPropsSchema, {
  ColumnsContainerProps,
} from '@/documents/blocks/ColumnsContainer/ColumnsContainerPropsSchema';
import { COLUMN_GRID, ColumnStyle, getColumnSpans, setColumnSpan } from '@/editor/blocks/ColumnsContainer';
import useBlockData from '@/hooks/useBlockData';

import { LAYOUT_PRESETS, TLayoutPreset } from '@/documents/blocks/helpers/EditorChildrenIds/AddBlockMenu/buttons';
import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SidebarSection from './helpers/SidebarSection';
import BackgroundImageControls, { BackgroundImageValue, bgPatchToStylePatch, styleToBackgroundValue } from './helpers/inputs/BackgroundImageControls';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import BooleanInput from './helpers/inputs/BooleanInput';
import { NullableColorInput } from './helpers/inputs/ColorInput';
import SliderInput from './helpers/inputs/SliderInput';
import TextInput from './helpers/inputs/TextInput';
import VerticalAlignInput from './helpers/inputs/VerticalAlignInput';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

const EMPTY_COLUMN_STYLES: [ColumnStyle, ColumnStyle, ColumnStyle, ColumnStyle] = [null, null, null, null];

type ColumnsContainerPanelProps = {
  data: ColumnsContainerProps;
  setData: (v: ColumnsContainerProps) => void;
};
export default function ColumnsContainerPanel({ data, setData }: ColumnsContainerPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(ColumnsContainerPropsSchema, setData, data);

  const applyPreset = (preset: TLayoutPreset) => {
    setProps({ columnsCount: preset.columnsCount, fixedWidths: preset.fixedWidths });
  };

  const currentCount = data.props?.columnsCount ?? 2;
  const columnStyles = data.props?.columnStyles ?? EMPTY_COLUMN_STYLES;
  const stacksOnMobile = data.props?.stackOnMobile ?? true;

  const sameWidths = (a: ReadonlyArray<number | null | undefined> | null | undefined, b: ReadonlyArray<number | null> | null | undefined): boolean => {
    if (a === b) return true;
    if (!a || !b || a.length !== b.length) return false;
    return a.every((v, i) => (v ?? null) === (b[i] ?? null));
  };

  const updateColumnStyle = (index: number, field: string, value: string | null) => {
    const newStyles = [...columnStyles] as [ColumnStyle, ColumnStyle, ColumnStyle, ColumnStyle];
    newStyles[index] = { ...newStyles[index], [field]: value };
    setProps({ columnStyles: newStyles });
  };

  const updateColumnBackground = (index: number, patch: Partial<BackgroundImageValue>) => {
    const newStyles = [...columnStyles] as [ColumnStyle, ColumnStyle, ColumnStyle, ColumnStyle];
    // Zod enums for size/repeat/position are narrower than BackgroundImageValue, but the picker only emits valid values.
    newStyles[index] = { ...(newStyles[index] ?? {}), ...bgPatchToStylePatch(patch) } as NonNullable<ColumnStyle>;
    setProps({ columnStyles: newStyles });
  };

  const COLUMN_REPEAT_OPTIONS = [
    { value: 'no-repeat', label: t('ACYM_NONE') },
    { value: 'repeat', label: t('ACYM_ALL') },
  ];
  const COLUMN_BG_LABELS = { url: t('ACYM_BACKGROUND_IMAGE_URL'), size: t('ACYM_SIZE'), repeat: t('ACYM_REPEAT'), position: t('ACYM_POSITION') };

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_COLUMNS')}>
      <SidebarSection title={t('ACYM_LAYOUT')} defaultOpen>
        <Stack spacing={1} alignItems="flex-start">
          <InputLabel shrink>{t('ACYM_LAYOUT')}</InputLabel>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {LAYOUT_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                size="small"
                variant={
                  currentCount === preset.columnsCount && sameWidths(data.props?.fixedWidths, preset.fixedWidths)
                    ? 'contained'
                    : 'outlined'
                }
                onClick={() => applyPreset(preset)}
                sx={{ fontSize: 11, minWidth: 0, px: 1, py: 0.5 }}
              >
                {preset.label}
              </Button>
            ))}
          </Box>
        </Stack>

        {currentCount > 1 && (
          <Stack spacing={1} alignItems="flex-start">
            <InputLabel shrink>{t('ACYM_COLUMN_WIDTHS')}</InputLabel>
            <Stack direction="row" spacing={1}>
              {getColumnSpans(currentCount, data.props?.fixedWidths).map((span, i) => (
                <TextField
                  key={i}
                  type="number"
                  size="small"
                  value={Math.round(span)}
                  // The last column takes what is left of the 12
                  disabled={i === currentCount - 1}
                  inputProps={{ min: 1, max: COLUMN_GRID - 1, 'aria-label': String(i + 1) }}
                  onChange={(e) => {
                    const value = parseInt(e.target.value, 10);
                    if (value > 0) setProps({ fixedWidths: setColumnSpan(currentCount, data.props?.fixedWidths, i, value) });
                  }}
                  sx={{ width: 64 }}
                />
              ))}
            </Stack>
          </Stack>
        )}

        <SliderInput
          label={t('ACYM_COLUMNS_GAP')}
          iconLabel={<SpaceBarOutlined sx={{ color: 'text.secondary' }} />}
          units="px"
          step={4}
          marks
          min={0}
          max={80}
          defaultValue={data.props?.columnsGap ?? 0}
          onChange={(columnsGap) => setProps({ columnsGap })}
        />
        {currentCount > 1 && (
          <BooleanInput
            label={t('ACYM_STACK_COLUMNS_ON_MOBILE')}
            defaultValue={stacksOnMobile}
            onChange={(stackOnMobile) => setProps({ stackOnMobile })}
          />
        )}
        {currentCount > 1 && !stacksOnMobile && (
          <Typography variant="caption" color="text.secondary">
            {t('ACYM_COLUMNS_SIDE_BY_SIDE_ON_MOBILE_DESC')}
          </Typography>
        )}
        {currentCount > 1 && stacksOnMobile && (
          <>
            <SliderInput
              label={t('ACYM_VERTICAL_PADDING')}
              iconLabel={<HeightOutlined sx={{ color: 'text.secondary' }} />}
              units="px"
              step={4}
              marks
              min={0}
              max={80}
              defaultValue={data.props?.stackGap ?? 0}
              onChange={(stackGap) => setProps({ stackGap })}
            />
            <Typography variant="caption" color="text.secondary">
              {t('ACYM_VERTICAL_PADDING_DESC')}
            </Typography>
          </>
        )}
        <VerticalAlignInput
          defaultValue={data.props?.contentAlignment ?? 'middle'}
          onChange={(contentAlignment) => setProps({ contentAlignment })}
        />
      </SidebarSection>

      <SidebarSection title={t('ACYM_STYLE')}>
        <MultiStylePropertyPanel
          names={['borderColor', 'borderWidth', 'borderRadius', 'padding']}
          value={data.style}
          onChange={setStyle}
        />
        <TextInput
          label={t('ACYM_HTML_ID_OPTIONAL')}
          defaultValue={data.props?.htmlId ?? ''}
          onChange={(htmlId) => setProps({ htmlId: htmlId || null })}
        />
      </SidebarSection>

      <SidebarSection title={t('ACYM_COLUMNS')}>
        {Array.from({ length: currentCount }, (_, i) => {
          const colStyle = columnStyles[i];
          const bgValue = styleToBackgroundValue(colStyle);
          return (
            <Accordion key={i} disableGutters sx={{ '&:before': { display: 'none' }, boxShadow: 'none', border: '1px solid', borderColor: 'divider' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ minHeight: 36, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
                <Typography variant="body2">{t('ACYM_COLUMN_X_BACKGROUND').replace('%s', String(i + 1))}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0, px: 1, pb: 1 }}>
                <Stack spacing={1}>
                  <NullableColorInput
                    label={t('ACYM_BACKGROUND_COLOR')}
                    defaultValue={colStyle?.backgroundColor ?? null}
                    onChange={(backgroundColor) => updateColumnStyle(i, 'backgroundColor', backgroundColor)}
                  />
                  <BackgroundImageControls
                    value={bgValue}
                    onChange={(patch) => updateColumnBackground(i, patch)}
                    labels={COLUMN_BG_LABELS}
                    repeatOptions={COLUMN_REPEAT_OPTIONS}
                  />
                </Stack>
              </AccordionDetails>
            </Accordion>
          );
        })}
      </SidebarSection>
      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
