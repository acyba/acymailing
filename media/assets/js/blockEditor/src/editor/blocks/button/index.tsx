import React, { CSSProperties } from 'react';
import { z } from 'zod';
import { resolveFontFamily } from '../../../documents/blocks/helpers/fontFamily';
import { COLOR_SCHEMA, FONT_FAMILY_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { BUTTON_LABEL_CLASS, BUTTON_LINK_CLASS } from '../../../documents/editor/globalStylesTypes';
import { getBackgroundStyle } from '../shared';
import BlockSection from '../BlockSection';

const BUTTON_TYPE_SCHEMA = z.enum(['cta', 'unsubscribe', 'confirmation']).optional().nullable();

export const BUTTON_STYLE_RADIUS = {
  rectangle: 0,
  rounded: 4,
  pill: 64,
} as const;

export type TButtonStyle = keyof typeof BUTTON_STYLE_RADIUS;

export const ButtonPropsSchema = z.object({
  style: z
    .object({
      backgroundColor: COLOR_SCHEMA,
      fontSize: z.number().min(0).optional().nullable(),
      fontFamily: FONT_FAMILY_SCHEMA,
      fontWeight: z.enum(['bold', 'normal']).optional().nullable(),
      fontStyle: z.enum(['italic', 'normal']).optional().nullable(),
      textDecoration: z.enum(['underline', 'none']).optional().nullable(),
      textAlign: z.enum(['left', 'center', 'right']).optional().nullable(),
      padding: PADDING_SCHEMA,
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      buttonBackgroundColor: COLOR_SCHEMA,
      buttonStyle: z.enum(['rectangle', 'rounded', 'pill']).optional().nullable(),
      buttonTextColor: COLOR_SCHEMA,
      fullWidth: z.boolean().optional().nullable(),
      size: z.enum(['x-small', 'small', 'medium', 'large']).optional().nullable(),
      // Set from the sliders, each one overrides its side of the size preset
      paddingVertical: z.number().min(0).optional().nullable(),
      paddingHorizontal: z.number().min(0).optional().nullable(),
      text: z.string().optional().nullable(),
      url: z.string().optional().nullable(),
      buttonType: BUTTON_TYPE_SCHEMA,
      directUnsubscribe: z.boolean().optional().nullable(),
      redirectionUrl: z.string().optional().nullable(),
      borderRadius: z.number().min(0).optional().nullable(),
      borderWidth: z.number().min(0).optional().nullable(),
      borderColor: COLOR_SCHEMA,
    })
    .optional()
    .nullable(),
});

export type ButtonProps = z.infer<typeof ButtonPropsSchema>;

function getButtonBorderRadius(props: ButtonProps['props']): number {
  if (props?.borderRadius != null) return props.borderRadius;
  const style = (props?.buttonStyle ?? ButtonPropsDefaults.buttonStyle) as TButtonStyle;
  return BUTTON_STYLE_RADIUS[style] ?? BUTTON_STYLE_RADIUS.rounded;
}

// Documents saved before the explicit option switched to direct unsubscribe as soon as a redirection was
// set — reading it that way when the flag is absent keeps their emails identical.
export function isDirectUnsubscribe(props: ButtonProps['props']): boolean {
  return props?.directUnsubscribe ?? Boolean(props?.redirectionUrl?.trim());
}

export function getButtonHref(props: ButtonProps['props']): string {
  const buttonType = props?.buttonType ?? ButtonPropsDefaults.buttonType;
  switch (buttonType) {
    case 'unsubscribe': {
      // Both tags feed the List-Unsubscribe header (SubscriptionInsertion.php), {direct_unsubscribe} only
      // skips the confirmation page.
      if (!isDirectUnsubscribe(props)) {
        return '{unsubscribe}{/unsubscribe}';
      }

      const redirect = props?.redirectionUrl?.trim();

      // PHP urldecodes the option value before using it, the picker of the other editor encodes it the same way
      return redirect
        ? `{direct_unsubscribe|redirect:${encodeURIComponent(redirect)}}{/direct_unsubscribe}`
        : '{direct_unsubscribe}{/direct_unsubscribe}';
    }
    case 'confirmation':
      return '{confirm}{/confirm}';
    case 'cta':
    default:
      return props?.url ?? ButtonPropsDefaults.url;
  }
}

function getPresetPadding(props: ButtonProps['props']): [number, number] {
  const size = props?.size ?? ButtonPropsDefaults.size;
  switch (size) {
    case 'x-small':
      return [4, 8];
    case 'small':
      return [8, 12];
    case 'large':
      return [16, 32];
    case 'medium':
    default:
      return [12, 20];
  }
}

// [vertical, horizontal] in px
export function getButtonSizePadding(props: ButtonProps['props']): [number, number] {
  const [vertical, horizontal] = getPresetPadding(props);
  return [props?.paddingVertical ?? vertical, props?.paddingHorizontal ?? horizontal];
}

export const ButtonPropsDefaults = {
  text: '',
  url: '',
  fullWidth: false,
  size: 'medium',
  buttonStyle: 'rounded',
  buttonTextColor: '#FFFFFF',
  buttonBackgroundColor: '#999999',
  buttonType: 'cta',
  redirectionUrl: '',
  borderRadius: 4,
  borderWidth: 0,
  borderColor: '#000000',
} as const;

// The sidebar shows these too, so its font controls match what is rendered
export const ButtonStyleDefaults = {
  fontSize: 16,
  fontWeight: 'bold',
} as const;

export function Button({ style, props }: ButtonProps) {
  const text = props?.text ?? ButtonPropsDefaults.text;
  const fullWidth = props?.fullWidth ?? ButtonPropsDefaults.fullWidth;
  const buttonTextColor = props?.buttonTextColor ?? ButtonPropsDefaults.buttonTextColor;
  const buttonBackgroundColor = props?.buttonBackgroundColor ?? ButtonPropsDefaults.buttonBackgroundColor;
  const borderWidth = props?.borderWidth ?? ButtonPropsDefaults.borderWidth;
  const borderColor = props?.borderColor ?? ButtonPropsDefaults.borderColor;
  const href = getButtonHref(props);

  const padding = getButtonSizePadding(props);
  // Ghost padding : le <i> invisible tient la hauteur que Word refuse au padding d'un <a>, et le texte est
  // remonté de la moitié pour rester centré, sinon la boîte déborde sur le bloc suivant. `mso-text-raise`
  // s'exprime en points (1px = 0,75pt), sans unité Word fait ce qu'il veut. Recette :
  // goodemailcode.com/email-code/button.
  const verticalPaddingPt = padding[0] * 0.75;
  const ghostRaise = `${Math.round(verticalPaddingPt * 2)}pt`;
  const textRaise = `${Math.round(verticalPaddingPt)}pt`;
  const wrapperStyle: CSSProperties = {
    backgroundColor: style?.backgroundColor ?? undefined,
    textAlign: style?.textAlign ?? undefined,
    padding: getPadding(style?.padding),
    ...getBackgroundStyle(style),
  };
  const linkStyle: CSSProperties = {
    color: buttonTextColor,
    fontSize: style?.fontSize ?? ButtonStyleDefaults.fontSize,
    fontFamily: resolveFontFamily(style?.fontFamily),
    fontWeight: style?.fontWeight ?? ButtonStyleDefaults.fontWeight,
    fontStyle: style?.fontStyle ?? undefined,
    backgroundColor: buttonBackgroundColor,
    borderRadius: getButtonBorderRadius(props),
    display: fullWidth ? 'block' : 'inline-block',
    padding: `${padding[0]}px ${padding[1]}px`,
    textDecoration: style?.textDecoration ?? 'none',
    border: borderWidth > 0 ? `${borderWidth}px solid ${borderColor}` : undefined,
  };

  return (
    <BlockSection style={wrapperStyle}>
      <a className={BUTTON_LINK_CLASS} href={href} style={linkStyle} target="_blank" rel="noopener noreferrer">
        <span
          dangerouslySetInnerHTML={{
            __html: `<!--[if mso]><i style="letter-spacing: ${padding[1]}px;mso-font-width:-100%;mso-text-raise:${ghostRaise}" hidden>&nbsp;</i><![endif]-->`,
          }}
        />
        <span className={BUTTON_LABEL_CLASS} style={{ msoTextRaise: textRaise } as CSSProperties}>
          {text}
        </span>
        <span
          dangerouslySetInnerHTML={{
            __html: `<!--[if mso]><i style="letter-spacing: ${padding[1]}px;mso-font-width:-100%" hidden>&nbsp;</i><![endif]-->`,
          }}
        />
      </a>
    </BlockSection>
  );
}
