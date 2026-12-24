import React, {useEffect, useState} from 'react';
import {Stack, useTheme} from '@mui/material';
import {reloadFromHost, useInspectorDrawerVisible, useInspectorDrawerWidth} from '../documents/editor/EditorContext';
import useEditorShortcuts from '../hooks/useEditorShortcuts';
import useAutoSave from '../hooks/useAutoSave';
import InspectorDrawer from './InspectorDrawer';
import TemplatePanel from './TemplatePanel';
import GlobalStylesInjector from './GlobalStylesInjector';
import AutoSaveRecovery from './AutoSaveRecovery';
import WysidImportBanner from './WysidImportBanner';
import SessionExpiryWarning from './SessionExpiryWarning';

function useDrawerTransition(cssProperty: 'margin-left' | 'margin-right', open: boolean) {
    const {transitions} = useTheme();
    return transitions.create(cssProperty, {
        easing: !open ? transitions.easing.sharp : transitions.easing.easeOut,
        duration: !open ? transitions.duration.leavingScreen : transitions.duration.enteringScreen,
    });
}

// editor_versions.js rewrote the host inputs for another multilingual / A/B version. The banners read those
// inputs once on mount, so they are remounted with the new version.
function useVersionSwitch(): { versionKey: number; convertWysid: boolean } {
    const [state, setState] = useState({ versionKey: 0, convertWysid: false });

    useEffect(() => {
        const onSwitch = (event: Event) => {
            reloadFromHost();
            const convertWysid = (event as CustomEvent<{ convertWysid?: boolean }>).detail?.convertWysid === true;
            setState((previous) => ({ versionKey: previous.versionKey + 1, convertWysid }));
        };
        window.addEventListener('acym:version-switched', onSwitch);
        return () => window.removeEventListener('acym:version-switched', onSwitch);
    }, []);

    return state;
}

// Both hooks subscribe to the document: kept out of App so a keystroke does not re-render the whole shell
function EditorEffects() {
    useEditorShortcuts();
    useAutoSave();
    return null;
}

export default function App() {
    const inspectorDrawerOpen = useInspectorDrawerVisible();
    const inspectorDrawerWidth = useInspectorDrawerWidth();
    const marginRightTransition = useDrawerTransition('margin-right', inspectorDrawerOpen);

    const { versionKey, convertWysid } = useVersionSwitch();

    return (
        <>
            <EditorEffects />
            <GlobalStylesInjector />
            <AutoSaveRecovery key={`recovery-${versionKey}`} />
            <WysidImportBanner key={`wysid-${versionKey}`} autoConvert={convertWysid} />
            <SessionExpiryWarning />
            <Stack
                sx={{
                    marginRight: inspectorDrawerOpen ? `${inspectorDrawerWidth}px` : 0,
                    transition: marginRightTransition,
                }}
            >
                <TemplatePanel />
            </Stack>

            <InspectorDrawer />
        </>
    );
}
