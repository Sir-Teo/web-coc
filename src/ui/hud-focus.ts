/**
 * A focused control, identified in a way that survives an innerHTML rebuild:
 * by id, or by its data-action plus its position among controls sharing it
 * (the Army drawer and quest list repeat the same action several times).
 */
export type FocusMark = {
  id?: string;
  action?: string;
  index: number;
  selection?: [number, number, 'forward' | 'backward' | 'none'];
};
function matchingControls(action: string) {
  return document.querySelectorAll<HTMLElement>(`[data-action="${CSS.escape(action)}"]`);
}

export function focusMark(el: Element | null): FocusMark | null {
  if (!(el instanceof HTMLElement) || el === document.body) return null;
  let selection: FocusMark['selection'];
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    try {
      if (el.selectionStart !== null && el.selectionEnd !== null)
        selection = [el.selectionStart, el.selectionEnd, el.selectionDirection ?? 'none'];
    } catch {
      /* Range and other inputs have no caret. */
    }
  }
  if (el.id) return { id: el.id, index: 0, selection };
  const action = el.dataset.action;
  if (!action) return null;
  const same = Array.from(matchingControls(action));
  return { action, index: Math.max(0, same.indexOf(el)), selection };
}
export function restoreFocusMark(mark: FocusMark | null) {
  if (!mark) return;
  let el: HTMLElement | undefined;
  if (mark.id) el = document.getElementById(mark.id) ?? undefined;
  else if (mark.action) {
    const same = matchingControls(mark.action);
    el = same[mark.index] ?? same[0];
  }
  if (!el || el === document.activeElement) return;
  el.focus({ preventScroll: true });
  if (mark.selection && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement))
    try {
      el.setSelectionRange(...mark.selection);
    } catch {
      /* Not a text control. */
    }
}
