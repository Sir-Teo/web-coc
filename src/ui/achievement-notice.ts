import profile from '../../reference/achievements/ui-19.json';
import type { GameModel } from '../game/model';
import { html } from './menu-controls';

type Entry = GameModel['achievements'][number];
type Notice = { id: string; tier: number; title: string };
const { frames, fps, offsets, hold, stars, shine, fontSize, color } = profile.slider;
const duration = (frames / fps) * 1000;
// The slider comes in from the right, overshoots briefly, then rests while the stars land.
const timing: KeyframeAnimationOptions = { duration, fill: 'both' };
const motion = Object.entries(offsets).map(([frame, x]) => ({
  offset: Number(frame) / frames,
  transform: `translateX(${(1 - x / hold.slider.x) * 100}%)`,
}));

// Normalize to each star's resting box. The same motion then follows the
// scaled notice and the compact row without measuring either on screen.
const slots = [hold.star_1, hold.star_2, hold.star_3];
const faces = [profile.assets.outer, profile.assets.center, profile.assets.right];
function animateNotice(slider: Element) {
  slider.animate([...motion, { ...motion[motion.length - 1], offset: 1 }], timing);
  slider.querySelectorAll('i').forEach((star, i) => {
    const [width, height] = faces[i].size;
    const rest = slots[i];
    const poses = stars[i].map(([frame, x, y, a, b, opacity]) => {
      const dx = (100 * (x + hold.slider.x - rest.x)) / (width * 0.8);
      const dy = (100 * (y + hold.slider.y - rest.y)) / (height * 0.8);
      return {
        offset: frame / frames,
        transform: `translate(${dx}%,${dy}%) matrix(${a / 0.8},${b / 0.8},${-b / 0.8},${a / 0.8},0,0)`,
        opacity,
      };
    });
    star.animate(
      [{ ...poses[0], offset: 0, opacity: 0 }, ...poses, { ...poses[poses.length - 1], offset: 1 }],
      timing,
    );
  });
  slider
    .querySelector('.award-shine')
    ?.animate(
      [
        { offset: 0, opacity: 0 },
        { offset: (shine[0][0] - 1) / frames, opacity: 0 },
        ...shine.map(([frame, opacity]) => ({ offset: frame / frames, opacity })),
        { offset: (shine[shine.length - 1][0] + 1) / frames, opacity: 0 },
        { offset: 1, opacity: 0 },
      ],
      timing,
    );
}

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
      if (unobstructed) this.showNext(model);
      else this.dismiss();
    }
    this.previous = entries;
    // Skipping the opening can install a populated starter on the same save
    // object. Treat its existing awards like those of a newly loaded village.
    this.village = model.state.tutorial ? model.state : undefined;
  }

  private showNext(model: GameModel) {
    if (this.timer !== undefined) return;
    const entry = this.pending.shift();
    if (!entry) return;
    const { title, tier, id } = entry;
    this.element.innerHTML = `<div class="achievement-slider" data-award-notice="${id}">
      <b style="--title-size:${(100 * fontSize) / -hold.slider.x}cqi;--title-color:${color}">${html(title)}</b><span class="visually-hidden">Tier ${tier} ready to claim</span>
      ${Array.from({ length: tier }, () => '<i aria-hidden="true"></i>').join('')}
      ${tier === 3 && !model.reducedMotion ? '<span class="award-shine" aria-hidden="true"></span>' : ''}
    </div>`;
    if (!model.reducedMotion) animateNotice(this.element.firstElementChild!);
    this.timer = setTimeout(() => {
      this.dismiss();
      this.showNext(model);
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
