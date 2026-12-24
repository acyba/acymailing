import { useEffect, useRef, useState } from 'react';

import { usePhpConfig } from '../PhpConfigContext';
import { previewShortcode } from '../services/dynamicService';
import { getPreviewLanguage } from '../services/hostContext';

const cache = new Map<string, string>();
const customViews = new Map<string, boolean>();
const inflight = new Map<string, Promise<string>>();

export type ShortcodePreviewState = {
  html: string;
  loading: boolean;
  // Kept apart from an empty html so a server-side error does not look like an option having no effect
  error: string | null;
  // A custom view imposes the layout: finalizeElementFormat() throws away the HTML built from the
  // display options and fills the template instead, so those options have no effect at all.
  customView: boolean;
};

export default function useShortcodePreview(shortcode: string | null | undefined): ShortcodePreviewState {
  const config = usePhpConfig();
  const key = shortcode ? `${getPreviewLanguage()}\u0000${shortcode}` : '';
  const cached = cache.get(key);
  const [html, setHtml] = useState<string>(cached ?? '');
  const [loading, setLoading] = useState<boolean>(!!key && cached === undefined);
  const [error, setError] = useState<string | null>(null);
  const [customView, setCustomView] = useState<boolean>(customViews.get(key) ?? false);
  const lastKey = useRef<string>(key);

  useEffect(() => {
    lastKey.current = key;
    setError(null);
    if (!key) {
      setHtml('');
      setLoading(false);
      return;
    }

    const hit = cache.get(key);
    if (hit !== undefined) {
      setHtml(hit);
      setCustomView(customViews.get(key) ?? false);
      setLoading(false);
      return;
    }

    setLoading(true);
    let cancelled = false;

    let request = inflight.get(key);
    if (!request) {
      request = previewShortcode(config, shortcode ?? '').then(({ content, customView: isCustom }) => {
        cache.set(key, content);
        customViews.set(key, isCustom);
        inflight.delete(key);
        return content;
      }).catch((e) => {
        inflight.delete(key);
        throw e;
      });
      inflight.set(key, request);
    }

    request
      .then((content) => {
        if (cancelled || lastKey.current !== key) return;
        setHtml(content);
        setCustomView(customViews.get(key) ?? false);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled || lastKey.current !== key) return;
        setHtml('');
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [config, key]);

  return { html, loading, error, customView };
}
