import { enableVillageShortcuts } from '../../scripts/enable-village-shortcuts.mjs';
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
});

test('collecting gold emits twenty world-space coins that follow camera movement', async ({ page }) => {
  const sample = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const mine = model.buildings.find(b => b.kind === 'goldmine');
    model.state.gold = 0;
    mine.stored = 300;
    const center = iso(mine.x + 1.5, mine.y + 1.5);
    scene.cameras.main.centerOn(center.x, center.y - 75);
    const now = scene.time.now / 1000;
    model.collect(mine.id);
    const coins = () => scene.children.list.filter(o => o.visible && o.getData('collectionParticle'));
    const keys = () => new Set(coins().map(o => o.getData('collectionParticle').key)).size;
    scene.collectionEffects.update(now);
    const first = coins()[0];
    const origin = first && { x: first.x, y: first.y };
    scene.collectionEffects.update(now + .155);
    const count = keys();
    const positions = () => coins().map(o => [o.x, o.y]);
    const before = positions();
    scene.cameras.main.scrollX += 60;
    scene.collectionEffects.update(now + .155);
    const after = positions();
    scene.collectionEffects.update(now + 1.46);
    return { count, origin, center, before, after, expired: keys(), gold: model.state.gold };
  });
  expect(sample.count).toBe(20);
  expect(sample.origin).toEqual(sample.center);
  expect(sample.before).toEqual(sample.after);
  expect(sample.before.some(([, y]) => y < sample.center.y - 10)).toBe(true);
  expect(sample.expired).toBe(0);
  expect(sample.gold).toBe(300);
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

test('reduced motion suppresses collection particles and removed producers leave no bubbles', async ({
  page,
}) => {
  const state = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const mine = model.state.buildings.find((b) => b.kind === 'goldmine');
    model.state.settings.reducedMotion = true;
    model.collect(mine.id);
    model.state.buildings = model.state.buildings.filter((b) => b.id !== mine.id);
    model.changed();
    scene.sync();
    return {
      particles: scene.children.list.filter(o => o.visible && o.getData('collectionParticle')).length,
      bubble: scene.bubbles.has(mine.id),
    };
  });
  expect(state).toEqual({ particles: 0, bubble: false });
});

test('turning reduced motion on mid-collection clears live particles', async ({ page }) => {
  const counts = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const mine = model.buildings.find(b => b.kind === 'goldmine');
    const { iso } = await import('/src/game/scene.ts');
    const p = iso(mine.x + 1.5, mine.y + 1.5);
    scene.cameras.main.centerOn(p.x, p.y);
    mine.stored = 500;
    model.state.gold = 0;
    model.collect(mine.id);
    const count = () => scene.children.list.filter(o => o.visible && o.getData('collectionParticle')).length;
    scene.collectionEffects.update(scene.time.now / 1000 + .12);
    const before = count();
    model.state.settings.reducedMotion = true;
    scene.sync();
    return [before, count()];
  });
  expect(counts[0]).toBeGreaterThan(0);
  expect(counts[1]).toBe(0);
});

test('collecting animates the currency icon and leaves its touch target fixed', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = 0;
    const mines = m.state.buildings.filter(b => b.kind === 'goldmine');
    for (const mine of mines) mine.stored = 0;
    mines[0].stored = 100;
    m.changed();
  });
  await expect(page.locator('.resource-bar.gold .resource-amount')).toHaveText('0');
  const shortcut = page.locator('.resource-bar.gold .resource-plus');
  const before = (await shortcut.boundingBox())!;
  await enableVillageShortcuts(page);
  await page.locator('.collect-btn').click();
  const row = page.locator('.resource-bar.gold');
  const credited = await page.evaluate(() => Math.floor(window.__game.model.state.gold));
  expect(credited).toBeGreaterThanOrEqual(100);
  await expect(row.locator('.resource-amount')).toHaveText(String(credited));
  await expect(row).toHaveCSS('animation-name', 'none');
  await expect(row.locator('.resource-svg')).toHaveCSS('animation-name', 'wallet-gold-gain');
  await expect(row.locator('.resource-svg')).toHaveCSS('animation-duration', '0.416667s');
  expect(await shortcut.boundingBox()).toEqual(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(row.locator('.resource-svg')).toHaveCSS('animation-name', 'none');
});
