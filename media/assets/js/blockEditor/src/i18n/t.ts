import translationKeys from '../../translation-keys.json';

export type TKey = (typeof translationKeys)[number];

let translations: Record<string, string> = {};

export const setTranslations = (newTranslations: Record<string, string>): void => {
    translations = newTranslations;
};

const t = (key: TKey, fallback: string = `[${key}]`): string => translations[key] ?? fallback;

(globalThis as unknown as {t: typeof t}).t = t;

declare global {
    const t: (key: TKey, fallback?: string) => string;
}

export {};
