import { BUILDINGS, isTrap } from './data';
import { BUILD_MAX, BUILD_MIN, MAP_SIZE } from './grid';
import { DEPLOY_CELLS_PER_TILE, deploymentBoundary } from './boundary-edges';
import { overlapsObstacle, type Obstacle } from './obstacles';
import { overlapsDecoration, type Decoration } from './decorations';
import type { Building, Layout } from './model';

export const SHIFT_DIRECTIONS = {
  nw: [-1, 0],
  ne: [0, -1],
  sw: [0, 1],
  se: [1, 0],
} as const;
export type ShiftDirection = keyof typeof SHIFT_DIRECTIONS;

export const VILLAGE_EDGE = 'Village edge';

export function shiftIssue(
  buildings: readonly Building[],
  dx: number,
  dy: number,
  obstacles: readonly Obstacle[],
  decorations: readonly Decoration[],
) {
  let blocked = '';
  for (const b of buildings) {
    const size = BUILDINGS[b.kind].size;
    const x = b.x + dx,
      y = b.y + dy;
    if (x < BUILD_MIN || y < BUILD_MIN || x + size > BUILD_MAX || y + size > BUILD_MAX)
      return VILLAGE_EDGE;
    if (overlapsObstacle(obstacles, x, y, size)) blocked = 'Blocked by an obstacle';
    if (overlapsDecoration(decorations, x, y, size)) blocked = 'Blocked by a decoration';
  }
  return blocked;
}

// Free half-tile cells reachable from the edge belong to the outside of the
// village. Flood those first, then collect each enclosed landing area once.
function findGaps(grid: Uint8Array) {
  const scale = DEPLOY_CELLS_PER_TILE;
  const width = MAP_SIZE * scale;
  const end = width - scale - 1;
  const queue = new Uint16Array(grid.length);
  let head = 0,
    tail = 0;
  function visit(index: number) {
    if (grid[index]) return;
    grid[index] = 2;
    queue[tail++] = index;
  }
  function flood() {
    while (head < tail) {
      const index = queue[head++];
      const x = index % width,
        y = Math.floor(index / width);
      if (x > scale) visit(index - 1);
      if (x < end) visit(index + 1);
      if (y > scale) visit(index - width);
      if (y < end) visit(index + width);
    }
  }
  for (let i = scale; i <= end; i++) {
    visit(i * width + scale);
    visit(i * width + end);
    visit(scale * width + i);
    visit(end * width + i);
  }
  flood();
  const gaps: { x: number; y: number }[][] = [];
  for (let y = scale + 1; y < end; y++) {
    for (let x = scale + 1; x < end; x++) {
      const index = y * width + x;
      if (grid[index]) continue;
      const first = tail;
      visit(index);
      flood();
      const cells = [];
      for (let i = first; i < tail; i++)
        cells.push({ x: (queue[i] % width) / scale, y: Math.floor(queue[i] / width) / scale });
      gaps.push(cells);
    }
  }
  return gaps;
}

function footprint(b: Building) {
  // Practice restores every building to full health before the first drop.
  return b.kind !== 'wall' && !isTrap(b.kind) && b.kind !== 'tesla';
}

/** Reuse the same union for the scout border and gap markers. Moving one tile,
 * even on an existing object, invalidates it. No per-frame array allocation. */
export class EditorBoundary {
  private previous: { x: number; y: number; size: number }[] = [];
  private grid = new Uint8Array((MAP_SIZE * DEPLOY_CELLS_PER_TILE) ** 2);
  private cached?: { edges: number[][]; gaps: ReturnType<typeof findGaps> };

  read(buildings: readonly Building[]) {
    let i = 0;
    if (this.cached) {
      for (const b of buildings) {
        if (!footprint(b)) continue;
        const old = this.previous[i++];
        if (!old || b.x !== old.x || b.y !== old.y || BUILDINGS[b.kind].size !== old.size) {
          i = -1;
          break;
        }
      }
      if (i === this.previous.length) return this.cached;
    }
    this.previous = buildings
      .filter(footprint)
      .map((b) => ({ x: b.x, y: b.y, size: BUILDINGS[b.kind].size }));
    const edges = deploymentBoundary(this.previous, MAP_SIZE, this.grid);
    return (this.cached = { edges, gaps: findGaps(this.grid) });
  }
}

// A building stays in the owned roster while it is in the tray. History
// retains immutable ID arrays, never copies of the live production timers.
export type EditorStep = { slots: Layout['slots']; stored?: readonly number[] };
export class EditorRoster {
  private buildings?: Building[];
  private ids?: readonly number[];
  private count = 0;
  private placed: Building[] = [];
  private held: Building[] = [];

  read(buildings: Building[], ids?: readonly number[]) {
    if (this.buildings !== buildings || this.ids !== ids || this.count !== buildings.length) {
      this.buildings = buildings;
      this.ids = ids;
      this.count = buildings.length;
      this.held = [];
      if (!ids?.length) this.placed = buildings;
      else {
        const held = new Set(ids);
        this.placed = [];
        for (const b of buildings) (held.has(b.id) ? this.held : this.placed).push(b);
      }
    }
    return this;
  }
  get onMap() {
    return this.placed;
  }
  get inventory() {
    return this.held;
  }
}
