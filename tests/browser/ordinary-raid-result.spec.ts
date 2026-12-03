import { test, expect, type Locator } from '@playwright/test';
import frames from '../../reference/hud/ordinary-raid-result.json' with { type: 'json' };

async function expectArtwork(locator: Locator, photographed: number[]) {
  const rect = await locator.boundingBox();
  expect(rect).not.toBeNull();
  const actual = [rect!.x, rect!.y, rect!.width, rect!.height];
  for (let i = 0; i < actual.length; i++) {
    expect(Math.abs(actual[i] - photographed[i])).toBeLessThanOrEqual(6);
  }
}

test('ordinary results keep the original landmarks and settle each credited amount once', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  for (const stars of [0, 1, 2, 3]) {
    const source = stars === 0 ? frames.captures.defeat : frames.captures.victory;
    await page.setViewportSize({ width: source.width, height: source.height });
    await page.evaluate(async () => {
      const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
      const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
      const { model } = window.__game;
      const progress = freshNativeCampaign();
      progress.stars.fill(3, 0, 8);
      model.state.nativeCampaign = progress;
      model.state.army = { ...emptyArmy(), goblin: 3, swordsman: 2 };
      model.state.spells = { ...emptySpells(), lightning: 1 };
      model.state.gold = 0;
      model.state.elixir = 0;
      model.startBattle(8, false, 'goblin-v1');
    });
    await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
    const receipt = await page.evaluate(async (stars) => {
      const { isTrap } = await import('/src/game/data.ts');
      const { model } = window.__game;
      const b = model.battle!;
      // Use actual deployments and score settlement. Accelerate only the structure damage.
      model.discardRecording();
      model.activeTroop = 'goblin';
      if (!model.deploy(2.5, 2.5) || !model.deploy(2.5, 2.5)) throw Error('Goblin deployment failed');
      model.activeSpell = 'lightning';
      if (!model.castSpell(2.5, 2.5)) throw Error('Spell deployment failed');
      const structures = b.buildings.filter(v => v.kind !== 'wall' && !isTrap(v.kind));
      const hall = structures.find(v => v.kind === 'townhall')!;
      const others = structures.filter(v => v !== hall);
      const targets = [others.slice(0, 5), [hall], [hall, ...others.slice(0, 5)], structures][stars];
      for (const v of targets) model.damage(v, v.hp);
      model.finishBattle();
      return b.result!;
    }, stars);
    expect(receipt).toMatchObject({ stars, destruction: [41, 8, 50, 100][stars] });
    const dialog = page.getByRole('dialog', { name: stars ? 'Victory' : 'Defeat' });
    await expect(dialog.getByRole('img', { name: `${stars} of 3 stars` })).toBeVisible();
    await expect(dialog.locator('.raid-result-star.earned')).toHaveCount(stars);
    if (stars === 3) {
      // The center and right sockets wait for their own glint after the left one lights.
      const delays = await dialog.locator('.raid-result-star img').evaluateAll(images =>
        images.map(image => Number.parseFloat(getComputedStyle(image).animationDelay)));
      expect(delays[1] - delays[0]).toBeCloseTo(.60, 2);
      expect(delays[2] - delays[1]).toBeCloseTo(.60, 2);
    }
    await expect(dialog.locator('.raid-result-damage b')).toHaveText(`${receipt.destruction}%`);
    await expect(dialog.locator('.raid-result-unit')).toHaveCount(2);
    await expect(dialog.locator('.raid-result-goblin b')).toHaveText('x2');
    await expect(dialog.locator('.raid-result-lightning b')).toHaveText('x1');
    await expect(dialog.locator('.raid-result-slot:visible')).toHaveCount(stars === 0 ? 13 : 8);
    const showNumber = (n: number) => n.toLocaleString('en-US');
    await expect(dialog.locator('.raid-result-loot.gold b')).toHaveText(showNumber(receipt.gold));
    await expect(dialog.locator('.raid-result-loot.elixir b')).toHaveText(showNumber(receipt.elixir));
    await expectArtwork(dialog.locator('.raid-result-ribbon'), source.ribbonVisibleBounds);
    await expectArtwork(dialog.locator('.star-2'), source.centerStarVisibleBounds);
    await expectArtwork(dialog.locator('.raid-result-home'), source.homeVisibleBounds);
    await expectArtwork(dialog.locator('.raid-result-unit').first(), source.firstTroopVisibleBounds);
    await page.setViewportSize({ width: 320, height: 568 });
    const home = dialog.getByRole('button', { name: 'Return Home' });
    await expect(dialog.getByRole('heading')).toBeInViewport({ ratio: 1 });
    await expect(home).toBeInViewport({ ratio: 1 });
    await home.click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => {
      const { gold, elixir } = window.__game.model.state;
      return { gold, elixir };
    })).toEqual({ gold: receipt.gold, elixir: receipt.elixir });
  }
});

