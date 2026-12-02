import { enableVillageShortcuts } from '../../scripts/enable-village-shortcuts.mjs';
import type { Page } from '@playwright/test';

/** The field roster is one of the optional Home shortcuts in Settings. */
export async function toggleHomeRoster(page: Page) {
  const roster = page.getByRole('button', { name: 'Current army roster' });
  if (!await roster.count()) await enableVillageShortcuts(page);
  await roster.click();
}
