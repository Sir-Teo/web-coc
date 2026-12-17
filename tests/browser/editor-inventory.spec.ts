import { test, expect, type Page } from '@playwright/test';
import { openVillage } from './open-village';
import editor from '../../reference/hud/editor-views-19.json' with { type: 'json' };

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });
const control = (page: Page, key: string) => page.locator(`[data-action="${key}"]`);
const ids = (page: Page) =>
  page.evaluate(() => window.__game.model.editorInventory.map((b) => b.id));
async function point(page: Page, x: number, y: number) {
  return page.evaluate(
    ([x, y]) => {
      const pt = window.__game.scene.screenFor(x, y);
      return { x: pt.x, y: pt.y };
    },
    [x, y],
  );
}
test.beforeEach(async ({ page }) => {
  await openVillage(page, 'tap');
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    m.state.obstacles = [];
    m.changed();
    scene.focusBuilding(m.townhall!.id);
  });
  await control(page, 'edit').tap();
});

test('Erase and individual Remove return existing buildings through touch and keyboard', async ({
  page,
}) => {
  const hall = await page.evaluate(() => window.__game.model.townhall!);
  const spot = await point(page, hall.x + 2, hall.y + 2);
  await control(page, 'edit-erase').tap();
  await expect(control(page, 'edit-erase')).toHaveText(editor.eraseOn);
  await page.touchscreen.tap(spot.x, spot.y);
  await expect.poll(() => ids(page)).toEqual([hall.id]);
  await expect(control(page, 'edit-done')).toBeDisabled();
  const card = control(page, 'edit-pick:' + hall.id);
  await card.tap();
  await expect(page.locator('.placement-in-editor')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeVisible();
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.placement-in-editor')).toBeVisible();
  const origin = await point(page, hall.x + 0.5, hall.y + 0.5);
  await page.touchscreen.tap(origin.x, origin.y);
  await expect.poll(() => ids(page)).toEqual([]);
  await page.touchscreen.tap(spot.x, spot.y);
  const remove = page.getByRole('button', { name: 'Remove Town Hall to inventory', exact: true });
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => ids(page)).toEqual([hall.id]);
  await control(page, 'undo').tap();
  await expect.poll(() => ids(page)).toEqual([]);
  await expect(control(page, 'edit-done')).toBeEnabled();
});

test('Remove All confirms, drags from the tray and recovers a partially placed village', async ({
  page,
}) => {
  const before = await page.evaluate(() =>
    window.__game.model.state.buildings.map((b) => [b.id, b.x, b.y]),
  );
  await control(page, 'edit-remove-all').tap();
  const dialog = page.getByRole('dialog', { name: editor.collectTitle });
  await expect(dialog).toContainText(editor.collectText);
  await control(page, 'close').tap();
  expect(await ids(page)).toEqual([]);
  await control(page, 'edit-remove-all').tap();
  await control(page, 'edit-collect-confirm').tap();
  const tray = page.locator('.editor-tray');
  await expect(tray).toBeVisible();
  await expect.poll(() => ids(page)).toHaveLength(before.length);
  await control(page, 'undo').tap();
  await expect(tray).toHaveCount(0);
  await control(page, 'redo').tap();
  await expect(tray).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__game.scene.sprites.size)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.__game.scene.campActors.length)).toBe(0);
  await expect
    .poll(() =>
      page
        .locator('.editor-card img')
        .evaluateAll((images) => images.every((im) => (im as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true);
  await page.screenshot({ path: 'output/menu-evidence/editor-views-19/inventory.png' });
  await control(page, 'edit-scroll:right').tap();
  await expect
    .poll(() => page.locator('.editor-cards').evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await control(page, 'edit-scroll:left').tap();
  const [id] = before[0];
  const card = control(page, 'edit-pick:' + id);
  const r = await card.boundingBox();
  const dest = await point(page, 9.5, 14.5);
  await page.mouse.move(r!.x + r!.width / 2, r!.y + r!.height / 2);
  await page.mouse.down();
  await page.mouse.move(dest.x, dest.y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => ids(page)).toHaveLength(before.length - 1);
  const draft = () =>
    page.evaluate(() => window.__game.model.buildings.map((b) => [b.id, b.x, b.y]));
  expect(await draft()).toEqual([[id, 9, 14]]);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(tray).toBeVisible();
  expect(await draft()).toEqual([[id, 9, 14]]);
  await expect(control(page, 'edit-done')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(tray).toBeVisible();
  await control(page, 'edit-discard').tap();
  await control(page, 'edit-discard-confirm').tap();
  await expect(tray).toHaveCount(0);
  expect(await draft()).toEqual(before);
  await expect(control(page, 'edit')).toBeVisible();
});

test('Touch swipes scroll the tray and dragging upward places one building', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch injection');
  await control(page, 'edit-remove-all').tap();
  await control(page, 'edit-collect-confirm').tap();
  const tray = page.locator('.editor-cards');
  const first = await ids(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: string, pt?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
  const box = (await tray.boundingBox())!;
  const x = box.x + 2.5 * 58,
    y = box.y + box.height / 2;
  await touch('touchStart', { x, y });
  for (let d = 12; d <= 108; d += 12) await touch('touchMove', { x: x - d, y });
  await touch('touchEnd');
  await expect.poll(() => tray.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await ids(page)).toEqual(first);
  expect(await page.evaluate(() => window.__game.model.placement)).toBeNull();
  await tray.evaluate((el) => (el.scrollLeft = 0));
  const hall = control(page, 'edit-pick:1');
  await hall.scrollIntoViewIfNeeded();
  const r = (await hall.boundingBox())!;
  const start = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  const target = await point(page, 11.5, 10.5);
  await touch('touchStart', start);
  await touch('touchMove', { x: start.x, y: start.y - 26 });
  await touch('touchMove', target);
  await touch('touchEnd');
  await expect.poll(() => ids(page)).toEqual(first.slice(1));
  expect(await page.evaluate(() => window.__game.model.buildings.map((b) => b.id))).toEqual([1]);
  await control(page, 'editor-toggle').tap();
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(tray).toBeVisible();
    const usable = await page.evaluate(() => {
      const strip = document.querySelector('.editor-cards')!.getBoundingClientRect();
      return (
        strip.width >= 56 &&
        strip.bottom <= innerHeight &&
        !!document.elementFromPoint(strip.x + 28, strip.y + 28)?.closest('.editor-card')
      );
    });
    expect(usable).toBe(true);
    await page.screenshot({ path: `output/menu-evidence/editor-views-19/inventory-${width}.png` });
  }
});
