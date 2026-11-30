import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 903, height: 498 }, isMobile: true, hasTouch: true });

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
