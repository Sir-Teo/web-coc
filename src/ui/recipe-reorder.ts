/** The handle owns the gesture so vertical swipes on a recipe can still scroll the list. */
export function bindRecipeReorder(root: HTMLElement, signal: AbortSignal, move: (from: number, to: number) => void) {
  let press: { pointer: number; row: HTMLElement; handle: HTMLElement; list: HTMLElement; x: number; y: number; startY: number; target?: HTMLElement; dragging: boolean } | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let frame = 0;
  const stop = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (!press) return;
    press.row.classList.remove('recipe-lifted');
    press.target?.classList.remove('recipe-drop');
    if (press.handle.hasPointerCapture(press.pointer)) press.handle.releasePointerCapture(press.pointer);
    press = undefined;
  };
  function track() {
    if (!press?.dragging || !press.handle.isConnected) return stop();
    const { list, x, y } = press;
    const area = list.getBoundingClientRect();
    if (x >= area.left && x <= area.right && y >= area.top && y <= area.bottom) {
      if (y < area.top + 25) list.scrollTop -= 5;
      else if (y > area.bottom - 25) list.scrollTop += 5;
    }
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-preset-slot]');
    press.target?.classList.remove('recipe-drop');
    press.target = row && list.contains(row) ? row : undefined;
    if (press.target !== press.row) press.target?.classList.add('recipe-drop');
    frame = requestAnimationFrame(track);
  }
  root.addEventListener('pointerdown', event => {
    const handle = (event.target as Element).closest<HTMLElement>('.recipe-grip');
    const row = handle?.closest<HTMLElement>('[data-preset-slot]');
    const list = row?.closest<HTMLElement>('.preset-body');
    if (!event.isPrimary || event.button !== 0 || !handle || !row || !list) return;
    stop();
    press = { pointer: event.pointerId, row, handle, list, x: event.clientX, y: event.clientY, startY: event.clientY, dragging: false };
    handle.setPointerCapture(event.pointerId);
    timer = setTimeout(() => {
      if (!press) return;
      press.dragging = true;
      row.classList.add('recipe-lifted');
      track();
    }, 400);
  }, { signal });
  root.addEventListener('pointermove', event => {
    if (press?.pointer !== event.pointerId) return;
    if (!press.dragging && Math.abs(event.clientY - press.startY) > 8) return stop();
    press.x = event.clientX;
    press.y = event.clientY;
  }, { signal });
  root.addEventListener('pointerup', event => {
    if (press?.pointer !== event.pointerId) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-preset-slot]');
    const source = press.row;
    const valid = press.dragging && target && press.list.contains(target);
    stop();
    if (valid) move(Number(source.dataset.presetSlot), Number(target!.dataset.presetSlot));
  }, { signal });
  root.addEventListener('pointercancel', stop, { signal });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && press) { event.preventDefault(); event.stopPropagation(); stop(); return; }
    const row = (event.target as Element).closest('.recipe-grip')?.closest<HTMLElement>('[data-preset-slot]');
    if (!row || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    const from = Number(row.dataset.presetSlot);
    move(from, from + (event.key === 'ArrowUp' ? -1 : 1));
  }, { signal });
  window.addEventListener('blur', stop, { signal });
  signal.addEventListener('abort', stop, { once: true });
}
