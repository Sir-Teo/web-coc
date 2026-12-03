import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { expect, test } from '@playwright/test';
import { makeBuilding } from '../../src/game/model';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

test.use({
  viewport: { width: 844, height: 390 }, hasTouch: true,
  isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox'); },
});

test('phone scouting, changing opponent and a live deployment share the measured HUD', async ({ page }) => {
  test.setTimeout(120_000);
  const save = wizardTowerVillage();
  save.army.swordsman = 3;
  save.king = { level: 1 };
  save.heroLineup = ['king'];
  save.buildings.push(makeBuilding(save.nextId++, 'herohall', 5, 9, 1));
  save.settings.sound = false;
  await page.addInitScript(json => localStorage.setItem('crown-clan-save-v1', json), JSON.stringify(save));
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await openSinglePlayer(page, 'tap');
  await page.locator('.campaign-summary [data-action="ladder"]').tap();

  const tray = page.locator('.battle-bottom .army-tray');
  const barbarian = tray.locator('[data-action="troop:swordsman"]');
  const bank = page.locator('.raid-wallet');
  const search = page.locator('[data-action="next-ladder"]');
  await expect(bank.locator('[data-resource]')).toHaveCount(3);
  await expect(bank.locator('[data-resource="dark"]')).toBeVisible();
  await expect(page.locator('.raid-clock')).toContainText('Battle starts in:');
  await expect(page.locator('.destruction')).toBeHidden();
  await expect(search).toContainText('Next');
  await expect(page.getByRole('button', { name: 'End Battle', exact: true })).toBeVisible();
  const gold = await bank.locator('[data-resource="gold"]').textContent();
  const seed = await page.evaluate(() => window.__game.model.state.ladderSeed);
  await search.tap();
  await expect.poll(() => page.evaluate(() => window.__game.model.state.ladderSeed)).not.toBe(seed);
  await expect(bank.locator('[data-resource="gold"]')).toHaveText(gold!);
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.evaluate(() => { window.__game.scene.paused = true; });
  for (const [width, height] of [[956, 440], [667, 375], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const card = (await barbarian.boundingBox())!;
    const reference = width / height > 1.9
      ? { x: 103 / 1080, width: 107 / 1080 } : { x: 109 / 720, width: 91 / 720 };
    expect(Math.abs(card.x - reference.x * height)).toBeLessThan(2);
    expect(Math.abs(card.width - reference.width * height)).toBeLessThan(1.5);
    const rail = (await tray.boundingBox())!;
    expect(rail.x).toBe(0);
    expect(rail.width).toBe(width);
    expect(Math.abs(rail.y + rail.height - height)).toBeLessThan(1);
  }
  await expect(barbarian.locator('.troop-key')).toBeHidden();
  await expect(barbarian.locator('.troop-name')).toBeHidden();
  await expect(barbarian).toHaveAccessibleName(/Barbarian, 3 available/);
  await barbarian.tap();
  await expect(barbarian).toHaveClass(/selected/);
  const pt = await page.evaluate(() => {
    const { model, game, scene } = window.__game;
    for (let y = 1.5; y < 45; y++)
      for (let x = 1.5; x < 45; x++) {
        const p = scene.screenFor(x, y);
        if (!model.deployBlocked(x, y) && p.y > innerHeight * .25 && p.y < innerHeight * .65 &&
          document.elementFromPoint(p.x, p.y) === game.canvas) return p;
      }
    throw Error('No visible legal deployment point');
  });
  await page.touchscreen.tap(pt.x, pt.y);
  await expect(barbarian.locator('.troop-count')).toHaveText('x2');
  await expect(search).toHaveCount(0);
  await expect(page.locator('.raid-clock')).toContainText('Battle ends in:');
  const score = page.locator('.destruction');
  await expect(score).toBeVisible();
  expect((await score.boundingBox())!.y).toBeGreaterThan(250);
  await expect(page.locator('#battle-stars')).toHaveAccessibleName('0 of 3 stars');
  await expect(bank.locator('[data-resource="gold"]')).toHaveText(gold!);
  const hero = tray.locator('[data-action="hero-select:king"]');
  await hero.tap();
  await page.locator('#battle-exit').tap();
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(hero).toHaveClass(/selected/);
  expect(await page.evaluate(() => window.__game.model.activeHeroKind)).toBe('king');
  await barbarian.tap();
  await page.getByRole('button', { name: 'Surrender', exact: true }).tap();
  const dialog = page.locator('.battle-exit-dialog');
  const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
  await expect(dialog).toHaveAccessibleName('Surrender?');
  await expect(cancel).toBeFocused();
  const firstCancel = await cancel.elementHandle();
  // Feed the same live star update emitted when a defense falls without
  // advancing the paused simulation or rebuilding the controls.
  await page.evaluate(() => {
    const battle = window.__game.model.battle!;
    battle.stars = 1;
    battle.destruction = 50;
    window.__game.model.changed(true);
  });
  await expect(score.locator('#destruction-value')).toHaveText('50%');
  await expect(page.locator('#battle-stars')).toHaveAccessibleName('1 of 3 stars');
  await expect(dialog).toHaveAccessibleName('End Battle?');
  await expect(dialog.locator('p')).toHaveText('Chief, are you sure you want to end the fight now?');
  expect(await firstCancel!.evaluate(node => node === document.activeElement)).toBe(true);
  await cancel.tap();
  await expect(barbarian).toHaveClass(/selected/);
  await page.getByRole('button', { name: 'End Battle', exact: true }).tap();
  await page.locator('[data-action="end"]').tap();
  await expect(page.locator('.result-modal')).toBeVisible();
});
