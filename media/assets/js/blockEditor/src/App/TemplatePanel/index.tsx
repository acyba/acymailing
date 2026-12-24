import React, {RefObject, useEffect, useRef} from 'react';
import {MonitorOutlined, PhoneIphoneOutlined} from '@mui/icons-material';
import {Box, Stack, SxProps, ToggleButton, ToggleButtonGroup, Tooltip} from '@mui/material';
import EditorBlock from '../../documents/editor/EditorBlock';
import {EMAIL_MOBILE_BREAKPOINT} from '../../documents/editor/emailDefaults';
import {
    setInspectorDrawerWidth,
    setSelectedScreenSize,
    useSelectedMainTab,
    useSelectedScreenSize,
} from '../../documents/editor/EditorContext';
import ToggleInspectorPanelButton from '../InspectorDrawer/ToggleInspectorPanelButton';
import UndoRedoControls from '../UndoRedoControls';
import DownloadJson from './DownloadJson';
import HtmlPanel from './HtmlPanel';
import ImportJson from './ImportJson';
import JsonPanel from './JsonPanel';
import MainTabsGroup from './MainTabsGroup';
import PreviewPanel from './PreviewPanel';
import SaveAsTemplateButton from './SaveAsTemplateButton';
import SaveButton from './SaveButton';
import SendTestButton from './SendTestButton';
import AutoSaveIndicator from '../AutoSaveIndicator';

// Matches the `left` offset of the tune menu in block-wrappers/TuneMenu.tsx
const TUNE_MENU_GUTTER = 56;

// The toolbar does not shrink: the drawer pushes it through the margin of App's Stack, and too wide a drawer
// hid Save under itself. Whatever overflows is taken back from the drawer, measured against the margin
// actually painted since that margin is animated. Runs on drag, window resize and label changes (autosave).
function useDrawerYieldsToToolbar(toolbarRef: RefObject<HTMLElement>) {
    useEffect(() => {
        const toolbar = toolbarRef.current;
        if (!toolbar?.parentElement) return;
        const pushedBox = toolbar.parentElement;

        const fit = () => {
            const overflow = toolbar.scrollWidth - toolbar.clientWidth;
            const margin = parseFloat(getComputedStyle(pushedBox).marginRight) || 0;
            if (overflow > 0 && margin > 0) setInspectorDrawerWidth(margin - overflow);
        };

        const observer = new ResizeObserver(fit);
        observer.observe(toolbar);
        toolbar.querySelectorAll(':scope > * > *').forEach((group) => observer.observe(group));
        return () => observer.disconnect();
    }, [toolbarRef]);
}

export default function TemplatePanel() {
    const selectedMainTab = useSelectedMainTab();
    const selectedScreenSize = useSelectedScreenSize();
    const toolbarRef = useRef<HTMLDivElement>(null);
    useDrawerYieldsToToolbar(toolbarRef);

    let mainBoxSx: SxProps = {
        height: '100%',
    };
    if (selectedScreenSize === 'mobile') {
        mainBoxSx = {
            ...mainBoxSx,
            margin: '32px auto',
            width: 370,
            height: 800,
            boxShadow:
                'rgba(33, 36, 67, 0.04) 0px 10px 20px, rgba(33, 36, 67, 0.04) 0px 2px 6px, rgba(33, 36, 67, 0.04) 0px 0px 1px',
        };
    }

    const handleScreenSizeChange = (_: unknown, value: unknown) => {
        switch (value) {
            case 'mobile':
            case 'desktop':
                setSelectedScreenSize(value);
                return;
            default:
                setSelectedScreenSize('desktop');
        }
    };

    // The stacking @media in generateStylesheet() reacts to the *viewport*, which the 370px Box
    // does not change: the .acym-force-mobile twin rule is what makes the editor canvas stack.
    // PreviewPanel doesn't need it — its iframe is its own viewport, so the real @media fires there.
    const mainBoxClass = selectedScreenSize === 'mobile' ? 'acym-force-mobile' : undefined;

    // For the same reason the desktop preview needs a floor: a wide inspector drawer would drop the pane under the
    // mail's mobile breakpoint and show it stacked. The outer Box scrolls below that width instead.
    const previewBoxSx: SxProps = selectedScreenSize === 'mobile'
        ? mainBoxSx
        : {...mainBoxSx, minWidth: EMAIL_MOBILE_BREAKPOINT + 1};

    const renderMainPanel = () => {
        switch (selectedMainTab) {
            case 'editor':
                return (
                    <Box sx={mainBoxSx} className={mainBoxClass}>
                        <EditorBlock id="root" />
                    </Box>
                );
            case 'preview':
                return (
                    <Box sx={previewBoxSx}>
                        <PreviewPanel />
                    </Box>
                );
            case 'html':
                return <HtmlPanel />;
            case 'json':
                return <JsonPanel />;
        }
    };

    return (
        <>
            <Stack
                ref={toolbarRef}
                sx={{
                    height: 49,
                    borderBottom: 1,
                    borderColor: 'divider',
                    backgroundColor: 'background.paper',
                    position: 'sticky',
                    top: 0,
                    zIndex: 'appBar',
                    px: 1,
                }}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
            >
                <Stack px={2} direction="row" gap={2} width="100%" justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={2}>
                        <MainTabsGroup />
                    </Stack>
                    <Stack direction="row" spacing={2} alignItems="center">
                        <AutoSaveIndicator />
                        <UndoRedoControls />
                        <DownloadJson />
                        <ImportJson />
                        <ToggleButtonGroup value={selectedScreenSize} exclusive size="small" onChange={handleScreenSizeChange}>
                            <ToggleButton value="desktop" aria-label={t('ACYM_DESKTOP')}>
                                <Tooltip title={t('ACYM_DESKTOP')}>
                                    <MonitorOutlined fontSize="small" />
                                </Tooltip>
                            </ToggleButton>
                            <ToggleButton value="mobile" aria-label={t('ACYM_MOBILE')}>
                                <Tooltip title={t('ACYM_MOBILE')}>
                                    <PhoneIphoneOutlined fontSize="small" />
                                </Tooltip>
                            </ToggleButton>
                        </ToggleButtonGroup>
                        <SendTestButton />
                        <SaveAsTemplateButton />
                        <SaveButton />
                    </Stack>
                </Stack>
                {selectedMainTab === 'editor' && <ToggleInspectorPanelButton />}
            </Stack>
            {/* Each block draws its tune menu at left:-56px, outside the canvas. Without this gutter the
                overflow:auto clips it, and a left overflow can never be scrolled back into view. */}
            <Box
                sx={{
                    height: 'calc(100vh - 49px)',
                    overflow: 'auto',
                    minWidth: 370,
                    paddingX: selectedMainTab === 'editor' ? `${TUNE_MENU_GUTTER}px` : 0,
                }}
            >
                {renderMainPanel()}
            </Box>
        </>
    );
}
