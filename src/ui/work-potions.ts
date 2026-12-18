import data from '../../reference/hud/work-potions-19.json';
import { MAGIC_ITEMS } from '../game/magic-items';
import { formatTime, type Building, type GameModel } from '../game/model';
import { selectedItemBuilding } from './building-items';
import { magicBookTargets, bookFinishAt } from './magic-inventory';
import { button, html, setText } from './menu-controls';

export type WorkBoost = keyof typeof data.effects;
export interface PotionReview {
  boost: WorkBoost;
  jobs: string[];
  held: number;
  building?: Building;
  until: number;
}

function work(m: GameModel, boost: WorkBoost) {
  return magicBookTargets(m).filter(({ target }) => {
    if (boost === 'laboratory') return 'research' in target;
    if (boost === 'pets') return 'pet' in target;
    return 'hero' in target || 'building' in target;
  });
}

export function reviewPotion(
  m: GameModel,
  boost: WorkBoost,
  targets = work(m, boost),
): PotionReview | undefined {
  if (!Object.hasOwn(data.effects, boost)) return;
  const { item } = data.effects[boost];
  if (m.potionUseIssue(item)) return;
  const jobs = targets.map((j) => j.key).sort();
  if (!jobs.length) return;
  return { boost, jobs, held: m.magicItemCount(item), until: m.state.boosts?.[boost]?.end ?? 0 };
}

// An earlier deadline from progress is normal. A different job or another
// potion used while this window was open requires a new review.
export function potionCurrent(m: GameModel, review: PotionReview, targets = work(m, review.boost)) {
  const { building } = review;
  if (building && selectedItemBuilding(m, data.effects[review.boost].item, building.id) !== building) return false;
  const next = reviewPotion(m, review.boost, targets);
  return (
    !!next &&
    next.held === review.held &&
    next.until === review.until &&
    next.jobs.length === review.jobs.length &&
    next.jobs.every((key, i) => key === review.jobs[i])
  );
}

export function potionPreview(m: GameModel, boost: WorkBoost, targets = work(m, boost)) {
  const remaining = m.boostLeft(boost);
  const extended = remaining + data.effects[boost].seconds;
  return targets.map((job) => ({
    name: job.name,
    before: bookFinishAt(m, job, remaining),
    after: bookFinishAt(m, job, extended),
  }));
}

function potionIcon(boost: WorkBoost) {
  const item = MAGIC_ITEMS[data.effects[boost].item];
  return `<img src="/${item.icon!.path}" alt="" draggable="false">`;
}

export function queuePotion(m: GameModel, boost: WorkBoost, busy: boolean, estimate = '') {
  if (!busy) {
    const left = m.boostLeft(boost);
    if (!left) return '';
    const { item, multiplier } = data.effects[boost];
    return `<div class="queue-potion idle">${potionIcon(boost)}
      <span>${html(MAGIC_ITEMS[item].name)} · ${multiplier}×</span>
      <strong data-boost-end="${m.state.boosts![boost]!.end}">${formatTime(left)}</strong>
    </div>`;
  }
  const control = potionControl(m, boost);
  if (!control) return '';
  const name = MAGIC_ITEMS[data.effects[boost].item].name;
  return `<div class="queue-potion"><span>${html(name)}${estimate}</span>${control}</div>`;
}

export function potionControl(m: GameModel, boost: WorkBoost) {
  const { item, multiplier } = data.effects[boost];
  const held = m.magicItemCount(item);
  const active = m.boostLeft(boost);
  if (!held && !active) return '';
  const name = html(MAGIC_ITEMS[item].name);
  const expiry = m.state.boosts?.[boost]?.end;
  return button(
    `work-potion:${boost}`,
    `<span class="potion-bottle">${potionIcon(boost)}${held ? `<small>${held}</small>` : ''}</span><span><b>${multiplier}×</b>${active ? `<strong data-boost-end="${expiry}">${formatTime(active)}</strong>` : ''}</span>`,
    'potion-control',
    `data-work-boost="${boost}" title="${name}" aria-label="${name}, ${held} held, ${multiplier} times speed" ${held ? 'aria-haspopup="dialog"' : 'disabled'}`,
  );
}

export function potionDialog(review: PotionReview) {
  const { boost, held } = review;
  const { title, prompt, item, seconds, multiplier } = data.effects[boost];
  const text = prompt
    .replace('<multiplier>', String(multiplier))
    .replace('<time>', formatTime(seconds));
  const name = html(MAGIC_ITEMS[item].name);
  const confirm = button(
    'confirm-work-potion',
    `${potionIcon(boost)}<span>${data.use} 1<small>${held} held</small></span>`,
    'potion-control',
    `aria-label="Use one ${name}" disabled`,
  );
  return {
    title,
    confirm,
    body: `<div class="modal-body potion-review">
    <p>${html(text)}</p>
    <div class="potion-outcome"><b data-potion-effect></b><span data-potion-estimate></span></div>
    ${confirm}
    </div>`,
  };
}

export function updatePotionDialog(root: HTMLElement, m: GameModel, review: PotionReview) {
  const confirm = root.querySelector<HTMLButtonElement>('[data-action="confirm-work-potion"]');
  if (!confirm) return;
  const targets = work(m, review.boost);
  const valid = potionCurrent(m, review, targets);
  const focused = document.activeElement === confirm;
  if (confirm.disabled === valid) confirm.disabled = !valid;
  const title = root.querySelector('[data-potion-effect]');
  const estimate = root.querySelector('[data-potion-estimate]');
  if (!valid) {
    setText(title, 'The work or inventory has changed.');
    setText(estimate, 'Close and review again. No potion used.');
    if (focused) root.querySelector<HTMLElement>('.close-btn')?.focus();
    return;
  }
  const { boost } = review;
  const { item, seconds } = data.effects[boost];
  const left = m.boostLeft(boost);
  setText(
    title,
    MAGIC_ITEMS[item].name + (left ? ' · Extend to ' + formatTime(seconds + left) : ''),
  );
  const jobs = potionPreview(m, boost, targets);
  const saved = jobs.reduce((sum, job) => sum + job.before - job.after, 0);
  const first = jobs[0];
  const time = (end: number) => formatTime(Math.ceil((end - m.clock) / 1000));
  setText(
    estimate,
    saved <= 0
      ? 'Current boost covers all active work.'
      : jobs.length === 1
        ? `${first.name} · ${time(first.before)} → ${time(first.after)}`
        : `${jobs.length} jobs · ${formatTime(saved / 1000)} total work saved`,
  );
}
