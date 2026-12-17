import { test, expect, type Page } from '@playwright/test';
import construction from '../../reference/shop/construction-19.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
});

const appearance = (page: Page, id?: number) =>
  page.evaluate((id) => {
    const scene = window.__game.scene;
    const im = id === undefined ? scene.ghost : scene.sprites.get(id);
    return (
      im && {
        texture: im.texture.key,
        width: im.displayWidth,
        height: im.displayHeight,
        originX: im.originX,
        originY: im.originY,
      }
    );
  }, id);

test('moving previews preserve artwork and geometry across the building catalog', async ({
  page,
}) => {
  const kinds = await page.evaluate(async () => {
    const { BUILDINGS } = await import('/src/game/data.ts');
    const m = window.__game.model;
    m.state.obstacles = [];
    m.state.settings.reducedMotion = true;
    // Reuse a real building to keep every preview on the same visible tiles.
    m.state.buildings = [m.townhall];
    m.townhall.x = 12;
    m.townhall.y = 12;
    return Object.keys(BUILDINGS);
  });
  expect([...kinds].sort()).toEqual(Object.keys(construction.buildings).sort());
  const missing: string[] = [];
  for (const kind of kinds) {
    // Compare all levels in one browser call; hundreds of protocol round trips
    // can exhaust the test timeout while another rendering suite is running.
    const comparisons = await page.evaluate(async (kind) => {
      const { BUILDINGS } = await import('/src/game/data.ts');
      const { model: m, scene } = window.__game;
      const snapshot = (im) => ({
        texture: im.texture.key,
        width: im.displayWidth,
        height: im.displayHeight,
        originX: im.originX,
        originY: im.originY,
      });
      const levels = Array.from({ length: BUILDINGS[kind].maxLevel }, (_, i) => i + 1);
      await scene.prefetchDeferredArt(
        levels.map((level) => ({
          ...m.state.buildings[0],
          kind,
          level,
        })),
      );
      return levels.map((requestedLevel) => {
        m.cancel();
        const b = m.state.buildings[0];
        b.kind = kind;
        b.level = requestedLevel;
        m.changed();
        scene.sync();
        const placed = snapshot(scene.sprites.get(b.id));
        m.move(b.id);
        scene.sync();
        return { requestedLevel, placed, moving: snapshot(scene.ghost) };
      });
    }, kind);
    const source = construction.buildings[kind as keyof typeof construction.buildings];
    expect(comparisons, kind).toHaveLength(source.gates.length);
    for (const { requestedLevel, placed, moving } of comparisons) {
      if (placed.texture.startsWith('__')) missing.push(`${kind}/${requestedLevel}`);
      expect(moving, `${kind} at level ${requestedLevel}`).toEqual(placed);
    }
  }
  expect(missing).toEqual([]);
});

