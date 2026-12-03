import { test, expect, type Page } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true });

/** Touch rules key on (pointer: coarse), which not every engine's touch emulation reports. */
const coarsePointer = (page: Page) => page.evaluate(() => matchMedia('(pointer: coarse)').matches);

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
}

/**
 * The shortest of the matching controls (its laid-out height: a window scales slightly as it
 * opens), and how far any of them reaches past the screen.
 */
const controls = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const found = [...document.querySelectorAll<HTMLElement>(selector)];
    return {
      count: found.length,
      shortest: Math.min(...found.map((e) => e.offsetHeight)),
      beyond: Math.max(0, ...found.map((e) => e.getBoundingClientRect().right - innerWidth)),
    };
  }, selector);

test('phone windows fit the screen and their controls take a finger', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  // The tray scrolls inside the window; the first two rows and the close button stay reachable.
  await page.evaluate(async () => {
    const { model, hud } = window.__game;
    const { developedSave } = await import('/tests/fixtures/developed-village.ts');
    model.state = developedSave();
    model.state.tutorial = true;
    model.changed();
    hud.show('research');
  });
  const research = page.locator('.research-pick');
  await expect(research.nth(1)).toBeInViewport({ ratio: 1 });
  expect((await research.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.locator('.research-tray').evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  // All three backup buttons in Settings can be reached.
  await page.evaluate(() => window.__game.hud.show('settings'));
  const backup = await controls(page, '.save-section .game-btn');
  expect(backup.count).toBeGreaterThanOrEqual(3);
  expect(backup.beyond).toBe(0);
  if (browserName === 'chromium') {
    const touch = await page.context().newCDPSession(page);
    try {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: 180, y: 750 }],
      });
      for (const y of [700, 620, 540, 460, 380, 300, 220, 150])
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: 180, y }],
        });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const importButton = page.getByRole('button', { name: 'Import backup' });
      await expect(importButton).toBeInViewport();
      const chooser = page.waitForEvent('filechooser');
      await importButton.tap();
      expect((await chooser).isMultiple()).toBe(false);
    } finally {
      await touch.detach();
    }
  }
  test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
  expect((await controls(page, '.modal .game-btn')).shortest).toBeGreaterThanOrEqual(44);
  await page.evaluate(() => window.__game.hud.show('research'));
  expect((await controls(page, '.training-card .game-btn')).shortest).toBeGreaterThanOrEqual(44);
  // The campaign's pickers and Attack buttons.
  await page.evaluate(() => window.__game.hud.show('campaign'));
  expect((await controls(page, '.modal select')).shortest).toBeGreaterThanOrEqual(44);
  expect((await controls(page, '.campaign-card .game-btn')).shortest).toBeGreaterThanOrEqual(44);
  // A Quick army's name field.
  await page.evaluate(() => window.__game.hud.show('army-presets'));
  expect((await controls(page, '.preset-title input')).shortest).toBeGreaterThanOrEqual(44);
  // The Shop's price buttons, inside their tiles.
  await page.locator('.modal [data-action="close"]').tap();
  await page.locator('.shop-btn').tap();
  const prices = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.shop-tile')].filter((t) =>
      t.querySelector('.shop-buy'),
    );
    const price = (t: Element) => t.querySelector('.shop-buy')!.getBoundingClientRect();
    return {
      shortest: Math.min(
        ...tiles.map((t) => t.querySelector<HTMLElement>('.shop-buy')!.offsetHeight),
      ),
      spilled: tiles.filter((t) => price(t).bottom > t.getBoundingClientRect().bottom + 0.5).length,
    };
  });
  expect(prices.shortest).toBeGreaterThanOrEqual(44);
  expect(prices.spilled).toBe(0);
});

for (const viewport of [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
]) {
  test(`at ${viewport.width}×${viewport.height} every Shop price shows without scrolling the strip`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await boot(page);
    await page.locator('.shop-btn').tap();
    for (const tab of ['All', 'Decorations', 'Treasure', 'Shield']) {
      await page.locator(`[data-action="tab:${tab}"]`).tap();
      const shown = await page.evaluate(() => {
        const strip = document.querySelector('.drawer-body')!;
        const box = strip.getBoundingClientRect();
        const prices = [...strip.querySelectorAll('.shop-tile .shop-buy, .shield-price')].map((b) =>
          b.getBoundingClientRect(),
        );
        return {
          prices: prices.length,
          hidden: prices.filter((r) => r.top < box.top || r.bottom > box.bottom).length,
          scrolls: strip.scrollHeight > strip.clientHeight,
        };
      });
      expect(shown.prices, tab).toBeGreaterThan(0);
      expect(shown, tab).toMatchObject({ hidden: 0, scrolls: false });
    }
    await page.screenshot({
      path: `output/playtest/shop-landscape-${viewport.width}x${viewport.height}.png`,
    });
  });
}
