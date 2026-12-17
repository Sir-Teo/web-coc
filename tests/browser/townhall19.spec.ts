import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 844, height: 390 } });

test('Town Hall 19 moves the roster to the Shrine and draws mixed storage generations', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { MERGED_KINDS } = await import('/src/game/native-merges.ts');
    const { model: m, hud } = window.__game;
    m.state.obstacles = [];
    m.state.buildings = [
      {
        ...makeBuilding(1, 'townhall', 22, 22, 18),
        guardian: 'logger',
        guardianLevel: 3,
        guardianRoster: { longshot: 1, smasher: 2, logger: 3 },
      },
      makeBuilding(2, 'builder', 14, 14),
      makeBuilding(3, 'darkstorage', 22, 18, 13),
      makeBuilding(4, 'goldstorage', 18, 22, 19),
      makeBuilding(5, 'elixirstorage', 26, 22, 19),
      makeBuilding(6, 'goldstorage', 18, 26, 19),
      makeBuilding(7, 'goldstorage', 8, 8, 19),
      makeBuilding(8, 'goldstorage', 12, 8, 19),
    ];
    m.state.nextId = 9;
    MERGED_KINDS.forEach((kind, i) => {
      for (let n = 0; n < m.maxCount(kind); n++)
        m.state.buildings.push(
          makeBuilding(m.state.nextId++, kind, 4 + n * 4, 30 + 4 * i, m.maxLevel(kind)),
        );
    });
    m.state.gold = 27_000_000;
    m.selected = 1;
    m.changed();
    hud.render();
  });
  const menu = page.locator('.building-menu');
  await menu.locator('[data-action="upgrade:1"]').tap();
  const panel = page.locator('[data-panel=building-upgrade]');
  await expect(panel.locator('.upgrade-additions')).toContainText('Guardian Shrine');
  await expect(panel.locator('.upgrade-time')).toContainText('13d');
  const buy = panel.locator('[data-action="confirm-upgrade"]');
  await expect(buy).toContainText('27,000,000');
  await expect(buy).toBeInViewport({ ratio: 1 });
  const evidence = 'output/menu-evidence/townhall-19/';
  await expect(panel.locator('.upgrade-description')).toContainText('Guardians keep their levels');
  await panel
    .locator('img')
    .evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
  await page.screenshot({ path: evidence + 'review.png' });
  await buy.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    if (!m.townhall!.upgradeEnd) throw Error('Upgrade did not start');
    m.tick(m.townhall!.upgradeEnd);
    m.state.obstacles = [];
    for (const b of m.state.buildings.slice(2, 5)) b.level++;
    m.selected = 1;
    m.changed();
    hud.render();
  });
  await menu.getByRole('button', { name: 'Place Guardian Shrine for free' }).tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    if (!m.place(22, 26)) throw Error('Failed to place Shrine');
    m.selected = m.guardianHome!.id;
    m.changed();
    hud.render();
  });
  await expect(menu).toHaveAttribute('data-building-kind', 'guardianshrine');
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const { model: m, scene } = window.__game;
          const { views } = (scene as any).villageNativePresentation;
          return [1, 3, 4, 5, 6, m.guardianHome!.id].map(
            (id) => views.get(id)?.keys().next().value?.split(':')[1],
          );
        }),
      { timeout: 12000 },
    )
    .toEqual([
      'home19-townhall',
      'home19-darkstorage',
      'home19-goldstorage',
      'home19-elixirstorage',
      'goldstorage',
      'home19-guardianshrine',
    ]);
  await page.setViewportSize({ width: 1100, height: 740 });
  await expect(menu).toBeInViewport();
  const cycle = menu.locator('[data-action="guardian-next"]');
  expect(
    await cycle.evaluate((el) => {
      const tile = el.getBoundingClientRect();
      return el.querySelector('small')!.getBoundingClientRect().bottom <= tile.top + tile.width;
    }),
  ).toBe(true);
  await page.screenshot({ path: evidence + 'shrine.png' });
  await menu.locator('[data-action="guardians"]').tap();
  const roster = page.locator('[data-panel=guardians]');
  await expect(roster.locator('.guardian-picture b')).toHaveText(['1', '2', '3']);
  await expect(roster.locator('.guardian-line')).toContainText('Logger');
  await roster.locator('[data-action="guardian-select:smasher"]').tap();
  await expect(roster.locator('.guardian-line')).toContainText('Smasher');
  await page.screenshot({ path: evidence + 'defenders.png' });
  expect(errors).toEqual([]);
});
