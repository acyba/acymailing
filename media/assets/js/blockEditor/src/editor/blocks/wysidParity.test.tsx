import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { getButtonSizePadding } from './button';
import { BaseColumnsContainer, getColumnSpans, setColumnSpan } from './ColumnsContainer';
import { getBorder } from './Container';
import { getCustomSocialIcon } from './follow';
import { Image } from './image';
import { Text } from './text';
import { renderBlockMarkup } from '../renderers/renderToStaticMarkup';
import { TReaderDocument } from '../Reader/core';
import { applyTableAction, buildTableHtml, findCell } from '../../utils/textTable';

// Options WYSID had and the block editor now has too
describe('WYSID parity options', () => {
  it('keeps the 1px border of documents saved before the width option', () => {
    expect(getBorder({ borderColor: '#ff0000' })).toBe('1px solid #ff0000');
    expect(getBorder({ borderColor: '#ff0000', borderWidth: 4 })).toBe('4px solid #ff0000');
    expect(getBorder({ borderColor: '#ff0000', borderWidth: 0 })).toBeUndefined();
  });

  it('lets each button padding slider override its side of the size preset', () => {
    expect(getButtonSizePadding({ size: 'large' })).toEqual([16, 32]);
    expect(getButtonSizePadding({ size: 'large', paddingVertical: 5 })).toEqual([5, 32]);
  });

  it('spaces stacked columns on mobile through a class only used in a @media', () => {
    const html = renderToStaticMarkup(
      <BaseColumnsContainer props={{ columnsCount: 2, stackGap: 16 }} columns={[null, null, null, null]} />,
    );
    expect(html).toContain('@media only screen and (max-width: 596px) { .acym-stack-gap-16 { padding-top: 16px !important; } }');
    // The first column has nothing above it once stacked
    expect(html.match(/acym-stack-gap-16"/g)).toHaveLength(1);
  });

  it('keeps the columns side by side on mobile when stacking is off, each at its share in % (B-037)', () => {
    const html = renderToStaticMarkup(
      <BaseColumnsContainer
        props={{ columnsCount: 3, stackOnMobile: false, stackGap: 16 }}
        columns={[null, null, null, null]}
      />,
    );
    expect(html).not.toContain('acym-stack-');
    expect(html.match(/class="acym-fluid-col acym-fluid-w-\d+"/g)).toHaveLength(3);
    expect(html).toContain('@media only screen and (max-width: 596px) { .acym-fluid-w-3333 { width: 33.33% !important; }');
    expect(html).toContain('.acym-fluid-col img { height: auto !important; }');

    // Stacking stays the default
    const stacked = renderToStaticMarkup(<BaseColumnsContainer props={{ columnsCount: 3 }} columns={[null, null, null, null]} />);
    expect(stacked.match(/class="acym-stack-col"/g)).toHaveLength(3);
    expect(stacked).not.toContain('acym-fluid');
  });

  it('renders the image title and its caption outside the link', () => {
    const html = renderToStaticMarkup(
      <Image props={{ url: 'https://x.test/a.png', title: 'Hover', caption: 'Legend', linkHref: 'https://x.test' }} />,
    );
    expect(html).toContain('title="Hover"');
    expect(html).toMatch(/<\/a><p[^>]*>Legend<\/p>/);
  });

  it('reads and writes column widths on the 12-column grid, the last column taking what is left', () => {
    expect(getColumnSpans(2, [null, null, null, null])).toEqual([6, 6]);
    expect(getColumnSpans(2, [193, null, null, null])).toEqual([4, 8]);
    expect(getColumnSpans(3, [145, 290, 145, null])).toEqual([3, 6, 3]);

    const widths = setColumnSpan(3, [null, null, null, null], 0, 5);
    expect(getColumnSpans(3, widths)).toEqual([5, 4, 3]);
    // Clamped so the last column keeps at least 1/12
    expect(getColumnSpans(2, setColumnSpan(2, null, 0, 12))).toEqual([11, 1]);
    // Even spans go back to the "share evenly" form of the presets
    expect(setColumnSpan(2, [193, null, null, null], 0, 6)).toEqual([null, null, null, null]);
  });

  it('only overrides the bundled social icon with an imported one', () => {
    expect(getCustomSocialIcon({ x: 'https://old.test/wp-content/plugins/acymailing/media/images/logo/x.png' }, 'x')).toBeNull();
    expect(getCustomSocialIcon({ x: 'https://site.test/upload/socials/x.png?v=1' }, 'x')).toBe('https://site.test/upload/socials/x.png?v=1');
    expect(getCustomSocialIcon(undefined, 'x')).toBeNull();
  });

  it('sends the text direction as an attribute and in the CSS', () => {
    const html = renderToStaticMarkup(<Text style={{ direction: 'rtl' }} props={{ text: 'שלום' }} />);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('direction:rtl');
  });

  it('renders the HTML of a single block for the Edit HTML action', () => {
    const document = {
      root: { type: 'EmailLayout', data: { childrenIds: ['b'] } },
      b: { type: 'Text', data: { props: { text: 'Hello <b>you</b>' } } },
    } as unknown as TReaderDocument;
    const html = renderBlockMarkup(document, 'b');
    expect(html).toContain('Hello <b>you</b>');
    expect(html).not.toContain('<html');
  });

  it('inserts and edits tables in a text block', () => {
    const editable = window.document.createElement('div');
    editable.innerHTML = buildTableHtml(2, 3);
    const table = editable.querySelector('table')!;
    expect(table.getAttribute('border')).toBe('1');
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0].cells).toHaveLength(3);
    // Room to keep typing after the table
    expect(editable.lastElementChild?.tagName).toBe('P');

    const middle = table.rows[0].cells[1];
    expect(findCell(middle.firstChild, editable)).toBe(middle);
    expect(findCell(editable.querySelector('p'), editable)).toBeNull();

    applyTableAction(middle, 'rowAfter');
    applyTableAction(middle, 'columnBefore');
    expect(table.rows).toHaveLength(3);
    expect(Array.from(table.rows).map((row) => row.cells.length)).toEqual([4, 4, 4]);
    // New cells keep the borders of their neighbour
    expect(table.rows[2].cells[0].getAttribute('style')).toContain('border');

    applyTableAction(table.rows[0].cells[0], 'deleteColumn');
    applyTableAction(table.rows[0].cells[0], 'deleteRow');
    expect(Array.from(table.rows).map((row) => row.cells.length)).toEqual([3, 3]);

    applyTableAction(table.rows[0].cells[0], 'deleteTable');
    expect(editable.querySelector('table')).toBeNull();
  });
});
