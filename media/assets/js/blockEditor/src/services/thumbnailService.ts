import type { PhpConfig } from '../PhpConfigContext';
import { acymFetchJson } from './acymFetch';

// Template thumbnails, same rules and endpoint as WYSID (editor_wysid/form_action.js setSaveTmpl + thumbnail.js).
const globalDocument = window.document;

const TYPES_WITHOUT_THUMBNAIL = ['followup', 'notification', 'welcome', 'unsubscribe'];
const CAPTURE_WIDTH = 700;

type THtml2Canvas = (element: HTMLElement, options: Record<string, unknown>) => Promise<HTMLCanvasElement>;

export function shouldGenerateThumbnail(config: Pick<PhpConfig, 'ctrl' | 'saveThumbnail'>, saveAsTemplate: boolean): boolean {
  if (!config.saveThumbnail) return false;

  // An uploaded custom thumbnail wins until the user resets it
  const customThumbnailReset = globalDocument.querySelector('input[name="custom_thumbnail_reset"]') as HTMLInputElement | null;
  if (customThumbnailReset && customThumbnailReset.value !== '1') return false;

  if (saveAsTemplate) return true;

  const mailType = (globalDocument.getElementById('acym__mail__type') as HTMLInputElement | null)?.value ?? '';
  return !config.ctrl.includes('campaigns') && !TYPES_WITHOUT_THUMBNAIL.includes(mailType);
}

// Renders the saved HTML in an off-screen iframe (the editor canvas has selection chrome) and captures it
export async function captureThumbnail(html: string): Promise<string | null> {
  const html2canvas = (window as unknown as { html2canvas?: THtml2Canvas }).html2canvas;
  if (!html2canvas) return null;

  const iframe = globalDocument.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${CAPTURE_WIDTH}px;height:1000px;border:0;`;

  try {
    const loaded = new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
    });
    iframe.srcdoc = html;
    globalDocument.body.appendChild(iframe);
    await loaded;

    const body = iframe.contentDocument?.body;
    if (!body) return null;

    const canvas = await html2canvas(body, {
      logging: false,
      useCORS: true,
      width: CAPTURE_WIDTH,
      height: body.scrollHeight,
      windowWidth: CAPTURE_WIDTH,
    });

    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error('[AcyMailing] Thumbnail capture failed:', error);
    return null;
  } finally {
    iframe.remove();
  }
}

// Returns the stored file name (thumbnail_N.png). With a mail id the server reuses that mail's file.
export async function uploadThumbnail(config: Pick<PhpConfig, 'ajax'>, dataUrl: string, mailId: number): Promise<string | null> {
  const body = new FormData();
  body.append('content', dataUrl);
  body.append('mailId', String(mailId > 0 ? mailId : 0));

  try {
    const data = await acymFetchJson<{ fileName?: string }>(`${config.ajax}&ctrl=mails&task=setNewThumbnail`, {
      method: 'POST',
      body,
    });

    return data?.fileName ?? null;
  } catch (error) {
    console.error('[AcyMailing] Thumbnail upload failed:', error);
    return null;
  }
}
