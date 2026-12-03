import { expect, test } from '@playwright/test';
import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { freshNativeCampaign } from '../../src/game/native-campaign';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';
import { waitForDeploymentPaint } from './deployment-crosshair-pixels';

// Ground registration of identified walls in the two stationary 1280 × 720 source frames.
const entries = [
  { stage: 27, name: 'Obsidian Tower', wall: [16, 15], screen: [681.39, 153.16], pitch: 36.49 },
  { stage: 30, name: 'Natural Defense', wall: [8, 8], screen: [639.71, 139.29], pitch: 28.00 },
];
for (const viewport of [{ width: 1280, height: 720 }, { width: 844, height: 390 }]) {
  test.describe(`${viewport.width} × ${viewport.height} campaign entry`, () => {
    test.use({ viewport, hasTouch: true });
    for (const entry of entries) {
      test(`${entry.name} opens on the original wall and keeps the scout's zoom through deployment`, async ({ page }) => {
        const save = wizardTowerVillage();
        save.nativeCampaign = freshNativeCampaign();
        save.nativeCampaign.stars.fill(3);
        save.army.swordsman = 4;
        await page.addInitScript(state => localStorage.setItem('crown-clan-save-v1', JSON.stringify(state)), save);
        await page.goto('/?lazyart');
        await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
        await openSinglePlayer(page, 'tap');
        const index = entry.stage - 1;
        await page.locator(`[data-action="map-select:${index}"]`).tap();
        const transition = await page.evaluateHandle(() => {
          const veil = document.querySelector<HTMLElement>('.cloud-veil')!;
          const covered: { phase: string; stage?: number; theme?: string }[] = [];
          new MutationObserver(() => {
            if (veil.dataset.frame === '49') covered.push({
              phase: veil.dataset.phase!, stage: window.__game.model.battle?.index, theme: veil.dataset.theme,
            });
          }).observe(veil, { attributes: true });
          return covered;
        });
        await page.locator(`[data-action="map-attack:${index}"]`).tap();
        await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
        await expect(page.locator('.cloud-veil')).toBeHidden();
        expect(await transition.jsonValue()).toEqual([
          { phase: 'cover', stage: undefined, theme: 'light' },
          { phase: 'reveal', stage: index, theme: 'light' },
        ]);
        await transition.dispose();
        await waitForDeploymentPaint(page);
        const measure = () => page.evaluate(([x, y]) => {
          const { model, scene } = window.__game;
          const wall = model.battle!.buildings.find(b => b.kind === 'wall' && b.x === x && b.y === y)!;
          const center = scene.screenFor(wall.x + .5, wall.y + .5);
          const pitch = scene.screenFor(x + 1, y).x - scene.screenFor(x, y + 1).x;
          return { ...center, pitch };
        }, entry.wall);
        const start = await measure();
        const scale = Math.max(viewport.width / 1280, viewport.height / 720);
        expect(Math.abs(start.pitch - scale * entry.pitch)).toBeLessThan(.1);
        expect(Math.abs(start.x - (viewport.width / 2 + scale * (entry.screen[0] - 640)))).toBeLessThan(1);
        expect(Math.abs(start.y - (viewport.height / 2 + scale * (entry.screen[1] - 360)))).toBeLessThan(1);
        const prompt = page.locator('.raid-placement-hint');
        await expect(prompt).toBeVisible();
        await expect(prompt).toHaveText('Tap or press and hold to deploy troops');
        await expect(page.locator('.goblin-field h2')).toHaveText(entry.name);
        await expect(page.locator('.raid-wallet')).toBeVisible();
        await expect(page.locator('.destruction')).toBeVisible();
        await expect(page.locator('#destruction-value')).toHaveText('0%');

        const scenery = () => page.evaluate(() => {
          const { scene } = window.__game;
          const pine = scene.campaignScenery.find(tree => tree.getData('nativeScenery') === 8000000);
          const shadow = scene.goblinBases.find(image => image.visible && image.texture.key === 'payback-scenery-shadows');
          return { pine: pine?.alpha, shadow: shadow?.alpha, boundary: scene.groundMarks.alpha };
        });
        await expect.poll(scenery).toEqual({ pine: 1, shadow: 1, boundary: 0 });

        // Scouting and zooming leave the army intact. A real tap ends scouting.
        await page.mouse.move(viewport.width / 2, viewport.height / 2);
        await page.mouse.wheel(0, -140);
        await expect.poll(async () => (await measure()).pitch).toBeGreaterThan(start.pitch + 1);
        const card = page.locator('[data-action="troop:swordsman"]');
        await card.tap();
        await expect(card).toHaveAccessibleName('Barbarian, 4 available');
        await expect.poll(scenery).toEqual({ pine: 1, shadow: 1, boundary: 1 });
        const aimed = await measure();
        const legal = await page.evaluate(() => {
          const { model, scene } = window.__game;
          const canvas = document.querySelector('#game canvas');
          for (let x = 2.5; x < 46; x++) for (let y = 2.5; y < 46; y++) {
            const p = scene.screenFor(x, y);
            if (p.x > 20 && p.x < innerWidth - 20 && p.y > innerHeight * .27 && p.y < innerHeight * .65 &&
                !model.deployBlocked(x, y) && document.elementFromPoint(p.x, p.y) === canvas) return p;
          }
          throw Error('No exposed legal deployment tile');
        });
        await page.touchscreen.tap(legal.x, legal.y);
        await expect(card).toHaveAccessibleName('Barbarian, 3 available');
        await expect(prompt).toBeHidden();
        await expect(page.locator('.raid-wallet')).toBeVisible();
        await expect(page.locator('.destruction')).toBeVisible();
        await expect.poll(scenery).toEqual({ pine: .5, shadow: .5, boundary: 1 });
        const active = await measure();
        expect(active.pitch).toBeCloseTo(aimed.pitch, 2);
        expect(Math.hypot(active.x - aimed.x, active.y - aimed.y)).toBeLessThan(1);
      });
    }
  });
}

