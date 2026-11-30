// Both the packaged checks and the browser suite enter the troop catalog through the player UI.
/** @param {import('@playwright/test').Page} page @param {'tap' | 'click'} input */
export async function openHomeArmyEditor(page, input = 'click') {
  const train = page.locator('.train-add');
  const destination = await train.getAttribute('data-action');
  await train[input]();
  if (destination === 'army-overview') {
    await page.getByRole('button', { name: 'Edit Troops', exact: true })[input]();
    await page.getByRole('button', { name: 'Open full army catalog' })[input]();
  }
}
