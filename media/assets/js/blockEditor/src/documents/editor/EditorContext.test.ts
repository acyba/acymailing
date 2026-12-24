import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TEditorBlock } from './core';
import { getDocument, redo, resetDocument, setDocument, undo } from './EditorContext';

const text = (value: string) => ({ type: 'Text', data: { props: { text: value } } }) as TEditorBlock;
const currentText = () => (getDocument().t as { data: { props: { text: string } } }).data.props.text;

describe('undo history', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetDocument({ t: text('') });
  });
  afterEach(() => vi.useRealTimers());

  it('undoes each step one by one: typing bursts, then a sidebar command', () => {
    setDocument({ t: text('B') }, { historyGroup: 'typing:t' });
    setDocument({ t: text('Bo') }, { historyGroup: 'typing:t' });
    vi.advanceTimersByTime(400);
    setDocument({ t: text('Bon') }, { historyGroup: 'typing:t' });
    // Bold from the sidebar right after typing: a step of its own
    setDocument({ t: text('<b>Bon</b>') });

    undo();
    expect(currentText()).toBe('Bon');
    undo();
    expect(currentText()).toBe('Bo');
    undo();
    expect(currentText()).toBe('');
    redo();
    expect(currentText()).toBe('Bo');
  });

  it('keeps a slider drag in one step', () => {
    setDocument({ t: text('15') });
    setDocument({ t: text('16') });
    setDocument({ t: text('17') });

    undo();
    expect(currentText()).toBe('');
  });

  it('keeps what was typed right after an undo when redo follows within the debounce', () => {
    setDocument({ t: text('A') });
    vi.advanceTimersByTime(400);
    undo();
    setDocument({ t: text('B') }, { historyGroup: 'typing:t' });
    redo();
    expect(currentText()).toBe('B');
    undo();
    expect(currentText()).toBe('');
  });
});
