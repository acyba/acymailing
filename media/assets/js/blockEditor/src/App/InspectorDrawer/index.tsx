import React from 'react';

import {Box, Drawer, Tab, Tabs} from '@mui/material';

import {
    INSPECTOR_DRAWER_DEFAULT_WIDTH,
    setInspectorDrawerWidth,
    setSidebarTab,
    useDocument,
    useInspectorDrawerVisible,
    useInspectorDrawerWidth,
    useSelectedBlockId,
    useSelectedSidebarTab,
} from '../../documents/editor/EditorContext';

import ConfigurationPanel from './ConfigurationPanel';
import StylesPanel from './StylesPanel';
import PluginConfigurePanel from './PluginConfigurePanel';
import CloseEditor from "../TemplatePanel/CloseEditor";
import {SEGMENTED_TABS_SX} from '../../theme/components';


// The drawer is anchored right: dragging the handle to the left widens it. Pointer events are followed on
// the window because the pointer leaves the 6px handle as soon as it moves.
function ResizeHandle({width}: { width: number }) {
    const onPointerDown = (event: React.PointerEvent) => {
        event.preventDefault();
        const startX = event.clientX;

        const onMove = (move: PointerEvent) => setInspectorDrawerWidth(width + startX - move.clientX);
        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    };

    return (
        <Box
            onPointerDown={onPointerDown}
            onDoubleClick={() => setInspectorDrawerWidth(INSPECTOR_DRAWER_DEFAULT_WIDTH)}
            sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                width: 6,
                cursor: 'col-resize',
                zIndex: 'drawer',
                '&:hover': {backgroundColor: 'primary.light'},
            }}
        />
    );
}

export default function InspectorDrawer() {
    const selectedSidebarTab = useSelectedSidebarTab();
    const inspectorDrawerOpen = useInspectorDrawerVisible();
    const drawerWidth = useInspectorDrawerWidth();
    const selectedBlockId = useSelectedBlockId();
    const document = useDocument();

    const selectedBlock = selectedBlockId ? document[selectedBlockId] : null;
    const showConfigureTab = selectedBlock?.type === 'DynamicContent';

    const renderCurrentSidebarPanel = () => {
        switch (selectedSidebarTab) {
            case 'block-configuration':
                return <ConfigurationPanel />;
            case 'styles':
                return <StylesPanel />;
            case 'plugin-configure':
                // Inside the Box: it carries the drawer width, outside it the panel widens the whole drawer
                return showConfigureTab ? <PluginConfigurePanel /> : <ConfigurationPanel />;
        }
    };

    return (
        <Drawer
            variant="persistent"
            anchor="right"
            open={inspectorDrawerOpen}
            sx={{
                width: inspectorDrawerOpen ? drawerWidth : 0,
            }}
        >
            <ResizeHandle width={drawerWidth} />
            <Box sx={{display: 'flex', justifyContent: 'right'}}>
                <CloseEditor />
            </Box>
            <Box sx={{width: drawerWidth, height: 49, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center'}}>
                <Box px={2}>
                    <Tabs value={selectedSidebarTab} onChange={(_, v) => setSidebarTab(v)} sx={SEGMENTED_TABS_SX}>
                        <Tab value="styles" label={t('ACYM_EMAIL')} />
                        <Tab value="block-configuration" label={t('ACYM_BLOCK')} />
                        {showConfigureTab && <Tab value="plugin-configure" label={t('ACYM_CONFIGURE')} />}
                    </Tabs>
                </Box>
            </Box>
            <Box sx={{width: drawerWidth, height: 'calc(100% - 49px)', overflow: 'auto'}}>
                {renderCurrentSidebarPanel()}
            </Box>
        </Drawer>
    );
}
