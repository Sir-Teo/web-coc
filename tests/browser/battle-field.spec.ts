import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect, type Page } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';

test.use({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 568, height: 320 },
  reducedMotion: 'reduce',
});

const action = (page: Page, key: string) => page.locator(`[data-action="${key}"]`);

test.beforeEach(async ({ page }) => {
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
});

async function openFort(page: Page) {
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1, 0, 15);
    m.changed();
  });
  await openCampaignList(page, 'tap');
  await action(page, 'attack:15').tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
}

test('the first view fits Fort Knobs between the HUD and tray until the player moves the camera', async ({
  page,
}) => {
  await openFort(page);
  for (const [width, height] of [
    [568, 320],
    [320, 480],
    [956, 440],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const { model: m, scene, game } = window.__game;
            const { BUILDINGS, isTrap } = await import('/src/game/data.ts');
            scene.cameras.main.preRender();
            const points = m
              .battle!.buildings.filter(
                (b) => !isTrap(b.kind) && b.kind !== 'tesla' && b.kind !== 'wall',
              )
              .map((b) => {
                const half = BUILDINGS[b.kind].size / 2;
                const { x, y } = scene.screenFor(b.x + half, b.y + half);
                return document.elementFromPoint(x, y) === game.canvas;
              });
            return points.length > 0 && points.every(Boolean);
          }),
        `${width}×${height}`,
      )
      .toBe(true);
  }
  const zoom = await page.evaluate(() => {
    const scene = window.__game.scene;
    scene.zoomBy(1.3);
    return scene.viewZoom;
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () => window.__game.scene.cameras.main.width === Math.floor(innerWidth * devicePixelRatio),
  );
  expect(await page.evaluate(() => window.__game.scene.viewZoom)).toBeCloseTo(zoom, 3);
});

test('the tray arrows scroll between troops and spells without deploying or changing selection', async ({
  page,
  browserName,
}) => {
  await openFort(page);
  const forward = action(page, 'deployment-scroll:right');
  const back = action(page, 'deployment-scroll:left');
  await expect(action(page, 'deployment-page')).toHaveCount(0);
  await expect(forward).toBeVisible();
  await expect(back).toBeHidden();
  await action(page, 'troop:swordsman').tap();
  const snapshot = () =>
    page.evaluate(() => {
      const { model: m, scene } = window.__game;
      return [
        m.battle!.started,
        m.battle!.remaining,
        m.battle!.spells,
        m.activeTroop,
        m.activeSpell,
        m.troopSelected,
        scene.viewZoom,
      ];
    });
  const before = await snapshot();
  const tray = page.locator('#deployment-cards');
  await tray.hover();
  // Playwright has no mouse.wheel transport on mobile WebKit.
  const wheel = (deltaY: number) =>
    browserName === 'webkit'
      ? tray.dispatchEvent('wheel', { deltaY, bubbles: true, cancelable: true })
      : page.mouse.wheel(0, deltaY);
  await wheel(100);
  await expect.poll(() => tray.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await snapshot()).toEqual(before);
  await wheel(-200);
  await expect.poll(() => tray.evaluate((el) => el.scrollLeft)).toBe(0);
  expect(await snapshot()).toEqual(before);
  await forward.tap();
  await expect(action(page, 'spell:heal')).toBeInViewport({ ratio: 1 });
  await expect(back).toBeVisible();
  await expect(forward).toBeHidden();
  expect(await snapshot()).toEqual(before);
  await action(page, 'spell:heal').tap();
  const armed = await snapshot();
  await back.tap();
  await expect(action(page, 'troop:swordsman')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.deploy-label.spell-armed')).toBeVisible();
  expect(await snapshot()).toEqual(armed);
  await page.setViewportSize({ width: 956, height: 440 });
  await expect(forward).toBeHidden();
  await expect(back).toBeHidden();
  await expect(action(page, 'spell:heal')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 320, height: 480 });
  await expect(action(page, 'spell:heal')).toBeInViewport({ ratio: 1 });
  await expect(back).toBeVisible();
});

test('the tray arrows page a troop-only roster and reset on return', async ({ page }) => {
  await page.evaluate(async () => {
    const { emptySpells } = await import('/src/game/army.ts');
    window.__game.model.state.spells = emptySpells();
  });
  await openFort(page);
  const forward = action(page, 'deployment-scroll:right');
  const back = action(page, 'deployment-scroll:left');
  await expect(action(page, 'deployment-page')).toHaveCount(0);
  // Seven troop cards fit across the full landscape strip.
  await expect(forward).toBeHidden();
  await expect(back).toBeHidden();
  await expect(action(page, 'troop:wizard')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(forward).toHaveAccessibleName('Scroll army right');
  await forward.tap();
  await expect(action(page, 'troop:wizard')).toBeInViewport({ ratio: 1 });
  await back.tap();
  await expect
    .poll(() => page.locator('#deployment-cards').evaluate((el) => el.scrollLeft))
    .toBe(0);
  await action(page, 'home').tap();
  await expect(forward).toHaveCount(0);
  await expect(page.locator('.attack-btn')).toBeVisible();
});

test('Ladder scouting can skip once and cannot skip after the clock expires', async ({ page }, info) => {
  await page.locator('.attack-btn').tap();
  await page.locator('.campaign-summary [data-action="ladder"]').tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  const next = action(page, 'next-ladder');
  await expect(next).toBeInViewport({ ratio: 1 });
  const state = () =>
    page.evaluate(() => {
      const m = window.__game.model;
      return {
        seed: m.state.ladderSeed,
        gold: m.state.gold,
        trophies: m.state.trophies,
        army: m.state.army,
        spells: m.state.spells,
        records: m.state.raidLog?.length,
      };
    });
  const before = await state();
  await next.tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  expect(await state()).toEqual({ ...before, seed: before.seed! + 1 });
  await expect(page.locator('#battle-prep-bar')).toBeVisible();
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(next).toBeInViewport({ ratio: 1 });
    await expect(next.locator('b')).toHaveText('0');
    await expect(page.locator('#battle-exit')).toHaveText('Return Home');
    await expect.poll(() => next.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const tray = document.querySelector('.battle-bottom')!.getBoundingClientRect();
      const strip = document.querySelector('.army-tray')!.getBoundingClientRect();
      const clear = [...document.querySelectorAll('.battle-bottom button')].every((other) => {
        const box = other.getBoundingClientRect();
        return el === other || !box.width || rect.right <= box.left || rect.left >= box.right ||
          rect.bottom <= box.top || rect.top >= box.bottom;
      });
      return clear && rect.bottom <= strip.top && Math.abs(rect.right - tray.right) < 1;
    })).toBe(true);
    await page.screenshot({ path: info.outputPath(`ladder-${width}.png`) });
    await expect
      .poll(() =>
        page.locator('#battle-timer').evaluate((el) => {
          const r = el.getBoundingClientRect(),
            box = el.parentElement!.getBoundingClientRect();
          return r.right <= box.right && r.height < parseFloat(getComputedStyle(el).fontSize) * 1.5;
        }),
      )
      .toBe(true);
  }
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.battle!.prep = 0.1;
    m.step(0.2);
    m.changed();
  });
  await expect(next).toHaveCount(0);
  await expect(page.locator('#battle-prep-bar')).toHaveCount(0);
  await expect(action(page, 'surrender')).toBeVisible();
});
