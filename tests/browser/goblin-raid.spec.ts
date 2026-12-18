import { buildOpeningCannon } from './opening-missions';
import { test, expect } from '@playwright/test';

for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`a new village opens with a Goblin raid at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('#loading').waitFor({ state: 'detached' });
    const banner = page.locator('.coach-banner');
    await buildOpeningCannon(page, true);
    await expect(banner).toContainText('Goblins are raiding!');
    const watch = banner.locator('.coach-watch');
    await expect(watch).toBeInViewport({ ratio: 1 });
    expect((await watch.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    // The banner fits the screen with both of its buttons.
    const box = (await banner.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: `output/playtest/goblin-raid-coach-${viewport.width}.png` });
    await watch.click();
    await expect(page.locator('.battle-enemy .eyebrow')).toHaveText('GOBLIN RAID');
    await expect(page.locator('.battle-enemy h2')).toHaveText('Your village');
    // Goblins land and the raid plays.
    await expect
      .poll(() => page.evaluate(() => window.__game.model.battle?.units.length ?? 0))
      .toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `output/playtest/goblin-raid-${viewport.width}.png` });
    const exit = page.locator('[data-action="replay-exit"]');
    await expect(exit).toContainText('Back to village');
    await expect(exit).toBeInViewport();
    await exit.click();
    await expect(banner).toContainText('Attack Payback');
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await expect(banner).toContainText('Attack Payback');
    expect(await page.evaluate(() => window.__game.model.state.army.wizard)).toBe(3);
    expect(await page.evaluate(() => window.__game.model.state.goblinRaidSeen)).toBe(true);
    // Watching the defense never creates a campaign result.
    expect(await page.evaluate(() => window.__game.model.state.raidLog?.length ?? 0)).toBe(0);
    await page.locator('.attack-btn.coach-target').click();
    await page.locator('[data-action="attack:0"]').click();
    await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
    const wizards = page.locator('[data-action="troop:wizard"]');
    await expect(wizards.locator('.troop-count')).toHaveText('x3');
    await wizards.click();
    const point = await page.evaluate(() => {
      const { game, scene, model } = window.__game;
      for (let x = 2; x < 43; x++) for (let y = 2; y < 43; y++) {
        const p = scene.screenFor(x, y);
        if (!model.deployBlocked(x, y) && document.elementFromPoint(p.x, p.y) === game.canvas &&
            p.y > innerHeight * 0.25 && p.y < innerHeight * 0.65) return p;
      }
      throw Error('No visible deployment tile');
    });
    await page.mouse.click(point.x, point.y);
    await expect(wizards.locator('.troop-count')).toHaveText('x2');
    expect(await page.evaluate(() => window.__game.model.state.army.wizard)).toBe(2);
  });
}
