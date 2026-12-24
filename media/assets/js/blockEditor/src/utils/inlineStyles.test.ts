import { beforeEach, describe, expect, it } from 'vitest';

import { rememberEditableHtml, syncEditableHtml } from '../editor/blocks/shared';
import { TEditorBlock } from '../documents/editor/core';
import { resetDocument, setDocument, undo } from '../documents/editor/EditorContext';
import { clearSavedSelection, setActiveEditable } from './editableSelection';
import { applyFontSizeToSelection } from './inlineStyles';

describe('font size on a selection', () => {
  beforeEach(() => {
    // jsdom has no execCommand: the manual wrapping fallback runs, the same path as inside a link
    document.execCommand = () => false;
    clearSavedSelection();
  });

  it('keeps styling the same words across slider steps, in a single span', () => {
    const editable = document.createElement('div');
    editable.innerHTML = 'Premier paragraphe';
    document.body.appendChild(editable);
    setActiveEditable(editable);

    const range = document.createRange();
    range.setStart(editable.firstChild!, 0);
    range.setEnd(editable.firstChild!, 7);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);

    expect(applyFontSizeToSelection(15)).toBe(true);
    expect(applyFontSizeToSelection(16)).toBe(true);
    expect(applyFontSizeToSelection(17)).toBe(true);

    expect(editable.innerHTML).toBe('<span style="font-size: 17px;">Premier</span> paragraphe');
  });

  it('leaves the block alone when nothing is selected', () => {
    const editable = document.createElement('div');
    editable.innerHTML = 'Texte';
    document.body.appendChild(editable);
    setActiveEditable(editable);
    window.getSelection()!.removeAllRanges();

    expect(applyFontSizeToSelection(20)).toBe(false);
    expect(editable.innerHTML).toBe('Texte');
  });
});

describe('editable text resync', () => {
  it('puts back the saved text over what the user typed', () => {
    const el = document.createElement('div');
    syncEditableHtml(el, 'Saved', () => {});

    el.innerHTML = 'Saved and typed';
    rememberEditableHtml(el, el.innerHTML);

    syncEditableHtml(el, 'Saved', () => {});
    expect(el.innerHTML).toBe('Saved');
  });
});

describe('undo while typing', () => {
  it('puts the undone text in the block the user is typing in', () => {
    const el = document.createElement('div');
    el.tabIndex = 0; // jsdom only focuses a contentEditable with a tabIndex
    el.contentEditable = 'true';
    document.body.appendChild(el);
    syncEditableHtml(el, 'Saved', () => {});
    el.focus();
    el.innerHTML = 'Saved and typed';
    rememberEditableHtml(el, el.innerHTML);

    // A re-render while typing leaves the text alone
    syncEditableHtml(el, 'Saved', () => {});
    expect(el.innerHTML).toBe('Saved and typed');

    resetDocument({ t: { type: 'Text', data: { props: { text: 'a' } } } as TEditorBlock });
    setDocument({ t: { type: 'Text', data: { props: { text: 'b' } } } as TEditorBlock });
    undo();
    syncEditableHtml(el, 'Saved', () => {});
    expect(el.innerHTML).toBe('Saved');
  });
});
