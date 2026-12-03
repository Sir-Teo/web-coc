import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { openReplayTools } from '../../scripts/open-replay-tools.mjs';
import { expect, test } from '@playwright/test';
import { defaultSpellLevels } from '../../src/game/army';
import { makeBuilding } from '../../src/game/model';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

for (const practice of [false, true]) {
  test.describe(practice ? 'Practice' : 'Campaign', () => {
    test.use({
      viewport: practice ? { width: 568, height: 320 } : { width: 390, height: 844 },
      hasTouch: true,
      isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox'); },
    });

    test('surrender reflects battle progress without replacing the confirmation', async ({
      page,
    }) => {
      const save = wizardTowerVillage();
      save.buildings[5] = makeBuilding(6, 'goldmine', 13, 13, 1);
      save.buildings.push(makeBuilding(7, 'spellfactory', 9, 9, 3));
      save.nextId = 8;
      save.spells.lightning = 2;
      save.spellLevels = { ...defaultSpellLevels(), lightning: 5 };
      save.settings.sound = false;
      await page.addInitScript(
        (json) => localStorage.setItem('crown-clan-save-v1', json),
        JSON.stringify(save),
      );
      await page.goto('/?lazyart');
      await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
      const tap = (action: string) => page.locator(`[data-action="${action}"]`).tap();
      await openSinglePlayer(page, 'tap');
      await tap(practice ? 'practice' : 'attack:0');
      await page.waitForFunction(() => !window.__game.scene.battleArtPending());
      await expect(page.locator('.cloud-veil')).toBeHidden();
      await tap('spell:lightning');
      const point = await page.evaluate((practice) => {
        const { model, scene } = window.__game;
        scene.paused = true;
        const target = model.battle!.buildings.find((building) =>
          practice ? building.kind === 'goldmine' : building.npc === 'tutorial-cannon',
        )!;
        scene.focusBuilding(target.id);
        scene.cameras.main.preRender();
        for (const dx of [0, -0.75, 0.75, -1.5, 1.5]) {
          for (const dy of [0, -0.75, 0.75, -1.5, 1.5]) {
            if (Math.hypot(dx, dy) > 2) continue;
            const point = scene.screenFor(target.x + 1.5 + dx, target.y + 1.5 + dy);
            if (document.elementFromPoint(point.x, point.y) === window.__game.game.canvas)
              return point;
          }
        }
        throw Error('No visible point in Lightning range');
      }, practice);
      await page.touchscreen.tap(point.x, point.y);
      await tap('surrender');
      const dialog = page.locator('.battle-exit-dialog');
      await expect(dialog).toHaveAccessibleName(practice ? 'Surrender?' : 'End Battle?');
      await expect(dialog.locator('#battle-exit-copy')).toHaveText(practice
        ? 'Chief, are you sure you want to give the order to retreat? Our army will be defeated!'
        : 'Chief, are you sure you want to end the fight now?');
      const quote = dialog.locator('#battle-exit-progress');
      await expect(quote).toContainText('0% destruction');
      await expect(quote).toContainText('0 stars');
      const keepFighting = dialog.getByRole('button', { name: 'Cancel' });
      await expect(keepFighting).toBeFocused();
      const focused = await keepFighting.elementHandle();
      const current = await page.evaluate(() => {
        const { model } = window.__game;
        for (let i = 0; i < 22; i++) model.step(0.05);
        const { destruction, stars } = model.battle!;
        return { destruction, stars };
      });
      expect(current.destruction).toBeGreaterThan(0);
      await expect(quote).toContainText(`${current.destruction}% destruction`);
      await expect(quote).toContainText(
        `${current.stars} ${current.stars === 1 ? 'star' : 'stars'}`,
      );
      expect(await focused!.evaluate((element) => element === document.activeElement)).toBe(true);
      await keepFighting.tap();
      expect(await page.evaluate(() => window.__game.model.activeSpell)).toBe('lightning');
      await expect(page.locator('#battle-exit')).toBeFocused();
      await expect(dialog).toHaveCount(0);
      expect(await page.evaluate(() => window.__game.model.battle!.finished)).toBe(false);
      await tap('surrender');
      await tap('end');
      await expect(page.locator('#result-title')).toBeVisible();
      const result = await page.evaluate(() => window.__game.model.battle!.result);
      expect(result).toMatchObject(current);
      await page.getByRole('button', { name: 'Watch replay', exact: true }).tap();
      await openReplayTools(page);
      await page.getByRole('slider', { name: 'Replay position' }).press('End');
      const replayResult = await page.evaluate(() => {
        const { model } = window.__game;
        while (model.replay!.seeking) model.step(0.05);
        return model.battle!.result;
      });
      expect(replayResult).toEqual(result);
    });
  });
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 568, height: 320 },
]) {
  test.describe(`battle confirmation at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox'); } });

    test('a viewport resize cancels a held End Battle touch', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Held touch requires CDP');
      const save = wizardTowerVillage();
      save.army.swordsman = 4;
      await page.addInitScript(json => localStorage.setItem('crown-clan-save-v1', json), JSON.stringify(save));
      await page.goto('/?lazyart');
      await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
      const action = (name: string) => page.locator(`[data-action="${name}"]`);
      await openSinglePlayer(page, 'tap');
      await action('attack:0').tap();
      await page.waitForFunction(() => !!window.__game.model.battle && !window.__game.scene.battleArtPending());
      await action('troop:swordsman').tap();
      const drop = await page.evaluate(() => {
        const { model, scene } = window.__game;
        for (let y = 112; y < innerHeight - 104; y += 10) {
          for (let x = 118; x < innerWidth - 112; x += 10) {
            if (document.elementFromPoint(x, y) !== scene.game.canvas) continue;
            const tile = scene.gridAtScreen(x, y);
            if (!model.deployBlocked(tile.x, tile.y)) return { x, y };
          }
        }
        throw Error('No visible legal deployment tile');
      });
      await page.touchscreen.tap(drop.x, drop.y);
      await expect.poll(() => page.evaluate(() => window.__game.model.battle!.started)).toBe(true);

      await action('surrender').tap();
      const end = action('end');
      await expect(end).toBeVisible();
      const box = (await end.boundingBox())!;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
      });
      // A small resize leaves the original button under the touch so Chromium still clicks it.
      const heightAfterResize = viewport.height - 1;
      await page.evaluate((height) => {
        document.documentElement.removeAttribute('data-resize-observed');
        window.addEventListener('resize', () => {
          if (innerHeight === height) document.documentElement.dataset.resizeObserved = 'true';
        }, { once: true });
      }, heightAfterResize);
      await page.setViewportSize({ width: viewport.width, height: heightAfterResize });
      await expect(page.locator('html')).toHaveAttribute('data-resize-observed', 'true');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

      await expect(end).toBeVisible();
      expect(await page.evaluate(() => window.__game.model.battle!.finished)).toBe(false);
      await end.tap();
      await expect(page.locator('#result-title')).toBeVisible();
    });
  });
}
