import { TEditorBlock, TEditorConfiguration } from '../documents/editor/core';
import { collectSubtree } from '../documents/blocks/helpers/blockTree';

export type TDocumentIssue = { blockId: string; message: string };

const EMPTY_LINK = /<a\b[^>]*\bhref\s*=\s*(["'])\s*#?\s*\1/i;

const isBlank = (value: string | null | undefined) => !value || !value.trim();

function checkBlock(block: TEditorBlock): string | null {
  switch (block.type) {
    case 'Image':
      return isBlank(block.data.props?.url) ? t('ACYM_IMAGE_WITHOUT_SOURCE') : null;
    case 'Button': {
      const props = block.data.props;
      if (isBlank(props?.text)) return t('ACYM_BUTTON_WITHOUT_TEXT');
      const isLinkButton = !props?.buttonType || props.buttonType === 'cta';
      return isLinkButton && isBlank(props?.url) ? t('ACYM_BUTTON_WITHOUT_LINK') : null;
    }
    case 'Video':
      if (isBlank(block.data.props?.videoUrl)) return t('ACYM_VIDEO_WITHOUT_LINK');
      // An unsupported link or a failed fetch leaves no thumbnail, and the email then shows nothing
      return isBlank(block.data.props?.thumbnailUrl) ? t('ACYM_VIDEO_WITHOUT_THUMBNAIL') : null;
    case 'Text':
    case 'Heading':
      return EMPTY_LINK.test(block.data.props?.text ?? '') ? t('ACYM_EMPTY_LINK_IN_TEXT') : null;
    default:
      return null;
  }
}

// Blocks that would reach the recipients broken. Only what is reachable from the root is checked.
export function validateDocument(document: TEditorConfiguration): TDocumentIssue[] {
  const root = document.root;
  if (!root || root.type !== 'EmailLayout') return [];

  const issues: TDocumentIssue[] = [];
  for (const childId of root.data.childrenIds ?? []) {
    for (const [blockId, block] of Object.entries(collectSubtree(document, childId))) {
      const message = checkBlock(block);
      if (message) issues.push({ blockId, message });
    }
  }

  return issues;
}
