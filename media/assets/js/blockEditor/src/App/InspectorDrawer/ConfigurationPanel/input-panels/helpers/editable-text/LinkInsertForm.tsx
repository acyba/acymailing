import React, { useEffect, useState } from 'react';
import { Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { Check, Close } from '@mui/icons-material';

import { clearSavedSelection, getActiveEditable, hasSavedRange } from '@/utils/editableSelection';
import { insertHtmlAtSelection } from '@/utils/inlineStyles';
import DynamicTextButton from '@/components/DynamicTextButton';
import { escapeAttr, escapeHtml } from '@/utils/dtext/builders';
import { NO_STYLE_LINK_CLASS } from '@/documents/editor/globalStylesTypes';

export type LinkFormTrigger = {
  selectedText: string;
  existingUrl: string;
  existingNoStyle: boolean;
  // The link the selection was in: edited in place instead of nesting a second one
  anchor: HTMLAnchorElement | null;
};

type Props = {
  trigger: LinkFormTrigger | null;
  onClose: () => void;
};

export default function LinkInsertForm({ trigger, onClose }: Props) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [noStyle, setNoStyle] = useState(false);

  useEffect(() => {
    if (trigger) {
      setUrl(trigger.existingUrl);
      setText(trigger.selectedText);
      setNoStyle(trigger.existingNoStyle);
    }
  }, [trigger]);

  if (!trigger) return null;

  const apply = () => {
    const editable = getActiveEditable();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || !editable) {
      onClose();
      return;
    }

    const displayText = text.trim() || trimmedUrl;
    const classAttribute = noStyle ? ` class="${NO_STYLE_LINK_CLASS}"` : '';
    const linkHtml = `<a href="${escapeAttr(trimmedUrl)}"${classAttribute} target="_blank" rel="noopener noreferrer">${escapeHtml(displayText)}</a>`;
    const { anchor } = trigger;

    if (anchor && editable.contains(anchor)) {
      anchor.setAttribute('href', trimmedUrl);
      anchor.classList.toggle(NO_STYLE_LINK_CLASS, noStyle);
      if (!anchor.classList.length) anchor.removeAttribute('class');
      // Only a changed text replaces the content, which would drop the formatting inside the link
      if (text.trim() && text.trim() !== anchor.textContent) anchor.textContent = text.trim();
      clearSavedSelection();
      editable.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (!hasSavedRange() || !insertHtmlAtSelection(linkHtml)) {
      // No caret was ever placed in the text: the link goes at the end, as before
      const currentHtml = editable.innerHTML;
      const endsWithBr = currentHtml.endsWith('<br>');
      editable.innerHTML = (endsWithBr ? currentHtml.slice(0, -4) : currentHtml) + ' ' + linkHtml;
      editable.dispatchEvent(new Event('input', { bubbles: true }));
    }

    onClose();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') apply();
    if (e.key === 'Escape') onClose();
  };

  return (
    <Stack spacing={1} sx={{ p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
      <Typography variant="subtitle2">{t('ACYM_INSERT_LINK')}</Typography>
      <TextField
        size="small"
        label={t('ACYM_URL')}
        placeholder="https://..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={handleKey}
        InputProps={{ endAdornment: <DynamicTextButton onInsert={(code) => setUrl((previous) => previous + code)} /> }}
        autoFocus
        fullWidth
      />
      <TextField
        size="small"
        label={t('ACYM_TEXT_TO_DISPLAY')}
        placeholder={t('ACYM_LEAVE_EMPTY_USE_URL')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKey}
        InputProps={{ endAdornment: <DynamicTextButton onInsert={(code) => setText((previous) => previous + code)} /> }}
        fullWidth
      />
      <FormControlLabel
        control={<Checkbox size="small" checked={noStyle} onChange={(e) => setNoStyle(e.target.checked)} />}
        label={<Typography variant="body2">{t('ACYM_DONT_APPLY_STYLE_TAG_A')}</Typography>}
      />
      <Stack direction="row" spacing={1} justifyContent="flex-end">
        <Button size="small" onClick={onClose} startIcon={<Close fontSize="small" />}>{t('ACYM_CANCEL')}</Button>
        <Button size="small" variant="contained" onClick={apply} startIcon={<Check fontSize="small" />} disabled={!url.trim()}>{t('ACYM_INSERT')}</Button>
      </Stack>
    </Stack>
  );
}
