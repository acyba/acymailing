import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { convertWysidHtmlToBlocks, isWysidHtml } from './convert';
import { getColumnWidths } from '@/editor/blocks/ColumnsContainer';
import { getButtonHref } from '@/editor/blocks/button';
import { EMAIL_CANVAS_WIDTH } from '@/documents/editor/emailDefaults';
import { TEditorConfiguration } from '@/documents/editor/core';

// The templates AcyMailing ships are the only WYSID emails we know every user has, so they are the
// fixtures: whatever the converter does to them is what a new user sees on their first conversion.
const TEMPLATES = ['Car', 'Company', 'Event', 'Food', 'Shop', 'Special_deals', 'Travel'];

function readTemplate(name: string): string {
  return readFileSync(path.resolve(process.cwd(), '../../../../back/templates', name, 'template.html'), 'utf8');
}

function blocksOfType(document: TEditorConfiguration, type: string) {
  return Object.values(document).filter((block) => block.type === type);
}

describe.each(TEMPLATES)('converting the %s template', (name) => {
  const html = readTemplate(name);
  const result = convertWysidHtmlToBlocks(html);

  it('is recognised as WYSID and converts', () => {
    expect(isWysidHtml(html)).toBe(true);
    expect(result).not.toBeNull();
    expect(result!.blockCount).toBeGreaterThan(0);
  });

  it('maps everything: no fallback to raw HTML, no warning', () => {
    expect(result!.fallbacks).toEqual([]);
    expect(result!.warnings).toEqual([]);
  });

  it('keeps the page padding WYSID stores as inline CSS', () => {
    // Every shipped template pads its backdrop; losing it is the "the margins changed" bug.
    expect(result!.globalStyles.contentPadding).toBeDefined();
  });

  it('keeps the columns inside the canvas', () => {
    for (const block of blocksOfType(result!.document, 'ColumnsContainer')) {
      const props = (block.data as { props?: { columnsCount?: number; fixedWidths?: (number | null)[] } }).props;
      const count = props?.columnsCount ?? 2;
      const widths = getColumnWidths(count, props?.fixedWidths, EMAIL_CANVAS_WIDTH);
      expect(widths.reduce((total, width) => total + width, 0)).toBe(EMAIL_CANVAS_WIDTH);
    }
  });

  it('keeps every separator drawable', () => {
    for (const block of blocksOfType(result!.document, 'Divider')) {
      const props = (block.data as { props?: { lineStyle?: string | null; lineWidth?: number | null } }).props;
      expect(props?.lineStyle ?? 'solid').toMatch(/^(solid|dashed|dotted|double)$/);
      expect(props?.lineWidth ?? 100).toBeGreaterThan(0);
    }
  });
});

function wysid(rows: string, rowAttributes = ''): string {
  return `<div id="acym__wysid__template"><table><tbody><tr><td class="acym__wysid__template__content">
    <table class="acym__wysid__row__element" ${rowAttributes}><tbody><tr>${rows}</tr></tbody></table>
  </td></tr></tbody></table></div>`;
}

function columnWithClasses(classes: string, content: string, attributes = ''): string {
  return `<th class="${classes} columns" ${attributes}><table>
    <tr class="acym__wysid__column__element"><td class="acym__wysid__column__element__td">${content}</td></tr>
  </table></th>`;
}

function column(span: number, content: string, attributes = ''): string {
  return columnWithClasses(`small-12 medium-${span} large-${span}`, content, attributes);
}

describe('button text style', () => {
  const buttonStyle = (anchorStyle: string) => {
    const result = convertWysidHtmlToBlocks(
      wysid(column(12, `<a class="acym__wysid__column__element__button" href="https://example.org" style="${anchorStyle}">Go</a>`)),
    );
    return (blocksOfType(result!.document, 'Button')[0].data as { style?: Record<string, unknown> }).style;
  };

  it('keeps italic and underline', () => {
    expect(buttonStyle('font-style: italic; text-decoration: underline;')).toMatchObject({
      fontStyle: 'italic',
      textDecoration: 'underline',
    });
  });

  it('leaves a plain button plain', () => {
    const style = buttonStyle('font-style: normal; text-decoration: none;');
    expect(style?.fontStyle).toBeUndefined();
    expect(style?.textDecoration).toBeUndefined();
  });
});

