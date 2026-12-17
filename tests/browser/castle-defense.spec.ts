import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

test('Castle modes and practice defenders share the selected Castle and fit touch screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy } = await import('/src/game/army.ts');
    const { TROOP_KEYS } = await import('/src/game/data.ts');
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 30, 30, 10),
      makeBuilding(2, 'clancastle', 18, 18, 5),
      makeBuilding(3, 'barracks', 21, 30, 10),
      makeBuilding(4, 'laboratory', 26, 30, 8),
      makeBuilding(5, 'camp', 15, 30, 6),
      makeBuilding(6, 'builder', 36, 34),
    ];
    m.state.nextId = 7;
    m.state.army = { ...emptyArmy(), giant: 1 };
    const levels = emptyArmy();
    for (const k of TROOP_KEYS) levels[k] = 1;
    m.state.troopLevels = { ...levels, balloon: 6, dragon: 5 };
    m.selected = 2;
    m.changed();
    hud.render();
  });
  const action = (name: string) => page.locator(`[data-action="${name}"]`);
  const evidence = 'output/menu-evidence/castle';
  const sleep = action('castle-mode:sleep');
  const guard = action('castle-mode:guard');
  const info = action('info');
  await expect(sleep).toHaveText('Sleep');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const control of [sleep, info, action('treasury'), action('upgrade:2')])
      await expect(control).toBeInViewport({ ratio: 1, timeout: 2500 });
    const buttons = page.locator('.building-menu .context-actions .game-btn');
    const tops = await buttons.evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().top)),
    );
    expect(new Set(tops).size).toBe(1);
    await page.screenshot({ path: `${evidence}/menu-${width}.png` });
  }
  await sleep.tap();
  await expect(guard).toHaveText('Guard');
  await page.evaluate(() => window.__game.hud.toast(''));
  await page.screenshot({ path: `${evidence}/sleep.png` });
  await info.tap();
  const panel = page.locator('.castle-defense');
  await expect(panel).toContainText('Sleep · 0/30');
  await page.evaluate(() => window.__game.hud.toast(''));
  await action('castle-add:dragon').tap();
  await expect(action('castle-add:dragon')).toBeDisabled();
  await action('castle-add:balloon').tap();
  await action('castle-add:balloon').tap();
  await expect(action('castle-add:balloon')).toBeDisabled();
  await expect(panel).toContainText('Sleep · 30/30');
  const rows = page.locator('.info-table tr');
  await expect(rows.filter({ hasText: 'Siege Machine capacity' })).toContainText('01');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [390, 844],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const body = page.locator('.info-body');
    await body.evaluate((el) => (el.scrollTop = 0));
    await page.screenshot({ path: `${evidence}/info-${width}.png` });
    await panel.scrollIntoViewIfNeeded();
    await expect(action('castle-remove:balloon')).toBeInViewport({ ratio: 1 });
    expect(
      await page.locator('.info-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    await page.screenshot({ path: `${evidence}/defense-${width}.png` });
  }
  await action('castle-remove:balloon').tap();
  await expect(panel).toContainText('25/30');
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await guard.tap();
  await expect(sleep).toBeVisible();
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.elixir = 3000000;
    model.changed();
    hud.render();
  });
  await expect(action('upgrade:2')).toBeEnabled();
  await action('upgrade:2').tap();
  await expect(page.locator('[data-stat="Siege Machine capacity"]')).toContainText('0 → 1');
  await page.evaluate(async () => {
    await Promise.all(
      ['frame', 'buy', 'close', 'time', 'stats'].map((key) => {
        const image = new Image();
        image.src = `/assets/hud-native/v19/upgrade-${key}.png`;
        return image.decode();
      }),
    );
  });
  await page.screenshot({ path: `${evidence}/upgrade.png`, animations: 'disabled' });
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await page.getByRole('button', { name: 'Close building' }).tap({ timeout: 3000 });
  await page.locator('.train-add').tap();
  await action('practice').last().tap();
  await page.waitForFunction(
    () => window.__game.model.battle && !window.__game.scene.battleArtPending(),
  );
  expect(
    await page.evaluate(() => {
      const { model, scene } = window.__game;
      model.activeTroop = 'giant';
      if (!model.deploy(14, 19.5)) return [];
      for (let i = 0; i < 24; i++) model.step(0.05);
      scene.drawOverlay(0);
      return model.battle.defenders
        .filter((d) =>
          scene.garrisonPresentation.defenders
            .get(d.id)
            ?.objects.some(
              (obj) =>
                obj.visible &&
                obj.alpha > 0 &&
                !['__MISSING', '__DEFAULT'].includes(obj.texture?.key),
            ),
        )
        .map((d) => d.kind)
        .sort();
    }),
  ).toEqual(['balloon', 'dragon']);
});
