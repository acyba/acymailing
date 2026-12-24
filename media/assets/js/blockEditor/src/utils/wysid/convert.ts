import { generateBlockId } from '../../documents/blocks/helpers/blockTree';
import { FontFamilyKey, findFontFamilyKey } from '../../documents/blocks/helpers/fontFamily';
import { TEditorBlock, TEditorConfiguration } from '../../documents/editor/core';
import { EMAIL_CANVAS_WIDTH, EMAIL_LAYOUT_DEFAULTS } from '../../documents/editor/emailDefaults';
import { TGlobalStyles } from '../../documents/editor/globalStylesTypes';
import { SOCIAL_NETWORKS, SocialNetworkType } from '../../editor/blocks/follow';
import {
  compact,
  compactOrUndefined,
  parseFontStyle,
  parseFontWeight,
  parseHorizontalAlign,
  parseLineHeight,
  parseLineStyle,
  parseMarginAsPadding,
  parsePadding,
  parseTextAlign,
  parseTextTransform,
  readBackgroundColor,
  readBackgroundImage,
  toHexColor,
  toPercent,
  toPx,
} from './css';
import { migrateDTextSpans } from './dtext';

// WYSID has no document model: its email *is* the HTML in `mail.body`, structured as
//
//   #acym__wysid__template
//     td.acym__wysid__template__content            ← backdrop (page background)
//       td.acym__wysid__row                        ← zone wrapper
//         table.acym__wysid__row__element          ← row  → Container / ColumnsContainer
//           th.small-12.medium-N.large-N.columns    ← column
//             tr.acym__wysid__column__element      ← content → one leaf block
//
// This module walks that tree and rebuilds it as a block-editor document. Anything it cannot
// recognise is preserved verbatim in an Html block rather than dropped, so a conversion never
// loses content — it only loses editability, and says so through `warnings`.

// WYSID keeps its backdrop padding as inline CSS on the template cell, not in the settings JSON —
// parseSettingsFromWysid cannot see it, so the converter reports it here for the caller to merge
// into the global styles. The backdrop colour and image go onto the EmailLayout block instead
// (see readLayoutStyle), which is where the mail's own background lives.
export type TGlobalStylePatch = Partial<Pick<TGlobalStyles, 'contentPadding'>>;

// One entry per piece of content that had to be kept as raw HTML. Logged after a conversion so a
// "not everything could be mapped" report can be acted on instead of guessed at.
export type TFallback = { tag: string; snippet: string };

export type TConversionResult = {
  document: TEditorConfiguration;
  blockCount: number;
  globalStyles: TGlobalStylePatch;
  fallbacks: TFallback[];
  // Human-readable notes about what could not be mapped exactly. Empty = clean conversion.
  warnings: string[];
};

const WYSID_MARKERS = ['acym__wysid__template', 'acym__wysid__row', 'acym__wysid__column__element'];

// Editor-only chrome that WYSID injects at runtime. Most is stripped before save, but
// autosaved drafts and older emails can still carry it.
const CHROME_SELECTORS = [
  '.acym__wysid__row__selector',
  '.acym__wysid__element__toolbox',
  '.acym__tooltip',
  '.plugin_loader',
  '.ui-resizable-handle',
  'script',
  'style',
  'meta',
].join(', ');

const MAX_COLUMNS = 4;

// Zero-width joiner: WYSID's placeholder for "empty but selectable" text nodes.
const ZWJ_PATTERN = /‍/g;

export function isWysidHtml(html: string | null | undefined): boolean {
  if (!html) return false;
  return WYSID_MARKERS.some((marker) => html.includes(marker));
}

function removeEditorChrome(root: Element): void {
  root.querySelectorAll(CHROME_SELECTORS).forEach((el) => el.remove());

  // Comment nodes hold the Outlook (MSO) fallbacks WYSID emits around buttons and background
  // images. The block renderer emits its own, so dropping them here avoids duplicates.
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  const comments: Comment[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode as Comment);
  comments.forEach((comment) => comment.remove());
}

function innerHtmlOf(element: Element | null | undefined): string {
  if (!element) return '';
  return element.innerHTML.replace(ZWJ_PATTERN, '').trim();
}

function isBlank(html: string): boolean {
  return html.replace(/<br\s*\/?>/gi, '').replace(/&nbsp;|\s/g, '') === '';
}

