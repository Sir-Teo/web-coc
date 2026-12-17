import { expect, test, type Page } from '@playwright/test';

test.use({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});

const evidence = 'output/menu-evidence/fancy-19';
const action = (page: Page, name: string) => page.locator(`[data-action="${name}"]`);
const balance = (page: Page) => page.evaluate(() => window.__game.model.state.sparkyStones);
const glows = (page: Page) =>
  page.evaluate(() => Array.from(window.__game.scene.chargeEffects.keys()));

test.beforeEach(async ({ page }) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await action(page, 'skip-tutorial').tap();
  await page.evaluate(() => {
    const { model: m, scene, hud } = window.__game;
    m.state.sparkyStones = 200;
    m.state.settings.reducedMotion = true;
    m.state.obstacles = [
      { id: 1, kind: 'pine-tree', x: 21, y: 16, movable: true },
      { id: 2, kind: 'square-bush', x: 17, y: 8 },
    ];
    m.state.decorations = [{ id: 101, kind: 'torch', x: 21, y: 12 }];
    m.state.nextId = 102;
    if (!m.canPlaceDecoration('torch', 21, 12, 101)) throw Error('Test site occupied');
    m.changed();
    scene.focusVillageObject(m.decorations[0], 2);
    hud.render();
  });
  await page.locator('.shop-btn').tap();
  await page.getByRole('tab', { name: 'Fancy' }).tap();
});

test('Charge Effect previews, highlights and confirms the tapped object once', async ({ page }) => {
  const pick = action(page, 'charge-pick');
  const offer = page.locator('.effect-tile');
  await expect(offer.locator('.shop-tile-art img')).toHaveCount(3);
  await expect(pick).toHaveAccessibleName('Add Charge Effect · 100 Sparky Stones');
  await page.getByLabel('About Add Charge Effect').tap();
  await expect(offer.locator('details[open]')).toContainText('shoveled obstacle');
  await page.getByLabel('About Add Charge Effect').tap();
  await pick.tap();
  await expect(page.locator('.effect-choices button')).toHaveCount(2);
  await expect(action(page, 'charge-review:-2')).toHaveCount(0);
  expect(await balance(page)).toBe(200);
  await page.screenshot({ path: evidence + '/target-picker.png' });
  const spot = await page.evaluate(() => window.__game.scene.screenFor(22, 13));
  await page.touchscreen.tap(spot.x, spot.y);
  const review = page.locator('[data-panel="charge-effect"]');
  await expect(review).toContainText(
    'Torch will instantly get a Charge Effect at the cost of 100 Sparky Stones.',
  );
  await expect(review).toContainText('200 Sparky Stones');
  expect(await balance(page)).toBe(200);
  await review.locator('.decision-no').tap();
  await expect(review).toHaveCount(0);
  await action(page, 'charge-review:101').tap();
  const confirm = action(page, 'charge-confirm:101');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(confirm).toBeInViewport({ ratio: 1 });
    await expect(review.locator('.decision-no')).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `${evidence}/confirm${width}.png` });
  }
  await confirm.tap();
  await expect.poll(() => balance(page)).toBe(100);
  await expect.poll(() => glows(page)).toEqual([101]);
  const toggle = action(page, 'charge-toggle:101');
  await expect(toggle).toContainText('Hide Effect');
  await page.screenshot({ path: evidence + '/effect.png' });
  await toggle.tap();
  await expect.poll(() => glows(page)).toEqual([]);
  await expect(toggle).toContainText('Show Effect');
  await toggle.tap();
  await expect.poll(() => glows(page)).toEqual([101]);
  expect(await balance(page)).toBe(100);
  await page.keyboard.press('Escape');
  await expect(toggle).toBeHidden();
  await page.screenshot({ path: evidence + '/village-effect.png' });
  await page.evaluate(() => {
    window.__game.model.state.settings.reducedMotion = false;
    window.__game.model.state.settings.fullMotion = true;
    window.__game.model.changed();
  });
  await expect
    .poll(() => page.evaluate(() => String(window.__game.scene.chargeEffects.get(101)?.frame.name)))
    .not.toBe('0');
});

test('phone target list selects the shoveled tree, with free toggling and no repeat purchase', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const pick = action(page, 'charge-pick');
  await pick.scrollIntoViewIfNeeded();
  await expect(pick).toBeInViewport({ ratio: 0.999 });
  await page.screenshot({ path: evidence + '/effect-shop390.png' });
  await pick.tap();
  await action(page, 'charge-review:-1').tap();
  await expect(page.locator('[data-panel="charge-effect"]')).toContainText('100 Sparky Stones');
  await action(page, 'charge-confirm:-1').tap();
  await expect.poll(() => glows(page)).toEqual([-1]);
  await expect(action(page, 'charge-review:-1')).toHaveCount(0);
  await action(page, 'charge-toggle:-1').tap();
  await expect.poll(() => glows(page)).toEqual([]);
  expect(await balance(page)).toBe(100);
  await action(page, 'obstacle-move:1').tap();
  await expect(page.locator('.placement-banner')).toContainText('Free move');
});
