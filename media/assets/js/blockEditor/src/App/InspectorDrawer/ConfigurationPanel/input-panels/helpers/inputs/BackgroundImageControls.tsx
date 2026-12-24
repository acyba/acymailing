import React from 'react';
import { Button, ToggleButton } from '@mui/material';
import { PermMediaOutlined, DeleteOutline } from '@mui/icons-material';

import { isMediaManagerAvailable, openMediaManager } from '@/utils/mediaManager';
import RadioGroupInput from './RadioGroupInput';
import TextInput from './TextInput';

export type BackgroundImageValue = {
  url?: string | null;
  size?: string | null;
  repeat?: string | null;
  position?: string | null;
};

export type BackgroundStyleSlice = {
  backgroundImage?: string | null;
  backgroundSize?: string | null;
  backgroundRepeat?: string | null;
  backgroundPosition?: string | null;
};

export function styleToBackgroundValue(style: BackgroundStyleSlice | null | undefined): BackgroundImageValue {
  return {
    url: style?.backgroundImage,
    size: style?.backgroundSize,
    repeat: style?.backgroundRepeat,
    position: style?.backgroundPosition,
  };
}

export function bgPatchToStylePatch(patch: Partial<BackgroundImageValue>): Partial<BackgroundStyleSlice> {
  const out: Partial<BackgroundStyleSlice> = {};
  if (patch.url !== undefined) out.backgroundImage = patch.url;
  if (patch.size !== undefined) out.backgroundSize = patch.size;
  if (patch.repeat !== undefined) out.backgroundRepeat = patch.repeat;
  if (patch.position !== undefined) out.backgroundPosition = patch.position;
  return out;
}

type Option = { value: string; label: string };

type Labels = { url?: string; size?: string; repeat?: string; position?: string };

type Props = {
  value: BackgroundImageValue;
  onChange: (patch: Partial<BackgroundImageValue>) => void;
  labels?: Labels;
  repeatOptions?: Option[];
};

export default function BackgroundImageControls({
  value,
  onChange,
  labels = {},
  repeatOptions,
}: Props) {
  const sizeOptions: Option[] = [
    { value: 'cover', label: t('ACYM_BG_COVER') },
    { value: 'contain', label: t('ACYM_CONTAIN') },
    { value: 'auto', label: t('ACYM_AUTO_OPTION') },
  ];
  const defaultRepeatOptions: Option[] = [
    { value: 'no-repeat', label: t('ACYM_NONE') },
    { value: 'repeat', label: t('ACYM_REPEAT') },
    { value: 'repeat-x', label: t('ACYM_REPEAT_AXIS_X') },
    { value: 'repeat-y', label: t('ACYM_REPEAT_AXIS_Y') },
  ];
  const positionOptions: Option[] = [
    { value: 'center', label: t('ACYM_CENTER') },
    { value: 'top', label: t('ACYM_POSITION_TOP') },
    { value: 'bottom', label: t('ACYM_POSITION_BOTTOM') },
    { value: 'left', label: t('ACYM_LEFT') },
    { value: 'right', label: t('ACYM_RIGHT') },
  ];
  const defaultLabels: Required<Labels> = {
    url: t('ACYM_BACKGROUND_IMAGE_URL'),
    size: t('ACYM_BACKGROUND_SIZE'),
    repeat: t('ACYM_BACKGROUND_REPEAT'),
    position: t('ACYM_BACKGROUND_POSITION'),
  };
  const url = value.url ?? '';
  const size = value.size ?? 'cover';
  const repeat = value.repeat ?? 'no-repeat';
  const position = value.position ?? 'center';
  const l = { ...defaultLabels, ...labels };

  const handleBrowse = async () => {
    const media = await openMediaManager();
    if (media) onChange({ url: media.url });
  };

  return (
    <>
      <TextInput
        label={l.url}
        defaultValue={url}
        onChange={(v) => onChange({ url: v || null })}
      />

      {isMediaManagerAvailable() && (
        <Button
          variant="outlined"
          size="small"
          startIcon={<PermMediaOutlined />}
          onClick={handleBrowse}
          sx={{ mb: 1 }}
        >
          {t('ACYM_BROWSE_MEDIA')}
        </Button>
      )}

      {url && (
        <Button
          variant="text"
          size="small"
          color="error"
          startIcon={<DeleteOutline />}
          onClick={() => onChange({ url: null })}
          sx={{ mb: 1 }}
        >
          {t('ACYM_DELETE')}
        </Button>
      )}

      {url && (
        <>
          <RadioGroupInput label={l.size} defaultValue={size} onChange={(v) => onChange({ size: v })}>
            {sizeOptions.map((o) => (
              <ToggleButton key={o.value} value={o.value}>{o.label}</ToggleButton>
            ))}
          </RadioGroupInput>

          <RadioGroupInput label={l.repeat} defaultValue={repeat} onChange={(v) => onChange({ repeat: v })}>
            {(repeatOptions ?? defaultRepeatOptions).map((o) => (
              <ToggleButton key={o.value} value={o.value}>{o.label}</ToggleButton>
            ))}
          </RadioGroupInput>

          <RadioGroupInput label={l.position} defaultValue={position} onChange={(v) => onChange({ position: v })}>
            {positionOptions.map((o) => (
              <ToggleButton key={o.value} value={o.value}>{o.label}</ToggleButton>
            ))}
          </RadioGroupInput>
        </>
      )}
    </>
  );
}
