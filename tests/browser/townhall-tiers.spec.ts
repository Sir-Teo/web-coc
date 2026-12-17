import { test, expect, type Page } from '@playwright/test';

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
}
/** Raise the village to a tier on cleared ground, with room to buy anything. */
async function tier(page: Page, townhall: number) {
  await page.evaluate((townhall) => {
    const m = window.__game.model;
    m.state.obstacles = [];
    m.townhall!.level = townhall;
    m.state.gold = m.state.elixir = 500_000_000;
    m.state.dark = 20_000_000;
    m.changed();
  }, townhall);
}
const tierCard = (page: Page, townhall: number) =>
  page
    .locator('.progression-tier')
    .filter({ has: page.getByRole('heading', { name: `Town Hall ${townhall}`, exact: true }) });

test('the progression browser lists every tier and the families each one unlocks', async ({
  page,
}) => {
  await boot(page);
  await page.locator('.train-add').click();
  await page.locator('[data-action="progression"]').click();
  await expect(page.locator('.progression-tier')).toHaveCount(19);
  await expect(tierCard(page, 19)).toContainText('Guardian Shrine');
  await expect(tierCard(page, 9)).toContainText('X-Bow');
  await expect(tierCard(page, 10)).toContainText('Inferno Tower');
  await expect(tierCard(page, 11)).toContainText('Eagle Artillery');
  await expect(tierCard(page, 11)).toContainText('Tornado Trap');
  await expect(tierCard(page, 13)).toContainText('Scattershot');
  await expect(tierCard(page, 15)).toContainText('Monolith');
  await expect(tierCard(page, 15)).toContainText('Spell Tower');
});

test('the shop opens the late families at their own tiers', async ({ page }) => {
  await boot(page);
  const tile = (kind: string) =>
    page.locator('.shop-tile').filter({ has: page.locator(`[data-action="build:${kind}"]`) });
  const count = (kind: string) => tile(kind).locator('.shop-count > span:first-child');
  await page.locator('.shop-btn').click();
  await page.locator('[data-action="tab:Resources"]').click();
  for (const kind of ['goldmine', 'collector']) {
    await expect(count(kind)).toHaveText('1/2');
    await expect(tile(kind).locator('.build-duration')).toHaveText('5s');
  }
  for (const kind of ['goldstorage', 'elixirstorage']) {
    await expect(count(kind)).toHaveText('1/1');
    await expect(tile(kind).locator('.shop-buy')).toBeDisabled();
  }
  await page.locator('[data-action="tab:Defenses"]').click();
  // A starter village sees each one locked behind its original Town Hall.
  await expect(tile('inferno')).toContainText('Town Hall 10');
  await expect(tile('eagleartillery')).toContainText('Town Hall 11');
  await expect(tile('scattershot')).toContainText('Town Hall 13');
  await expect(tile('monolith')).toContainText('Town Hall 15');
  await tier(page, 16);
  await expect(count('inferno')).toHaveText('0/3');
  await expect(count('eagleartillery')).toHaveText('0/1');
  await expect(count('scattershot')).toHaveText('0/2');
  // Town Hall 17 merges the Eagle Artillery into the Inferno Artillery: it leaves the Shop.
  await tier(page, 18);
  await expect(tile('eagleartillery')).toHaveCount(0);
  await expect(count('craftingstation')).toHaveText('Town Hall 19');
  await expect(tile('craftingstation').locator('.shop-buy')).toBeDisabled();
  await expect(count('inferno')).toHaveText('0/3');
});

test('a late-tier village builds a Spell Tower and cycles the spells its level unlocks', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await boot(page);
  await tier(page, 18);
  // Placement by pointer is covered by the expansion suite; this checks the built result.
  const id = await page.evaluate(() => {
    const m = window.__game.model;
    m.beginBuild('spelltower');
    if (!m.place(30, 30)) throw Error('Spell Tower cannot be placed');
    const built = m.state.buildings.at(-1)!;
    m.tick(built.upgradeEnd! + 1);
    // Each level unlocks a spell in the client's rows (`UnlockWeaponMode`): level 3 has three.
    built.level = 3;
    m.selected = built.id;
    m.changed();
    return built.id;
  });
  const mode = page.locator('.building-context [data-action="spelltower-mode"]');
  await expect(mode).toContainText('Rage');
  await mode.click();
  await expect(mode).toContainText('Poison');
  await mode.click();
  await expect(mode).toContainText('Invisibility');
  expect(
    await page.evaluate(
      (id) => window.__game.model.state.buildings.find((b) => b.id === id)!.spellMode,
      id,
    ),
  ).toBe('invisibility');
  expect(errors).toEqual([]);
});
