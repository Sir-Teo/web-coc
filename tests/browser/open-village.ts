import type { Page } from '@playwright/test';

/** Start a fresh village for specs that exercise post-tutorial controls. */
export async function openVillage(page: Page, input: 'click' | 'tap' = 'click') {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]')[input]();
}
