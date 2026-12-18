import type { Resource } from '../game/data';
import { flight } from '../../reference/hud/collection-19.json';

type Point = { x: number; y: number };
const iconFor = (resource: Resource) =>
  document.querySelector<HTMLElement>(`[data-storage-meter="${resource}"] > .resource-icon`);

/** All producers in a collection pay out synchronously. Share one destination
 * measurement and one arrival pulse per resource, even if the HUD is rebuilt. */
export class ResourceFlights {
  private active = new Map<Animation, HTMLElement | null>();
  private targets = new Map<Resource, Point>();

  get collecting() {
    return this.targets.size > 0;
  }

  emit(from: Point, resource: Resource) {
    let to = this.targets.get(resource);
    const first = !to;
    if (!to) {
      const box = iconFor(resource)?.getBoundingClientRect();
      if (!box?.width || !box.height) return;
      to = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      if (!this.targets.size) queueMicrotask(() => this.targets.clear());
      this.targets.set(resource, to);
    }

    // Keep every producer visible without sending seven overlapping streams
    // to the same icon when collecting a whole village.
    const count = first ? 7 : 2;
    const batch = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const x = from.x + (Math.random() - 0.5) * 30;
      const y = from.y + (Math.random() - 0.5) * 18;
      const token = document.createElement('span');
      token.className = `resource-flight ${resource}`;
      token.setAttribute('aria-hidden', 'true');
      token.style.left = `${x}px`;
      token.style.top = `${y}px`;
      token.style.backgroundPositionX = `${flight.frames[resource].index * 50}%`;
      batch.append(token);
      const dx = to.x - x;
      const dy = to.y - y;
      const midX = dx * 0.45 + (i - (count - 1) / 2) * 14;
      const midY = dy * 0.45 - (34 + (i % 3) * 12);
      const animation = token.animate(
        [
          { transform: 'translate(0, 0) scale(.58)', opacity: 0, offset: 0 },
          {
            transform: `translate(${midX}px, ${midY}px) scale(1)`,
            opacity: 1,
            offset: 0.44,
          },
          { transform: `translate(${dx}px, ${dy}px) scale(.55)`, opacity: 1, offset: 1 },
        ],
        {
          duration: 440 + i * 44,
          delay: i * 36,
          easing: 'cubic-bezier(.45, 0, .82, .55)',
          fill: 'both',
        },
      );
      this.active.set(animation, token);
      const remove = () => {
        token.remove();
        return this.active.delete(animation);
      };
      animation.onfinish = () => {
        if (remove() && first && i === 0) this.pulse(resource);
      };
      animation.oncancel = remove;
    }
    document.body.append(batch);
  }

  private pulse(resource: Resource) {
    const icon = iconFor(resource);
    if (!icon) return;
    const pulse = icon.animate([{ scale: '1' }, { scale: '1.16', offset: 0.36 }, { scale: '1' }], {
      duration: 280,
      easing: 'ease-out',
    });
    this.active.set(pulse, null);
    pulse.onfinish = pulse.oncancel = () => this.active.delete(pulse);
  }

  clear() {
    this.targets.clear();
    for (const [animation, token] of this.active) {
      animation.cancel();
      token?.remove();
    }
    this.active.clear();
  }
}
