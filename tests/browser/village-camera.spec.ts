import { enableHomeCameraButtons } from './home-camera-buttons';
import { playOpeningDialogue, useEarlierCoach } from './opening-dialogue';
import { test, expect, type Page } from '@playwright/test';
import welcomeFrame from '../../reference/hud/opening-home-camera.json' with { type: 'json' };

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
}
async function camera(page: Page) {
  return page.evaluate(() => {
    const c = window.__game.scene.cameras.main;
    return { x: c.scrollX + c.width / 2, y: c.scrollY + c.height / 2, zoom: window.__game.scene.viewZoom };
  });
}

test.describe('first-run touch zoom', () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const [width, height] of [
    [390, 844],
    [568, 320],
  ]) {
    test(`the first pinch move changes zoom with coaching visible at ${width}×${height}`, async ({
      page,
      context,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Multi-touch injection requires CDP.');
      await page.setViewportSize({ width, height });
      await useEarlierCoach(page);
      await page.goto('/?lazyart');
      await expect(page.locator('#loading')).toBeHidden({ timeout: 30000 });
      await playOpeningDialogue(page);
      const coach = page.locator('.coach-banner');
      await expect(coach).toContainText('Goblins are raiding');
      const midpoint = await page.evaluate(() => {
        const canvas = window.__game.game.canvas;
        for (let y = 50; y < innerHeight - 45; y++)
          for (const x of [innerWidth / 2, innerWidth / 2 - 44, innerWidth / 2 + 44])
            if (
              [-95, -35, 35, 95].every((offset) => document.elementFromPoint(x + offset, y) === canvas)
            )
              return { x, y };
        throw new Error('No unblocked two-finger gesture area');
      });
      const cdp = await context.newCDPSession(page);
      const points = (spread: number) =>
        [-spread, spread].map((offset, id) => ({ x: midpoint.x + offset, y: midpoint.y, id }));
      const before = await camera(page);

      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(35) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(95) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

      const after = await camera(page);
      expect(after.zoom).toBeCloseTo(before.zoom * 2, 4);
      await expect(coach).toContainText('Goblins are raiding');
      expect(await page.evaluate(() => window.__game.model.selected)).toBeNull();
    });
  }
});

