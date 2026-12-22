import index from '../../reference/full-client/menu-portraits.json' with { type: 'json' };

const levels: Readonly<Record<string, number | undefined>> = index.levels;
const pictures: Readonly<Record<string, string[] | undefined>> = index.pictures;

/**
 * The version of a catalog picture for a Shop card or a building's own window. The catalog keeps
 * one pixel per source unit, which those places would stretch up to eight times. Other pictures,
 * and the newest level of a family, already have the size and are returned as they are.
 */
export function largePortrait(image: string) {
  // The production build renames `.png`, so any extension matches.
  const [, folder, level] =
    /\/catalog-native\/([\w-]+)\/level-(\d+)\.\w+$/.exec(image) ??
    /\/buildings\/(cannon)-native\/icon-(\d+)\.\w+$/.exec(image) ??
    [];
  if (Number(level) <= (levels[folder] ?? 0))
    return `/assets/menu-portraits/${folder}/level-${level}.webp`;
  const [, shelf, name] = /^\/assets\/([\w/-]+)\/([\w-]+)\.\w+$/.exec(image) ?? [];
  return pictures[shelf]?.includes(name) ? `/assets/menu-portraits/${shelf}/${name}.webp` : image;
}

/** Families so small that even a list icon stretches their catalog picture. */
const TINY = /\/catalog-native\/(?:wall|bomb|spring-trap)\//;
export const listPortrait = (image: string) => (TINY.test(image) ? largePortrait(image) : image);
