import controls from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import { TERRAIN_SCALE, WORLD } from './village-projection';

type Point = { x: number; y: number };
type Rect = { left: number; top: number; right: number; bottom: number };

export const GUIDE_PULSE = 0.06;
export const GUIDE_STROKE = 3;
const margin = 224;

// Wide phones can put the easternmost markers directly beneath the wallet.
// Stay one world pixel inside the painted surround when shifting them away.
function surround(span: number) {
  return Math.floor((span * (TERRAIN_SCALE - 1)) / 2) - 1;
}

// Both ordinary camera movement and the tutorial must respect the same terrain limits.
export function cameraBounds(world: typeof WORLD, width: number, height: number, useSurround: boolean) {
  const side = useSurround ? surround(world.width) : margin;
  const base = useSurround ? surround(world.height) : margin;
  const insetX = Math.min(width / 2 - side, world.width / 2);
  return {
    left: world.left + insetX,
    right: world.left + world.width - insetX,
    top: Math.min(height / 2 - margin, world.height / 2),
    bottom: Math.max(world.height - height / 2 + base, world.height / 2),
  };
}

/** Maximum painted ring in CSS pixels, including the stroke and rounding. */
export function guideRingExtent(radius: number, zoom: number) {
  const extent = ((Math.max(0.8, radius) * WORLD.tw) / Math.SQRT2) * (1 + GUIDE_PULSE);
  return {
    x: (extent + GUIDE_STROKE / 2) * zoom + 2,
    y: (extent / 2 + GUIDE_STROKE / 2) * zoom + 2,
  };
}

const arrow = controls.assets.arrow;
const peak = Math.ceil(
  Math.max(...arrow.source.motion.map(([scale, dy]) => -arrow.source.origin[1] * scale - dy)),
);

// Include the tip gap and the highest bounce. A fixed envelope avoids moving
// the camera on every frame of the animation or when reduced motion changes.
export function guideArrowSize(width: number, height: number) {
  const w = Math.round(Math.max(40, Math.min(84, Math.min(width, height) * 0.125)));
  return { width: w, height: Math.ceil((peak * w) / arrow.size[0]) + 6 };
}

interface GuideView {
  world: typeof WORLD;
  canvas: Rect;
  blockers: Rect[];
  arrow?: ReturnType<typeof guideArrowSize>;
  target: Point;
  screen: Point;
  radius: number;
  zoom: number;
  minZoom: number;
  maxZoom: number;
}

/** Closest reachable center outside the HUD. The extrema are either the current
 * position, a map limit or the edge of a padded control. No camera mutations. */
function placement(view: GuideView, zoom: number, centerOnly?: number) {
  const { canvas, blockers, screen, world, target } = view;
  const width = canvas.right - canvas.left;
  const height = canvas.bottom - canvas.top;
  const bounds = cameraBounds(world, width / zoom, height / zoom, true);
  const midX = canvas.left + width / 2;
  const midY = canvas.top + height / 2;
  const extent = guideRingExtent(view.radius, zoom);
  // The arrow is narrower than a spell ring. Protect the two shapes
  // separately so the pointer can fit between adjacent top panels.
  const ringX = centerOnly ?? Math.max(14, extent.x);
  const ringY = centerOnly ?? Math.max(14, extent.y);
  const pointer = !centerOnly && view.arrow;
  const halfWidth = pointer ? pointer.width / 2 + 2 : 0;
  const above = pointer ? pointer.height + 2 : 0;
  const padX = Math.max(ringX, halfWidth);
  const left = Math.max(canvas.left + padX, midX + (target.x - bounds.right) * zoom);
  const right = Math.min(canvas.right - padX, midX + (target.x - bounds.left) * zoom);
  const top = Math.max(
    canvas.top + Math.max(ringY, above),
    midY + (target.y - bounds.bottom) * zoom,
  );
  const bottom = Math.min(canvas.bottom - ringY, midY + (target.y - bounds.top) * zoom);
  if (left > right || top > bottom) return;
  const xs = [Math.max(left, Math.min(right, screen.x))];
  const ys = [Math.max(top, Math.min(bottom, screen.y))];
  const excluded: Rect[] = [];
  function exclude(rect: Rect, x: number, up: number, down: number) {
    const l = rect.left - x,
      r = rect.right + x;
    const t = rect.top - down,
      b = rect.bottom + up;
    if (r <= left || l >= right || t >= bottom || b <= top) return;
    excluded.push({ left: l, right: r, top: t, bottom: b });
    if (l >= left) xs.push(l);
    if (r <= right) xs.push(r);
    if (t >= top) ys.push(t);
    if (b <= bottom) ys.push(b);
  }
  for (const rect of blockers) {
    exclude(rect, ringX, ringY, ringY);
    if (pointer && (halfWidth > ringX || above > ringY)) exclude(rect, halfWidth, above, 2);
  }
  let best;
  let distance = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const d = (x - screen.x) ** 2 + (y - screen.y) ** 2;
      if (
        d >= distance ||
        excluded.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)
      )
        continue;
      best = { x, y, zoom };
      if (d === 0) return best;
      distance = d;
    }
  }
  return best;
}

export function guideFrame(view: GuideView) {
  if (
    !(view.zoom > 0 && view.minZoom > 0 && view.maxZoom >= view.minZoom) ||
    !Number.isFinite(view.zoom) ||
    !Number.isFinite(view.maxZoom)
  )
    return;
  const current = placement(view, view.zoom);
  if (current) return current;
  // A southern target may need more zoom to clear the tray, a wide spell less.
  // Try nearby scales first. Only the chosen position reaches the renderer.
  let smaller = view.zoom,
    larger = view.zoom;
  while (smaller > view.minZoom || larger < view.maxZoom) {
    if (smaller > view.minZoom) {
      smaller = Math.max(view.minZoom, smaller / 1.06);
      const frame = placement(view, smaller);
      if (frame) return frame;
    }
    if (larger < view.maxZoom) {
      larger = Math.min(view.maxZoom, larger * 1.06);
      const frame = placement(view, larger);
      if (frame) return frame;
    }
  }
  return placement(view, view.zoom, 14) ?? placement(view, view.zoom, 6);
}
