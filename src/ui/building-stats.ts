import { stats, statGrid } from '../../reference/hud/upgrade-window-19.json';
import { castle } from '../../reference/hud/building-menu-19.json';
import { castleStats } from '../game/castle-art';
import type { BuildingKind } from '../game/data';
import type { BuildingStat } from './building-details';
import { icon } from './icons';

export function castleCapacityRows(level: number): BuildingStat[] {
  const row = castleStats(level);
  return row
    ? [
        ['UsersRound', castle.troops, String(row.housing)],
        ['Sparkles', castle.spells, String(row.spellHousing)],
        ['Layers', castle.siege, String(row.siegeHousing)],
      ]
    : [];
}

type StatIcon = keyof typeof stats;
export function statIcon(kind: BuildingKind, label: string, symbol: string, size = 24) {
  const currency =
    kind === 'collector' || kind === 'elixirstorage'
      ? 'elixir'
      : kind === 'darkdrill' || kind === 'darkstorage'
        ? 'dark_elixir'
        : 'gold';
  const keys: Record<string, StatIcon> = {
    Hitpoints: 'hp',
    'Attack speed': 'attack_speed',
    'Counter cooldown': 'attack_speed',
    Range: 'range',
    'Blast radius': 'damage_radius',
    'Fragment cone': 'damage_radius',
    'Push strength': 'wind_power',
    'Spring capacity': 'spring_housing',
    [castle.troops]: 'capacity_housing',
    [castle.spells]: 'spell_storage_capacity',
    [castle.siege]: 'capacity_siege',
    'Siege capacity': 'capacity_siege',
    'Treasury Gold capacity': 'capacity_gold',
    'Treasury Elixir capacity': 'capacity_elixir',
    'Treasury Dark Elixir capacity': 'capacity_dark_elixir',
    'Spell housing': 'capacity_spell',
    'Gold capacity': 'capacity_gold',
    'Elixir capacity': 'capacity_elixir',
    'Dark elixir capacity': 'capacity_dark_elixir',
    Production: `rate_${currency}`,
    Holds: `capacity_${currency}`,
    'Adds capacity': `capacity_${currency}`,
    Targets: 'targets',
  };
  const key =
    keys[label] ?? (symbol === 'Swords' ? 'damage' : symbol === 'Heart' ? 'hp' : undefined);
  if (!key) return icon(symbol, size);
  const { x, y } = stats[key];
  const { columns, rows } = statGrid;
  return `<i class="building-stat-icon" aria-hidden="true" style="background-size:${columns * 100}% ${rows * 100}%;background-position:${(x * 100) / (columns - 1)}% ${(y * 100) / (rows - 1)}%"></i>`;
}
