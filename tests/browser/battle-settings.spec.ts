import { test, expect, type Page } from '@playwright/test';
import { openVillage } from './open-village';
import source from '../../reference/hud/battle-controls-19.json' with { type: 'json' };

test.use({
  viewport: { width: 320, height: 480 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const dir = 'output/menu-evidence/battle-settings-19';
const openSettings = (page: Page) =>
  page.getByRole('button', { name: 'Settings', exact: true }).tap();
const toggle = (page: Page, key: string) => page.locator(`[data-action="${key}"]`);

test('saved attack switches control the next practice and leave the speed selection intact', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => window.__game.model.cycleBattleSpeed());
  await openSettings(page);
  const fast = toggle(page, 'battle-fast-forward');
  await page
    .getByRole('heading', { name: 'Gameplay Settings' })
    .evaluate((el) => el.scrollIntoView());
  await page.screenshot({ path: `${dir}/settings-320.png` });
  for (const key of ['battle-fast-forward', 'screen-shake', 'hide-battle-decorations']) {
    const control = toggle(page, key);
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await control.tap();
    await expect(control).toHaveAttribute('aria-checked', 'false');
  }
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(() => window.__game.model.startBattle(0, true));
  await expect(page.locator('#battle-exit')).toBeVisible();
  await expect(toggle(page, 'battle-speed')).toHaveCount(0);
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      m.cycleBattleSpeed();
      return [
        m.battleSpeed,
        m.state.settings.battleSpeed,
        m.state.settings.screenShake,
        m.state.settings.hideBattleDecorations,
      ];
    }),
  ).toEqual([1, 2, false, false]);
  await page.locator('#battle-exit').tap();
  await openSettings(page);
  await fast.tap();
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__game.model.startBattle(0, true));
  const speed = toggle(page, 'battle-speed');
  await expect(speed).toHaveText('2×');
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(speed).toBeInViewport({ ratio: 1 });
    const [box, label] = await Promise.all([speed.boundingBox(), speed.locator('b').boundingBox()]);
    const [w, h] = source.assets.speed.size;
    const [x, y] = source.speedBounds;
    const [l, t, r, b] = source.slots.speed.Text.bounds;
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height / box!.width).toBeCloseTo(h / w, 2);
    expect(label!.x - box!.x).toBeCloseTo(((l - x) * box!.width) / w, 1);
    expect(label!.y - box!.y).toBeCloseTo(((t - y) * box!.height) / h, 1);
    expect(label!.width).toBeCloseTo(((r - l) * box!.width) / w, 1);
    expect(label!.height).toBeCloseTo(((b - t) * box!.height) / h, 1);
    if (width <= 568) await page.screenshot({ path: `${dir}/speed-${width}.png` });
  }
});

test('practice scenery stays in the local village, with one copy of each defender banner', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  const views = await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    m.state.bannerDefense = true;
    m.state.obstacles = [{ id: 1, kind: 'pine-tree', x: 2, y: 5 }];
    const torch = m.state.nextId++;
    m.state.decorations = [
      { id: torch, kind: 'torch', x: 2, y: 8 },
      { id: m.state.nextId++, kind: 'hero-banner-king', x: 8, y: 8 },
    ];
    const read = () => {
      scene.sync();
      const cursorLabels = [5, 8].map((y) => {
        scene.keyCursor = { x: 2, y };
        return scene.describeKeyCursor();
      });
      scene.keyCursor = null;
      return {
        cursorLabels,
        obstacles: scene.obstacleSprites.size,
        torch: scene.decorationSprites.has(torch),
        banners: scene.bannerSprites.size,
      };
    };
    const home = read();
    m.startBattle(0, true);
    const hidden = read();
    m.returnHome();
    m.toggleDefaultOnSetting('hideBattleDecorations');
    m.startBattle(0, true);
    const visible = read();
    const snapshot = JSON.parse(window.render_game_to_text()).obstacles;
    m.obstacles[0].x++;
    scene.sync();
    const stable = JSON.parse(window.render_game_to_text()).obstacles;
    m.obstacles[0].x--;
    m.returnHome();
    m.startBattle(0);
    return { home, hidden, visible, snapshot, stable, campaign: read() };
  });
  expect(views.home.obstacles).toBeGreaterThan(0);
  expect(views.home.torch).toBe(true);
  expect(views.home.cursorLabels).toEqual(['Tile 3, 6: Tree', 'Tile 3, 9: Torch']);
  expect(views.hidden).toEqual({
    obstacles: 0,
    torch: false,
    banners: 1,
    cursorLabels: ['Tile 3, 6: open ground', 'Tile 3, 9: no deploying here'],
  });
  expect(views.visible).toEqual(views.home);
  expect(views.snapshot).toHaveLength(views.home.obstacles);
  expect(views.stable).toEqual(views.snapshot);
  expect(views.campaign).toEqual({
    obstacles: 0,
    torch: false,
    banners: 0,
    cursorLabels: ['Tile 3, 6: open ground', 'Tile 3, 9: open ground'],
  });
});
