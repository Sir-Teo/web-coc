import { test, expect, type Page } from '@playwright/test';
import type { HeroKind } from '../../src/game/native-hero-data';
import { openVillage } from './open-village';
import deployment from '../../reference/hud/deployment-19.json' with { type: 'json' };

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 956, height: 440 } });

const card = (page: Page, kind: HeroKind) => page.locator(`[data-action="hero-select:${kind}"]`);
const shot = (page: Page, name: string) =>
  page
    .locator('.deploy-tray')
    .screenshot({ path: `output/menu-evidence/hero-deployment/${name}.png` });

async function prepare(page: Page, heroes: HeroKind[], twoRows = false) {
  await openVillage(page, 'tap');
  await page.evaluate(
    async ({ heroes, twoRows }) => {
      const { model: m, scene } = window.__game;
      const { makeBuilding } = await import('/src/game/model.ts');
      scene.paused = true;
      m.state.settings.twoRowDeployment = twoRows;
      m.state.obstacles = [];
      m.state.buildings = [
        makeBuilding(1, 'townhall', 26, 26, 18),
        makeBuilding(2, 'herohall', 30, 20, 12),
      ];
      m.state.nextId = 100;
      m.tick(m.clock);
      m.state.heroLineup = heroes;
      m.startBattle(0, true);
      m.changed();
      scene.sync();
    },
    { heroes, twoRows },
  );
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
}

for (const lineup of [
  ['warden', 'king', 'queen', 'prince'],
  ['duke', 'champion'],
] as HeroKind[][])
  test(`deploy, activate and retire the correct ability artwork for ${lineup.join(', ')}`, async ({
    page,
  }) => {
    await prepare(page, lineup);
    for (const [i, kind] of lineup.entries()) {
      const hero = card(page, kind);
      await hero.tap();
      await expect(hero).toHaveAttribute('aria-pressed', 'true');
      expect(await page.evaluate((i) => window.__game.model.deploy(6 + i, 10), i)).toBe(true);
      await expect(hero).toHaveAttribute('data-hero-intent', 'ability');
      await expect(hero.locator('img')).toHaveAttribute(
        'src',
        '/' + deployment.assets[`ability-${kind}` as const].path,
      );
      await hero.locator('img').evaluate((img: HTMLImageElement) => img.decode());
      await expect(hero.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    }
    await shot(page, 'active-' + lineup[0]);
    for (const kind of lineup) {
      const hero = card(page, kind);
      await hero.tap();
      await expect(hero).toBeDisabled();
      await expect(hero.locator('img')).not.toHaveAttribute('src', /deployment-ability/);
      expect(
        await page.evaluate((kind) => window.__game.model.battleHero(kind)?.abilityUsed, kind),
      ).toBe(true);
    }
  });

test('changing the Warden stance on a compact two-row tray does not select or deploy him', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await prepare(page, ['warden', 'king', 'queen', 'prince'], true);
  const slot = page.locator('.warden-slot');
  const swap = slot.locator('.warden-swap');
  const hero = card(page, 'warden');
  await expect(swap).toHaveAccessibleName(/Switch to air/);
  await shot(page, 'two-row');
  await swap.tap();
  await expect(swap).toHaveAccessibleName(/Switch to ground/);
  await expect(hero).toHaveAttribute('aria-pressed', 'false');
  await expect(hero).toHaveAttribute('aria-description', /air mode/);
  await hero.tap();
  await expect(hero).toHaveAttribute('aria-pressed', 'true');
  await swap.tap();
  await expect(slot).toHaveAttribute('data-stance', 'ground');
  await expect(hero).toHaveAttribute('aria-pressed', 'true');
  const control = await swap.elementHandle();
  await swap.tap();
  await expect(slot).toHaveAttribute('data-stance', 'air');
  expect(await control!.evaluate((node) => node.isConnected)).toBe(true);
  await shot(page, 'air');
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return [m.battle!.started, m.wardenMode, m.deploy(6, 10), m.battle!.units[0].kind];
    }),
  ).toEqual([false, 'ground', true, 'grandwardenair']);
  await expect(swap).toBeHidden();
  await expect(hero).toHaveAttribute('data-hero-intent', 'ability');
  await shot(page, 'deployed-air');
  await page.keyboard.press('h');
  await expect(hero).toBeDisabled();
});
