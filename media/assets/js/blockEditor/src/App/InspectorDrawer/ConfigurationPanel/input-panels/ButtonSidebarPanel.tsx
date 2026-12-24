import React from 'react';

import { Button, ToggleButton, Typography } from '@mui/material';
import { RoundedCornerOutlined, BorderStyleOutlined, HeightOutlined, AttachFileOutlined, SpaceBarOutlined } from '@mui/icons-material';
import {
  BUTTON_STYLE_RADIUS,
  ButtonProps,
  ButtonPropsDefaults,
  ButtonPropsSchema,
  ButtonStyleDefaults,
  TButtonStyle,
  getButtonSizePadding,
  isDirectUnsubscribe,
} from '@/editor/blocks/button';
import { isMediaManagerAvailable, openMediaManager } from '@/utils/mediaManager';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SidebarSection from './helpers/SidebarSection';
import ColorInput from './helpers/inputs/ColorInput';
import RadioGroupInput from './helpers/inputs/RadioGroupInput';
import SliderInput from './helpers/inputs/SliderInput';
import TextInput from './helpers/inputs/TextInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import BooleanInput from './helpers/inputs/BooleanInput';
import TextStyleInput from './helpers/inputs/TextStyleInput';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type ButtonSidebarPanelProps = {
  data: ButtonProps;
  setData: (v: ButtonProps) => void;
};
export default function ButtonSidebarPanel({ data, setData }: ButtonSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(ButtonPropsSchema, setData, data);

  const text = data.props?.text ?? ButtonPropsDefaults.text;
  const url = data.props?.url ?? ButtonPropsDefaults.url;
  const fullWidth = data.props?.fullWidth ?? ButtonPropsDefaults.fullWidth;
  const size = data.props?.size ?? ButtonPropsDefaults.size;
  const buttonStyle = data.props?.buttonStyle ?? ButtonPropsDefaults.buttonStyle;
  const buttonTextColor = data.props?.buttonTextColor ?? ButtonPropsDefaults.buttonTextColor;
  const buttonBackgroundColor = data.props?.buttonBackgroundColor ?? ButtonPropsDefaults.buttonBackgroundColor;
  const buttonType = data.props?.buttonType ?? ButtonPropsDefaults.buttonType;
  const redirectionUrl = data.props?.redirectionUrl ?? ButtonPropsDefaults.redirectionUrl;
  const directUnsubscribe = isDirectUnsubscribe(data.props);
  const borderRadius = data.props?.borderRadius ?? ButtonPropsDefaults.borderRadius;
  const borderWidth = data.props?.borderWidth ?? ButtonPropsDefaults.borderWidth;
  const borderColor = data.props?.borderColor ?? ButtonPropsDefaults.borderColor;
  const [paddingVertical, paddingHorizontal] = getButtonSizePadding(data.props);

  // Same as WYSID's "Select a file": the button links to a file of the media library
  const handleSelectFile = async () => {
    const media = await openMediaManager({ title: t('ACYM_SELECT_FILE'), button: t('ACYM_CHOOSE_FILE') });
    if (media) setProps({ url: media.url });
  };

  const handleStylePresetChange = (preset: string) => {
    const next = preset as TButtonStyle;
    const radius = BUTTON_STYLE_RADIUS[next] ?? BUTTON_STYLE_RADIUS.rounded;
    setProps({ buttonStyle: next, borderRadius: radius });
  };

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_BUTTON')}>
      <SidebarSection title={t('ACYM_CONTENT')} defaultOpen>
        <RadioGroupInput
          label={t('ACYM_TYPE')}
          defaultValue={buttonType}
          onChange={(buttonType) => setProps({ buttonType })}
        >
          <ToggleButton value="cta">{t('ACYM_CTA')}</ToggleButton>
          <ToggleButton value="unsubscribe">{t('ACYM_UNSUB')}</ToggleButton>
          <ToggleButton value="confirmation">{t('ACYM_CONFIRM')}</ToggleButton>
        </RadioGroupInput>

        <TextInput
          label={t('ACYM_TEXT')}
          dynamicText
          defaultValue={text}
          onChange={(text) => setProps({ text })}
        />

        {buttonType === 'cta' && (
          <TextInput
            label={t('ACYM_URL')}
            dynamicText
            defaultValue={url}
            onChange={(url) => setProps({ url })}
          />
        )}
        {buttonType === 'cta' && isMediaManagerAvailable() && (
          <Button variant="outlined" size="small" startIcon={<AttachFileOutlined />} onClick={handleSelectFile} sx={{ alignSelf: 'flex-start' }}>
            {t('ACYM_SELECT_FILE')}
          </Button>
        )}

        {buttonType === 'unsubscribe' && (
          <>
            <BooleanInput
              label={t('ACYM_DIRECT_UNSUBSCRIBE')}
              defaultValue={directUnsubscribe}
              onChange={(directUnsubscribe) => setProps({ directUnsubscribe })}
            />

            {directUnsubscribe && (
              <>
                <TextInput
                  label={t('ACYM_REDIRECTION_URL_OPTIONAL')}
                  defaultValue={redirectionUrl}
                  onChange={(redirectionUrl) => setProps({ redirectionUrl })}
                />
                <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic', py: 1 }}>
                  {t('ACYM_DIRECT_UNSUBSCRIBE_DESC')}
                </Typography>
              </>
            )}
          </>
        )}

        {buttonType === 'confirmation' && (
          <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic', py: 1 }}>
            {t('ACYM_CONFIRMATION_LINK_AUTO_GENERATED')}
          </Typography>
        )}
      </SidebarSection>

      <SidebarSection title={t('ACYM_LAYOUT')}>
        <RadioGroupInput
          label={t('ACYM_WIDTH')}
          defaultValue={fullWidth ? 'FULL_WIDTH' : 'AUTO'}
          onChange={(v) => setProps({ fullWidth: v === 'FULL_WIDTH' })}
        >
          <ToggleButton value="FULL_WIDTH">{t('ACYM_FULL')}</ToggleButton>
          <ToggleButton value="AUTO">{t('ACYM_AUTO_OPTION')}</ToggleButton>
        </RadioGroupInput>
        <RadioGroupInput
          label={t('ACYM_SIZE')}
          defaultValue={size}
          onChange={(size) => setProps({ size, paddingVertical: null, paddingHorizontal: null })}
        >
          <ToggleButton value="x-small">{t('ACYM_SIZE_XS')}</ToggleButton>
          <ToggleButton value="small">{t('ACYM_SIZE_SM')}</ToggleButton>
          <ToggleButton value="medium">{t('ACYM_SIZE_MD')}</ToggleButton>
          <ToggleButton value="large">{t('ACYM_SIZE_LG')}</ToggleButton>
        </RadioGroupInput>
        <SliderInput
          label={t('ACYM_VERTICAL_PADDING')}
          iconLabel={<HeightOutlined fontSize="small" />}
          defaultValue={paddingVertical}
          min={0}
          max={50}
          units="px"
          onChange={(paddingVertical) => setProps({ paddingVertical })}
        />
        <SliderInput
          label={t('ACYM_HORIZONTAL_PADDING')}
          iconLabel={<SpaceBarOutlined fontSize="small" />}
          defaultValue={paddingHorizontal}
          min={0}
          max={50}
          units="px"
          onChange={(paddingHorizontal) => setProps({ paddingHorizontal })}
        />
        <MultiStylePropertyPanel
          names={['textAlign', 'padding']}
          value={data.style}
          onChange={setStyle}
        />
      </SidebarSection>

      <SidebarSection title={t('ACYM_STYLE')}>
        <RadioGroupInput
          label={t('ACYM_STYLE')}
          defaultValue={buttonStyle}
          onChange={handleStylePresetChange}
        >
          <ToggleButton value="rectangle">{t('ACYM_RECTANGLE')}</ToggleButton>
          <ToggleButton value="rounded">{t('ACYM_ROUNDED')}</ToggleButton>
          <ToggleButton value="pill">{t('ACYM_PILL')}</ToggleButton>
        </RadioGroupInput>

        <SliderInput
          label={t('ACYM_BORDER_RADIUS')}
          iconLabel={<RoundedCornerOutlined fontSize="small" />}
          defaultValue={borderRadius}
          min={0}
          max={64}
          units="px"
          onChange={(borderRadius) => setProps({ borderRadius })}
        />
        <SliderInput
          label={t('ACYM_BORDER_WIDTH')}
          iconLabel={<BorderStyleOutlined fontSize="small" />}
          defaultValue={borderWidth}
          min={0}
          max={10}
          units="px"
          onChange={(borderWidth) => setProps({ borderWidth })}
        />
        {borderWidth > 0 && (
          <ColorInput
            label={t('ACYM_BORDER_COLOR')}
            defaultValue={borderColor}
            onChange={(borderColor) => setProps({ borderColor })}
          />
        )}

        <ColorInput
          label={t('ACYM_TEXT_COLOR')}
          defaultValue={buttonTextColor}
          onChange={(buttonTextColor) => setProps({ buttonTextColor })}
        />
        <ColorInput
          label={t('ACYM_BUTTON_COLOR')}
          defaultValue={buttonBackgroundColor}
          onChange={(buttonBackgroundColor) => setProps({ buttonBackgroundColor })}
        />
        <MultiStylePropertyPanel
          names={['fontFamily', 'fontSize']}
          value={{
            ...data.style,
            fontSize: data.style?.fontSize ?? ButtonStyleDefaults.fontSize,
          }}
          onChange={setStyle}
        />
        <TextStyleInput
          label={t('ACYM_FONT_STYLE')}
          // The button is bold by default: "not bold" has to be written, null would bring the default back
          bold={(data.style?.fontWeight ?? ButtonStyleDefaults.fontWeight) === 'bold'}
          italic={data.style?.fontStyle === 'italic'}
          underline={data.style?.textDecoration === 'underline'}
          onChange={(style, enabled) => {
            if (style === 'bold') patchStyle({ fontWeight: enabled ? 'bold' : 'normal' });
            if (style === 'italic') patchStyle({ fontStyle: enabled ? 'italic' : null });
            if (style === 'underline') patchStyle({ textDecoration: enabled ? 'underline' : null });
          }}
        />
      </SidebarSection>
      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
