// Enter the campaign through the same mode selector as a returning player.
/** @param {import('@playwright/test').Page} page @param {'tap' | 'click'} input */
export async function openSinglePlayer(page, input = 'click') {
  await page.locator('.attack-btn')[input]();
  const tab = page.getByRole('button', { name: 'Single Player', exact: true });
  if (await tab.getAttribute('aria-pressed') !== 'true') await tab[input]();
}
