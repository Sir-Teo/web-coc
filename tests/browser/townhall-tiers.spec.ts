import { openHomeArmyEditor } from '../../scripts/open-home-army-editor.mjs';
import { test, expect, type Page } from '@playwright/test';
import sharp from 'sharp';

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

test('an idle Town Hall stays visible throughout its level-fourteen source timeline', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await boot(page);
  await tier(page, 14);
  await page.waitForFunction(() => {
    const { scene, model } = window.__game;
    const field = scene as unknown as { villageNativePresentation: { ready(key: string, level: number): boolean } };
    return model.townhall?.level === 14 && field.villageNativePresentation.ready('townhall', 14);
  });
  await page.evaluate(async () => {
    const { scene, model } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const hall = model.townhall!;
    const p = iso(hall.x + 2, hall.y + 2);
    model.state.settings.reducedMotion = false;
    scene.paused = true;
    scene.setZoom(.9);
    scene.cameras.main.centerOn(p.x, p.y - 47);
  });
  let baseline = 0;
  // Frame 175 of this 182-frame clip is part of the destruction sequence.
  for (const frame of [0, 55, 81, 143, 175, 181, 363]) {
    await page.evaluate(async frame => {
      const { scene, game } = window.__game;
      const field = scene as unknown as { renderClock: number; drawWorld(): void };
      field.renderClock = frame / 30 * 1000;
      field.drawWorld();
      await new Promise<void>(resolve => game.events.once('postrender', resolve));
    }, frame);
    const crop = await page.screenshot({ path: `output/playtest/idle-town-hall-14-${frame}.png`,
      clip: { x: 354, y: 116, width: 144, height: 150 }, scale: 'css' });
    const { data, info } = await sharp(crop).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let roof = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      // The black-green shadow and the orange blast both lack the purple wall panels.
      if (data[i + 2] > 65 && data[i + 2] - data[i + 1] > 24 && data[i] > data[i + 1] + 10) roof++;
    }
    if (!frame) baseline = roof;
    expect(baseline).toBeGreaterThan(80);
    expect(roof).toBeGreaterThan(baseline * .75);
  }
});

test('the progression browser lists every tier and the families each one unlocks', async ({
  page,
}) => {
  await boot(page);
  await openHomeArmyEditor(page);
  await page.locator('[data-action="progression"]').click();
  await expect(page.locator('.progression-tier')).toHaveCount(18);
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
  const tile = (name: string) => page.locator('.shop-tile').filter({ hasText: name });
  await page.locator('.shop-btn').click();
  await page.locator('[data-action="tab:Defenses"]').click();
  // A starter village sees each one locked behind its original Town Hall.
  await expect(tile('Inferno Tower')).toContainText('Level 10 Town Hall');
  await expect(tile('Eagle Artillery')).toContainText('Level 11 Town Hall');
  await expect(tile('Scattershot')).toContainText('Level 13 Town Hall');
  await expect(tile('Monolith')).toContainText('Level 15 Town Hall');
  await tier(page, 16);
  await expect(tile('Inferno Tower').locator('.shop-count')).toHaveText('0/3');
  await expect(tile('Eagle Artillery').locator('.shop-count')).toHaveText('0/1');
  await expect(tile('Scattershot').locator('.shop-count')).toHaveText('0/2');
  // Town Hall 17 merges the Eagle Artillery into the Inferno Artillery: it leaves the Shop.
  await tier(page, 18);
  await expect(tile('Eagle Artillery')).toHaveCount(0);
  await expect(tile('Inferno Tower').locator('.shop-count')).toHaveText('0/3');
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
