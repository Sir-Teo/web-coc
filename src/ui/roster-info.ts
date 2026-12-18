import pictures from '../../reference/hud/roster-info-19.json';
import guardians from '../../reference/hud/guardians-19.json' with { type: 'json' };
import {
  GUARDIAN_NAMES,
  guardianLevels,
  guardianStats,
  isGuardianKind,
  type GuardianKind,
} from '../game/native-guardians';
import type { GameModel } from '../game/model';
import { guardianPayment, guardianView } from './guardian-menu';
import { projectTime } from './project-time';
import {
  HERO_SOURCE,
  PET_SOURCE,
  PET_DISPLAY,
  heroMaxLevel,
  heroUnlockHall,
  heroUnlockTownHall,
  validHero,
  validPet,
  type HeroKind,
  type PetKind,
} from '../game/native-hero-data';
import { nativeRow, tiles as tileCount } from '../game/native-data';
import { heroAbilityHeal, heroStatsFor, petStatsFor } from '../game/native-heroes';
import { heroDisplaySetup } from './hero-hall';
import { petAttributes, petHouseView } from './pet-house';
import { button, html } from './menu-controls';
import { detailWindow, statRows, type StatList } from './unit-window';

const format = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const tiles = (n: number) => `${format(n)} ${n === 1 ? 'tile' : 'tiles'}`;
export type RosterKind = HeroKind | PetKind | GuardianKind;
export const isRosterKind = (value: unknown): value is RosterKind =>
  validHero(value) || validPet(value) || isGuardianKind(value);
export const rosterName = (kind: RosterKind) =>
  validHero(kind) ? HERO_SOURCE[kind] : validPet(kind) ? PET_DISPLAY[kind] : GUARDIAN_NAMES[kind];

function heroDetails(m: GameModel, kind: HeroKind) {
  const hero = m.heroProgress(kind);
  const setup = heroDisplaySetup(m, kind);
  const max = heroMaxLevel(kind);
  // A locked hero previews the first playable level at the earliest eligible Town Hall.
  const th = Math.max(m.townhallLevel, heroUnlockTownHall(kind));
  const current = heroStatsFor(setup, th);
  const ceiling = heroStatsFor({ ...setup, level: max }, th);
  const stats: StatList = {
    core: 8,
    rows: [
      ['Hitpoints', format(current.hp)],
      ['Damage per second', format(current.dps)],
      ['Damage per hit', format(current.damage)],
      ['Attack interval', `${format(current.rate)}s`],
      ['Attack range', tiles(current.range)],
      ['Movement speed', `${tiles(current.speed)}/s`],
      ['Movement type', current.flying ? 'Flying' : 'Ground'],
      [
        'Attack targets',
        current.groundTargets && current.airTargets
          ? 'Ground and air'
          : current.airTargets
            ? 'Air only'
            : 'Ground only',
      ],
      ['Health on activation', format(heroAbilityHeal(setup, th))],
      [
        'Unlock requirement',
        `Town Hall ${heroUnlockTownHall(kind)} · Hero Hall ${heroUnlockHall(kind)}`,
      ],
      ['Maximum level', String(max)],
    ],
    meters: {
      Hitpoints: [current.hp, ceiling.hp],
      'Damage per second': [current.dps, ceiling.dps],
    },
  };
  const status = !hero
    ? 'Locked'
    : hero.upgradeEnd
      ? 'Upgrading'
      : m.heroLineup.includes(kind)
        ? 'In lineup'
        : 'Benched';
  return {
    type: 'hero' as const,
    stats,
    status,
    level: setup.level,
    owned: !!hero,
    source: pictures[HERO_SOURCE[kind]],
    action: `heroes:${kind}`,
    destination: 'Hero Hall',
    detail: !hero
      ? `Stats shown at Town Hall ${th} without equipment.`
      : `Stats include equipped items at their current levels. Temporary boosts are excluded.`,
  };
}

function petDetails(m: GameModel, kind: PetKind) {
  const view = petHouseView(m, kind);
  const level = view.level ?? 1;
  const current = petStatsFor({ kind, level });
  const max = petStatsFor({ kind, level: view.max });
  const rows = petAttributes(kind, level);
  for (const row of rows) {
    if (current.heal && row[0] === 'Attack interval') row[0] = 'Healing interval';
    if (row[0] === 'Movement') row[0] = 'Movement speed';
    if (row[0] === 'Range') row[0] = current.heal ? 'Healing range' : 'Attack range';
  }
  rows.push(
    ['Unlock requirement', `Pet House ${view.unlock}`],
    ['Maximum level', String(view.max)],
  );
  const meters: StatList['meters'] = { Hitpoints: [current.hp, max.hp] };
  if (current.heal > 0)
    meters['Healing per second'] = [current.heal / current.rate, max.heal / max.rate];
  else meters['Damage per second'] = [current.dps, max.dps];
  return {
    type: 'pet' as const,
    stats: { rows, meters, core: 7 },
    status: !view.owned
      ? 'Locked'
      : view.upgrading
        ? 'Upgrading'
        : view.assigned
          ? `Assigned to ${HERO_SOURCE[view.assigned]}`
          : 'Unassigned',
    level,
    owned: view.owned,
    source: pictures[PET_SOURCE[kind]],
    action: `pets:${kind}`,
    destination: 'Pet House',
    detail: !view.owned
      ? 'Pair this pet with a hero in the Pet House once unlocked.'
      : view.upgrading
        ? 'Unavailable for attacks until research finishes.'
        : view.deployment === 'ready'
          ? `Deploys at level ${view.battleLevel} with its hero.`
          : 'Assign this pet to a ready hero in your lineup to deploy it.',
  };
}

