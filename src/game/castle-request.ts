import castleData from '../../reference/official-wiki/spells-siege-super/clan-castle.json' with { type: 'json' };
import { SPELLS, TROOPS, isSpellKind, maxTroopLevel, researchLevelForLab, type SpellKind, type TroopKind } from './data';
import { type CastleRequest, unitsThatFit } from './army';
import { flag, nativeGlobal, nativeRow, num } from './native-data';
import { TROOP_SOURCE } from './native-units';
import { isSiege, superLevelOffset, superMinimum, superOriginal } from './special-troops';
import { SPELL_LEVELS, SPELL_NAMES } from './troop-progression';

type Unit = TroopKind | SpellKind;
type Housing = { troops: number; spells: number; siege: number };

export function castleCapacity(level: number): Housing {
  const row = level > 0 ? nativeRow('buildings', 'Clan Castle', level) : undefined;
  return { troops: num(row, 'HousingSpace'), spells: num(row, 'HousingSpaceAlt'), siege: num(row, 'HousingSpaceSiege') };
}

function housing(kind: Unit): [keyof Housing, number] {
  if (isSpellKind(kind)) return ['spells', SPELLS[kind].space];
  return isSiege(kind) ? ['siege', 1] : ['troops', TROOPS[kind].space];
}

export function castleSpace(request: CastleRequest): Housing {
  const used = { troops: 0, spells: 0, siege: 0 };
  for (const [kind, count] of [...request.troops, ...request.spells]) {
    const [section, space] = housing(kind);
    used[section] += count * space;
  }
  return used;
}

export function castleRoom(kind: Unit, used: Housing, capacity: Housing) {
  const [section, space] = housing(kind);
  return unitsThatFit(capacity[section] - used[section], space);
}

/** Displayed donation level at the receiving Castle, independent of the player's barracks and research. */
export function castleDonationLevel(kind: Unit, level: number): number {
  const lab = castleData.levels[level - 1]?.laboratoryLevelCap;
  if (!lab) return 0;
  if (isSpellKind(kind)) {
    if (flag(nativeRow('spells', SPELL_NAMES[kind]), 'DisableDonate')) return 0;
    return Math.max(1, SPELL_LEVELS[kind].filter(row => row.laboratory <= lab).length);
  }
  if (flag(nativeRow('characters', TROOP_SOURCE[kind]), 'DisableDonate')) return 0;
  if (isSiege(kind)) {
    const row = castleData.extraTables.siegeLevelCapByClanCastleLevel.find(entry => entry.siegeMachine === TROOPS[kind].name);
    const column = level >= 13 ? 'cc13plus' : `cc${level}`;
    const cap = row && row[column as keyof typeof row];
    return typeof cap === 'number' ? Math.min(maxTroopLevel(kind), cap) : 0;
  }
  const original = superOriginal(kind);
  const eligible = researchLevelForLab(original ?? kind, lab);
  if (!original) return eligible;
  return eligible < superMinimum(kind) ? 0 : Math.min(eligible, maxTroopLevel(kind) + superLevelOffset(kind));
}

export function changeCastleUnit(request: CastleRequest, kind: Unit, delta: number) {
  const change = <K extends Unit>(entries: [K, number][], key: K) => {
    const index = entries.findIndex(([value]) => value === key);
    if (index < 0) {
      if (delta > 0) entries.push([key, delta]);
    } else {
      entries[index][1] += delta;
      if (entries[index][1] <= 0) entries.splice(index, 1);
    }
  };
  if (isSpellKind(kind)) change(request.spells, kind);
  else change(request.troops, kind);
}

/** A smaller Castle keeps as many requested units as it can receive in the recipe's order. */
export function fitCastleRequest(request: CastleRequest | undefined, level: number): CastleRequest {
  const fit: CastleRequest = { troops: [], spells: [] };
  if (!request || !level) return fit;
  const remaining = castleCapacity(level);
  for (const [kind, count] of [...request.troops, ...request.spells]) {
    if (!castleDonationLevel(kind, level)) continue;
    const [section, space] = housing(kind);
    const take = Math.min(count, unitsThatFit(remaining[section], space));
    if (take > 0) {
      changeCastleUnit(fit, kind, take);
      remaining[section] -= take * space;
    }
  }
  if (request.maxLevelOnly) fit.maxLevelOnly = true;
  return fit;
}

/** A received stack carries its donation level independently of Home research. */
export interface CastleStack { kind: Unit; count: number; level: number }

export function validCastleStock(value: unknown, castleLevel: number): value is CastleStack[] {
  if (!Array.isArray(value)) return false;
  const limit = castleCapacity(castleLevel);
  if (value.length > limit.troops + limit.spells + limit.siege) return false;
  const seen = new Set<string>();
  for (const stack of value) {
    if (!stack || typeof stack !== 'object') return false;
    const { kind, count, level } = stack;
    if (typeof kind !== 'string' || (!isSpellKind(kind) && !Object.hasOwn(TROOPS, kind)) ||
        !Number.isSafeInteger(count) || count < 1 || !Number.isInteger(level)) return false;
    const unit = kind as Unit;
    const min = isSpellKind(unit) ? 1 : superOriginal(unit) ? superMinimum(unit) : 1;
    if (level < min || level > castleDonationLevel(unit, castleLevel)) return false;
    const key = kind + ':' + level;
    const [pool, space] = housing(unit);
    if (seen.has(key) || count > unitsThatFit(limit[pool], space)) return false;
    seen.add(key);
    limit[pool] -= count * space;
  }
  return true;
}

/** Only units still missing and able to fit are payable. Existing donations keep their levels. */
export function castleReinforcements(level: number, request?: CastleRequest, received: readonly CastleStack[] = []) {
  const capacity = castleCapacity(level);
  const used: Housing = { troops: 0, spells: 0, siege: 0 };
  const owned = new Map<Unit, number>();
  const missing: CastleStack[] = [];
  let price = 0;
  for (const { kind, count } of received) {
    const [pool, space] = housing(kind);
    used[pool] += count * space;
    owned.set(kind, count + (owned.get(kind) ?? 0));
  }
  if (request) for (const [kind, wanted] of [...request.troops, ...request.spells]) {
    const [pool, space] = housing(kind);
    const count = Math.min(wanted - (owned.get(kind) ?? 0), castleRoom(kind, used, capacity));
    if (count <= 0) continue;
    const donationLevel = castleDonationLevel(kind, level);
    if (!donationLevel) continue;
    missing.push({ kind, level: donationLevel, count });
    used[pool] += space * count;
    const each = pool === 'troops' ? Math.ceil(space / 2) : pool === 'spells'
      ? space * nativeGlobal('SPELL_DONATE_COST_MULTIPLIER', 3) : nativeGlobal('SIEGE_DONATE_COST_MULTIPLIER', 15);
    price += count * each;
  }
  return { missing, used, price };
}