test('a long expended army keeps the hero and the last spent spell reachable', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(async () => {
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model } = window.__game;
    model.state.buildings = [makeBuilding(1, 'townhall', 36, 36, 12), makeBuilding(2, 'herohall', 36, 30)];
    model.state.king = { level: 5 };
    model.state.heroLineup = ['king'];
    const army = emptyArmy();
    const kinds = ['swordsman', 'archer', 'goblin', 'giant', 'wallbreaker', 'balloon', 'wizard', 'healer', 'dragon', 'pekka'] as const;
    for (const kind of kinds) army[kind] = 2;
    model.state.army = army;
    model.state.spells = { ...emptySpells(), lightning: 2 };
    model.startBattle(1, false, 'goblin-v1');
    if (!model.deployHero(2.5, 2.5)) throw Error('King deployment failed');
    for (const kind of kinds) {
      model.activeTroop = kind;
      if (!model.deploy(2.5, 2.5)) throw Error(`Deployment failed for ${kind}`);
    }
    model.activeSpell = 'lightning';
    if (!model.castSpell(2.5, 2.5)) throw Error('Lightning deployment failed');
    model.finishBattle();
  });
  const dialog = page.getByRole('dialog', { name: 'Defeat' });
  const strip = dialog.getByRole('group', { name: 'Troops expended' });
  await expect(strip.locator('.raid-result-unit')).toHaveCount(12);
  await expect(strip.locator('.raid-result-king small')).toHaveText('5');
  await expect(strip.locator('.raid-result-goblin b')).toHaveText('x1');
  await strip.focus();
  await strip.press('End');
  await expect(strip.locator('.raid-result-lightning')).toBeInViewport({ ratio: .99 });
  await strip.press('Home');
  await expect(strip.locator('.raid-result-king')).toBeInViewport({ ratio: .99 });
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(strip.locator('.raid-result-lightning')).toBeInViewport({ ratio: .99 });
  await expect(dialog.getByRole('button', { name: 'Return Home' })).toBeInViewport({ ratio: 1 });
});

test('friendly withdrawals keep the spent army, both player labels and one centered Return Home', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1142, height: 644 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  for (const stars of [0, 1]) {
    const village = await page.evaluate(async (stars) => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { model } = window.__game;
      const s = model.state;
      s.chiefName = 'Oakheart';
      s.buildings = [makeBuilding(1, 'townhall', 20, 20, 6)];
      const buildings = stars ? 18 : 16;
      for (let i = 1; i < buildings; i++) {
        s.buildings.push(makeBuilding(i + 1, 'cannon', 5 + 4 * (i % 5), 25 + 4 * Math.floor(i / 5)));
      }
      s.nextId = buildings + 1;
      Object.assign(s.army, { balloon: 9, wizard: 10, giant: 10 });
      s.spells.lightning = 2;
      model.startBattle(0, true);
      return { gold: s.gold, elixir: s.elixir, trophies: s.trophies, army: s.army, spells: s.spells };
    }, stars);
    await expect(page.getByRole('region', { name: 'Defender' })).toContainText('Your village');
    await expect(page.getByRole('region', { name: 'Attacker' })).toContainText('Oakheart');
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    await page.evaluate((stars) => {
      const { model } = window.__game;
      // A recording can fill up. The visible card order must survive without it.
      model.discardRecording();
      const b = model.battle!;
      model.activeTroop = 'balloon';
      for (let i = 0; i < 9; i++) if (!model.deploy(2.5, 2.5)) throw Error('Balloon deployment failed');
      model.activeSpell = 'lightning';
      for (let i = 0; i < 2; i++) if (!model.castSpell(2.5, 2.5)) throw Error('Lightning cast failed');
      for (const kind of ['wizard', 'giant'] as const) {
        model.activeSpell = null;
        model.activeTroop = kind;
        for (let i = 0; i < 10; i++) if (!model.deploy(2.5, 2.5)) throw Error('Troop deployment failed');
      }
      const targets = b.buildings.filter(v => v.kind === 'cannon').slice(0, stars ? 11 : 1);
      for (const v of targets) model.damage(v, v.hp);
      model.refreshBattleScore();
      model.changed();
    }, stars);
    await page.locator('#battle-exit').click();
    await page.getByRole('dialog', { name: stars ? 'End Battle?' : 'Surrender?' }).getByRole('button', { name: 'Okay' }).click();
    const receipt = page.getByRole('dialog', { name: stars ? 'Victory' : 'Defeat' });
    await expect(receipt).toHaveAccessibleDescription(/village, army and resources are unchanged/);
    await expect(receipt.locator('.raid-result-damage b')).toHaveText(stars ? '61%' : '6%');
    await expect(receipt.getByRole('img', { name: `${stars} of 3 stars` })).toBeVisible();
    await expect(receipt.locator('.raid-result-unit b')).toHaveText(['x9', 'x10', 'x10', 'x2']);
    const cards = receipt.getByRole('group', { name: 'Troops expended' }).getByRole('img');
    for (const [i, name] of ['Balloon', 'Wizard', 'Giant', 'Lightning'].entries())
      await expect(cards.nth(i)).toHaveAccessibleName(new RegExp(name));
    await expect(receipt.locator('.raid-result-slot,.raid-result-got,.result-wallet,.raid-result-loot')).toHaveCount(0);
    const home = receipt.getByRole('button', { name: 'Return Home' });
    // Original 1142 × 644 friendly frame. The green button face is inset from its hit box.
    await expectArtwork(home, [485, 456, 171, 78]);
    await expectArtwork(receipt.locator('.raid-result-army'), [470, 359, 201, 65]);
    await home.click();
    await expect(page.locator('.attack-btn')).toBeVisible();
    const settled = await page.evaluate(() => {
      const { gold, elixir, trophies, army, spells } = window.__game.model.state;
      return { gold, elixir, trophies, army, spells };
    });
    expect(settled).toEqual(village);
  }
});
