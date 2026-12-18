import catalog from '../../reference/helpers/catalog.json' with { type: 'json' };
import { ORE_KEYS, type OreKind } from './equipment';
import type { GameModel } from './model';

// A season grant is separate from permanently hired helpers. No gem purchase
// creates one. There is no live season service in the local client.
export interface ProspectorSeason {
  level: number;
  expiresAt: number;
  readyAt?: number;
}

const rows = catalog.helpers.find((h) => h.id === 'prospector')!;
const conversion = rows.conversion!;
const source = { shiny: 'CommonOre', glowy: 'RareOre', starry: 'EpicOre' };
export const prospectorGate = rows.levels[0].townHall;
export const isOre = (value: string): value is OreKind => ORE_KEYS.some((k) => k === value);

export function validProspector(value: unknown): value is ProspectorSeason {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { level, expiresAt, readyAt } = value as ProspectorSeason;
  return (
    Number.isInteger(level) &&
    level >= 1 &&
    level <= rows.levels.length &&
    Number.isSafeInteger(expiresAt) &&
    expiresAt > 0 &&
    (readyAt === undefined || (Number.isSafeInteger(readyAt) && readyAt >= 0))
  );
}

export function oreLimit(kind: OreKind, level: number) {
  const row = rows.levels[level - 1] as { capPercent: number };
  return Math.floor(
    (conversion.caps[conversion.resources.indexOf(source[kind])] * row.capPercent) / 100,
  );
}

export function prospectorStatus(m: GameModel) {
  const season = m.state.prospector;
  if (!m.helperHut || m.townhallLevel < prospectorGate) return 'locked';
  if (!season || !validProspector(season) || season.expiresAt <= m.clock) return 'pass';
  return (season.readyAt ?? 0) > m.clock ? 'resting' : 'ready';
}

export interface OreExchange {
  from: OreKind;
  to: OreKind;
  held: number;
  balance: number;
  take: number;
  give: number;
  season: ProspectorSeason;
}

// Use only whole lots at the source cap ratio. This keeps a full forge or
// fractional outputs from taking ore without paying the quoted amount.
export function oreExchange(m: GameModel, from: OreKind, to: OreKind) {
  const season = m.state.prospector;
  const level = validProspector(season) ? season.level : 1;
  const cap = oreLimit(from, level);
  const rate = (rows.levels[level - 1] as { ratePercent: number }).ratePercent;
  const output = Math.floor((oreLimit(to, level) * rate) / 100);
  let a = cap,
    b = output;
  while (b) [a, b] = [b, a % b];
  const inputLot = cap / a,
    outputLot = output / a;
  const held = m.ores;
  const room = Math.max(0, m.oreCapacity[to] - held[to]);
  const count = Math.min(a, Math.floor(held[from] / inputLot), Math.floor(room / outputLot));
  const quote: OreExchange | undefined =
    season && from !== to && count > 0 && prospectorStatus(m) === 'ready'
      ? {
          from,
          to,
          held: held[from],
          balance: held[to],
          take: count * inputLot,
          give: count * outputLot,
          season: { ...season },
        }
      : undefined;
  return { cap, output, inputLot, outputLot, room, quote };
}

export function convertOre(m: GameModel, review: OreExchange) {
  if (m.battle || m.editing || !review || !isOre(review.from) || !isOre(review.to)) return false;
  const { from, to } = review;
  const { quote } = oreExchange(m, from, to);
  if (
    !quote ||
    quote.held !== review.held ||
    quote.balance !== review.balance ||
    quote.take !== review.take ||
    quote.give !== review.give ||
    quote.season.expiresAt !== review.season?.expiresAt ||
    quote.season.level !== review.season.level ||
    quote.season.readyAt !== review.season.readyAt
  )
    return false;
  const ores = { ...m.ores };
  ores[from] -= quote.take;
  ores[to] += quote.give;
  m.state.ores = ores;
  const duration = rows.levels[quote.season.level - 1].seconds + catalog.cooldownSeconds;
  m.state.prospector = { ...quote.season, readyAt: Math.ceil(m.clock + duration * 1000) };
  m.changed();
  return true;
}
