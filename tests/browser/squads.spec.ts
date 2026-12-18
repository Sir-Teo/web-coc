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
  await expect(page.locator('.squad-description')).toContainText('Battle called. They answered.');
  await expect(page.locator('.unit-ability')).toHaveCount(0);
  await expect(page.locator('.troop-stats')).toContainText('After 0.4s');
  await expect(page.locator('.troop-stats .unit-stat dd')).toHaveText(['15', '30']);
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

test('research a squad through both ranks and preview the upgraded formation on a phone', async ({ page }) => {
  const evidence = 'output/menu-evidence/townhall-19/squads-';
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.setViewportSize({ width: 844, height: 390 });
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
      makeBuilding(5, 'laboratory', 24, 20, 17),
      ...[8, 14, 20, 26].map((x, i) => makeBuilding(6 + i, 'elixirstorage', x, 12, 20)),
    ];
    model.state.nextId = 10;
    model.selected = 2;
    model.state.elixir = 33_000_000;
    model.state.squadLevels = { babydragonsquad: 2 };
    model.state.army.babydragonsquad = 3;
    model.changed();
    scene.sync();
    hud.render();
  });
  const action = (key: string) => page.locator(`[data-action="${key}"]`);
  await page.getByRole('button', { name: 'Train squads' }).tap();
  await action('squad-info:barchersquad').tap();
  await action('squad-stats:troops').tap();
  await expect(page.locator('.squad-member')).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(action('troop-info:archer')).toBeInViewport();
  await expect.poll(() => page.locator('.squad-member').evaluateAll(rows =>
    rows.every(row => row.scrollWidth <= row.clientWidth + 1))).toBe(true);
  await page.screenshot({ path: evidence + 'portrait.png', animations: 'disabled' });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('.squad-member').first()).toContainText('DPS');
  await page.locator('.squad-member img').evaluateAll(images =>
    Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await page.screenshot({ path: evidence + 'troops.png', animations: 'disabled' });
  await action('troop-info:archer').tap();
  await expect(page.locator('[data-troop-kind="archer"]')).toBeVisible();
  await action('panel-back').tap();
  await expect(action('troop-info:archer')).toBeFocused();
  await action('squad-stats:formation').tap();
  await action('research-view:barchersquad').tap();
  await expect(action('research-review:barchersquad')).toBeInViewport();
  await action('research-filter').tap();
  await page.locator('#research-family').selectOption('squads');
  await expect(page.locator('.research-grid .training-card:visible')).toHaveCount(12);
  await page.screenshot({ path: evidence + 'lab.png', animations: 'disabled' });
  await action('research-review:babydragonsquad').tap();
  await expect(page.locator('.lab-squad-space')).toHaveText('Frees 2 spaces per squad · 6 in your army');
  await expect(page.locator('.lab-squad-space')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.unit-ability strong')).toHaveText('Tantrum · Lv 1');
  await expect(action('research-start:babydragonsquad')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: evidence + 'housing.png', animations: 'disabled' });
  await action('panel-back').tap();
  await action('research-review:barchersquad').tap();
  for (const [level, cost, cap] of [[2, '23,500,000', 6], [3, '32,500,000', 5]] as const) {
    await expect(page.locator('.unit-ability')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.unit-ability strong')).toHaveText('Splash Resistance · Lv ' + (level - 1));
    await expect(page.locator('.lab-benefits')).toContainText(`${cap} per blast`);
    await expect(action('research-start:barchersquad')).toContainText(cost);
    await page.locator('.research-review img').evaluateAll(images =>
      Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    await expect(page.locator('#toast.show')).toHaveCount(0);
    await page.screenshot({ path: evidence + 'research-' + level + '.png', animations: 'disabled' });
    await action('research-start:barchersquad').tap();
    await expect(action('research-finish')).toBeVisible();
    await page.evaluate(() => {
      const { model } = window.__game;
      model.tick(model.state.research!.end);
      model.state.elixir = 33_000_000;
      model.changed();
    });
    await expect.poll(() => page.evaluate(() => window.__game.model.squadLevel('barchersquad'))).toBe(level);
  }
  await expect(action('research-start:barchersquad')).toBeDisabled();
  await action('panel-back').tap();
  await action('panel-back').tap();
  await expect(action('squad-stats:formation')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.troop-stats')).toContainText('5 troops per blast');
  await expect(page.locator('#toast.show')).toHaveCount(0);
  await page.screenshot({ path: evidence + 'level3.png', animations: 'disabled' });
  await action('unit-preview:barchersquad').tap();
  await expect(page.locator('.battle-enemy')).toContainText('Barch Squad · Level 3');
  await page.waitForFunction(() => window.__game.model.battle?.units.some(u => u.squad?.splash === 5));
  await page.getByRole('button', { name: 'Back to details' }).tap();
  expect(errors).toEqual([]);
});
