import React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ExpandMore,
} from '@mui/icons-material';

import { FONT_FAMILIES, getFontFamilyLabel } from '@/documents/blocks/helpers/fontFamily';
import { useShadowRoot } from '@/ShadowRootContext';
import { NullableColorInput } from '@/App/InspectorDrawer/ConfigurationPanel/input-panels/helpers/inputs/ColorInput';
import TextStyleInput from '../ConfigurationPanel/input-panels/helpers/inputs/TextStyleInput';

type Props = {
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
  showImage?: boolean;
};

export const STYLE_KEYS = ['title', 'desc']
  .flatMap((prefix) => ['font', 'size', 'color', 'b', 'i', 'u'].map((suffix) => `${prefix}_${suffix}`))
  .concat('img_radius');
function TypographyControls({
  prefix,
  values,
  onChange,
  containerElement,
}: {
  prefix: string;
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
  containerElement: HTMLElement | null;
}) {
  const get = (k: string) => values[`${prefix}_${k}`] ?? '';
  const bold = get('b') === '1';
  const italic = get('i') === '1';
  const underline = get('u') === '1';

  return (
    <Stack spacing={1.5}>
      <TextField select size="small" variant="standard" label={t('ACYM_FONT_FAMILY')}
        value={get('font')} onChange={(e) => onChange(`${prefix}_font`, e.target.value)}
        SelectProps={{ MenuProps: { container: () => containerElement } }} fullWidth>
        <MenuItem value="">{t('ACYM_MATCH_MAIL_SETTINGS')}</MenuItem>
        {FONT_FAMILIES.map((f) => (
          <MenuItem key={f.key} value={f.value} sx={{ fontFamily: f.value }}>{getFontFamilyLabel(f)}</MenuItem>
        ))}
      </TextField>

      <TextField size="small" variant="standard" type="number" label={t('ACYM_FONT_SIZE')}
        value={get('size')} onChange={(e) => onChange(`${prefix}_size`, e.target.value)}
        inputProps={{ min: 8, max: 96 }} />

      <NullableColorInput label={t('ACYM_TEXT_COLOR')} defaultValue={get('color') || null}
        onChange={(c) => onChange(`${prefix}_color`, c ?? '')} />

      <TextStyleInput
        bold={bold}
        italic={italic}
        underline={underline}
        onChange={(style, enabled) => onChange(`${prefix}_${style.charAt(0)}`, enabled ? '1' : '')}
      />
    </Stack>
  );
}

export default function ElementStyleControls({ values, onChange, showImage }: Props) {
  const containerElement = useShadowRoot();

  const section = (label: string, content: React.ReactNode) => (
    <Accordion disableGutters elevation={0} sx={{ '&:before': { display: 'none' }, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
      <AccordionSummary expandIcon={<ExpandMore fontSize="small" />} sx={{ minHeight: 40 }}>
        <Typography variant="body2" fontWeight={600}>{label}</Typography>
      </AccordionSummary>
      <AccordionDetails>{content}</AccordionDetails>
    </Accordion>
  );

  return (
    <Stack spacing={1}>
      {section(t('ACYM_TITLE'), <TypographyControls prefix="title" values={values} onChange={onChange} containerElement={containerElement} />)}
      {section(t('ACYM_DESCRIPTION'), <TypographyControls prefix="desc" values={values} onChange={onChange} containerElement={containerElement} />)}
      {showImage && section(t('ACYM_IMAGE'),
        <TextField size="small" variant="standard" type="number" label={t('ACYM_BORDER_RADIUS')}
          value={values.img_radius ?? ''} onChange={(e) => onChange('img_radius', e.target.value)}
          inputProps={{ min: 0, max: 200 }} fullWidth />,
      )}
    </Stack>
  );
}
