import { expect, type Page } from '@playwright/test';
import { initialSave } from '../../src/game/model';

export async function playOpeningDialogue(page: Page) {
  const next = page.locator('[data-action="opening-next"]');
  for (const line of ['Welcome Chief!', 'This is our new Village!', 'Another puny human!']) {
    await expect(next).toContainText(line);
    await next.click();
  }
  await expect(next).toHaveCount(0);
}

// A retained Town Hall 2 save continues its original coach after upgrading the client.
export async function useEarlierCoach(page: Page) {
  await page.addInitScript(save => {
    if (!localStorage.getItem('crown-clan-save-v1'))
      localStorage.setItem('crown-clan-save-v1', JSON.stringify(save));
  }, initialSave());
}
