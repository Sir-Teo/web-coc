import pictures from '../../reference/hud/roster-info-19.json';
import type { GameModel } from '../game/model';
import {
  HERO_SOURCE,
  PET_SOURCE,
  PET_DISPLAY,
  heroMaxLevel,
  heroUnlockHall,
  heroUnlockTownHall,
  validHero,
  type HeroKind,
  type PetKind,
} from '../game/native-hero-data';
import { heroAbilityHeal, heroStatsFor, petStatsFor } from '../game/native-heroes';
import { heroDisplaySetup } from './hero-hall';
import { petAttributes, petHouseView } from './pet-house';
import { button, html } from './menu-controls';
import { detailWindow, statRows, type StatList } from './unit-window';

const format = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
export const rosterName = (kind: HeroKind | PetKind) =>
  validHero(kind) ? HERO_SOURCE[kind] : PET_DISPLAY[kind];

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
      ['Attack range', `${format(current.range)} ${current.range === 1 ? 'tile' : 'tiles'}`],
      ['Movement speed', `${format(current.speed)} tiles/s`],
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

export function rosterInfo(m: GameModel, kind: HeroKind | PetKind) {
  const view = validHero(kind) ? heroDetails(m, kind) : petDetails(m, kind);
  const { level, type, stats, status, source, destination, action } = view;
  const name = rosterName(kind);
  // Keep the unlock visible directly below the stat cards on short screens.
  if (!view.owned) {
    const index = stats.rows.findIndex(([label]) => label === 'Unlock requirement');
    if (index >= 0) stats.rows.unshift(...stats.rows.splice(index, 1));
  }
  return detailWindow({
    kind,
    type,
    level,
    name: html(name),
    portrait: '/' + source.path,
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
    tactic: view.owned ? `${status} · ${view.detail}` : view.detail,
    actions: button(action, destination, 'unit-upgrade'),
  });
}
