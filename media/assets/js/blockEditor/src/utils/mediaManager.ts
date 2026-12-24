// Bridges to the global acym_helperImage.openMediaManager exposed by AcyMailing
// (WordPress and Joomla each provide their own CMS-native picker behind it).
export type MediaObject = {
  url: string;
  alt?: string;
  title?: string;
  caption?: string;
};

declare global {
  interface Window {
    acym_helperImage?: {
      openMediaManager: (onSuccess: (media: MediaObject) => void, onCancel?: (() => void) | null, labels?: MediaManagerLabels) => void;
    };
  }
}

export function isMediaManagerAvailable(): boolean {
  return !!window.acym_helperImage?.openMediaManager;
}

// An image block just added from the blocks menu: its panel opens the media library once, when it shows up
let pendingImageBlockId: string | null = null;

export function openMediaWhenPanelShows(blockId: string): void {
  pendingImageBlockId = blockId;
}

export function takePendingMediaRequest(blockId: string): boolean {
  if (pendingImageBlockId !== blockId) return false;
  pendingImageBlockId = null;
  return true;
}

// Titles of the picker window, when it is not about picking an image
export type MediaManagerLabels = { title: string; button: string };

export function openMediaManager(labels?: MediaManagerLabels): Promise<MediaObject | null> {
  return new Promise((resolve) => {
    if (!window.acym_helperImage) {
      resolve(null);
      return;
    }
    window.acym_helperImage.openMediaManager(
      (media) => resolve(media),
      () => resolve(null),
      labels
    );
  });
}
