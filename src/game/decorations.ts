import catalog from '../../reference/decorations/catalog.json' with { type: 'json' };
import banners from '../../reference/hud/hero-banners-19.json' with { type: 'json' };
import type { HeroKind } from './native-hero-data';
import { BUILD_MIN, BUILD_MAX, MAP_SIZE } from './grid';
import { SPARKY } from './sparky-stones';

/**
 * The decorations the client's Shop sells (reference/decorations, logic/decos.csv): purely
 * ornamental objects bought for Elixir, Gold, Gems or Sparky Stones, placed anywhere including the
 * outer edge that only obstacles and decorations may use, and stashed back into the Shop to be
 * placed again for free. See docs/DECORATIONS.md.
 */
export interface DecorationDef {
  defender?: HeroKind;
  id: string;
  name: string;
  size: number;
  resource: 'gold' | 'elixir' | 'gems' | 'sparkyStones';
  description?: string;
  cost: number;
  /** Experience level the Shop asks for. */
  chiefLevel: number;
  /** How many one village may own, placed and stashed together. */
  max: number;
  art: { path: string; width: number; height: number; originX: number; originY: number };
  texture: string;
}
export type DecorationKind = string;
export const DECORATIONS: Record<DecorationKind, DecorationDef> = Object.fromEntries(
  [
    ...catalog.decorations,
    ...SPARKY.decorations.map((d) => ({ ...d, resource: 'sparkyStones' })),
  ].map((d) => [d.id, { ...d, texture: `decoration-${d.id}` } as DecorationDef]),
);
// Hero Banners share placement, collision and editor handling with other non-targetable
// map objects. They have no Shop entry, inventory count, price or charge effect.
export const bannerKey = (hero: HeroKind) => 'hero-banner-' + hero;
export const bannerRadius = (kind: HeroKind) => banners.heroes[kind].guard.AlertRadius / 100;
export const BANNER_SIZE = Number(banners.flag.Width);
export interface HeroBanner {
  kind: HeroKind;
  /** Top-left tile, including the board border. */
  x: number;
  y: number;
}
export function bannerAtCenter({ kind, x, y }: HeroBanner): HeroBanner {
  return { kind, x: x - BANNER_SIZE / 2, y: y - BANNER_SIZE / 2 };
}
export const PLACED_OBJECTS: Record<string, DecorationDef> = {
  ...DECORATIONS,
  ...Object.fromEntries(Object.entries(banners.heroes).map(([kind, entry]) => {
    const id = bannerKey(kind as HeroKind);
    return [id, {
      id, defender: kind as HeroKind, name: banners.labels.INFO_SCREEN_TITLE_HERO_FLAG
        .replace('<flag>', banners.labels.HERO_FLAG).replace('<cffcc33><hero></c>', entry.name),
      description: banners.labels.HERO_FLAG_INFO, size: BANNER_SIZE, texture: id,
      art: { ...entry, path: banners.assets[kind as HeroKind].path },
      resource: 'gold', cost: 0, chiefLevel: 0, max: 1,
    } satisfies DecorationDef];
  })),
};
/** The Shop's order. */
export const DECORATION_KINDS: readonly DecorationKind[] = catalog.decorations.map((d) => d.id);
export const FANCY_KINDS: readonly DecorationKind[] = SPARKY.decorations.map((d) => d.id);
const ALL_KINDS = [...DECORATION_KINDS, ...FANCY_KINDS];
/** The client's own Shop tab name and stash dialog. */
export const DECORATION_TEXTS = catalog.texts;
/**
 * Source pixels from an export's origin down to its footprint's centre: the client's plinths and
 * ground patches (statue_base, deco_flowerbox1_base, …) centre about 40 below it.
 */
export const DECORATION_GROUND = 40;
/** World pixels per source pixel, as the native buildings draw. */
export const DECORATION_SCALE = 1.2;

export interface Decoration {
  /** Absent until purchased, false when the owner hides the effect. */
  chargeEffect?: boolean;
  id: number;
  kind: DecorationKind;
  x: number;
  y: number;
}
/** Bought decorations held in the Shop, by kind. */
export type StashedDecorations = Partial<Record<DecorationKind, number>>;

export function overlapsDecoration(
  decorations: readonly Decoration[],
  x: number,
  y: number,
  size: number,
  ignore?: number,
) {
  return decorations.some(
    (d) =>
      d.id !== ignore &&
      x < d.x + PLACED_OBJECTS[d.kind].size &&
      x + size > d.x &&
      y < d.y + PLACED_OBJECTS[d.kind].size &&
      y + size > d.y,
  );
}
export const decorationFootprints = (decorations: readonly Decoration[]) =>
  decorations.map((d) => ({ x: d.x, y: d.y, size: PLACED_OBJECTS[d.kind].size }));
/** Inside the map: decorations may stand on the edge outside the building area. */
export const insideMap = (kind: DecorationKind, x: number, y: number) =>
  Number.isInteger(x) &&
  Number.isInteger(y) &&
  (PLACED_OBJECTS[kind].defender
    ? x >= BUILD_MIN && y >= BUILD_MIN && x + BANNER_SIZE <= BUILD_MAX && y + BANNER_SIZE <= BUILD_MAX
    : x >= 0 && y >= 0 && x + DECORATIONS[kind].size <= MAP_SIZE && y + DECORATIONS[kind].size <= MAP_SIZE);
export const ownedDecorations = (
  decorations: readonly Decoration[],
  stashed: StashedDecorations,
  kind: DecorationKind,
) => decorations.filter((d) => d.kind === kind).length + (stashed[kind] ?? 0);

/** Placed decorations: known kinds, unique ids, on the map and clear of one another. */
export function validDecorations(value: unknown): value is Decoration[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<number>();
  for (const [i, d] of value.entries()) {
    if (
      !d ||
      typeof d !== 'object' ||
      typeof d.kind !== 'string' ||
      !Object.hasOwn(PLACED_OBJECTS, d.kind) ||
      (PLACED_OBJECTS[d.kind].defender && d.chargeEffect !== undefined) ||
      (d.chargeEffect !== undefined && typeof d.chargeEffect !== 'boolean') ||
      !Number.isSafeInteger(d.id) ||
      d.id < 1 ||
      ids.has(d.id) ||
      !insideMap(d.kind, d.x, d.y) ||
      overlapsDecoration(value.slice(0, i), d.x, d.y, PLACED_OBJECTS[d.kind].size)
    )
      return false;
    ids.add(d.id);
  }
  return true;
}
export function validStashedDecorations(value: unknown): value is StashedDecorations {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([kind, count]) => Object.hasOwn(DECORATIONS, kind) && Number.isInteger(count) && count >= 1,
    )
  );
}
/** No kind owned beyond its Shop limit, placed and stashed together. */
export const withinDecorationLimits = (
  decorations: readonly Decoration[],
  stashed: StashedDecorations,
) => ALL_KINDS.every((k) => ownedDecorations(decorations, stashed, k) <= DECORATIONS[k].max);
