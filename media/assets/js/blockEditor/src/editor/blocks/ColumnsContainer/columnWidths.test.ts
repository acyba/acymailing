import { describe, expect, it } from 'vitest';

import { getColumnWidths, setColumnSpan } from './index';
import { EMAIL_CANVAS_WIDTH } from '../../../documents/editor/emailDefaults';

const sum = (widths: number[]) => widths.reduce((total, width) => total + width, 0);

describe('getColumnWidths', () => {
  it('fills the row whatever the fixed widths', () => {
    expect(getColumnWidths(2, [null, null, null, null], EMAIL_CANVAS_WIDTH)).toEqual([290, 290]);
    expect(getColumnWidths(2, [193, null, null, null], EMAIL_CANVAS_WIDTH)).toEqual([193, 387]);
    expect(getColumnWidths(3, [145, 290, 145, null], EMAIL_CANVAS_WIDTH)).toEqual([145, 290, 145]);
  });

  it('scales the canvas widths down to a narrower parent', () => {
    expect(sum(getColumnWidths(3, [145, 290, 145, null], 532))).toBe(532);
  });

  it('keeps the widest split inside the canvas', () => {
    const widths = getColumnWidths(2, setColumnSpan(2, null, 0, 12), EMAIL_CANVAS_WIDTH);
    expect(sum(widths)).toBe(EMAIL_CANVAS_WIDTH);
    expect(widths[1]).toBeGreaterThan(0);
  });
});
