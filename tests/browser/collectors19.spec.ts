import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ viewport: { width: 1024, height: 720 }, hasTouch: true, reducedMotion: 'reduce' });

test('Town Hall 18 shows each reservoir before and after collection and opens the new forge', async ({ page, browserName }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model, scene, hud } = window.__game;
    model.state.obstacles = [];
    model.state.buildings = [
      makeBuilding(1, 'townhall', 29, 16, 18),
      { ...makeBuilding(2, 'goldmine', 16, 20, 18), stored: 227500 },
      { ...makeBuilding(3, 'collector', 20, 20, 18), stored: 227500 },
      { ...makeBuilding(4, 'darkdrill', 24, 20, 12), stored: 2530 },
      makeBuilding(5, 'blacksmith', 20, 24, 11),
      makeBuilding(6, 'builder', 15, 24),
    ];
    model.state.nextId = 7;
    model.selected = 5;
    model.changed();
    scene.sync();
    hud.render();
  });
  const bodies = () => page.evaluate(() =>
    [2, 3, 4, 5].map(id =>
      [...(window.__game.scene.villageNativePresentation.views.get(id)?.values() ?? [])]
        .map(v => v.signature).join(' ')));
  const expected = (frame: number) => [
    ...['goldmine_lvl18', 'elixir_pump_lvl18', 'darkelixir_pump_lvl12'].map(name =>
      expect.stringMatching(new RegExp(`${name}.*resource=${frame},`))),
    expect.stringContaining('blacksmith_lvl6'),
  ];
  await expect.poll(bodies).toEqual(expected(50));
  await expect(page.locator('#achievement-notice')).toBeEmpty({ timeout: 10000 });
  await page.screenshot({ path: `output/menu-evidence/townhall-19/collectors-${browserName}.png` });
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', '/assets/home-19/blacksmith/portrait.png');
  await expect(page.locator('.info-table')).toContainText('1,700');
  await page.locator('.modal [data-action="close"]').tap();
  await page.evaluate(() => {
    const { model } = window.__game;
    for (const id of [2, 3, 4]) model.collect(id);
  });
  await expect.poll(bodies).toEqual(expected(0));
  expect(errors).toEqual([]);
});
