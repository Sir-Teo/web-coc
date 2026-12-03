import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('buy the two missing stacks on the original six-card review and keep them after reload', async ({ page }) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const m = window.__game.model;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.state.obstacles = [];
    const castle = m.state.buildings.find(b => b.kind === 'clancastle');
    if (castle) { delete castle.locked; castle.level = 13; }
    else m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 32, 18, 13));
    m.state.gold = 18000;
    m.state.raidMedals = 30;
    m.state.castleStock = [{ kind: 'wallwrecker', level: 5, count: 1 }, { kind: 'battleblimp', level: 5, count: 1 },
      { kind: 'rage', level: 6, count: 1 }, { kind: 'freeze', level: 7, count: 1 }];
    m.setCastleRequest({ troops: [['wallwrecker', 1], ['battleblimp', 1], ['balloon', 7], ['dragon', 1]],
      spells: [['rage', 1], ['freeze', 1]] });
  });
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Battle', exact: true }).tap();
  await page.getByRole('button', { name: /Find a Match for/ }).tap();
  const castle = page.getByRole('button', { name: 'Edit Clan Castle' });
  const add = page.getByRole('button', { name: 'Add Clan Castle reinforcements for 31 Raid Medals' });
  await expect(castle.locator('.castle-missing')).toHaveCount(2);
  await expect(castle.getByRole('img', { name: /Freeze.*level 7, 1 received/ })).toBeVisible();
  await add.tap();
  const dialog = page.getByRole('dialog', { name: 'Add Reinforcements' });
  await expect(dialog).toBeFocused();
  await expect(dialog.getByRole('img', { name: /7 Balloon/ })).toBeVisible();
  const buy = dialog.getByRole('button', { name: 'Buy reinforcements for 31 Raid Medals' });
  await buy.tap();
  await expect(page.locator('#toast')).toContainText("You don't have enough Raid Medals");
  await dialog.getByRole('button', { name: 'Edit reinforcements to add' }).tap();
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('button', { name: 'Edit reinforcements to add' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  await expect(castle.locator('.castle-missing')).toHaveCount(2);
  await page.evaluate(() => { window.__game.model.state.raidMedals = 46; });
  await add.tap();
  await expect(dialog.locator('.castle-purchase-amount')).toHaveText('46');
  await buy.tap();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('Reinforcements added');
  await expect(castle.locator('.castle-missing')).toHaveCount(0);
  await expect(castle.getByRole('img', { name: /Balloon.*7 received/ })).toBeVisible();
  await page.reload();
  await page.locator('.train-add').tap();
  await expect(castle.getByRole('img', { name: /Dragon.*1 received/ })).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.state.raidMedals)).toBe(15);
});