describe('column widths', () => {
  it('leaves even columns to the presets instead of pinning them', () => {
    const result = convertWysidHtmlToBlocks(wysid(column(6, 'a') + column(6, 'b')));
    const props = (Object.values(result!.document).find((b) => b.type === 'ColumnsContainer')!.data as {
      props?: { fixedWidths?: unknown };
    }).props;

    expect(props?.fixedWidths).toBeUndefined();
  });

  it('pins an uneven split and leaves the rest to the last column', () => {
    const result = convertWysidHtmlToBlocks(wysid(column(4, 'a') + column(8, 'b')));
    const props = (Object.values(result!.document).find((b) => b.type === 'ColumnsContainer')!.data as {
      props?: { fixedWidths?: (number | null)[] };
    }).props;

    expect(props?.fixedWidths).toEqual([Math.round(EMAIL_CANVAS_WIDTH / 3), null, null, null]);
    expect(getColumnWidths(2, props?.fixedWidths, EMAIL_CANVAS_WIDTH).reduce((a, b) => a + b, 0)).toBe(EMAIL_CANVAS_WIDTH);
  });
});

describe('separators', () => {
  it('keeps the gap the <hr> margin used to draw', () => {
    const hr = '<hr style="border-bottom-width: 2px; border-bottom-style: dashed; width: 60%; margin-top: 24px; margin-bottom: 24px;">';
    const result = convertWysidHtmlToBlocks(wysid(column(12, hr)));
    const divider = Object.values(result!.document).find((b) => b.type === 'Divider')!;

    expect((divider.data as { style?: { padding?: unknown } }).style?.padding).toEqual({
      top: 24,
      right: 0,
      bottom: 24,
      left: 0,
    });
  });
});

function containerStyle(html: string) {
  const result = convertWysidHtmlToBlocks(html)!;
  return (blocksOfType(result.document, 'Container')[0].data as { style?: Record<string, unknown> }).style;
}

function containerProps(html: string) {
  const result = convertWysidHtmlToBlocks(html)!;
  return (blocksOfType(result.document, 'Container')[0].data as { props?: Record<string, unknown> }).props;
}

describe('row border', () => {
  it('keeps the border the context modal wrote', () => {
    const style = containerStyle(
      wysid(column(12, 'a'), 'style="border-width: 2px; border-style: solid; border-color: #ff0000; border-radius: 8px;"'),
    );

    expect(style).toMatchObject({ borderWidth: 2, borderColor: '#ff0000', borderRadius: 8 });
  });

  it('drops a border colour that WYSID was not drawing', () => {
    const style = containerStyle(
      wysid(column(12, 'a'), 'style="border-width: 0px; border-style: none; border-color: #ff0000;"'),
    );

    expect(style?.borderColor).toBeUndefined();
    expect(style?.borderWidth).toBeUndefined();
  });

  it('keeps a radius on its own, since it rounds the background', () => {
    expect(containerStyle(wysid(column(12, 'a'), 'style="border-radius: 12px;"'))).toEqual({
      borderRadius: 12,
      padding: ROW_PADDING,
    });
  });
});

const ROW_PADDING = { top: 10, right: 10, bottom: 10, left: 10 };

describe('row padding (B-032)', () => {
  it('takes the 10px WYSID stylesheet gives every row when the row has no padding of its own', () => {
    expect(containerStyle(wysid(column(12, 'a')))?.padding).toEqual(ROW_PADDING);
  });

  it('keeps the sides the block settings wrote inline, the others stay at 10px', () => {
    const style = containerStyle(wysid(column(12, 'a'), 'style="padding-top: 0px; padding-bottom: 30px;"'));

    expect(style?.padding).toEqual({ top: 0, right: 10, bottom: 30, left: 10 });
  });

  it('writes no padding when the settings set every side to 0', () => {
    expect(containerStyle(wysid(column(12, 'a'), 'style="padding: 0px;"'))?.padding).toBeUndefined();
  });

  it('pads a row with columns too', () => {
    const result = convertWysidHtmlToBlocks(wysid(column(6, 'a') + column(6, 'b')))!;
    const style = (blocksOfType(result.document, 'ColumnsContainer')[0].data as { style?: { padding?: unknown } }).style;

    expect(style?.padding).toEqual(ROW_PADDING);
  });
});

