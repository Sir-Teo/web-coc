import { checkDeploymentMeter } from './deployment-geometry';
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
      await expect(hero.locator('.hero-health')).toBeHidden();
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
      await checkDeploymentMeter(hero, kind);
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
  await checkDeploymentMeter(hero, 'warden');
  await shot(page, 'deployed-air');
  await page.keyboard.press('h');
  await expect(hero).toBeDisabled();
});

test('Shield Brooch tracks remaining protection separately from health and clears after one burst', async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await prepare(page, ['champion']);
  expect(await page.evaluate(() => window.__game.scene.textures.exists('shield-brooch-dome'))).toBe(
    false,
  );
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.returnHome();
    model.state.gear = model.gear;
    model.state.gear.levels['shield-brooch'] = 1;
    model.state.gear.loadouts.champion = ['shield-brooch'];
    model.startBattle(0, true);
    if (model.battleHero('champion')?.items[0]?.slug !== 'shield-brooch')
      throw new Error('Expected a Shield Brooch in the practice lineup');
    model.changed();
    scene.sync();
  });
  await page.waitForFunction(
    () =>
      window.__game.scene.textures.exists('shield-brooch-dome') &&
      !window.__game.scene.battleArtPending(),
  );
  const hero = card(page, 'champion');
  await hero.tap();
  expect(
    await page.evaluate(async () => {
      const { model, scene } = window.__game;
      const { iso } = await import('/src/game/scene.ts');
      const deployed = model.deploy(18, 21);
      const p = iso(18, 21);
      scene.cameras.main.setZoom(1.55).centerOn(p.x, p.y - 12);
      scene.sync();
      return deployed;
    }),
  ).toBe(true);
  await expect(hero).toHaveAttribute('data-hero-intent', 'ability');
  await hero.tap();
  await expect(hero).toBeDisabled();
  await expect(hero).toHaveAccessibleName(/Shield Brooch, 2650 of 2650/);
  const hit = (amount: number) =>
    page.evaluate(async (amount) => {
      const { model, scene, hud } = window.__game;
      const { hurtUnit } = await import('/src/game/native-status.ts');
      const battle = model.battle!;
      const champion = battle.units.find((u) => u.hero === 'champion')!;
      hurtUnit(battle, champion, amount);
      model.step(0.05);
      model.changed(true);
      scene.sync();
      hud.render();
      scene.drawOverlay(0);
      return scene.brooch.layers?.filter((img) => img.visible).map((img) => img.tintTopLeft);
    }, amount);
  const first = await hit(0);
  expect(first).toHaveLength(2);
  const half = await hit(1325);
  expect(half).toHaveLength(2);
  expect(half).not.toEqual(first);
  await expect(hero.locator('.troop-name')).toHaveText('Shield 50%');
  await expect(hero.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  await expect(page.getByText('Royal Champion · Shield Brooch · 1,325 remaining')).toBeVisible();
  await page.evaluate(async () => {
    // Allow the activation text to expire on the paused simulation clock.
    const { model, scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    for (let i = 0; i < 21; i++) model.step(0.05);
    const unit = model.battle!.units.find((u) => u.hero === 'champion')!;
    const p = iso(unit.x, unit.y);
    scene.cameras.main.centerOn(p.x, p.y - 12);
    scene.drawOverlay(0);
  });
  await page.screenshot({ path: `output/menu-evidence/shield-brooch/battle-${browserName}.png` });
  expect(await hit(1325)).not.toEqual(half);
  await expect(hero.locator('.troop-name')).toHaveText('Burst');
  await page.evaluate(() => {
    const { model, scene, hud } = window.__game;
    for (let i = 0; i < 4; i++) model.step(0.05);
    model.changed(true);
    scene.sync();
    hud.render();
    scene.drawOverlay(0);
  });
  await expect(hero.locator('.troop-name')).toHaveText('Ability used');
  expect(await page.evaluate(() => window.__game.scene.brooch.layers?.some((i) => i.visible))).toBe(
    false,
  );
  expect(errors).toEqual([]);
});

