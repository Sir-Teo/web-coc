import index from '../../reference/full-client/world-portraits.json' with { type: 'json' };

type WorldFamily = { slug: string; origins: number[][] };
const families: Readonly<Record<string, WorldFamily | undefined>> = index;

/** Static frame zero uses the same local coordinates as the live village mesh. */
export function worldOrigin(kind: string, level: number) {
  return families[kind]?.origins?.[level - 1];
}

export function worldPortrait(kind: string, level: number) {
  const family = families[kind];
  if (family?.origins?.[level - 1])
    return `/assets/catalog-native/${family.slug}/level-${level}.png`;
}

export const VILLAGE_SCALE = 1.2;
export const villageOffset = (size: number) => -32 * size;
