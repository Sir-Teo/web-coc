import { expect, test, type Page } from '@playwright/test';

import standard from '../../reference/hud/building-menu-19.json' with { type: 'json' };
import phone from '../../reference/hud/phone-building-menu-19.json' with { type: 'json' };
import prices from '../../reference/hud/action-prices-19.json' with { type: 'json' };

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

test('Builder Potion updates map, queue, selection and review without discounting unworked time', async ({
  page,
}) => {
  await boot(page);
  const id = await page.evaluate(() => {
    const { model: m, hud, scene } = window.__game;
    m.addMagicItem('builder-potion');
    if (!m.usePotion('builder-potion')) throw Error('Potion unavailable');
    hud.render();
    scene.drawBuildingDetail(null, true);
    return m.townhall!.id;
  });
  await expect
    .poll(() =>
      page.evaluate((id) => {
        const timer = window.__game.scene.upgradeTimers.get(id);
        return [timer?.label.text, Math.round((timer?.fill.scaleX ?? 0) * 100)];
      }, id),
    )
    .toEqual(['6m', 50]);
  await expect(page.locator('#context [data-upgrade]')).toHaveText('6m');
  await page.locator('.worker-count').tap();
  const row = page.locator(`[data-builder-job="building:${id}"]`);
  await expect(row.locator('[data-upgrade]')).toHaveText('6m');
  await expect(row).toHaveAccessibleName(/6m left/);
  await expect(row.locator('progress')).toHaveAttribute('value', '50');
  await row.tap();
  await finish(page).tap();
  await expect(page.locator('[data-panel="speedup"]')).toContainText('6m');
  await expect(buy(page)).toHaveText('20');
});

test('Finish Now keeps the gem price above the artwork for building and clearing jobs', async ({
  page,
}, info) => {
  await boot(page);
  for (const clearing of [false, true]) {
    await page.evaluate((clearing) => {
      const { model: m, hud } = window.__game;
      m.state.gems = 0;
      if (clearing) {
        const o = {
          id: 98765,
          kind: 'bonus-gembox',
          x: 0,
          y: 20,
          removeStart: m.clock,
          removeEnd: m.clock + 3600000,
        };
        m.state.obstacles = [o];
        m.selected = -o.id;
      }
      hud.render();
    }, clearing);
    const button = page.locator('#context [data-face="speed_up"]');
    await expect(button).toBeDisabled();
    await expect(button).toContainText('Finish Now');
    await expect(button).toHaveAttribute('aria-description', 'Need 20 more gems');
    await page.evaluate(() => {
      const { model, hud } = window.__game;
      model.state.gems = 19;
      hud.updateLive();
    });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-description', 'Need 1 more gem');
    for (const [width, height] of [
      [1440, 960],
      [568, 320],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      // The previous action strip can still be visible until Phaser finishes
      // resizing the camera and the HUD positions the new strip.
      await page.waitForFunction(([w, h]) => {
        const camera = window.__game.scene.cameras.main;
        return camera.width === Math.floor(w * devicePixelRatio) &&
          camera.height === Math.floor(h * devicePixelRatio);
      }, [width, height]);
      await expect(button).toBeVisible();
      const layout = await button.evaluate((el) => {
        const b = el.getBoundingClientRect();
        const fields = ['.finish-price', '.finish-caption'].map((s) => {
          const field = el.querySelector<HTMLElement>(s)!;
          const r = field.getBoundingClientRect();
          return {
            bounds: [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top],
            font: parseFloat(getComputedStyle(field).fontSize),
          };
        });
        const lines = [...el.querySelectorAll('small')].map(
          (n) => n.getBoundingClientRect().top - b.top,
        );
        return { width: b.width, fields, lines };
      });
      const sheet = width === 1440 ? standard : phone;
      const face = sheet.faces.speed_up;
      for (const [i, key] of (['amount', 'TID_BUTTON_SPEEDUP'] as const).entries()) {
        const source = face.slots[key];
        for (const [j, edge] of source.bounds.entries()) {
          expect(
            Math.abs(layout.fields[i].bounds[j] - layout.width * (0.5 + edge / sheet.cell)),
          ).toBeLessThan(0.07);
        }
      }
      const source = width === 1440 ? prices.fields.buildingbutton_speed_up : prices.fields.iphone_buildingbutton_speed_up;
      expect(layout.fields[0].font).toBeCloseTo(
        (layout.width * source.amount.fontSize) / sheet.cell,
        2,
      );
      for (const top of layout.lines) expect(top).toBeGreaterThanOrEqual(layout.width - 0.1);
      await page
        .locator('#context .building-menu')
        .screenshot({ path: info.outputPath(`finish-${width}-${clearing}.png`) });
    }
  }
});
