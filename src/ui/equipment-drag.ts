import { validItem } from '../game/native-hero-data';

/** Only a drag from an owned item onto one of the selected hero's slots
 * assigns it. A tap still goes through normal item navigation. */
export function bindEquipmentDrag(
  root: HTMLElement,
  signal: AbortSignal,
  drop: (slug: string, slot: number) => void,
) {
  let cancel: (() => void) | undefined;
  root.addEventListener(
    'pointerdown',
    (start) => {
      if (!start.isPrimary || start.button !== 0 || !(start.target instanceof Element)) return;
      const card = start.target.closest<HTMLElement>('[data-equipment-drag]');
      const slug = card?.dataset.equipmentDrag;
      if (!card || !validItem(slug)) return;
      // Touch scrolling remains available from the captions and spaces between icons.
      if (start.pointerType === 'touch' && !start.target.closest('.equipment-face')) return;
      const image = card.querySelector('img');
      if (!image) return;
      cancel?.();
      const pointer = start.pointerId;
      const drag = new AbortController();
      const options = { signal: drag.signal };
      let ghost: HTMLImageElement | undefined;
      let target: HTMLElement | null = null;
      const slotAt = (event: PointerEvent) => {
        const slot = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('.equipment-slots [data-equipment-slot]');
        return slot && root.contains(slot) ? slot : null;
      };
      const finish = () => {
        drag.abort();
        ghost?.remove();
        target?.classList.remove('drop-target');
        card.classList.remove('dragging-item');
        if (root.hasPointerCapture(pointer)) root.releasePointerCapture(pointer);
        cancel = undefined;
      };
      cancel = finish;
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerId !== pointer) return;
          if (!card.isConnected) return finish();
          if (!ghost) {
            if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 8)
              return;
            // Route the release to the panel so a drag cannot also tap the tile.
            root.setPointerCapture(pointer);
            card.classList.add('dragging-item');
            ghost = image.cloneNode(false) as HTMLImageElement;
            ghost.className = 'equipment-drag-icon';
            document.body.append(ghost);
          }
          ghost.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
          const next = slotAt(event);
          if (next !== target) {
            target?.classList.remove('drop-target');
            target = next;
            target?.classList.add('drop-target');
          }
        },
        options,
      );
      window.addEventListener(
        'pointerup',
        (event) => {
          if (event.pointerId !== pointer) return;
          const slot = ghost && card.isConnected ? slotAt(event) : null;
          finish();
          if (slot) drop(slug, Number(slot.dataset.equipmentSlot));
        },
        options,
      );
      window.addEventListener(
        'pointercancel',
        (event) => {
          if (event.pointerId === pointer) finish();
        },
        options,
      );
      window.addEventListener('blur', finish, options);
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Escape' && ghost) {
            event.preventDefault();
            event.stopPropagation();
            finish();
          }
        },
        { ...options, capture: true },
      );
    },
    { signal },
  );
  signal.addEventListener('abort', () => cancel?.(), { once: true });
}
