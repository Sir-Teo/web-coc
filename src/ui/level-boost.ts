import { formatTime, type GameModel } from '../game/model';
import { labels } from '../../reference/hud/townhall-boosts-19.json';

/** Describe the source that keeps the level raised longest. A snack has no timer. */
export function levelBoost(m: GameModel, kind: 'army' | 'heroes') {
  const hall = m.townHallBoostEnd(kind);
  const potion = m.state.boosts?.[kind]?.end ?? 0;
  const end = Math.max(hall, potion);
  if (end > m.clock) {
    const name =
      hall >= potion ? labels[kind].name : kind === 'army' ? 'Power Potion' : 'Hero Potion';
    const left = `<b data-boost-end="${end}">${formatTime((end - m.clock) / 1000)}</b> left`;
    return { name, left };
  }
  const army = kind === 'army';
  const uses = army ? m.state.snacks?.['power-pancakes']?.uses : m.morselBattles;
  if (!uses) return;
  return {
    name: army ? 'Power Pancakes' : 'Mighty Morsel',
    left: `${uses} battle${uses === 1 ? '' : 's'} left`,
  };
}
