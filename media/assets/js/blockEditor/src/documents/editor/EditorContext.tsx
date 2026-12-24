import { create } from 'zustand';
import getConfiguration from '../../getConfiguration';
import { TEditorConfiguration } from './core';
import { TGlobalStyles, TElementType, TElementStyle, DEFAULT_GLOBAL_STYLES, parseSettingsFromWysid } from './globalStylesTypes';

// History tracks only authored content (document + globalStyles); UI state is excluded.
type HistoryEntry = {
  document: TEditorConfiguration;
  globalStyles: TGlobalStyles;
};

const MAX_HISTORY = 30;
// Rapid edits within this window coalesce into a single undo step.
const HISTORY_DEBOUNCE_MS = 300;

type TValue = {
  document: TEditorConfiguration;
  globalStyles: TGlobalStyles;

  selectedBlockId: string | null;
  hoveredBlockId: string | null;
  selectedSidebarTab: 'block-configuration' | 'styles' | 'plugin-configure';
  selectedMainTab: 'editor' | 'preview' | 'json' | 'html';
  selectedScreenSize: 'desktop' | 'mobile';

  inspectorDrawerOpen: boolean;
  inspectorDrawerWidth: number;

  past: HistoryEntry[];
  future: HistoryEntry[];
};

export const INSPECTOR_DRAWER_MIN_WIDTH = 280;
export const INSPECTOR_DRAWER_MAX_WIDTH = 640;
export const INSPECTOR_DRAWER_DEFAULT_WIDTH = 320;
const DRAWER_WIDTH_STORAGE_KEY = 'acym_editor_inspector_width';

function clampDrawerWidth(width: number): number {
  return Math.min(Math.max(Math.round(width), INSPECTOR_DRAWER_MIN_WIDTH), INSPECTOR_DRAWER_MAX_WIDTH);
}

// A per-user convenience, not document state: a blocked or cleared storage just means the default width
function loadDrawerWidth(): number {
  try {
    const stored = Number(window.localStorage.getItem(DRAWER_WIDTH_STORAGE_KEY));
    return stored > 0 ? clampDrawerWidth(stored) : INSPECTOR_DRAWER_DEFAULT_WIDTH;
  } catch {
    return INSPECTOR_DRAWER_DEFAULT_WIDTH;
  }
}

function loadGlobalStyles(): TGlobalStyles {
  const globalDoc = window.document;
  const settingsInput = globalDoc.getElementById('editor_settings') as HTMLInputElement | null;
  const colorsInput = globalDoc.getElementById('main_colors') as HTMLInputElement | null;
  const settingsJson = settingsInput?.value || '';
  const mainColors = colorsInput?.value || '';

  if (settingsJson) {
    return parseSettingsFromWysid(settingsJson, mainColors);
  }
  return { ...DEFAULT_GLOBAL_STYLES };
}

const editorStateStore = create<TValue>(() => ({
  document: getConfiguration(),
  globalStyles: loadGlobalStyles(),
  selectedBlockId: null,
  hoveredBlockId: null,
  selectedSidebarTab: 'styles',
  selectedMainTab: 'editor',
  selectedScreenSize: 'desktop',

  inspectorDrawerOpen: true,
  inspectorDrawerWidth: loadDrawerWidth(),

  past: [],
  future: [],
}));

// The BEFORE state is captured on the first mutating setter call and pushed to
// `past` after HISTORY_DEBOUNCE_MS of inactivity, so slider drags and rapid
// keystrokes coalesce into a single undo step.
let pendingSnapshot: HistoryEntry | null = null;
let pendingGroup: string | undefined;
let historyTimer: ReturnType<typeof setTimeout> | null = null;
// Bumped by undo / redo: the editable a user is typing in only takes outside HTML from them (syncEditableHtml)
let historyMoves = 0;

export function getHistoryMoves(): number {
  return historyMoves;
}

function snapshotCurrent(): HistoryEntry {
  const s = editorStateStore.getState();
  return { document: s.document, globalStyles: s.globalStyles };
}

function sameEntry(a: HistoryEntry, b: HistoryEntry): boolean {
  // Immutable updates → reference equality is sufficient.
  return a.document === b.document && a.globalStyles === b.globalStyles;
}

