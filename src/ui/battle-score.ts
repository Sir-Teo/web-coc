import score from '../../reference/hud/battle-score-19.json' with { type: 'json' };
import { slot } from './map-layout';
import { html, starCountLabel } from './menu-controls';
import { battleStarMilestones } from './rea-helpers';
import type { Battle, GameModel } from '../game/model';

export function scoreGoals(battle: Battle) {
  const { half, townHall, full } = battleStarMilestones(battle);
  const chip = (key: string, label: string, earned: boolean) => {
    const status = earned ? 'earned' : 'not earned';
    return `<span class="result-milestone${earned ? ' earned' : ''}" data-milestone="${key}" role="img" aria-label="${label} star ${status}">${earned ? '✓ ' : ''}${label}</span>`;
  };
  const goals =
    chip('half', '50%', half) + chip('th', 'Town Hall', townHall) + chip('full', '100%', full);
  return `<div class="result-milestones">${goals}</div>`;
}

// A seek can swap the first star from Town Hall to 50% without changing the count.
function objectiveKey(b: Battle) {
  return String(b.stars * 3 + Number(b.destruction >= 50) + Number(b.destruction >= 100));
}

function objectiveDescription(b: Battle) {
  const { half, townHall, full } = battleStarMilestones(b);
  const status = (earned: boolean) => earned ? 'earned' : 'not earned';
  return `50% star ${status(half)}, Town Hall star ${status(townHall)}, 100% star ${status(full)}`;
}

const { assets, title, praise, feedback, flash, slots } = score;

function meterLayout(bounds: number[], fields: typeof slots.overall_damage_replay) {
  const { star1, star2, star3, damage_text, TID_OVERALL_DAMAGE } = fields;
  const radius = (star2.x - star1.x) / 2;
  const label = (field: number[], size: number) =>
    `${slot(bounds, field)};font-size:${(100 * size) / (bounds[2] - bounds[0])}cqw`;
  return {
    title: label(TID_OVERALL_DAMAGE.bounds, score.titleSize),
    damage: label(damage_text.bounds, score.valueSize),
    stars: slot(bounds, [star1.x - radius, star1.y - radius, star3.x + radius, star3.y + radius]),
  };
}

const live = meterLayout(score.progressBounds, slots.overall_damage_progress);
const plain = meterLayout(score.panelBounds, slots.overall_damage_replay);
const track = slot(
  score.progressBounds,
  score.trackBounds,
  slots.overall_damage_progress.progress_bar,
);
const barFill = slot(score.trackBounds, score.fillBounds);

// The flash is centered on the clip origin. Its two still frames have
// different crops, so preserve their offsets within the same socket.
const pitch = slots.overall_damage.star2.x - slots.overall_damage.star1.x;
const cell = [-pitch / 2, -pitch / 2, pitch / 2, pitch / 2];
const empty = slot(cell, score.emptyBounds);
const earned = slot(cell, score.earnedBounds);

const duration = (1000 * feedback.frames) / feedback.fps;
const spin = feedback.rotation.map(([frame, angle]) => ({
  offset: frame / feedback.frames,
  transform: `rotate(${angle}deg)`,
}));

function sockets(count: number) {
  return [0, 1, 2]
    .map(
      (i) =>
        `<span><img alt="" style="${i < count ? earned : empty}" src="/${(i < count ? assets.earned : assets.empty).path}"></span>`,
    )
    .join('');
}

export function battleScore(
  b: Battle,
  fill: string,
  mode: 'scout' | 'progress' | 'replay' = 'progress',
) {
  const compact = mode !== 'progress';
  const layout = compact ? plain : live;
  const bar = compact
    ? ''
    : `<div class="destruction-bar" style="${track}" aria-hidden="true">
    <i id="destruction-fill" style="${barFill};transform:${fill}"></i>
  </div>`;
  return `<div class="destruction" data-score-kind="${mode}">
    <div class="score-plate">
      ${bar}<span style="${layout.title}">${html(title)}</span>
      <div id="battle-stars" style="${layout.stars}" class="battle-stars" role="img" aria-label="${starCountLabel(b.stars)}" data-stars="${b.stars}" data-objectives="${objectiveKey(b)}" aria-description="${objectiveDescription(b)}">${sockets(b.stars)}</div>
      <b id="destruction-value" style="${layout.damage}" role="progressbar" aria-label="Village destruction" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${b.destruction}">${b.destruction}%</b>
    </div>
  </div>`;
}

