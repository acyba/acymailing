import React, { useState } from 'react';

import {
  Box,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  AlignHorizontalLeftOutlined,
  AlignHorizontalRightOutlined,
  RoundedCornerOutlined,
  VerticalAlignTopOutlined,
  VerticalAlignBottomOutlined,
} from '@mui/icons-material';

import {
  setDocument,
  useDocument,
  useGlobalStyles,
  setElementStyle,
  setGlobalStyleProp,
} from '../../documents/editor/EditorContext';
import { TElementType, ELEMENT_TYPES } from '../../documents/editor/globalStylesTypes';
import { EmailLayoutProps } from '../../documents/blocks/EmailLayout/EmailLayoutPropsSchema';
import EmailLayoutPropsSchema from '../../documents/blocks/EmailLayout/EmailLayoutPropsSchema';
import { EMAIL_LAYOUT_DEFAULTS } from '../../documents/editor/emailDefaults';

import BaseSidebarPanel from './ConfigurationPanel/input-panels/helpers/BaseSidebarPanel';
import { SectionGroup } from './ConfigurationPanel/input-panels/helpers/sectionGroup';
import BooleanInput from './ConfigurationPanel/input-panels/helpers/inputs/BooleanInput';
import ColorInput, { NullableColorInput } from './ConfigurationPanel/input-panels/helpers/inputs/ColorInput';
import { FontFamily, NullableFontFamily } from './ConfigurationPanel/input-panels/helpers/inputs/FontFamily';
import FontSizeInput from './ConfigurationPanel/input-panels/helpers/inputs/FontSizeInput';
import TextStyleInput from './ConfigurationPanel/input-panels/helpers/inputs/TextStyleInput';
import SliderInput from './ConfigurationPanel/input-panels/helpers/inputs/SliderInput';
import TextInput from './ConfigurationPanel/input-panels/helpers/inputs/TextInput';
import EmailLayoutBackgroundControls from './ConfigurationPanel/input-panels/helpers/inputs/EmailLayoutBackgroundControls';
import { useShadowRoot } from '../../ShadowRootContext';

const heading = (n: string) => `${t('ACYM_HEADING_LEVEL_X').replace('%s', n)} (h${n})`;

const getElementLabels = (): Record<TElementType, string> => ({
  p: `${t('ACYM_PARAGRAPH')} (p)`,
  a: `${t('ACYM_LINK')} (a)`,
  'span.acym_link': t('ACYM_ELEMENT_DYNAMIC_LINK'),
  li: t('ACYM_ELEMENT_LIST_ITEM'),
  h1: heading('1'),
  h2: heading('2'),
  h3: heading('3'),
  h4: heading('4'),
  h5: heading('5'),
  h6: heading('6'),
});

const LINE_HEIGHT_OPTIONS = ['inherit', '1', '1.2', '1.4', '1.6', '1.8', '2'];

function ElementStyleEditor({ element }: { element: TElementType }) {
  const globalStyles = useGlobalStyles();
  const style = globalStyles.elements[element] ?? {};
  const containerElement = useShadowRoot();

  return (
    <Stack spacing={3}>
      <NullableFontFamily
        label={t('ACYM_FONT_FAMILY')}
        defaultValue={style.fontFamily ?? null}
        onChange={(v) => setElementStyle(element, { fontFamily: v })}
      />

      <FontSizeInput
        label={t('ACYM_FONT_SIZE')}
        defaultValue={parseInt(style.fontSize ?? '14', 10)}
        onChange={(v) => setElementStyle(element, { fontSize: `${v}px` })}
      />

      <TextField
        select
        variant="standard"
        label={t('ACYM_LINE_HEIGHT')}
        value={style.lineHeight ?? 'inherit'}
        onChange={(e) => setElementStyle(element, { lineHeight: e.target.value })}
        SelectProps={{ MenuProps: { container: () => containerElement } }}
      >
        {LINE_HEIGHT_OPTIONS.map((v) => (
          <MenuItem key={v} value={v}>{v === 'inherit' ? t('ACYM_DEFAULT') : v}</MenuItem>
        ))}
      </TextField>

      <TextStyleInput
        label={t('ACYM_FONT_STYLE')}
        bold={style.fontWeight === 'bold'}
        italic={style.fontStyle === 'italic'}
        onChange={(textStyle, enabled) => setElementStyle(element, textStyle === 'bold'
          ? { fontWeight: enabled ? 'bold' : 'normal' }
          : { fontStyle: enabled ? 'italic' : 'normal' })}
      />

      <ColorInput
        label={t('ACYM_COLOR')}
        defaultValue={style.color ?? '#000000'}
        onChange={(v) => setElementStyle(element, { color: v })}
      />
    </Stack>
  );
}

