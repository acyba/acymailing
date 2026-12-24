import React, { useEffect, useRef, useState } from 'react';

import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import { PermMediaOutlined } from '@mui/icons-material';
import { VideoProps, VideoPropsDefaults, VideoPropsSchema } from '@/editor/blocks/video';
import { serverCtrl, usePhpConfig } from '@/PhpConfigContext';
import { isMediaManagerAvailable, openMediaManager } from '@/utils/mediaManager';
import useBlockData from '@/hooks/useBlockData';
import { AcymFetchError, acymFetchJson } from '@/services/acymFetch';

import BaseSidebarPanel, { blockTitle } from './helpers/BaseSidebarPanel';
import SidebarSection from './helpers/SidebarSection';
import TextInput from './helpers/inputs/TextInput';
import BackgroundControls from './helpers/inputs/BackgroundControls';
import MultiStylePropertyPanel from './helpers/style-inputs/MultiStylePropertyPanel';

type VideoSidebarPanelProps = {
  data: VideoProps;
  setData: (v: VideoProps) => void;
};

// Only an address that can be a video page triggers the automatic load, not every half-typed string
const LOOKS_LIKE_URL = /^https?:\/\/[^\s/]+\.[^\s]+/i;
const AUTO_LOAD_DELAY = 600;

export default function VideoSidebarPanel({ data, setData }: VideoSidebarPanelProps) {
  const { setProps, setStyle, patchStyle } = useBlockData(VideoPropsSchema, setData, data);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const config = usePhpConfig();

  const videoUrl = data.props?.videoUrl ?? VideoPropsDefaults.videoUrl;
  const thumbnailUrl = data.props?.thumbnailUrl ?? VideoPropsDefaults.thumbnailUrl;

  // The response is written through the latest setProps (an option changed while it loads is kept) and only
  // if the URL has not changed since (a late answer for an older URL is dropped).
  const setPropsRef = useRef(setProps);
  setPropsRef.current = setProps;
  const requestedUrl = useRef('');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const loadThumbnail = async (url: string) => {
    url = url.trim();
    if (!url) return;

    requestedUrl.current = url;
    setLoading(true);
    setError(null);

    try {
      const ajaxUrl = config.ajax + '&ctrl=' + serverCtrl(config, 'mails') + '&task=ajaxCheckVideoUrl';
      const formData = new FormData();
      formData.append('url', url);

      const result = await acymFetchJson<{ new_image_name?: string }>(ajaxUrl, {
        method: 'POST',
        body: formData,
      });
      if (requestedUrl.current !== url) return;

      if (result?.new_image_name) {
        setPropsRef.current({ thumbnailUrl: result.new_image_name });
      } else {
        setError(t('ACYM_INVALID_VIDEO_URL'));
      }
    } catch (e) {
      if (requestedUrl.current !== url) return;
      // The server answers an unsupported URL with an error envelope (HTTP 200): that is the user's URL,
      // not a failure of the site, and the message says which platforms work
      const rejected = e instanceof AcymFetchError && e.status === 200;
      setError(rejected ? t('ACYM_INVALID_VIDEO_URL') : t('ACYM_FAILED_LOAD_X').replace('%s', t('ACYM_THUMBNAIL').toLowerCase()));
    } finally {
      if (requestedUrl.current === url) setLoading(false);
    }
  };

  const handleVideoUrlChange = (url: string) => {
    setProps({ videoUrl: url, thumbnailUrl: '' });
    window.clearTimeout(timer.current);
    requestedUrl.current = '';
    setLoading(false);
    setError(null);
    if (LOOKS_LIKE_URL.test(url.trim())) {
      timer.current = window.setTimeout(() => loadThumbnail(url), AUTO_LOAD_DELAY);
    }
  };

  const handleBrowseThumbnail = async () => {
    const media = await openMediaManager();
    if (media) setProps({ thumbnailUrl: media.url });
  };

  return (
    <BaseSidebarPanel title={blockTitle('ACYM_VIDEO')}>
      <SidebarSection title={t('ACYM_CONTENT')} defaultOpen>
        <TextInput
          label={t('ACYM_VIDEO_URL')}
          defaultValue={videoUrl}
          onChange={handleVideoUrlChange}
        />

        <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => loadThumbnail(videoUrl)}
            disabled={loading || !videoUrl.trim()}
          >
            {loading ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
            {loading ? t('ACYM_LOADING') : t('ACYM_RELOAD_THUMBNAIL')}
          </Button>

          {isMediaManagerAvailable() && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PermMediaOutlined />}
              onClick={handleBrowseThumbnail}
            >
              {t('ACYM_BROWSE')}
            </Button>
          )}
        </Stack>

        {error && (
          <Typography variant="body2" color="error" sx={{ mb: 1 }}>
            {error}
          </Typography>
        )}

        {thumbnailUrl && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
              {t('ACYM_PREVIEW')}
            </Typography>
            <Box
              component="img"
              src={thumbnailUrl}
              alt={t('ACYM_THUMBNAIL')}
              sx={{ maxWidth: '100%', borderRadius: '4px', border: '1px solid', borderColor: 'divider' }}
            />
          </Box>
        )}

      </SidebarSection>

      <SidebarSection title={t('ACYM_LAYOUT')}>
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
