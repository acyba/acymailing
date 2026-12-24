import React, {useEffect, useRef, useState} from 'react';

import {Save} from '@mui/icons-material';
import {CircularProgress, IconButton, Portal, Snackbar, Tooltip} from '@mui/material';
import {useShadowRoot} from "../../ShadowRootContext";
import {useSaveEmail} from "../../hooks/useSaveEmail";
import {AcymFetchError} from "../../services/acymFetch";
import {isEditorOpen} from "../../hooks/useEditorShortcuts";
import {getDocument, setSelectedBlockId} from "../../documents/editor/EditorContext";
import {validateDocument} from "../../utils/validateDocument";

export default function SaveButton() {
    const [message, setMessage] = useState<string | null>(null);
    const containerElement = useShadowRoot();
    const {save, saving} = useSaveEmail();

    const handleSave = async (closeAfterSave = true) => {
        if (saving) return;

        const issues = validateDocument(getDocument());
        if (issues.length > 0) {
            const list = [...new Set(issues.map((issue) => `- ${issue.message}`))].join('\n');
            if (!window.confirm(`${t('ACYM_BLOCKS_LOOK_INCOMPLETE')}\n\n${list}\n\n${t('ACYM_SAVE_ANYWAY')}`)) {
                setSelectedBlockId(issues[0].blockId);
                return;
            }
        }

        try {
            await save(closeAfterSave);
            setMessage(t('ACYM_SUCCESSFULLY_SAVED'));
        } catch (error) {
            console.error('Error saving email:', error);
            setMessage(error instanceof AcymFetchError ? error.message : t('ACYM_ERROR_SAVING'));
        }
    };

    // Cmd/Ctrl+S saves and stays in the editor (it also works while typing in a block, unlike the other shortcuts)
    const handleSaveRef = useRef(handleSave);
    handleSaveRef.current = handleSave;
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 's' || !isEditorOpen()) return;
            e.preventDefault();
            handleSaveRef.current(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleClose = () => {
        setMessage(null);
    };

    return (
        <>
            <IconButton onClick={() => handleSave()} disabled={saving} aria-label={t('ACYM_SAVE')}>
                <Tooltip title={t('ACYM_SAVE')}>
                    {saving ? <CircularProgress size={20} /> : <Save fontSize="small" />}
                </Tooltip>
            </IconButton>
            <Portal container={containerElement}>
                <Snackbar
                    anchorOrigin={{vertical: 'top', horizontal: 'center'}}
                    open={message !== null}
                    onClose={handleClose}
                    autoHideDuration={3000}
                    message={message}
                />
            </Portal>
        </>
    );
}
