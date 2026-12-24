import React, {useState} from 'react';

import {SendOutlined} from '@mui/icons-material';
import {Button, CircularProgress, IconButton, Popover, Portal, Snackbar, Stack, TextField, Tooltip, Typography} from '@mui/material';

import {serverCtrl, usePhpConfig} from '../../PhpConfigContext';
import {useShadowRoot} from '../../ShadowRootContext';
import {useSaveEmail} from '../../hooks/useSaveEmail';
import {AcymFetchError, parseAcymEnvelope} from '../../services/acymFetch';
import {getCurrentVersion} from '../../services/hostVersions';

const recipients = (value: string) => value.split(',').map((one) => one.trim()).filter(Boolean);

export default function SendTestButton() {
    const config = usePhpConfig();
    const containerElement = useShadowRoot();
    const {save, saving} = useSaveEmail();
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const [emails, setEmails] = useState(config.testEmail);
    const [note, setNote] = useState('');
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const busy = saving || sending;

    const handleSend = async () => {
        if (busy) return;

        setSending(true);
        try {
            // Save first (keeping the editor open): the test is sent from the stored mail, and a
            // brand new mail has no id yet.
            const mailId = await save(false);
            if (!mailId) {
                throw new AcymFetchError(t('ACYM_ERROR_SAVING'));
            }

            // The sendTest task lives only on the Mails controllers, campaign or not — same routing as WYSID's
            // acym_helper.ctrlMails, with the real controller passed along so the id is read as a campaign id.
            const url =
                config.ajax +
                '&page=acymailing_mails' +
                '&ctrl=' + serverCtrl(config, 'mails') +
                '&task=sendTest' +
                '&id=' + mailId +
                '&controller=' + encodeURIComponent(config.ctrl) +
                // The open multilingual / A/B version is the one tested, as in WYSID
                '&lang_version=' + encodeURIComponent(getCurrentVersion());

            // In the body, not the query string as WYSID does: a long note would blow the URL length limit. The server
            // reports a failure per comma-separated address, so a stray comma or space is cleaned out first.
            const body = new FormData();
            body.append('test_emails', recipients(emails).join(','));
            body.append('test_note', note);

            const response = await fetch(url, {method: 'POST', body});
            const payload = parseAcymEnvelope<{level?: string; message?: string}>(await response.text());
            // The report is HTML (addresses joined with <br/>) and lands in a plain-text Snackbar.
            const report = String(payload.data?.message ?? payload.message ?? '').replace(/<.*?>/gm, ' ').trim();

            if (payload.error || payload.data?.level === 'error') {
                setMessage(report || t('ACYM_ERROR'));
                return;
            }

            setMessage(report || t('ACYM_EMAIL_SENT'));
            setAnchorEl(null);
        } catch (error) {
            console.error('Error sending test email:', error);
            setMessage(error instanceof AcymFetchError ? error.message : t('ACYM_ERROR'));
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} disabled={busy} aria-label={t('ACYM_SEND_TEST')}>
                <Tooltip title={t('ACYM_SEND_TEST')}>
                    {busy ? <CircularProgress size={20} /> : <SendOutlined fontSize="small" />}
                </Tooltip>
            </IconButton>
            <Popover
                open={anchorEl !== null}
                anchorEl={anchorEl}
                onClose={() => !busy && setAnchorEl(null)}
                container={() => containerElement}
                anchorOrigin={{vertical: 'bottom', horizontal: 'right'}}
                transformOrigin={{vertical: 'top', horizontal: 'right'}}
            >
                <Stack spacing={2} sx={{p: 2, width: 320}}>
                    <Typography variant="subtitle2">{t('ACYM_SEE_HOW_AMAZING_YOUR_EMAIL')}</Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        size="small"
                        label={t('ACYM_SEND_TEST_TO')}
                        placeholder={t('ACYM_TEST_ADDRESS')}
                        value={emails}
                        onChange={(e) => setEmails(e.target.value)}
                        disabled={busy}
                    />
                    <TextField
                        fullWidth
                        multiline
                        rows={2}
                        size="small"
                        label={t('ACYM_TEST_NOTE')}
                        placeholder={t('ACYM_TEST_NOTE_PLACEHOLDER')}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={busy}
                    />
                    <Button variant="contained" onClick={handleSend} disabled={busy || recipients(emails).length === 0}>
                        {busy ? <CircularProgress size={20} /> : t('ACYM_SAVE_AND_SEND_TEST')}
                    </Button>
                </Stack>
            </Popover>
            <Portal container={containerElement}>
                <Snackbar
                    anchorOrigin={{vertical: 'top', horizontal: 'center'}}
                    open={message !== null}
                    onClose={() => setMessage(null)}
                    autoHideDuration={5000}
                    message={message}
                />
            </Portal>
        </>
    );
}
