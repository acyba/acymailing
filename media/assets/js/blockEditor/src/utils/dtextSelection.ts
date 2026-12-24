const EVENT_NAME = 'acym:dtext-selected';
let selectedId: string | null = null;
const target = new EventTarget();

export function setSelectedDTextId(id: string | null): void {
  if (id === selectedId) return;
  selectedId = id;
  target.dispatchEvent(new Event(EVENT_NAME));
}

export function getSelectedDTextId(): string | null {
  return selectedId;
}

export function subscribeToDTextSelection(cb: () => void): () => void {
  const listener = () => cb();
  target.addEventListener(EVENT_NAME, listener);
  return () => target.removeEventListener(EVENT_NAME, listener);
}