function commitHistory() {
  historyTimer = null;
  const snap = pendingSnapshot;
  pendingSnapshot = null;
  if (!snap) return;

  const state = editorStateStore.getState();
  const last = state.past[state.past.length - 1];
  if (last && sameEntry(last, snap)) return;

  const next = [...state.past, snap].slice(-MAX_HISTORY);
  editorStateStore.setState({ past: next, future: [] });
}

// Subsequent calls within the debounce window reset the timer but do NOT
// overwrite the pending snapshot — that is what collapses tiny edits into one undo step.
// A call from another group (typing in another block, a sidebar action after typing) closes the pending step first.
function scheduleHistoryCommit(group?: string) {
  if (pendingSnapshot !== null && group !== pendingGroup) {
    flushPendingHistory();
  }
  if (pendingSnapshot === null) {
    pendingSnapshot = snapshotCurrent();
    pendingGroup = group;
  }
  if (historyTimer !== null) clearTimeout(historyTimer);
  historyTimer = setTimeout(commitHistory, HISTORY_DEBOUNCE_MS);
}

function flushPendingHistory() {
  if (historyTimer !== null) {
    clearTimeout(historyTimer);
    commitHistory();
  }
}

function clearHistory() {
  pendingSnapshot = null;
  if (historyTimer !== null) {
    clearTimeout(historyTimer);
    historyTimer = null;
  }
  editorStateStore.setState({ past: [], future: [] });
}

export function getDocument(): TEditorConfiguration {
  return editorStateStore.getState().document;
}

export function useDocument() {
  return editorStateStore((s) => s.document);
}

export function useSelectedBlockId() {
  return editorStateStore((s) => s.selectedBlockId);
}

export function useHoveredBlockId() {
  return editorStateStore((s) => s.hoveredBlockId);
}

// The block the surrounding "+" buttons belong to: the cursor wins over the selection.
export function useActiveBlockId() {
  return editorStateStore((s) => s.hoveredBlockId ?? s.selectedBlockId);
}

export function setHoveredBlockId(hoveredBlockId: TValue['hoveredBlockId']) {
  if (editorStateStore.getState().hoveredBlockId === hoveredBlockId) return;
  editorStateStore.setState({ hoveredBlockId });
}

export function useSelectedScreenSize() {
  return editorStateStore((s) => s.selectedScreenSize);
}

export function useSelectedMainTab() {
  return editorStateStore((s) => s.selectedMainTab);
}

// The inspector configures the selected block: it has nothing to say on the preview, HTML and JSON tabs
export function useInspectorDrawerVisible() {
  return editorStateStore((s) => s.inspectorDrawerOpen && s.selectedMainTab === 'editor');
}

export function setSelectedMainTab(selectedMainTab: TValue['selectedMainTab']) {
  return editorStateStore.setState({ selectedMainTab });
}

export function useSelectedSidebarTab() {
  return editorStateStore((s) => s.selectedSidebarTab);
}

export function useInspectorDrawerOpen() {
  return editorStateStore((s) => s.inspectorDrawerOpen);
}

export function useInspectorDrawerWidth() {
  return editorStateStore((s) => s.inspectorDrawerWidth);
}

export function setInspectorDrawerWidth(width: number) {
  const inspectorDrawerWidth = clampDrawerWidth(width);
  if (editorStateStore.getState().inspectorDrawerWidth === inspectorDrawerWidth) return;

  try {
    window.localStorage.setItem(DRAWER_WIDTH_STORAGE_KEY, String(inspectorDrawerWidth));
  } catch {
    // Private window, blocked storage: the width still applies for this session
  }
  editorStateStore.setState({ inspectorDrawerWidth });
}

export function setSelectedBlockId(selectedBlockId: TValue['selectedBlockId']) {
  let selectedSidebarTab: TValue['selectedSidebarTab'] = selectedBlockId === null ? 'styles' : 'block-configuration';
  const options: Partial<TValue> = {};
  if (selectedBlockId !== null) {
    options.inspectorDrawerOpen = true;
    const doc = editorStateStore.getState().document;
    const block = doc[selectedBlockId];
    // A DynamicContent block opens on its plugin tab: Inspect only shows it its shortcode, read-only.
    if (block?.type === 'DynamicContent') {
      selectedSidebarTab = 'plugin-configure';
    }
  }
  return editorStateStore.setState({
    selectedBlockId,
    selectedSidebarTab,
    ...options,
  });
}

