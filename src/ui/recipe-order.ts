import army from '../../reference/hud/army-19.json';
import { button, html } from './menu-controls';

export function recipeHandle(slot: number) {
  return button(
    `recipe-order:${slot}`,
    `<img src="/${army.assets.reorder.path}" alt="" draggable="false">`,
    'recipe-handle',
    `data-reorder="${slot}" aria-label="Move recipe in slot ${slot + 1}" aria-expanded="false" aria-controls="order-${slot}" title="${html(army.recipe.hint)}"`,
  );
}

export function recipeDestinations(slot: number) {
  const choices = [0, 1, 2]
    .filter((i) => i !== slot)
    .map((i) =>
      button(
        `recipe-move:${slot},${i}`,
        `Move to ${i + 1}`,
        'game-btn stone',
        `aria-label="Move recipe to slot ${i + 1}"`,
      ),
    );
  return `<div hidden class="recipe-destinations" id="order-${slot}">${choices.join('')}</div>`;
}

export function toggleRecipeDestinations(root: HTMLElement, slot: number) {
  const choices = root.querySelector<HTMLElement>(`#order-${slot}`);
  const handle = root.querySelector<HTMLButtonElement>(`[data-reorder="${slot}"]`);
  if (!handle || !choices) return;
  choices.hidden = !choices.hidden;
  handle.setAttribute('aria-expanded', String(!choices.hidden));
  if (!choices.hidden) choices.querySelector('button')?.focus();
}

/** The fixed slot row remains reachable when the adjacent card is offscreen.
 * Leave scrolling and horizontal composition swipes alone outside the handle. */
export function bindRecipeOrder(
  root: HTMLElement,
  signal: AbortSignal,
  move: (from: number, to: number) => void,
) {
  root.addEventListener(
    'pointerdown',
    (start) => {
      if (!start.isPrimary || start.button !== 0 || !(start.target instanceof Element)) return;
      const handle = start.target.closest<HTMLElement>('[data-reorder]');
      const panel = handle?.closest<HTMLElement>('[data-panel="army-presets"]');
      if (!panel || !handle) return;
      const from = Number(handle.dataset.reorder);
      const pointer = start.pointerId;
      const session = new AbortController();
      const options = { signal: session.signal };
      let active = false;
      let target: HTMLElement | undefined;
      const destination = (e: PointerEvent) => {
        const hit = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>('[data-recipe-position]');
        if (hit && panel.contains(hit) && Number(hit.dataset.recipePosition) !== from) return hit;
      };
      const stop = () => {
        clearTimeout(timer);
        session.abort();
        signal.removeEventListener('abort', stop);
        target?.classList.remove('recipe-drop');
        panel.classList.remove('recipe-dragging');
        handle.classList.remove('recipe-picked');
        if (root.hasPointerCapture(pointer)) root.releasePointerCapture(pointer);
      };
      const timer = window.setTimeout(() => {
        if (!handle.isConnected) return stop();
        active = true;
        root.setPointerCapture(pointer);
        panel.classList.add('recipe-dragging');
        handle.classList.add('recipe-picked');
      }, 360);
      window.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerId !== pointer) return;
          if (!handle.isConnected) return stop();
          if (!active) {
            if (Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 9) stop();
            return;
          }
          const next = destination(e);
          if (target !== next) {
            target?.classList.remove('recipe-drop');
            target = next;
            target?.classList.add('recipe-drop');
          }
        },
        options,
      );
      window.addEventListener(
        'pointerup',
        (e) => {
          if (e.pointerId !== pointer) return;
          const drop = active && handle.isConnected ? destination(e) : undefined;
          stop();
          if (drop) move(from, Number(drop.dataset.recipePosition));
        },
        options,
      );
      window.addEventListener(
        'pointercancel',
        (e) => {
          if (e.pointerId === pointer) stop();
        },
        options,
      );
      window.addEventListener('blur', stop, options);
      window.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            stop();
          }
        },
        { ...options, capture: true },
      );
      signal.addEventListener('abort', stop, { once: true });
    },
    { signal },
  );
}