test('terrain covers every canvas edge through zoom, pan, aspect changes and battles', async ({
  page,
}) => {
  await boot(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const gaps: unknown[] = [];
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [844, 390],
    [1440, 960],
    [2560, 1080],
    [320, 1200],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((width) => window.__game.scene.cameras.main.width === Math.floor(width * devicePixelRatio), width);
    for (const battle of [false, true]) {
      gaps.push(
        ...(await page.evaluate(
          async ({ width, height, battle }) => {
            const { model, scene, game } = window.__game;
            if (battle) model.startBattle(0);
            else model.returnHome();
            scene.paused = true;
            // Inspect the actual terrain framebuffer without sprites masking missing scenery.
            for (const child of scene.children.list)
              child.setVisible(child.depth === -1000);
            const c = scene.cameras.main;
            c.setBackgroundColor('#ff00ff');
            const gl = game.renderer.gl;
            const capture = () =>
              new Promise<number>((resolve) => {
                game.events.once('postrender', () => {
                  const w = gl.drawingBufferWidth,
                    h = gl.drawingBufferHeight;
                  let count = 0;
                  for (const [x, y, width, height] of [
                    [0, 0, w, 1],
                    [0, h - 1, w, 1],
                    [0, 0, 1, h],
                    [w - 1, 0, 1, h],
                  ]) {
                    const pixels = new Uint8Array(width * height * 4);
                    gl.readPixels(x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
                    for (let i = 0; i < pixels.length; i += 4)
                      if (pixels[i] === 255 && pixels[i + 1] === 0 && pixels[i + 2] === 255)
                        count++;
                  }
                  resolve(count);
                });
              });
            const terrain = scene.children.list.find((child) => child.depth === -1000);
            terrain.setVisible(false);
            const uncovered = await capture();
            if (uncovered !== 2 * (gl.drawingBufferWidth + gl.drawingBufferHeight))
              throw Error(`Framebuffer sentinel check failed: ${uncovered}`);
            terrain.setVisible(true);
            const failures: unknown[] = [];
            for (const zoom of [0, scene.baseZoom, 100]) {
              scene.setZoom(zoom);
              for (const [x, y] of [
                [896, 597.5],
                [-10000, -10000],
                [10000, -10000],
                [-10000, 10000],
                [10000, 10000],
              ]) {
                c.centerOn(x, y);
                scene.clampCamera();
                const exposed = await capture();
                if (exposed) failures.push({ width, height, battle, zoom: window.__game.scene.viewZoom, x, y, exposed });
              }
            }
            return failures;
          },
          { width, height, battle },
        )),
      );
    }
  }
  expect(gaps).toEqual([]);
  expect(errors).toEqual([]);
});

test('rotation preserves world focus and zoom, and recenter remains explicit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await enableHomeCameraButtons(page);
  await page.evaluate(() => {
    const s = window.__game.scene;
    s.setZoom(0.95);
    s.cameras.main.centerOn(1000, 600);
    s.clampCamera();
  });
  const before = await camera(page);
  for (const [width, height] of [
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((width) => window.__game.scene.cameras.main.width === Math.floor(width * devicePixelRatio), width);
    expect(await camera(page)).toEqual(before);
  }
  await page.locator('[data-action="recenter"]').click();
  expect((await camera(page)).zoom).toBe(await page.evaluate(() => window.__game.scene.baseZoom));
  expect((await camera(page)).x).toBe(928);
  await page.locator('[data-action="zoom-out"]').click();
  await page.screenshot({
    path: `output/playtest/village-camera-phone-${test.info().project.name}.png`,
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator('[data-action="recenter"]').click();
  const p = await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return window.__game.scene.screenFor(12.5, 11.5);
  });
  await page.mouse.click(p.x, p.y);
  await expect(page.locator('.building-context h2')).toHaveText('Town Hall');
  await page.screenshot({
    path: `output/playtest/village-camera-landscape-${test.info().project.name}.png`,
  });
});

test('rotating back restores a village landmark after the narrow view temporarily clamps it', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await boot(page);
  await enableHomeCameraButtons(page);
  await page.locator('[data-action="recenter"]').click();
  const before = await camera(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => window.__game.scene.scale.canvasBounds.height === 844);
  expect((await camera(page)).y).toBeGreaterThan(before.y + 20);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => window.__game.scene.scale.canvasBounds.height === 390);
  expect(await camera(page)).toEqual(before);
});

for (const fresh of [true, false]) {
  test(`a ${fresh ? 'fresh' : 'returning'} village that boots with no visible area frames itself once shown`, async ({ page }) => {
    const [width, height] = welcomeFrame.gameViewport;
    await page.setViewportSize({ width, height });
    if (!fresh) await useEarlierCoach(page);
    // A background tab or collapsed pane can start the game before its container has a size.
    await page.addInitScript(() => {
      const hidden = new CSSStyleSheet();
      hidden.replaceSync('#game { display: none !important; }');
      document.adoptedStyleSheets = [hidden];
    });
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.ready);
    await page.evaluate(() => (document.adoptedStyleSheets = []));
    await page.waitForFunction(() => window.__game.scene.cameras.main.width > 1);
    await expect.poll(async () => {
      const view = await page.evaluate(() => {
        const { model, scene } = window.__game;
        const hall = model.townhall!;
        return { zoom: scene.viewZoom, base: scene.baseZoom, center: scene.screenFor(hall.x + 2, hall.y + 2) };
      });
      const [x, y] = fresh ? welcomeFrame.groundCenters.townhall : [width / 2, height / 2 + 35 * view.base];
      const zoom = fresh ? welcomeFrame.tileWidth / 64 : view.base;
      return Math.hypot(view.center.x - x, view.center.y - y) < .1 && Math.abs(view.zoom - zoom) < .0001;
    }).toBe(true);
  });
}

test('resizing cancels an in-progress pan and clamps zoom to the new viewport limits', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => window.__game.scene.setZoom(100));
  await page.mouse.move(700, 500);
  await page.mouse.down();
  await page.mouse.move(770, 550, { steps: 5 });
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.waitForFunction(() => window.__game.scene.cameras.main.width === Math.floor(1200 * devicePixelRatio));
  const afterResize = await camera(page);
  expect(afterResize.zoom).toBeCloseTo(await page.evaluate(() => window.__game.scene.baseZoom * 2));
  await page.mouse.move(970, 690, { steps: 5 });
  await page.mouse.up();
  expect(await camera(page)).toEqual(afterResize);
  expect(await page.evaluate(() => window.__game.model.selected)).toBeNull();
});
