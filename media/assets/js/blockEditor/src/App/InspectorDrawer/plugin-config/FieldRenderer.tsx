import React from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { usePhpConfig } from '../../../PhpConfigContext';
import { useShadowRoot } from '../../../ShadowRootContext';
import { PluginField } from '../../../services/dynamicService';

import DateField from './DateField';

type Props = {
  field: PluginField;
  value: unknown;
  values?: Record<string, string>;
  onChange: (name: string, value: unknown) => void;
};

export default function FieldRenderer({ field, value, values, onChange }: Props) {
  const containerElement = useShadowRoot();

  switch (field.type) {
    case 'checkbox':
      return (
        <Box>
          <Typography variant="caption" color="text.secondary" fontWeight={600}>{field.label}</Typography>
          <FormGroup>
            {field.options?.map((opt) => {
              const checked: string[] = value ? String(value).split(field.separator ?? ',') : [];
              return (
                <FormControlLabel
                  key={opt.value}
                  control={
                    <Checkbox size="small" checked={checked.includes(opt.value)}
                      onChange={(e) => {
                        const next = e.target.checked ? [...checked, opt.value] : checked.filter((v) => v !== opt.value);
                        onChange(field.name, next.join(field.separator ?? ','));
                      }}
                    />
                  }
                  label={<Typography variant="body2">{opt.label}</Typography>}
                />
              );
            })}
          </FormGroup>
        </Box>
      );

    case 'select': case 'radio': case 'language': {
      const current = String(value ?? field.default ?? '');
      const items = field.options?.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>);

      if (!field.defaultdir) {
        return (
          <TextField select size="small" variant="standard" label={field.label}
            value={current} onChange={(e) => onChange(field.name, e.target.value)}
            SelectProps={{ MenuProps: { container: () => containerElement } }} fullWidth
          >
            {items}
          </TextField>
        );
      }

      // handleOrderBy() reads the direction as the second half of the value, it is never optional
      const [column, direction = field.defaultdir] = current.split(',');

      return (
        <Stack direction="row" spacing={1}>
          <TextField select size="small" variant="standard" label={field.label} sx={{ flex: 1 }}
            value={column} onChange={(e) => onChange(field.name, `${e.target.value},${direction}`)}
            SelectProps={{ MenuProps: { container: () => containerElement } }}
          >
            {items}
          </TextField>
          <TextField select size="small" variant="standard" sx={{ width: 110 }}
            value={direction} onChange={(e) => onChange(field.name, `${column},${e.target.value}`)}
            SelectProps={{ MenuProps: { container: () => containerElement } }}
          >
            <MenuItem value="asc">{t('ACYM_ASC')}</MenuItem>
            <MenuItem value="desc">{t('ACYM_DESC')}</MenuItem>
          </TextField>
        </Stack>
      );
    }

    case 'multiselect': {
      const selected = String(value ?? field.default ?? '').split(',').filter(Boolean);

      return (
        <TextField select size="small" variant="standard" label={field.label} fullWidth
          value={selected}
          SelectProps={{
            multiple: true,
            MenuProps: { container: () => containerElement },
            renderValue: (picked) => (picked as string[])
              .map((v) => field.options?.find((opt) => opt.value === v)?.label ?? v)
              .join(', '),
          }}
          onChange={(e) => onChange(field.name, (e.target.value as unknown as string[]).join(','))}
        >
          {field.options?.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
        </TextField>
      );
    }

    case 'intextfield': {
      const [before, after] = (field.text ?? '%s').split('%s');

      return (
        <Box>
          <Typography variant="caption" color="text.secondary" fontWeight={600}>{field.label}</Typography>
          <Stack direction="row" spacing={1} alignItems="baseline">
            {before && <Typography variant="body2">{before}</Typography>}
            <TextField size="small" variant="standard" sx={{ width: 80 }}
              type={field.isNumber ? 'number' : 'text'}
              value={value ?? field.default ?? ''} onChange={(e) => onChange(field.name, e.target.value)}
            />
            {after && <Typography variant="body2">{after}</Typography>}
          </Stack>
        </Box>
      );
    }

    case 'date':
      return (
        <DateField
          label={field.label}
          value={String(value ?? field.default ?? '')}
          relativeDate={field.relativeDate ?? '-'}
          onChange={(v) => onChange(field.name, v)}
        />
      );

    case 'boolean':
      return (
        <FormControlLabel
          control={<Checkbox size="small" checked={value === '1' || value === true} onChange={(e) => onChange(field.name, e.target.checked ? '1' : '0')} />}
          label={<Typography variant="body2">{field.label}</Typography>}
        />
      );

    case 'text':
      return <TextField size="small" variant="standard" label={field.label} placeholder={field.placeholder}
        value={value ?? field.default ?? ''} onChange={(e) => onChange(field.name, e.target.value)} fullWidth />;

    case 'number':
      return <TextField size="small" variant="standard" type="number" label={field.label}
        value={value ?? field.default ?? 0} onChange={(e) => onChange(field.name, e.target.value)}
        inputProps={{ min: field.min, max: field.max }} fullWidth />;

    case 'pictures': {
      const resize = (values?.pict ?? (field.default != null ? String(field.default) : '')) === 'resized';
      const maxwidth = values?.maxwidth ?? String(field.maxwidth ?? 150);
      const maxheight = values?.maxheight ?? String(field.maxheight ?? 150);
      const caption = (values?.caption ?? String(field.captionDefault ?? '0')) === '1';
      return (
        <Box>
          <FormControlLabel
            control={<Checkbox size="small" checked={resize}
              onChange={(e) => onChange('pict', e.target.checked ? 'resized' : '1')} />}
            label={<Typography variant="body2">{t('ACYM_RESIZE_PICTURES')}</Typography>}
          />
          {resize && (
            <Stack direction="row" spacing={1} mt={1}>
              <TextField size="small" variant="standard" type="number" label={t('ACYM_MAX_WIDTH')}
                value={maxwidth} onChange={(e) => onChange('maxwidth', e.target.value)} sx={{ flex: 1 }} />
              <TextField size="small" variant="standard" type="number" label={t('ACYM_MAX_HEIGHT')}
                value={maxheight} onChange={(e) => onChange('maxheight', e.target.value)} sx={{ flex: 1 }} />
            </Stack>
          )}
          {field.caption && (
            <FormControlLabel
              control={<Checkbox size="small" checked={caption}
                onChange={(e) => onChange('caption', e.target.checked ? '1' : '0')} />}
              label={<Typography variant="body2">{t('ACYM_CAPTION')}</Typography>}
            />
          )}
        </Box>
      );
    }

    default:
      return null;
  }
}

// Same pictures as WYSID's format buttons (PluginHelper::displayFormatPanel): nothing to translate.
// Outlined even when selected: a filled button would hide the dark picture.
export function FormatSelector({ formats, value, onChange }: { formats: string[]; value: string; onChange: (v: string) => void }) {
  const { mediaUrl } = usePhpConfig();

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" fontWeight={600}>{t('ACYM_FORMAT')}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.5, mt: 0.5 }}>
        {formats.map((f) => (
          <Button key={f} size="small" variant="outlined"
            onClick={() => onChange(f)} aria-label={f} title={f} aria-pressed={value === f}
            sx={value === f ? { py: 0.5, backgroundColor: 'action.selected', border: 2, borderColor: 'primary.main', '&:hover': { border: 2 } } : { py: 0.5 }}>
            <img src={`${mediaUrl}images/editor/dcontent_formats/${f.toLowerCase()}.png`} alt="" style={{ height: 40 }} />
          </Button>
        ))}
      </Box>
    </Box>
  );
}
