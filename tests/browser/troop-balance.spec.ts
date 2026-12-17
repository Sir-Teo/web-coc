import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';

test.use({ reducedMotion: 'reduce', hasTouch: true });
for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`Thrower Army and Laboratory show the deployed tier and the next hit at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openVillage(page, 'tap');
    await useDevelopedVillage(page);
    await page.evaluate(() => {
      const { model, hud } = window.__game;
      model.state.troopLevels = { ...model.state.troopLevels, thrower: 3 };
      model.changed();
      hud.render();
    });
    await page.locator('.train-add').tap();
    const info = page.getByRole('button', { name: 'About Thrower', exact: true });
    const tile = page.locator('.army-tile').filter({ has: info });
    await expect(tile.locator('[title="Hitpoints"]')).toHaveText('2500');
    await expect(tile.locator('[title="Attack"]')).toHaveText('550');
    await info.tap();
    for (const [label, value] of [
      ['Damage per second', '220'],
      ['Damage per hit', '550'],
      ['Hitpoints', '2,500'],
      ['Movement speed', '2 tiles/s'],
    ]) {
      const row = page
        .locator('.troop-stats > div')
        .filter({ has: page.getByText(label, { exact: true }) });
      await expect(row.locator('dd')).toHaveText(value);
    }
    const evidence = `output/menu-evidence/character-19/${viewport.width}`;
    await page.screenshot({ path: evidence + '-army.png' });
    await page
      .locator('.troop-info-body')
      .getByRole('button', { name: 'Train troops', exact: true })
      .tap();
    await page.locator('[data-action="research"]').tap();
    const catalog = page.locator('[data-panel="research"]');
    await catalog.getByRole('button', { name: 'Filter research' }).tap();
    await catalog.locator('#research-search').fill('Thrower');
    await catalog.locator('[data-action="research-review:thrower"]').tap();
    const details = page.locator('[data-panel="research-review"]');
    await expect(details.locator('.lab-stats')).toContainText('2500 → 2650');
    await expect(details.locator('.lab-stats')).toContainText('550 → 575');
    await page.screenshot({ path: evidence + '-research.png' });
    await page.locator('[data-action="panel-back"]').tap();
    await expect(catalog.locator('#research-search')).toHaveValue('Thrower');
  });
}
