import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 1024, height: 720 } });

test('train, inspect and deploy a mixed squad from the barracks', async ({ page }) => {
  const errors: string[] = [];
  const evidence = 'output/menu-evidence/townhall-19/squads-';
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model, scene, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy } = await import('/src/game/army.ts');
    model.state.army = emptyArmy();
    model.state.obstacles = [];
    model.state.buildings = [
      makeBuilding(1, 'townhall', 29, 29, 19),
      makeBuilding(2, 'squadbarracks', 19, 19, 12),
      makeBuilding(3, 'camp', 14, 20, 12),
      makeBuilding(4, 'builder', 34, 29),
    ];
    model.state.nextId = 5;
    model.selected = 2;
    model.changed();
    scene.sync();
    hud.render();
  });
  const control = (key: string) => page.locator(`[data-action="${key}"]`);
  await expect.poll(() => page.evaluate(() =>
    [...(window.__game.scene.villageNativePresentation.views.get(2)?.values() ?? [])]
      .map(e => e.signature).join(' '))).toContain('squad_barracks_lvl12');
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.info-table')).toContainText('Baby Dragon Squad');
  await page.screenshot({ path: evidence + 'building.png', animations: 'disabled' });
  await page.getByRole('button', {name: 'Close dialog', exact: true}).tap();
  await page.getByRole('button', { name: 'Train squads' }).tap();
  await expect(page.locator('#army-family')).toHaveValue('squads');
  await expect(page.locator('.army-tile')).toHaveCount(12);
  await page.locator('.training-face img').evaluateAll(imgs =>
    Promise.all(imgs.map(img => (img as HTMLImageElement).decode())));
  await control('train:barchersquad').tap();
  await control('train:giantwizardsquad').tap();
  await expect(page.locator('[data-army-capacity="troops"]')).toContainText('40/');
  await expect(control('train:healersquad')).toBeDisabled();
  expect(await page.locator('.army-tile').evaluateAll(nodes => nodes.every((tile, i) =>
    nodes.every((other, j) => {
      if (i === j) return true;
      const a = tile.getBoundingClientRect(), b = other.getBoundingClientRect();
      return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
    })))).toBe(true);
  await page.screenshot({ path: evidence + 'army.png', animations: 'disabled' });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(control('train:barchersquad')).toBeInViewport({ ratio: 0.98 });
  await page.screenshot({ path: evidence + 'phone.png', animations: 'disabled' });
  await page.setViewportSize({ width: 1024, height: 720 });
  await control('squad-info:barchersquad').tap();
  await expect(page.locator('.troop-stats')).toContainText('After 0.4s');
  await page.locator('.troop-info-hero img').evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: evidence + 'members.png', animations: 'disabled' });
  const play = page.getByRole('button', { name: 'Watch Barch Squad in action' });
  await play.tap();
  await expect(page.locator('.battle-enemy')).toContainText('Barch Squad');
  await page.waitForFunction(() => (window.__game.model.battle?.units.length ?? 0) >= 30);
  await page.screenshot({ path: evidence + 'preview.png', animations: 'disabled' });
  await page.getByRole('button', { name: 'Back to details' }).tap();
  await expect(play).toBeFocused();
  await page.locator('.modal [data-action="squad-catalog:barchersquad"]').tap();
  await page.locator('.army-tile [data-action="remove-squad:giantwizardsquad"]').tap();
  await expect(page.locator('[data-army-capacity="troops"]')).toContainText('15/');
  for (let i = 0; i < 3; i++) await control('train:wallbreakersquad').tap();
  await control('close-drawer').tap();
  await expect.poll(() => page.evaluate(() => window.__game.scene.ambientUnits.length)).toBe(45);
  await page.evaluate(() => window.__game.model.startBattle(0, true));
  await expect(control('squad:barchersquad')).toBeVisible();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await control('squad:wallbreakersquad').tap();
  await expect(control('squad:wallbreakersquad')).toHaveAttribute('aria-pressed', 'true');
  await control('squad:barchersquad').tap();
  const spot = await page.evaluate(() => {
    const { model, scene } = window.__game;
    for (let x = 23; x > 1; x--) {
      const p = scene.screenFor(x, x);
      if (!model.deployBlocked(x, x) && p.y > 145 &&
          document.elementFromPoint(p.x, p.y) === scene.game.canvas) return p;
    }
    throw Error('No free deployment point');
  });
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(control('squad:barchersquad')).toBeDisabled();
  await expect.poll(() => page.evaluate(() => window.__game.model.battle?.units.length)).toBe(30);
  await page.screenshot({ path: evidence + 'battle.png', animations: 'disabled' });
  await control('squad:wallbreakersquad').tap();
  await page.touchscreen.tap(spot.x, spot.y);
  await page.touchscreen.tap(spot.x, spot.y);
  await expect.poll(() => page.evaluate(() =>
    window.__game.model.battle?.remaining.wallbreakersquad)).toBe(1);
  await page.evaluate(() => window.__game.model.finishBattle());
  await expect(page.locator('.result-army-list .result-unit[aria-label*="Barch Squad"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
