import { expect, test, type Page } from '@playwright/test';
import editor from '../../reference/hud/editor-views-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });
const action = (page: Page, key: string) => page.locator(`[data-action="${key}"]`);
const positions = (page: Page) =>
  page.evaluate(() => window.__game.model.state.buildings.map((b) => [b.id, b.x, b.y]));
async function reload(page: Page) {
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
}
async function move(page: Page) {
  await action(page, 'edit-move-all').tap();
  await action(page, 'shift-village:se').tap();
  await action(page, 'shift-confirm').tap();
}
test('recover an interrupted layout, review discard and keep the original after a second reload', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.obstacles = [];
    m.changed();
  });
  const before = await positions(page);
  await action(page, 'edit').tap();
  const handle = action(page, 'editor-toggle');
  await handle.tap();
  await expect(handle).toHaveAttribute('aria-expanded', 'false');
  await expect(action(page, 'edit-done')).toBeHidden();
  await handle.tap();
  await move(page);
  const after = await positions(page);
  expect(after).toEqual(before.map(([id, x, y]) => [id, x + 1, y]));
  await reload(page);
  await expect(action(page, 'edit-done')).toHaveText(editor.save);
  await expect(page.locator('#toast')).toContainText(editor.recovered);
  expect(await positions(page)).toEqual(after);
  const cancel = action(page, 'edit-discard');
  await cancel.tap();
  const dialog = page.getByRole('dialog', { name: editor.discardTitle });
  await expect(dialog).toContainText(editor.discardText);
  await expect(page.locator('#toast')).not.toHaveClass(/show/);
  await dialog.evaluate((el) => Promise.allSettled(el.getAnimations().map((a) => a.finished)));
  await page.screenshot({ path: 'output/menu-evidence/editor-views-19/discard.png' });
  await action(page, 'close').tap();
  await expect(dialog).toBeHidden();
  expect(await positions(page)).toEqual(after);
  await cancel.tap();
  await action(page, 'edit-discard-confirm').tap();
  await expect(action(page, 'edit')).toBeVisible();
  expect(await positions(page)).toEqual(before);
  await reload(page);
  await expect(action(page, 'edit')).toBeVisible();
  expect(await positions(page)).toEqual(before);
});
test('Save commits the edited village and clears recovery', async ({ page }) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    window.__game.model.state.obstacles = [];
  });
  await action(page, 'edit').tap();
  await move(page);
  const after = await positions(page);
  await action(page, 'edit-done').tap();
  await expect(action(page, 'edit')).toBeFocused();
  await reload(page);
  await expect(action(page, 'edit')).toBeVisible();
  expect(await positions(page)).toEqual(after);
  expect(await page.evaluate(() => window.__game.model.state.editorOrigin)).toBeUndefined();
});