test('Escape cancels a doubled campaign attack while the map is covered', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const save = wizardTowerVillage();
  save.nativeCampaign = freshNativeCampaign();
  save.nativeCampaign.stars.fill(3);
  await page.addInitScript(state => localStorage.setItem('crown-clan-save-v1', JSON.stringify(state)), save);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await openSinglePlayer(page, 'click');
  await page.locator('[data-action="map-select:26"]').click();
  const result = await page.locator('[data-action="map-attack:26"]').evaluate(button => {
    const veil = document.querySelector<HTMLElement>('.cloud-veil')!;
    (button as HTMLButtonElement).click();
    (button as HTMLButtonElement).click();
    const phase = veil.dataset.phase;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return { phase, hidden: veil.hidden, entered: !!window.__game.model.battle };
  });
  expect(result).toEqual({ phase: 'cover', hidden: true, entered: false });
  await expect(page.locator('.attack-btn')).toBeVisible();
});

test('a cold terrain request starts on the map and finishes behind the clouds', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 844, height: 390 });
  const save = wizardTowerVillage();
  save.nativeCampaign = freshNativeCampaign();
  save.nativeCampaign.stars.fill(3);
  await page.addInitScript(state => localStorage.setItem('crown-clan-save-v1', JSON.stringify(state)), save);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const field = '**/new_background_npc_02.webp';
  const shadows = '**/payback/scenery-shadows.webp';
  let releaseShadows!: () => void;
  let shadowsRequested = false;
  const shadowGate = new Promise<void>(resolve => { releaseShadows = resolve; });
  await page.route(field, async route => { await gate; await route.continue(); });
  await page.route(shadows, async route => {
    shadowsRequested = true;
    await shadowGate;
    await route.continue();
  });
  try {
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
    await openSinglePlayer(page);
    const requested = page.waitForRequest(field);
    await page.locator('[data-action="map-select:26"]').click();
    await requested;
    // Control the two-second fallback clock independently of network and browser-driver latency.
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    await page.locator('[data-action="map-attack:26"]').evaluate(button => (button as HTMLButtonElement).click());
    await page.clock.runFor(880);
    const veil = page.locator('.cloud-veil');
    await expect(veil).toHaveAttribute('data-frame', '49');
    expect(await page.evaluate(() => !!window.__game.model.battle)).toBe(false);
    release();
    await expect.poll(async () => {
      await page.clock.runFor(50);
      return shadowsRequested;
    }).toBe(true);
    await expect(page.locator('.goblin-field h2')).toHaveText('Obsidian Tower');
    // The map has switched under full cover. The foreground still needs its shadow atlas.
    expect(await veil.getAttribute('data-phase')).toBe('cover');
    releaseShadows();
    await page.clock.resume();
    await expect(veil).toBeHidden();
    expect(await page.evaluate(() => window.__game.scene.terrain.texture.key)).toBe('goblin-field-2');
  } finally {
    release();
    releaseShadows();
  }
});
