import React from 'react';
import ReactDOM from 'react-dom/client';
import {CssBaseline} from '@mui/material';
import {CacheProvider} from '@emotion/react';
import createCache from '@emotion/cache';
import App from './App';
import {PhpConfigProvider, serverCtrl} from './PhpConfigContext';
import {ShadowRootProvider} from './ShadowRootContext';
import {setTranslations} from './i18n/t';
import {acymFetchJson} from './services/acymFetch';
import {ThemeProvider} from '@mui/material/styles';
import {getEditorTheme} from './theme';
import {openEditor} from './editorChrome';

function setupEditButton() {
    const editButton = document.getElementById('acym__block__edit__button');
    if (editButton) {
        editButton.addEventListener('click', openEditor);
    }
}

function maybeAutoOpenEditor() {
    const container = document.getElementById('acym_editor_container');
    if (container?.getAttribute('data-acym-auto-open') === '1') {
        openEditor();
    }
}

// addEventListener: assigning window.onload would replace, or be replaced by, another script's handler on the page
window.addEventListener('load', async function () {
    const container = document.getElementById('acym_editor_container');
    if (!container) throw new Error('Missing #acym_editor_container');

    setupEditButton();

    const shadowRoot = container.attachShadow({mode: 'open'});
    const ajax = container.getAttribute('data-acym-ajax') || '';
    const mailId = parseInt(container.getAttribute('data-acym-mail-id') || '0', 10);
    const ctrl = container.getAttribute('data-acym-ctrl') || 'mails';
    const mediaUrl = container.getAttribute('data-acym-media-url') || '';
    const testEmail = container.getAttribute('data-acym-test-email') || '';

    try {
        const data = await acymFetchJson<Record<string, string>>(
            ajax + '&ctrl=' + serverCtrl({ctrl}, 'editor') + '&task=getEditorTranslations',
            {method: 'POST', headers: {'Content-Type': 'application/json'}}
        );
        setTranslations(data || {});
    } catch (error) {
        console.error('An error occurred while fetching translations', error);
    }

    let plugins = [];
    try {
        const rawPlugins = container.getAttribute('data-acym-plugins') || '[]';
        plugins = JSON.parse(rawPlugins);
    } catch {
        // Invalid JSON, no plugins
    }

    const saveThumbnail = container.getAttribute('data-acym-save-thumbnail') === '1';
    const canSaveAsTemplate = container.getAttribute('data-acym-save-as-template') === '1';
    const sessionLifetime = parseInt(container.getAttribute('data-acym-session-lifetime') || '0', 10);

    let socialIcons: Record<string, string> = {};
    try {
        socialIcons = JSON.parse(container.getAttribute('data-acym-social-icons') || '{}') || {};
    } catch {
        // Invalid JSON, the bundled icons are used
    }
    let socialNames: Record<string, string> = {};
    try {
        socialNames = JSON.parse(container.getAttribute('data-acym-social-names') || '{}') || {};
    } catch {
        // Invalid JSON, the default names are used
    }

    const giphyKey = container.getAttribute('data-acym-giphy-key') || '';
    const unsplashKey = container.getAttribute('data-acym-unsplash-key') || '';

    const phpConfig = {ajax, mailId, ctrl, mediaUrl, testEmail, plugins, saveThumbnail, canSaveAsTemplate, sessionLifetime, socialIcons, socialNames, giphyKey, unsplashKey};

    const shadowAppRoot = document.createElement('div');
    shadowAppRoot.style.height = '100%';
    shadowRoot.appendChild(shadowAppRoot);

    const shadowCache = createCache({
        key: 'mui-shadow',
        container: shadowRoot,
    });

    ReactDOM.createRoot(shadowAppRoot).render(
        <React.StrictMode>
            <CacheProvider value={shadowCache}>
                <ThemeProvider theme={getEditorTheme(shadowAppRoot)}>
                    <CssBaseline />
                    <ShadowRootProvider containerElement={shadowAppRoot}>
                        <PhpConfigProvider config={phpConfig}>
                            <App />
                        </PhpConfigProvider>
                    </ShadowRootProvider>
                </ThemeProvider>
            </CacheProvider>
        </React.StrictMode>
    );

    maybeAutoOpenEditor();
});
