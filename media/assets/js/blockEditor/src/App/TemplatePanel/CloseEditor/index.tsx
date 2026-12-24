import React from 'react';
import {Close} from '@mui/icons-material';
import {IconButton, Tooltip} from '@mui/material';
import {closeEditor} from '../../../editorChrome';
import {reloadFromHost, useDocument} from '../../../documents/editor/EditorContext';
import {canonicalizeStoredDocument, serializeDocument} from '../../../documents/editor/schema';

export default function CloseEditor() {
    const editorDocument = useDocument();

    const handleClick = () => {
        // SaveButton updates #acym_opened_email on every successful save, so its value is the last-saved snapshot.
        // Canonicalize it so a legacy bare-record baseline compares equal to the current enveloped form.
        const savedInput = document.getElementById('acym_opened_email') as HTMLInputElement | null;
        const savedJson = savedInput?.value ? canonicalizeStoredDocument(savedInput.value) : null;
        const currentJson = serializeDocument(editorDocument);

        if (savedJson !== null && savedJson !== currentJson) {
            const confirmed = window.confirm(t('ACYM_UNSAVED_CHANGES_CONFIRM_CLOSE'));
            if (!confirmed) {
                return;
            }
            // closeEditor() only hides the editor: without this the discarded edits are back on the next open
            reloadFromHost();
        }

        closeEditor();
        window.scrollTo({top: 0, behavior: 'smooth'});
    };

    return (
        <Tooltip title={t('ACYM_CLOSE_EDITOR')}>
            <IconButton id="closeEditorButton" onClick={handleClick}>
                <Close fontSize="large" />
            </IconButton>
        </Tooltip>
    );
}