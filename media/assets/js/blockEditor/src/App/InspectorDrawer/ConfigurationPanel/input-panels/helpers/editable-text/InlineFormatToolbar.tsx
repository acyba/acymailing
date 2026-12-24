import React from 'react';
import { IconButton, InputLabel, Stack } from '@mui/material';
import {
  FormatBold,
  FormatItalic,
  FormatUnderlined,
  FormatStrikethrough,
  FormatListBulleted,
  FormatListNumbered,
  FormatClearOutlined,
  FormatColorText,
  FormatColorFill,
  FormatColorReset,
  Link as LinkIcon,
  LinkOff,
  InsertPhotoOutlined,
} from '@mui/icons-material';

import { getActiveEditable, saveSelection } from '@/utils/editableSelection';
import { applyColorToSelection, applyHighlightToSelection, clearColorFromSelection, insertImageAtSelection } from '@/utils/inlineStyles';
import { isMediaManagerAvailable, openMediaManager } from '@/utils/mediaManager';

import InlineColorButton from './InlineColorButton';
import TableButton from './TableButton';

const preventBlur = (e: React.MouseEvent) => e.preventDefault();

// Mouse users already got the action on mousedown (it keeps the text selection); detail 0 = Enter / Space
const keyboardOnly = (handler: (e: React.MouseEvent) => void) => (e: React.MouseEvent) => {
  if (e.detail === 0) handler(e);
};

function applyInlineFormat(command: string) {
  document.execCommand(command, false);
  const editable = getActiveEditable();
  editable?.dispatchEvent(new Event('input', { bubbles: true }));
}

const getNaturalWidth = (url: string) =>
  new Promise<number>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth);
    image.onerror = () => resolve(0);
    image.src = url;
  });

async function insertImage() {
  // The media manager takes the focus: the caret is put back before inserting
  saveSelection();
  const media = isMediaManagerAvailable() ? await openMediaManager() : { url: window.prompt(t('ACYM_IMAGE_URL'))?.trim() ?? '' };
  if (!media?.url) return;
  insertImageAtSelection(media.url, media.alt ?? '', await getNaturalWidth(media.url));
}

type Props = {
  onLinkClick: (e: React.MouseEvent) => void;
  onRemoveLink: (e: React.MouseEvent) => void;
};

export default function InlineFormatToolbar({ onLinkClick, onRemoveLink }: Props) {
  return (
    <Stack spacing={0.5} alignItems="flex-start">
      <InputLabel shrink>{t('ACYM_INLINE_FORMAT')}</InputLabel>
      <Stack direction="row" spacing={0.5} flexWrap="wrap">
        <IconButton size="small" title={t('ACYM_BOLD')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('bold')}><FormatBold fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_ITALIC')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('italic')}><FormatItalic fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_UNDERLINE')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('underline')}><FormatUnderlined fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_STRIKETHROUGH')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('strikeThrough')}><FormatStrikethrough fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_BULLET_LIST')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('insertUnorderedList')}><FormatListBulleted fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_NUMBERED_LIST')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('insertOrderedList')}><FormatListNumbered fontSize="small" /></IconButton>
        <InlineColorButton title={t('ACYM_TEXT_COLOR')} icon={<FormatColorText fontSize="small" />} onPick={applyColorToSelection} />
        <InlineColorButton title={t('ACYM_HIGHLIGHT_COLOR')} icon={<FormatColorFill fontSize="small" />} onPick={applyHighlightToSelection} />
        <IconButton size="small" title={t('ACYM_CLEAR_COLOR')} onMouseDown={preventBlur} onClick={() => clearColorFromSelection()}><FormatColorReset fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_INSERT_IMAGE_IN_TEXT')} onMouseDown={preventBlur} onClick={insertImage}><InsertPhotoOutlined fontSize="small" /></IconButton>
        <TableButton />
        <IconButton size="small" title={t('ACYM_INSERT_LINK')} onMouseDown={onLinkClick} onClick={keyboardOnly(onLinkClick)}><LinkIcon fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_REMOVE_LINK')} onMouseDown={onRemoveLink} onClick={keyboardOnly(onRemoveLink)}><LinkOff fontSize="small" /></IconButton>
        <IconButton size="small" title={t('ACYM_CLEAR_FORMATTING')} onMouseDown={preventBlur} onClick={() => applyInlineFormat('removeFormat')}><FormatClearOutlined fontSize="small" /></IconButton>
      </Stack>
    </Stack>
  );
}
