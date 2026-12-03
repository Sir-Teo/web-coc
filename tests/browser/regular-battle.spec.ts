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
  const info = page.getByRole('dialog', { name:'Battle Info', exact:true });
  await expect(info).toContainText('Next');
  await info.getByRole('tab', {name:'Shield'}).tap();
  await expect(info.getByRole('tabpanel')).toContainText('8h Magic Shield');
  await page.keyboard.press('ArrowRight');
  await expect(info.getByRole('tab', {name:'Revenge'})).toBeFocused();
  await expect(info.getByRole('tabpanel')).toContainText('Defense Log');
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
  const rankedInfo = modes.getByRole('button',{name:'About Ranked Battles'});
  await rankedInfo.tap();
  const ranked = page.getByRole('dialog',{name:'Ranked Battle Info'});
  await expect(ranked.getByRole('tab',{name:'Overview'})).toHaveAttribute('aria-selected','true');
  for (const [tab, text] of [['Sign-up','auto sign-up'],['Battle','set number of attacks'],['Results','four-week break']]) {
    await ranked.getByRole('tab',{name:tab,exact:true}).tap();
    await expect(ranked.getByRole('tabpanel')).toContainText(text);
    await expect(ranked.getByRole('tabpanel').locator('p').last()).toBeInViewport({ratio: .98});
  }
  await ranked.getByRole('button',{name:'Close'}).tap();
  await expect(rankedInfo).toBeFocused();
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
    m.townhall!.level = 16;
    m.state.starBonus = {stars:2, readyAt:0};
    m.changed();
  });
  await page.locator('.train-add').tap();
  await page.getByRole('button',{name:'Battle',exact:true}).tap();
  const pane = page.getByRole('dialog',{name:'Multiplayer'});
  // Sample the panel and its children in the same frame. Opening the dialog
  // scales the entire pane, and the raster reference measures the settled crop.
  const regions = await pane.evaluate(el => {
    const pane = el.getBoundingClientRect();
    return ['.mm-card:first-child','.mm-card:last-child','.mm-find','.mm-bonus','.mm-bonus span'].map(selector => {
      const r = el.querySelector(selector)!.getBoundingClientRect();
      return [(r.x-pane.x)*466/pane.width, (r.y-pane.y)*498/pane.height, r.width*466/pane.width, r.height*498/pane.height];
    });
  });
  await expect(pane.getByRole('button',{name:'Find a Match for 1500 gold'})).toBeVisible();
  // Supercell's 998 × 1067 in-game support screenshot at 466 × 498. The original account is enrolled. The right card's bounds are comparable.
  const reference = [[29,101,200,310], [243,101,199,310], [43,324,171,56], [29,455,414,33], [180,462,106,22]];
  regions.forEach((rect,region) => rect.forEach((n,axis) => {
    expect(Math.abs(n-reference[region][axis]), `region ${region}, axis ${axis}`).toBeLessThan(4);
  }));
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

test('a cold Home Attack opens Multiplayer and the explicit Goblin Map keeps its own destination', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({timeout:60000});
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => { const m=window.__game.model; m.state.settings.villageShortcuts=true; m.changed(); });
  const attack = page.locator('.attack-btn');
  const modes = page.getByRole('dialog', {name:'Multiplayer'});
  const campaign = page.getByRole('dialog', {name:'Single Player'});
  await page.getByRole('button', {name:'Campaign map'}).tap();
  await expect(campaign).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', {name:'Campaign map'})).toBeFocused();
  await attack.tap();
  await expect(modes.getByRole('button',{name:'Find a Match for 10 gold'})).toBeVisible();
  await modes.getByRole('button',{name:'Single Player',exact:true}).tap();
  await page.keyboard.press('Escape');
  await expect(attack).toBeFocused();
  await attack.tap();
  await expect(campaign).toBeVisible();
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({timeout:60000});
  await attack.tap();
  await expect(modes).toBeVisible();
  await expect(modes.getByRole('button',{name:'Multiplayer',exact:true})).toHaveAttribute('aria-pressed','true');
});

