import { expect, test, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

async function openWorkingLaboratory(page: Page) {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').tap();
  await useDevelopedVillage(page);
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.gems = 100;
    m.state.elixir = 160000;
    m.state.magicItems = { 'book-of-fighting': 1, 'book-of-spells': 1, 'book-of-everything': 1, 'hammer-of-fighting': 1 };
    m.laboratory!.level = 4;
    m.state.research = { kind: 'swordsman', end: m.clock + 1800000 };
    m.selected = m.laboratory!.id;
    m.changed();
  });
  await page.locator('.laboratory-context [data-action="research"]').tap();
}
const state = (page: Page) => page.evaluate(() => {
  const m = window.__game.model;
  return { gems: m.state.gems, elixir: m.state.elixir, job: m.state.research?.kind ?? null,
    barbarian: m.troopLevel('swordsman'), archer: m.troopLevel('archer'),
    book: m.magicItemCount('book-of-fighting'), universal: m.magicItemCount('book-of-everything'),
    hammer: m.magicItemCount('hammer-of-fighting') };
});
const accept = (page: Page) => page.locator('[data-action^="research-accept:"]');

test('gem Finish uses its live price, restores the job on Cancel and spends only on confirmation', async ({ page }) => {
  await openWorkingLaboratory(page);
  const before = await state(page);
  const setRemaining = (seconds: number) => page.evaluate(seconds => {
    const m = window.__game.model;
    m.state.research!.end = m.clock + seconds * 1000;
    m.changed();
  }, seconds);
  await setRemaining(76 * 3600 - 1);
  await expect(page.locator('[data-research]')).toHaveText(/3d 3h 59m \d+s/);
  await expect(page.locator('[data-research-cost]')).toHaveText('527');
  await setRemaining(1800);
  const finish = page.getByRole('button', { name: 'Finish research now' });
  await finish.tap();
  await expect(page.getByRole('heading', { name: 'Finish now!' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(accept(page)).toHaveText('10');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  expect(await state(page)).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(finish).toBeFocused();
  await finish.tap();
  await page.evaluate(() => { const m = window.__game.model; m.state.research!.end = m.clock + 59000; });
  await expect(accept(page)).toHaveText('1');
  await accept(page).tap();
  expect(await state(page)).toEqual({ ...before, gems: 99, barbarian: 2, job: null });
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(page.locator('.laboratory-context [data-action="research"]')).toBeFocused();
});

test('a busy Laboratory can review another troop, use a Hammer, and finish the previous job for gems', async ({ page }) => {
  await openWorkingLaboratory(page);
  const before = await state(page);
  const archer = page.locator('[data-action="research-start:archer"]');
  const pay = page.locator('[data-action^="research-commit:archer"]');
  await archer.tap();
  const hammer = page.getByRole('button', { name: 'Upgrade Archer with Hammer of Fighting' });
  await hammer.tap();
  await expect(page.getByRole('heading', { name: 'Upgrade now!' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await expect(hammer).toBeFocused();
  await hammer.tap();
  await page.getByRole('button', { name: 'Use one Hammer of Fighting' }).tap();
  expect(await state(page)).toEqual({ ...before, archer: 2, hammer: 0 });
  await archer.tap();
  const price = await page.evaluate(() => window.__game.model.researchCost('archer'));
  await pay.tap();
  await expect(page.getByRole('heading', { name: 'Your Laboratory is busy!' })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Complete the previous upgrade and start this one now?');
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await expect(pay).toBeFocused();
  expect(await state(page)).toMatchObject({ gems: 100, elixir: before.elixir, job: 'swordsman' });
  await pay.tap();
  const oldAction = await accept(page).getAttribute('data-action');
  await accept(page).tap();
  expect(await state(page)).toEqual({ ...before, archer: 2, hammer: 0, barbarian: 2, job: 'archer',
    gems: 90, elixir: before.elixir - price });
  await page.getByRole('button', { name: 'Finish research now' }).tap();
  // An old click on the previous job cannot confirm this Archer.
  await page.evaluate(action => window.__game.hud.action(action), oldAction!);
  expect(await state(page)).toMatchObject({ gems: 90, job: 'archer' });
});

test('a Book confirmation keeps its quoted item and cannot spend on a job that ended', async ({ page }) => {
  await openWorkingLaboratory(page);
  const before = await state(page);
  await page.getByRole('button', { name: 'Finish with Book of Fighting' }).tap();
  await expect(page.getByRole('dialog')).toContainText('Do you want to finish the upgrade of Barbarian?');
  await page.evaluate(() => { const m = window.__game.model; m.state.magicItems!['book-of-fighting'] = 0; m.changed(); });
  await expect(accept(page)).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await page.getByRole('button', { name: 'Finish with Book of Everything' }).tap();
  await page.getByRole('button', { name: 'Use one Book of Everything' }).tap();
  expect(await state(page)).toEqual({ ...before, book: 0, universal: 0, barbarian: 2, job: null });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.research = { kind: 'lightning', end: m.clock + 60000 };
    m.changed();
  });
  await page.getByRole('button', { name: 'Finish with Book of Spells' }).tap();
  await page.evaluate(() => { const m = window.__game.model; m.tick(m.state.research!.end); });
  await expect(accept(page)).toBeDisabled();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('book-of-spells'))).toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Choose what to upgrade' })).toBeVisible();
});

test('both prices are visible before a shortfall can replace a running job on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openWorkingLaboratory(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.buildings.find(b => b.kind === 'elixirstorage')!.level = 6;
    m.state.elixir = m.researchCost('archer') - 5000;
    m.state.gems = 21;
    m.changed();
  });
  const before = await state(page);
  const pay = page.locator('[data-action^="research-commit:archer"]');
  await page.locator('[data-action="research-start:archer"]').tap();
  await pay.tap();
  await accept(page).tap();
  const buy = page.locator('[data-action="shortfall-buy"]');
  await expect(page.getByRole('dialog')).toContainText('12 gems for Elixir and 10 to finish research');
  await expect(buy).toHaveText('22');
  await expect(buy).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await expect(pay).toBeFocused();
  expect(await state(page)).toEqual(before);
  await pay.tap();
  await accept(page).tap();
  await expect(buy).toBeDisabled();
  await page.evaluate(() => { const m = window.__game.model; m.state.research!.end = m.clock + 59000; });
  await expect(buy).toHaveText('13');
  await expect(buy).toBeEnabled();
  await expect(buy).toHaveAccessibleName('Buy missing Elixir and finish research for 13 gems');
  await expect(page.getByRole('dialog')).toContainText('12 gems for Elixir and 1 to finish research');
  await buy.tap();
  expect(await state(page)).toEqual({ ...before, gems: 8, elixir: 0, job: 'archer', barbarian: 2 });
});
