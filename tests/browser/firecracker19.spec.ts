import { expect, test } from '@playwright/test';
import { initialSave, makeBuilding } from '../../src/game/model';
import { validateSave } from '../../src/game/save';

test.use({ hasTouch: true, viewport: { width: 1024, height: 720 } });

test('Firecracker levels share the turret pages and launch the packaged rocket in practice', async ({ page }) => {
  const save = initialSave();
  save.tutorial = true;
  save.obstacles = [];
  save.decorations = [];
  save.buildings = [
    makeBuilding(1, 'townhall', 32, 29, 19),
    makeBuilding(2, 'builder', 33, 25, 1),
    makeBuilding(3, 'firecrackertower', 20, 20, 1),
  ];
  save.nextId = 4;
  save.army.giant = 1;
  expect(validateSave(save)).toBe(true);
  const requests: string[] = [], errors: string[] = [];
  page.on('request', (req) => {
    // The upload's own read of the cached file is not another download.
    const { pathname } = new URL(req.url());
    if (req.resourceType() !== 'fetch' || !pathname.endsWith('.png')) requests.push(pathname);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (res) => { if (res.status() >= 400) errors.push(res.url()); });
  await page.addInitScript((value) => localStorage.setItem('crown-clan-save-v1', value), JSON.stringify(save));
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  const root = '/assets/home-19/firecrackertower/';
  const evidence = 'output/menu-evidence/townhall-19/firecracker';
  const visible = (id: number) => page.evaluate((id) => {
    const scene = window.__game.scene;
    return [...(scene.villageNativePresentation.views.get(id)?.values() ?? [])]
      .map((entry) => entry.signature).join(' ');
  }, id);
  await expect.poll(() => visible(3)).toContain('merged_archer_scattershot_lvl1');
  const family = await (await page.request.get(root + 'scene.json')).json();
  const pages = Object.values(family.scenes.buildings.textures) as { path: string; levels: number[] }[];
  const extra = pages.filter((t) => !t.levels.includes(1));
  expect(extra.length).toBeGreaterThan(0);
  for (const t of extra) expect(requests).not.toContain('/' + t.path);
  await page.evaluate(async () => {
    const { model, scene, hud } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const center = iso(21, 21);
    scene.cameras.main.centerOn(center.x, center.y - 50);
    model.selected = 3;
    model.changed();
    scene.sync();
    hud.render();
  });
  await page.locator('.building-menu [data-action="info"]').tap();
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', root + 'portrait-1.png');
  await expect(page.locator('.info-table')).toContainText('90° · 5 tiles');
  const row = page.locator('.info-table tr').filter({ hasText: 'Fragment damage' });
  await expect(row.locator('td').nth(1)).toHaveText('365 → 190');
  await expect(row.locator('td').nth(2)).toContainText('385 → 200');
  await page.locator('.info-hero img').evaluate((el: HTMLImageElement) => el.decode());
  const upgrade = page.locator('.info-upgrade [data-action="upgrade:3"]');
  await expect(upgrade).toBeInViewport({ ratio: 0.99 });
  await expect(upgrade).toBeDisabled();
  await page.screenshot({ path: evidence + '-details.png', animations: 'disabled' });
  await page.keyboard.press('Escape');
  await page.evaluate(async () => {
    const { model, scene, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    model.state.buildings.push(makeBuilding(model.state.nextId++, 'firecrackertower', 25, 20, 2));
    model.selected = 0;
    model.changed();
    scene.sync();
    hud.render();
  });
  await expect.poll(() => visible(4)).toContain('merged_archer_scattershot_lvl2');
  for (const t of pages) expect(requests.filter((p) => p === '/' + t.path)).toHaveLength(1);
  await page.screenshot({ path: evidence + '-village.png' });
  await page.evaluate(async () => {
    const { model, scene, hud } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    scene.paused = true;
    model.startBattle(0, true);
    model.activeTroop = 'giant';
    if (!model.deploy(24, 14)) throw Error('Giant could not deploy');
    for (let i = 0; i < 6; i++) model.step(0.05);
    model.changed();
    scene.sync();
    hud.render();
    const point = iso(24, 18);
    scene.cameras.main.setZoom(1.4).centerOn(point.x, point.y - 70);
  });
  await expect.poll(() => page.evaluate(() => {
    const { model, scene } = window.__game;
    scene.drawOverlay(0);
    return model.battle.projectiles.filter((p) => p.native?.kind === 'firecrackertower')
      .sort((a, b) => a.sourceId - b.sourceId)
      .map((p) => [p.native.name, ...[p.id, p.id + ':shadow', p.id + ':plume'].map((id) =>
        !!scene.nativeProjectiles.views.get(id)?.view.objects.some((o) =>
          o.visible && o.alpha > 0 && o.texture?.key !== '__MISSING'))]);
  }), { timeout: 15000 }).toEqual([
    ['Firecracker Tower Projectile', true, true, true],
    ['Firecracker Tower Projectile 2', true, true, true],
  ]);
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await expect(page.locator('.battle-clock').getByText(/^(Countdown|Battle) paused$/)).toHaveCount(0, { timeout: 15000 });
  await page.screenshot({ path: evidence + '-practice.png' });
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    for (let i = 0; i < 23; i++) model.step(0.05);
    scene.sync();
    scene.drawOverlay(0);
  });
  await expect.poll(() => page.evaluate(() => {
    const { model, scene } = window.__game;
    return {
      hit: model.battle.units.some(u => u.hp < u.maxHp),
      plume: [...scene.nativeProjectiles.views.keys()].some(id => id.endsWith(':plume')),
    };
  })).toEqual({ hit: true, plume: false });
  expect(requests.filter((p) => p === root + 'flight/graph.json')).toHaveLength(1);
  expect(errors).toEqual([]);
});
