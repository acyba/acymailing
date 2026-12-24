import React from 'react';

import {
    Crop32Outlined,
    HMobiledataOutlined,
    HorizontalRuleOutlined,
    HtmlOutlined,
    ImageOutlined,
    LibraryAddOutlined,
    MenuOutlined,
    NotesOutlined,
    PlayCircleOutlineOutlined,
    ShareOutlined,
    SmartButtonOutlined,
    VerticalAlignBottomOutlined,
    VerticalAlignTopOutlined,

} from '@mui/icons-material';

import {TEditorBlock, TEditorConfiguration} from '@/documents/editor/core';
import {EMAIL_CANVAS_WIDTH} from '@/documents/editor/emailDefaults';
import {buildDTextSpanHtmlFromShortcode} from '@/utils/dtext';
import {escapeHtml} from '@/utils/dtext/builders';

const DEFAULT_PADDING = {top: 16, bottom: 16, left: 24, right: 24};

export type TButtonProps = {
    label: string;
    icon: JSX.Element;
    block: () => TEditorBlock;
};

type TButtonCategory = {
    label: string;
    buttons: TButtonProps[];
};

export const getButtonCategories = (): TButtonCategory[] => [
    {
        label: t('ACYM_CONTENT'),
        buttons: [
            {
                label: t('ACYM_HEADING'),
                icon: <HMobiledataOutlined />,
                block: () => ({
                    type: 'Heading',
                    data: {
                        props: {text: escapeHtml(t('ACYM_DEFAULT_HEADING_TEXT'))},
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
            {
                label: t('ACYM_TEXT'),
                icon: <NotesOutlined />,
                block: () => ({
                    type: 'Text',
                    data: {
                        props: {text: escapeHtml(t('ACYM_DEFAULT_TEXT_BLOCK'))},
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
            {
                label: t('ACYM_BUTTON'),
                icon: <SmartButtonOutlined />,
                block: () => ({
                    type: 'Button',
                    data: {
                        props: {text: t('ACYM_BUTTON'), url: '#'},
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
            {
                label: t('ACYM_HTML'),
                icon: <HtmlOutlined />,
                block: () => ({
                    type: 'Html',
                    data: {
                        props: {contents: `<strong>${escapeHtml(t('ACYM_DEFAULT_HTML_BLOCK'))}</strong>`},
                        style: {fontSize: 16, textAlign: null, padding: DEFAULT_PADDING},
                    },
                }),
            },
        ],
    },
    {
        label: t('ACYM_MEDIA'),
        buttons: [
            {
                label: t('ACYM_IMAGE'),
                icon: <ImageOutlined />,
                block: () => ({
                    type: 'Image',
                    data: {
                        props: {url: '', alt: '', contentAlignment: 'middle', linkHref: null},
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
            {
                label: t('ACYM_VIDEO'),
                icon: <PlayCircleOutlineOutlined />,
                block: () => ({
                    type: 'Video',
                    data: {
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
        ],
    },
    {
        label: t('ACYM_STRUCTURE'),
        buttons: [
            {
                label: t('ACYM_CONTAINER'),
                icon: <LibraryAddOutlined />,
                block: () => ({
                    type: 'Container',
                    data: {
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
            {
                label: t('ACYM_DIVIDER'),
                icon: <HorizontalRuleOutlined />,
                block: () => ({
                    type: 'Divider',
                    data: {
                        style: {padding: {top: 16, right: 0, bottom: 16, left: 0}},
                        props: {lineColor: '#CCCCCC'},
                    },
                }),
            },
            {
                label: t('ACYM_MENU_BLOCK'),
                icon: <MenuOutlined />,
                block: () => ({
                    type: 'Menu',
                    data: {
                        style: {padding: DEFAULT_PADDING},
                        props: {
                            links: [{text: t('ACYM_LINK'), url: ''}],
                        },
                    },
                }),
            },
            {
                label: t('ACYM_SPACER'),
                icon: <Crop32Outlined />,
                block: () => ({
                    type: 'Spacer',
                    data: {},
                }),
            },
        ],
    },
    {
        label: t('ACYM_SOCIAL'),
        buttons: [
            {
                label: t('ACYM_FOLLOW'),
                icon: <ShareOutlined />,
                block: () => ({
                    type: 'Follow',
                    data: {
                        props: {
                            networks: [
                                {type: 'facebook', url: ''},
                                {type: 'x', url: ''},
                                {type: 'instagram', url: ''},
                            ],
                        },
                        style: {padding: DEFAULT_PADDING},
                    },
                }),
            },
        ],
    },
];

// Built per call: a shared array would be the same four objects in every columns block of the document
const emptyCols = (): [
    {childrenIds: string[]},
    {childrenIds: string[]},
    {childrenIds: string[]},
    {childrenIds: string[]},
] => [{childrenIds: []}, {childrenIds: []}, {childrenIds: []}, {childrenIds: []}];
const colStyle = {padding: DEFAULT_PADDING} as const;

export type TLayoutPreset = {
    label: string;
    columnsCount: 1 | 2 | 3 | 4;
    fixedWidths: [number | null, number | null, number | null, number | null];
};

// A `null` width means "share the remaining space evenly", so only the uneven presets need a
// number — derived from the canvas so they keep their ratio if EMAIL_CANVAS_WIDTH ever moves.
const col = (fraction: number) => Math.round(EMAIL_CANVAS_WIDTH * fraction);

export const LAYOUT_PRESETS: TLayoutPreset[] = [
    {label: '100%', columnsCount: 1, fixedWidths: [null, null, null, null]},
    {label: '50 / 50', columnsCount: 2, fixedWidths: [null, null, null, null]},
    {label: '33 / 66', columnsCount: 2, fixedWidths: [col(1 / 3), null, null, null]},
    {label: '66 / 33', columnsCount: 2, fixedWidths: [col(2 / 3), null, null, null]},
    {label: '33 / 33 / 33', columnsCount: 3, fixedWidths: [null, null, null, null]},
    {label: '25 / 50 / 25', columnsCount: 3, fixedWidths: [col(1 / 4), col(1 / 2), col(1 / 4), null]},
    {label: '25 / 25 / 25 / 25', columnsCount: 4, fixedWidths: [null, null, null, null]},
];

export function createColumnsBlock(preset: TLayoutPreset): Extract<TEditorBlock, { type: 'ColumnsContainer' }> {
    return {
        type: 'ColumnsContainer',
        data: {
            props: {
                columnsGap: 16,
                columnsCount: preset.columnsCount,
                fixedWidths: preset.fixedWidths,
                columns: emptyCols(),
            },
            style: colStyle,
        },
    };
}

// Header / Footer: a Container sub-tree of existing blocks, not a block type, so every part stays editable
// and the dtext link tags round-trip to MailerHelper. cloneSubtreeWithNewIds remaps the placeholder ids.
export type TTemplatePreset = {
    key: string;
    label: string;
    icon: JSX.Element;
    build: () => {blocks: TEditorConfiguration; rootId: string};
};

function dtextSpan(shortcode: string): string {
    return buildDTextSpanHtmlFromShortcode(shortcode).html;
}

function buildHeaderPreset(): {blocks: TEditorConfiguration; rootId: string} {
    const blocks: TEditorConfiguration = {
        'header-root': {
            type: 'Container',
            data: {
                style: {padding: {top: 24, bottom: 8, left: 24, right: 24}},
                props: {childrenIds: ['header-logo', 'header-title']},
            },
        },
        'header-logo': {
            type: 'Image',
            data: {
                props: {alt: 'Logo', contentAlignment: 'middle', linkHref: null},
                style: {padding: {top: 8, bottom: 8, left: 24, right: 24}, textAlign: 'center'},
            },
        },
        'header-title': {
            type: 'Heading',
            data: {
                props: {text: escapeHtml(t('ACYM_DEFAULT_NEWSLETTER_TITLE')), level: 'h1'},
                style: {padding: {top: 8, bottom: 8, left: 24, right: 24}, textAlign: 'center'},
            },
        },
    };
    return {blocks, rootId: 'header-root'};
}

function buildFooterPreset(): {blocks: TEditorConfiguration; rootId: string} {
    const readOnline = dtextSpan(`{readonline}${t('ACYM_VIEW_ONLINE')}{/readonline}`);
    const unsubscribe = dtextSpan(`{unsubscribe}${t('ACYM_UNSUBSCRIBE')}{/unsubscribe}`);
    const links = `${readOnline}&nbsp;&nbsp;|&nbsp;&nbsp;${unsubscribe}`;
    const address = `${dtextSpan('{config:sitename}')}<br>${escapeHtml(t('ACYM_DEFAULT_POSTAL_ADDRESS'))}`;
    const blocks: TEditorConfiguration = {
        'footer-root': {
            type: 'Container',
            data: {
                style: {backgroundColor: '#303e47', padding: {top: 24, bottom: 24, left: 24, right: 24}},
                props: {childrenIds: ['footer-links', 'footer-address']},
            },
        },
        'footer-links': {
            type: 'Text',
            data: {
                props: {text: links},
                style: {color: '#ffffff', fontSize: 14, textAlign: 'center', padding: {top: 8, bottom: 8, left: 24, right: 24}},
            },
        },
        'footer-address': {
            type: 'Text',
            data: {
                props: {text: address},
                style: {color: '#cccccc', fontSize: 12, textAlign: 'center', padding: {top: 8, bottom: 8, left: 24, right: 24}},
            },
        },
    };
    return {blocks, rootId: 'footer-root'};
}

export const getTemplatePresets = (): TTemplatePreset[] => [
    {key: 'header', label: t('ACYM_HEADER'), icon: <VerticalAlignTopOutlined />, build: buildHeaderPreset},
    {key: 'footer', label: t('ACYM_FOOTER'), icon: <VerticalAlignBottomOutlined />, build: buildFooterPreset},
];
