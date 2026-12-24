import React from 'react';

import { RoundedCornerOutlined } from '@mui/icons-material';

import EmailLayoutPropsSchema, {
  EmailLayoutProps,
} from '@/documents/blocks/EmailLayout/EmailLayoutPropsSchema';
import useBlockData from '@/hooks/useBlockData';

import { EMAIL_LAYOUT_DEFAULTS } from '@/documents/editor/emailDefaults';
import BaseSidebarPanel from './helpers/BaseSidebarPanel';
import EmailLayoutBackgroundControls from './helpers/inputs/EmailLayoutBackgroundControls';
import ColorInput, { NullableColorInput } from './helpers/inputs/ColorInput';
import { FontFamily } from './helpers/inputs/FontFamily';
import SliderInput from './helpers/inputs/SliderInput';

type EmailLayoutSidebarFieldsProps = {
  data: EmailLayoutProps;
  setData: (v: EmailLayoutProps) => void;
};
export default function EmailLayoutSidebarFields({ data, setData }: EmailLayoutSidebarFieldsProps) {
  const { updateData } = useBlockData(EmailLayoutPropsSchema, setData);

  return (
    <BaseSidebarPanel title={t('ACYM_GLOBAL')}>
      <NullableColorInput
        label={t('ACYM_BACKDROP_COLOR')}
        defaultValue={data.backdropColor ?? EMAIL_LAYOUT_DEFAULTS.backdropColor}
        defaultColor={EMAIL_LAYOUT_DEFAULTS.backdropColor}
        onChange={(backdropColor) => updateData({ ...data, backdropColor })}
      />
      <EmailLayoutBackgroundControls data={data} onChange={(u) => updateData({ ...data, ...u })} surface="backdrop" />
      <NullableColorInput
        label={t('ACYM_CANVAS_COLOR')}
        defaultValue={data.canvasColor ?? EMAIL_LAYOUT_DEFAULTS.canvasColor}
        defaultColor={EMAIL_LAYOUT_DEFAULTS.canvasColor}
        onChange={(canvasColor) => updateData({ ...data, canvasColor })}
      />
      <EmailLayoutBackgroundControls data={data} onChange={(u) => updateData({ ...data, ...u })} surface="canvas" />
      <NullableColorInput
        label={t('ACYM_BORDER_COLOR')}
        defaultValue={data.borderColor ?? null}
        onChange={(borderColor) => updateData({ ...data, borderColor })}
      />
      <SliderInput
        iconLabel={<RoundedCornerOutlined />}
        units="px"
        step={4}
        marks
        min={0}
        max={48}
        label={t('ACYM_BORDER_RADIUS')}
        defaultValue={data.borderRadius ?? 0}
        onChange={(borderRadius) => updateData({ ...data, borderRadius })}
      />
      <FontFamily
        label={t('ACYM_FONT_FAMILY')}
        defaultValue={data.fontFamily ?? EMAIL_LAYOUT_DEFAULTS.fontFamily}
        onChange={(fontFamily) => updateData({ ...data, fontFamily })}
      />
      <ColorInput
        label={t('ACYM_TEXT_COLOR')}
        defaultValue={data.textColor ?? EMAIL_LAYOUT_DEFAULTS.textColor}
        onChange={(textColor) => updateData({ ...data, textColor })}
      />

    </BaseSidebarPanel>
  );
}