for (const [width,height] of [[1200,675],[844,390],[390,844]]) {
  test(`a regular scout shows the price of Next at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({width,height});
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({timeout:60000});
    await page.locator('[data-action="skip-tutorial"]').tap();
    await page.locator('.attack-btn').tap();
    await page.getByRole('button',{name:'Find a Match for 10 gold'}).tap();
    await page.getByRole('button',{name:'Attack!',exact:true}).tap();
    const next=page.getByRole('button',{name:'Next opponent for 10 gold'});
    const price=next.locator('.raid-search-price');
    await expect(page.locator('.regular-battle .battle-speed')).toBeHidden();
    await expect(price).toBeInViewport({ratio:.98});
    await expect(price).toHaveText('10');
    if (width>height) {
      await expect(page.locator('.raid-wallet')).toBeInViewport({ratio:.98});
      await expect(page.locator('.raid-clock')).toBeInViewport({ratio:.98});
      await expect(page.locator('.destruction')).toBeHidden();
      await expect(page.locator('.loot-track').first()).toBeHidden();
      await expect(page.locator('.prep-banner')).toHaveCSS('clip-path', 'inset(50%)');
      await expect(page.locator('.prep-banner')).toHaveCSS('pointer-events', 'none');
    }
    const gold = await page.evaluate(()=>window.__game.model.state.gold);
    await next.tap();
    await expect.poll(()=>page.evaluate(()=>window.__game.model.state.gold)).toBe(gold-10);
    await page.locator('#battle-exit').tap();
    await expect(page.locator('.attack-btn')).toBeVisible();
  });
}

test('a regular attack exposes Fast Forward at two combat minutes and toggles from normal to 4×', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.locator('.attack-btn').tap();
  await page.getByRole('button', { name: 'Find a Match for 10 gold' }).tap();
  await page.getByRole('button', { name: 'Attack!', exact: true }).tap();
  const speed = page.getByRole('button', { name: 'Fast Forward' });
  await expect(page.locator('[data-action="next-regular"]')).toBeVisible();
  await expect(speed).toBeHidden();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.evaluate(() => {
    const model = window.__game.model;
    model.step(30);
    model.battle!.elapsed = 117;
    model.changed();
  });
  await expect(speed).toBeHidden();
  await expect(speed).toBeVisible({ timeout: 15000 });
  const damage = await page.locator('.destruction').boundingBox();
  const fastForward = await speed.boundingBox();
  expect(fastForward!.y + fastForward!.height).toBeLessThan(damage!.y);
  expect(fastForward!.x).toBeGreaterThan(844 * .85);
  await speed.tap();
  await expect(speed).toHaveAttribute('aria-pressed', 'true');
  await expect(speed).toHaveText('4x');
  await speed.tap();
  await expect(speed).toHaveAttribute('aria-pressed', 'false');
  await expect(speed).toHaveText('1x');
});

test('one-star withdrawal from a regular opponent keeps the defender, credited loot and spent Giant on screen', async ({ page }) => {
  await page.setViewportSize({ width: 1142, height: 644 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 3;
    m.state.gold = 2000;
    m.state.elixir = 0;
    m.state.chiefName = 'Oakheart';
    m.state.army.giant = 14;
    if (!m.findRegularMatch()) throw Error('Could not find the first regular opponent');
  });
  const opponent = await page.locator('.battle-enemy h2').innerText();
  expect(opponent).toBe('Brute Force');
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.evaluate(async () => {
    const { isTrap } = await import('/src/game/data.ts');
    const m = window.__game.model;
    m.activeTroop = 'giant';
    for (let i = 0; i < 14; i++) if (!m.deploy(2.5, 2.5)) throw Error('Giant deployment failed');
    // Keep the Town Hall standing. Eight of thirteen buildings earn 61% and one star.
    const others = m.battle!.buildings.filter(v => v.kind !== 'townhall' && v.kind !== 'wall' && !isTrap(v.kind));
    for (const v of others.slice(0, 8)) m.damage(v, v.hp);
    m.refreshBattleScore();
    m.changed();
  });
  await page.locator('#battle-exit').tap();
  await page.getByRole('dialog', { name: 'End Battle?' }).getByRole('button', { name: 'Okay' }).tap();
  const receipt = page.getByRole('dialog', { name: 'Victory' });
  await expect(receipt.locator('.raid-result-damage b')).toHaveText('61%');
  await expect(receipt.getByRole('img', { name: '1 of 3 stars' })).toBeVisible();
  await expect(receipt.locator('.result-opponent-name')).toHaveText(opponent);
  await expect(receipt.getByRole('img', { name: 'Unranked' })).toBeVisible();
  await expect(receipt.locator('.raid-result-slot, .result-wallet .gems, .raid-result-loot.trophies')).toHaveCount(0);
  const giant = receipt.getByRole('img', { name: 'Giant, level 1, 14 deployed' });
  await expect(giant).toHaveText('x14');
  const home = receipt.getByRole('button', { name: 'Return Home' });
  for (const item of [giant, home]) {
    const box = (await item.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - 571)).toBeLessThanOrEqual(2);
  }
  const settled = await page.evaluate(() => {
    const m = window.__game.model;
    return { result: m.battle!.result!, gold: m.state.gold, elixir: m.state.elixir, trophies: m.state.trophies };
  });
  for (const key of ['gold', 'elixir'] as const)
    await expect(receipt.locator(`.raid-result-loot.${key} b`)).toHaveText(settled.result[key].toLocaleString('en-US'));
  await home.tap();
  await expect(page.locator('.attack-btn')).toBeVisible();
  expect(await page.evaluate(() => {
    const { gold, elixir, trophies, army } = window.__game.model.state;
    return [gold, elixir, trophies, army.giant];
  })).toEqual([settled.gold, settled.elixir, settled.trophies, 14]);
});
