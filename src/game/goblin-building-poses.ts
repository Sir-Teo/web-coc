import paybackArt from '../../reference/hud/payback.json' with { type: 'json' };
import { TILE_HEIGHT, TILE_WIDTH } from './tile-projection';
import source from '../../reference/goblin-buildings/runtime.json' with { type: 'json' };
import { nativeMeshPoses, type NativeMatrix, type NativeMeshGraph } from './native-mesh';
import { GOBLIN_BUILDING_ART, type GoblinBuildingKind } from './goblin-building-art';

export const GOBLIN_BUILDING_GRAPH = source as unknown as NativeMeshGraph;
const fieldScale = TILE_WIDTH / paybackArt.sourceTile[0];
const paybackHallRoot: NativeMatrix = [
  fieldScale, 0, 0, 0, fieldScale,
  -fieldScale * GOBLIN_BUILDING_ART['goblin-townhall'].size * paybackArt.sourceTile[1] / 2,
];

export function goblinBuildingPoses(kind: GoblinBuildingKind, seconds: number, paybackHall = false) {
  const { scale, anchorX, anchorY, export: name } = GOBLIN_BUILDING_ART[kind];
  return nativeMeshPoses(GOBLIN_BUILDING_GRAPH, name, seconds, {}, paybackHall ? paybackHallRoot : [
    scale,
    0,
    -scale * anchorX,
    0,
    scale,
    -scale * anchorY,
  ]);
}
/** Local ground registration is separate from the native foreground clip geometry. */
export function goblinBasePoses(kind: GoblinBuildingKind, paybackHall = false) {
  if (paybackHall) return nativeMeshPoses(GOBLIN_BUILDING_GRAPH, 'townhall_base', 0, { base: false }, paybackHallRoot);
  const {
    base,
    size,
    baseBounds: [left, top, right, bottom],
  } = GOBLIN_BUILDING_ART[kind];
  const sx = (size * 64) / (right - left),
    sy = (size * TILE_HEIGHT) / (bottom - top);
  return nativeMeshPoses(GOBLIN_BUILDING_GRAPH, base, 0, {}, [
    sx,
    0,
    (-sx * (left + right)) / 2,
    0,
    sy,
    (-sy * (top + bottom)) / 2,
  ]);
}
