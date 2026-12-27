import { test, expect, type Page } from '@playwright/test';
import { openShopWithClearGround } from './shop-fixture';

test.use({
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  viewport: { width: 956, height: 440 },
});

const control = (page: Page, action: string) => page.locator(`[data-action="${action}"]`);

test('a filtered pickup returns on cancel, spends once and releases its builder on time', async ({
  page,
}) => {
  await openShopWithClearGround(page);
  await page.clock.setFixedTime(await page.evaluate(() => new Date(window.__game.model.clock)));
  await control(page, 'build-filter').tap();
  for (const value of ['elixir', 'ready', 'time'])
    await control(page, 'build-choice:' + value).tap();
  await control(page, 'build-apply').tap();
  const mine = control(page, 'build:goldmine');
  await expect(mine).toBeInViewport();
  await expect(page.locator('[data-drag="goldmine"] .build-duration')).toHaveText('5s');
  await expect(control(page, 'build:collector')).toHaveCount(0);
  const status = () =>
    page.evaluate(() => {
      const m = window.__game.model;
      return { busy: m.busy, mines: m.countOf('goldmine'), elixir: m.state.elixir };
    });
  const before = await status();
  await mine.tap();
  await expect(page.locator('.placement-banner')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mine).toBeFocused();
  await expect(control(page, 'build-filter')).toHaveAttribute('data-filtered', 'true');
  expect(await status()).toEqual(before);
  await mine.tap();
  await expect(page.locator('.placement-banner')).toBeVisible();
  const tile = await page.evaluate(() => {
    const { model, scene } = window.__game;
    for (let y = 140; y < innerHeight - 110; y += 10)
      for (let x = 120; x < innerWidth - 120; x += 10) {
        const g = scene.gridAtScreen(x, y);
        if (
          document.elementFromPoint(x, y) === scene.game.canvas &&
          model.canPlace('goldmine', Math.floor(g.x), Math.floor(g.y))
        )
          return { x, y };
      }
    throw Error('No clear ground');
  });
  await page.touchscreen.tap(tile.x, tile.y);
  await expect.poll(status).toEqual({ busy: 1, mines: 1, elixir: before.elixir - 150 });
  const job = await page.evaluate(() => {
    const mine = window.__game.model.state.buildings.find((b) => b.kind === 'goldmine')!;
    return { start: mine.upgradeStart!, end: mine.upgradeEnd! };
  });
  expect(job.end - job.start).toBe(5000);
  await page.keyboard.press('Escape');
  await page.locator('.shop-btn').tap();
  await control(page, 'tab:Resources').tap();
  await control(page, 'build-filter').tap();
  await control(page, 'build-choice:ready').tap();
  await control(page, 'build-apply').tap();
  await expect(mine).toHaveCount(0);
  await page.clock.setFixedTime(job.end + 1);
  await expect(mine).toBeEnabled();
  expect(await status()).toEqual({ busy: 0, mines: 1, elixir: before.elixir - 150 });
});

for (const [width, height] of [
  [320, 568],
  [568, 320],
  [956, 440],
  [1280, 720],
]) {
  test(`filter choices, sorting, clear and dismissal at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openShopWithClearGround(page);
    const open = control(page, 'build-filter');
    const apply = control(page, 'build-apply');
    await open.tap();
    const dialog = page.locator('[data-panel="build-filter"]');
    for (const button of await dialog.locator('button').all())
      await expect(button).toBeInViewport({ ratio: 0.99 });
    await control(page, 'build-choice:gems').tap();
    await expect(apply).toHaveText('Show 0 projects');
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await expect(open).toHaveAttribute('data-filtered', 'false');
    await open.tap();
    await control(page, 'build-choice:gems').tap();
    await apply.tap();
    await control(page, 'build-clear').tap();
    await expect(open).toBeFocused();
    await open.tap();
    for (const option of ['time', 'reverse', 'ready'])
      await control(page, 'build-choice:' + option).tap();
    const caption = await apply.innerText();
    await apply.tap();
    const times = await page
      .locator('.shop-strip .build-duration')
      .evaluateAll((items) => items.map((i) => Number(i.getAttribute('data-seconds'))));
    expect(times.length).toBeGreaterThan(1);
    expect(caption).toContain(String(times.length));
    expect(times).toEqual([...times].sort((a, b) => b - a));
    await control(page, 'tab:Treasure').tap();
    await expect(open).toHaveCount(0);
    await expect(page.locator('[data-pack="gold-10"]')).toHaveCount(1);
    await control(page, 'tab:Resources').tap();
    await expect(open).toHaveAttribute('data-filtered', 'true');
    await open.tap();
    await control(page, 'build-choice:reset').tap();
    await apply.tap();
    await expect(open).toHaveAttribute('data-filtered', 'false');
  });
}

test('a live quote change keeps the inspected project open and focused', async ({ page }) => {
  await openShopWithClearGround(page);
  const mine = control(page, 'build:goldmine');
  const tile = page.locator('.shop-tile').filter({ has: mine });
  const description = tile.locator('.shop-info div');
  await tile.locator('summary').tap();
  await description.focus();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.elixir = 0;
    m.changed();
  });
  await expect(tile).toHaveAttribute('data-shop-state', 'short');
  await expect(description).toBeFocused();
  await expect(mine).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(tile.locator('summary')).toBeFocused();
  await expect(mine).toBeVisible();
});

test('search previews the filtered count, respects cancellation and never starts a purchase', async ({
  page,
}) => {
  await openShopWithClearGround(page);
  const search = page.getByRole('searchbox', { name: 'Search buildings' });
  const open = control(page, 'build-filter');
  const apply = control(page, 'build-apply');
  await open.tap();
  await search.pressSequentially('Mine GOLD');
  await expect(search).toBeFocused();
  await expect(apply).toHaveText('Show 1 project');
  await control(page, 'build-choice:gold').tap();
  await expect(apply).toHaveText('Show 0 projects');
  await expect(search).toHaveValue('Mine GOLD');
  await control(page, 'build-choice:any').tap();
  await search.press('Enter');
  await expect(page.locator('.shop-tile')).toHaveCount(1);
  await expect(control(page, 'build:goldmine')).toBeVisible();
  await expect(open).toBeFocused();
  await open.tap();
  await search.fill('Storage');
  await search.press('Escape');
  await expect(page.locator('.shop-tile')).toHaveCount(1);
  await open.tap();
  await expect(search).toHaveValue('Mine GOLD');
  await control(page, 'build-choice:reset').tap();
  await expect(search).toHaveValue('');
  await apply.tap();
  await expect(open).toHaveAttribute('data-filtered', 'false');
  await expect(control(page, 'build:collector')).toBeVisible();
});
