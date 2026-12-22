import { expect, test, type Locator } from '@playwright/test';
import controls from '../../reference/hud/collection-19.json' with { type: 'json' };
import menu from '../../reference/hud/building-menu-19.json' with { type: 'json' };
import compactMenu from '../../reference/hud/phone-building-menu-19.json' with { type: 'json' };

async function checkFace(button: Locator, key: 'gold' | 'elixir' | 'dark_elixir', phone = true) {
  const face = `collect_${key}` as const;
  await expect(button).toHaveAttribute('data-face', face);
  await expect(button.locator('span')).toHaveText(controls.label);
  const { path, cell: unit, faces } = phone ? compactMenu : menu;
  const [left, top, right, bottom] = faces[face].slots.TID_BUTTON_COLLECT.bounds;
  const { image, box } = await button.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const label = el.querySelector('span')!.getBoundingClientRect();
    return {
      image: getComputedStyle(el, '::before').backgroundImage,
      box: [label.left - rect.left, label.top - rect.top, label.right - rect.left, label.bottom - rect.top]
        .map((v) => v / rect.width - 0.5),
    };
  });
  expect(image).toContain(path);
  [left, top, right, bottom].forEach((v, i) => expect(box[i]).toBeCloseTo(v / unit, 2));
}

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('the building card collects from all ready mines and leaves Elixir for the village shortcut', async ({ page }, info) => {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  const ids = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    for (const building of m.state.buildings) building.stored = 0;
    m.state.gold = m.state.elixir = 0;
    const mine = makeBuilding(m.state.nextId++, 'goldmine', 24, 14);
    const otherMine = makeBuilding(m.state.nextId++, 'goldmine', 28, 14);
    const collector = makeBuilding(m.state.nextId++, 'collector', 32, 14);
    mine.stored = 12;
    otherMine.stored = 8;
    collector.stored = 18;
    m.state.buildings.push(mine, otherMine, collector);
    m.selected = mine.id;
    m.changed();
    return [mine.id, otherMine.id, collector.id];
  });
  const balances = () =>
    page.evaluate((ids) => {
      const { state } = window.__game.model;
      return {
        gold: state.gold,
        elixir: state.elixir,
        stored: ids.map((id) => state.buildings.find((building) => building.id === id)!.stored),
      };
    }, ids);
  const collect = page
    .locator('.building-context')
    .getByRole('button', { name: 'Collect', exact: true });
  await expect(collect).toBeVisible();
  await expect(collect).toContainText('20 ready');
  await expect(collect).toHaveAttribute('aria-description', /20 Gold from all ready producers/);
  await checkFace(collect, 'gold');
  await expect(page.locator('.building-context .context-art')).toHaveAttribute(
    'src', '/assets/menu-portraits/gold-mine/level-1.webp',
  );
  await page.screenshot({ path: `output/menu-evidence/collection-19/mine-${info.project.name}.png`, animations: 'disabled' });
  await collect.tap();
  const afterTap = { gold: 20, elixir: 0, stored: [0, 0, 18] };
  await expect(collect).toHaveAttribute('data-collect-state', 'waiting');
  expect(await balances()).toEqual(afterTap);

  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await balances()).toEqual(afterTap);
  await page.screenshot({ path: `output/menu-evidence/collection-19/shortcut-${info.project.name}.png` });
  await page.locator('.collect-btn').tap();
  expect(await balances()).toEqual({ gold: 20, elixir: 18, stored: [0, 0, 0] });
  await page.keyboard.press('b');
  await page.locator(`[data-action="select-building:${ids[2]}"]`).tap();
  const context = page.locator('.building-context');
  const collectorArt = '/assets/menu-portraits/elixir-collector/level-1.webp';
  await expect(context.locator('.context-art')).toHaveAttribute('src', collectorArt);
  await checkFace(collect, 'elixir');
  await context.locator('[data-action="info"]').tap();
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', collectorArt);

});

test('Dark Elixir uses the phone face in landscape and the menu sheet on a tablet', async ({ page }, info) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 9;
    const drill = makeBuilding(m.state.nextId++, 'darkdrill', 24, 14);
    drill.stored = 5;
    m.state.buildings.push(drill);
    m.state.dark = 0;
    m.selected = drill.id;
    m.changed();
  });
  const button = page.locator('[data-context-collect]');
  await checkFace(button, 'dark_elixir');
  await page.screenshot({ path: `output/menu-evidence/collection-19/drill-${info.project.name}.png` });
  await page.setViewportSize({ width: 1024, height: 768 });
  await checkFace(button, 'dark_elixir', false);
});

