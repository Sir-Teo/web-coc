import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 1024, height: 720 } });

test('the new army buildings share village art and keep sleep marks outside the Castle hitbox', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model, scene, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { iso } = await import('/src/game/scene.ts');
    model.state.obstacles = [];
    model.state.buildings = [
      makeBuilding(1, 'townhall', 29, 29, 19),
      makeBuilding(2, 'clancastle', 19, 19, 15),
      makeBuilding(3, 'herohall', 15, 19, 13),
      makeBuilding(4, 'laboratory', 19, 15, 17),
      makeBuilding(5, 'builder', 33, 29),
    ];
    model.state.nextId = 6;
    model.selected = 2;
    model.changed();
    const p = iso(20, 20);
    scene.cameras.main.centerOn(p.x, p.y - 75);
    scene.sync();
    hud.render();
  });
  const signatures = () => page.evaluate(() => {
    const { scene } = window.__game;
    return [2, 3, 4].map(id =>
      [...(scene.villageNativePresentation.views.get(id)?.values() ?? [])]
        .map(entry => entry.signature).join(' '));
  });
  await expect.poll(signatures).toEqual([
    expect.stringContaining('alliance_castle_lvl15/0/'),
    expect.stringContaining('hero_inn_lvl13'),
    expect.stringContaining('laboratory_lvl17'),
  ]);
  await page.locator('[data-action="castle-mode:sleep"]').tap();
  await expect.poll(async () => (await signatures())[0]).toContain('alliance_castle_lvl15/35/');
  const bounds = await page.evaluate(async () => {
    const { scene, model } = window.__game;
    const { castleBounds } = await import('/src/game/castle-graph.ts');
    const guard = castleBounds(15);
    const sleep = castleBounds(15, 'sleep');
    const hit = scene.nativeBuildingBounds(model.clanCastle!);
    return { guard, sleep, hit, duplicate: scene.castlePresentation.castles.has(2) };
  });
  expect(bounds.sleep[1]).toBeLessThan(bounds.guard[1]);
  expect(bounds.hit).toEqual(bounds.guard);
  expect(bounds.duplicate).toBe(false);
  const evidence = 'output/menu-evidence/townhall-19/';
  await expect(page.locator('#toast')).not.toHaveClass(/show/);
  await expect(page.locator('#achievement-notice')).toBeEmpty();
  await page.screenshot({ path: evidence + 'army-village.png', animations: 'disabled' });
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.castle-defense')).toContainText('Sleep · 0/60');
  for (const item of ['.info-upgrade', '.castle-defense', '.building-maximum'])
    await expect(page.locator(item)).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', '/assets/home-19/clancastle/portrait.png');
  await page.locator('.info-hero img').evaluate((el: HTMLImageElement) => el.decode());
  await page.screenshot({ path: evidence + 'castle-details.png', animations: 'disabled' });
  expect(errors).toEqual([]);
});
