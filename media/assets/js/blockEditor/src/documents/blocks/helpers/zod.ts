import { z } from 'zod';

import { FONT_FAMILY_NAMES } from './fontFamily';

export function zColor() {
  return z.string().regex(/^#[0-9a-fA-F]{6}$/);
}

export function zFontFamily() {
  return z.enum(FONT_FAMILY_NAMES);
}

export function zFontWeight() {
  return z.enum(['bold', 'normal']);
}

export function zTextAlign() {
  return z.enum(['left', 'center', 'right']);
}

export function zPadding() {
  return z.object({
    top: z.number(),
    bottom: z.number(),
    right: z.number(),
    left: z.number(),
  });
}

export const COLOR_SCHEMA = zColor().nullable().optional();
export const FONT_FAMILY_SCHEMA = zFontFamily().nullable().optional();
export const PADDING_SCHEMA = zPadding().optional().nullable();

export const getPadding = (padding: z.infer<typeof PADDING_SCHEMA>) =>
  padding ? `${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px` : undefined;

export function zBackground() {
  return {
    backgroundImage: z.string().optional().nullable(),
    backgroundSize: z.enum(['cover', 'contain', 'auto']).optional().nullable(),
    backgroundRepeat: z.enum(['no-repeat', 'repeat', 'repeat-x', 'repeat-y']).optional().nullable(),
    backgroundPosition: z.enum(['center', 'top', 'bottom', 'left', 'right']).optional().nullable(),
  };
}

export function zBackdrop() {
  return {
    backdropImage: z.string().optional().nullable(),
    backdropSize: z.enum(['cover', 'contain', 'auto']).optional().nullable(),
    backdropRepeat: z.enum(['no-repeat', 'repeat', 'repeat-x', 'repeat-y']).optional().nullable(),
    backdropPosition: z.enum(['center', 'top', 'bottom', 'left', 'right']).optional().nullable(),
  };
}
