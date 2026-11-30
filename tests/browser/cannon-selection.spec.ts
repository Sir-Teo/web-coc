import { expect, test, type Page } from '@playwright/test';
import frame from '../../reference/hud/selected-cannon.json' with { type: 'json' };

test.use({ viewport: { width: 960, height: 540 }, hasTouch: true, isMobile: true });

async function selectCannon(page: Page, gold: number) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  const fixture = await page.evaluate(async balance => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model, scene } = window.__game;
    const cannon = makeBuilding(5, 'cannon', 24, 24, 7);
    const geared = { ...makeBuilding(6, 'cannon', 13, 27, 7), geared: true };
    model.state.buildings = [makeBuilding(1, 'townhall', 16, 22, 8), cannon, geared,
      makeBuilding(2, 'builder', 17, 18), makeBuilding(3, 'goldstorage', 16, 27, 10)];
    model.state.nextId = 7;
    model.state.obstacles = [];
    model.state.gold = balance;
    model.selected = null;
    model.changed();
    scene.sync();
    scene.cameras.main.centerOn(scene.sprites.get(cannon.id)!.x, scene.sprites.get(cannon.id)!.y);
    scene.clampCamera();
    return { point: scene.screenFor(25.5, 25.5), cost: model.upgradeCost(cannon) };
  }, gold);
  await page.touchscreen.tap(fixture.point.x, fixture.point.y - 8);
  await expect(page.locator('.cannon-title')).toHaveText('Cannon (Level 7)');
  return fixture.cost;
}

test('select, inspect, decline and confirm the two-command Cannon upgrade', async ({ page }) => {
  const gold = 1000000;
  const cost = await selectCannon(page, gold);
  const info = page.locator('.cannon-command-info'), upgrade = page.locator('.cannon-command-upgrade');
  const status = () => page.evaluate(() => {
    const { model } = window.__game;
    return [model.state.gold, model.busy, !!model.buildings.find(b => b.id === 5)!.upgradeEnd];
  });
  for (const [control, point] of [[info, frame.centers.info], [upgrade, frame.centers.upgrade]] as const) {
    const r = (await control.boundingBox())!;
    expect(Math.abs(r.x + r.width / 2 - point[0])).toBeLessThan(2);
    expect(Math.abs(r.y + r.height / 2 - point[1])).toBeLessThan(2);
  }
  const before = await info.boundingBox();
  await page.evaluate(() => {
    const { scene } = window.__game;
    scene.cameras.main.scrollX += 65;
    scene.clampCamera();
  });
  await expect.poll(() => info.boundingBox()).toEqual(before);
  await info.tap();
  await expect(page.locator('.info-hero')).toContainText('Cannon');
  await page.keyboard.press('Escape');
  await expect(info).toBeFocused();
  await upgrade.tap();
  const dialog = page.getByRole('dialog', { name: 'Upgrade to level 8?' });
  await expect(dialog).toContainText('Upgrade time');
  await expect(dialog).toContainText('Damage per second');
  await expect.poll(status).toEqual([gold, 0, false]);
  await dialog.getByRole('button', { name: 'Close' }).tap();
  await expect(upgrade).toBeFocused();
  await expect.poll(status).toEqual([gold, 0, false]);
  await upgrade.tap();
  await dialog.locator('[data-action^="cannon-upgrade-commit:"]').tap();
  await expect(dialog).toHaveCount(0);
  await expect.poll(status).toEqual([gold - cost, 1, true]);
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await expect.poll(status).toEqual([gold - cost, 1, true]);
});

test('declining a missing-gold offer returns to the same Cannon review', async ({ page }) => {
  await selectCannon(page, 0);
  await page.locator('.cannon-command-upgrade').tap();
  await page.locator('[data-action^="cannon-upgrade-commit:"]').tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(page.locator('.cannon-upgrade-window')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.cannon-command-upgrade')).toBeFocused();
  expect(await page.evaluate(() => {
    const m = window.__game.model; return [m.selected, m.state.gold, m.busy];
  })).toEqual([5, 0, 0]);
});

test('a player with a busy builder can review an upgrade and leave with the gold intact', async ({ page }) => {
  const gold = 1_000_000;
  await selectCannon(page, gold);
  await page.evaluate(() => {
    const m = window.__game.model;
    const storage = m.buildings.find(b => b.kind === 'goldstorage')!;
    storage.level = 1;
    m.state.elixir = 5_000;
    m.upgrade(storage.id);
  });
  const upgrade = page.locator('.cannon-command-upgrade');
  await upgrade.tap();
  const dialog = page.getByRole('dialog', { name: 'Upgrade to level 8?' });
  await expect(dialog.getByRole('status')).toHaveText('All builders are busy.');
  await expect(dialog.getByRole('button', { name: /Upgrade Cannon for/ })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Close' }).tap();
  await expect(upgrade).toBeFocused();
  const result = await page.evaluate(() => {
    const m = window.__game.model;
    return { gold: m.state.gold, busy: m.busy, jobs: m.buildings.filter(b => b.upgradeEnd).map(b => b.kind) };
  });
  expect(result).toEqual({ gold, busy: 1, jobs: ['goldstorage'] });
});
