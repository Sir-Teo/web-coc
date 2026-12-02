import { enableVillageShortcuts } from '../../scripts/enable-village-shortcuts.mjs';
import { expect, test } from '@playwright/test';
import { initialSave, makeBuilding } from '../../src/game/model';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('the building card collects only from the selected mine', async ({ page }, info) => {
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
  await expect(collect).toHaveCSS('background-image', /producer-gold\.webp/);
  await expect(page.locator('.building-context .context-art')).toHaveAttribute(
    'src', '/assets/catalog-native/gold-mine/level-1.png',
  );
  await page.screenshot({ path: info.outputPath('mine-context.png'), animations: 'disabled' });
  await collect.tap();
  const afterTap = { gold: 12, elixir: 0, stored: [0, 8, 18] };
  expect(await balances()).toEqual(afterTap);

  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await balances()).toEqual(afterTap);
  await enableVillageShortcuts(page);
  await page.locator('.collect-btn').tap();
  expect(await balances()).toEqual({ gold: 20, elixir: 18, stored: [0, 0, 0] });
  await page.keyboard.press('b');
  await page.locator(`[data-action="select-building:${ids[2]}"]`).tap();
  const context = page.locator('.building-context');
  const collectorArt = '/assets/catalog-native/elixir-collector/level-1.png';
  await expect(context.locator('.context-art')).toHaveAttribute('src', collectorArt);
  await expect(context.getByRole('button', { name: 'Collect', exact: true })).toHaveCSS('background-image', /producer-elixir\.webp/);
  await context.locator('[data-action="info"]').tap();
  await expect(page.locator('.producer-info .ci-preview img')).toHaveAttribute('src', collectorArt);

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
  await page.getByRole('button', { name: /Confirm upgrade of Gold Storage/ }).tap();
  expect(await read()).toEqual(full);
  await page.getByRole('button', { name: 'Finish with the Book of Building' }).tap();
  await page.getByRole('button', { name: 'Use one Book of Building' }).tap();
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

test('one field icon harvests ready producers of its resource type and survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 956, height: 440 });
  const now = Date.now();
  await page.clock.setFixedTime(now);
  const save = initialSave(now);
  save.tutorial = true;
  save.obstacles = [];
  save.settings.reducedMotion = true;
  save.gold = save.elixir = save.dark = 0;
  save.buildings = [
    makeBuilding(1, 'townhall', 16, 22, 8),
    makeBuilding(2, 'builder', 17, 18),
    { ...makeBuilding(3, 'goldmine', 20, 20), stored: 150 },
    { ...makeBuilding(4, 'goldmine', 26, 22), stored: 8 },
    { ...makeBuilding(5, 'collector', 24, 29), stored: 1000 },
    { ...makeBuilding(6, 'darkdrill', 13, 24), stored: 8 },
    { ...makeBuilding(7, 'goldmine', 26, 26), stored: 5 },
    { ...makeBuilding(8, 'goldmine', 29, 30), stored: 12, upgradeEnd: now + 3600000 },
  ];
  save.nextId = 9;
  await page.addInitScript(state => {
    if (!localStorage.getItem('crown-clan-save-v1'))
      localStorage.setItem('crown-clan-save-v1', JSON.stringify(state));
  }, save);
  await page.goto('/?lazyart');
  const loading = page.locator('#loading');
  await expect(loading).toBeHidden({ timeout: 45000 });
  const read = () => page.evaluate(() => {
    const { model, scene } = window.__game;
    return {
      balances: [model.state.gold, model.state.elixir, model.state.dark],
      stored: model.buildings.slice(2).map(b => Math.floor(b.stored)),
      frames: model.buildings.slice(2).map(b => scene.bubbles.get(b.id)?.frame.name ?? null),
      selected: model.selected,
    };
  });
  const before = await read();
  expect(before.balances).toEqual([0, 0, 0]);
  expect(before.frames.map(v => v === null ? null : Number(v))).toEqual([0, 0, 4, 2, null, null]);
  const point = await page.evaluate(async () => {
    const { scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const base = iso(21.5, 21.5), point = scene.screenFor(21.5, 21.5);
    const icon = scene.bubbles.get(3)!;
    return { x: point.x, y: point.y + (icon.y - base.y) * scene.viewZoom };
  });
  await page.touchscreen.tap(point.x, point.y);
  const after = { ...before, balances: [163, 0, 0], stored: [0, 0, 1000, 8, 0, 12],
    frames: [null, null, before.frames[2], before.frames[3], null, null], selected: null };
  await expect.poll(read).toEqual(after);
  await expect(page.locator('#map-announcer')).toHaveText('Collected 163 gold');
  await expect(page.locator('#toast')).not.toHaveClass(/show/);
  await page.reload();
  await expect(loading).toBeHidden({ timeout: 45000 });
  expect(await read()).toEqual(after);
  const pump = await page.evaluate(() => window.__game.scene.screenFor(25.5, 30.5));
  // A tap on the footprint is below the bubble. With a ready producer it harvests first.
  await page.touchscreen.tap(pump.x, pump.y);
  await expect.poll(async () => (await read()).balances).toEqual([163, 1000, 0]);
  expect((await read()).selected).toBeNull();
  await page.touchscreen.tap(pump.x, pump.y);
  await expect.poll(async () => (await read()).selected).toBe(5);
  const cap = await page.evaluate(() => {
    const m = window.__game.model;
    m.selected = null;
    m.state.elixir = m.resourceCap('elixir');
    m.buildings.find(b => b.id === 5)!.stored = 20;
    m.changed();
    return m.state.elixir;
  });
  await page.touchscreen.tap(pump.x, pump.y);
  await expect.poll(async () => (await read()).selected).toBe(5);
  expect((await read()).balances[1]).toBe(cap);
  expect((await read()).stored[2]).toBe(20);
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.elixir = 0;
    m.changed();
  });
  await page.getByRole('button', { name: 'Edit village layout' }).tap();
  const editPump = await page.evaluate(() => window.__game.scene.screenFor(25.5, 30.5));
  await page.touchscreen.tap(editPump.x, editPump.y);
  expect((await read()).balances[1]).toBe(0);
  expect((await read()).stored[2]).toBe(20);


});
