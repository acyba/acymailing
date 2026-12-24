export type PluginIntegration = {
    name: string;
    plugin: string;
    icon: string;
    icontype: 'raw' | 'img';
    title?: string;
};

export type PluginFieldOption = {
    value: string;
    label: string;
    checked?: boolean;
    isImage?: boolean;
};

export type PluginField = {
    name: string;
    label: string;
    type: string;
    default: any;
    section: string;
    tooltip?: string;
    options?: PluginFieldOption[];
    separator?: string;
    hasFormat?: boolean;
    formatDefault?: string;
    formats?: string[];
    placeholder?: string;
    min?: number;
    max?: number;
    maxwidth?: number;
    maxheight?: number;
    caption?: boolean;
    captionDefault?: string;
    defaultdir?: string;
    text?: string;
    isNumber?: boolean;
    relativeDate?: string;
};

export type PluginOptionsData = {
    pluginId: string;
    type: 'individual' | 'grouped' | 'simple';
    fields: PluginField[];
    // Values the add-on computes itself and that carry no field: they always win over what the shortcode held
    fixedParams?: Record<string, string>;
};

export type ListingItem = {
    id: string | number;
    [key: string]: any;
};

// A select of the add-on's filtering zone (category, Zoo type…), sent back as is with each listing request
export type ListingFilter = {
    name: string;
    options: { value: string; label: string }[];
    value: string;
};

export type ListingData = {
    type: 'elements' | 'categories';
    filters?: ListingFilter[];
    items: ListingItem[];
    idKey?: string;
    labelKey?: string;
    total?: number;
};

export type InsertionOptionsResponse = {
    options: PluginOptionsData[];
    listings: (ListingData | null)[];
    tabTitles?: (string | null)[];
    messages?: { message: string; type: string }[];
    pluginId: string;
};

import {serverCtrl, type PhpConfig as FullPhpConfig} from '../PhpConfigContext';
import {acymFetchJson} from './acymFetch';
import {getDynamicContext, getPreviewBody, getPreviewLanguage} from './hostContext';

type PhpConfig = Pick<FullPhpConfig, 'ajax' | 'mailId' | 'ctrl'>;

type ReplaceDummyData = { content?: string; custom_view?: boolean };

const encodeBase64 = (value: string): string => btoa(unescape(encodeURIComponent(value)));

export async function getInsertionOptionsJson(
    config: PhpConfig,
    pluginName: string,
    shortcode?: string
): Promise<InsertionOptionsResponse> {
    const url = `${config.ajax}&ctrl=${serverCtrl(config, 'dynamics')}&task=trigger&trigger=insertionOptions&plugin=${encodeURIComponent(pluginName)}&format=json`;

    const formData = new FormData();
    if (shortcode) formData.append('shortcode', shortcode);
    Object.entries(getDynamicContext()).forEach(([key, value]) => formData.append(key, value));

    return acymFetchJson<InsertionOptionsResponse>(url, {method: 'POST', body: formData});
}

export async function getListingJson(
    config: PhpConfig,
    pluginName: string,
    params: { search?: string; page?: number; filters?: Record<string, string> }
): Promise<ListingData | null> {
    const url = `${config.ajax}&ctrl=${serverCtrl(config, 'dynamics')}&task=trigger&trigger=displayListing&plugin=${encodeURIComponent(pluginName)}&format=json`;

    const formData = new FormData();
    formData.append('plugin_search', params.search ?? '');
    formData.append('pagination_page_ajax', String(params.page ?? 1));
    Object.entries(params.filters ?? {}).forEach(([name, value]) => formData.append(name, value));
    Object.entries(getDynamicContext()).forEach(([key, value]) => formData.append(key, value));

    const data = await acymFetchJson<InsertionOptionsResponse>(url, {method: 'POST', body: formData});

    return data?.listings?.[0] ?? null;
}

export async function previewShortcode(
    config: PhpConfig,
    shortcode: string
): Promise<{ content: string; customView: boolean }> {
    const url = `${config.ajax}&ctrl=${serverCtrl(config, 'dynamics')}&task=replaceDummy`;

    const formData = new FormData();
    formData.append('mailId', String(config.mailId));
    formData.append('code', shortcode);
    formData.append('language', getPreviewLanguage());

    const previewBody = getPreviewBody();
    if (previewBody) formData.append('previewBody', encodeBase64(previewBody));

    const data = await acymFetchJson<ReplaceDummyData>(url, {method: 'POST', body: formData});

    return {
        content: data?.content ?? '',
        customView: data?.custom_view ?? false,
    };
}

export async function previewBodyHtml(
    config: PhpConfig,
    htmlBody: string
): Promise<string> {
    const url = `${config.ajax}&ctrl=${serverCtrl(config, 'dynamics')}&task=replaceDummy`;

    const formData = new FormData();
    formData.append('mailId', String(config.mailId));
    formData.append('code', htmlBody);
    formData.append('language', getPreviewLanguage());
    formData.append('previewBody', encodeBase64(htmlBody));

    try {
        const data = await acymFetchJson<ReplaceDummyData>(url, {method: 'POST', body: formData});
        return data?.content ?? htmlBody;
    } catch {
        return htmlBody;
    }
}

export function findIntegration(
    plugins: PluginIntegration[],
    props: { plugin?: string | null; pluginName?: string | null }
): PluginIntegration | undefined {
    return (props.plugin ? plugins.find((p) => p.plugin === props.plugin) : undefined)
        ?? (props.pluginName ? plugins.find((p) => p.name === props.pluginName || p.plugin === props.pluginName) : undefined);
}

export function parseShortcode(
    shortcode: string
): { pluginId?: string; ids: string[]; values: Record<string, string>; flags: string[]; format?: string } {
    const ids: string[] = [];
    const values: Record<string, string> = {};
    const flags: string[] = [];
    let pluginId: string | undefined;
    let format: string | undefined;

    const re = /\{([^:{}]+):([^}]*)\}/g;
    let match: RegExpExecArray | null;
    let first = true;
    while ((match = re.exec(shortcode)) !== null) {
        if (first) pluginId = match[1].trim();
        const parts = match[2].split('|');
        const idPart = parts.shift() ?? '';
        idPart.split('-').forEach((id) => {
            const trimmed = id.trim();
            if (trimmed && !ids.includes(trimmed)) ids.push(trimmed);
        });
        if (first) {
            for (const part of parts) {
                const sep = part.indexOf(':');
                if (sep === -1) {
                    const flag = part.trim();
                    if (flag && !flags.includes(flag)) flags.push(flag);
                    continue;
                }
                const key = part.slice(0, sep).trim();
                if (!key) continue;
                const value = part.slice(sep + 1);
                if (key === 'format') format = value;
                else values[key] = value;
            }
            first = false;
        }
    }

    return { pluginId, ids, values, flags, format };
}

export function buildShortcode(
    pluginId: string,
    type: 'individual' | 'grouped' | 'simple',
    selectedIds: string[],
    fieldValues: Record<string, string>,
    flags: string[] = []
): string {
    let otherInfo = '';
    for (const [key, value] of Object.entries(fieldValues)) {
        if (value) {
            otherInfo += `|${key}:${value}`;
        }
    }
    for (const flag of flags) {
        otherInfo += `|${flag}`;
    }

    if (type === 'individual') {
        return selectedIds.map((id) => `{${pluginId}:${id}${otherInfo}}`).join('');
    } else if (type === 'grouped') {
        return `{${pluginId}:${selectedIds.map((id) => `${id}-`).join('')}${otherInfo}}`;
    } else {
        return `{${pluginId}:${otherInfo}}`;
    }
}
