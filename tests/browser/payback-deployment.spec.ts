import { expect, test } from '@playwright/test';
import { GameModel } from '../../src/game/model';
import { openingHome } from '../../src/game/opening-home';
import { validateSave } from '../../src/game/save';

test.use({ viewport: { width: 1126, height: 520 }, isMobile: true, hasTouch: true });

test('Payback opens with three armed Wizards and counts each ground tap once', async ({ page }) => {
  test.setTimeout(90000);
  const m = new GameModel(openingHome(Date.now()), Date.now());
  m.state.openingLine = 3;
  m.beginBuild('cannon');
  m.place(26, 27);
  m.tick(m.clock + 5001);
  m.state.openingMission = 'payback';
  m.state.army.wizard = 3;
  expect(validateSave(m.state)).toBe(true);
  await page.addInitScript(save => {
    if (!localStorage.getItem('crown-clan-save-v1')) localStorage.setItem('crown-clan-save-v1', JSON.stringify(save));
  }, m.state);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.getByRole('button', { name: 'Attack!', exact: true }).tap();
  const hud = page.getByRole('region', { name: 'Payback' });
  const card = hud.getByRole('button', { name: /Wizard/ });
  await expect(card).toHaveClass(/selected/);
  await expect(card.locator('.troop-count')).toHaveText('x3');
  await expect(hud.locator('.payback-bank b')).toHaveText(['500', '750']);
  await expect(hud.locator('.payback-slot')).toHaveCount(10);
  await expect(hud.getByRole('status')).toHaveText('Tap multiple times in an empty area to deploy your troops');
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.waitForFunction(() => window.__game.scene.textures.exists('payback-field') &&
    window.__game.scene.textures.exists('payback-guide:mesh:0'));
  // Every NPC1 obstacle and torch needs the matching registered ground shadow.
  await expect(page.locator('#game')).toHaveClass(/payback-field/);
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    const shadows = scene.paybackBases.filter((obj: { visible: boolean; texture: { key: string } }) =>
      obj.visible && obj.texture.key === 'payback-scenery-shadows');
    return shadows.length === model.battle!.scenery!.length && shadows.length === 14;
  });
  const metrics = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const cannon = model.battle!.buildings.find(b => b.kind === 'cannon')!;
    const hall = model.battle!.buildings.find(b => b.kind === 'townhall')!;
    const c = scene.screenFor(cannon.x + 1.5, cannon.y + 1.5);
    const h = scene.screenFor(hall.x + 2, hall.y + 2);
    return { cannon: [c.x, c.y], hall: [h.x, h.y] };
  });
  for (const [actual, target] of [[metrics.cannon, [538.5, 213]], [metrics.hall, [788.5, 281]]] as const)
    actual.forEach((v, i) => expect(Math.abs(v - target[i])).toBeLessThanOrEqual(3));
  const rectangles = [
    { element: card, target: [177, 424, 68, 90] },
    { element: hud.locator('.payback-bank.gold'), target: [949, 19, 139, 19] },
    { element: hud.locator('.payback-bank.elixir'), target: [949, 51, 139, 19] },
    { element: hud.locator('.payback-tray'), target: [0, 420, 1126, 100] },
    { element: hud.locator('summary'), target: [939, 357, 149, 49] },
  ];
  for (const { element, target } of rectangles) {
    const box = (await element.boundingBox())!;
    [box.x, box.y, box.width, box.height].forEach((n, i) =>
      expect(Math.abs(n - target[i])).toBeLessThanOrEqual(4));
  }
  for (const [currency, balance] of [['gold', '50%'], ['elixir', '75%']]) {
    const track = hud.locator('.payback-bank.' + currency + ' i');
    await expect(track).toHaveCSS('--balance', balance);
    await expect(track).toHaveCSS('background-image', new RegExp('wallet-' + currency + '[.]webp'));
  }
  const stars = hud.locator('#battle-stars');
  await expect(stars.locator('.payback-star')).toHaveCount(3);
  await expect(stars.locator('.earned')).toHaveCount(0);
  for (const [i, target] of [956, 980, 1004].entries()) {
    const star = (await stars.locator('i').nth(i).boundingBox())!;
    expect(Math.abs(star.x + star.width / 2 - target)).toBeLessThan(1);
    expect(Math.abs(star.y + star.height / 2 - 389)).toBeLessThan(1);
  }
  const torchFrame = () => page.evaluate(() => window.__game.scene.paybackTorches.frame);
  await expect.poll(torchFrame).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__game.scene.paybackTorches.actors.map(
    (torch: { portrait: { visible: boolean } }) => torch.portrait.visible))).toEqual([false, false]);
  const guideFrame = () => page.evaluate(() => window.__game.scene.paybackGuideFrame);
  await expect.poll(guideFrame).toBeGreaterThan(0);
  const firstFrame = await guideFrame();
  await expect.poll(guideFrame).not.toBe(firstFrame);
  const visibleResidents = () => page.evaluate(() => window.__game.scene.paybackResidents.actors
    .filter(actor => actor.visible).length);
  await expect.poll(visibleResidents).toBe(3);
  const firstFoot = await page.evaluate(() => window.__game.scene.paybackResidents.actors[0].x);
  await expect.poll(() => page.evaluate(() => window.__game.scene.paybackResidents.actors[0].x)).not.toBe(firstFoot);
  // The static accessibility pose shows the three examples and the hand at the third tap.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(guideFrame).toBe(50);
  await expect.poll(torchFrame).toBe(0);
  // All three exact photographed strides, registered at their feet at this landscape zoom.
  await expect.poll(() => page.evaluate(() => window.__game.scene.paybackResidents.actors
    .map(actor => Number(actor.frame.name)))).toEqual([30, 40, 6]);
  const feet = await page.evaluate(async () => {
    const scene = window.__game.scene;
    const { uniso } = await import('/src/game/scene.ts');
    return scene.paybackResidents.actors.map(actor => {
      const tile = uniso(actor.x, actor.y), foot = scene.screenFor(tile.x, tile.y);
      return [foot.x, foot.y];
    });
  });
  for (const [i, target] of [[502.6, 263.5], [715.6, 234.5], [802.2, 323.4]].entries())
    target.forEach((v, axis) => expect(Math.abs(feet[i][axis] - v)).toBeLessThan(3));
  await page.screenshot({ path: 'output/playtest/payback-deployment-start.png' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.touchscreen.tap(metrics.cannon[0], metrics.cannon[1]);
  await expect(card.locator('.troop-count')).toHaveText('x3');
  await expect(hud.getByRole('status')).toBeVisible();
  await expect.poll(visibleResidents).toBe(3);
  const spot = { x: 571, y: 300 };
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(card.locator('.troop-count')).toHaveText('x2');
  await expect(hud.getByRole('status')).toHaveCount(0);
  await expect.poll(guideFrame).toBe(-1);
  await expect.poll(torchFrame).toBeGreaterThan(0);
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(card.locator('.troop-count')).toHaveText('x1');
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(card.locator('.troop-count')).toHaveText('x0');
  await expect(card).toBeDisabled();
  await expect.poll(visibleResidents, { timeout: 10000 }).toBe(0);
  await page.screenshot({ path: 'output/playtest/payback-deployment-empty.png' });
  expect(await page.evaluate(() => window.__game.model.battle!.remaining.wizard)).toBe(0);
  await page.evaluate(() => {
    const m = window.__game.model;
    for (let i = 0; i < 1200 && !m.battle!.finished && !m.battle!.stars; i++) m.step(.05);
  });
  await expect(stars.locator('.earned')).toHaveCount(1);
  await expect(hud.locator('#destruction-value')).toHaveText('50%');
  // The surviving Hall keeps its four edges after the Cannon and its perimeter disappear.
  expect(await page.evaluate(() => window.__game.scene.battleBoundary().length)).toBe(4);
  await page.evaluate(() => {
    const m = window.__game.model;
    for (let i = 0; i < 1200 && !m.battle!.finished && !m.battle!.loot.gold; i++) m.step(.05);
  });
  await expect.poll(() => hud.locator('.payback-bank.gold i').evaluate(el =>
    parseFloat((el as HTMLElement).style.getPropertyValue('--balance')))).toBeGreaterThan(50);
  await expect.poll(() => hud.locator('.payback-bank.gold b').innerText().then(text =>
    Number(text.replaceAll(',', '')))).toBeGreaterThan(500);
  await page.evaluate(() => {
    const m = window.__game.model;
    for (let i = 0; i < 1200 && !m.battle!.finished; i++) m.step(.05);
  });
  const result = page.getByRole('dialog', { name: 'Victory' });
  await expect(result.locator('.raid-result-damage')).toHaveText('Total damage:100%');
  await expect(result.locator('[data-count]')).toHaveText(['500', '250']);
  await expect(result.locator('.raid-result-wizard')).toHaveAttribute('aria-label', '3 Wizards expended');
  await expect(result.getByRole('button')).toHaveCount(1);
  const geometry = await result.evaluate(dialog => {
    const center = (selector: string) => {
      const r = dialog.querySelector(selector)!.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, width: r.width };
    };
    return { left: center('.star-1'), middle: center('.star-2'), right: center('.star-3'), home: center('.raid-result-home') };
  });
  const scale = geometry.middle.width / 176;
  expect(Math.abs(geometry.left.x - geometry.middle.x + 123 * scale)).toBeLessThan(2);
  expect(Math.abs(geometry.right.x - geometry.middle.x - 123 * scale)).toBeLessThan(2);
  expect(Math.abs(geometry.left.y - geometry.middle.y - 42 * scale)).toBeLessThan(2);
  expect(Math.abs(geometry.home.y - geometry.middle.y - 488 * scale)).toBeLessThan(2);
  await expect(result.locator('.raid-result-star.reveal')).toHaveCount(3);
  await page.screenshot({ path: 'output/playtest/payback-raid-result.png' });
  await result.getByRole('button', { name: 'Return Home' }).tap();
  await expect(page.locator('.opening-speech')).toContainText('Spend the Gold you loot');
  await expect(page.locator('#game')).not.toHaveClass(/payback-field/);
  expect(await page.evaluate(() => window.__game.scene.paybackResidents.actors.length)).toBe(0);
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await page.screenshot({ path: 'output/playtest/payback-return-home.png' });
  await page.locator('.opening-speech').tap();
  await expect(page.locator('.opening-speech')).toContainText('Hiring a second Builder');
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('.shop-btn').tap();
  const shop = page.getByRole('dialog', { name: 'Shop' });
  await expect(shop.getByRole('tab', { name: 'Resources' })).toHaveAttribute('aria-selected', 'true');
  const hut = shop.locator('[data-kind="builder"]');
  await expect(hut.locator('.shop-buy')).toHaveText('Free');
  await expect(shop.locator('.shop-buy:enabled')).toHaveCount(1);
  await page.screenshot({ path: 'output/playtest/payback-builder-shop.png' });
  await hut.locator('.shop-buy').tap();
  await page.getByRole('button', { name: 'Cancel placement' }).tap();
  await expect(page.locator('.opening-speech')).toContainText('Hiring a second Builder');
  await page.locator('.shop-btn').tap();
  await hut.locator('.shop-buy').tap();
  await expect(page.locator('.placement-speech')).toContainText('Hiring a second Builder');
  await page.screenshot({ path: 'output/playtest/payback-builder-placement.png' });
  await page.getByRole('button', { name: 'Confirm placement' }).tap();
  await expect(page.locator('.opening-speech')).toContainText('we’ll need Elixir');
  expect(await page.evaluate(() => [window.__game.model.builders, window.__game.model.state.gems])).toEqual([2, 250]);
  await page.locator('.opening-speech').tap();
  await page.locator('.shop-btn').tap();
  await expect(shop.locator('.shop-buy:enabled')).toHaveAttribute('data-action', 'build:collector');

});
