import React from 'react';

import SidebarSection from '../SidebarSection';
import BackgroundImageControls, { BackgroundStyleSlice, bgPatchToStylePatch, styleToBackgroundValue } from './BackgroundImageControls';
import { NullableColorInput } from './ColorInput';

type Props = {
  style: (BackgroundStyleSlice & { backgroundColor?: string | null }) | null | undefined;
  onPatch: (patch: Record<string, unknown>) => void;
};

// The background of the zone around the block, not of the block itself (a button's own color is in its Style
// section): kept in its own section, last in every panel, so the two are never read as one.
export default function BackgroundControls({ style, onPatch }: Props) {
  return (
    <SidebarSection title={t('ACYM_ZONE_BACKGROUND')}>
      <NullableColorInput
        label={t('ACYM_BACKGROUND_COLOR')}
        defaultValue={style?.backgroundColor ?? null}
        onChange={(backgroundColor) => onPatch({ backgroundColor })}
      />
      <BackgroundImageControls
        value={styleToBackgroundValue(style)}
        onChange={(patch) => onPatch(bgPatchToStylePatch(patch))}
      />
    </SidebarSection>
  );
}
