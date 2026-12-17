import profile from '../../reference/achievements/ui-19.json';
import type { GameModel } from '../game/model';
import { html } from './menu-controls';

type Entry = GameModel['achievements'][number];
type Notice = { id: string; tier: number; title: string };
const { frames, fps, offsets, hold } = profile.slider;
const duration = (frames / fps) * 1000;
// The slider comes in from the right, overshoots briefly, then rests while the stars land.
const motion = Object.entries(offsets).map(([frame, x]) => ({
  offset: Number(frame) / (frames - 1),
  transform: `translateX(${(1 - x / hold.slider.x) * 100}%)`,
}));

/** Track transitions between home renders, including the first render after a raid.
 * Opening a saved village or collecting an already earned tier isn't a new achievement. */
export class AchievementNotice {
  private village?: GameModel['state'];
  private previous: Entry[] = [];
  private pending: Notice[] = [];
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private readonly element: HTMLElement) {}

  observe(model: GameModel, entries: Entry[], reviewing: boolean, unobstructed: boolean) {
    const initial = model.state !== this.village;
    if (initial || reviewing || !model.state.tutorial) this.clear();
    else {
      // The model's collection is always in catalog order, unlike the sorted profile.
      entries.forEach(({ def, ready, claimed }, i) => {
        const before = this.previous[i];
        if (ready && !before.ready && before.claimed === claimed) {
          this.pending.push({ id: def.id, title: def.title, tier: claimed + 1 });
        }
      });
      if (unobstructed) this.showNext();
      else this.dismiss();
    }
    this.previous = entries;
    this.village = model.state;
  }

  private showNext() {
    if (this.timer !== undefined) return;
    const entry = this.pending.shift();
    if (!entry) return;
    const { title, tier, id } = entry;
    this.element.innerHTML = `<div class="achievement-slider" data-award-notice="${id}">
      <b>${html(title)}</b><span class="visually-hidden">Tier ${tier} ready to claim</span>
      ${Array.from({ length: tier }, () => '<i aria-hidden="true"></i>').join('')}
    </div>`;
    const slider = this.element.firstElementChild!;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      slider.animate(motion, { duration, fill: 'both' });
      slider.querySelectorAll('i').forEach((star, index) => {
        star.animate(
          [
            { transform: 'translateY(-500%) scale(1.25)' },
            { transform: 'translateY(0) scale(1.2)', offset: 0.55 },
            { transform: 'none' },
          ],
          { delay: ((19 + index * 4) * 1000) / fps, duration: (12 * 1000) / fps, fill: 'both' },
        );
      });
    }
    this.timer = setTimeout(() => {
      this.dismiss();
      this.showNext();
    }, duration);
  }

  dismiss() {
    if (this.timer === undefined) return;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.element.replaceChildren();
  }

  clear() {
    this.dismiss();
    this.pending.length = 0;
  }
}
