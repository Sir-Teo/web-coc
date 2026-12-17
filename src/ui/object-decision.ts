import menu from '../../reference/hud/building-menu-19.json';
import { DECORATIONS, type Decoration } from '../game/decorations';
import { OBSTACLES, type Obstacle } from '../game/obstacles';
import type { Building, GameModel } from '../game/model';
import { collectorBoostTexts, localBoostEnd } from '../game/collector-boost';
import { isCollector } from '../game/collector-production';
import { BUILDINGS } from '../game/data';
import { MAGIC_ITEMS } from '../game/magic-items';
import { GEM_TEXTS } from '../game/gem-costs';
import { button, html, n } from './menu-controls';
import { resource } from './icons';

const texts = menu.objects;
export const SHOVEL = 'shovel-of-obstacles';

export type ObjectDecision =
  | { action: 'hammer'; target: Building; kind: string; level: number; until: number }
  | { action: 'stash'; target: Decoration; kind: string }
  | { action: 'shovel' | 'remove' | 'store'; target: Obstacle; kind: string };

/** Keep the original instance so a replacement with the same saved id cannot be charged. */
export function reviewObject(
  m: GameModel,
  action: ObjectDecision['action'],
  id: number,
): ObjectDecision | undefined {
  if (m.battle) return;
  if (action === 'hammer') {
    const target = m.state.buildings.find(b => b.id === id);
    if (!target || m.selected !== id || m.editing || !isCollector(target.kind) ||
        target.upgradeEnd || target.constructing || !m.magicItemCount('hammer-of-building')) return;
    const until = localBoostEnd(target, m.clock, m.state.boosts?.resources);
    if (until) return { action, target, kind: target.kind, level: target.level, until };
    return;
  }
  if (action === 'stash') {
    const target = m.selectedDecoration;
    if (target?.id === id && Object.hasOwn(DECORATIONS, target.kind)) return { action, target, kind: target.kind };
    return;
  }
  const target = m.selectedObstacle;
  if (!target || target.id !== id || target.removeEnd) return;
  if (
    action === 'shovel'
      ? target.movable || !m.magicItemCount(SHOVEL) || m.shovelLimitReached
      : !target.movable
  )
    return;
  return { action, target, kind: target.kind };
}

export function currentObject(m: GameModel, review?: ObjectDecision) {
  if (!review) return false;
  const live = reviewObject(m, review.action, review.target.id);
  if (live?.target !== review.target || live.kind !== review.kind) return false;
  return review.action !== 'hammer' ||
    (live.action === 'hammer' && live.level === review.level && live.until === review.until);
}

export function objectDecision(review: ObjectDecision) {
  const { action, target, kind } = review;
  if (action === 'hammer') {
    const hammer = MAGIC_ITEMS['hammer-of-building'];
    const name = BUILDINGS[target.kind].name;
    return {
      title: collectorBoostTexts.end,
      body: `<div class="modal-body"><div><p id="object-details">${html(collectorBoostTexts.warning)}</p>
        <strong>${hammer.icon ? `<img src="/${hammer.icon.path}" alt="">` : ''}${html(name)} · Level ${review.level + 1}</strong></div></div>`,
      confirm: button(
        `object-confirm:hammer,${target.id}`, 'Use Hammer', 'decision-yes',
        `aria-describedby="object-details" aria-label="Use ${html(hammer.name)}"`,
      ),
    };
  }
  const d = action === 'stash' ? DECORATIONS[kind] : OBSTACLES[kind];
  const message = texts[`${action}Text`]
    .replace('<item>', d.name)
    .replace('<obstacle>', d.name)
    .replace('<booster>', texts.shovel);
  const label =
    action === 'stash' || action === 'store'
      ? texts.stash
      : action === 'shovel'
        ? 'Use Shovel'
        : texts.remove;
  const cost = action === 'remove' ? OBSTACLES[kind] : null;
  const fact = cost
    ? `${resource(cost.resource)} ${n(cost.cost)} ${GEM_TEXTS[cost.resource]}`
    : html(d.name);
  return {
    title: texts[`${action}Title`],
    body: `<div class="modal-body"><div><p class="object-confirmation-copy" id="object-details">${html(message)}</p>
        <strong><img src="/${d.art.path}" alt="">${fact}</strong></div></div>`,
    confirm: button(
      `object-confirm:${action},${target.id}`,
      html(label),
      'decision-yes',
      `aria-describedby="object-details" aria-label="${html(label + ' ' + d.name)}"`,
    ),
  };
}