test('Portal Pendant pulls nearby troops back and starts Haste on redeployment', async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await prepare(page, ['prince']);
  expect(await page.evaluate(() => window.__game.scene.textures.exists('portal-pendant'))).toBe(
    false,
  );
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.returnHome();
    model.state.gear = model.gear;
    // Give the Prince enough HP to survive the defending heroes during Haste.
    model.state.heroes = { ...model.state.heroes, prince: { level: 80 } };
    model.state.gear.levels['cosmic-portal'] = 1;
    model.state.gear.loadouts.prince = ['cosmic-portal'];
    model.state.settings.reducedMotion = false;
    model.state.settings.fullMotion = true;
    model.startBattle(0, true);
    model.activeTroop = 'archer';
    if (!model.deploy(17, 21)) throw Error('No Archer');
    model.changed();
    scene.sync();
  });
  await page.waitForFunction(
    () =>
      window.__game.scene.textures.exists('portal-pendant') &&
      !window.__game.scene.battleArtPending(),
  );
  const hero = card(page, 'prince');
  const deploy = async (x: number, y: number) => {
    await hero.tap();
    expect(await page.evaluate(([x, y]) => window.__game.model.deploy(x, y), [x, y])).toBe(true);
  };
  const advance = async (steps: number) =>
    page.evaluate(async (steps) => {
      const { model, scene, hud } = window.__game;
      const { iso } = await import('/src/game/scene.ts');
      for (let i = 0; i < steps; i++) model.step(0.05);
      model.changed(true);
      scene.sync();
      const p = iso(18, 21);
      scene.cameras.main.setZoom(1.35).centerOn(p.x, p.y + 8);
      scene.drawWorld();
      scene.drawOverlay(0);
      hud.updateLive();
      const effect = document.querySelector('.hero-recall');
      const tracks = effect?.getAnimations({ subtree: true }) ?? [];
      for (const track of tracks) {
        track.pause();
        track.currentTime = 570;
      }
      hud.updateLive();
      const ring = scene.recallPresentation.portal;
      return {
        tracks: tracks.length,
        stable: effect?.isConnected,
        opacity: effect && Array.from(effect.children, (p) => Number(getComputedStyle(p).opacity)),
        visible: ring?.visible,
        pose: ring?.frame.name,
        archers: model.battle!.remaining.archer,
      };
    }, steps);
  await deploy(18, 21);
  await expect(hero).toHaveAttribute('data-hero-intent', 'ability');
  await hero.tap();
  const open = await advance(6);
  expect(open.visible).toBe(true);
  expect(Number(open.pose)).toBe(3);
  await expect(hero.locator('.troop-name')).toHaveText('Recalling');
  await page.screenshot({ path: `output/menu-evidence/portal-pendant/open-${browserName}.png` });
  const pulled = await advance(5);
  expect(pulled.archers).toBe(open.archers + 1);
  expect(pulled.tracks).toBe(7);
  expect(pulled.stable).toBe(true);
  // Frame 34 in child-index order. Two tracks share the same sprite with different tints.
  [20, 18, 100, 115, 77, 0, 0].forEach((alpha, i) =>
    expect(pulled.opacity![i]).toBeCloseTo(alpha / 255, 3),
  );
  await shot(page, `recall-${browserName}`);
  await expect(hero).toHaveAccessibleName(/Redeploy Prince.*Haste/);
  await expect(hero).toBeEnabled();
  await deploy(2, 2);
  expect(await advance(15)).toMatchObject({ visible: false, tracks: 0 });
  await expect(hero.locator('.troop-name')).toHaveText('Haste 3s');
  await expect(hero).toBeDisabled();
  await advance(60);
  await expect(hero.locator('.troop-name')).toHaveText('Ability used');
  expect(errors).toEqual([]);
});

for (const [width, height, twoRows] of [[956, 440, false], [568, 320, true]] as const)
  test(`Blizzard Axe shows all three charges on the King's deployment card at ${width}px`, async ({
    page, browserName,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(r.url()); });
    await page.setViewportSize({ width, height });
    await prepare(page, ['king', 'queen'], twoRows);
    await page.evaluate(() => {
      const { model, scene } = window.__game;
      model.returnHome();
      model.state.king = { level: 90 };
      model.state.gear = model.gear;
      model.state.gear.levels['blizzard-axe'] = 33;
      model.state.gear.loadouts.king = ['barbarian-puppet', 'blizzard-axe'];
      model.startBattle(0, true);
      model.changed();
      scene.sync();
    });
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    const hero = card(page, 'king');
    const gear = hero.locator('.deployment-gear');
    const check = async (n: number) => {
      await expect(gear).toHaveAttribute('data-charges', String(n));
      await expect(gear).toBeInViewport({ ratio: 1 });
      await expect(hero).toHaveAccessibleDescription(new RegExp(`Blizzard Axe level 33, ${n} of 3 uses left`));
    };
    const advance = async (steps: number) =>
      page.evaluate((steps) => {
        const { model, hud } = window.__game;
        for (let i = 0; i < steps; i++) model.step(0.05);
        model.changed(true);
        hud.render();
      }, steps);
    await check(3);
    await expect(card(page, 'queen').locator('.deployment-gear')).toHaveCount(0);
    await hero.tap();
    expect(await page.evaluate(() => window.__game.model.deploy(6, 6))).toBe(true);
    await check(3);
    await shot(page, `axe-${width}-${browserName}`);
    for (const n of [2, 1, 0]) {
      const box = (await gear.boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await check(n);
      await expect(hero).toBeDisabled();
      await advance(120);
      await check(n);
      if (n) await expect(hero.locator('.troop-name')).toHaveText('Cooldown 2s');
      await advance(40);
      if (n) await expect(hero).toBeEnabled();
    }
    await expect(hero).toBeDisabled();
    await shot(page, `axe-empty-${width}-${browserName}`);
    expect(errors).toEqual([]);
  });