describe('row html id', () => {
  it('keeps the id typed in the advanced options', () => {
    expect(containerProps(wysid(column(12, 'a'), 'id="promo-anchor"'))?.htmlId).toBe('promo-anchor');
  });

  it('drops the id WYSID generates for its own stylesheet', () => {
    expect(containerProps(wysid(column(12, 'a'), 'id="acym__wysid__row__element9461432"'))?.htmlId).toBeUndefined();
  });

  it('keeps a row that holds nothing but an anchor', () => {
    expect(containerProps(wysid('', 'id="promo-anchor"'))?.htmlId).toBe('promo-anchor');
  });
});

function columnsProps(html: string) {
  const result = convertWysidHtmlToBlocks(html)!;
  return (blocksOfType(result.document, 'ColumnsContainer')[0].data as {
    props?: { columnsGap?: number; fixedWidths?: (number | null)[] };
  }).props;
}

describe('column gutter', () => {
  it('reads the gutter WYSID halves across the inner edges', () => {
    const html = wysid(column(6, 'a', 'style="padding-right: 10px;"') + column(6, 'b', 'style="padding-left: 10px;"'));

    expect(columnsProps(html)?.columnsGap).toBe(20);
  });

  it('is zero when WYSID set none', () => {
    expect(columnsProps(wysid(column(6, 'a') + column(6, 'b')))?.columnsGap).toBe(0);
  });

  it('levels uneven pairs onto the widest and says so', () => {
    const html = wysid(
      column(4, 'a', 'style="padding-right: 2px;"') +
        column(4, 'b', 'style="padding-left: 2px; padding-right: 10px;"') +
        column(4, 'c', 'style="padding-left: 10px;"'),
    );
    const result = convertWysidHtmlToBlocks(html)!;

    expect(columnsProps(html)?.columnsGap).toBe(20);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('4/20');
  });
});

describe('column widths', () => {
  it('follows large-N, the only span the email grid renders on desktop', () => {
    const html = wysid(
      columnWithClasses('small-12 medium-6 large-5', 'a') + columnWithClasses('small-12 medium-6 large-7', 'b'),
    );
    const widths = getColumnWidths(2, columnsProps(html)?.fixedWidths, EMAIL_CANVAS_WIDTH);

    expect(widths).toEqual([Math.round((5 / 12) * EMAIL_CANVAS_WIDTH), Math.round((7 / 12) * EMAIL_CANVAS_WIDTH)]);
  });

  it('falls back to medium-N when there is no large class', () => {
    const html = wysid(columnWithClasses('small-12 medium-4', 'a') + columnWithClasses('small-12 medium-8', 'b'));

    expect(columnsProps(html)?.fixedWidths).toEqual([Math.round((4 / 12) * EMAIL_CANVAS_WIDTH), null, null, null]);
  });
});

describe('separator fidelity', () => {
  const SHIPPED_SEPARATOR =
    '<hr style="border-bottom-width: 1px; border-style: none none solid; border-bottom-color: rgb(61, 136, 134); width: 75%;" class="acym__wysid__row__separator">';

  it('keeps the thickness, colour, style and width of a shipped separator', () => {
    const result = convertWysidHtmlToBlocks(wysid(column(12, SHIPPED_SEPARATOR)))!;
    const divider = blocksOfType(result.document, 'Divider')[0];

    expect((divider.data as { props?: unknown }).props).toEqual({
      lineHeight: 1,
      lineColor: '#3d8886',
      lineStyle: 'solid',
      lineWidth: 75,
    });
  });
});