test('a phone move keeps an upgraded Archer Tower through blocked placement, cancellation and reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const original = await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    const b = m.state.buildings.find((b) => b.kind === 'archertower');
    b.level = 8;
    m.townhall.level = 7;
    m.state.settings.reducedMotion = true;
    m.state.obstacles = [];
    m.selected = b.id;
    m.changed();
    scene.cameras.main.centerOn(896, 490);
    return { id: b.id, x: b.x, y: b.y, gold: m.state.gold, busy: m.busy };
  });
  // The card shows the client's own level 8 portrait.
  await expect(page.locator('.context-art')).toHaveAttribute(
    'src',
    /archer-tower-native\/portrait\/8\.png$/,
  );
  await expect
    .poll(async () => (await appearance(page, original.id))?.texture)
    .toBe('archertower-level-8');
  const placed = await appearance(page, original.id);
  await page.locator(`[data-action="move:${original.id}"]`).click();
  await expect.poll(() => appearance(page)).toEqual(placed);
  const point = async (x: number, y: number) =>
    page.evaluate(
      ({ x, y }) => {
        const scene = window.__game.scene,
          c = scene.cameras.main;
        const rect = scene.game.canvas.getBoundingClientRect();
        return {
          x:
            rect.left +
            ((c.width / 2 + (896 + (x - y) * 32 - c.midPoint.x) * c.zoomX) * rect.width) /
              scene.scale.gameSize.width,
          y:
            rect.top +
            ((c.height / 2 + (112 + (x + y) * 16 - c.midPoint.y) * c.zoomY) * rect.height) /
              scene.scale.gameSize.height,
        };
      },
      { x, y },
    );
  const occupied = await page.evaluate(() => {
    const b = window.__game.model.townhall;
    return { x: b.x + 0.2, y: b.y + 0.2 };
  });
  const blocked = await point(occupied.x, occupied.y);
  await page.mouse.move(blocked.x, blocked.y);
  await expect
    .poll(() => page.evaluate(() => window.__game.scene.ghost?.tintTopLeft))
    .toBe(0xff7272);
  await page.mouse.click(blocked.x, blocked.y);
  expect(await page.evaluate(() => window.__game.model.moving)).toBe(original.id);
  await page.keyboard.press('Escape');
  expect(await appearance(page, original.id)).toEqual(placed);
  await page.evaluate((id) => {
    const m = window.__game.model;
    m.selected = id;
    m.changed();
  }, original.id);
  await page.locator(`[data-action="move:${original.id}"]`).click();
  const destination = await point(19.2, 15.2);
  await page.mouse.move(destination.x, destination.y);
  await expect
    .poll(() => page.evaluate(() => window.__game.scene.ghost?.tintTopLeft))
    .toBe(0xd9ffb0);
  await page.waitForTimeout(150);
  await page.screenshot({
    path: `output/playtest/upgraded-building-move-${test.info().project.name || 'chromium'}.png`,
    animations: 'disabled',
  });
  await page.mouse.click(destination.x, destination.y);
  await expect.poll(() => page.evaluate(() => window.__game.model.moving)).toBeNull();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await appearance(page, original.id)).toEqual(placed);
  expect(
    await page.evaluate((id) => {
      const m = window.__game.model,
        b = m.state.buildings.find((b) => b.id === id);
      return { x: b.x, y: b.y, level: b.level, gold: m.state.gold, busy: m.busy };
    }, original.id),
  ).toEqual({ x: 19, y: 15, level: 8, gold: original.gold, busy: original.busy });
});

test('a paid upgrade completing during a move refreshes both level portraits', async ({ page }) => {
  const id = await page.evaluate(async () => {
    const { model: m, scene } = window.__game;
    scene.paused = true;
    const b = m.state.buildings.find((b) => b.kind === 'goldmine');
    b.level = 2;
    await scene.prefetchDeferredArt([b, { ...b, level: 3 }]);
    m.state.elixir = 100000;
    m.upgrade(b.id);
    m.move(b.id);
    scene.sync();
    return b.id;
  });
  const before = await appearance(page);
  expect(before).toEqual(await appearance(page, id));
  await page.evaluate((id) => {
    const { model: m, scene } = window.__game;
    m.tick(m.state.buildings.find((b) => b.id === id).upgradeEnd);
    scene.sync();
  }, id);
  const after = await appearance(page);
  expect(before.texture).toBe('goldmine-level-2');
  expect(after.texture).toBe('goldmine-level-3');
  expect(after).toEqual(await appearance(page, id));
});

