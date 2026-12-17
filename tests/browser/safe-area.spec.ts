import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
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
    await openCampaignList(page, 'tap');
    await expect(page.locator('.modal .campaign-list')).toBeVisible();
    await expect
      .poll(() => intrusion(page, ['.modal', '.modal [data-action="close"]'], insets))
      .toEqual({ '.modal': 0, '.modal [data-action="close"]': 0 });
    // Still closable with a finger.
    await page.locator('.modal [data-action="close"]').tap();
    await expect(page.locator('.modal')).toHaveCount(0);
  });

test('without insets, dialogs keep their previous size', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Safe-area emulation requires CDP.');
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await openCampaignList(page, 'tap');
  await expect(page.locator('.modal .campaign-list')).toBeVisible();
  // 12 pixels of backdrop on every side, as before.
  await expect
    .poll(async () => {
      const box = (await page.locator('.modal').boundingBox())!;
      return [Math.round(box.y), Math.round(box.height)];
    })
    .toEqual([12, 844 - 24]);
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
  const treasure = tabs.locator('[data-action="tab:Treasure"]');
  // Measure the header after its slide-in, including on normal motion settings.
  await close.tap({ trial: true });
  const tabBox = (await tabs.boundingBox())!;
  const closeBox = (await close.boundingBox())!;
  expect(tabBox.x).toBeGreaterThanOrEqual(insets.left);
  expect(tabBox.x + tabBox.width).toBeLessThanOrEqual(568 - insets.right);
  expect(tabBox.x + tabBox.width).toBeLessThanOrEqual(closeBox.x);
  expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(568 - insets.right);
  await treasure.scrollIntoViewIfNeeded();
  const box = (await treasure.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(treasure).toHaveAttribute('aria-selected', 'true');
  await close.tap();
  await expect(page.locator('.drawer-sheet')).toHaveCount(0);
});
