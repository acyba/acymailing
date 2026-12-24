import React, {useEffect, useState} from 'react';
import {Alert, Portal, Snackbar} from '@mui/material';
import {usePhpConfig} from '../PhpConfigContext';
import {useShadowRoot} from '../ShadowRootContext';
import {SESSION_ACTIVITY_EVENT} from '../services/acymFetch';

// Same warning as WYSID (editor_wysid.js setAlertTimeoutSession): one minute before the session ends.
// Every request to the site extends the session, so the countdown restarts from the last one.
export default function SessionExpiryWarning() {
    const {sessionLifetime} = usePhpConfig();
    const containerElement = useShadowRoot();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!sessionLifetime || sessionLifetime <= 60) return;

        let timer = 0;
        const restart = () => {
            setOpen(false);
            window.clearTimeout(timer);
            timer = window.setTimeout(() => setOpen(true), (sessionLifetime - 60) * 1000);
        };

        restart();
        window.addEventListener(SESSION_ACTIVITY_EVENT, restart);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener(SESSION_ACTIVITY_EVENT, restart);
        };
    }, [sessionLifetime]);

    return (
        <Portal container={containerElement}>
            <Snackbar open={open} anchorOrigin={{vertical: 'top', horizontal: 'center'}}>
                <Alert severity="warning" onClose={() => setOpen(false)}>
                    {t('ACYM_SESSION_IS_GOING_TO_END')}
                </Alert>
            </Snackbar>
        </Portal>
    );
}
