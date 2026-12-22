import metrics from '../../reference/troops/camp-metrics-19.json' with { type: 'json' };
import type { TroopKind } from './data';
import { TROOP_CLIP_SCALE } from './troop-art';

type SheetName = keyof typeof metrics.troops;

function makeSheet(name: SheetName) {
  const row = metrics.troops[name];
  return {
    key: `camp-${row.texture}-walk`,
    url: `/assets/camp-troops/${row.texture}.webp`,
    /** Larger troops have larger cells, so that all are equally sharp in the village. */
    frames: { frameWidth: row.cell, frameHeight: row.cell },
    size: row.span * TROOP_CLIP_SCALE,
    origin: row.origin,
    top: row.body.top * TROOP_CLIP_SCALE,
    bottom: row.body.bottom * TROOP_CLIP_SCALE,
    bodyWidth: row.body.width * TROOP_CLIP_SCALE,
    center: ((row.body.top + row.body.bottom) * TROOP_CLIP_SCALE) / 2,
    frameMs: row.frameMs,
    walkFrames: row.walkFrames,
    idleFrame: row.walkFrames,
  };
}

export type CampSheet = ReturnType<typeof makeSheet>;
// Build each small level table once. Battle rendering looks up every actor each frame.
const families: Partial<Record<TroopKind, CampSheet[]>> = {};

/** Resolve the same ordinal level as the troop mesh. Adjacent levels often share a clip. */
export function campSheet(kind: TroopKind, level: number) {
  let family = families[kind];
  if (!family) {
    family = [];
    for (const [threshold, name] of metrics.levels[kind]) {
      while (family.length < Number(threshold) - 1) family.push(family[family.length - 1]);
      family.push(makeSheet(name as SheetName));
    }
    families[kind] = family;
  }
  return family[Math.max(0, Math.min(family.length, Math.floor(level)) - 1)];
}

/** Heroes, pets and summoned units have separate artwork. */
export function unitSheet(kind: string, level: number) {
  return Object.hasOwn(metrics.levels, kind) ? campSheet(kind as TroopKind, level) : undefined;
}
