import { CASTLE_ART, CASTLE_LEVELS, CASTLE_CONTROLS, castleClock, castleStats } from './castle-art';
import {
  nativeScenePoses,
  nativeVertices,
  type NativeScenePose,
  type NativeMeshGraph,
  type NativeMatrix,
} from './native-mesh';
import { LazyGraph, artBoxBounds } from './lazy-graph';

/**
 * The Clan Castle's original scene graph, about a megabyte of it. It is kept out of
 * `castle-art.ts` so that naming a castle texture or reading its stats — which the
 * simulation does — never parses the artwork, and it loads with the Clan Castle and Dark
 * Elixir Storage art families (the storage borrows its scaffold) rather than at startup.
 */
const CASTLE_SOURCE = new LazyGraph<NativeMeshGraph>(
  'Clan Castle',
  () => import('../../reference/garrison/castle.json'),
);
export const loadCastleArt = () => CASTLE_SOURCE.load();
export const castleArtLoaded = () => CASTLE_SOURCE.loaded;
export const castleGraph = () => CASTLE_SOURCE.get();
export function castlePoses(
  level: number,
  state: 'guard' | 'sleep' | 'ruin' | 'constructing' | 'upgrading' = 'guard',
) {
  const row = CASTLE_LEVELS[level - 1];
  if (!row) throw Error(`Unsupported Clan Castle level: ${level}`);
  const root: NativeMatrix = [1.2, 0, 0, 0, 1.2, -96];
  // Frame 35 of the 24 fps body clip has all three Zs visible at every tier.
  // Hold that pose so changing modes costs one redraw, even with motion enabled.
  const sample = (name: string) =>
    nativeScenePoses(
      castleGraph(),
      name,
      castleClock(state === 'sleep' && name === row.body),
      CASTLE_CONTROLS,
      root,
    );
  if (state === 'ruin') return sample(row.rubble);
  return [
    ...sample(row.base),
    ...sample(state === 'constructing' ? row.construction : row.body),
    ...(state === 'upgrading' ? sample(row.scaffold) : []),
  ];
}

const boundsCache = new Map<string, [number, number, number, number]>();
/** Bounds of the exact displayed source pose, including construction/scaffold/ruin variants. */
export function castleBounds(
  level: number,
  state: 'setup' | 'sleep' | 'ruin' | 'constructing' | 'upgrading' = 'setup',
): [number, number, number, number] {
  const key = `${level}:${state}`;
  const cached = boundsCache.get(key);
  if (cached) return cached;
  if (!castleStats(level)) throw Error(`Unsupported Clan Castle level: ${level}`);
  if (!CASTLE_SOURCE.loaded || !CASTLE_LEVELS[level - 1]) return artBoxBounds(CASTLE_ART);
  return cacheCastleBounds(level, state, castlePoses(level, state === 'setup' ? 'guard' : state));
}

// The level 15 graph can be evicted with its village pack. Keep only the measured boxes.
export function cacheCastleBounds(
  level: number, state: 'setup' | 'sleep' | 'ruin' | 'constructing' | 'upgrading',
  sample: NativeScenePose[],
) {
  const key = `${level}:${state}`;
  const bounds: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  const visit = (poses: NativeScenePose[]) => {
    for (const pose of poses) {
      if ('group' in pose) visit(pose.group);
      else {
        const vertices = nativeVertices(pose);
        for (let i = 0; i < vertices.length; i += 4) {
          bounds[0] = Math.min(bounds[0], vertices[i]);
          bounds[1] = Math.min(bounds[1], vertices[i + 1]);
          bounds[2] = Math.max(bounds[2], vertices[i]);
          bounds[3] = Math.max(bounds[3], vertices[i + 1]);
        }
      }
    }
  };
  visit(sample);
  if (!bounds.every(Number.isFinite)) throw Error('Empty original Clan Castle pose');
  boundsCache.set(key, bounds);
  return bounds;
}
