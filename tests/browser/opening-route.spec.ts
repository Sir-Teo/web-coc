import { expect, test } from '@playwright/test';
import { buildOpeningCannon } from './opening-missions';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
test('the guided village reaches Town Hall 2 through both campaign attacks', async ({ page }) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(6500);
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled, undefined, { timeout: 30000 });
  const coach = page.locator('.coach-banner');
  const step = (i: number) => expect(coach).toHaveAttribute('data-coach-step', String(i));
  const tap = (action: string) => page.locator(`[data-action="${action}"]`).tap();
  const finish = async () => {
    await page.evaluate(() => {
      const { model } = window.__game;
      const job = model.state.buildings.find(b => b.upgradeEnd);
      if (!job) throw Error('Expected an active builder');
      model.tick(job.upgradeEnd!);
    });
  };
  async function raid(index: number, kind: 'wizard' | 'swordsman') {
    await page.locator('.attack-btn').tap();
    await tap('attack:' + index);
    await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
    await tap('troop:' + kind);
    await page.evaluate(async (kind) => {
      const { model } = window.__game;
      const { deploySpots } = await import('/tests/fixtures/late-defense-battle.ts');
      const b = model.battle!;
      const town = b.buildings.find(v => v.kind === 'townhall')!;
      const [spot] = deploySpots(model, town.x, town.y, 1);
      for (let i = b.remaining[kind]; i > 0; i--)
        if (!model.deploy(spot.x, spot.y)) throw Error('Deployment failed');
      for (let i = 0; i < 4000 && !b.finished; i++) model.step(0.05);
      if (!b.result?.stars) throw Error('Attack failed');
    }, kind);
    await page.locator('.result-modal [data-action="home"]').tap();
  }
  async function place() {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const point = await page.evaluate(() => {
      const { scene, model, game } = window.__game;
      for (let x = 3; x <= 40; x++) for (let y = 3; y <= 40; y++) {
        if (!model.canPlace(model.placement!, x, y)) continue;
        const p = scene.screenFor(x + 0.5, y + 0.5);
        if (p.x > 80 && p.x < 305 && p.y > 275 && p.y < 535 && document.elementFromPoint(p.x, p.y) === game.canvas) return p;
      }
      throw Error('No clear tile');
    });
    await page.touchscreen.tap(point.x, point.y);
    if (await page.evaluate(() => !!window.__game.model.placement))
      await tap('confirm-place');
  }
  await buildOpeningCannon(page);
  await tap('goblin-raid');
  await tap('replay-exit');
  await step(3);
  await raid(0, 'wizard');
  for (const [i, kind] of ['builder', 'collector', 'elixirstorage', 'goldstorage', 'barracks'].entries()) {
    await step(i + 4);
    await coach.locator(`[data-action="build:${kind}"]`).tap();
    await place();
    if (i) await finish();
  }
  await step(9);
  await page.getByRole('button', { name: 'Edit Army', exact: true }).tap();
  await tap('train-fill:swordsman');
  await tap('close-drawer');
  await step(10);
  await raid(1, 'swordsman');
  await step(11);
  await tap('coach-name');
  for (const input of ['Rook', 'Rook', 'CONFIRM']) {
    await page.locator('#chief-input').fill(input);
    await page.locator('.chief-next').tap();
  }
  await step(12);
  await tap('coach-upgrade');
  await tap('confirm-upgrade');
  await finish();
  await expect(coach).toHaveCount(0);
  const hint = page.locator('#coach-ring[data-builder-hint]');
  await expect(hint).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.townhallLevel, m.builders, m.chiefName, m.state.tutorial, m.state.gems];
  })).toEqual([2, 2, 'Rook', true, 250]);
  await expect(hint).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('builder-hint.png') });
  await tap('settings');
  await expect(hint).toHaveCount(0);
  await tap('close');
  await expect(hint).toBeVisible();
  await page.locator('.worker-count').tap();
  await expect(hint).toHaveCount(0);
  const balance = () => page.evaluate(() => window.__game.model.state.elixir);
  const before = await balance();
  await tap('builder-option:goldmine,0');
  await expect(page.locator('[data-action="build:goldmine"]')).toBeVisible();
  expect(await balance()).toBe(before);
  await tap('build:goldmine');
  expect(await balance()).toBe(before);
  await place();
  expect(await balance()).toBe(before - 150);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(hint).toHaveCount(0);
  const launcher = page.locator('.starter-launch');
  await expect(launcher).toHaveAttribute('data-pass-hint', 'down');
  await page.screenshot({ path: test.info().outputPath('starter-launch.png') });
  await launcher.tap();
  const challenges = page.getByRole('tab', { name: 'Challenges' });
  const rewards = page.getByRole('tab', { name: 'Rewards' });
  await expect(challenges).toHaveAttribute('aria-selected', 'true');
  await expect(rewards).toHaveAttribute('data-pass-hint', 'up');
  await expect(page.locator('.starter-track')).toBeHidden();
  await page.screenshot({ path: test.info().outputPath('starter-challenges.png') });
  await tap('close');
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(launcher).not.toHaveAttribute('data-pass-hint', 'down');
  await launcher.tap();
  await expect(rewards).toHaveAttribute('data-pass-hint', 'up');
  const wallet = await balance();
  await rewards.tap();
  await expect(page.locator('.starter-track')).toBeVisible();
  await expect(rewards).toBeFocused();
  await rewards.press('ArrowLeft');
  await expect(challenges).toBeFocused();
  await challenges.press('ArrowRight');
  await expect(rewards).toBeFocused();
  expect(await balance()).toBe(wallet);
  await tap('close');
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await launcher.tap();
  await expect(rewards).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-pass-hint]')).toHaveCount(0);
});

test('the guided Cannon offers a reversible speedup and the mission buttons enter the right battles', async ({page}) => {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  const coach = page.locator('.coach-banner');
  await expect(coach).toContainText('set up a Cannon');
  await coach.locator('.coach-cannon').tap();
  await expect(coach).toContainText('protect the Town Hall');
  await page.evaluate(() => {
    const m = window.__game.model;
    if (!m.place(12,14)) throw Error('Cannon placement failed');
  });
  const speed = coach.locator('.coach-speedup');
  await expect(speed).toHaveAccessibleName('Review finishing the Cannon for 1 gem');
  await expect(coach).toContainText('spend some Gems');
  const wallet = () => page.evaluate(() => window.__game.model.state.gems);
  await speed.tap();
  await expect(page.locator('[data-speedup-price]')).toHaveText('1');
  await page.locator('.speedup-footer [data-action="close"]').tap();
  expect(await wallet()).toBe(250);
  await expect(speed).toBeFocused();
  await speed.tap();
  await page.locator('[data-action="confirm-finish"]').tap();
  const defend = coach.getByRole('button', {name:'Bring it on!'});
  await expect(defend).toBeFocused();
  expect(await wallet()).toBe(249);
  await defend.tap();
  await page.locator('.goblin-raid-controls [data-action="replay-exit"]').tap();
  const attack = coach.getByRole('button', {name: 'Attack!',exact:true});
  for (const [width,height] of [[320,568],[568,320],[390,844]]) {
    await page.setViewportSize({width,height});
    await expect(attack).toBeInViewport({ratio:1});
    await expect(coach.locator('.coach-skip')).toBeInViewport({ratio:1});
  }
  await attack.tap();
  await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
  await expect(page.locator('.battle-enemy')).toContainText('Payback');
  await expect(page.locator('[data-action="troop:wizard"] .troop-count')).toHaveText('x3');
  expect(await wallet()).toBe(249);
});
