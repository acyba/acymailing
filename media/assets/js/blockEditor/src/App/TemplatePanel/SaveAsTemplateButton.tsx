import React, {useState} from 'react';

import {LibraryAddOutlined} from '@mui/icons-material';
import {CircularProgress, IconButton, Portal, Snackbar, Tooltip} from '@mui/material';
import {usePhpConfig} from '../../PhpConfigContext';
import {useShadowRoot} from '../../ShadowRootContext';
import {useSaveEmail} from '../../hooks/useSaveEmail';
import {AcymFetchError} from '../../services/acymFetch';

// WYSID's "Save as template" (top_toolbar.php): a new template is created from the open document, the email stays as is
export default function SaveAsTemplateButton() {
    const config = usePhpConfig();
    const containerElement = useShadowRoot();
    const {save, saving} = useSaveEmail();
    const [message, setMessage] = useState<string | null>(null);

    if (!config.canSaveAsTemplate) return null;

    const handleClick = async () => {
        if (saving || !window.confirm(t('ACYM_SAVE_AS_TEMPLATE_CONFIRMATION'))) return;

        try {
            await save(false, {saveAsTemplate: true});
            setMessage(t('ACYM_TEMPLATE_CREATED'));
        } catch (error) {
            console.error('Error creating the template:', error);
            setMessage(error instanceof AcymFetchError ? error.message : t('ACYM_ERROR_SAVING'));
        }
    };

    return (
        <>
            <Tooltip title={t('ACYM_SAVE_AS_TMPL')}>
                <span>
                    <IconButton onClick={handleClick} disabled={saving} aria-label={t('ACYM_SAVE_AS_TMPL')}>
                        {saving ? <CircularProgress size={20} /> : <LibraryAddOutlined fontSize="small" />}
                    </IconButton>
                </span>
            </Tooltip>
            <Portal container={containerElement}>
                <Snackbar
                    anchorOrigin={{vertical: 'top', horizontal: 'center'}}
                    open={message !== null}
                    onClose={() => setMessage(null)}
                    autoHideDuration={3000}
                    message={message}
                />
            </Portal>
        </>
    );
}
