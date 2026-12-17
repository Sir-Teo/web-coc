import { expect, test } from '@playwright/test';
import { towerVillage } from '../fixtures/towers19';
import { openVillage } from './open-village';

test.use({ hasTouch: true, viewport: { width: 1024, height: 720 } });

test('level 20 walls join and the level 6 coffin changes mode without a second sprite', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, scene, hud } = window.__game;
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 19, 18, 19),
      makeBuilding(2, 'builder', 12, 12),
      makeBuilding(3, 'skeletontrap', 23, 22, 6),
      makeBuilding(4, 'airdefense', 23, 18, 17),
      makeBuilding(5, 'springtrap', 21, 22, 14),
      makeBuilding(6, 'airbomb', 25, 22, 14),
    ];
    m.state.nextId = 7;
    const wall = (x: number, y: number, level = 20) =>
      m.state.buildings.push(makeBuilding(m.state.nextId++, 'wall', x, y, level));
    for (let x = 17; x <= 27; x++) wall(x, 24, x === 22 ? 19 : 20);
    for (let y = 18; y < 24; y++) {
      wall(17, y);
      wall(27, y);
    }
    m.state.gold = 10000000;
    m.selected = 12;
    m.changed();
    scene.sync();
    hud.render();
  });
  const evidence = 'output/menu-evidence/townhall-19/';
  const gold = page.locator('[data-action="wall-upgrade:gold"]');
  await expect(gold).toContainText('10,000,000');
  await gold.tap();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const { model: m, scene } = window.__game;
          const { views } = (scene as any).villageNativePresentation;
          return m.state.buildings
            .filter(
              (b) =>
                b.id > 2 &&
                ![...(views.get(b.id)?.keys() ?? [])].some((k) =>
                  k.includes('home19-' + b.kind + ':'),
                ),
            )
            .map((b) => b.kind);
        }),
      { timeout: 15000 },
    )
    .toEqual([]);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.selected = 3;
    m.changed();
    hud.render();
  });
  await page.getByRole('button', { name: 'Switch Skeleton Trap to air mode', exact: true }).tap();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scene } = window.__game;
        const { views } = (scene as any).villageNativePresentation;
        return [scene.sprites.get(3)?.visible, views.get(3)?.values().next().value?.signature];
      }),
    )
    .toEqual([false, expect.stringContaining('troop_trap_air_lvl5_setup')]);
  await page.screenshot({ path: evidence + 'walls.png' });
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.info-hero')).toContainText('Air mode');
  await expect(page.locator('.info-hero img').first()).toHaveAttribute(
    'src',
    '/assets/home-19/skeletontrap/air.png',
  );
  await expect(page.locator('.info-table tr').filter({ hasText: 'Skeletons' })).toContainText('6');
  await page
    .locator('.info-hero img')
    .first()
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.locator('.info-hero').evaluate(async (el) => {
    await Promise.all(
      el
        .closest('[role=dialog]')
        ?.getAnimations({ subtree: true })
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})) ?? [],
    );
  });
  const banner = page.locator('.info-upgrade');
  await expect(banner).toBeInViewport({ ratio: 1 });
  await expect(banner).toHaveCSS('background-image', /info-maximum/);
  const stats = await page.locator('.info-table').boundingBox();
  const status = await banner.boundingBox();
  expect(status!.x).toBeCloseTo(stats!.x, 0);
  expect(status!.width).toBeCloseTo(stats!.width, 0);
  expect(status!.y).toBeGreaterThan(stats!.y + stats!.height);
  await expect(page.locator('#toast')).toHaveCSS('opacity', '0');
  await page.screenshot({ path: evidence + 'air-coffin.png' });
  await page.setViewportSize({ width: 320, height: 568 });
  await banner.scrollIntoViewIfNeeded();
  await expect(banner).toBeInViewport({ ratio: 1 });
  expect(await banner.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('Town Hall 19 defenses share the map and follow both Multi-Gear and X-Bow modes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (res) => { if (res.status() >= 400) errors.push(res.url()); });
  await page.addInitScript((save) => {
    localStorage.setItem('crown-clan-save-v1', save);
  }, JSON.stringify(towerVillage()));
  await page.goto('/?lazyart');
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(async () => {
    const { iso } = await import('/src/game/scene.ts');
    const { model: m, scene, hud } = window.__game;
    m.selected = 3;
    m.changed();
    scene.sync();
    hud.render();
    const center = iso(22, 22);
    scene.cameras.main.centerOn(center.x, center.y - 35);
  });
  const modes = () => page.evaluate(() => {
    const scene = window.__game.scene as any;
    const views = scene.villageNativePresentation.views;
    return {
      missing: [2, 3, 6, 7].filter(id => !views.get(id)?.size || scene.sprites.get(id)?.visible),
      mode: views.get(3)?.values().next().value?.signature,
      residents: [0, 1, 2].filter(i => scene.nativeDefenses.views.get(`7:defender:${i}`)?.prefix.includes('/residents/')).length,
      tesla: scene.teslaPresentation.towers.has(5),
      xbow: scene.xbowPresentation.signatures.get(4),
    };
  });
  await expect.poll(modes, { timeout: 20000 }).toMatchObject({
    missing: [], residents: 3, tesla: true, xbow: expect.stringContaining('14:ground'),
    mode: expect.stringContaining('merged_cat_archer_lvl4'),
  });
  await page.screenshot({ path: 'output/menu-evidence/townhall-19/towers.png' });
  await page.getByRole('button', { name: 'Switch Multi-Gear Tower to Fast Attack mode' }).tap();
  await expect.poll(modes).toMatchObject({ mode: expect.stringContaining('merged_cat_cannon_lvl4') });
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', '/assets/home-19/multigeartower/alternate.png');
  await expect(page.locator('.info-table tr').filter({ hasText: 'Damage per second' })).toContainText('770');
  const gear = page.getByRole('group', { name: 'Multi-Gear Tower attack mode' });
  const fast = gear.getByRole('button', { name: 'Fast Attack 8 tiles' });
  const long = gear.getByRole('button', { name: 'Long Range 12 tiles' });
  await expect(fast).toHaveAttribute('aria-pressed', 'true');
  await fast.tap();
  await expect(fast).toHaveAttribute('aria-pressed', 'true');
  await long.tap();
  await expect(long).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', '/assets/home-19/multigeartower/portrait.png');
  await expect(page.locator('.info-table tr').filter({ hasText: 'Damage per second' })).toContainText('430');
  await expect.poll(modes).toMatchObject({ mode: expect.stringContaining('merged_cat_archer_lvl4') });
  await fast.tap();
  await expect(page.locator('.info-table tr').filter({ hasText: 'Shots per burst' })).toContainText('4');
  await expect(page.locator('.info-table th')).toHaveCount(2);
  await expect(page.locator('.info-upgrade')).toBeInViewport({ ratio: 0.99 });
  await page.locator('.info-hero img').evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: 'output/menu-evidence/townhall-19/fast-attack.png', animations: 'disabled' });
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.selected = 4;
    m.changed();
    hud.render();
  });
  await page.locator('[data-action="xbow-mode"]').tap();
  await expect.poll(modes).toMatchObject({ xbow: expect.stringContaining('14:both') });
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', '/assets/home-19/xbow/alternate.png');
  await expect(page.locator('.info-table')).toContainText('11.5 tiles');
  await expect(page.locator('.info-table th')).toHaveCount(2);
  await expect(page.locator('.info-upgrade')).toBeInViewport({ ratio: 0.99 });
  await page.locator('.info-hero img').evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: 'output/menu-evidence/townhall-19/ground-air.png', animations: 'disabled' });
  expect(errors).toEqual([]);
});
