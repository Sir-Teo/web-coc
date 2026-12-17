import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';
import queue from '../../reference/builder-menu/queue-19.json' with { type: 'json' };

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/menu-evidence/research-queue-19';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
  await expect(page.locator('.researcher-count')).toHaveCount(0);
  await useDevelopedVillage(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.dark = 100000;
    m.laboratory!.level = 2;
    m.changed();
    hud.render();
  });
});

test('research suggestions open the right cards and only starting research spends elixir', async ({
  page,
}) => {
  const counter = page.locator('.researcher-count');
  await expect(counter).toHaveAttribute('aria-label', 'Researcher: 1 of 1 free');
  await expect(counter.locator('img')).toHaveAttribute('src', '/' + queue.assets.researcher.path);
  await counter.tap();
  const queuePanel = page.locator('[data-panel="research-queue"]');
  await expect(queuePanel).toContainText(queue.research.suggested);
  const spell = queuePanel.locator('[data-research-option="lightning"]');
  await expect(spell).toContainText('50,000');
  await expect(
    queuePanel.locator('[data-research-option="superbarbarian"],[data-research-option="rage"]'),
  ).toHaveCount(0);
  await spell.tap();
  await expect(page.locator('[data-research-kind="lightning"] h3')).toBeFocused();
  await page.locator('[data-action="panel-back"]').tap();
  await expect(spell).toBeFocused();
  const troop = queuePanel.locator('[data-research-option="swordsman"]');
  await troop.tap();
  await expect(page.locator('[data-research-kind="swordsman"] h3')).toBeFocused();
  await expect(page.locator('.lab-benefits')).toContainText(queue.research.benefits);
  await page.locator('.research-review img').evaluateAll(images =>
    Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await page.screenshot({ path: evidence + '/review844.png' });
  await expect.poll(() => page.evaluate(() => window.__game.model.state.elixir)).toBe(165000);
  await page.locator('[data-action="research-start:swordsman"]').tap();
  await expect(page.locator('[data-action="research-finish"]')).toBeVisible();
  await page.locator('[data-action="panel-back"]').tap();
  await expect(counter).toHaveText('0/1');
  await expect(troop).toHaveAttribute('data-research-state', 'active');
  await expect(spell).toHaveAttribute('data-research-state', 'busy');
  await expect(troop.locator('[data-research]')).toBeVisible();
  const end = await page.evaluate(() => window.__game.model.state.research!.end);
  expect(await page.evaluate(() => window.__game.model.state.elixir)).toBe(155000);
  await page.screenshot({ path: evidence + '/active844.png' });
  await page.evaluate((end) => window.__game.model.tick(end), end);
  await expect(counter).toHaveText('1/1');
  await expect(troop).toHaveCount(0);
  await expect(spell).toHaveAttribute('data-research-state', 'ready');
  expect(await page.evaluate(() => window.__game.model.researchLevel('swordsman'))).toBe(2);
  await page.keyboard.press('Escape');
  await expect(counter).toBeFocused();
});

test('the researcher bubble stays anchored to its own counter', async ({ page }) => {
  const counter = page.locator('.researcher-count');
  await counter.tap();
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 568],
    [568, 320],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const box = document.querySelector('.researcher-count')!.getBoundingClientRect();
          const el = document.querySelector('[data-panel="research-queue"]')!;
          const rect = el.getBoundingClientRect();
          const tip = rect.left + parseFloat(getComputedStyle(el, '::before').borderLeftWidth) + 14;
          return Math.abs(tip - box.left - box.width / 2);
        }),
      )
      .toBeLessThan(2);
    await page.evaluate(async () => {
      await new Promise<void>((resolve) => window.__game.game.events.once('postrender', resolve));
    });
    await page.screenshot({ path: evidence + '/queue' + width + '.png' });
  }
});

