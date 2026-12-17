import { expect, test, type Page } from '@playwright/test';

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/menu-evidence/building-timer-19';
const finish = (page: Page) => page.locator('#context [data-action^="finish:"]');
const buy = (page: Page) => page.locator('[data-action="confirm-finish"]');

async function boot(page: Page, constructing = false) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate((constructing) => {
    const { model: m, scene, hud } = window.__game;
    m.state.settings.reducedMotion = true;
    const b = constructing ? m.state.buildings.find((v) => v.kind === 'goldmine')! : m.townhall!;
    m.state.gems = 100;
    b.upgradeStart = m.clock - 3600000;
    b.upgradeEnd = m.clock + 3600000;
    b.constructing = constructing;
    m.selected = b.id;
    m.changed();
    scene.sync();
    scene.setZoom(scene.baseZoom * 1.5);
    scene.focusBuilding(b.id);
    hud.render();
  }, constructing);
  await expect(finish(page)).toBeEnabled();
}

test('a live map timer reuses both layers, then a confirmed finish spends the displayed price once', async ({
  page,
}) => {
  await boot(page);
  await page.waitForFunction(() => window.__game.scene.upgradeTimers.size === 1);
  const snapshot = await page.evaluate(() => {
    const { scene, model: m } = window.__game;
    const job = scene.upgradeTimers.get(m.townhall!.id)!;
    const result = {
      label: job.label.text,
      fraction: job.fill.scaleX,
      frames: job.group.list
        .slice(0, 2)
        .map((image) => [image.texture.key, Number(image.frame.name)]),
    };
    scene.drawBuildingDetail(null, true);
    return { ...result, reused: job === scene.upgradeTimers.get(m.townhall!.id) };
  });
  expect(snapshot.label).toBe('1h');
  expect(snapshot.fraction).toBeCloseTo(0.5, 2);
  expect(snapshot.frames).toEqual([
    ['building-timer', 0],
    ['building-timer', 1],
  ]);
  expect(snapshot.reused).toBe(true);
  await page.screenshot({ path: `${evidence}/timer.png`, animations: 'disabled' });
  await expect(finish(page)).toContainText('Finish Now');
  await finish(page).tap();
  const panel = page.getByRole('dialog', { name: 'Finish now!' });
  await expect(panel).toContainText('Do you want to finish the upgrade of Town Hall?');
  await expect(buy(page)).toHaveText('20');
  await panel.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(finish(page)).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(100);
  await finish(page).tap();
  for (const [width, height] of [
    [844, 390],
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(buy(page)).toBeInViewport({ ratio: 1 });
    await expect(panel.getByRole('button', { name: 'Close dialog' })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `${evidence}/speedup${width}.png`, animations: 'disabled' });
  }
  // Advance the timer just before a stale confirmation reaches the game.
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.townhall!.upgradeStart! -= 3540000;
    m.townhall!.upgradeEnd! -= 3540000;
    document.querySelector<HTMLButtonElement>('[data-action="confirm-finish"]')!.click();
  });
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(100);
  await expect(buy(page)).toHaveText('1');
  await page.evaluate(() => {
    const button = document.querySelector<HTMLButtonElement>('[data-action="confirm-finish"]')!;
    button.click();
    button.click();
  });
  await expect(panel).toHaveCount(0);
  await page.waitForFunction(() => window.__game.scene.upgradeTimers.size === 0);
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return [m.state.gems, m.townhall!.level, m.busy];
    }),
  ).toEqual([99, 3, 0]);
});

test('construction review tracks a depleted wallet and rejects a replacement job on the same building', async ({
  page,
}) => {
  await boot(page, true);
  await finish(page).tap();
  const panel = page.locator('[data-panel="speedup"]');
  await expect(panel).toContainText('Do you want to finish the construction of Gold Mine?');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems = 0;
    hud.updateLive();
  });
  await expect(buy(page)).toBeDisabled();
  await expect(panel).toContainText('Need 20 more gems');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems = 100;
    hud.render();
  });
  await expect(buy(page)).toBeEnabled();
  await page.evaluate(() => {
    const { model: m } = window.__game;
    const b = m.state.buildings.find((v) => v.id === m.selected)!;
    b.upgradeEnd! += 1000;
    b.upgradeStart! += 1000;
    document.querySelector<HTMLButtonElement>('[data-action="confirm-finish"]')!.click();
  });
  await expect(buy(page)).toBeDisabled();
  await expect(panel).toContainText('This job has finished or changed');
  await page.keyboard.press('Escape');
  await expect(finish(page)).toBeFocused();
  expect(
    await page.evaluate(() => [window.__game.model.state.gems, window.__game.model.busy]),
  ).toEqual([100, 1]);
});

test('a job that finishes during review releases its builder and cannot be charged', async ({
  page,
}) => {
  await boot(page);
  await finish(page).tap();
  await page.locator('[data-action="gem-details"]').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.townhall!.upgradeEnd!);
    hud.render();
  });
  await expect(buy(page)).toBeDisabled();
  await expect(page.locator('[data-speedup-note]')).toHaveText('No gems will be charged.');
  await expect(page.locator('#offer-details')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(finish(page)).toHaveCount(0);
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return [m.state.gems, m.townhall!.level, m.busy];
    }),
  ).toEqual([100, 3, 0]);
});
