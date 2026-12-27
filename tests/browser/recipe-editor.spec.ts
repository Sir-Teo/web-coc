import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const evidence = 'output/menu-evidence/training';
async function open(page: Page) {
  await openVillage(page, 'tap');
  await page.getByRole('button', { name: 'Edit Army', exact: true }).tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
}

test('create, edit, cancel, delete and undo leave the deployed lineup alone until Use', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const action = (name: string) => page.locator(`[data-action="${name}"]`);
  const presets = () => page.evaluate(() => window.__game.model.state.armyPresets);
  const current = () =>
    page.evaluate(() => {
      const { army, spells, queue, spellQueue, stats } = window.__game.model.state;
      return { army, spells, queue, spellQueue, trained: stats.trained };
    });
  const before = await current();
  const title = page.locator('#recipe-title');
  const commit = action('recipe-commit');
  await action('recipe-edit:0').tap();
  await expect(commit).toBeDisabled();
  await title.fill('Fresh <squad>');
  await action('recipe-adjust:swordsman,1').tap();
  await expect(title).toHaveValue('Fresh <squad>');
  await expect(commit).toBeEnabled();
  await commit.tap();
  await expect(page.locator('#quick-slot-heading-0')).toBeFocused();
  const saved = (await presets())![0]!;
  expect(saved.name).toBe('Fresh <squad>');
  expect(saved.army.swordsman).toBe(1);
  expect(await current()).toEqual(before);
  await action('recipe-edit:0').tap();
  await action('recipe-adjust:swordsman,-1').tap();
  await expect(commit).toBeDisabled();
  await page.keyboard.press('Escape');
  expect((await presets())![0]).toEqual(saved);
  await action('recipe-edit:0').tap();
  await title.fill('Edited');
  await action('recipe-adjust:archer,1').tap();
  await page.screenshot({ path: `${evidence}/edit.png` });
  await commit.tap();
  const edited = (await presets())![0]!;
  expect(edited.army.archer).toBe(1);
  expect(edited.name).toBe('Edited');
  await expect(action('preset-undo:0')).toBeVisible();
  await action('recipe-delete:0').tap();
  await expect(page.locator('#recipe-editor-title')).toHaveText('Delete recipe?');
  await expect(action('recipe-dismiss')).toBeFocused();
  await action('recipe-dismiss').tap();
  expect((await presets())![0]).toEqual(edited);
  await action('recipe-delete:0').tap();
  await commit.tap();
  expect((await presets())![0]).toBeNull();
  await page.getByRole('button', { name: 'Undo delete' }).tap();
  expect((await presets())![0]).toEqual(edited);
  expect(await current()).toEqual(before);
  await action('preset-load:0').tap();
  expect((await current()).army).toEqual(edited.army);
  await action('recipe-delete:0').tap();
  await commit.tap();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect((await presets())![0]).toBeNull();
  expect((await current()).army).toEqual(edited.army);
});