// A saved zone dropped inside a row nests one row table inside another: only the outer one is
// walked here, collectColumnChildren() converts the nested one.
function topLevelRows(template: Element): HTMLElement[] {
  return Array.from(template.querySelectorAll('table.acym__wysid__row__element')).filter(
    (row) => row.parentElement?.closest('table.acym__wysid__row__element') == null,
  ) as HTMLElement[];
}

function readFontFamily(style: CSSStyleDeclaration): FontFamilyKey | undefined {
  return findFontFamilyKey(style.fontFamily) ?? undefined;
}

// Shared by Text and Heading: everything the two rich-text schemas have in common.
function readRichTextStyle(element: HTMLElement) {
  const fontSize = toPx(element.style.fontSize);
  return compactOrUndefined({
    color: toHexColor(element.style.color),
    backgroundColor: readBackgroundColor(element),
    fontSize,
    fontFamily: readFontFamily(element.style),
    fontWeight: parseFontWeight(element.style.fontWeight),
    fontStyle: parseFontStyle(element.style.fontStyle),
    textAlign: parseTextAlign(element.style.textAlign),
    padding: parsePadding(element.style),
    lineHeight: parseLineHeight(element.style.lineHeight, fontSize),
    textTransform: parseTextTransform(element.style.textTransform),
  });
}

type TBuilder = {
  push: (block: TEditorBlock) => string;
  warn: (message: string) => void;
  reportFallback: (cell: HTMLElement) => void;
};

/* -------------------------------------------------------------------------- */
/*  Leaf content                                                              */
/* -------------------------------------------------------------------------- */

function convertDivider(cell: HTMLElement): TEditorBlock {
  const hr = cell.querySelector('hr') as HTMLElement | null;
  const style = hr?.style;

  // WYSID draws the rule with `border-bottom`, falling back to the `border` shorthand.
  const width = toPx(style?.borderBottomWidth) ?? toPx(style?.borderTopWidth);
  const color = toHexColor(style?.borderBottomColor) ?? toHexColor(style?.borderTopColor) ?? toHexColor(style?.color);
  const lineStyle = parseLineStyle(style?.borderBottomStyle) ?? parseLineStyle(style?.borderTopStyle);

  // The gap around a WYSID separator is the <hr>'s own margin; the Divider block draws a table with no
  // margin, so without this the rule moves up against the blocks around it.
  return {
    type: 'Divider',
    data: {
      style: compactOrUndefined({ padding: parsePadding(cell.style) ?? parseMarginAsPadding(style) }),
      props: compactOrUndefined({
        lineColor: color,
        lineHeight: width,
        lineStyle,
        lineWidth: toPercent(style?.width),
      }),
    },
  };
}

function convertSpacer(cell: HTMLElement): TEditorBlock {
  const spacer = cell.querySelector('.acy-editor__space') as HTMLElement | null;
  const height = toPx(cell.style.height) ?? toPx(spacer?.style.height) ?? toPx(cell.getAttribute('height'));

  return {
    type: 'Spacer',
    data: { props: compactOrUndefined({ height }) },
  };
}

const FOLLOW_CLASS_PREFIX = 'acym__wysid__column__element__follow__';

function convertFollow(cell: HTMLElement): TEditorBlock {
  const wrapper = cell.querySelector('.acym__wysid__column__element__follow') as HTMLElement | null;
  const networks: { type: SocialNetworkType; url?: string }[] = [];
  let iconSize: number | undefined;

  cell.querySelectorAll('a').forEach((anchor) => {
    const networkClass = Array.from(anchor.classList).find((name) => name.startsWith(FOLLOW_CLASS_PREFIX));
    if (!networkClass) return;

    const network = networkClass.slice(FOLLOW_CLASS_PREFIX.length) as SocialNetworkType;
    if (!SOCIAL_NETWORKS.includes(network)) return;

    const href = anchor.getAttribute('href')?.trim();
    networks.push({ type: network, ...(href ? { url: href } : {}) });

    if (iconSize === undefined) {
      const icon = anchor.querySelector('img') as HTMLElement | null;
      iconSize = toPx(icon?.style.width) ?? toPx(icon?.getAttribute('width'));
    }
  });

  const alignSource = (wrapper?.parentElement as HTMLElement | null) ?? cell;

  return {
    type: 'Follow',
    data: {
      style: compactOrUndefined({
        padding: parsePadding(cell.style),
        textAlign: parseHorizontalAlign(wrapper?.style.textAlign ?? alignSource.style.textAlign),
      }),
      props: compactOrUndefined({
        networks: networks.length > 0 ? networks : undefined,
        // The schema only accepts 16–64; anything outside falls back to the block default.
        iconSize: iconSize !== undefined && iconSize >= 16 && iconSize <= 64 ? iconSize : undefined,
      }),
    },
  };
}

