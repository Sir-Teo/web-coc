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
    await expect(dialog.locator('.raid-result-damage b')).toHaveText(`${receipt.destruction}%`);
    await expect(dialog.locator('.raid-result-unit')).toHaveCount(2);
    await expect(dialog.locator('.raid-result-goblin b')).toHaveText('x2');
    await expect(dialog.locator('.raid-result-lightning b')).toHaveText('x1');
    await expect(dialog.locator('.raid-result-slot')).toHaveCount(8);
    const showNumber = (n: number) => n.toLocaleString('en-US');
    await expect(dialog.locator('.raid-result-loot.gold b')).toHaveText(showNumber(receipt.gold));
    await expect(dialog.locator('.raid-result-loot.elixir b')).toHaveText(showNumber(receipt.elixir));
    await expectArtwork(dialog.locator('.raid-result-ribbon'), source.ribbonVisibleBounds);
    await expectArtwork(dialog.locator('.star-2'), source.centerStarVisibleBounds);
    await expectArtwork(dialog.locator('.raid-result-home'), source.homeVisibleBounds);
    if (stars === 3) {
      await expectArtwork(dialog.locator('.raid-result-unit').first(), frames.captures.victory.firstTroopVisibleBounds);
    }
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
