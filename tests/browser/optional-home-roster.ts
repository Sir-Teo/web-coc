import type { Page } from '@playwright/test';

/** The field roster is one of the optional Home shortcuts in Settings. */
export async function toggleHomeRoster(page: Page) {
  const roster = page.getByRole('button', { name: 'Current army roster' });
  if (!await roster.count()) {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('switch', { name: 'Village shortcuts' }).click();
    await page.getByRole('button', { name: 'Close dialog' }).click();
  }
  await roster.click();
}