test('full Gold Storage leaves legacy mine overflow available after an upgrade', async ({
  page,
}, info) => {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  const fixture = await page.evaluate(async () => {
    const { collectorProduction } = await import('/src/game/collector-production.ts');
    const m = window.__game.model;
    m.townhall!.level = 5;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    const storage = m.state.buildings.find((b) => b.kind === 'goldstorage')!;
    mine.level = storage.level = 1;
    const overflow = collectorProduction('goldmine', 1).capacity + 500;
    const cap = m.resourceCap('gold');
    mine.stored = overflow;
    m.state.gold = cap - 7;
    m.state.elixir = m.upgradeCost(storage);
    m.addMagicItem('book-of-building');
    m.selected = mine.id;
    m.changed();
    return {
      mine: mine.id,
      storage: storage.id,
      overflow,
      cap,
      collected: m.state.stats.collected,
    };
  });
  const read = () =>
    page.evaluate(({ mine, storage }) => {
      const m = window.__game.model;
      return {
        gold: m.state.gold,
        cap: m.resourceCap('gold'),
        stored: m.state.buildings.find((b) => b.id === mine)!.stored,
        level: m.state.buildings.find((b) => b.id === storage)!.level,
        collected: m.state.stats.collected,
      };
    }, fixture);
  const collect = page.locator(`[data-action="collect-building:${fixture.mine}"]`);
  await collect.tap();
  const full = {
    gold: fixture.cap,
    cap: fixture.cap,
    stored: fixture.overflow - 7,
    level: 1,
    collected: fixture.collected + 7,
  };
  expect(await read()).toEqual(full);
  await collect.tap();
  expect(await read()).toEqual(full);
  await page.screenshot({ path: info.outputPath('full-gold-storage.png'), animations: 'disabled' });

  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await read()).toEqual(full);
  await page.locator('.status-chips [data-action="builders"]').tap();
  await page.locator('[data-action="builder-option:goldstorage,1"]').tap();
  await page.locator(`[data-action="upgrade:${fixture.storage}"]`).tap();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  expect(await read()).toEqual(full);
  await page.locator(`[data-action="book-building:${fixture.storage}"]`).tap();
  const upgraded = await read();
  expect(upgraded).toEqual({ ...full, level: 2, cap: expect.any(Number) });
  expect(upgraded.cap - full.cap).toBeGreaterThanOrEqual(full.stored);

  await page.evaluate((id) => {
    const m = window.__game.model;
    m.selected = id;
    m.changed();
  }, fixture.mine);
  await collect.tap();
  const drained = {
    ...upgraded,
    gold: full.gold + full.stored,
    stored: 0,
    collected: fixture.collected + fixture.overflow,
  };
  expect(await read()).toEqual(drained);
  await collect.tap();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await read()).toEqual(drained);
});

test('village indicators use each producer threshold, swap in place at capacity and collect by touch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 956, height: 440 });
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    m.state.settings.reducedMotion = true;
    m.changed();
    scene.sync();
  });
  await page.screenshot({ path: 'output/menu-evidence/collection-19/home.png' });
  const frames = await page.evaluate(async () => {
    const { model: m, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const buildings = (['goldmine', 'collector', 'darkdrill'] as const).map((kind, i) =>
      makeBuilding(201 + i, kind, 18 + i * 3, 24 - i * 3),
    );
    m.state.buildings = [makeBuilding(1, 'townhall', 12, 12, 18), ...buildings];
    m.state.obstacles = [];
    m.state.nextId = 204;
    m.state.gold = m.state.elixir = m.state.dark = 0;
    const read = (values: number[]) => {
      buildings.forEach((b, i) => { b.stored = values[i]; });
      m.changed();
      scene.sync();
      return buildings.map((b) => {
        const image = scene.bubbles.get(b.id);
        return image ? [image.texture.key, Number(image.frame.name)] : null;
      });
    };
    const below = read([5.99, 5.99, 0.99]);
    const ready = read([6, 6, 1]);
    const before = buildings.map((b) => scene.bubbles.get(b.id));
    const full = read([1000, 1000, 160]);
    const reused = buildings.every((b, i) => scene.bubbles.get(b.id) === before[i]);
    read([1000, 6, 1]);
    const second = makeBuilding(m.state.nextId++, 'collector', 24, 24);
    second.stored = 9;
    m.state.buildings.push(second);
    m.changed();
    scene.sync();
    if (!scene.bubbles.has(second.id)) throw Error('Missing second Elixir indicator');
    const center = scene.bubbles.get(202)!;
    scene.setZoom(scene.baseZoom * 1.8);
    scene.cameras.main.centerOn(center.x, center.y + 35);
    return { below, ready, full, reused };
  });
  expect(frames).toEqual({
    below: [null, null, null],
    ready: [0, 2, 4].map((n) => ['collection', n]),
    full: [1, 3, 5].map((n) => ['collection', n]),
    reused: true,
  });
  await page.waitForFunction(() => window.__game.scene.artSettled);
  await page.screenshot({ path: 'output/menu-evidence/collection-19/indicators.png' });
  const point = await page.evaluate(() => {
    const { scene } = window.__game;
    const bubble = scene.bubbles.get(202)!;
    const camera = scene.cameras.main;
    camera.preRender();
    const p = camera.matrixCombined.transformPoint(bubble.x, bubble.y);
    return {
      x: scene.scale.canvasBounds.left + p.x / scene.scale.displayScale.x,
      y: scene.scale.canvasBounds.top + p.y / scene.scale.displayScale.y,
    };
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect.poll(() => page.evaluate(() => {
    const { scene, model: { state } } = window.__game;
    return [state.gold, state.elixir, state.dark, ...[201, 202, 203, 204].map(id => scene.bubbles.has(id))];
  })).toEqual([0, 15, 0, true, false, true, false]);
});

test('a live hour pays the full mine rate through the wallet and persists exactly once', async ({ page }) => {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { model: m } = window.__game;
    const mine = m.state.buildings.find(b => b.kind === 'goldmine')!;
    mine.level = 1;
    m.state.gold = 0;
    for (const b of m.state.buildings) b.stored = 0;
    const start = m.clock;
    for (let second = 1; second <= 3600; second++) m.tick(start + second * 1000);
    m.changed();
  });
  const collect = page.locator('.collect-btn');
  const amount = page.locator('.resources [data-resource="gold"]');
  await expect(collect).toHaveAttribute('aria-description', /200 Gold/);
  await collect.tap();
  await expect(amount).toHaveText('200');
  await expect(page.locator('.resource-bar.gold [role="progressbar"]')).toHaveAttribute('aria-valuenow', '200');
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(amount).toHaveText('200');
  await expect(collect).toHaveAttribute('data-collect-state', 'waiting');
});
