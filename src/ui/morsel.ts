import { MORSEL, MORSEL_RULES as rules } from '../game/magic-items';
import { formatTime, type GameModel } from '../game/model';
import { button, html, setText } from './menu-controls';

function activationTime(m: GameModel) {
  const end = m.state.morsels?.autoAt[0];
  return end ? `Automatic activation in ${formatTime(Math.max(0, end - m.clock) / 1000)}` : '';
}

export function morselControls(m: GameModel, review = false) {
  const remaining = m.morselBattles;
  const active = remaining
    ? `<strong>${remaining} boosted ${remaining === 1 ? 'battle' : 'battles'} left</strong>`
    : '';
  const note = activationTime(m);
  const use = review
    ? `<strong>${html(rules.confirmation)}</strong>
      ${m.boostLeft('heroes') ? `<p>${html(rules.overlap)}</p>` : ''}
      ${button('morsel-cancel', 'Cancel', 'game-btn stone')}
      ${button('morsel-use', `Use for ${rules.battles} battles`)}`
    : !remaining && m.magicItemCount(MORSEL)
      ? button('morsel-review', 'Use Mighty Morsel')
      : '';
  return `<div class="inventory-use" data-morsel>${active}${note ? `<small data-morsel-time>${note}</small>` : ''}${use}</div>`;
}

export function updateMorsel(root: HTMLElement, m: GameModel) {
  const timer = root.querySelector('[data-morsel-time]');
  if (timer) setText(timer, activationTime(m));
}

export function reviewMorsel(root: HTMLElement, m: GameModel, review: boolean) {
  const controls = root.querySelector<HTMLElement>('[data-morsel]');
  if (!controls || m.morselBattles || !m.magicItemCount(MORSEL)) return;
  controls.outerHTML = morselControls(m, review);
  root.querySelector<HTMLElement>('[data-morsel] button')?.focus();
}
