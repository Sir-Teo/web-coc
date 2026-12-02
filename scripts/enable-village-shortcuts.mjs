/** @param {import('@playwright/test').Page} page */
export async function enableVillageShortcuts(page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const toggle = page.getByRole('switch', { name: 'Village shortcuts' });
  if (!await toggle.isChecked()) await toggle.click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
}
