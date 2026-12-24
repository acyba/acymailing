import { useCallback, useEffect, useRef } from 'react';
import { z } from 'zod';
import { useCurrentBlockId } from '../documents/editor/EditorBlock';
import { setDocument } from '../documents/editor/EditorContext';
import { TEditorBlock } from '../documents/editor/core';
import { setActiveEditable, saveSelection } from '../utils/editableSelection';
import { rememberEditableHtml } from '../editor/blocks/shared';

// Keystrokes only: the sidebar's commands dispatch a plain Event, or an execCommand one (insertHTML, formatBold...)
const TYPING_INPUT = /^(insertText|insertCompositionText|insertParagraph|insertLineBreak|delete(Content|Word|Soft|Hard))/;

type EditableBlockConfig = {
  schema: z.ZodTypeAny;
  blockType: TEditorBlock['type'];
  props: { style?: unknown; props?: { text?: string | null; [k: string]: unknown } | null };
};

export default function useEditableBlock({ schema, blockType, props }: EditableBlockConfig) {
  const currentBlockId = useCurrentBlockId();
  const editableRef = useRef<HTMLElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Track active editable so the sidebar's execCommand targets the right node.
  useEffect(() => {
    const el = editableRef.current;
    if (!el) return;

    const onFocus = () => setActiveEditable(el);
    const onBlur = () => saveSelection();
    el.addEventListener('focus', onFocus);
    el.addEventListener('blur', onBlur);

    return () => {
      el.removeEventListener('focus', onFocus);
      el.removeEventListener('blur', onBlur);
    };
  }, []);

  const saveTyped = useCallback((isTyping: boolean) => {
    if (!editableRef.current) return;
    const html = editableRef.current.innerHTML;
    rememberEditableHtml(editableRef.current, html);
    const current = propsRef.current;
    if (html === (current.props?.text ?? '')) return;

    const newData = schema.parse({
      style: current.style,
      props: { ...current.props, text: html },
    });
    // Keystrokes in this block coalesce into one undo step; anything else (sidebar command) is a step of its own
    setDocument(
      { [currentBlockId]: { type: blockType, data: newData } as TEditorBlock },
      { historyGroup: isTyping ? `typing:${currentBlockId}` : undefined },
    );
  }, [currentBlockId, schema, blockType]);

  const saveContent = useCallback(() => saveTyped(false), [saveTyped]);

  useEffect(() => {
    const el = editableRef.current;
    if (!el) return;

    const onInput = (e: Event) => saveTyped(e instanceof InputEvent && TYPING_INPUT.test(e.inputType));
    el.addEventListener('input', onInput);
    return () => el.removeEventListener('input', onInput);
  }, [saveTyped]);

  return { editableRef, saveContent };
}
