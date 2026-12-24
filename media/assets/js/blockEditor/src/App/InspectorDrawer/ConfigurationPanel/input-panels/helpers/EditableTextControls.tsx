import React, { useState } from 'react';

import {
  FormatIndentDecreaseOutlined,
  FormatIndentIncreaseOutlined,
  FormatLineSpacingOutlined,
  FormatAlignLeftOutlined,
  FormatAlignCenterOutlined,
  FormatAlignRightOutlined,
  FormatAlignJustifyOutlined,
  FormatTextdirectionLToR,
  FormatTextdirectionRToL,
  TrackChangesOutlined,
} from '@mui/icons-material';
import { IconButton, InputLabel, Stack, ToggleButton, Typography } from '@mui/material';
import { clearSavedSelection, getActiveEditable, getEditableSelection, saveSelection } from '@/utils/editableSelection';
import DTextPicker, { insertDTextIntoEditable } from '@/components/DTextPicker';
import { applyAlignmentToSelection, applyFontFamilyToSelection, applyFontSizeToSelection, removeTextAlign } from '@/utils/inlineStyles';
import { resolveFontFamily } from '@/documents/blocks/helpers/fontFamily';

import BackgroundControls from './inputs/BackgroundControls';
import ColorInput from './inputs/ColorInput';
import FontSizeInput from './inputs/FontSizeInput';
import { NullableFontFamily } from './inputs/FontFamily';
import RadioGroupInput from './inputs/RadioGroupInput';
import SliderInput from './inputs/SliderInput';
import MultiStylePropertyPanel from './style-inputs/MultiStylePropertyPanel';
import InlineFormatToolbar from './editable-text/InlineFormatToolbar';
import LinkInsertForm, { LinkFormTrigger } from './editable-text/LinkInsertForm';
import { NO_STYLE_LINK_CLASS } from '@/documents/editor/globalStylesTypes';

type StyleWithText = {
  textAlign?: string | null;
  textIndent?: number | null;
  textTransform?: string | null;
  lineHeight?: number | null;
  letterSpacing?: number | null;
  fontSize?: number | null;
  color?: string | null;
  backgroundColor?: string | null;
  backgroundImage?: string | null;
  backgroundSize?: string | null;
  backgroundRepeat?: string | null;
  backgroundPosition?: string | null;
  [key: string]: unknown;
};

type EditableTextControlsProps = {
  style: StyleWithText | null | undefined;
  onStyleChange: (style: StyleWithText) => void;
  onBlockAlign: (style: StyleWithText, text: string) => void;
  globalElementStyle?: { fontSize?: string; color?: string };
  defaultLineHeight?: number;
  blockHtml?: string;
};

function triggerSaveEditable() {
  getActiveEditable()?.dispatchEvent(new Event('input', { bubbles: true }));
}

