import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { test, expect, type Page } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true });

type Insets = { top: number; right: number; bottom: number; left: number };

/** Chromium reports these through env(safe-area-inset-*), as a notched phone would. */
async function emulateInsets(page: Page, insets: Insets) {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride' as never, { insets } as never);
}

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  await expect(page.locator('#loading')).toBeHidden();
}

/** How far each box reaches into the unsafe margins (0 when it stays clear). */
const intrusion = (page: Page, selectors: string[], insets: Insets) =>
  page.evaluate(
    ({ selectors, insets }) =>
      Object.fromEntries(
        selectors.map((selector) => {
          const r = document.querySelector(selector)!.getBoundingClientRect();
          return [
            selector,
            Math.round(
              Math.max(
                0,
                insets.top - r.top,
                insets.left - r.left,
                r.right - (innerWidth - insets.right),
                r.bottom - (innerHeight - insets.bottom),
              ),
            ),
          ];
        }),
      ),
    { selectors, insets },
  );

const CASES: [string, { width: number; height: number }, Insets][] = [
  ['portrait', { width: 390, height: 844 }, { top: 59, right: 0, bottom: 34, left: 0 }],
  ['landscape', { width: 844, height: 390 }, { top: 0, right: 59, bottom: 21, left: 59 }],
];

for (const [name, viewport, insets] of CASES)
  test(`${name}: a full-height dialog and its close button stay clear of the notch and home indicator`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Safe-area emulation requires CDP.');
    await page.setViewportSize(viewport);
    await emulateInsets(page, insets);
    await boot(page);
    // The campaign list is taller than any phone, so its dialog fills the allowed height.
    await openSinglePlayer(page, 'tap');
    await expect(page.locator('.modal .campaign-list')).toBeVisible();
    await expect
      .poll(() => intrusion(page, ['.modal', '.modal [data-action="close"]'], insets))
      .toEqual({ '.modal': 0, '.modal [data-action="close"]': 0 });
    // Still closable with a finger.
    await page.locator('.modal [data-action="close"]').tap();
    await expect(page.locator('.modal')).toHaveCount(0);
  });

test('without insets, the battle menu uses its three-pixel frame', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Safe-area emulation requires CDP.');
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await openSinglePlayer(page, 'tap');
  await expect(page.locator('.modal .campaign-list')).toBeVisible();
  // The Classic mode picker has a three-pixel vertical backdrop on phones.
  await expect
    .poll(async () => {
      const box = (await page.locator('.modal').boundingBox())!;
      return [Math.round(box.y), Math.round(box.height)];
    })
    .toEqual([3, 844 - 6]);
});

test('short landscape: Shop tabs scroll clear of the close button and remain tappable', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Safe-area emulation requires CDP.');
  await page.setViewportSize({ width: 568, height: 320 });
  const insets = { top: 0, right: 59, bottom: 21, left: 59 };
  await emulateInsets(page, insets);
  await boot(page);
  await page.locator('.shop-btn').tap();
  const tabs = page.locator('.drawer-head .shop-tabs');
  const close = page.locator('.drawer-head [data-action="close-drawer"]');
  const treasure = page.getByRole('tab', { name: 'Treasure' });
  const tabBox = (await tabs.boundingBox())!;
  const closeBox = (await close.boundingBox())!;
  expect(tabBox.x).toBeGreaterThanOrEqual(insets.left);
  expect(tabBox.x + tabBox.width).toBeLessThanOrEqual(568 - insets.right);
  expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(568 - insets.right);
  await treasure.scrollIntoViewIfNeeded();
  const box = (await treasure.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(treasure).toHaveAttribute('aria-selected', 'true');
  await close.tap();
  await expect(page.locator('.drawer-sheet')).toHaveCount(0);
});

test('landscape hardware insets replace overlapping Classic Home margins', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Safe-area emulation requires CDP.');
  await page.setViewportSize({ width: 844, height: 390 });
  await emulateInsets(page, { top: 0, left: 59, right: 67, bottom: 21 });
  await boot(page);
  const unit = 390 / 768;
  const attack = (await page.locator('.attack-btn').boundingBox())!;
  const shop = (await page.locator('.shop-btn').boundingBox())!;
  expect(attack.x).toBeCloseTo(59 + 12 * unit, 1);
  expect(844 - shop.x - shop.width).toBeCloseTo(67 + 13 * unit, 1);
  expect(390 - shop.y - shop.height).toBeCloseTo(21 + 13 * unit, 1);
});
