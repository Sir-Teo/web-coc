import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test('saved village previews select a shared action row and copy only after review', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1152, height: 800 });
  await openVillage(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.obstacles = [{ id: 1, kind: 'pine-tree', x: 38, y: 38 }];
    m.saveLayout(0);
    m.saveLayout(1);
    Object.assign(
      m.layouts[1].slots.find((p) => p.id === m.townhall!.id)!,
      { x: 38, y: 38 },
    );
    m.changed();
  });
  await page.getByRole('button', { name: 'Edit village layout' }).click();
  const action = (a: string) => page.locator(`[data-action="${a}"]`);
  await action('layouts').click();
  await expect(page.locator('.layout-primary:visible')).toHaveCount(1);
  await expect(page.locator('.layout-map svg')).toHaveCount(2);
  // The same wall post appears many times. Check the rendered SVG geometry,
  // including intrinsic PNG sizing inside references on both browser engines.
  await expect.poll(() => page.locator('.layout-map svg').evaluateAll((maps) =>
    maps.every(map => {
      const wall = map.querySelector<SVGImageElement>('defs image[href*="/wall/level-"]');
      if (!wall) return false;
      const copies = map.querySelectorAll<SVGUseElement>(`use[href="#${wall.id}"]`);
      return copies.length > 1 && Array.from(copies).every(copy => copy.getBBox().width > 0);
    }),
  )).toBe(true);
  await expect(page.locator('.layout-thumbnail.active')).toContainText('Active layout');
  await expect(page.getByAltText('Obstacle')).toBeVisible();
  await expect(page.locator('[data-layout-state="empty"] .layout-alerts img')).toHaveCount(0);
  await action('layout-select:1').click();
  await expect(action('layout-edit:1')).toBeVisible();
  for (const [w, h] of [
    [1152, 800],
    [844, 390],
    [667, 375],
    [640, 320],
    [390, 844],
    [320, 480],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => document.fonts.ready);
    const body = page.locator('.layouts-body');
    await expect
      .poll(() => body.evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBeLessThanOrEqual(1);
    await body.evaluate((el) => (el.scrollTop = 0));
    await page.screenshot({
      path: `output/menu-evidence/layouts/${w}.png`,
      animations: 'disabled',
    });
    if (w > h) await expect(action('layout-edit:1')).toBeInViewport({ ratio: 0.99, timeout: 1000 });
  }
  await page.setViewportSize({ width: 1152, height: 800 });
  await action('layout-select:0').click();
  await action('layout-copy:0').click();
  await action('layout-target:1').click();
  await expect(action('layout-cancel:0')).toBeFocused();
  await action('layout-cancel:0').click();
  await expect(page.getByAltText('Obstacle')).toBeVisible();
  await action('layout-copy:0').click();
  await action('layout-target:1').click();
  await action('layout-replace:1').click();
  await expect(page.getByAltText('Obstacle')).toHaveCount(0);
  await action('layout-undo:1').click();
  await expect(page.getByAltText('Obstacle')).toBeVisible();
  await action('layout-copy:1').click();
  await expect(page.getByRole('button', { name: "Can't replace active layout" })).toBeDisabled();
  await action('layout-target:2').click();
  await expect(page.getByAltText('Obstacle')).toHaveCount(2);
  await action('layout-edit:2').click();
  await expect(page.locator('.layouts-body')).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.editorInventory.map((b) => b.kind))).toEqual(
    ['townhall'],
  );
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  expect(await page.evaluate(() => window.__game.model.editorInventory.length)).toBe(0);
});
