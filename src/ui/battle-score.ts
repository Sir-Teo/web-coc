import { assets, title, praise, feedback, flash } from '../../reference/hud/battle-score-19.json';
import { html, starCountLabel } from './menu-controls';
import { battleStarMilestones } from './rea-helpers';
import type { Battle, GameModel } from '../game/model';

export function scoreGoals(battle: Battle, result = false) {
  const { half, townHall, full } = battleStarMilestones(battle);
  const chip = (key: string, label: string, earned: boolean) => {
    const status = earned ? 'earned' : 'not earned';
    return `<span class="${result ? 'result-milestone' : 'milestone-chip'}${earned ? ' earned' : ''}" data-milestone="${key}" role="img" aria-label="${label} star ${status}">${earned ? '✓ ' : ''}${label}</span>`;
  };
  const goals =
    chip('half', '50%', half) + chip('th', 'Town Hall', townHall) + chip('full', '100%', full);
  return result ? `<div class="result-milestones">${goals}</div>` : goals;
}

const duration = (1000 * feedback.frames) / feedback.fps;
const spin = feedback.rotation.map(([frame, angle]) => ({
  offset: frame / feedback.frames,
  transform: `rotate(${angle}deg)`,
}));

function sockets(count: number) {
  return [0, 1, 2]
    .map(
      (i) => `<span><img alt="" src="/${(i < count ? assets.earned : assets.empty).path}"></span>`,
    )
    .join('');
}

export function battleScore(
  b: Battle,
  fill: string,
  mode: 'scout' | 'progress' | 'replay' = 'progress',
) {
  const compact = mode !== 'progress';
  const bar = compact
    ? ''
    : `<div class="destruction-bar" aria-hidden="true">
    <i id="destruction-fill" style="transform:${fill}"></i>
  </div>`;
  return `<div class="destruction" data-score-kind="${mode}">
    <div class="score-plate">
      ${bar}<span>${html(title)}</span>
      <div id="battle-stars" class="battle-stars" role="img" aria-label="${starCountLabel(b.stars)}" data-stars="${b.stars}">${sockets(b.stars)}</div>
      <b id="destruction-value" role="progressbar" aria-label="Village destruction" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${b.destruction}">${b.destruction}%</b>
    </div>
    ${compact ? '' : `<small class="destruction-milestones">${scoreGoals(b)}</small>`}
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
        slot.classList.add('score-flash');
      }
    }
    this.timer = globalThis.setTimeout(() => this.reset(count), reduced ? 900 : duration);
    return true;
  }
}