describe('content the converter must not drop', () => {
  it('keeps a text that contains an <hr> as a text', () => {
    const result = convertWysidHtmlToBlocks(
      wysid(column(12, '<div class="acym__wysid__tinymce--text"><p>Hello</p><hr><p>More</p></div>')),
    )!;
    const json = JSON.stringify(result.document);

    expect(blocksOfType(result.document, 'Divider')).toHaveLength(0);
    expect(json).toContain('Hello');
    expect(json).toContain('More');
  });

  it('converts a row nested in a column, in place', () => {
    const nested = `<table class="acym__wysid__row__element"><tbody><tr>${column(6, 'Nested A')}${column(6, 'Nested B')}</tr></tbody></table>`;
    const outer = `<th class="small-12 medium-12 large-12 columns"><table>
      <tr class="acym__wysid__column__element"><td class="acym__wysid__column__element__td">Outer</td></tr>
      <tr><td>${nested}</td></tr>
    </table></th>`;
    const json = JSON.stringify(convertWysidHtmlToBlocks(wysid(outer))!.document);

    expect(json).toContain('Nested A');
    expect(json).toContain('Nested B');
    expect(json.indexOf('Outer')).toBeLessThan(json.indexOf('Nested A'));
  });

  it.each([
    ['typed as is', 'https://example.org/bye?a=1&amp;b=2'],
    ['URL-encoded by the dynamic text picker', encodeURIComponent('https://example.org/bye?a=1&b=2')],
  ])('keeps a direct unsubscribe button and its redirect (%s)', (_, redirect) => {
    const anchor = `<a class="acym__wysid__column__element__button" href="{direct_unsubscribe|redirect:${redirect}}{/direct_unsubscribe}">Bye</a>`;
    const button = blocksOfType(convertWysidHtmlToBlocks(wysid(column(12, anchor)))!.document, 'Button')[0];
    const props = (button.data as { props: Parameters<typeof getButtonHref>[0] }).props;

    expect(props).toMatchObject({ buttonType: 'unsubscribe', directUnsubscribe: true, redirectionUrl: 'https://example.org/bye?a=1&b=2' });
    expect(getButtonHref(props)).toBe(`{direct_unsubscribe|redirect:${encodeURIComponent('https://example.org/bye?a=1&b=2')}}{/direct_unsubscribe}`);
  });
});

describe('image size', () => {
  const imageProps = (attributes: string) => {
    const result = convertWysidHtmlToBlocks(
      wysid(column(12, `<div class="acym__wysid__tinymce--image"><p><img class="acym__wysid__media__inserted" src="a.jpg" ${attributes}></p></div>`)),
    );
    const image = blocksOfType(result!.document, 'Image')[0];
    return (image.data as { props: { width?: number; height?: number } }).props;
  };

  it('drops the height WYSID kept from a replaced picture', () => {
    const props = imageProps('width="187" height="313" style="width: 187px; height: 313px; max-width: 100%"');
    expect(props.width).toBe(187);
    expect(props.height).toBeUndefined();
  });

  it('takes the width of the style over the attribute', () => {
    expect(imageProps('width="600" height="400" style="width: 300px; height: auto"').width).toBe(300);
  });

  it('keeps the height when it is the only size', () => {
    const props = imageProps('style="height: 60px; width: auto"');
    expect(props.width).toBeUndefined();
    expect(props.height).toBe(60);
  });
});

describe('column background (B-067)', () => {
  const white = 'style="background-color: rgb(255, 255, 255);"';
  const green = 'style="background-color: rgb(61, 136, 134);"';

  it('keeps the colour of a column that differs from its row', () => {
    const result = convertWysidHtmlToBlocks(wysid(column(6, 'a', white) + column(6, 'b', green), white))!;
    const { props } = blocksOfType(result.document, 'ColumnsContainer')[0].data as { props: { columnStyles?: unknown } };

    expect(props.columnStyles).toEqual([{}, { backgroundColor: '#3d8886' }, {}, {}]);
  });

  it('writes nothing for transparent columns', () => {
    const clear = 'style="background-color: rgba(0, 0, 0, 0);"';
    const result = convertWysidHtmlToBlocks(wysid(column(6, 'a', clear) + column(6, 'b', clear), white))!;

    expect(blocksOfType(result.document, 'ColumnsContainer')[0].data).not.toHaveProperty('props.columnStyles');
  });

  it('gives the colour of a single column to the container', () => {
    expect(containerStyle(wysid(column(12, 'a', green), white))).toMatchObject({ backgroundColor: '#3d8886' });
  });
});
