import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });

test('Battle in My Army reviews the army before charging for a regular opponent', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.locator('.train-add').tap();
  const army = page.getByRole('dialog', { name:'Army', exact:true });
  await army.getByRole('button', { name:'Battle', exact:true }).tap();
  const modes = page.getByRole('dialog', { name:'Multiplayer', exact:true });
  const find = modes.getByRole('button', { name:/Find a Match for/ });
  await expect(find).toBeInViewport({ratio: .99});
  await expect(modes.locator('.mm-locked')).toContainText('Unlocks at Town Hall level 7');
  await modes.getByRole('button', {name:'About regular Battles'}).tap();
  await expect(page.getByRole('dialog', { name:'Battle', exact:true })).toContainText('Next');
  await page.keyboard.press('Escape');
  const bank = () => page.evaluate(() => {
    const m = window.__game.model;
    return { gold:m.state.gold, price:m.matchSearchCost, seed:m.state.regularMatchSeed ?? 0, trophies:m.state.trophies };
  });
  const before = await bank();
  await find.tap();
  await expect(army).toBeVisible();
  await expect(army.getByRole('button', { name:'Attack!', exact:true })).toBeEnabled();
  await army.getByRole('button', {name:'Close', exact:true}).tap();
  await expect(find).toBeFocused();
  expect(await bank()).toEqual(before);
  await find.tap();
  const troops = army.getByRole('button', { name:'Edit Troops' });
  await troops.tap();
  await page.getByRole('button', { name:'Add one Barbarian', exact:true }).tap();
  await page.keyboard.press('Escape');
  await army.getByRole('button', {name:'Attack!', exact:true}).tap();
  await expect(page.locator('.battle-enemy .eyebrow')).toHaveText('BATTLE');
  expect(await bank()).toEqual({ ...before, gold: before.gold - before.price, seed: 1 });
  await expect(page.locator('[data-action="troop:swordsman"] .troop-count')).toHaveText('x13');
  await page.getByRole('button', {name:'Next opponent for ' + before.price + ' gold'}).tap();
  await expect.poll(async () => (await bank()).seed).toBe(2);
  expect((await bank()).gold).toBe(before.gold - before.price * 2);
  await page.locator('#battle-exit').tap();
  await expect(page.locator('.attack-btn')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.state.raidLog?.length ?? 0)).toBe(0);
});

test('returning from league information and Battle Log preserves the battle choices on a narrow phone', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({timeout:60000});
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {const m = window.__game.model; m.townhall!.level=10; m.changed();});
  await page.locator('.train-add').tap();
  await page.getByRole('button',{name:'Battle',exact:true}).tap();
  const modes=page.getByRole('dialog',{name:'Multiplayer'});
  await expect(modes.getByRole('button',{name:'Find a Match for 900 gold'})).toBeVisible();
  await modes.getByRole('button',{name:'League Ranking',exact:true}).tap();
  await expect(page.getByRole('dialog',{name:'Leagues'})).toBeVisible();
  await page.getByRole('button',{name:'Close leagues'}).tap();
  await expect(modes.getByRole('button',{name:'League Ranking',exact:true})).toBeFocused();
  await modes.getByRole('button',{name:'Battle Log',exact:true}).tap();
  await page.keyboard.press('Escape');
  await expect(modes.getByRole('button',{name:'Battle Log',exact:true})).toBeFocused();
  await modes.getByRole('button',{name:/Star Bonus,/}).tap();
  await expect(page.getByRole('dialog',{name:'Star Bonus'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modes.getByRole('button',{name:/Star Bonus,/})).toBeFocused();
});

test('the regular battle cards line up with the published panel and show earned stars', async ({ page }) => {
  await page.setViewportSize({width:1200, height:675});
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({timeout:60000});
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 10;
    m.state.starBonus = {stars:2, readyAt:0};
    m.changed();
  });
  await page.locator('.train-add').tap();
  await page.getByRole('button',{name:'Battle',exact:true}).tap();
  const pane = page.getByRole('dialog',{name:'Multiplayer'});
  const bounds = await pane.boundingBox();
  expect(bounds).not.toBeNull();
  // Supercell's published pane scaled to 466 by 465 pixels. The web photo uses
  // an unranked account, so the contents of the right-hand card differ.
  const regions = [
    [pane.locator('.mm-card').first(), [18,80,200,312]],
    [pane.locator('.mm-card').last(), [245,80,200,312]],
    [pane.getByRole('button',{name:'Find a Match for 900 gold'}), [31,305,172,57]],
    [pane.getByRole('button',{name:'Star Bonus, 2 of 5 stars'}), [21,414,422,33]],
  ] as const;
  for (const [label, reference] of regions) {
    const rect = (await label.boundingBox())!;
    const scaled = [(rect.x - bounds!.x) * 466 / bounds!.width, (rect.y - bounds!.y) * 465 / bounds!.height,
      rect.width * 466 / bounds!.width, rect.height * 465 / bounds!.height];
    scaled.forEach((n,i) => expect(Math.abs(n - reference[i])).toBeLessThan(4));
  }
  const stars = pane.locator('.mm-bonus span img');
  await expect(stars).toHaveCount(5);
  const rendered = await stars.evaluateAll(async elements => Promise.all(elements.map(async el => {
    const img = el as HTMLImageElement;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    canvas.getContext('2d')!.drawImage(img,0,0,16,16);
    return canvas.toDataURL();
  })));
  expect(rendered[0]).toBe(rendered[1]);
  expect(rendered[1]).not.toBe(rendered[2]);
  expect(new Set(rendered.slice(2)).size).toBe(1);
});
