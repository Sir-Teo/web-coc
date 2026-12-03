import { expect, test } from '@playwright/test';
import armyReference from '../../reference/hud/army-overview-frame.json' with { type: 'json' };

test.use({ viewport: { width: 903, height: 498 }, hasTouch: true,
  isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox'); } });

test.beforeEach(async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 14;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'spellfactory', 30, 30, 5),
      makeBuilding(m.state.nextId++, 'workshop', 35, 30, 4));
    m.train('wallwrecker');
    m.brew('lightning', 2);
  });
  await page.locator('.train-add').tap();
});

test('spell and siege edits each keep the other rosters and open the matching detailed catalog', async ({ page }) => {
  const overview = page.getByRole('dialog', { name: 'Army', exact: true });
  const troops = overview.getByRole('button', { name: 'Edit Troops' });
  const spells = overview.getByRole('button', { name: 'Edit Spells' });
  const siege = overview.getByRole('button', { name: 'Edit Siege Machines' });
  for (const [opener, section, kind, family] of [
    [spells, 'Spells', 'lightning', 'spells'], [siege, 'Siege Machines', 'wallwrecker', 'siege'],
  ] as const) {
    await opener.tap();
    const picker = page.getByRole('dialog', { name: section, exact: true });
    await expect(picker.locator(`[data-picker-unit="${kind}"] .picker-count`)).toHaveText(family === 'spells' ? '×2' : '×1');
    await expect(picker.locator('[data-picker-unit="swordsman"]')).toHaveCount(0);
    await picker.getByRole('button', { name: `Clear ${section.toLowerCase()}`, exact: true }).tap();
    await expect(picker.locator('.picker-trash')).toBeDisabled();
    await expect(picker.locator('.picker-capacity')).toHaveText(/^0\/[1-9]/);
    await picker.getByRole('button', { name: 'Open full army catalog' }).tap();
    await expect(page.locator('#army-family')).toHaveValue(family);
    await page.getByRole('button', { name: 'Back to Army overview' }).tap();
    await expect(troops).toContainText('×12');
  }
});

test('swiping scrolls the picker, unit info restores it, and rotating keeps its controls on screen', async ({ page }) => {
  const troops = page.getByRole('button', { name: 'Edit Troops' });
  await troops.tap();
  const picker = page.getByRole('dialog', { name: 'Troops', exact: true });
  await expect(picker.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(picker.locator('.picker-info').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(picker.getByRole('button', { name: 'Open full army catalog' })).toBeFocused();
  const strip = picker.locator('.picker-catalog');
  await strip.evaluate(el => el.scrollTo(0, 0));
  const add = picker.getByRole('button', { name: 'Add one Barbarian', exact: true });
  const tile = (await add.boundingBox())!;
  const face = (await picker.boundingBox())!;
  // Source bounds exclude the pointing tail and the transparent edge of the WebP export.
  expect(Math.abs(face.height - face.width * 304.34 / 922.45)).toBeLessThan(1);
  expect(Math.abs(tile.height - tile.width * 115.5 / 112)).toBeLessThan(1);
  const cdp = await page.context().newCDPSession(page);
  const y = tile.y + tile.height * .55;
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = tile.x + tile.width / 2) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }] });
  await touch('touchStart');
  await expect.poll(() => picker.locator('[data-picker-unit="swordsman"] .picker-count').innerText()).toMatch(/×(1[4-9]|20)/);
  await touch('touchEnd');
  const capacity = await strip.locator('[data-picker-unit="swordsman"] .picker-count').innerText();
  const start = tile.x + tile.width * 4.5;
  await touch('touchStart', start);
  for (let n = 1; n <= 8; n++) await touch('touchMove', start - n * 18);
  await touch('touchEnd');
  await expect.poll(() => strip.evaluate(el => el.scrollLeft)).toBeGreaterThan(30);
  await expect(strip.locator('[data-picker-unit="swordsman"] .picker-count')).toHaveText(capacity);
  const info = strip.locator('.picker-info').nth(17);
  await info.scrollIntoViewIfNeeded();
  await info.tap();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(info).toBeFocused();
  expect(await strip.evaluate(el => el.scrollLeft)).toBeGreaterThan(30);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(picker).toBeInViewport({ ratio: 1 });
  const cover = (await page.locator('.army-picker-cover').boundingBox())!;
  const pop = (await picker.boundingBox())!;
  const dismissY = pop.y - cover.y > 8 ? cover.y + 3 : pop.y + pop.height + 3;
  await page.touchscreen.tap(cover.x + 5, dismissY);
  await expect(picker).toHaveCount(0);
  await expect(troops).toBeFocused();
});

