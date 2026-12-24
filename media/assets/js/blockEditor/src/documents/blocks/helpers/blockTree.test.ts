import { describe, expect, it } from 'vitest';

import { TEditorConfiguration } from '../../editor/core';
import { findParentId } from './blockTree';

// The tune menu's "select the parent zone" button relies on this.
describe('findParentId', () => {
  const doc = {
    root: { type: 'EmailLayout', data: { childrenIds: ['cols', 'top'] } },
    top: { type: 'Text', data: { props: { text: 'top' } } },
    cols: {
      type: 'ColumnsContainer',
      data: { props: { columns: [{ childrenIds: ['box'] }, { childrenIds: ['right'] }, { childrenIds: [] }, { childrenIds: [] }] } },
    },
    box: { type: 'Container', data: { props: { childrenIds: ['inner'] } } },
    inner: { type: 'Text', data: { props: { text: 'inner' } } },
    right: { type: 'Text', data: { props: { text: 'right' } } },
  } as unknown as TEditorConfiguration;

  it('finds the zone holding a block, whatever the column', () => {
    expect(findParentId(doc, 'right')).toBe('cols');
    expect(findParentId(doc, 'box')).toBe('cols');
    expect(findParentId(doc, 'inner')).toBe('box');
  });

  it('has no zone to give at the top level of the mail', () => {
    expect(findParentId(doc, 'top')).toBeNull();
    expect(findParentId(doc, 'cols')).toBeNull();
    expect(findParentId(doc, 'root')).toBeNull();
  });
});