export function setSidebarTab(selectedSidebarTab: TValue['selectedSidebarTab']) {
  return editorStateStore.setState({ selectedSidebarTab });
}

// Another multilingual / A/B version was opened on the host page: its document and styles replace the current
// ones, and the undo history (pending step included) of the previous version must not leak into it.
export function reloadFromHost() {
  clearHistory();
  editorStateStore.setState({
    document: getConfiguration(),
    globalStyles: loadGlobalStyles(),
    selectedBlockId: null,
    selectedSidebarTab: 'styles',
  });
}

// Hard reset: replaces the document AND clears history (JSON / WYSID import, draft restore).
export function resetDocument(document: TValue['document']) {
  clearHistory();
  return editorStateStore.setState({
    document,
    selectedSidebarTab: 'styles',
    selectedBlockId: null,
  });
}

// Wholesale replacement (no merge). Required by deletes and structural mutations
// (move, duplicate) where merging would leak stale ids.
export function replaceDocument(document: TValue['document'], options?: SetDocumentOptions) {
  scheduleHistoryCommit(options?.historyGroup);
  return editorStateStore.setState({ document });
}

type SetDocumentOptions = {
  // Set by Text / Heading on each keystroke (`typing:<blockId>`): a burst of typing in one block is one undo step.
  historyGroup?: string;
};

export function setDocument(document: TValue['document'], options?: SetDocumentOptions) {
  scheduleHistoryCommit(options?.historyGroup);
  const originalDocument = editorStateStore.getState().document;
  return editorStateStore.setState({
    document: {
      ...originalDocument,
      ...document,
    },
  });
}

export function toggleInspectorDrawerOpen() {
  const inspectorDrawerOpen = !editorStateStore.getState().inspectorDrawerOpen;
  return editorStateStore.setState({ inspectorDrawerOpen });
}

export function setSelectedScreenSize(selectedScreenSize: TValue['selectedScreenSize']) {
  return editorStateStore.setState({ selectedScreenSize });
}

export function getGlobalStyles(): TGlobalStyles {
  return editorStateStore.getState().globalStyles;
}

export function useGlobalStyles(): TGlobalStyles {
  return editorStateStore((s) => s.globalStyles);
}

export function setGlobalStyles(globalStyles: TGlobalStyles) {
  scheduleHistoryCommit();
  return editorStateStore.setState({ globalStyles });
}

export function setElementStyle(element: TElementType, style: Partial<TElementStyle>) {
  scheduleHistoryCommit();
  const current = editorStateStore.getState().globalStyles;
  return editorStateStore.setState({
    globalStyles: {
      ...current,
      elements: {
        ...current.elements,
        [element]: {
          ...current.elements[element],
          ...style,
        },
      },
    },
  });
}

export function setGlobalStyleProp<K extends keyof TGlobalStyles>(key: K, value: TGlobalStyles[K]) {
  scheduleHistoryCommit();
  const current = editorStateStore.getState().globalStyles;
  return editorStateStore.setState({
    globalStyles: {
      ...current,
      [key]: value,
    },
  });
}

export function undo() {
  flushPendingHistory();
  const state = editorStateStore.getState();
  if (state.past.length === 0) return;

  const current = snapshotCurrent();
  const previous = state.past[state.past.length - 1];
  historyMoves++;

  editorStateStore.setState({
    document: previous.document,
    globalStyles: previous.globalStyles,
    past: state.past.slice(0, -1),
    future: [current, ...state.future].slice(0, MAX_HISTORY),
  });
}

export function redo() {
  // An edit made since the undo only clears `future` once committed: without the flush, redo would overwrite it
  flushPendingHistory();
  const state = editorStateStore.getState();
  if (state.future.length === 0) return;

  const current = snapshotCurrent();
  const next = state.future[0];
  historyMoves++;

  editorStateStore.setState({
    document: next.document,
    globalStyles: next.globalStyles,
    past: [...state.past, current].slice(-MAX_HISTORY),
    future: state.future.slice(1),
  });
}

export function useCanUndo() {
  return editorStateStore((s) => s.past.length > 0);
}

export function useCanRedo() {
  return editorStateStore((s) => s.future.length > 0);
}
