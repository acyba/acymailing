import React from 'react';

import { EmailLayoutProps } from '@/documents/blocks/EmailLayout/EmailLayoutPropsSchema';

import BackgroundImageControls, { BackgroundImageValue } from './BackgroundImageControls';

type Props = {
  data: EmailLayoutProps;
  onChange: (updates: Partial<EmailLayoutProps>) => void;
  surface: 'backdrop' | 'canvas';
};

export default function EmailLayoutBackgroundControls({ data, onChange, surface }: Props) {
  if (surface === 'backdrop') {
    const value: BackgroundImageValue = {
      url: data.backdropImage,
      size: data.backdropSize,
      repeat: data.backdropRepeat,
      position: data.backdropPosition,
    };
    const update = (patch: Partial<BackgroundImageValue>) => {
      const u: Partial<EmailLayoutProps> = {};
      if (patch.url !== undefined) u.backdropImage = patch.url;
      if (patch.size !== undefined) u.backdropSize = patch.size as EmailLayoutProps['backdropSize'];
      if (patch.repeat !== undefined) u.backdropRepeat = patch.repeat as EmailLayoutProps['backdropRepeat'];
      if (patch.position !== undefined) u.backdropPosition = patch.position as EmailLayoutProps['backdropPosition'];
      onChange(u);
    };
    return <BackgroundImageControls value={value} onChange={update} labels={{ url: t('ACYM_BACKDROP_IMAGE_URL') }} />;
  }

  const value: BackgroundImageValue = {
    url: data.backgroundImage,
    size: data.backgroundSize,
    repeat: data.backgroundRepeat,
    position: data.backgroundPosition,
  };
  const update = (patch: Partial<BackgroundImageValue>) => {
    const u: Partial<EmailLayoutProps> = {};
    if (patch.url !== undefined) u.backgroundImage = patch.url;
    if (patch.size !== undefined) u.backgroundSize = patch.size as EmailLayoutProps['backgroundSize'];
    if (patch.repeat !== undefined) u.backgroundRepeat = patch.repeat as EmailLayoutProps['backgroundRepeat'];
    if (patch.position !== undefined) u.backgroundPosition = patch.position as EmailLayoutProps['backgroundPosition'];
    onChange(u);
  };
  return <BackgroundImageControls value={value} onChange={update} labels={{ url: t('ACYM_CANVAS_IMAGE_URL') }} />;
}
