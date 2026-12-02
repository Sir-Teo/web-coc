import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { expect, test } from '@playwright/test';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

test.use({ viewport: { width: 1194, height: 834 }, deviceScaleFactor: 2, hasTouch: true });

test('a fourth Earthquake breaches the connected wall on Witch Slap and rewinding restores it', async ({ page }, info) => {
  test.setTimeout(210_000);
  const village = wizardTowerVillage();
  village.army.swordsman = 12;
  village.spells.earthquake = 4;
  await page.addInitScript(save => {
    if (!localStorage.getItem('crown-clan-save-v1')) localStorage.setItem('crown-clan-save-v1', JSON.stringify(save));
  }, village);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await openSinglePlayer(page, 'tap');
  await page.locator('.campaign-summary [data-action="ladder"]').tap();
  await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
  const point = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const wall = model.battle!.buildings.find(b => b.kind === 'wall' && b.x === 25 && b.y === 21)!;
    return { id: wall.id, level: wall.level, ...scene.screenFor(wall.x + .5, wall.y + .5) };
  });
  const sample = () => page.evaluate(id => {
    const { model, scene } = window.__game;
    const battle = model.battle!;
    const wall = battle.buildings.find(b => b.id === id)!;
    const links = [...scene.wallLinks.values()];
    const attached = links.filter(link => (link.ax === wall.x && link.ay === wall.y) ||
      (link.bx === wall.x && link.by === wall.y));
    return { hp: wall.hp, total: links.length, attached: attached.length,
      visibleFallbacks: attached.filter(link => link.image?.visible).length,
      stock: battle.remaining.swordsman, clock: battle.elapsed };
  }, point.id);
  await expect.poll(async () => (await sample()).attached).toBeGreaterThan(0);
  await expect.poll(async () => (await sample()).visibleFallbacks).toBe(0);
  const initial = await sample();
  expect([initial.hp, initial.total, initial.attached]).toEqual([4000, 264, 3]);
  // Keep this tile in place under the wheel while enlarging the joins and subsequent breach.
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, -450);
  const spell = page.locator('.battle-bottom [data-action="spell:earthquake"]');
  await spell.tap();
  await page.screenshot({ path: info.outputPath('wall-before-earthquake.png') });
  for (let count = 1; count <= 4; count++) {
    await page.touchscreen.tap(point.x, point.y);
    await expect(spell.locator('.troop-count')).toHaveText('x' + (4 - count));
    const at = (await sample()).clock;
    await expect.poll(async () => (await sample()).clock, { timeout: 20_000 }).toBeGreaterThan(at + 2);
    if (count === 3) {
      const third = await sample();
      expect(third.hp).toBeGreaterThan(0);
      expect(third.hp).toBeLessThan(initial.hp);
      expect(third.attached).toBe(initial.attached);
    }
  }
  await expect.poll(async () => (await sample()).hp, { timeout: 12_000 }).toBe(0);
  const breached = await sample();
  expect(breached.attached).toBe(0);
  expect(breached.total).toBeLessThan(initial.total);
  expect(breached.stock).toBe(12);
  await page.screenshot({ path: info.outputPath('wall-breached.png') });

  await page.locator('[data-action="surrender"]').tap();
  await page.locator('[data-action="end"]').tap();
  await page.locator('.result-modal [data-action="home"]').tap();
  await page.locator('[data-action="battle-log"]').tap();
  const watch = page.locator('.battle-log-body [data-action^="replay:"]').first();
  await watch.tap();
  const range = page.getByRole('slider', { name: 'Replay position' });
  await range.press('End');
  await expect(page.getByRole('region', { name: 'Replay results' })).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await sample()).attached).toBe(0);
  expect((await sample()).total).toBe(breached.total);
  await range.press('Home');
  await expect.poll(async () => (await sample()).attached).toBe(initial.attached);
  await expect.poll(async () => (await sample()).visibleFallbacks).toBe(0);
  expect((await sample()).total).toBe(initial.total);
  await page.getByRole('button', { name: 'Back to log' }).tap();
  await expect(watch).toBeVisible();
  const actions = await page.evaluate(() => window.__game.model.state.raidLog![0].replay!.actions);
  await info.attach('wall-breach-replay.json', {
    contentType: 'application/json',
    body: JSON.stringify({ initial, breached, actions }, null, 2),
  });
});