test.describe('Eagle Artillery move preview', () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const { width, height, level } of [
    { width: 390, height: 844, level: 1 },
    { width: 568, height: 320, level: 3 },
  ]) {
    test(`uses a single level-${level} body at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const id = await page.evaluate(async (level) => {
        const { makeBuilding } = await import('/src/game/model.ts');
        const { model, scene } = window.__game;
        const eagle = makeBuilding(model.state.nextId++, 'eagleartillery', 17, 17, level);
        model.townhall.level = 12;
        model.townhall.x = 23;
        model.townhall.y = 17;
        model.state.buildings = [model.townhall, eagle];
        model.state.obstacles = [];
        model.state.settings.reducedMotion = true;
        model.changed();
        scene.cameras.main.centerOn(896, 700);
        return eagle.id;
      }, level);
      const point = (x: number, y: number) =>
        page.evaluate(([x, y]) => window.__game.scene.screenFor(x, y), [x, y]);
      const source = await point(18.4, 18.4);
      await page.touchscreen.tap(source.x, source.y);
      await page.locator(`[data-action="move:${id}"]`).tap();
      const target = await point(15.4, 19.4);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [target],
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: target.x + 4, y: target.y + 1 }],
      });
      await expect
        .poll(() =>
          page.evaluate((id) => {
            const { scene } = window.__game;
            const p = scene.villageNativePresentation;
            const entries = [...(p.views.get(-1)?.values() ?? [])];
            return {
              placedDuplicate: p.views.has(id),
              fallbackAlpha: scene.ghost?.alpha,
              shown: entries.some(({ view }) => view.objects.some((object) => object.visible)),
              level: p.placement?.building.level,
              readyLevels: [...(p.levelsReady.get('eagle') ?? [])],
            };
          }, id),
        )
        .toEqual({
          placedDuplicate: false,
          fallbackAlpha: 0,
          shown: true,
          level,
          readyLevels: expect.arrayContaining([level]),
        });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    });
  }
});

test('all defense settings and crafted tiers have a ready, matching move preview', async ({
  page,
}) => {
  const checked = await page.evaluate(async () => {
    const { BUILDINGS, buildingTexture } = await import('/src/game/data.ts');
    const { CRAFTED_KINDS } = await import('/src/game/crafted-defenses.ts');
    const { spellTowerModes } = await import('/src/game/native-defense-stats.ts');
    const { skeletonTrapFrame } = await import('/src/game/skeleton-art.ts');
    const { model: m, scene } = window.__game;
    m.state.settings.reducedMotion = true;
    m.state.obstacles = [];
    const base = { ...m.townhall!, x: 12, y: 12 };
    const cases = [];
    for (const kind of [
      'xbow',
      'inferno',
      'multigeartower',
      'spelltower',
      'skeletontrap',
      'airsweeper',
      'firespitter',
    ] as const) {
      for (let level = 1; level <= BUILDINGS[kind].maxLevel; level++) {
        const options =
          kind === 'airsweeper'
            ? Array.from({ length: 8 }, (_, direction) => ({ direction }))
            : kind === 'firespitter'
              ? [0, 2, 4, 6].map((direction) => ({ direction }))
              : kind === 'xbow'
                ? ['ground', 'both'].map((xbowMode) => ({ xbowMode }))
                : kind === 'inferno'
                  ? ['single', 'multi'].map((infernoMode) => ({ infernoMode }))
                  : kind === 'multigeartower'
                    ? ['fast', 'long'].map((gearMode) => ({ gearMode }))
                    : kind === 'skeletontrap'
                      ? ['air', 'ground'].map((skeletonMode) => ({ skeletonMode }))
                      : spellTowerModes(level).map((spellMode) => ({ spellMode }));
        for (const option of options) cases.push({ ...base, kind, level, ...option });
      }
    }
    for (const crafted of CRAFTED_KINDS)
      for (const [index, value] of [1, 3, 6, 9].entries())
        cases.push({
          ...base,
          kind: 'craftingstation',
          level: 1,
          crafted,
          craftedModules: { [crafted]: [value, value, value] },
          tier: index + 1,
        });
    await scene.prefetchDeferredArt(cases);
    const failures = [];
    const pose = (im) => [
      im.texture.key,
      im.frame.name,
      im.displayWidth,
      im.displayHeight,
      im.originX,
      im.originY,
    ];
    for (const b of cases) {
      m.cancel();
      m.state.buildings = [b];
      m.changed();
      scene.sync();
      const placed = pose(scene.sprites.get(b.id));
      m.move(b.id);
      scene.sync();
      const preview = pose(scene.ghost);
      const expected = b.crafted
        ? `crafted-${b.crafted}-tier-${b.tier}`
        : buildingTexture(
            b.kind,
            b.level,
            b.direction,
            b.xbowMode,
            b.infernoMode,
            b.spellMode,
            b.gearMode,
          );
      const correct =
        b.kind === 'skeletontrap'
          ? placed[1] === skeletonTrapFrame(b.level, b.skeletonMode, undefined, 0)
          : placed[0] === expected;
      if (
        !correct ||
        placed[0].startsWith('__') ||
        JSON.stringify(placed) !== JSON.stringify(preview)
      )
        failures.push({ kind: b.kind, level: b.level, expected, placed, preview });
    }
    return { count: cases.length, failures };
  });
  expect(checked.count).toBeGreaterThan(100);
  expect(checked.failures).toEqual([]);
});