export default function StylesPanel() {
  const block = useDocument().root;
  const globalStyles = useGlobalStyles();
  const [selectedElement, setSelectedElement] = useState<TElementType>('p');
  const containerElement = useShadowRoot();

  if (!block || block.type !== 'EmailLayout') {
    return <p>{t('ACYM_BLOCK_NOT_FOUND')}</p>;
  }

  const layoutData = block.data as EmailLayoutProps;
  const updateLayout = (updates: Partial<EmailLayoutProps>) => {
    const res = EmailLayoutPropsSchema.safeParse({ ...layoutData, ...updates });
    if (res.success) {
      setDocument({ root: { type: 'EmailLayout', data: res.data } });
    }
  };

  return (
    <SectionGroup>
      <BaseSidebarPanel title={t('ACYM_EMAIL_CANVAS')}>
        <NullableColorInput
          label={t('ACYM_BACKDROP_COLOR')}
          defaultValue={layoutData.backdropColor ?? EMAIL_LAYOUT_DEFAULTS.backdropColor}
          defaultColor={EMAIL_LAYOUT_DEFAULTS.backdropColor}
          onChange={(v) => updateLayout({ backdropColor: v })}
        />
        <EmailLayoutBackgroundControls data={layoutData} onChange={updateLayout} surface="backdrop" />
        <NullableColorInput
          label={t('ACYM_CANVAS_COLOR')}
          defaultValue={layoutData.canvasColor ?? EMAIL_LAYOUT_DEFAULTS.canvasColor}
          defaultColor={EMAIL_LAYOUT_DEFAULTS.canvasColor}
          onChange={(v) => updateLayout({ canvasColor: v })}
        />
        <EmailLayoutBackgroundControls data={layoutData} onChange={updateLayout} surface="canvas" />
        <NullableColorInput
          label={t('ACYM_BORDER_COLOR')}
          defaultValue={layoutData.borderColor ?? null}
          onChange={(v) => updateLayout({ borderColor: v })}
        />
        <SliderInput
          iconLabel={<RoundedCornerOutlined />}
          units="px"
          step={4}
          marks
          min={0}
          max={48}
          label={t('ACYM_BORDER_RADIUS')}
          defaultValue={layoutData.borderRadius ?? 0}
          onChange={(v) => updateLayout({ borderRadius: v })}
        />
      </BaseSidebarPanel>

      <Divider />

      <BaseSidebarPanel title={t('ACYM_COLOR_PALETTE')} defaultOpen={false}>
        <Stack direction="row" spacing={1}>
          {globalStyles.mainColors.map((color, i) => (
            <ColorInput
              key={i}
              label={t('ACYM_COLOR_X').replace('%s', String(i + 1))}
              defaultValue={color}
              onChange={(v) => {
                const newColors: [string, string, string] = [...globalStyles.mainColors];
                newColors[i] = v;
                setGlobalStyleProp('mainColors', newColors);
              }}
            />
          ))}
        </Stack>
      </BaseSidebarPanel>

      <Divider />

      <BaseSidebarPanel title={t('ACYM_CONTENT_MARGINS')} defaultOpen={false}>
        <SliderInput
          iconLabel={<VerticalAlignTopOutlined sx={{ fontSize: 16 }} />}
          units="px"
          step={5}
          min={0}
          max={100}
          label={t('ACYM_TOP_MARGIN')}
          defaultValue={globalStyles.contentPadding.top}
          onChange={(v) => setGlobalStyleProp('contentPadding', { ...globalStyles.contentPadding, top: v })}
        />
        <SliderInput
          iconLabel={<VerticalAlignBottomOutlined sx={{ fontSize: 16 }} />}
          units="px"
          step={5}
          min={0}
          max={100}
          label={t('ACYM_BOTTOM_MARGIN')}
          defaultValue={globalStyles.contentPadding.bottom}
          onChange={(v) => setGlobalStyleProp('contentPadding', { ...globalStyles.contentPadding, bottom: v })}
        />
        <SliderInput
          iconLabel={<AlignHorizontalLeftOutlined sx={{ fontSize: 16 }} />}
          units="px"
          step={5}
          min={0}
          max={100}
          label={t('ACYM_LEFT_MARGIN')}
          defaultValue={globalStyles.contentPadding.left}
          onChange={(v) => setGlobalStyleProp('contentPadding', { ...globalStyles.contentPadding, left: v })}
        />
        <SliderInput
          iconLabel={<AlignHorizontalRightOutlined sx={{ fontSize: 16 }} />}
          units="px"
          step={5}
          min={0}
          max={100}
          label={t('ACYM_RIGHT_MARGIN')}
          defaultValue={globalStyles.contentPadding.right}
          onChange={(v) => setGlobalStyleProp('contentPadding', { ...globalStyles.contentPadding, right: v })}
        />
      </BaseSidebarPanel>

      <Divider />

      <BaseSidebarPanel title={t('ACYM_TYPOGRAPHY')} defaultOpen={false}>
        <FontFamily
          label={t('ACYM_DEFAULT_FONT')}
          defaultValue={globalStyles.defaultFont}
          onChange={(v) => setGlobalStyleProp('defaultFont', v)}
        />

        <TextField
          select
          variant="standard"
          label={t('ACYM_ELEMENT')}
          value={selectedElement}
          onChange={(e) => setSelectedElement(e.target.value as TElementType)}
          SelectProps={{ MenuProps: { container: () => containerElement } }}
        >
          {ELEMENT_TYPES.map((el) => (
            <MenuItem key={el} value={el}>
              {getElementLabels()[el]}
            </MenuItem>
          ))}
        </TextField>

        <Box sx={{ pl: 1, borderLeft: '2px solid', borderColor: 'divider' }}>
          <ElementStyleEditor key={selectedElement} element={selectedElement} />
        </Box>
      </BaseSidebarPanel>

      <Divider />

      <BaseSidebarPanel title={t('ACYM_DARK_MODE')} defaultOpen={false}>
        <BooleanInput
          label={t('ACYM_DARK_MODE_ENABLE')}
          defaultValue={globalStyles.darkMode.enabled}
          onChange={(v) => setGlobalStyleProp('darkMode', { ...globalStyles.darkMode, enabled: v })}
        />
        {globalStyles.darkMode.enabled && (
          <>
            <ColorInput
              label={t('ACYM_BACKGROUND_COLOR')}
              defaultValue={globalStyles.darkMode.backgroundColor}
              onChange={(v) => setGlobalStyleProp('darkMode', { ...globalStyles.darkMode, backgroundColor: v })}
            />
            <ColorInput
              label={t('ACYM_TEXT_COLOR')}
              defaultValue={globalStyles.darkMode.textColor}
              onChange={(v) => setGlobalStyleProp('darkMode', { ...globalStyles.darkMode, textColor: v })}
            />
            <ColorInput
              label={t('ACYM_LINK_COLOR')}
              defaultValue={globalStyles.darkMode.linkColor}
              onChange={(v) => setGlobalStyleProp('darkMode', { ...globalStyles.darkMode, linkColor: v })}
            />
            <Typography variant="caption" color="text.secondary">
              {t('ACYM_DARK_MODE_SCOPE')}
            </Typography>
          </>
        )}
      </BaseSidebarPanel>

      <Divider />

      <BaseSidebarPanel title={t('ACYM_CUSTOM_CSS')} defaultOpen={false}>
        <TextInput
          label={t('ACYM_STYLESHEET')}
          rows={6}
          placeholder="p { color: red; }"
          defaultValue={globalStyles.customCss}
          onChange={(v) => setGlobalStyleProp('customCss', v)}
        />
      </BaseSidebarPanel>
    </SectionGroup>
  );
}
