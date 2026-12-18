import { SQUADS, SQUAD_KEYS, isSquad } from './squads';
import { TROOP_KEYS, SPELL_KEYS, maxTroopLevel, type LabKind } from './data';
import { maxSpellLevelFor } from './spell-progression';
import type { Battle, RaidRecord } from './model';
import { historyPracticeCargo } from './siege-cargo';

/** Internal levels of units actually deployed. Super Troop display offsets belong in the UI. */
export type RaidLevels = Partial<Record<LabKind, number>>;

export function deployedLevels(
  used: Pick<RaidRecord, 'deployed' | 'spells'>,
  source: Pick<Battle, 'troopLevels' | 'squadLevels' | 'spellLevels'>,
): RaidLevels {
  const levels: RaidLevels = {};
  for (const k of TROOP_KEYS) {
    const level = source.troopLevels?.[k];
    if (used.deployed[k] && level && level <= maxTroopLevel(k)) levels[k] = level;
  }
  for (const k of SQUAD_KEYS)
    if (used.deployed[k]) levels[k] = source.squadLevels?.[k] ?? 1;
  for (const k of SPELL_KEYS) {
    const level = source.spellLevels?.[k];
    if (used.spells[k] && level && level <= maxSpellLevelFor(k)) levels[k] = level;
  }
  return levels;
}

export function raidLevels(record: RaidRecord): RaidLevels {
  return record.levels ?? (record.replay ? deployedLevels(record, record.replay.initial) : {});
}

/** Historical credits must balance, independent of current storage and Hall level. */
export function validRaidReward(record: RaidRecord) {
  const bonus = record.leagueReward;
  if (bonus === undefined) return true;
  if (!bonus || !record.ladder || record.practice || !record.result?.stars) return false;
  if (!Number.isInteger(bonus.percent) || bonus.percent < 0 || bonus.percent > 100 ||
      ![1, 2, 3, 4].includes(bonus.multiplier) || !Array.isArray(bonus.rows) ||
      bonus.rows.length !== 3) return false;
  return ['gold', 'elixir', 'dark'].every((kind, i) => {
    const row = bonus.rows[i];
    return row?.kind === kind &&
      [row.gross, row.received, row.lost].every((v) => Number.isSafeInteger(v) && v >= 0) &&
      row.gross === row.received + row.lost;
  });
}

export function validRaidLevels(record: RaidRecord) {
  const levels = record.levels;
  if (levels === undefined) return true;
  if (!levels || typeof levels !== 'object' || Array.isArray(levels)) return false;
  const recorded = record.replay && deployedLevels(record, record.replay.initial);
  return Object.entries(levels).every(([key, level]) => {
    if (!Number.isInteger(level) || level < 1) return false;
    if (isSquad(key))
      return !!record.deployed[key] && level <= SQUADS[key].housing.length && (!recorded || recorded[key] === level);
    const troop = TROOP_KEYS.find((k) => k === key);
    if (troop)
      return (
        record.deployed[troop] > 0 &&
        level <= maxTroopLevel(troop) &&
        (!recorded || recorded[troop] === level)
      );
    const spell = SPELL_KEYS.find((k) => k === key);
    return (
      !!spell &&
      record.spells[spell] > 0 &&
      level <= maxSpellLevelFor(spell) &&
      (!recorded || recorded[spell] === level)
    );
  });
}

/** Preserve historical deployments from older saves before discarding a recording. */
export function discardRaidReplay(record: RaidRecord) {
  if (!record.replay) return;
  const levels = raidLevels(record);
  if (Object.keys(levels).length) record.levels = levels;
  const cargo = record.practiceCargo ?? historyPracticeCargo(record);
  if (cargo) record.practiceCargo = cargo;
  delete record.replay;
}