// Deployment can replace the entire tray on the tick that earns a star.
// Track awards independently of the mounted score panel.
export class BattleFeedback {
  private count = 0;
  private seekRevision = 0;
  private timer?: ReturnType<typeof globalThis.setTimeout>;
  constructor(private readonly box: HTMLElement) {}

  reset(count = 0) {
    this.count = count;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.box.hidden = true;
    this.box.replaceChildren();
    delete this.box.dataset.stars;
  }

  update(stars: HTMLElement, battle: Battle, replay: GameModel['replay'], reduced: boolean) {
    const count = battle.stars;
    // Short seeks can complete between two UI ticks. Multi-tick seeks also
    // suppress the frame on which reconstruction finishes.
    const revision = replay?.seekRevision ?? 0;
    const silent = battle.finished || replay?.seeking || revision !== this.seekRevision;
    this.seekRevision = replay?.seeking ? -1 : revision;
    const previous = this.count;
    this.count = count;
    const objectives = objectiveKey(battle);
    if (stars.dataset.objectives !== objectives) {
      stars.dataset.objectives = objectives;
      stars.setAttribute('aria-description', objectiveDescription(battle));
    }
    if (stars.dataset.stars !== String(count)) {
      stars.dataset.stars = String(count);
      stars.setAttribute('aria-label', starCountLabel(count));
      stars.innerHTML = sockets(count);
    }
    if ((silent || count < previous) && !this.box.hidden) this.reset(count);
    if (silent || count <= previous || count > praise.length) return false;
    this.reset(count);
    const box = this.box;
    box.dataset.stars = String(count);
    box.innerHTML = `<div><img alt="" src="/${assets.feedback.path}"><b>${html(praise[count - 1])}</b></div>`;
    box.hidden = false;
    if (!reduced) {
      const target = stars.children[count - 1] as HTMLElement;
      const star = box.querySelector('img')!;
      const from = star.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const x = to.x + to.width / 2 - from.x - from.width / 2;
      const y = to.y + to.height / 2 - from.y - from.height / 2;
      // The clip supplies the spin. Map the exit to this viewport's socket.
      star.animate(spin, duration);
      box.firstElementChild!.animate(
        [
          { transform: 'scale(.35)', opacity: 0 },
          { transform: 'scale(1)', opacity: 1, offset: 0.12 },
          { transform: 'scale(1)', opacity: 1, offset: 0.66, easing: 'ease-in' },
          { transform: `translate(${x}px,${y}px) scale(${to.width / from.width})`, opacity: 1 },
        ],
        { duration, fill: 'forwards' },
      );
      box.querySelector('b')!.animate(
        [
          { opacity: 1, offset: 0.63 },
          { opacity: 0, offset: 0.7 },
          // Keep the text hidden while the star shrinks into its socket.
          { opacity: 0, offset: 1 },
        ],
        {
          duration,
          fill: 'forwards',
        },
      );
      for (let i = previous; i < count; i++) {
        const slot = stars.children[i] as HTMLElement;
        slot.style.setProperty('--flash-duration', `${(1000 * (flash.frames - 1)) / flash.fps}ms`);
        slot.style.setProperty('--flash-steps', String(flash.frames - 1));
        slot.style.setProperty('--flash-size', `${100 * flash.size / pitch}%`);
        slot.style.setProperty('--glow-size', `${100 * assets.glow.size[1] / pitch}%`);
        slot.classList.add('score-flash');
      }
    }
    this.timer = globalThis.setTimeout(() => this.reset(count), reduced ? 900 : duration);
    return true;
  }
}
