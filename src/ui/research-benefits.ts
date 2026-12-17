import {
  troopStatsAt,
  maxTroopLevel,
  spellStatsAt,
  isSpellKind,
  type SpellKind,
  type LabKind,
  type ResearchKind,
} from '../game/data';
import { isSquad, squadAbility, squadSpace } from '../game/squads';
import { squadAbilityText } from './squad-ability';
import { combatUnitStats } from '../game/native-units';
import {
  HEAL_PULSES,
  freezeSeconds,
  jumpSeconds,
  cloneHousing,
  recallHousing,
  reviveFraction,
} from '../game/spell-progression';
import { troopCombatGuide, troopSummonsOnly } from './troop-combat-guide';
import { spellCombatGuide } from './spell-combat-guide';
import { damageNumber, n, html } from './menu-controls';
import { statBarMarkup } from './rea-helpers';
import { statArt, statIcons } from './unit-stat-art';

type Benefit = [label: string, current: string, next: string];
type Fact = [label: string, value: string];

function spellBenefits(kind: SpellKind, level: number, nextLevel: number): Benefit[] {
  const d = spellStatsAt(kind, level),
    next = spellStatsAt(kind, nextLevel);
  const radius: Benefit = ['Radius', String(d.radius), String(next.radius)];
  switch (kind) {
    case 'lightning':
      return [['Damage', damageNumber(d.damage), damageNumber(next.damage)], radius];
    case 'heal':
      return [['Healing', n(d.heal * HEAL_PULSES), n(next.heal * HEAL_PULSES)], radius];
    case 'rage':
      return [
        ['Damage', `+${d.damageBoost}%`, `+${next.damageBoost}%`],
        ['Speed', `+${d.speedBoost / 8}`, `+${next.speedBoost / 8}`],
      ];
    case 'freeze':
      return [['Freeze duration', `${freezeSeconds(level)} s`, `${freezeSeconds(nextLevel)} s`]];
    case 'jump':
      return [['Jump duration', `${jumpSeconds(level)} s`, `${jumpSeconds(nextLevel)} s`]];
    case 'clone':
      return [['Cloned housing', n(cloneHousing(level)), n(cloneHousing(nextLevel))]];
    case 'recall':
      return [['Recall capacity', n(recallHousing(level)), n(recallHousing(nextLevel))]];
    case 'revive':
      return [
        [
          'Restored health',
          `${damageNumber(reviveFraction(level) * 100)}%`,
          `${damageNumber(reviveFraction(nextLevel) * 100)}%`,
        ],
      ];
    default:
      return [['Effect', d.effect, next.effect]];
  }
}

function guideFacts(kind: ResearchKind, level: number): Fact[] {
  if (isSpellKind(kind)) return spellCombatGuide(kind, level)?.facts ?? [];
  return troopCombatGuide(kind, combatUnitStats(kind, level)).facts;
}

// Village comparisons depend only on the two levels. Keep one entry per kind.
const cache = new Map<
  LabKind,
  { level: number; nextLevel: number; rows: Benefit[]; summary: string }
>();
export function researchBenefits(kind: LabKind, level: number, nextLevel: number) {
  const old = cache.get(kind);
  if (old?.level === level && old.nextLevel === nextLevel) return old;
  let rows: Benefit[];
  if (isSquad(kind)) {
    const ability = squadAbility(kind, nextLevel);
    rows = [['Housing space', String(squadSpace(kind, level)), String(squadSpace(kind, nextLevel))]];
    if (ability) rows.push([ability.name, squadAbilityText(kind, level), squadAbilityText(kind, nextLevel)]);
  } else if (isSpellKind(kind)) {
    rows = spellBenefits(kind, level, nextLevel);
  } else {
    const d = troopStatsAt(kind, level),
      next = troopStatsAt(kind, nextLevel);
    rows = [['Health', String(d.hp), String(next.hp)]];
    if (troopSummonsOnly(combatUnitStats(kind, level)))
      rows.push(['Direct attack', 'None', 'None']);
    else if (d.healer)
      rows.push([
        'Healing/s',
        damageNumber(d.heal! / d.rate),
        damageNumber(next.heal! / next.rate),
      ]);
    else rows.push(['Damage', damageNumber(d.damage), damageNumber(next.damage)]);
  }
  if (!isSquad(kind) && level !== nextLevel) {
    const nextFacts = new Map(guideFacts(kind, nextLevel));
    for (const [label, value] of guideFacts(kind, level)) {
      const next = nextFacts.get(label);
      if (next === undefined || next === value || rows.some((row) => row[0] === label)) continue;
      if (rows[0]?.[0] === 'Effect' && kind !== 'poison') rows.shift();
      rows.push([label, value, next]);
    }
  }
  const summary = rows
    .map(([label, value, next]) => `${label} ${value}${value === next ? '' : ' → ' + next}`)
    .join(' · ');
  const benefits = { level, nextLevel, rows, summary };
  cache.set(kind, benefits);
  return benefits;
}

const benefitIcons: Record<string, string> = {
  'Housing space': 'capacity_housing',
  Health: 'hp',
  'Direct attack': 'damage',
  Healing: 'heal_troop',
  'Healing/s': 'heal_troop',
  Radius: 'damage_radius',
  Speed: 'unitSpeed',
  'Jump duration': 'stun_duration',
  'Cloned housing': 'capacity_housing',
  'Recall capacity': 'capacity_housing',
  'Restored health': 'hp_percentage',
};

export function benefitRows(kind: LabKind, rows: Benefit[]) {
  // Only scale like-for-like values against a known maximum. Ability descriptions
  // can include multiple numbers and should stay as text.
  const max = isSquad(kind) || isSpellKind(kind) ? undefined : troopStatsAt(kind, maxTroopLevel(kind));
  const limits: Record<string, string> = max
    ? {
        Health: String(max.hp),
        Damage: damageNumber(max.damage),
        'Healing/s': damageNumber((max.heal ?? 0) / max.rate),
      }
    : {};
  return rows
    .map(([label, value, next]) => {
      const icon = benefitIcons[label] ?? statIcons[label];
      const image = icon ? `<img alt="" src="${statArt(icon)}">` : '';
      const bar = limits[label] ? statBarMarkup(value, next, limits[label]) : '';
      return `<div class="lab-stat">${image}<div><span>${html(label)}</span> <b>${html(value)}${value === next ? '' : ` <em>→ ${html(next)}</em>`}</b>${bar}</div></div>`;
    })
    .join('');
}
