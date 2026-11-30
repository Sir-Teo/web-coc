import { expect, test, type Page } from '@playwright/test';
import frame from '../../reference/hud/selected-cannon.json' with { type: 'json' };
import infoFrame from '../../reference/hud/cannon-info.json' with { type: 'json' };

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
  await expect(page.getByRole('dialog', { name: 'Cannon Level 7' })).toBeVisible();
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

test('Cannon Info places the preview, stats and all three footer controls inside the captured frame', async ({ page }) => {
  await selectCannon(page, 1_000_000);
  const info = page.locator('.cannon-command-info');
  const village = () => page.evaluate(() => {
    const m = window.__game.model;
    return { gold: m.state.gold, busy: m.busy, army: m.state.army,
      cannons: m.buildings.filter(b => b.kind === 'cannon').map(b => [b.level, b.hp]) };
  });
  const initial = await village();
  await info.tap();
  const dialog = page.getByRole('dialog', { name: 'Cannon Level 7' });
  const parts = { dialog, preview: dialog.locator('.ci-preview'), stats: dialog.locator('.ci-well'),
    hammer: dialog.locator('.ci-item'), upgrade: dialog.locator('.ci-upgrade'), time: dialog.locator('.ci-time') };
  for (const key of Object.keys(parts) as (keyof typeof parts)[]) {
    const box = (await parts[key].boundingBox())!;
    const expected = infoFrame.rectangles[key];
    const edges = [box.x, box.y, box.x + box.width, box.y + box.height];
    const reference = [expected[0], expected[1], expected[0] + expected[2], expected[1] + expected[3]];
    edges.forEach((edge, i) => expect(Math.abs(edge - reference[i]), key).toBeLessThanOrEqual(2));
  }
  await expect(dialog.locator('.ci-tiles dd')).toHaveText(['730', '40', '9 Tiles', 'Single Target', 'Ground']);
  await expect(parts.hammer).toBeDisabled();
  await expect(parts.upgrade).toHaveAccessibleName('Upgrade Cannon for 160,000 gold');
  await expect(parts.time).toContainText('3h');
  const stats = dialog.getByRole('button', { name: 'Cannon stats' });
  const details = dialog.getByRole('button', { name: 'Cannon details' });
  await details.tap();
  await expect(dialog.locator('.ci-content')).toContainText('Cannons are great for point defense.');
  await expect(dialog.locator('table')).toContainText('Damage per hit');
  await details.press('ArrowLeft');
  await expect(stats).toBeFocused();
  await expect(stats).toHaveAttribute('aria-pressed', 'true');
  const content = (await dialog.locator('.ci-content').boundingBox())!;
  const y = content.y + content.height / 2;
  await page.mouse.move(content.x + content.width * .8, y);
  await page.mouse.down();
  await page.mouse.move(content.x + content.width * .2, y, { steps: 6 });
  await page.mouse.up();
  await expect(details).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(info).toBeFocused();
  await info.tap();
  await expect(stats).toHaveAttribute('aria-pressed', 'true');
  expect(await village()).toEqual(initial);
});

test('Cannon Info can spend one Hammer and cancel a gold shortfall from the details page', async ({ page }) => {
  await selectCannon(page, 0);
  await page.locator('.cannon-command-info').tap();
  const dialog = page.locator('.cannon-info');
  await dialog.getByRole('button', { name: 'Cannon details' }).tap();
  await dialog.locator('.ci-upgrade').tap();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(dialog.getByRole('button', { name: 'Cannon details' })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('.ci-upgrade')).toBeFocused();
  await page.evaluate(() => { const m = window.__game.model; m.addMagicItem('hammer-of-building'); m.changed(); });
  await dialog.locator('.ci-item').tap();
  await expect(dialog.locator('.ci-item')).toHaveAccessibleName('Confirm Hammer of Building');
  expect(await page.evaluate(() => window.__game.model.magicItemCount('hammer-of-building'))).toBe(1);
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await page.locator('.cannon-command-info').tap();
  await expect(dialog.locator('.ci-item')).toHaveAccessibleName('Upgrade instantly with the Hammer of Building');
  await dialog.locator('.ci-item').tap();
  await dialog.getByRole('button', { name: 'Confirm Hammer of Building' }).tap();
  await expect(dialog).toHaveAccessibleName('Cannon Level 8');
  const state = await page.evaluate(() => {
    const m = window.__game.model;
    return [m.selected, m.buildings.find(b => b.id === m.selected)?.level, m.magicItemCount('hammer-of-building'), m.state.gold, m.busy];
  });
  expect(state).toEqual([5, 8, 0, 0, 0]);
  await expect(dialog.locator('.ci-item')).toBeDisabled();
});

test('Cannon Info keeps stat values and actions visible on a short phone and a narrow phone', async ({ page }) => {
  await selectCannon(page, 1_000_000);
  await page.locator('.cannon-command-info').tap();
  const dialog = page.locator('.cannon-info');
  for (const viewport of [{ width: 568, height: 320 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(viewport);
    await expect(dialog.locator('.ci-time')).toBeInViewport({ ratio: 1 });
    await expect(dialog.locator('.ci-item')).toBeInViewport({ ratio: 1 });
    await expect(dialog.locator('.ci-upgrade')).toBeInViewport({ ratio: 1 });
    const clear = await dialog.locator('.ci-meter-tile').evaluateAll(tiles => tiles.every(tile => {
      const value = tile.querySelector('dd')!.getBoundingClientRect();
      const bar = tile.querySelector('.ci-meter')!.getBoundingClientRect();
      return value.bottom <= bar.top + 1;
    }));
    expect(clear).toBe(true);
  }
  await page.evaluate(() => {
    const m = window.__game.model;
    m.buildings.find(b => b.id === 5)!.geared = true;
    m.buildings.find(b => b.id === 6)!.geared = false;
    m.changed();
  });
  await expect(dialog.locator('.ci-cannon')).toHaveCSS('background-position', '0% 60%');
  await dialog.getByRole('button', { name: 'Cannon details' }).tap();
  await expect(dialog.locator('.ci-content')).toContainText('Burst mode');
  await expect(dialog.locator('table')).toContainText('Shots per burst');
});
