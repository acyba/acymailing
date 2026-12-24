import React, { CSSProperties } from 'react';
import { z } from 'zod';

import { COLOR_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { getBackgroundStyle } from '../shared';
import { AvailableWidth, VmlBackground } from '../vmlBackground';
import BlockSection from '../BlockSection';
import { getBorder, getBorderWidth } from '../Container';
import { EMAIL_CANVAS_WIDTH, EMAIL_MOBILE_BREAKPOINT } from '../../../documents/editor/emailDefaults';

const FIXED_WIDTHS_SCHEMA = z
  .tuple([z.number().nullish(), z.number().nullish(), z.number().nullish(), z.number().nullish()])
  .optional()
  .nullable();

const COLUMN_STYLE_SCHEMA = z.object({
  backgroundColor: COLOR_SCHEMA,
  ...zBackground(),
}).optional().nullable();

const COLUMN_STYLES_SCHEMA = z
  .tuple([COLUMN_STYLE_SCHEMA, COLUMN_STYLE_SCHEMA, COLUMN_STYLE_SCHEMA, COLUMN_STYLE_SCHEMA])
  .optional()
  .nullable();

export type ColumnStyle = z.infer<typeof COLUMN_STYLE_SCHEMA>;

type TFixedWidths = [number | null, number | null, number | null, number | null];

// Same 12-column grid as WYSID (block_separator.js). fixedWidths are px of the canvas and a null shares what is
// left evenly, like the layout presets.
export const COLUMN_GRID = 12;

export function getColumnSpans(count: number, fixedWidths?: ReadonlyArray<number | null | undefined> | null): number[] {
  const spans = Array.from({ length: count }, (_, i) => {
    const width = fixedWidths?.[i];
    return width ? Math.round((width / EMAIL_CANVAS_WIDTH) * COLUMN_GRID) : null;
  });
  const fixedTotal = spans.reduce<number>((total, span) => total + (span ?? 0), 0);
  const autoCount = spans.filter((span) => span === null).length;
  return spans.map((span) => span ?? (COLUMN_GRID - fixedTotal) / autoCount);
}

// Widths come from the spans, not from `fixedWidths`, so the cells always add up to the row whatever the
// parent's padding: a table-layout:fixed table widens to the sum of its cells, and the mail with it.
export function getColumnWidths(
  count: number,
  fixedWidths: ReadonlyArray<number | null | undefined> | null | undefined,
  availableWidth: number,
): number[] {
  const spans = getColumnSpans(count, fixedWidths);
  const total = spans.reduce((sum, span) => sum + span, 0) || COLUMN_GRID;

  const widths = spans.map((span) => Math.max(Math.round((availableWidth * span) / total), 1));
  const rounded = widths.slice(0, -1).reduce((sum, width) => sum + width, 0);
  widths[count - 1] = Math.max(availableWidth - rounded, 1);

  return widths;
}

// The last column takes what is left. Equal spans go back to null so the even presets stay recognised.
export function setColumnSpan(
  count: number,
  fixedWidths: ReadonlyArray<number | null | undefined> | null | undefined,
  index: number,
  span: number,
): TFixedWidths {
  const spans = getColumnSpans(count, fixedWidths).map(Math.round);
  const others = spans.reduce((total, value, i) => (i === index || i === count - 1 ? total : total + value), 0);
  spans[index] = Math.min(Math.max(Math.round(span), 1), COLUMN_GRID - others - 1);
  spans[count - 1] = COLUMN_GRID - spans.slice(0, count - 1).reduce((total, value) => total + value, 0);

  if (spans.every((value) => value === spans[0])) return [null, null, null, null];
  return [0, 1, 2, 3].map((i) =>
    i < count - 1 ? Math.round((EMAIL_CANVAS_WIDTH * spans[i]) / COLUMN_GRID) : null,
  ) as TFixedWidths;
}

export const BaseColumnsContainerPropsSchema = z.object({
  style: z
    .object({
      backgroundColor: COLOR_SCHEMA,
      borderColor: COLOR_SCHEMA,
      borderRadius: z.number().optional().nullable(),
      borderWidth: z.number().optional().nullable(),
      padding: PADDING_SCHEMA,
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      htmlId: z.string().optional().nullable(),
      fixedWidths: FIXED_WIDTHS_SCHEMA,
      columnsCount: z
        .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
        .optional()
        .nullable(),
      columnsGap: z.number().optional().nullable(),
      // Space between the columns once stacked on mobile
      stackGap: z.number().optional().nullable(),
      // false keeps the columns side by side on mobile (product grids)
      stackOnMobile: z.boolean().optional().nullable(),
      contentAlignment: z.enum(['top', 'middle', 'bottom']).optional().nullable(),
      columnStyles: COLUMN_STYLES_SCHEMA,
    })
    .optional()
    .nullable(),
});

export type TColumn = JSX.Element | JSX.Element[] | null;
export type BaseColumnsContainerProps = z.infer<typeof BaseColumnsContainerPropsSchema> & {
  columns?: TColumn[];
};

const COLUMNS_DEFAULTS = {
  columnsCount: 2,
  columnsGap: 0,
  contentAlignment: 'middle',
} as const;

function getBlockProps(props: BaseColumnsContainerProps['props'], style: BaseColumnsContainerProps['style']) {
  return {
    columnsCount: props?.columnsCount ?? COLUMNS_DEFAULTS.columnsCount,
    columnsGap: props?.columnsGap ?? COLUMNS_DEFAULTS.columnsGap,
    contentAlignment: props?.contentAlignment ?? COLUMNS_DEFAULTS.contentAlignment,
    fixedWidths: props?.fixedWidths,
    columnStyles: props?.columnStyles,
    stackOnMobile: props?.stackOnMobile ?? true,
    stackGap: props?.stackGap ?? 0,
    cellRadius: getCellRadius(style),
  };
}

// The value lives in the class: a class only used inside a @media survives HtmlPruner, and Emogrifier moves
// @media rules from any <style> of the body to the sent <head> (same path as .acym-stack-col, WYSID does the same).
// The .acym-force-mobile twin serves the editor's mobile preview.
function getStackGapCss(stackGap: number): string {
  const rule = `.acym-stack-gap-${stackGap} { padding-top: ${stackGap}px !important; }`;
  return `@media only screen and (max-width: ${EMAIL_MOBILE_BREAKPOINT}px) { ${rule} } .acym-force-mobile ${rule}`;
}

// A column background is painted on its td, square, so it would run over the rounded corners of the zone.
// The outer columns get the zone's inner radius on their outer corners: left / right side by side, top of the
// first and bottom of the last once stacked. The stacked shape goes through a class, like the stack gap.
// ponytail: one radius from the smallest padding, slightly over-rounds when the paddings differ; per-corner
// elliptic radii if that ever shows.
function getCellRadius(style: BaseColumnsContainerProps['style']): number {
  const radius = style?.borderRadius ?? 0;
  if (radius <= 0) return 0;
  const border = getBorderWidth(style);
  const padding = style?.padding;
  const smallestPadding = padding ? Math.min(padding.top, padding.right, padding.bottom, padding.left) : 0;

  return Math.max(radius - border - smallestPadding, 0);
}

// Side by side on a phone, the px widths of the cells add up past the screen and a table-layout:fixed table
// widens to their sum, so under the breakpoint each cell takes its share in % (the value in the class, like the
// stack gap). The image height has to follow the width max-width shrinks, or the image gets squeezed.
function getFluidColumnsCss(shares: number[]): string {
  const rules = [...new Set(shares)].map((share) => `.acym-fluid-w-${share} { width: ${share / 100}% !important; }`);
  rules.push('.acym-fluid-col img { height: auto !important; }');
  return `@media only screen and (max-width: ${EMAIL_MOBILE_BREAKPOINT}px) { ${rules.join(' ')} } `
    + rules.map((rule) => `.acym-force-mobile ${rule}`).join(' ');
}

function getStackRadiusCss(radius: number): string {
  const first = `.acym-stack-first-r-${radius} { border-radius: ${radius}px ${radius}px 0 0 !important; }`;
  const last = `.acym-stack-last-r-${radius} { border-radius: 0 0 ${radius}px ${radius}px !important; }`;
  return `@media only screen and (max-width: ${EMAIL_MOBILE_BREAKPOINT}px) { ${first} ${last} } `
    + `.acym-force-mobile ${first} .acym-force-mobile ${last}`;
}

export function BaseColumnsContainer({ style, columns, props }: BaseColumnsContainerProps) {
  // Margins and border come off the width the columns share, same as Container
  const innerWidth = Math.max(
    React.useContext(AvailableWidth) - (style?.padding?.left ?? 0) - (style?.padding?.right ?? 0) - 2 * getBorderWidth(style),
    1
  );
  const wStyle: CSSProperties = {
    backgroundColor: style?.backgroundColor ?? undefined,
    border: getBorder(style),
    borderRadius: style?.borderRadius ?? undefined,
    padding: getPadding(style?.padding),
    ...getBackgroundStyle(style),
  };

  const blockProps = getBlockProps(props, style);
  const roundedColumns = blockProps.cellRadius > 0 && blockProps.columnsCount > 1;
  const stacks = blockProps.stackOnMobile || blockProps.columnsCount === 1;
  // Share of each cell in hundredths of a percent, 3333 = 33.33%. From the grid, the px widths are rounded.
  const shares = getColumnSpans(blockProps.columnsCount, blockProps.fixedWidths)
    .map((span) => Math.round((span * 10000) / COLUMN_GRID));

  const {padding, ...frameStyle} = wStyle;
  return (
    <BlockSection id={props?.htmlId || undefined} style={frameStyle}>
    <VmlBackground source={style} color={style?.backgroundColor}>
    <AvailableWidth.Provider value={innerWidth}>
      <BlockSection style={{padding}}>
        {stacks && blockProps.stackGap > 0 && blockProps.columnsCount > 1 && (
          <style dangerouslySetInnerHTML={{ __html: getStackGapCss(blockProps.stackGap) }} />
        )}
        {stacks && roundedColumns && <style dangerouslySetInnerHTML={{ __html: getStackRadiusCss(blockProps.cellRadius) }} />}
        {!stacks && <style dangerouslySetInnerHTML={{ __html: getFluidColumnsCss(shares) }} />}
        <table
          align="center"
          width="100%"
          cellPadding="0"
          cellSpacing={blockProps.cellRadius > 0 ? '0' : undefined}
          border={0}
          // A collapsed table ignores border-radius on its cells, `separate` + cellSpacing=0 keeps it gapless
          style={{ tableLayout: 'fixed', borderCollapse: blockProps.cellRadius > 0 ? 'separate' : 'collapse' }}
        >
          <tbody style={{ width: '100%' }}>
            <tr style={{ width: '100%' }}>
              <TableCell index={0} props={blockProps} stacks={stacks} share={shares[0]} columns={columns} />
              <TableCell index={1} props={blockProps} stacks={stacks} share={shares[1]} columns={columns} />
              <TableCell index={2} props={blockProps} stacks={stacks} share={shares[2]} columns={columns} />
              <TableCell index={3} props={blockProps} stacks={stacks} share={shares[3]} columns={columns} />
            </tr>
          </tbody>
        </table>
      </BlockSection>
    </AvailableWidth.Provider>
    </VmlBackground>
    </BlockSection>
  );
}

type TableCellProps = {
  props: ReturnType<typeof getBlockProps>;
  index: number;
  stacks: boolean;
  share?: number;
  columns?: TColumn[];
};
function TableCell({ index, props, stacks, share, columns }: TableCellProps) {
  const contentAlignment = props?.contentAlignment ?? COLUMNS_DEFAULTS.contentAlignment;
  const columnsCount = props?.columnsCount ?? COLUMNS_DEFAULTS.columnsCount;
  const availableWidth = React.useContext(AvailableWidth);

  if (index >= columnsCount) {
    return null;
  }

  const gap = props.columnsGap ?? 0;
  const cellWidth = getColumnWidths(columnsCount, props.fixedWidths, availableWidth)[index];
  const columnWidth = Math.max(
    cellWidth - (index > 0 ? gap / 2 : 0) - (index < columnsCount - 1 ? gap / 2 : 0),
    1
  );
  const colStyle = props.columnStyles?.[index];
  const isFirst = index === 0;
  const isLast = index === columnsCount - 1;
  const radius = props.cellRadius > 0 && (colStyle?.backgroundColor || colStyle?.backgroundImage) ? props.cellRadius : 0;
  const style: CSSProperties = {
    boxSizing: 'border-box',
    verticalAlign: contentAlignment,
    paddingLeft: index > 0 ? gap / 2 : 0,
    paddingRight: index < columnsCount - 1 ? gap / 2 : 0,
    width: cellWidth,
    backgroundColor: colStyle?.backgroundColor ?? undefined,
    ...getBackgroundStyle(colStyle),
    ...(radius && isFirst ? { borderTopLeftRadius: radius, borderBottomLeftRadius: radius } : {}),
    ...(radius && isLast ? { borderTopRightRadius: radius, borderBottomRightRadius: radius } : {}),
  };
  const classNames = stacks ? ['acym-stack-col'] : ['acym-fluid-col', `acym-fluid-w-${share}`];
  if (stacks && index > 0 && props.stackGap > 0) classNames.push(`acym-stack-gap-${props.stackGap}`);
  if (stacks && radius && columnsCount > 1 && (isFirst || isLast)) classNames.push(`acym-stack-${isFirst ? 'first' : 'last'}-r-${radius}`);
  const children = (columns && columns[index]) ?? null;
  // HTML fallbacks for the clients that drop attribute styles. `width` mirrors the CSS width (the full
  // share, gutters included), not columnWidth, so the two never disagree; the @media that stacks the
  // columns still wins over an attribute.
  const outlookAttrs = {
    bgcolor: colStyle?.backgroundColor ?? undefined,
    background: colStyle?.backgroundImage ?? undefined,
    width: cellWidth,
    valign: contentAlignment,
  };
  // `acym-stack-col` is the hook for generateStylesheet()'s mobile @media: HtmlPruner keeps classes that a
  // non-inlinable (@media) rule still needs.
  return (
    <td
      className={classNames.join(' ')}
      style={style}
      {...outlookAttrs}
    >
      <AvailableWidth.Provider value={columnWidth}>
        <VmlBackground source={colStyle} color={colStyle?.backgroundColor}>
          {children}
        </VmlBackground>
      </AvailableWidth.Provider>
    </td>
  );
}