export default function EditableTextControls({
  style,
  onStyleChange,
  onBlockAlign,
  globalElementStyle,
  defaultLineHeight = 1.5,
  blockHtml,
}: EditableTextControlsProps) {
  const [linkTrigger, setLinkTrigger] = useState<LinkFormTrigger | null>(null);

  const textIndent = style?.textIndent ?? 0;

  const indent = () => onStyleChange({ ...style, textIndent: Math.min(textIndent + 16, 160) });
  const outdent = () => {
    const next = Math.max(textIndent - 16, 0);
    onStyleChange({ ...style, textIndent: next || null });
  };

  const openLinkForm = (e: React.MouseEvent) => {
    e.preventDefault();
    // The form's inputs take the focus: the range is kept to insert the link where the text was selected.
    // Cleared first: saveSelection() keeps an older range, maybe from another block, when the caret is not in this text.
    clearSavedSelection();
    saveSelection();
    const sel = getEditableSelection();
    const selectedText = sel?.toString() ?? '';

    let anchor: HTMLAnchorElement | null = null;
    if (sel && sel.rangeCount > 0) {
      let node: Node | null = sel.getRangeAt(0).startContainer;
      const editable = getActiveEditable();
      while (node && node !== editable) {
        if (node.nodeName === 'A') {
          anchor = node as HTMLAnchorElement;
          break;
        }
        node = node.parentNode;
      }
    }
    setLinkTrigger({
      selectedText: anchor ? anchor.textContent ?? '' : selectedText,
      // The written value: `.href` resolves {readonline} or a relative link against the admin page URL
      existingUrl: anchor?.getAttribute('href') ?? '',
      existingNoStyle: anchor?.classList.contains(NO_STYLE_LINK_CLASS) ?? false,
      anchor,
    });
  };

  const removeLink = (e: React.MouseEvent) => {
    e.preventDefault();
    document.execCommand('unlink');
    setLinkTrigger(null);
    triggerSaveEditable();
  };

  return (
    <>
      <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
        {t('ACYM_CLICK_TEXT_TO_EDIT')}
      </Typography>

      <InlineFormatToolbar onLinkClick={openLinkForm} onRemoveLink={removeLink} />

      <DTextPicker
        onInsert={(spanHtml) => { insertDTextIntoEditable(spanHtml); triggerSaveEditable(); }}
        blockHtml={blockHtml}
      />

      <LinkInsertForm trigger={linkTrigger} onClose={() => setLinkTrigger(null)} />

      <RadioGroupInput label={t('ACYM_ALIGNMENT')} defaultValue={style?.textAlign ?? 'left'}
        onChange={(textAlign) => {
          // A selected text aligns its paragraphs, otherwise the whole block
          if (!applyAlignmentToSelection(textAlign)) onBlockAlign({ ...style, textAlign }, removeTextAlign(blockHtml ?? ''));
        }}>
        <ToggleButton value="left" aria-label={t('ACYM_LEFT')}><FormatAlignLeftOutlined fontSize="small" /></ToggleButton>
        <ToggleButton value="center" aria-label={t('ACYM_CENTER')}><FormatAlignCenterOutlined fontSize="small" /></ToggleButton>
        <ToggleButton value="right" aria-label={t('ACYM_RIGHT')}><FormatAlignRightOutlined fontSize="small" /></ToggleButton>
        <ToggleButton value="justify" aria-label={t('ACYM_JUSTIFY')}><FormatAlignJustifyOutlined fontSize="small" /></ToggleButton>
      </RadioGroupInput>

      <RadioGroupInput label={t('ACYM_TEXT_DIRECTION')} defaultValue={(style?.direction as string | null | undefined) ?? 'ltr'}
        onChange={(direction) => onStyleChange({ ...style, direction: direction === 'rtl' ? 'rtl' : null })}>
        <ToggleButton value="ltr" aria-label={t('ACYM_TEXT_LTR')}><FormatTextdirectionLToR fontSize="small" /></ToggleButton>
        <ToggleButton value="rtl" aria-label={t('ACYM_TEXT_RTL')}><FormatTextdirectionRToL fontSize="small" /></ToggleButton>
      </RadioGroupInput>

      <Stack spacing={0.5} alignItems="flex-start">
        <InputLabel shrink>{t('ACYM_BLOCK_FORMAT')}</InputLabel>
        <Stack direction="row" spacing={0.5}>
          <IconButton size="small" title={t('ACYM_INDENT')} onClick={indent}><FormatIndentIncreaseOutlined fontSize="small" /></IconButton>
          <IconButton size="small" title={t('ACYM_OUTDENT')} onClick={outdent} disabled={textIndent <= 0}><FormatIndentDecreaseOutlined fontSize="small" /></IconButton>
        </Stack>
      </Stack>

      <RadioGroupInput label={t('ACYM_TEXT_TRANSFORM')} defaultValue={style?.textTransform ?? 'none'}
        onChange={(textTransform) => onStyleChange({ ...style, textTransform })}>
        <ToggleButton value="none" aria-label={t('ACYM_NONE')}>Aa</ToggleButton>
        <ToggleButton value="uppercase" aria-label={t('ACYM_UPPERCASE')}>AA</ToggleButton>
        <ToggleButton value="lowercase" aria-label={t('ACYM_LOWERCASE')}>aa</ToggleButton>
        <ToggleButton value="capitalize" aria-label={t('ACYM_CAPITALIZE')}>Ab</ToggleButton>
      </RadioGroupInput>

      <SliderInput label={t('ACYM_LINE_HEIGHT')} iconLabel={<FormatLineSpacingOutlined sx={{ color: 'text.secondary' }} />}
        units="" step={0.1} min={0.8} max={3}
        defaultValue={style?.lineHeight ?? defaultLineHeight}
        onChange={(lineHeight) => onStyleChange({ ...style, lineHeight })} />
      <SliderInput label={t('ACYM_LETTER_SPACING')} iconLabel={<TrackChangesOutlined sx={{ color: 'text.secondary' }} />}
        units="px" step={0.5} min={-2} max={10}
        defaultValue={style?.letterSpacing ?? 0}
        onChange={(letterSpacing) => onStyleChange({ ...style, letterSpacing })} />

      <FontSizeInput label={t('ACYM_FONT_SIZE')}
        defaultValue={style?.fontSize ?? parseInt(globalElementStyle?.fontSize ?? '14', 10)}
        onChange={(fontSize) => {
          if (!applyFontSizeToSelection(fontSize)) {
            onStyleChange({ ...style, fontSize });
          }
        }} />

      <ColorInput label={t('ACYM_TEXT_COLOR')}
        defaultValue={style?.color ?? globalElementStyle?.color ?? '#000000'}
        onChange={(color) => onStyleChange({ ...style, color })} />

      <NullableFontFamily label={t('ACYM_FONT_FAMILY')}
        defaultValue={(style?.fontFamily as string | null | undefined) ?? null}
        onChange={(fontFamily) => {
          // Same as the font size: a selected text gets the font, otherwise the whole block
          const stack = resolveFontFamily(fontFamily);
          if (!stack || !applyFontFamilyToSelection(stack)) onStyleChange({ ...style, fontFamily });
        }} />

      <MultiStylePropertyPanel names={['padding']}
        value={style} onChange={(s) => onStyleChange(s)} />

      <BackgroundControls style={style} onPatch={(patch) => onStyleChange({ ...style, ...patch })} />
    </>
  );
}
