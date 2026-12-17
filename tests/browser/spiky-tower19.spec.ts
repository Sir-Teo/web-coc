import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, viewport: { width: 1024, height: 720 } });

for (const level of [1, 2]) test(`Spiky Tower ${level} loads its counter demo from details and returns to the tower`, async ({ page }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  const root = '/assets/home-19/spikytower/';
  const evidence = `output/menu-evidence/townhall-19/spikes-${level}`;
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.on('request', r => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith(root)) requests.push(path.slice(root.length));
  });
  await openVillage(page, 'tap');
  await page.evaluate(async level => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model, scene, hud } = window.__game;
    model.state.obstacles = [];
    model.state.buildings = [
      makeBuilding(1, 'townhall', 28, 28, 19),
      makeBuilding(2, 'spikytower', 20, 20, level),
      makeBuilding(3, 'builder', 33, 30),
    ];
    model.state.nextId = 4;
    model.selected = 2;
    model.changed();
    scene.sync();
    hud.render();
  }, level);
  const body = (id: number) => page.evaluate(id =>
    [...(window.__game.scene.villageNativePresentation.views.get(id)?.values() ?? [])]
      .map(v => v.signature).join(' '), id);
  await expect.poll(() => body(2)).toContain(`log_spinner_lvl${level}_home`);
  await page.locator('.building-menu [data-action="info"]').tap();
  const play = page.getByRole('button', { name: 'Watch Spiky Tower defend' });
  await expect(play).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.info-table')).toContainText(level === 1 ? '6%' : '9%');
  await expect(page.locator('.info-table')).toContainText('0.6s');
  if (level === 1) {
    const purchase = page.locator('.info-purchase .game-btn');
    await expect(purchase).toContainText('510,000');
    await expect(purchase.locator('img')).toHaveAttribute('src', '/assets/hud-native/v19/info-dark_elixir.png');
    const layout = () => page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const action = box('.info-purchase .game-btn');
      const timer = box('.info-duration');
      const portrait = box('.info-hero');
      return [action.width, action.height, timer.width, timer.height,
        Math.round(timer.bottom - portrait.bottom), Math.round(timer.left - action.right)];
    });
    await expect.poll(layout).toEqual([176, 80, 128, 80, 0, 6]);
  }
  await expect(page.locator('.info-hero img')).toHaveAttribute('src', root + `portrait-${level}.png`);
  await expect(page.locator('#achievement-notice')).toBeEmpty({ timeout: 10000 });
  await page.screenshot({ path: evidence + '-details.png', animations: 'disabled' });
  expect(requests.filter(p => /^(battle|flight)\//.test(p))).toEqual([]);
  await play.tap();
  await expect(page.locator('.battle-enemy')).toContainText('Spiky Tower · Level ' + level);
  await expect.poll(() => body(1)).toContain(`log_spinner_lvl${level}/`);
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    const spike = model.battle?.projectiles?.find(p => p.native?.name === 'SpikyTowerProjectile'
      && scene.nativeProjectiles.views.get(p.id)?.view.objects.some(o => o.visible && o.texture?.key !== '__MISSING'));
    if (!spike || model.battle!.elapsed < 4) return false;
    model.replay!.paused = true;
    return true;
  }, undefined, { timeout: 20000 });
  expect(requests.filter(p => p === 'flight/graph.json')).toHaveLength(1);
  const pack = await (await page.request.get(root + 'battle/scene.json')).json();
  for (const t of Object.values(pack.scenes.buildings.textures) as { path: string; levels: number[] }[])
    expect(requests.includes(t.path.slice(root.length - 1))).toBe(t.levels.includes(level));
  const clockClearance = () => page.evaluate(() => {
    const { model, scene } = window.__game;
    const tower = model.battle!.buildings[0];
    const center = scene.screenFor(tower.x + 1.5, tower.y + 1.5);
    const body = scene.sprites.get(tower.id)!;
    const rise = body.y - scene['buildingHealthBarY'](tower, body);
    const top = center.y - (rise + 2) * scene.viewZoom;
    return top - document.querySelector('.battle-clock')!.getBoundingClientRect().bottom;
  });
  await expect.poll(clockClearance).toBeGreaterThan(4);
  await page.screenshot({ path: evidence + '-battle.png', animations: 'disabled' });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(clockClearance).toBeGreaterThan(4);
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.getByRole('button', { name: 'Back to details' }).tap();
  await expect(play).toBeFocused();
  await expect.poll(() => body(2)).toContain(`log_spinner_lvl${level}_home`);
  expect(await page.evaluate(() => ({
    selected: window.__game.model.selected,
    loaded: window.__game.scene.villageNativePresentation.levelsReady.has('home19-spikytower/battle'),
  }))).toEqual({ selected: 2, loaded: false });
  expect(errors).toEqual([]);
});