test('My Army clears only the tapped roster and keeps the picker and battle controls in sync', async ({ page }) => {
  const army = page.getByRole('dialog', { name: 'Army', exact: true });
  const troops = army.getByRole('button', { name: 'Edit Troops', exact: true });
  const clearSpells = army.getByRole('button', { name: 'Clear spells from My Army' });
  const clearSiege = army.getByRole('button', { name: 'Clear siege machines from My Army' });
  const troopAmount = await troops.innerText();
  await clearSpells.tap();
  await expect(clearSpells).toBeDisabled();
  await expect(army.getByRole('button', { name: 'Edit Spells', exact: true })).toBeFocused();
  await expect(clearSiege).toBeEnabled();
  await clearSiege.tap();
  await expect(clearSiege).toBeDisabled();
  await expect(troops).toHaveText(troopAmount, { useInnerText: true });
  await army.getByRole('button', { name: 'Clear troops from My Army' }).tap();
  await expect(troops).toBeFocused();
  await expect(army.getByRole('button', { name: 'Battle', exact: true })).toBeDisabled();
  await troops.tap();
  await page.getByRole('button', { name: 'Add one Barbarian', exact: true }).tap();
  await page.getByRole('button', { name: 'Close picker' }).tap();
  await expect(army.getByRole('button', { name: 'Battle', exact: true })).toBeEnabled();
});

test('army review shows four open hero cards, leaves the other slots empty and charges only on Attack', async ({ page }) => {
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 16;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 17, 20, 8));
    m.state.king = { level: 10 };
    m.state.heroes = { queen: { level: 7 }, warden: { level: 5, upgradeEnd: m.clock + 300000 } };
    m.state.heroLineup = []; m.state.exactHeroLineup = true;
    m.state.gold = 10000; m.changed();
  });
  const army = page.getByRole('dialog', { name: 'Army', exact: true });
  const battle = army.getByRole('button', { name: 'Battle', exact: true });
  expect(await battle.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('army-battle.webp');
  await battle.tap();
  await page.getByRole('button', { name: /Find a Match for/ }).tap();
  const [width, height] = armyReference.regularReview.comparisonViewport;
  await page.setViewportSize({ width, height });
  const expected = armyReference.regularReview.originalApprox;
  // A viewport change can land during the native sheet entrance. Measure its resting position.
  await expect(async () => {
    const measured = (await army.boundingBox())!;
    const row = (await army.locator('.group-heroes').boundingBox())!;
    const coordinates = [measured.x, measured.y, measured.width, measured.height, row.x, row.y];
    const reference = [...expected.sheet, ...expected.heroRowOrigin];
    coordinates.forEach((value, i) => {
      expect(Math.abs(value - reference[i]), `Army bounds ${coordinates.join(', ')}`).toBeLessThan(1.5);
    });
  }).toPass({ timeout: 6000 });
  const start = army.getByRole('button', { name: 'Attack!', exact: true });
  expect(await start.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toMatch(/army-start-battle/);
  await expect(army.locator('.army-vacant-hero')).toHaveCount(4);
  const vacancy = army.getByRole('button', { name: 'Add hero to army slot 1' });
  await vacancy.tap();
  await page.getByRole('button', { name: 'Close picker' }).tap();
  await expect(vacancy).toBeFocused();
  await vacancy.tap();
  await page.getByRole('button', { name: 'Archer Queen', exact: true }).tap();
  await expect(army.getByRole('button', { name: 'Edit Archer Queen, level 7' })).toBeFocused();
  await expect(army.locator('.army-vacant-hero')).toHaveCount(3);
  await army.getByRole('button', { name: 'Add hero to army slot 2' }).tap();
  await page.getByRole('button', { name: 'Grand Warden', exact: true }).tap();
  await expect(army.locator('.army-upgrade-badge')).toHaveCount(1);
  await expect(army.getByRole('img', { name: 'Grand Warden in ground mode' })).toBeVisible();
  await expect(army.locator('#army-amount-heroes')).toHaveText('1/4');
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(10000);
  await start.tap();
  await expect(page.locator('#battle-exit')).toBeVisible();
  const result = await page.evaluate(() => { const m = window.__game.model; return {
    gold: m.state.gold, fee: m.matchSearchCost, lineup: m.heroLineup, combat: m.battle?.nativeHeroes?.map(h => h.kind) }; });
  expect(result.lineup).toEqual(['queen', 'warden']);
  expect(result.combat).toEqual(['queen']);
  expect(result.gold).toBe(10000 - result.fee);
});

test('regular review quick-loads a saved army in place and preserves the search fee', async ({ page }) => {
  const initialGold = await page.evaluate(() => {
    const m = window.__game.model;
    m.saveArmyPreset(0, 'Wall crew');
    m.removeTroop('swordsman', 4);
    m.state.gold = 18000;
    m.changed();
    return m.state.gold;
  });
  await page.getByRole('button', { name: 'Battle', exact: true }).tap();
  await page.getByRole('button', { name: /Find a Match for/ }).tap();
  const quick = page.getByRole('button', { name: 'Quick load a saved army' });
  const menu = page.getByRole('dialog', { name: 'Use Army', exact: true });
  await quick.tap();
  await expect(menu.getByRole('heading')).toBeFocused();
  await expect(menu.getByRole('button', { name: 'Empty slot 2' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(quick).toBeFocused();
  await expect(page.getByRole('button', { name: 'Edit Troops' })).toContainText('×8');
  await quick.tap();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(menu).toBeInViewport({ ratio: 1 });
  await menu.getByRole('button', { name: 'Use Wall crew' }).tap();
  await expect(quick).toBeFocused();
  await expect(page.getByRole('button', { name: 'Edit Troops' })).toContainText('×12');
  await expect(page.getByRole('button', { name: 'Attack!', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(initialGold);
});
