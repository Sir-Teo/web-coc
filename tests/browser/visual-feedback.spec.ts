import { test, expect } from '@playwright/test';
import controls from '../../reference/hud/collection-19.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
});

test('collections fly from the producer to its counter across camera zoom and pan', async ({
  page,
}) => {
  for (const factor of [0.8, 1.8]) {
    const result = await page.evaluate((factor) => {
      const { model, scene } = window.__game;
      const mine = model.state.buildings.find((b) => b.kind === 'goldmine');
      mine.stored = 300;
      model.state.gold = model.resourceCap('gold') - 300;
      scene.setZoom(scene.baseZoom * factor);
      scene.cameras.main.centerOn(840, 430);
      // Read the reference point after collection so the check itself cannot refresh the camera.
      model.collect(mine.id);
      const origin = scene.screenFor(mine.x + 1.5, mine.y + 1.5);
      origin.y -= 40 * scene.viewZoom;
      const particles = Array.from(document.querySelectorAll<HTMLElement>('.resource-flight'));
      const centers = (nodes: HTMLElement[]) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        });
      for (const p of particles)
        for (const animation of p.getAnimations()) {
          animation.pause();
          animation.currentTime = 0;
        }
      const starts = centers(particles);
      // A camera change during collection must not move particles off their HUD destination.
      scene.cameras.main.centerOn(1020, 630);
      scene.setZoom(scene.baseZoom);
      for (const p of particles)
        for (const animation of p.getAnimations())
          animation.currentTime =
            Number(animation.effect.getTiming().duration) +
            Number(animation.effect.getTiming().delay);
      const ends = centers(particles);
      const target = document
        .querySelector('[data-storage-meter="gold"] > .resource-icon')
        .getBoundingClientRect();
      for (const p of particles) for (const animation of p.getAnimations()) animation.cancel();
      return {
        starts,
        ends,
        origin,
        target: { x: target.x + target.width / 2, y: target.y + target.height / 2 },
      };
    }, factor);
    expect(result.starts).toHaveLength(7);
    for (const p of result.starts) {
      expect(Math.abs(p.x - result.origin.x)).toBeLessThanOrEqual(16);
      expect(Math.abs(p.y - result.origin.y)).toBeLessThanOrEqual(10);
    }
    for (const p of result.ends) {
      expect(p.x).toBeCloseTo(result.target.x, 0);
      expect(p.y).toBeCloseTo(result.target.y, 0);
    }
    // Animation.cancel dispatches cleanup asynchronously, after this evaluate.
    await expect(page.locator('.resource-flight')).toHaveCount(0);
  }
});

test('resource bubbles follow moved producers and stop bobbing with reduced motion', async ({
  page,
}) => {
  const id = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const mine = model.state.buildings.find((b) => b.kind === 'goldmine');
    model.state.settings.reducedMotion = true;
    model.beginEdit();
    model.beginDrag();
    for (let x = 3; x < 22; x++)
      for (let y = 3; y < 22; y++) {
        if (Math.abs(mine.x - x) + Math.abs(mine.y - y) < 5) continue;
        if (!model.canPlace(mine.kind, x, y, mine.id)) continue;
        model.dragTo(mine.id, x, y);
        model.changed();
        scene.sync();
        return mine.id;
      }
    throw new Error('No free producer location');
  });
  const read = () =>
    page.evaluate((id) => {
      const scene = window.__game.scene;
      const bubble = scene.bubbles.get(id);
      const sprite = scene.sprites.get(id);
      return {
        x: bubble.x,
        y: bubble.y,
        expectedX: sprite.x,
        expectedY: sprite.y - sprite.displayHeight * 0.86 - 13,
      };
    }, id);
  const moved = await read();
  expect(moved.x).toBeCloseTo(moved.expectedX, 1);
  expect(moved.y).toBeCloseTo(moved.expectedY, 1);
  await page.waitForTimeout(250);
  expect((await read()).y).toBeCloseTo(moved.y, 1);
});

test('reduced motion suppresses collection flights and removed producers leave no bubbles', async ({
  page,
}) => {
  const state = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const mine = model.state.buildings.find((b) => b.kind === 'goldmine');
    model.state.settings.reducedMotion = true;
    model.state.gold = 0;
    mine.stored = 300;
    model.collect(mine.id);
    if (model.state.gold < 300) throw Error('Expected a real reduced-motion collection');
    model.state.buildings = model.state.buildings.filter((b) => b.id !== mine.id);
    model.changed();
    scene.sync();
    return {
      flights: document.querySelectorAll('.resource-flight').length,
      bubble: scene.bubbles.has(mine.id),
    };
  });
  expect(state).toEqual({ flights: 0, bubble: false });
});

