import {useCallback, useState} from 'react';

import {usePhpConfig} from '../PhpConfigContext';
import {getDocument, getGlobalStyles} from '../documents/editor/EditorContext';
import {serializeSettingsToWysid} from '../documents/editor/globalStylesTypes';
import {serializeDocument} from '../documents/editor/schema';
import renderToStaticMarkup from '../editor/renderers/renderToStaticMarkup';
import {closeEditor} from '../editorChrome';
import {AcymFetchError, markSessionActivity} from '../services/acymFetch';
import {previewBodyHtml} from '../services/dynamicService';
import {applyMainVersion, getCurrentVersion, storeCurrentVersion} from '../services/hostVersions';
import {inWriteOrder} from '../services/autosaveService';
import {captureThumbnail, shouldGenerateThumbnail, uploadThumbnail} from '../services/thumbnailService';

// Editor lives in a Shadow DOM, so `document` resolves to the shadow root; use window.document to reach the host page form/inputs.
const globalDocument = window.document;

const setInputValue = (id: string, value: string) => {
    const input = globalDocument.getElementById(id) as HTMLInputElement | null;
    if (input) input.value = value;
};

const getLiveMailId = (): number => parseInt((globalDocument.getElementById('mail_id') as HTMLInputElement | null)?.value || '0', 10) || 0;

type TSaveOptions = {
    // Creates a new template from the open document (WYSID's "Save as template"), the current mail is left untouched
    saveAsTemplate?: boolean;
};

export function useSaveEmail() {
    const [saving, setSaving] = useState(false);
    const config = usePhpConfig();

    // Resolves to the id the save returned (mail id, or campaign id in campaign context) — that is
    // what the send-test endpoint expects. `closeEditor` mirrors WYSID's `if (!fromSendTest)`:
    // sending a test saves without leaving the editor. Throws AcymFetchError on a refused save.
    const save = useCallback(
        async (closeAfterSave = true, {saveAsTemplate = false}: TSaveOptions = {}): Promise<number> => {
            setSaving(true);

            try {
                // Queued behind any save or autosave still in flight (inWriteOrder); the document is read when it runs
                return await inWriteOrder(async () => {
                    // Read at call time: subscribing would re-render every save button on each keystroke
                    const editorDocument = getDocument();
                    const documentJson = serializeDocument(editorDocument);
                    // globalStyles must be passed or the saved body loses the generated stylesheet
                    // (custom CSS, backdrop image, content padding) that HtmlPanel's preview shows.
                    const htmlContent = renderToStaticMarkup(editorDocument, {
                        rootBlockId: 'root',
                        globalStyles: getGlobalStyles(),
                        phpConfig: config,
                    });

                    // Global styles ride along in mail.settings / mail_settings.mainColors — the same
                    // columns WYSID uses. Without this the StylesPanel (and anything a WYSID conversion
                    // brought over) would reset to defaults on the next load.
                    const {settings, mainColors} = serializeSettingsToWysid(getGlobalStyles());

                    if (!saveAsTemplate) {
                        // editor_content → mail.body (HTML); editor_content_json → mail_settings.blocksJson (source of truth)
                        setInputValue('editor_content', htmlContent);
                        setInputValue('editor_content_json', documentJson);
                        setInputValue('editor_settings', settings);
                        setInputValue('main_colors', mainColors);

                        // Multilingual / A/B: the open version must reach its versions[code][...] inputs before the post
                        storeCurrentVersion();
                    }

                    const form = globalDocument.getElementById('acym_form') as HTMLFormElement;
                    if (!form) {
                        throw new Error('Form #acym_form not found');
                    }

                    const formData = new FormData(form);
                    // set() replaces every value: some forms (the walkthrough) carry two task inputs and PHP keeps the last one
                    formData.set('task', saveAsTemplate ? 'saveAsTmplAjax' : 'saveAjax');
                    if (saveAsTemplate) {
                        // Mails/Edition::store() reads the template body and styles from these *_template fields
                        formData.set('saveAsTmpl', '1');
                        formData.set('saveAsTmplVersion', getCurrentVersion());
                        formData.set('editor_content_template', htmlContent);
                        formData.set('editor_settings_template', settings);
                        formData.set('main_colors_template', mainColors);
                        formData.set('editor_stylesheet_template', '');
                        formData.set('editor_content_json', documentJson);
                    } else {
                        applyMainVersion(formData);
                    }

                    if (shouldGenerateThumbnail(config, saveAsTemplate)) {
                        // A new template gets its own file: passing the source mail id would overwrite the source's thumbnail
                        const thumbnail = await captureThumbnail(htmlContent);
                        const fileName = thumbnail ? await uploadThumbnail(config, thumbnail, saveAsTemplate ? 0 : getLiveMailId()) : null;
                        if (fileName) formData.set('editor_thumbnail', fileName);
                    }

                    const urlEncodedData = new URLSearchParams(formData as any).toString();
                    const ajaxUrl = config.ajax + '&ctrl=' + config.ctrl;

                    const response = await fetch(ajaxUrl, {
                        method: 'POST',
                        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                        body: urlEncodedData,
                    });
                    markSessionActivity();

                    const data = await response.json();

                    if (data.error) {
                        // The server appends the underlying DB/validation error to the message; a Snackbar
                        // truncates it, so keep the full text reachable in the console.
                        console.error('[AcyMailing] Save refused by the server:', data.message, {
                            bodyBytes: htmlContent.length,
                            documentBytes: documentJson.length,
                        });
                        throw new AcymFetchError(data.message || t('ACYM_ERROR_SAVING'));
                    }

                    const savedId = parseInt(data.data?.result ?? '0', 10) || 0;
                    if (saveAsTemplate) {
                        return savedId;
                    }

                    // The last-saved snapshot (next hydrate, CloseEditor's unsaved-changes check): only once the server accepted it
                    setInputValue('acym_opened_email', documentJson);

                    if (savedId) {
                        // The campaign controllers answer with the campaign id: without writing it back, every
                        // later save of a new campaign would create another campaign (same as WYSID's form_action.js).
                        if (config.ctrl.includes('campaigns')) {
                            const campaignInput = globalDocument.querySelector('input[name="campaignId"]') as HTMLInputElement | null;
                            if (campaignInput) campaignInput.value = String(savedId);
                        } else {
                            setInputValue('mail_id', String(savedId));
                            const idInput = globalDocument.querySelector('input[name="id"]') as HTMLInputElement;
                            if (idInput) idInput.value = String(savedId);
                        }
                    }

                    if (closeAfterSave) {
                        closeEditor();
                    }

                    // Feed the out-of-editor preview with dtext/dcontent resolved.
                    const previewHtml = await previewBodyHtml(config, htmlContent);

                    const mailContentInput = globalDocument.querySelector('.acym__hidden__mail__content') as HTMLInputElement | null;
                    if (mailContentInput) {
                        mailContentInput.value = previewHtml;
                    }

                    const wysidContentInput = globalDocument.querySelector('.acym__wysid__hidden__save__content') as HTMLInputElement | null;
                    if (wysidContentInput) {
                        wysidContentInput.dispatchEvent(new Event('change'));
                    }

                    return savedId;
                });
            } finally {
                setSaving(false);
            }
        },
        [config]
    );

    return {save, saving};
}
