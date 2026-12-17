import { test, expect } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';
import { openVillage } from './open-village';
import hud from '../../reference/hud/v19.json' with { type: 'json' };
import army from '../../reference/hud/army-19.json' with { type: 'json' };

test.use({ hasTouch: true, reducedMotion: 'reduce' });

test('one fixed Edit Army control stays reachable as the roster opens and housing changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page, 'tap');
  const edit = page.getByRole('button', { name: 'Edit Army', exact: true });
  const toggle = page.getByRole('button', { name: 'Army roster' });
  const tray = page.locator('#village-roster');
  const evidence = 'output/menu-evidence/army-hud';
  await expect(page.locator('.bottom-center [data-action="army"]')).toHaveCount(1);
  await expect(edit.locator('img')).toHaveAttribute('src', '/' + hud.army.assets.edit.path);
  await expect(toggle.locator('img')).toHaveAttribute('src', '/' + hud.army.assets.open.path);
  await expect(tray).toBeHidden();
  await page.screenshot({ path: `${evidence}/village-844.png` });
  await toggle.tap();
  await expect(toggle.locator('img')).toHaveAttribute('src', '/' + hud.army.assets.close.path);
  await expect(tray).toBeVisible();
  await toggle.locator('img').evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: `${evidence}/roster-844.png` });
  await edit.tap();
  await page.locator('#army-search').fill('Barbarian');
  await page.locator('[data-action="close-drawer"]').tap();
  await tray.locator('[data-action="army-unit:archer"]').tap();
  await expect(page.locator('#army-search')).toHaveValue('');
  await expect(page.locator('[data-action="troop-info:archer"]')).toBeFocused();

  for (const kind of ['troops', 'spells'] as const) {
    await expect(page.locator(`[data-army-capacity="${kind}"] img`)).toHaveAttribute(
      'src',
      '/' + army.assets[kind].path,
    );
  }
  const meter = page.locator('[data-army-capacity="troops"]');
  const checkMeter = async (state: string) => {
    await expect(meter).toHaveAttribute('data-capacity-state', state);
    const bar = await meter.evaluate((el) => {
      const style = getComputedStyle(el, '::after');
      const model = window.__game.model;
      return {
        width: parseFloat(style.width),
        background: style.backgroundImage,
        percent: parseFloat(style.getPropertyValue('--capacity-used')),
        expected: (100 * model.armySize) / model.capacity,
      };
    });
    expect(bar.width).toBeGreaterThan(32);
    expect(bar.background).toContain('linear-gradient');
    expect(bar.percent).toBeCloseTo(bar.expected);
  };
  await checkMeter('partial');
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(meter).toBeInViewport();
    await page.screenshot({ path: `${evidence}/drawer-${width}.png` });
  }
  await page.locator('[data-action="clear-army"]').tap();
  await checkMeter('empty');
  await page.locator('[data-action="train-fill:swordsman"]').tap();
  await checkMeter('full');
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(edit).toHaveAttribute('data-capacity-state', 'full');
  await edit.tap();
  const chip = page.locator('[data-action="lineup-troop:swordsman"]');
  const level = (await chip.locator('small').boundingBox())!;
  const count = (await chip.locator('b').boundingBox())!;
  expect(level.x).toBeGreaterThan(count.x);
  expect(level.y + level.height).toBeLessThanOrEqual(count.y);
  await chip.tap();
  await checkMeter('partial');
  await page.locator('[data-action="clear-army"]').tap();
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(edit).toHaveAttribute('data-capacity-state', 'empty');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(edit).toBeInViewport({ ratio: 1 });
  await edit.tap();
  await expect(meter).toHaveAttribute('data-capacity-state', 'empty');
});

test('a village spell shortcut preserves a matching search and focuses the prepared spell', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
  await page.getByRole('button', { name: 'Edit Army', exact: true }).tap();
  await page.locator('#army-search').fill('Rage');
  await page.locator('[data-action="close-drawer"]').tap();
  const rage = page.locator('#village-roster [data-action="army-unit:rage"]');
  await rage.tap();
  await expect(page.locator('#army-search')).toHaveValue('Rage');
  await expect(page.locator('[data-action="spell-info:rage"]')).toBeFocused();
  await expect(page.locator('[data-action="lineup-spell:rage"]')).toContainText('×1');
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(rage).toBeFocused();
});
