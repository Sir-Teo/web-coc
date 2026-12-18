import menu from '../../reference/hud/building-menu-19.json';
import { BUILDINGS, type BuildingKind } from '../game/data';
import type { Building, GameModel } from '../game/model';
import { HELPER_KINDS, helperReady, helperWorking, helperWorkEnd, type HelperKind } from '../game/helpers';
import { prospectorStatus } from '../game/prospector';
import { superchargeCount, superchargeLevel, superchargeQuote } from '../game/native-supercharge';
import { helperSessionPreview } from './helper-hut';
import { button, html } from './menu-controls';

export type BuildingFace = keyof typeof menu.faces;
export function actionCaption(face: keyof typeof menu.captions, text = menu.captions[face]) {
  return `<span class="action-caption">${html(text)}</span>`;
}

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

function cellPosition({ x, y }: { x: number; y: number }) {
  return `${(100 * x) / (menu.columns - 1)}% ${(100 * y) / (menu.rows - 1)}%`;
}

// Position by cell, so regenerating the sheet can change the ordering.
export function buildingButton(
  face: BuildingFace,
  action: string,
  content: string,
  cls = 'game-btn',
  extra = '',
) {
  const position = cellPosition(menu.faces[face]);
  return button(
    action,
    content,
    cls,
    `data-face="${face}" style="--face:${position};--sheet:${menu.columns * 100}% ${menu.rows * 100}%" ${extra}`,
  );
}

type HutRole = HelperKind | 'prospector';

function helperStatus(m: GameModel, role: HutRole) {
  if (role === 'prospector') return prospectorStatus(m);
  const helper = m.helper(role);
  if (!helper) return 'locked';
  if (helperWorking(role, helper)) return 'working';
  return helperReady(helper, m.clock) ? 'ready' : 'resting';
}

const roles = [...HELPER_KINDS, 'prospector'] as const;
const badges = {
  ready: 'ready',
  resting: 'cooldown',
  pass: 'gold_pass',
  working: undefined,
  locked: undefined,
} as const;
const labels = {
  ready: 'Ready to work',
  resting: 'Resting',
  pass: 'Gold Pass required',
  working: 'Working',
  locked: 'Locked',
};

function helperDeadline(m: GameModel, role: HutRole) {
  if (role === 'prospector') return m.state.prospector?.readyAt;
  const h = m.helper(role);
  if (!h?.job || !helperWorking(role, h)) return h?.readyAt;
  // A short project can finish before the daily session runs out.
  const target = h.job.target;
  const end = m.helperTargetEnd(target);
  if (end === undefined) return helperWorkEnd(role, h);
  return m.clock + Math.round(helperSessionPreview(m, role, { target, end }).elapsed * 1000);
}

export function helperShortcuts(m: GameModel) {
  if (!m.helperHut) return '';
  return roles
    .map((role) => {
      const status = helperStatus(m, role);
      const badge = badges[status];
      const clock = badge === 'cooldown' ? '<span class="helper-clock"></span>' : '';
      const mark = badge
        ? `<i aria-hidden="true" data-helper-badge="${badge}" style="--badge:${cellPosition(menu.helperBadges[badge])}">${clock}</i>`
        : '';
      const name = menu.helperNames[role];
      const face = role === 'builder' ? 'villager' : `villager_${role}` as const;
      const timed = status === 'resting' || status === 'working';
      const deadline = timed ? helperDeadline(m, role) : undefined;
      const timer = timed && deadline !== undefined
        ? `<span class="hut-timer" id="hut-timer-${role}">
            <span class="hut-label">${html(menu.helperTimers.labels[status])}</span>
            <span class="hut-time" data-hut-end="${deadline}"></span>
          </span>`
        : '';
      return buildingButton(
        face,
        role === 'builder' ? 'helpers' : `helpers:${role}`,
        actionCaption(face, name) + mark + timer,
        'game-btn',
        `${timer ? `aria-describedby="hut-timer-${role}" ` : ''}data-hut-role="${role}" data-hut-state="${status}" aria-label="${html(name)}, ${labels[status]}"`,
      );
    })
    .join('');
}
