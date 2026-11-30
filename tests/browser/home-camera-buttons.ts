import { expect, type Page } from '@playwright/test';

export async function enableHomeCameraButtons(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const toggle = page.getByRole('switch', { name: 'Village camera buttons' });
  await toggle.click();
  await expect(toggle).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('group', { name: 'Village camera' })).toBeVisible();
}
