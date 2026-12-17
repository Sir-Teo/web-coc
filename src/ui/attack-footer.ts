import { bindRewardTips } from './attack-reward-tips';
import { pct, slot } from './map-layout';
import source from '../../reference/hud/attack-footer-19.json' with { type: 'json' };
import { STAR_BONUS_STARS, TOWN_HALL_BOOST_MULTIPLIER } from '../game/leagues';
import { formatTime, type GameModel } from '../game/model';
import { starBonusProgress } from './achievements-view';
import { button, html, setText } from './menu-controls';

const { assets, labels, states, controls } = source;
const plate = assets.panel.source.bounds;
const width =
  controls.starbonus.x + plate[2] - controls.button_edit_army.x - assets.army.source.bounds[0];
const armyText = slot(assets.army.source.bounds, source.armyText.bounds);
const snackText = slot(assets.snack.source.bounds, source.snackText.bounds);
const strip = source.stars
  .map(
    (point, i) =>
      `<i data-attack-star="${i}" style="${slot(plate, assets.empty.source.bounds, point)}"></i>`,
  )
  .join('');
const info = slot(plate, assets.info.source.bounds, source.info);
const stack = slot(plate, assets.stack.source.bounds, source.stacked);
const multiplier = labels.MULTIPLAYER_STAR_BONUS_BOOST_ACTIVE.replace(
  /<\/?c[0-9A-F]*>/g,
  '',
).replace('<num>', String(TOWN_HALL_BOOST_MULTIPLIER));

export function attackFooter(armyReady: boolean) {
  const army = button(
    'campaign-army',
    `<span style="${armyText}">${html(labels.ARMY_SCREEN_ARMY_BUTTON)}</span>`,
    'attack-army',
    `aria-label="${armyReady ? 'Manage army' : 'Prepare army'}"`,
  );
  const stars = `<span class="attack-bonus-stars" aria-hidden="true">
    <i class="attack-bonus-packs" style="${slot(plate, assets.highlights.source.bounds)}"></i>${strip}
    <b class="attack-bonus-stack" style="${stack}" hidden></b>
    <span class="attack-rewards"></span></span>`;
  const bonus = button(
    'campaign-bonus',
    `<img alt="" src="/${assets.info.path}" style="${info}">
    <span class="attack-bonus-label"></span><span class="attack-bonus-time" style="${slot(plate, states.pending.timer.bounds)}"></span>${stars}`,
    'attack-bonus',
  );
  const snack = button(
    'campaign-snack',
    `<span style="${snackText}">${html(labels.BUTTON_USE)}</span>`,
    'attack-snack',
    'aria-label="Review Star Bonus Snack" hidden',
  );
  return `<footer class="attack-footer" style="--army-width:${pct(assets.army.size[0], width)};--snack-width:${pct(assets.snack.size[0] * source.snack.scale, width)};--star-lift:${pct(source.starLift, assets.earned.size[1])}">
    ${army}<div class="attack-bonus-strip">${bonus}${snack}</div>
  </footer>`;
}

export function patchAttackFooter(root: HTMLElement, m: GameModel) {
  const view = starBonusProgress(m);
  const locked = view.state === 'locked';
  const boosted = view.boostLeft > 0;
  const state = locked
    ? 'locked'
    : boosted
      ? view.waiting
        ? 'multiply_pending'
        : 'multiply'
      : view.waiting
        ? 'pending'
        : 'available';
  const stacked = !locked && !view.waiting ? +view.stacked + Number(!!m.starBonus.extra) : 0;
  const snack = !locked && !!m.magicItemCount('star-snack') && !m.snackActive('star-snack');
  const remaining = !locked && view.waiting ? formatTime(Math.ceil(view.waiting / 1000)) : '';
  const claimed = !!m.starBonus.smallClaimed;
  const key = `${state}|${view.shown}|${stacked}|${snack}|${claimed}|${view.canCollect}`;
  const changed = root.dataset.status !== key;
  if (!changed && root.dataset.remaining === remaining) return;
  const bonus = root.querySelector<HTMLButtonElement>('.attack-bonus')!;
  root.dataset.remaining = remaining;
  setText(bonus.querySelector('.attack-bonus-time'), remaining || (view.canCollect ? 'Ready' : ''));
  const [small, large] = source.tips.milestones;
  const note = locked
    ? 'Open Clan Castle repair'
    : [
        `${view.shown} of ${STAR_BONUS_STARS} Battle and Ladder stars`,
        remaining && `ready in ${remaining}`,
        stacked && `+${stacked} stacked`,
        view.canCollect && 'ready to collect',
        `snack packs at ${small} and ${large} stars`,
        claimed && `${small}-star pack claimed`,
      ]
        .filter(Boolean)
        .join(', ');
  bonus.setAttribute('aria-description', note);
  if (!changed) return;
  if (!root.dataset.status) bindRewardTips(bonus, m);
  root.dataset.status = key;
  const label = locked
    ? labels.STARBONUS_LOCKED_TEXT
    : boosted
      ? multiplier
      : labels.MULTIPLAYER_STAR_BONUS;

  bonus.setAttribute('aria-label', label);

  const text = bonus.querySelector<HTMLElement>('.attack-bonus-label')!;
  if (root.dataset.pose !== state || root.dataset.ready !== String(view.canCollect)) {
    root.dataset.ready = String(view.canCollect);
    root.dataset.pose = state;
    const pose = states[state];
    const field = view.canCollect
      ? states.pending.text_available
      : 'text_locked' in pose
        ? pose.text_locked
        : 'text_available' in pose
          ? pose.text_available
          : pose.text_available_multiply;
    text.style.cssText = slot(plate, field.bounds);
    text.dataset.compact =
      boosted && !locked
        ? `${TOWN_HALL_BOOST_MULTIPLIER}× ${labels.MULTIPLAYER_STAR_BONUS}`
        : label;
    text.dataset.factor = `${TOWN_HALL_BOOST_MULTIPLIER}×`;
    setText(text, label);
  }
  bonus
    .querySelectorAll<HTMLElement>('[data-attack-star]')
    .forEach((el, i) => el.classList.toggle('earned', i < view.shown));
  const extra = bonus.querySelector<HTMLElement>('.attack-bonus-stack')!;
  extra.hidden = !stacked;
  if (stacked) setText(extra, labels.STARBONUS_STACK_ACTIVE.replace('<num>', String(stacked)));
  const use = root.querySelector<HTMLButtonElement>('.attack-snack')!;
  if (!snack && use === document.activeElement) bonus.focus({ preventScroll: true });
  use.hidden = !snack;
}
