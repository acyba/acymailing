let activeEditable: HTMLElement | null = null;
let savedRange: Range | null = null;

export function setActiveEditable(editable: HTMLElement) {
  activeEditable = editable;
}

export function getActiveEditable(): HTMLElement | null {
  return activeEditable;
}

export function getEditableSelection(): Selection | null {
  const root = activeEditable?.getRootNode();
  if (root instanceof ShadowRoot) {
    const shadowGetSelection = (root as ShadowRoot & { getSelection?: () => Selection | null }).getSelection;
    if (typeof shadowGetSelection === 'function') {
      return shadowGetSelection.call(root);
    }
  }
  return window.getSelection();
}

// Save before any sidebar control interaction that causes the editable to blur.
export function saveSelection(): void {
  const sel = getEditableSelection();
  if (sel && sel.rangeCount > 0 && activeEditable) {
    const range = sel.getRangeAt(0);
    if (activeEditable.contains(range.commonAncestorContainer)) {
      savedRange = range.cloneRange();
    }
  }
}

export function restoreSelection(): boolean {
  if (!savedRange || !activeEditable) return false;

  activeEditable.focus();
  const sel = getEditableSelection();
  if (sel) {
    sel.removeAllRanges();
    sel.addRange(savedRange);
    return true;
  }
  return false;
}

export function clearSavedSelection(): void {
  savedRange = null;
}

export function hasSavedRange(): boolean {
  return savedRange !== null;
}

export function hasSavedSelection(): boolean {
  return savedRange !== null && !savedRange.collapsed;
}