function guardianDetails(m: GameModel, kind: GuardianKind) {
  const { owned, level, training, active, next, needsShrine, source, destination, disabled } = guardianView(
    m,
    kind,
  );
  const current = guardianStats(kind, level);
  const max = guardianLevels(kind);
  const ceiling = guardianStats(kind, max);
  const dps = current.damage / current.interval;
  const stats: StatList = {
    core: 7,
    rows: [
      ['Hitpoints', format(current.hp)],
      ['Damage per second', format(dps)],
      ['Damage per hit', format(current.damage)],
      ['Attack interval', `${format(current.interval)}s`],
      ['Attack range', tiles(current.range)],
      ['Alert radius', tiles(current.alert)],
      ['Movement speed', `${tiles(current.speed)}/s`],
    ],
    meters: {
      Hitpoints: [current.hp, ceiling.hp],
      'Damage per second': [dps, ceiling.damage / ceiling.interval],
    },
  };
  if (current.splash) stats.rows.push(['Splash radius', tiles(current.splash)]);
  if (current.deathSpell) {
    const { name, level } = current.deathSpell;
    stats.rows.push(['Rage radius on defeat', tiles(tileCount(nativeRow('spells', name, level), 'Radius'))]);
  }
  if (needsShrine) stats.rows.push([`Level ${level + 1} requires`, 'Town Hall 19 · Guardian Shrine']);
  if (current.pushback) stats.rows.push(['Pushback', tiles(current.pushback)]);
  if (current.death.damage) stats.rows.push(['Death damage', format(current.death.damage)]);
  stats.rows.push(['Unlock requirement', 'Town Hall 18'], ['Maximum level', String(max)]);
  if (owned && next && !training)
    stats.rows.push(
      [`Level ${next.level} cost`, `${format(next.cost)} Elixir`],
      ['Upgrade time', projectTime(next.seconds)],
    );
  return {
    type: 'guardian' as const,
    stats,
    level,
    owned,
    source,
    status: training ? 'Upgrading' : active ? 'Defending' : 'Available',
    action: `guardian-select:${kind}`,
    destination,
    disabled,
    detail: !owned
      ? 'Guardians defend your village starting at Town Hall 18.'
      : training
        ? guardians.upgrading
        : needsShrine
          ? 'Build the Guardian Shrine at Town Hall 19 to upgrade further.'
          : !next
            ? 'Maximum level reached.'
            : active
              ? m.guardianHome?.kind === 'guardianshrine'
                ? 'Start upgrades at the Guardian Shrine.'
                : 'Start upgrades at the Town Hall.'
              : 'Select to defend your village. Switching is free.',
  };
}

export function rosterInfo(m: GameModel, kind: RosterKind, manage = false) {
  const view = validHero(kind)
    ? heroDetails(m, kind)
    : validPet(kind)
      ? petDetails(m, kind)
      : guardianDetails(m, kind);
  const { level, type, stats, status, source, destination, action } = view;
  const name = rosterName(kind);
  // Keep the unlock visible directly below the stat cards on short screens.
  if (!view.owned) {
    const index = stats.rows.findIndex(([label]) => label === 'Unlock requirement');
    if (index >= 0) stats.rows.unshift(...stats.rows.splice(index, 1));
  }
  const payment = manage && isGuardianKind(kind) ? guardianPayment(m, kind) : '';
  const hint = payment ? guardians.upgrading : view.detail;
  return detailWindow({
    kind,
    type,
    level,
    name: html(name),
    abilitySource: validPet(kind) ? PET_SOURCE[kind] : name,
    portrait: '/' + source.path,
    preview: !m.battle,
    aria: `${name} statistics and requirements`,
    role: view.owned ? type.toUpperCase() : 'LOCKED · PREVIEW',
    description: source.description,
    summary: '',
    facts: statRows(stats, [
      ...Object.keys(stats.meters),
      'Movement speed',
      'Attack interval',
      'Healing interval',
    ]),
    tactic: view.owned ? `${status} · ${hint}` : hint,
    actions:
      button(
        action,
        destination,
        'unit-upgrade',
        view.type === 'guardian' && view.disabled ? 'disabled' : '',
      ) + payment,
  });
}
