import { expect, it } from 'vitest';
import { cameraBounds, guideFrame } from '../src/game/practice-framing';
import { FULL_MAP_WORLD as world, isoInto, TERRAIN_SCALE } from '../src/game/village-projection';

const view = {
  world,
  canvas: { left: 0, top: 0, right: 320, bottom: 568 },
  screen: { x: 160, y: 284 },
  target: isoInto({ x: 0, y: 0 }, 26, 26),
  radius: 2,
  blockers: [],
  zoom: 0.4,
  minZoom: 0.25,
  maxZoom: 0.8,
};

it('preserves the normal camera limits and keeps guided pans on painted terrain', () => {
  const normal = cameraBounds(world, 800, 1200, false);
  expect(normal).toEqual({
    left: world.left + 400 - 224,
    right: world.left + world.width - 400 + 224,
    top: 600 - 224,
    bottom: world.height - 600 + 224,
  });
  const guided = cameraBounds(world, 800, 1200, true);
  const edge = (TERRAIN_SCALE - 1) / 2;
  expect(guided.left).toBeLessThan(normal.left);
  expect(guided.left - 400).toBeGreaterThan(world.left - world.width * edge);
  expect(guided.right + 400).toBeLessThan(world.left + world.width * (1 + edge));
  expect(guided.bottom + 600).toBeLessThan(world.height * (1 + edge));
  expect(guided.top).toBe(normal.top);
});

it('leaves a clear target alone and pans before changing the player’s zoom', () => {
  expect(guideFrame(view)).toEqual({ ...view.screen, zoom: view.zoom });
  const frame = guideFrame({
    ...view,
    blockers: [{ left: 0, top: 280, right: 320, bottom: 568 }],
  })!;
  expect(frame.zoom).toBe(view.zoom);
  expect(frame.x).toBe(view.screen.x);
  expect(frame.y).toBeLessThan(260);
});

it('can magnify a southern deployment to expose the whole ring above the tray', () => {
  const frame = guideFrame({
    ...view,
    target: isoInto({ x: 0, y: 0 }, 50, 50),
    blockers: [{ left: 0, top: 300, right: 320, bottom: 568 }],
  })!;
  expect(frame.zoom).toBeGreaterThan(view.zoom);
  expect(frame.zoom).toBeLessThanOrEqual(view.maxZoom);
  expect(frame.y + 2 * 16 * Math.SQRT2 * 1.06 * frame.zoom).toBeLessThan(300);
});

it('zooms out for large markers and avoids moving the camera for an unusable viewport', () => {
  const frame = guideFrame({ ...view, radius: 10 })!;
  expect(frame.zoom).toBeLessThan(view.zoom);
  expect(frame.zoom).toBeGreaterThanOrEqual(view.minZoom);
  expect(guideFrame({ ...view, zoom: 0 })).toBeUndefined();
  expect(guideFrame({ ...view, blockers: [view.canvas] })).toBeUndefined();
});
