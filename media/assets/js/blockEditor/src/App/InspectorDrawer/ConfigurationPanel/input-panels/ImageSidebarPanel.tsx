import React, { useEffect, useState } from 'react';

import {
  PermMediaOutlined,
  GifBoxOutlined,
} from '@mui/icons-material';
import { Button, Stack } from '@mui/material';
import { ImageProps, ImagePropsSchema } from '@/editor/blocks/image';
import { isMediaManagerAvailable, openMediaManager, takePendingMediaRequest } from '@/utils/mediaManager';
import { useSelectedBlockId } from '@/documents/editor/EditorContext';
import GifPicker from '@/components/GifPicker';
import UnsplashPicker from '@/components/UnsplashPicker';
import useBlockData from '@/hooks/useBlockData';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SidebarSection from './helpers/SidebarSection';
import TextDimensionInput from './helpers/inputs/TextDimensionInput';
import TextInput from './helpers/inputs/TextInput';
import VerticalAlignInput from './helpers/inputs/VerticalAlignInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type ImageSidebarPanelProps = {
  data: ImageProps;
  setData: (v: ImageProps) => void;
};
export default function ImageSidebarPanel({ data, setData }: ImageSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(ImagePropsSchema, setData, data);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [unsplashPickerOpen, setUnsplashPickerOpen] = useState(false);

  const handleBrowseMedia = async () => {
    const media = await openMediaManager();
    if (media) {
      // The CMS library also gives a title and a caption, WYSID uses them the same way (joomla.js validateMediaSelection)
      setProps({
        url: media.url,
        alt: media.alt || data.props?.alt || '',
        title: media.title || data.props?.title || null,
        caption: media.caption || data.props?.caption || null,
      });
    }
  };

  const selectedBlockId = useSelectedBlockId();
  useEffect(() => {
    if (selectedBlockId && takePendingMediaRequest(selectedBlockId) && isMediaManagerAvailable()) {
      handleBrowseMedia();
    }
    // Only when the panel shows up: the request is taken once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_IMAGE')}>
      <SidebarSection title={t('ACYM_CONTENT')} defaultOpen>
        <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
          {isMediaManagerAvailable() && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PermMediaOutlined />}
              onClick={handleBrowseMedia}
            >
              {t('ACYM_BROWSE_MEDIA')}
            </Button>
          )}
          <Button
            variant="outlined"
            size="small"
            startIcon={<GifBoxOutlined />}
            onClick={() => setGifPickerOpen(true)}
          >
            {t('ACYM_GIF')}
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => setUnsplashPickerOpen(true)}
          >
            {t('ACYM_UNSPLASH')}
          </Button>
        </Stack>
        <GifPicker
          open={gifPickerOpen}
          onClose={() => setGifPickerOpen(false)}
          onSelect={(url) => setProps({ url })}
        />
        <UnsplashPicker
          open={unsplashPickerOpen}
          onClose={() => setUnsplashPickerOpen(false)}
          onSelect={(url, alt) => setProps({ url, alt: alt || data.props?.alt || '' })}
        />

        <TextInput
          label={t('ACYM_SOURCE_URL')}
          defaultValue={data.props?.url ?? ''}
          onChange={(v) => setProps({ url: v.trim() || null })}
        />

        <TextInput
          label={t('ACYM_IMAGE_ALT')}
          dynamicText
          defaultValue={data.props?.alt ?? ''}
          onChange={(alt) => setProps({ alt })}
        />
        <TextInput
          label={t('ACYM_IMAGE_TITLE')}
          helperText={t('ACYM_IMAGE_TITLE_DESCRIPTION')}
          defaultValue={data.props?.title ?? ''}
          onChange={(title) => setProps({ title: title || null })}
        />
        <TextInput
          label={t('ACYM_CAPTION')}
          defaultValue={data.props?.caption ?? ''}
          onChange={(caption) => setProps({ caption: caption || null })}
        />
        <TextInput
          label={t('ACYM_CLICK_THROUGH_URL')}
          dynamicText
          defaultValue={data.props?.linkHref ?? ''}
          onChange={(v) => setProps({ linkHref: v.trim() || null })}
        />
      </SidebarSection>

      <SidebarSection title={t('ACYM_LAYOUT')}>
        <Stack direction="row" spacing={2}>
          <TextDimensionInput
            label={t('ACYM_WIDTH')}
            defaultValue={data.props?.width}
            onChange={(width) => setProps({ width })}
          />
          <TextDimensionInput
            label={t('ACYM_HEIGHT')}
            defaultValue={data.props?.height}
            onChange={(height) => setProps({ height })}
          />
        </Stack>

        <VerticalAlignInput
          defaultValue={data.props?.contentAlignment ?? 'middle'}
          onChange={(contentAlignment) => setProps({ contentAlignment })}
        />
        <MultiStylePropertyPanel
          names={['textAlign', 'padding']}
          value={data.style}
          onChange={setStyle}
        />
      </SidebarSection>

      <BackgroundControls style={data.style} onPatch={patchStyle} />
    </BaseSidebarPanel>
  );
}
