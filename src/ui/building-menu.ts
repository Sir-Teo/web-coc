import menu from '../../reference/hud/building-menu-19.json';
import { BUILDINGS, type BuildingKind } from '../game/data';
import type { Building } from '../game/model';
import { superchargeCount, superchargeLevel, superchargeQuote } from '../game/native-supercharge';
import { button, html } from './menu-controls';

export type BuildingFace = keyof typeof menu.faces;
export const wallText = menu.wall;
export const castleText = menu.castle;
export const chargeAction = menu.chargeAction;
const levelLabel = menu.title.replace('<item> ', '');

export function buildingTitle(b: Building) {
  const level = levelLabel.replace('<number>', String(b.level));
  return `<div class="building-caption"><h2>${html(BUILDINGS[b.kind].name)}</h2> <span>${html(level)}</span></div>`;
}

export function chargeMarkers(b: Building) {
  if (b.level !== superchargeLevel(b.kind) || b.constructing) return '';
  const earned = b.supercharge ?? 0;
  // Retained charges still count on older buildings that no longer sell new ones.
  if (!earned && b.improving !== 'supercharge' && !superchargeQuote(b.kind)) return '';
  return chargeBolts(b.kind, earned, 'building-charges');
}

export function chargeBolts(
  kind: BuildingKind,
  earned: number,
  style: 'building-charges' | 'charge-progress',
) {
  const count = superchargeCount(kind);
  if (!count) return '';
  const label = `${earned} of ${count} Supercharges`;
  const bolts = Array.from(
    { length: count },
    (_, index) => `<i data-earned="${index < earned}"></i>`,
  ).join('');
  const sheet =
    style === 'building-charges' ? ` style="--markers:url('/${menu.charges.path}')"` : '';
  return `<div class="${style}" role="img" aria-label="${label}" title="${label}"${sheet}>${bolts}</div>`;
}

// Position by cell, so regenerating the sheet can change the ordering.
export function buildingButton(
  face: BuildingFace,
  action: string,
  content: string,
  cls = 'game-btn',
  extra = '',
) {
  const { x, y } = menu.faces[face];
  const position = `${(100 * x) / (menu.columns - 1)}% ${(100 * y) / (menu.rows - 1)}%`;
  return button(
    action,
    content,
    cls,
    `data-face="${face}" style="--face:${position};--sheet:${menu.columns * 100}% ${menu.rows * 100}%" ${extra}`,
  );
}
