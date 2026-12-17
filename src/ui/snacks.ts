import { formatTime as time, type GameModel } from '../game/model';
import { MAGIC_ITEMS } from '../game/magic-items';
import { BAKES, PACKS, SNACKS, type Snack, type SnackDrop } from '../game/snacks';
import { button, html, n, setText } from './menu-controls';
import { resource } from './icons';

export function snackClock(end: number, now: number) {
  return `<span data-snack-timer="${end}">${time((end - now) / 1000)}</span>`;
}

export function patchSnackClocks(root: HTMLElement, m: GameModel) {
  root
    .querySelectorAll<HTMLElement>('[data-snack-timer]')
    .forEach((el) =>
      setText(el, time(Math.max(0, Number(el.dataset.snackTimer) - m.clock) / 1000)),
    );
}

export function snackControls(m: GameModel, kind: Snack) {
  const held = m.magicItemCount(kind);
  const timer = m.state.snacks?.[kind];
  const active = m.snackActive(kind);
  const pending =
    kind === 'castle-slice'
      ? 'Clan reinforcements'
      : kind === 'loot-cart-lolly'
        ? 'Defensive Loot Carts'
        : '';
  const occupied = SNACKS[kind].loot && BAKES.some((k) => m.snackActive(k));
  const note = pending
    ? `${pending} are unavailable here. Uses stay queued.`
    : SNACKS[kind].loot
      ? occupied && !active
        ? 'Finish your current Battle Bake first.'
        : 'Applies to the next Battle or Ladder attack’s victory bonus.'
      : '';
  const state = timer?.uses
    ? `${timer.uses} ${pending ? 'queued' : 'left'}`
    : timer?.end
      ? snackClock(timer.end, m.clock)
      : 'Next Star Bonus ready after collection';
  return `<div class="inventory-use">${active ? `<span class="inventory-active" data-snack-status>${state}</span>` : ''}
    ${note ? `<small>${note}</small>` : ''}
    ${timer?.autoAt[0] ? `<small>Auto-use in ${snackClock(timer.autoAt[0], m.clock)}</small>` : ''}
    ${held && !active ? button(`snack-use:${kind}`, pending ? 'Queue' : 'Use', 'game-btn green', `${occupied ? 'disabled' : ''} aria-label="${pending ? 'Queue' : 'Use'} ${html(MAGIC_ITEMS[kind].name)}"`) : ''}</div>`;
}

export function snackReceipt(drops?: SnackDrop[]) {
  if (!drops?.length) return '';
  return `<section class="snack-receipt"><h3>Added to Magic Items</h3>${drops.map(({ kind, pack }) => `<div data-snack-drop="${kind}"><img src="/assets/hud-native/v19/snack-${pack}.png" alt=""><span>${html(PACKS[pack].name)}<b>${html(MAGIC_ITEMS[kind].name)}</b></span><img src="/${MAGIC_ITEMS[kind].icon!.path}" alt=""></div>`).join('')}</section>`;
}
export function leagueReceipt(reward: GameModel['ladderReward']) {
  if (!reward) return '';
  return `<section class="result-reward-section" data-win-bonus><h2>Victory bonus · ${reward.percent}%${reward.multiplier > 1 ? ` × ${reward.multiplier}` : ''}</h2><div class="win-bonus">${reward.rows
    .filter((r) => r.gross)
    .map(
      (r) =>
        `<span>${resource(r.kind)} +${n(r.received)}${r.lost ? `<small>${n(r.lost)} lost</small>` : ''}</span>`,
    )
    .join('')}</div></section>`;
}