function readButtonSize(verticalPadding: number | undefined): 'x-small' | 'small' | 'medium' | 'large' | undefined {
  if (verticalPadding === undefined) return undefined;
  if (verticalPadding <= 6) return 'x-small';
  if (verticalPadding <= 10) return 'small';
  if (verticalPadding <= 14) return 'medium';
  return 'large';
}

function readButtonType(href: string): 'cta' | 'unsubscribe' | 'confirmation' | undefined {
  if (/\{(direct_)?unsubscribe/.test(href)) return 'unsubscribe';
  if (/\{confirm/.test(href)) return 'confirmation';
  return undefined;
}

// WYSID's button writes the redirect as typed, its dynamic text picker URL-encodes it: decoded here, the block encodes it again
function readDirectUnsubscribe(href: string): { directUnsubscribe?: true; redirectionUrl?: string } {
  const match = href.match(/\{direct_unsubscribe(?:\|redirect:([^}]*))?\}/);
  if (!match) return {};
  if (!match[1]) return { directUnsubscribe: true };

  let redirectionUrl = match[1];
  try {
    redirectionUrl = decodeURIComponent(redirectionUrl);
  } catch {
    // A literal % in a URL typed as is: keep it
  }

  return { directUnsubscribe: true, redirectionUrl };
}

function convertButton(cell: HTMLElement, anchor: HTMLElement): TEditorBlock {
  const href = anchor.getAttribute('href')?.trim() ?? '';
  const buttonType = readButtonType(href);
  const borderWidth = toPx(anchor.style.borderWidth) ?? toPx(anchor.style.borderTopWidth);

  return {
    type: 'Button',
    data: {
      style: compactOrUndefined({
        fontSize: toPx(anchor.style.fontSize),
        fontFamily: readFontFamily(anchor.style),
        fontWeight: parseFontWeight(anchor.style.fontWeight),
        fontStyle: parseFontStyle(anchor.style.fontStyle) === 'italic' ? 'italic' : undefined,
        textDecoration: anchor.style.textDecoration.includes('underline') ? 'underline' : undefined,
        textAlign: parseHorizontalAlign((anchor.parentElement as HTMLElement | null)?.style.textAlign),
        padding: parsePadding(cell.style),
      }),
      props: compactOrUndefined({
        text: (anchor.textContent ?? '').replace(ZWJ_PATTERN, '').trim(),
        // A tag-driven button gets its href from `buttonType`; keeping the raw tag in `url` too
        // would double it up in the export.
        url: buttonType ? undefined : href,
        buttonType,
        ...readDirectUnsubscribe(href),
        buttonBackgroundColor: toHexColor(anchor.style.backgroundColor),
        buttonTextColor: toHexColor(anchor.style.color),
        borderRadius: toPx(anchor.style.borderRadius),
        borderWidth,
        borderColor: borderWidth ? toHexColor(anchor.style.borderColor) ?? toHexColor(anchor.style.borderTopColor) : undefined,
        size: readButtonSize(toPx(anchor.style.paddingTop)),
      }),
    },
  };
}

const VIDEO_HOST_PATTERN = /(youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com|dai\.ly)/i;

function convertImageOrVideo(cell: HTMLElement, image: HTMLImageElement): TEditorBlock {
  const anchor = image.closest('a') as HTMLElement | null;
  const href = anchor?.getAttribute('href')?.trim() ?? '';
  const alignSource = (image.closest('div[style*="text-align"]') as HTMLElement | null) ?? cell;
  const textAlign = parseHorizontalAlign(alignSource.style.textAlign);
  const padding = parsePadding(cell.style);

  // WYSID stores a video as a thumbnail image linking to the video page — there is no other
  // marker, so the host name is what tells the two apart.
  if (href && VIDEO_HOST_PATTERN.test(href)) {
    return {
      type: 'Video',
      data: {
        style: compactOrUndefined({ padding, textAlign }),
        props: compactOrUndefined({ videoUrl: href, thumbnailUrl: image.getAttribute('src') ?? undefined }),
      },
    };
  }

  // The inline style wins over the attribute, as in a browser
  const readSize = (name: 'width' | 'height') => toPx(image.style[name] || image.getAttribute(name));
  const width = readSize('width') ?? toPx(image.getAttribute('width'));

  return {
    type: 'Image',
    data: {
      style: compactOrUndefined({ padding, textAlign }),
      props: compactOrUndefined({
        url: image.getAttribute('src') ?? undefined,
        alt: image.getAttribute('alt') ?? undefined,
        title: image.getAttribute('title') || undefined,
        caption: cell.querySelector('.acym__wysid__media_caption')?.textContent?.trim() || undefined,
        width,
        // WYSID keeps the height of the picture it replaces, which stretches the new one: with a width, the ratio decides
        height: width === undefined ? readSize('height') : undefined,
        linkHref: href || undefined,
      }),
    },
  };
}

const HEADING_LEVELS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
type THeadingLevel = (typeof HEADING_LEVELS)[number];

function findSoleHeading(container: Element): HTMLElement | null {
  const children = Array.from(container.children) as HTMLElement[];
  if (children.length !== 1) return null;
  const level = children[0].tagName.toLowerCase();
  return (HEADING_LEVELS as readonly string[]).includes(level) ? children[0] : null;
}

function convertRichText(cell: HTMLElement, container: HTMLElement): TEditorBlock {
  const heading = findSoleHeading(container);

  if (heading) {
    const headingStyle = readRichTextStyle(heading);
    return {
      type: 'Heading',
      data: {
        props: compactOrUndefined({
          text: innerHtmlOf(heading),
          level: heading.tagName.toLowerCase() as THeadingLevel,
        }),
        // WYSID puts the spacing on either the heading or the cell around it.
        style: compactOrUndefined({ ...headingStyle, padding: headingStyle?.padding ?? parsePadding(cell.style) }),
      },
    };
  }

  // A lone <p> carries the styling the user actually set; deeper structures keep their own
  // inline styles inside the HTML, so only the outer padding is lifted onto the block.
  const children = Array.from(container.children) as HTMLElement[];
  const soleParagraph = children.length === 1 && children[0].tagName === 'P' ? children[0] : null;
  const styleSource = soleParagraph ?? container;
  const text = innerHtmlOf(soleParagraph ?? container);

  const textStyle = readRichTextStyle(styleSource);
  return {
    type: 'Text',
    data: {
      props: { text },
      style: compactOrUndefined({ ...textStyle, padding: textStyle?.padding ?? parsePadding(cell.style) }),
    },
  };
}

function convertHtmlFallback(cell: HTMLElement): TEditorBlock {
  return {
    type: 'Html',
    data: {
      style: compactOrUndefined({ padding: parsePadding(cell.style) }),
      props: { contents: innerHtmlOf(cell) },
    },
  };
}

// One `tr.acym__wysid__column__element` → one block. Returns null when the row holds nothing.
function convertContentRow(row: HTMLElement, builder: TBuilder): string | null {
  // dcontent is marked on the row itself, before any markup inspection: its rendered preview
  // is a plugin's HTML that must not be mistaken for a text or image block.
  const shortcode = row.getAttribute('data-dynamic');
  if (shortcode) {
    return builder.push({
      type: 'DynamicContent',
      data: {
        props: compactOrUndefined({ shortcode, plugin: row.getAttribute('data-plugin') ?? undefined }),
      },
    });
  }

  const cell = (row.querySelector('td.acym__wysid__column__element__td') ?? row.querySelector('td')) as HTMLElement | null;
  if (!cell) return null;

  migrateDTextSpans(cell);

  // Real separators carry the class; a bare <hr> counts only when no text holds it (a pasted <hr> stays in its text)
  if (
    row.classList.contains('acym__wysid__column__element__separator')
    || (cell.querySelector('hr') && !cell.querySelector('.acym__wysid__tinymce--text'))
  ) {
    return builder.push(convertDivider(cell));
  }

  if (cell.querySelector('.acy-editor__space')) {
    return builder.push(convertSpacer(cell));
  }

  if (cell.querySelector('.acym__wysid__column__element__follow')) {
    return builder.push(convertFollow(cell));
  }

  const button = cell.querySelector('a.acym__wysid__column__element__button') as HTMLElement | null;
  if (button) {
    return builder.push(convertButton(cell, button));
  }

  const image = cell.querySelector('img') as HTMLImageElement | null;
  if (image && (cell.querySelector('.acym__wysid__tinymce--image') || image.classList.contains('acym__wysid__media__inserted'))) {
    return builder.push(convertImageOrVideo(cell, image));
  }

  // Any TinyMCE container holds rich text. `--image` reaches this point only when the cell has no
  // <img> left — an image block whose picture was removed but whose paragraph stayed — and that is
  // a Text block, not raw HTML.
  const richText = cell.querySelector('.acym__wysid__tinymce--text, .acym__wysid__tinymce--image') as HTMLElement | null;
  if (richText) {
    if (isBlank(innerHtmlOf(richText))) return null;
    return builder.push(convertRichText(cell, richText));
  }

  if (isBlank(innerHtmlOf(cell))) return null;

  // Markup with no layout of its own is still editable as rich text, since Text.props.text is raw
  // HTML. Only genuinely structural content has to stay in an Html block.
  if (!cell.querySelector('table, iframe, img, hr, form, video')) {
    return builder.push(convertRichText(cell, cell));
  }

  builder.reportFallback(cell);
  return builder.push(convertHtmlFallback(cell));
}

/* -------------------------------------------------------------------------- */
/*  Rows and columns                                                          */
/* -------------------------------------------------------------------------- */

// A saved zone dropped in a column is a whole row table nested in it: it becomes a child of the column, in place
function collectColumnChildren(column: Element, row: Element, builder: TBuilder): string[] {
  const items = Array.from(column.querySelectorAll('tr.acym__wysid__column__element, table.acym__wysid__row__element')).filter(
    (el) => (el.matches('table') ? el.parentElement : el)?.closest('table.acym__wysid__row__element') === row,
  ) as HTMLElement[];

  return items
    .map((item) => (item.matches('table') ? convertRow(item, builder) : convertContentRow(item, builder)))
    .filter((id): id is string => id !== null);
}

function readColumnWidth(column: Element): number | undefined {
  const spans: Partial<Record<'large' | 'medium', number>> = {};

  for (const name of Array.from(column.classList)) {
    const match = name.match(/^(large|medium)-(\d{1,2})$/);
    if (!match) continue;

    const span = parseInt(match[2], 10);
    if (span >= 1 && span <= 12) spans[match[1] as 'large' | 'medium'] = span;
  }

  const span = spans.large ?? spans.medium;

  return span === undefined ? undefined : Math.round((span / 12) * EMAIL_CANVAS_WIDTH);
}

// Same convention as the layout presets and setColumnSpan: even columns are all `null` ("share what is
// left") and the last one is always `null`. Writing 290/290 renders the same but matches no preset in the
// inspector, and three columns of `Math.round(580 / 3)` would total 579 instead of the canvas width.
function readFixedWidths(columns: Element[], usedColumns: number): [number | null, number | null, number | null, number | null] | null {
  const widths = columns.slice(0, MAX_COLUMNS).map(readColumnWidth);
  const used = widths.slice(0, usedColumns);
  if (used.every((width) => width === undefined) || used.every((width) => width === used[0])) {
    return null;
  }

  const kept = widths.map((width, index) => (index === usedColumns - 1 ? null : width ?? null));
  return [kept[0] ?? null, kept[1] ?? null, kept[2] ?? null, kept[3] ?? null];
}

function readColumnsGap(columns: Element[], builder: TBuilder): number | undefined {
  const gaps = columns.slice(0, -1).map((column, index) => {
    const right = toPx((column as HTMLElement).style.paddingRight) ?? 0;
    const left = toPx((columns[index + 1] as HTMLElement).style.paddingLeft) ?? 0;

    return right + left;
  });

  const widest = Math.max(0, ...gaps);
  if (widest === 0) return undefined;

  if (gaps.some((gap) => gap !== widest)) {
    builder.warn(`Column spacings of ${gaps.join('/')}px were levelled to ${widest}px (a row has a single spacing here).`);
  }

  return widest;
}

// WYSID puts `valign="top"` on its column cells; the block schema stores one alignment for the
// whole container and defaults to `middle`, so without this every converted multi-column row
// would vertically centre content that used to sit at the top.
function readContentAlignment(columns: Element[]): 'top' | 'middle' | 'bottom' | undefined {
  for (const column of columns) {
    const valign = (column.getAttribute('valign') ?? (column as HTMLElement).style.verticalAlign)?.toLowerCase();
    if (valign === 'top') return 'top';
    if (valign === 'bottom') return 'bottom';
    if (valign === 'middle') return 'middle';
  }
  return undefined;
}

function readRowBackground(row: Element, zone: Element | null) {
  // The zone wrapper is the outer <td>; when the row itself has no background of its own the
  // zone's is what the user sees, so it is inherited rather than dropped.
  const backgroundColor = readBackgroundColor(row) ?? (zone ? readBackgroundColor(zone) : undefined);
  const rowImage = readBackgroundImage(row);
  const background = rowImage.backgroundImage ? rowImage : zone ? readBackgroundImage(zone) : {};
  return { backgroundColor, ...background };
}

// A colour identical to the row's is left out: the column keeps following the row when its colour is edited
function readColumnBackground(column: Element | undefined, rowColor: string | undefined) {
  if (!column) return {};
  const backgroundColor = readBackgroundColor(column);
  return compact({
    backgroundColor: backgroundColor === rowColor ? undefined : backgroundColor,
    ...readBackgroundImage(column),
  });
}

function readRowBorder(row: HTMLElement) {
  const width = toPx(row.style.borderWidth) ?? toPx(row.style.borderTopWidth);
  const drawn =
    width !== undefined && width > 0 && parseLineStyle(row.style.borderStyle || row.style.borderTopStyle) !== undefined;
  const radius = toPx(row.style.borderRadius) ?? toPx(row.style.borderTopLeftRadius);

  return compact({
    borderWidth: drawn ? width : undefined,
    borderColor: drawn ? toHexColor(row.style.borderColor) ?? toHexColor(row.style.borderTopColor) : undefined,
    borderRadius: radius || undefined,
  });
}

const WYSID_ROW_PADDING = 10;
const GENERATED_ROW_ID = /^acym__wysid__row__element\d+$/;

function readHtmlId(row: HTMLElement): string | undefined {
  const id = row.getAttribute('id')?.trim();
  return id && !GENERATED_ROW_ID.test(id) ? id : undefined;
}

function convertRow(row: HTMLElement, builder: TBuilder): string | null {
  const zone = row.closest('td.acym__wysid__row');
  const rowBackground = readRowBackground(row, zone);
  const style = compactOrUndefined({
    ...rowBackground,
    ...readRowBorder(row),
    // WYSID's stylesheet pads every row 10px (foundation_email.scss `table.row`), its settings override a side inline
    padding: parsePadding(row.style, WYSID_ROW_PADDING),
  });
  const htmlId = compact({ htmlId: readHtmlId(row) });

  let columns = Array.from(row.querySelectorAll(':scope > tbody > tr > th'));
  if (columns.length === 0) {
    columns = Array.from(row.querySelectorAll('th.columns'));
  }

  if (columns.length <= 1) {
    const source = columns[0] ?? row;
    const childrenIds = collectColumnChildren(source, row, builder);
    if (childrenIds.length === 0 && !style && htmlId.htmlId === undefined) return null;

    return builder.push({
      type: 'Container',
      // The only column covers the row: its background is the one seen behind the content
      data: {
        style: compactOrUndefined({ ...style, ...readColumnBackground(columns[0], rowBackground.backgroundColor) }),
        props: { ...htmlId, childrenIds },
      },
    });
  }

  if (columns.length > MAX_COLUMNS) {
    builder.warn(
      `A ${columns.length}-column row was merged into ${MAX_COLUMNS} columns (the block editor supports at most ${MAX_COLUMNS}).`,
    );
  }

  // The schema stores a fixed 4-tuple regardless of how many columns are actually used.
  const buckets: string[][] = [[], [], [], []];
  columns.forEach((column, index) => {
    const bucket = Math.min(index, MAX_COLUMNS - 1);
    buckets[bucket].push(...collectColumnChildren(column, row, builder));
  });

  const usedColumns = Math.min(columns.length, MAX_COLUMNS) as 1 | 2 | 3 | 4;
  const fixedWidths = readFixedWidths(columns, usedColumns);

  const [first, second, third, fourth] = [0, 1, 2, 3].map((index) =>
    readColumnBackground(columns[index], rowBackground.backgroundColor),
  );
  const hasColumnBackground = [first, second, third, fourth].some((one) => Object.keys(one).length > 0);

  return builder.push({
    type: 'ColumnsContainer',
    data: {
      style,
      props: {
        columnsCount: usedColumns,
        columnsGap: readColumnsGap(columns.slice(0, usedColumns), builder) ?? 0,
        ...htmlId,
        ...compact({ contentAlignment: readContentAlignment(columns) }),
        ...(fixedWidths ? { fixedWidths } : {}),
        ...(hasColumnBackground ? { columnStyles: [first, second, third, fourth] } : {}),
        columns: [
          { childrenIds: buckets[0] },
          { childrenIds: buckets[1] },
          { childrenIds: buckets[2] },
          { childrenIds: buckets[3] },
        ],
      },
    },
  });
}

/* -------------------------------------------------------------------------- */
/*  Entry point                                                               */
/* -------------------------------------------------------------------------- */

// `.acym__wysid__template__content` is WYSID's outer page cell, so its colour and image belong to
// the layout's *backdrop*, not to the 580px canvas.
function readLayoutStyle(template: Element) {
  const backdrop = template.querySelector('.acym__wysid__template__content') as HTMLElement | null;
  if (!backdrop) return {};

  const background = readBackgroundImage(backdrop);
  return compact({
    backdropColor: readBackgroundColor(backdrop),
    backdropImage: background.backgroundImage,
    backdropSize: background.backgroundSize,
    backdropRepeat: background.backgroundRepeat,
    backdropPosition: background.backgroundPosition,
  });
}

function readGlobalStylePatch(template: Element): TGlobalStylePatch {
  const backdrop = template.querySelector('.acym__wysid__template__content') as HTMLElement | null;
  if (!backdrop) return {};

  const patch: TGlobalStylePatch = {};

  const top = toPx(backdrop.style.paddingTop);
  const bottom = toPx(backdrop.style.paddingBottom);
  const left = toPx(backdrop.style.paddingLeft);
  const right = toPx(backdrop.style.paddingRight);
  if (top !== undefined || bottom !== undefined || left !== undefined || right !== undefined) {
    patch.contentPadding = { top: top ?? 0, bottom: bottom ?? 0, left: left ?? 0, right: right ?? 0 };
  }

  return patch;
}

export function convertWysidHtmlToBlocks(html: string): TConversionResult | null {
  if (!isWysidHtml(html)) return null;

  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const template = (parsed.querySelector('#acym__wysid__template') ?? parsed.body) as HTMLElement;
  removeEditorChrome(template);

  const blocks: TEditorConfiguration = {};
  const warnings: string[] = [];
  const fallbacks: TFallback[] = [];
  const builder: TBuilder = {
    push: (block) => {
      const id = generateBlockId();
      blocks[id] = block;
      return id;
    },
    warn: (message) => {
      if (!warnings.includes(message)) warnings.push(message);
    },
    reportFallback: (cell) => {
      fallbacks.push({
        tag: (cell.firstElementChild?.tagName ?? '#text').toLowerCase(),
        snippet: innerHtmlOf(cell).slice(0, 300),
      });
    },
  };

  const childrenIds = topLevelRows(template)
    .map((row) => convertRow(row, builder))
    .filter((id): id is string => id !== null);

  if (childrenIds.length === 0) {
    warnings.push('No convertible content was found in this email.');
  }

  if (fallbacks.length > 0) {
    const tags = Array.from(new Set(fallbacks.map((f) => f.tag))).join(', ');
    warnings.push(`${fallbacks.length} block(s) kept as raw HTML (first element: ${tags}).`);
  }

  blocks.root = {
    type: 'EmailLayout',
    data: {
      backdropColor: EMAIL_LAYOUT_DEFAULTS.backdropColor,
      canvasColor: EMAIL_LAYOUT_DEFAULTS.canvasColor,
      textColor: EMAIL_LAYOUT_DEFAULTS.textColor,
      fontFamily: EMAIL_LAYOUT_DEFAULTS.fontFamily,
      ...readLayoutStyle(template),
      childrenIds,
    },
  };

  return {
    document: blocks,
    blockCount: Object.keys(blocks).length - 1,
    globalStyles: readGlobalStylePatch(template),
    fallbacks,
    warnings,
  };
}