test('saved card arranges its controls and editor stays reachable across rotation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page);
  const first = page.locator('[data-preset-slot="0"]');
  await first.locator('[data-action="preset-save:0"]').tap();
  const toast = page.locator('#toast.show');
  await expect(toast).toHaveText('Army saved.');
  const notice = (await toast.boundingBox())!;
  const sheet = (await page.locator('.training-window').boundingBox())!;
  expect(notice.y).toBeGreaterThanOrEqual(sheet.y + sheet.height);
  await page.evaluate(() => window.__game.hud.toast(''));
  for (const [width, height] of [
    [844, 390],
    [1200, 800],
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const actions = first.locator('.quick-slot-actions button');
    await expect(actions).toHaveText(['Use', 'Edit', 'Share']);
    const boxes = await actions.evaluateAll((nodes) =>
      nodes.map((n) => n.getBoundingClientRect().toJSON()),
    );
    const align = width >= 520 ? 'x' : 'y';
    const order = width >= 520 ? 'y' : 'x';
    expect(new Set(boxes.map((b) => b[align])).size).toBe(1);
    expect(boxes[0][order]).toBeLessThan(boxes[1][order]);
    expect(boxes[1][order]).toBeLessThan(boxes[2][order]);
    await page.screenshot({ path: `${evidence}/saved-${width}.png` });
    await first.locator('[data-action="recipe-edit:0"]').tap();
    for (const name of ['recipe-dismiss', 'recipe-commit']) {
      await expect(page.locator(`[data-action="${name}"]`)).toBeInViewport({ ratio: 1 });
    }
    await page.screenshot({ path: `${evidence}/editor-${width}.png` });
    const workspace = page.locator('.recipe-workspace');
    const face = workspace.locator('.recipe-add .preset-unit-face').first();
    await expect(face).toBeInViewport({ ratio: 1 });
    const remove = workspace.locator('[data-minus]').first();
    for (const control of [
      remove,
      workspace.locator('.recipe-fill').first(),
      workspace.locator('.recipe-clear').first(),
    ]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const target = (await control.boundingBox())!;
      expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(44);
    }
    await expect(face).toHaveCSS('background-image', /army-shared-troop/);
    expect(
      await face.evaluate((el) => {
        const frame = el.getBoundingClientRect();
        return Array.from(el.querySelectorAll('.preset-amount, .preset-level')).every((badge) => {
          const b = badge.getBoundingClientRect();
          return (
            b.left >= frame.left &&
            b.right <= frame.right &&
            b.top >= frame.top &&
            b.bottom <= frame.bottom
          );
        });
      }),
    ).toBe(true);
    expect(await workspace.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.locator('[data-action="recipe-dismiss"]').tap();
    await expect(first.locator('h3')).toBeFocused();
  }
});

test('holding Add updates the same controls and stops exactly at housing capacity', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await open(page);
  await page.locator('[data-action="preset-save:0"]').tap();
  await page.locator('[data-action="recipe-edit:0"]').tap();
  const add = page.locator('[data-action="recipe-adjust:swordsman,1"]');
  const minus = page.locator('[data-action="recipe-adjust:swordsman,-1"]');
  const count = page.locator('[data-quick-capacity="troops"]');
  const limit = Number(await count.getAttribute('data-limit'));
  const initial = Number(await count.getAttribute('data-amount'));
  const amount = add.locator('.preset-amount');
  const start = Number(await amount.textContent());
  const original = await add.elementHandle();
  await add.hover();
  await page.mouse.down();
  try {
    await expect(add).toBeDisabled();
    await expect(count).toHaveAttribute('data-amount', String(limit));
    await expect(page.locator('[data-action="recipe-adjust:archer,1"]')).toBeDisabled();
    expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
  } finally {
    await page.mouse.up();
  }
  await expect(amount).toHaveText(String(start + limit - initial));
  await minus.tap();
  await expect(amount).toHaveText(String(start + limit - initial - 1));
  await expect(count).toHaveAttribute('data-amount', String(limit - 1));
  await expect(add).toBeEnabled();
  await expect(page.locator('[data-action="recipe-adjust:archer,1"]')).toBeEnabled();
  await page.locator('[data-action="recipe-dismiss"]').tap();
  await expect(
    page.locator('[data-preset-slot="0"] [data-quick-capacity="troops"]'),
  ).toHaveAttribute('data-amount', String(initial));
});

test('Fill and Clear edit only the draft on a phone and refresh nearby controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const action = (key: string) => page.locator(`[data-action="${key}"]`);
  const before = await page.evaluate(() => window.__game.model.state.army);
  await action('recipe-edit:0').tap();
  const meter = page.locator('.recipe-workspace [data-quick-capacity="troops"]');
  const capacity = Number(await meter.getAttribute('data-limit'));
  const fill = action('recipe-adjust:swordsman,fill');
  const clear = action('recipe-adjust:swordsman,clear');
  await expect(clear).toBeDisabled();
  await expect(fill).toHaveAccessibleName(`Fill +${capacity} Barbarian`);
  await fill.tap();
  await expect(meter).toHaveAttribute('data-amount', String(capacity));
  await expect(action('recipe-adjust:archer,fill')).toBeDisabled();
  await expect(action('recipe-adjust:archer,1')).toBeDisabled();
  await expect(clear).toBeEnabled();
  await action('recipe-adjust:swordsman,-1').tap();
  await expect(action('recipe-adjust:archer,fill')).toHaveText('Fill +1');
  await action('recipe-adjust:archer,fill').tap();
  await clear.tap();
  await expect(meter).toHaveAttribute('data-amount', '1');
  await expect(clear).toBeDisabled();
  await expect(fill).toHaveText(`Fill +${capacity - 1}`);
  await action('recipe-commit').tap();
  const { army, armyPresets } = await page.evaluate(() => window.__game.model.state);
  expect(army).toEqual(before);
  expect(armyPresets![0]!.army).toMatchObject({ swordsman: 0, archer: 1 });
});
