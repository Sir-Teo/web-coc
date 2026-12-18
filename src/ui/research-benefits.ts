import {
  troopStatsAt,
  maxTroopLevel,
  spellStatsAt,
  isSpellKind,
  type SpellKind,
  type LabKind,
  type TroopKind,
} from '../game/data';
import { isSquad, squadAbility, squadSpace } from '../game/squads';
import { squadAbilityText } from './squad-ability';
import { combatUnitStats } from '../game/native-units';
import {
  HEAL_PULSES,
  HEAL_HERO_MULTIPLIER,
  maxSpellLevelFor,
  SPELL_SOURCE,
  freezeSeconds,
  jumpSeconds,
  cloneHousing,
  recallHousing,
  reviveFraction,
} from '../game/spell-progression';
import { troopAttackProfile, troopCombatGuide, troopSummonsOnly } from './troop-combat-guide';
import { spellCombatGuide } from './spell-combat-guide';
import { damageNumber, n, html } from './menu-controls';
import { nativeRow } from '../game/native-data';
import { rageModifiers } from '../game/native-rage';
import { numericStatBarMarkup } from './rea-helpers';
import { statArt, statIcons } from './unit-stat-art';

type Benefit = [label: string, current: string, next: string];
type Fact = [label: string, value: string];

// Keep the same units and combat rules as the information window, including
// at maximum level where there is no longer a next-level delta to discover.
function spellFacts(kind: SpellKind, level: number): Fact[] {
  const radius = (tiles: number): Fact => ['Radius', tiles + ' tiles'];
  switch (kind) {
    case 'lightning': {
      const d = spellStatsAt(kind, level);
      return [['Damage', damageNumber(d.damage)], radius(d.radius)];
    }
    case 'heal': {
      const d = spellStatsAt(kind, level);
      const healing = d.heal * HEAL_PULSES;
      return [
        ['Healing', n(healing)],
        ['Total hero healing', damageNumber(healing * HEAL_HERO_MULTIPLIER)],
        radius(d.radius),
      ];
    }
    case 'rage': {
      const row = nativeRow('spells', SPELL_SOURCE.rage, level);
      const speed = (hero: boolean, preferred: boolean) =>
        '+' + damageNumber(rageModifiers(row, hero, preferred).speed) + ' tiles/s';
      return [
        ['Damage', `+${spellStatsAt(kind, level).damageBoost}%`],
        ['Speed', speed(false, false)],
        ['Preferred-target speed', speed(false, true)],
        ['Hero speed', speed(true, false)],
      ];
    }
    case 'freeze':
      return [['Freeze duration', `${freezeSeconds(level)} s`]];
    case 'jump':
      return [['Jump duration', `${jumpSeconds(level)} s`]];
    case 'clone':
      return [['Cloned housing', n(cloneHousing(level))]];
    case 'recall':
      return [['Recall capacity', n(recallHousing(level))]];
    case 'revive':
      return [['Restored health', `${damageNumber(reviveFraction(level) * 100)}%`]];
  }
  const facts = spellCombatGuide(kind, level)!.facts.filter(([label]) => spellFields.has(label));
  if (kind === 'haste' || kind === 'earthquake')
    facts.push(radius(spellStatsAt(kind, level).radius));
  return facts;
}

const spellFields = new Set([
  'Maximum DPS',
  'Movement slow',
  'Attack slow',
  'Spell duration',
  'Movement increase',
  'Pulse window',
  'First cast building damage',
  'Ground defender damage per cast',
  'Skeletons summoned',
  'Bats summoned',
  'Spawn duration',
  'Bat hitpoints',
  'Bat DPS',
  'Bat damage per hit',
  'Totem maximum hitpoints',
  'Root duration',
  'Damage blocked',
  'Freeze duration',
  'Movement speed',
  'Preferred-target speed',
  'Hero speed',
  'Field duration',
  'Defense priority duration',
]);

function spellBenefits(kind: SpellKind, level: number, nextLevel: number): Benefit[] {
  const current = spellFacts(kind, level);
  const next = new Map(level === nextLevel ? current : spellFacts(kind, nextLevel));
  const rows: Benefit[] = current.map(([label, value]) => [label, value, next.get(label) ?? value]);
  // Show gains above unchanged context on compact screens.
  return rows.sort((a, b) => Number(a[1] === a[2]) - Number(b[1] === b[2]));
}

function troopFacts(kind: TroopKind, level: number) {
  const d = troopStatsAt(kind, level);
  const native = combatUnitStats(kind, level);
  const core: Fact[] = [['Health', String(d.hp)]];
  if (troopSummonsOnly(native)) {
    core.push(['Direct attack', 'None']);
  } else {
    const { rateLabel, hitLabel, burst } = troopAttackProfile(kind, native.level, !!d.healer);
    const rate = (d.heal ?? d.damage) / d.rate;
    const hit = d.heal ?? burst?.damage ?? d.damage;
    core.push([rateLabel, damageNumber(rate)]);
    if (d.healer && native.heroMultiplier !== 1)
      core.push(['Hero healing per second', damageNumber(rate * native.heroMultiplier)]);
    if (burst || d.rate !== 1) core.push([hitLabel, damageNumber(hit)]);
  }
  if (d.deathDamage) core.push(['Damage on destruction', damageNumber(d.deathDamage)]);
  if (kind === 'wallbreaker' || kind === 'superwallbreaker') {
    core.push(['Attack damage vs walls', damageNumber(d.damage * native.preferredMultiplier)]);
    core.push([
      'Death damage vs walls',
      damageNumber((d.deathDamage ?? 0) * native.preferredMultiplier),
    ]);
  }
  return { core, guide: troopCombatGuide(kind, native).facts };
}