test('a shortfall returns to the reviewed troop and a book completes the same job', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.elixir = 5000;
    m.state.gems = 100;
    m.state.magicItems = { 'book-of-fighting': 1 };
    m.changed();
    hud.render();
  });
  await page.locator('.researcher-count').tap();
  const row = page.locator('[data-research-option="swordsman"]');
  await expect(row).toContainText('Need 5,000 more Elixir');
  await row.tap();
  const start = page.locator('[data-action="research-start:swordsman"]');
  await start.tap();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(start).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(100);
  await start.tap();
  await page.locator('[data-action="shortfall-buy"]').tap();
  const review = page.locator('.research-review');
  await expect(review).toHaveAttribute('data-research-state', 'active');
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(88);
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ['book-research', 'research-finish', 'panel-back', 'close']) {
      const action = page.locator(`[data-panel="research-review"] [data-action="${name}"]`);
      await expect(action).toBeInViewport({ ratio: 1 });
      const box = await action.boundingBox();
      expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
    }
    await expect.poll(() => review.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await page.screenshot({ path: evidence + '/finish' + width + '.png' });
  }
  await review.locator('[data-action="book-research"]').tap();
  await expect(review).toHaveAttribute('data-research-state', 'locked');
  expect(await page.evaluate(() => window.__game.model.researchLevel('swordsman'))).toBe(2);
  await page.locator('[data-action="panel-back"]').tap();
  await expect(row).toHaveCount(0);
});

test('an affordability change preserves the research target and the queue opens the full catalog', async ({
  page,
}) => {
  await page.locator('.researcher-count').tap();
  const row = page.locator('[data-research-option="swordsman"]');
  await row.focus();
  const handle = await row.elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.elixir = 300;
    m.changed(true);
    hud.render();
  });
  await expect(row).toContainText('Need 9,700 more Elixir');
  await expect(row).toBeFocused();
  expect(await handle!.evaluate((el) => el.isConnected)).toBe(true);
  await page.locator('.research-queue [data-action="research"]').tap();
  await expect(page.locator('.research-grid')).toBeVisible();
  await page.locator('[data-action="panel-back"]').tap();
  await expect(page.locator('.research-queue [data-action="research"]')).toBeFocused();
});

test('Laboratory 17 pays the final Barbarian quote and deploys the new animation', async ({ page }) => {
  const requests = new Set<string>();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/lab17/')) requests.add(path);
  });
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 19;
    m.laboratory!.level = 17;
    m.state.troopLevels = Object.fromEntries(Object.keys(m.state.army).map(k => [k, 1]));
    m.state.troopLevels.swordsman = 13;
    m.state.elixir = 30_000_000;
    m.state.magicItems = { 'book-of-fighting': 1 };
    m.changed();
    hud.render();
  });
  await page.locator('.researcher-count').tap();
  await page.locator('[data-research-option="swordsman"]').tap();
  const panel = page.locator('[data-panel="research-review"]');
  const start = panel.locator('[data-action="research-start:swordsman"]');
  await expect(panel.locator('.lab-stats')).toContainText('→ 330');
  await expect(start).toContainText('30,000,000');
  await expect(panel.locator('.lab-dial')).toHaveText('13d 12h 30m');
  for (const [width, height] of [[320, 568], [568, 320], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect(start).toBeInViewport({ ratio: 1 });
    expect(await start.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: evidence + '/lab17-' + width + '.png' });
  }
  expect(requests.size).toBe(0);
  await start.tap();
  await expect(panel.locator('[data-research]')).toHaveText('13d 12h 30m');
  await panel.locator('[data-action="book-research"]').tap();
  await expect(page.locator('.research-review')).toHaveAttribute('data-research-state', 'max');
  await panel.locator('[data-action="close"]').tap();
  const id = await page.evaluate(async () => {
    const { iso } = await import('/src/game/scene.ts');
    const { model, scene } = window.__game;
    if (model.state.elixir !== 0 || model.troopLevel('swordsman') !== 14)
      throw Error('Final upgrade failed');
    model.startBattle(0, true);
    model.activeTroop = 'swordsman';
    if (!model.deploy(1, 45)) throw Error('Deployment failed');
    const unit = model.battle!.units[0];
    scene.sync();
    const p = iso(unit.x, unit.y);
    scene.cameras.main.setZoom(2).centerOn(p.x, p.y);
    return unit.id;
  });
  await page.waitForFunction(id => window.__game.scene.troopNativePresentation.drewUnit(id), id);
  expect(requests.has('/assets/troops-native/swordsman/lab17/graph.json')).toBe(true);
  expect([...requests].every(path => path.includes('/swordsman/'))).toBe(true);
});
