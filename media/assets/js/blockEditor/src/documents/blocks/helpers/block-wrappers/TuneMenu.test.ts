import { beforeEach, describe, expect, it } from 'vitest';

import { TEditorBlock, TEditorConfiguration } from '@/documents/editor/core';
import { getDocument, resetDocument } from '@/documents/editor/EditorContext';
import { copySelectedBlock, pasteBlockAfter } from './TuneMenu';

const text = (value: string) => ({ type: 'Text', data: { props: { text: value } } }) as TEditorBlock;
const rootChildren = () => (getDocument().root as { data: { childrenIds: string[] } }).data.childrenIds;

describe('copy and paste with the email itself selected', () => {
  const email: TEditorConfiguration = {
    root: { type: 'EmailLayout', data: { childrenIds: ['a'] } } as TEditorBlock,
    a: text('A'),
  };

  beforeEach(() => resetDocument(email));

  it('never copies the root: pasting after a block afterwards does nothing', () => {
    copySelectedBlock(getDocument(), 'root');
    expect(pasteBlockAfter(getDocument(), 'a')).toBe(false);
    expect(Object.keys(getDocument())).toEqual(['root', 'a']);
  });

  it('pastes at the end of the email when the root is selected', () => {
    copySelectedBlock(getDocument(), 'a');
    expect(pasteBlockAfter(getDocument(), 'root')).toBe(true);

    const children = rootChildren();
    expect(children).toHaveLength(2);
    expect(children[0]).toBe('a');
    // Every block of the document is referenced: no invisible orphan
    expect(Object.keys(getDocument()).sort()).toEqual(['root', ...children].sort());
  });
});