function troopBenefits(kind: TroopKind, level: number, nextLevel: number): Benefit[] {
  const current = troopFacts(kind, level);
  const maxed = level === nextLevel;
  const other = troopFacts(kind, maxed ? 1 : nextLevel);
  const values = new Map([...other.core, ...other.guide]);
  const rows: Benefit[] = current.core.map(([label, value]) => [
    label,
    value,
    maxed ? value : (values.get(label) ?? value),
  ]);
  // At maximum, retain the ability stats that improved since level one.
  for (const [label, value] of current.guide) {
    const comparison = values.get(label);
    if (comparison === undefined || comparison === value || rows.some((row) => row[0] === label))
      continue;
    rows.push([label, value, maxed ? value : comparison]);
  }
  return rows;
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
    rows = [
      ['Housing space', String(squadSpace(kind, level)), String(squadSpace(kind, nextLevel))],
    ];
    if (ability) {
      const effect: Benefit = [ability.name, squadAbilityText(kind, level), squadAbilityText(kind, nextLevel)];
      if (effect[1] !== effect[2]) rows.unshift(effect);
      else rows.push(effect);
    }
  } else if (isSpellKind(kind)) {
    rows = spellBenefits(kind, level, nextLevel);
  } else {
    rows = troopBenefits(kind, level, nextLevel);
  }
  const summaryRows =
    kind === 'poison'
      ? [
          ['Effect', spellStatsAt(kind, level).effect, spellStatsAt(kind, nextLevel).effect],
          ...rows,
        ]
      : rows;
  const summary = summaryRows
    .map(([label, value, next]) => {
      const change = value === next ? value : value + ' → ' + next;
      return label.startsWith('Damage per ')
        ? 'Damage ' + change + label.slice(6)
        : label + ' ' + change;
    })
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
  'Hero healing per second': 'heal_hero',
  'Healing per pulse': 'heal_troop',
  'Healing per barrel': 'heal_troop',
  'Damage per hit': 'damage',
  'Damage per projectile': 'damage',
  'Damage per flame': 'damage',
  'Primary damage per hit': 'damage',
  'Log damage per hit': 'damage',
  'Damage on destruction': 'damage',
  'Attack damage vs walls': 'damage',
  'Death damage vs walls': 'damage',
  'Freeze on defeat': 'stun_duration',
  'Skeletons per wave': 'skeleton',
  'Golemites on defeat': 'spawntroops',
  'Pups on defeat': 'spawntroops',
  'Health loss': 'hp',
  'Poison movement slow': 'unitSpeed',
  'Poison attack slow': 'attack_speed',
  'Health aura bonus': 'hp_percentage',
  Radius: 'damage_radius',
  Speed: 'unitSpeed',
  'Preferred-target speed': 'unitSpeed',
  'Hero speed': 'unitSpeed',
  'Ground defender damage per cast': 'damage',
  'Bat hitpoints': 'hp',
  'Bat DPS': 'damage',
  'Bat damage per hit': 'damage',
  'Field duration': 'stun_duration',
  'Pulse window': 'stun_duration',
  'Spawn duration': 'stun_duration',
  'Jump duration': 'stun_duration',
  'Cloned housing': 'capacity_housing',
  'Recall capacity': 'capacity_housing',
  'Restored health': 'hp_percentage',
};

const ceilings = new Map<SpellKind | TroopKind, Map<string, string>>();

function benefitBar(kind: SpellKind | TroopKind, label: string, value: string, next: string) {
  if (label === 'Health loss' || label === 'Direct attack') return '';
  let limits = ceilings.get(kind);
  if (!limits) {
    if (isSpellKind(kind)) limits = new Map(spellFacts(kind, maxSpellLevelFor(kind)));
    else {
      const { core, guide } = troopFacts(kind, maxTroopLevel(kind));
      limits = new Map([...core, ...guide]);
    }
    ceilings.set(kind, limits);
  }
  // Only a single magnitude with matching units is comparable. Never infer
  // a bar from the first number in an ability description.
  const scalar = /^\+?([\d,]+(?:\.\d+)?)(%| s| tiles(?:\/s)?)?$/;
  const a = scalar.exec(value),
    b = scalar.exec(next),
    c = scalar.exec(limits.get(label) ?? '');
  if (!a || !b || !c || a[2] !== b[2] || b[2] !== c[2]) return '';
  const amount = (match: RegExpExecArray) => Number(match[1].replaceAll(',', ''));
  return numericStatBarMarkup(amount(a), amount(b), amount(c), true);
}

function benefitIcon(label: string) {
  const icon = benefitIcons[label] ?? statIcons[label];
  if (icon) return icon;
  if (label.endsWith(' hitpoints')) return 'hp';
  if (label.endsWith(' stock') || label.endsWith(' per barrel')) return 'spawntroops';
  if (label.endsWith(' DPS') || /\bdamage\b/i.test(label)) return 'damage';
}

export function benefitRows(kind: LabKind, rows: Benefit[]) {
  return rows
    .map(([label, value, next]) => {
      const icon = benefitIcon(label);
      const image = icon ? `<img alt="" src="${statArt(icon)}">` : '';
      const bar = isSquad(kind) ? '' : benefitBar(kind, label, value, next);
      const note = label === 'Health loss' ? ' class="lab-drain"' : '';
      return `<div class="lab-stat">${image}<div><span>${html(label)}</span> <b>${html(value)}${value === next ? '' : ` <em${note}>→ ${html(next)}</em>`}</b>${bar}</div></div>`;
    })
    .join('');
}
