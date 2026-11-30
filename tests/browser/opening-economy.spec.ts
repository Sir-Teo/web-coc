import { expect, test } from '@playwright/test';
import { GameModel } from '../../src/game/model';
import { openingHome } from '../../src/game/opening-home';

test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

test('Home construction leads through Goblin Forest, naming, Town Hall 2 and the builder menu', async ({ page }) => {
  test.setTimeout(180000);
  const now = Date.now();
  const model = new GameModel(openingHome(now), now);
  model.state.openingLine = 3;
  model.beginBuild('cannon');
  model.place(26, 27);
  model.tick(now + 5001);
  model.state.openingMission = 'payback';
  model.state.army.wizard = 3;
  model.continueOpening();
  model.deploy(24.5, 28.05);
  for (let i = 0; i < 1200 && !model.battle!.finished; i++) model.step(.05);
  model.returnHome();
  expect(model.state.army.wizard).toBe(2);
  await page.addInitScript(save => {
    if (!localStorage.getItem('crown-clan-save-v1')) localStorage.setItem('crown-clan-save-v1', JSON.stringify(save));
  }, model.state);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  const speech = page.locator('.opening-speech');
  for (const kind of ['builder', 'collector', 'elixirstorage', 'goldstorage', 'barracks']) {
    if (kind !== 'barracks') await speech.tap();
    await page.locator('.shop-btn').tap();
    const shop = page.getByRole('dialog', { name: 'Shop' });
    await expect(shop.locator('.shop-buy:enabled')).toHaveAttribute('data-action', 'build:' + kind);
    await shop.locator('.shop-buy:enabled').tap();
    await page.getByRole('button', { name: 'Confirm placement' }).tap();
    if (kind !== 'builder') {
      await page.evaluate(kind => {
        const m = window.__game.model;
        const job = m.state.buildings.find(b => b.kind === kind && b.constructing);
        if (job?.upgradeEnd) m.tick(job.upgradeEnd + 1);
      }, kind);
    }
    if (kind === 'collector') {
      await expect(speech).toContainText('Great! Elixir');
      await page.reload();
      await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
      await expect(speech).toContainText('Great! Elixir');
    }
    if (kind === 'goldstorage') {
      await expect(speech).toContainText('We Goblins love Gold');
      await speech.tap();
    }
  }
  await expect(speech).toContainText("Now let's train some Troops!");
  await speech.tap();
  const editor = page.getByRole('dialog', { name: 'Edit Army' });
  const barbarian = editor.locator('[data-action="train:swordsman"]');
  for (let i = 0; i < 12; i++) await barbarian.tap();
  await expect(editor).toHaveCount(0);
  await expect(speech).toContainText('unleash those Barbarians');
  await speech.tap();
  const attack = page.locator('[data-action="map-attack:1"]');
  await expect(attack).toBeVisible();
  await attack.tap();
  await expect(page.locator('.battle-enemy h2')).toHaveText('Goblin Forest');
  expect(await page.evaluate(() => {
    const army = window.__game.model.battle!.remaining;
    return [army.swordsman, army.wizard];
  })).toEqual([12, 2]);
  // Finish the real raid with deterministic simulation time. The return from the
  // result and all following Home interactions use the live touch interface.
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const kind of ['swordsman', 'wizard'] as const) {
      m.activeTroop = kind;
      for (let count = m.battle!.remaining[kind]; count > 0; count--) m.deploy(22, 27);
    }
    for (let i = 0; i < 5000 && !m.battle!.finished; i++) m.step(.05);
  });
  const result = page.getByRole('dialog', { name: 'Victory' });
  await expect(result.locator('.raid-result-damage')).toContainText('100%');
  await expect(result.locator('.raid-result-unit')).toHaveCount(2);
  await result.getByRole('button', { name: 'Return Home' }).tap();
  await expect(speech).toContainText('What shall we call you?');
  await speech.tap();
  const name = page.getByRole('textbox', { name: 'Chief name' });
  await name.fill('A');
  await page.getByRole('button', { name: 'Done', exact: true }).tap();
  await expect(page.getByRole('alert')).toHaveText('Name is too short!');
  await name.fill('<Ash>');
  for (const viewport of [{ width: 390, height: 844 }, { width: 568, height: 320 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    const frame = (await page.locator('#chief-form').boundingBox())!;
    expect(frame.x).toBeGreaterThanOrEqual(0);
    expect(frame.y + frame.height).toBeLessThanOrEqual(viewport.height);
    await expect(name).toHaveValue('<Ash>');
  }
  await name.press('Enter');
  await expect(speech).toContainText('we can afford to upgrade the Town Hall');
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await expect(page.locator('.player-name')).toHaveText('<Ash>');
  const hall = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const p = scene.screenFor(model.townhall!.x + 2, model.townhall!.y + 2);
    return { x: p.x, y: p.y, id: model.townhall!.id };
  });
  await page.touchscreen.tap(hall.x, hall.y);
  const upgrade = page.locator(`#context [data-action="upgrade:${hall.id}"]`);
  await expect(upgrade).toBeVisible();
  const balance = () => page.evaluate(() => window.__game.model.state.gold);
  const gold = await balance();
  await upgrade.tap();
  const review = page.getByRole('dialog', { name: 'Upgrade to level 2?' });
  await expect(review.locator('.hall-timer')).toContainText('10s');
  await expect(review.locator('.hall-unlocks li')).toHaveCount(5);
  await review.getByRole('button', { name: 'Close' }).tap();
  expect(await balance()).toBe(gold);
  await upgrade.tap();
  await review.getByRole('button', { name: 'Upgrade Town Hall for 1,000 gold' }).tap();
  expect(await balance()).toBe(gold - 1000);
  // Earlier construction used simulated deadlines, which can put the village
  // ahead of wall time. Use that same clock through the final ten-second job.
  const duration = await page.evaluate(() => {
    const m = window.__game.model;
    const { upgradeStart, upgradeEnd } = m.townhall!;
    const elapsed = upgradeEnd! - upgradeStart!;
    m.tick(upgradeEnd!);
    return elapsed;
  });
  expect(duration).toBe(10000);
  await expect(page.locator('.opening-speech')).toContainText('unlock new things');
  expect(await balance()).toBe(gold - 100);
  await speech.tap();
  const builder = page.locator('.opening-builder-target');
  await expect(builder).toBeVisible();
  await expect(page.locator('.builder-speech')).toHaveCount(0);
  await builder.tap();
  await expect(page.locator('.builder-speech')).toContainText('Select a building suggestion');
  await expect(builder).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: /close/i }).first().tap();
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await expect(builder).toBeVisible();
  await builder.tap();
  await page.locator('.builder-menu .builder-option').first().tap();
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.state.chiefName, m.townhallLevel, m.busy, m.state.tutorial, m.state.openingMission];
  })).toEqual(['<Ash>', 2, 0, true, 'free']);
});
