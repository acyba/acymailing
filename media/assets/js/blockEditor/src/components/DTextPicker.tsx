import React, { useEffect, useState } from 'react';

import {
  Button,
  IconButton,
  InputLabel,
  Stack,
  TextField,
} from '@mui/material';
import {
  CodeOutlined,
  ExpandLess,
} from '@mui/icons-material';

import {
  DTEXT_BOUNDARY_CHAR,
  buildDTextSpanHtmlFromShortcode,
  findDTextSpansInHtml,
  parseLinkTag,
  updateDTextDisplayTextById,
  updateDTextTagById,
} from '../utils/dtext';
import { getActiveEditable, restoreSelection } from '../utils/editableSelection';
import {
  getSelectedDTextId,
  setSelectedDTextId,
  subscribeToDTextSelection,
} from '../utils/dtextSelection';
import { isDTextPickerAvailable, openDTextPicker } from '../services/dtextPickerHost';

type DTextPickerProps = {
  onInsert: (spanHtml: string) => void;
  blockHtml?: string;
};

export default function DTextPicker({ onInsert, blockHtml }: DTextPickerProps) {
  // Re-render when the selected DText id changes (driven by the block click handler).
  const [, forceRender] = useState({});
  useEffect(() => subscribeToDTextSelection(() => forceRender({})), []);

  const handleOpen = () => {
    openDTextPicker((shortcode) => {
      const { html, dtextId } = buildDTextSpanHtmlFromShortcode(shortcode);
      onInsert(html);
      if (parseLinkTag(shortcode).closeTag) setSelectedDTextId(dtextId);
    });
  };

  const selectedId = getSelectedDTextId();
  const selectedSpan = selectedId && blockHtml
    ? findDTextSpansInHtml(blockHtml).find((s) => s.dtextId === selectedId)
    : undefined;

  if (!isDTextPickerAvailable()) {
    return null;
  }

  return (
    <Stack spacing={1}>
      <Button
        size="small"
        variant="contained"
        color="primary"
        startIcon={<CodeOutlined fontSize="small" />}
        onClick={handleOpen}
        sx={{ alignSelf: 'flex-start' }}
      >
          {t("ACYM_INSERT_DYNAMIC_TEXT")}
      </Button>

      {selectedSpan && (
        <Stack spacing={0.5} sx={{ p: 1, border: '1px solid', borderColor: 'primary.light', borderRadius: 1, bgcolor: 'action.hover' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <InputLabel shrink sx={{ fontWeight: 600, m: 0 }}>
              {selectedSpan.openTag || t('ACYM_ELEMENT_DYNAMIC_LINK')}
            </InputLabel>
            <IconButton size="small" sx={{ p: 0.25 }} onClick={() => setSelectedDTextId(null)} title={t('ACYM_CLOSE')}>
              <ExpandLess fontSize="small" />
            </IconButton>
          </Stack>
          <TagField
            key={`${selectedSpan.dtextId}-open`}
            label={t("ACYM_OPENING_TAG")}
            value={selectedSpan.openTag || ''}
            onCommit={(openTag) => {
              const editable = getActiveEditable();
              if (editable) {
                updateDTextTagById(editable, selectedSpan.dtextId, openTag, selectedSpan.closeTag);
              }
            }}
          />
          {selectedSpan.closeTag && (
            <TextField
              size="small"
              label={t("ACYM_TEXT")}
              value={selectedSpan.displayText || ''}
              onChange={(e) => {
                const editable = getActiveEditable();
                if (editable) {
                  updateDTextDisplayTextById(editable, selectedSpan.dtextId, e.target.value);
                }
              }}
              InputProps={{ sx: { fontSize: 12, py: 0 } }}
              autoFocus
            />
          )}
          {selectedSpan.closeTag && (
            <TagField
              key={`${selectedSpan.dtextId}-close`}
              label={t("ACYM_CLOSING_TAG")}
              value={selectedSpan.closeTag || ''}
              onCommit={(closeTag) => {
                const editable = getActiveEditable();
                if (editable) {
                  updateDTextTagById(editable, selectedSpan.dtextId, selectedSpan.openTag || '', closeTag);
                }
              }}
            />
          )}
        </Stack>
      )}
    </Stack>
  );
}

// The span only takes a non-empty tag (an empty closing tag would turn the link into a simple tag and hide this field):
// while a tag is retyped, the field keeps its own text and only sends it once it is not empty. Leaving the field
// empty puts the span's tag back.
function TagField({ label, value, onCommit }: { label: string; value: string; onCommit: (tag: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <TextField
      size="small"
      label={label}
      value={draft ?? value}
      onChange={(e) => {
        setDraft(e.target.value);
        if (e.target.value.trim()) onCommit(e.target.value);
      }}
      onBlur={() => setDraft(null)}
      InputProps={{ sx: { fontSize: 12, py: 0 } }}
    />
  );
}

// Restores the saved cursor (it's lost when the user clicks the sidebar) and
// appends the boundary char so the caret can land after the non-editable span.
export function insertDTextIntoEditable(spanHtml: string) {
  const editable = getActiveEditable();
  if (!editable) return;

  restoreSelection();

  document.execCommand('insertHTML', false, spanHtml + DTEXT_BOUNDARY_CHAR);
  editable.dispatchEvent(new Event('input', { bubbles: true }));
}
