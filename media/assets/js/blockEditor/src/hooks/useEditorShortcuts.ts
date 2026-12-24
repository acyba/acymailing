import { useEffect } from 'react';

import { getDocument, redo, undo, useSelectedBlockId, useSelectedMainTab } from '../documents/editor/EditorContext';
import { copySelectedBlock, deleteBlock, pasteBlockAfter } from '../documents/blocks/helpers/block-wrappers/TuneMenu';

/**
 * `composedPath()` is what gives us the real event target inside a Shadow DOM
 * (a window-level listener sees the shadow host as `e.target`). We walk the
 * composed path looking for an editable surface: a form input, or with
 * `withText` the contentEditable of a Text / Heading block.
 */
function isInsideEditable(e: KeyboardEvent, withText: boolean): boolean {
  const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
  for (const node of path) {
    if (!(node instanceof HTMLElement)) continue;
    if (withText && node.isContentEditable) return true;
    const tag = node.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  }
  return false;
}

// closeEditor() only hides the container, React stays mounted: the shortcuts must not act on the host page
export function isEditorOpen(): boolean {
  const container = window.document.getElementById('acym_editor_container');
  return !!container && container.style.display !== 'none';
}

/**
 * Registers the global editor keyboard shortcuts:
 *   - Cmd/Ctrl+Z         → undo
 *   - Cmd/Ctrl+Shift+Z   → redo
 *   - Cmd/Ctrl+Y         → redo (Windows-style alias)
 *   - Cmd/Ctrl+C / +V    → copy / paste the selected block (editor tab only)
 *   - Delete / Backspace → delete the selected block (editor tab only)
 *
 * Bypassed when focus is in a form input so its native undo keeps working.
 * In a Text / Heading the typing is in the editor history (one step per burst),
 * so undo / redo go through it too; only Delete / Backspace stay native there.
 * Cmd/Ctrl+S lives in SaveButton, which owns the save and its feedback.
 */
export default function useEditorShortcuts() {
  const selectedBlockId = useSelectedBlockId();
  const selectedMainTab = useSelectedMainTab();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!isEditorOpen()) return;

      const mod = e.metaKey || e.ctrlKey;
      if (isInsideEditable(e, !mod)) return;
      if (!mod) {
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedBlockId && selectedMainTab === 'editor') {
          e.preventDefault();
          deleteBlock(getDocument(), selectedBlockId);
        }
        return;
      }

      const key = e.key.toLowerCase();

      if ((key === 'c' || key === 'v') && selectedBlockId && selectedMainTab === 'editor') {
        // Inside a text, copy and paste stay the browser's
        if (isInsideEditable(e, true)) return;
        e.preventDefault();
        if (key === 'c') copySelectedBlock(getDocument(), selectedBlockId);
        else pasteBlockAfter(getDocument(), selectedBlockId);
        return;
      }

      const isUndo = key === 'z' && !e.shiftKey;
      const isRedo = (key === 'z' && e.shiftKey) || key === 'y';
      if (!isUndo && !isRedo) return;

      e.preventDefault();
      if (isUndo) undo();
      else redo();
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedBlockId, selectedMainTab]);
}
