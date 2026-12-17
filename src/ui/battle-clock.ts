import { clock as clockText } from '../../reference/hud/battle-score-19.json';
import { html } from './menu-controls';
import { fillScale } from './hud-state';
import {
  BATTLE_SECONDS,
  PREP_SECONDS,
  timedBattle,
  type Battle,
  type GameModel,
} from '../game/model';

const wholeSeconds = (seconds: number) => Math.max(0, Math.floor(seconds + 1e-9));
export const clock = (seconds: number) => {
  // Keep fractional combat and scouting ticks on the timeline without rounding up elapsed time.
  const s = wholeSeconds(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export function battleClockValue(battle: Battle, replay?: GameModel['replay']) {
  if (battle.finished || replay?.complete) return clock(battle.elapsed);
  // Use the same visible seconds as the timeline, including fractional scouting ticks.
  if (replay) return clock(wholeSeconds(replay.duration) - wholeSeconds(replay.time));
  if (!timedBattle(battle)) return '∞';
  const left = battle.started ? BATTLE_SECONDS - battle.elapsed : battle.prep;
  return clock(Math.ceil(left - 1e-9));
}

export const battleClockLabel = (battle: Battle, replay?: GameModel['replay']) =>
  battle.finished || replay?.complete
    ? 'TIME ELAPSED'
    : replay
      ? clockText.replay
      : !timedBattle(battle)
        ? 'NO TIME LIMIT'
        : battle.started
          ? clockText.end
          : clockText.start;
export function battleClock(
  b: Battle,
  note: string,
  replay?: GameModel['replay'],
  description = '',
) {
  const hint = description
    ? ` aria-description="${html(description)}" title="${html(description)}"`
    : '';
  const bar =
    !replay && !b.started && timedBattle(b)
      ? `<div id="battle-prep-bar" class="battle-prep-bar" aria-hidden="true"><i id="battle-prep-fill" style="transform:${fillScale((100 * b.prep) / PREP_SECONDS)}"></i></div>`
      : '';
  return `<div class="battle-clock${b.started || replay ? '' : ' prep'}" style="--timer-title:${clockText.titleColor}"${hint}>
    <span>${html(battleClockLabel(b, replay))}</span><b id="battle-timer">${battleClockValue(b, replay)}</b>${note}${bar}
  </div>`;
}