test('real collection flights clean up after finishing and when the viewport changes', async ({
  page,
}) => {
  await page.locator('[data-action="collect"]').last().click();
  await expect(page.locator('.resource-flight').first()).toBeAttached();
  await expect(page.locator('.resource-flight')).toHaveCount(0);
  await page.evaluate(() => {
    const { model } = window.__game;
    const mine = model.state.buildings.find((b) => b.kind === 'goldmine');
    mine.stored = 500;
    model.collect(mine.id);
  });
  await expect(page.locator('.resource-flight').first()).toBeAttached();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.resource-flight')).toHaveCount(0);
});

test('group collection uses the three flight icons and measures each wallet target once', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    scene.paused = true;
    // Load a separate village so setup does not award a chain of upgrade achievements.
    model.state = structuredClone(model.state);
    model.state.gold = model.state.elixir = model.state.dark = 0;
    model.state.obstacles = [];
    model.state.buildings = [
      makeBuilding(1, 'townhall', 19, 19, 9),
      makeBuilding(model.state.nextId++, 'goldstorage', 14, 19),
      makeBuilding(model.state.nextId++, 'elixirstorage', 14, 23),
      makeBuilding(model.state.nextId++, 'darkstorage', 24, 19),
    ];
    for (const [kind, x] of [
      ['goldmine', 12],
      ['goldmine', 16],
      ['collector', 20],
      ['darkdrill', 24],
    ] as const) {
      const producer = makeBuilding(model.state.nextId++, kind, x, 14);
      producer.stored = 20;
      model.state.buildings.push(producer);
    }
    model.changed();
    scene.sync();
    await new Promise<void>((resolve) => window.__game.game.events.once('postrender', () => resolve()));
  });
  await expect(page.locator('[data-storage-meter="dark"]')).toBeVisible();
  const snapshot = await page.evaluate(() => {
    const { model } = window.__game;
    const meters = document.querySelectorAll<HTMLElement>('[data-storage-meter] > .resource-icon');
    let reads = 0;
    for (const icon of meters) {
      const measure = icon.getBoundingClientRect.bind(icon);
      icon.getBoundingClientRect = () => {
        reads++;
        return measure();
      };
    }
    model.collect();
    for (const icon of meters) Reflect.deleteProperty(icon, 'getBoundingClientRect');
    const flights = [...document.querySelectorAll<HTMLElement>('.resource-flight')].map((el) => {
      const animation = el.getAnimations()[0];
      animation.pause();
      animation.currentTime = 405;
      const style = getComputedStyle(el);
      return {
        kind: el.classList[1],
        frame: style.backgroundPositionX,
        art: style.backgroundImage,
      };
    });
    return { reads, flights, balances: [model.state.gold, model.state.elixir, model.state.dark] };
  });
  expect(snapshot.balances).toEqual([40, 20, 20]);
  expect(snapshot.reads).toBe(3);
  for (const [kind, frame] of Object.entries(controls.flight.frames)) {
    const stream = snapshot.flights.filter((f) => f.kind === kind);
    expect(stream).toHaveLength(kind === 'gold' ? 9 : 7);
    for (const f of stream) {
      expect(f.art).toContain(controls.flight.path);
      expect(f.frame).toBe(`${frame.index * 50}%`);
    }
  }
  await page.screenshot({ path: `output/menu-evidence/collection-19/flight-${browserName}.png` });
  const pulses = await page.evaluate(async () => {
    const tokens = [...document.querySelectorAll('.resource-flight')];
    const finished = tokens.map((el) => {
      const animation = el.getAnimations()[0];
      const done = new Promise<void>((resolve) =>
        animation.addEventListener('finish', () => resolve()),
      );
      animation.finish();
      return done;
    });
    await Promise.all(finished);
    return [...document.querySelectorAll('[data-storage-meter] > .resource-icon')].map(
      (icon) => icon.getAnimations().length,
    );
  });
  expect(pulses).toEqual([1, 1, 1]);
  await expect(page.locator('.resource-flight')).toHaveCount(0);
});
