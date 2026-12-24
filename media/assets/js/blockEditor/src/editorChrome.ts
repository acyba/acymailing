import {getTheme} from './theme';

const HIDDEN_ON_OPEN: string[] = [
    '.sp-container',
    '#acym_header',
    '.acym__content',
    '#acym__wysid__edit',
    '#acym__block__edit__button',
    '#wpadminbar',
];

// The host element sits outside the Shadow DOM, so no theme reaches it: it is painted here, and the
// shadow tree inherits its text colour from it (MUI hangs that one on `body`, which a shadow root has
// none of). `color-scheme` keeps the browser from darkening the native widgets on a dark system.
export function paintEditorContainer(): void {
    const container = document.getElementById('acym_editor_container');
    if (!container) return;

    const {palette} = getTheme();
    container.style.backgroundColor = palette.background.paper;
    container.style.color = palette.text.primary;
    container.style.colorScheme = 'light';
}

export function openEditor(): void {
    const container = document.getElementById('acym_editor_container');
    if (container) {
        container.style.display = 'block';
        container.style.position = 'fixed';
        container.style.top = '0';
        container.style.left = '0';
        container.style.width = '100%';
        container.style.height = '100%';
        container.style.zIndex = '99999';
        paintEditorContainer();
    }

    HIDDEN_ON_OPEN.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
            // The walkthrough renders the editor inside .acym__content: hiding an ancestor would hide the editor too
            if (container && el.contains(container)) return;
            (el as HTMLElement).style.display = 'none';
        });
    });
}

export function closeEditor(): void {
    HIDDEN_ON_OPEN.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
            (el as HTMLElement).style.display = '';
        });
    });

    const container = document.getElementById('acym_editor_container');
    if (container) {
        container.removeAttribute('style');
        container.style.display = 'none';
    }

    const bgDeleteBtn = document.getElementById('acym__wysid__background-image__template-delete');
    if (bgDeleteBtn) {
        bgDeleteBtn.style.display = '';
    }
}
