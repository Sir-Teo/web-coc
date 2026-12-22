import { buildOpeningCannon } from './opening-missions';
import { test, expect, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

const sizes = [
  [320, 480],
  [320, 568],
  [480, 320],
  [500, 350],
  [550, 350],
  [550, 381],
  [500, 414],
  [560, 432],
  [568, 320],
  [667, 375],
  [700, 390],
  [701, 390],
  [740, 360],
  [844, 390],
  [915, 412],
  [799, 600],
  [800, 600],
  [1024, 550],
  [1024, 600],
  [1024, 650],
  [700, 700],
  [701, 700],
  [1024, 768],
  [1051, 701],
  [1200, 800],
  [390, 650],
  [390, 844],
  [1440, 960],
];
const controls =
  '#hud > :is(.player-hud,.village-status,.resources,.left-tools,.right-tools,.bottom-left,.bottom-right) button,.bottom-center .army-label button,.roster-toggle';

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
}

async function obscuredControls(page: Page) {
  return page.locator(controls).evaluateAll((buttons) =>
    buttons.flatMap((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return [];
      const misses = [
        [0.5, 0.5],
        [0.2, 0.2],
        [0.8, 0.2],
        [0.2, 0.8],
        [0.8, 0.8],
      ].flatMap(([x, y]) => {
        const target = document.elementFromPoint(r.x + r.width * x, r.y + r.height * y);
        if (target && el.contains(target)) return [];
        return [{ x, y, interceptedBy: target?.outerHTML.slice(0, 160) ?? 'outside viewport' }];
      });
      return misses.length ? [{ action: el.getAttribute('data-action'), misses }] : [];
    }),
  );
}

for (const developed of [false, true]) {
  test(`${developed ? 'developed' : 'starter'} village controls stay unobscured across compact layout boundaries`, async ({
    page,
    browserName,
  }) => {
    test.setTimeout(60000);
    await boot(page);
    if (developed) {
      await useDevelopedVillage(page);
      await page.evaluate(() => {
        const { model, hud } = window.__game;
        model.state.dark = 100000;
        model.changed();
        hud.render();
      });
    }
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() => obscuredControls(page), { message: `${width}×${height} controls` })
        .toEqual([]);
      await expect(page.locator(controls)).not.toHaveCount(0);
      // The side tools should read as columns even when every tap target fits.
      const alignment = await page.evaluate(() => {
        const box = (query: string) => document.querySelector(query)!.getBoundingClientRect();
        const action = (key: string) => box(`#hud [data-action="${key}"]`);
        const awards = box('.left-tools [data-action="achievements"]');
        const log = action('battle-log');
        const edit = action('edit');
        const settings = action('settings');
        const store = box('.village-store');
        const groups = [awards, log, edit, settings];
        const issues: string[] = [];
        const same = (...values: number[]) => Math.max(...values) - Math.min(...values) <= 1;
        if (!same(...groups.flatMap((r) => [r.width, r.height]))) issues.push('unequal squares');
        if (matchMedia('(min-width: 568px) and (min-aspect-ratio: 4/3), (min-width: 480px) and (height < 480px)').matches) {
          if (!same(awards.left, log.left, box('.attack-btn').left)) issues.push('left edge');
          if (!same(store.right, edit.right, settings.right, box('.shop-btn').right))
            issues.push('right edge');
          if (!same(edit.top - store.top, settings.top - edit.top)) issues.push('right spacing');
          if (log.top < awards.bottom || settings.top < edit.bottom || edit.top < store.bottom)
            issues.push('tool order');
        } else if (innerHeight >= 650) {
          const left = [awards, log, action('inventory'), box('.collect-btn'), store];
          const right = [action('zoom-in'), action('recenter'), action('zoom-out'), edit, settings];
          if (!same(...left.map((r) => r.left)) || !same(...right.map((r) => r.right)))
            issues.push('portrait columns');
          if (left.some((r, i) => !same(r.top, right[i].top))) issues.push('portrait rows');
        } else if (!same(awards.top, log.top, action('zoom-in').top) ||
                   !same(action('inventory').top, edit.top, settings.top))
          issues.push('compact rows');
        return issues;
      });
      expect(alignment, `${width}×${height} village alignment`).toEqual([]);
      // Hit testing the visible button alone misses cards obscured underneath it.
      const collisions = await page.evaluate(() => {
        const bounds = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect();
        const actions = ['.attack-btn', '.collect-btn', '.shop-btn', '.left-tools [data-action="edit"]'];
        return ['.bottom-center .army-tray', '.army-label button'].flatMap((selector) => {
          const a = bounds(selector);
          return actions
            .filter((action) => {
              const b = bounds(action);
              return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
            })
            .map((action) => `${selector} overlaps ${action}`);
        });
      });
      expect(collisions, `${width}×${height} army clearance`).toEqual([]);
      if (height <= 700) {
        // A HUD redraw can detach a whole set of buttons between a locator
        // query and measurement. Read the current targets in one browser task.
        // Wait for the previous camera press animation to settle after a resize.
        const small = () => page.evaluate(() => {
          const controls = document.querySelectorAll(
            '.right-tools button,.left-tools button,.roster-toggle',
          );
          return Array.from(controls).flatMap((el) => {
            if (!el.closest('.left-tools') && !el.checkVisibility({ visibilityProperty: true }))
              return [];
            const { width, height } = el.getBoundingClientRect();
            return width < 44 || height < 44
              ? [`${el.getAttribute('data-action')} (${width} × ${height})`]
              : [];
          });
        });
        await expect.poll(small, { message: `${width}×${height} touch targets` }).toEqual([]);
      }
      const camera = page.getByRole('button', { name: 'Camera controls' });
      if (await camera.isVisible()) {
        if ((await camera.getAttribute('aria-expanded')) === 'false') await camera.click();
        await expect(camera).toHaveAttribute('aria-expanded', 'true');
        await expect.poll(() => obscuredControls(page)).toEqual([]);
      }
      // Read actual behavior: the old overlap collected resources when pressed
      // at Zoom out, despite the zoom button having a visible DOM rectangle.
      await page.locator('[data-action="recenter"]').click();
      const before = await page.evaluate(() => window.__game.scene.viewZoom);
      // Query and measure together: a queued HUD redraw can replace a retained
      // element handle between Playwright's lookup and boundingBox calls.
      const point = await page.evaluate(() => {
        const r = document.querySelector('[data-action="zoom-out"]')!.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      await page.mouse.click(point.x, point.y);
      await expect
        .poll(() => page.evaluate(() => window.__game.scene.viewZoom))
        .toBeLessThan(before);
      if (
        !developed &&
        ((width >= 568 && height <= 600 && width / height >= 4 / 3) ||
          (width <= 700 && height > width))
      ) {
        const trailingSpace = await page.evaluate(() => {
          const tray = document.querySelector('.bottom-center .army-tray')!.getBoundingClientRect();
          const last = document.querySelector('.bottom-center .army-tray > :last-child')!.getBoundingClientRect();
          return tray.right - last.right;
        });
        expect(trailingSpace).toBeLessThan(12);
      }
    }
    for (const [width, height] of [
      [320, 480],
      [568, 320],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.locator('[data-action="settings"]').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const m = window.__game.model;
        m.state.gold = 0;
        m.state.buildings.find((b) => b.kind === 'goldmine').stored = 300;
        m.changed();
      });
      const zoom = await page.evaluate(() => window.__game.scene.viewZoom);
      await page.locator('.collect-btn').click();
      await expect
        .poll(() => page.evaluate(() => window.__game.model.state.gold))
        .toBeGreaterThan(0);
      expect(await page.evaluate(() => window.__game.scene.viewZoom)).toBe(zoom);
      await page.screenshot({
        path: `output/playtest/hud-layout-${developed ? 'developed' : 'starter'}-${width}x${height}-${browserName}.png`,
      });
    }
  });
}

test.describe('dense touch controls', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  test('rotation, inset spacing, army scrolling and edit controls keep their touch actions', async ({
    page,
  }) => {
    await boot(page);
    await useDevelopedVillage(page);
    for (const [width, height] of [
      [844, 390],
      [568, 320],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      if (width === 568) {
        // Reserve notch/home-indicator space without claiming physical-device emulation.
        await page.locator('#ui').evaluate((el: HTMLElement) => {
          el.style.setProperty('--hud-left', '44px');
          el.style.setProperty('--hud-right', '44px');
          el.style.setProperty('--hud-bottom', '21px');
        });
      } else await page.locator('#ui').evaluate((el) => el.removeAttribute('style'));
      await expect.poll(() => obscuredControls(page)).toEqual([]);
      // tap scrolls and retries the locator if a HUD redraw replaces the button.
      await page.locator('.train-add').tap();
      await expect(page.locator('.drawer-sheet')).toBeVisible();
      const header = page.locator('.army-head');
      const headerControls = header.locator('.army-category, input, select, .close-btn');
      await expect(headerControls).toHaveCount(6);
      await expect
        .poll(() =>
          headerControls.evaluateAll((controls) =>
            controls.filter((control) => {
              const box = control.getBoundingClientRect();
              const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
              return !control.contains(hit);
            }).length,
          ),
        )
        .toBe(0);
      if (width <= 700) {
        await expect
          .poll(() =>
            header.evaluate((node) => {
              const categories = node.querySelector('.army-categories')!.getBoundingClientRect();
              const filters = node.querySelector('.army-filters')!.getBoundingClientRect();
              return filters.top - categories.bottom;
            }),
          )
          .toBeGreaterThanOrEqual(0);
      }
      await page.locator('[data-action="close-drawer"]').tap();
      await page.locator('[data-action="edit"]').tap();
      await page.locator('[data-action="recenter"]').tap();
      const zoom = await page.evaluate(() => window.__game.scene.viewZoom);
      await page.locator('[data-action="zoom-out"]').tap();
      await expect.poll(() => page.evaluate(() => window.__game.scene.viewZoom)).toBeLessThan(zoom);
      await page.locator('[data-action="edit-done"]').tap();
      await page.locator('.shop-btn').tap();
      await expect(page.locator('.drawer-sheet')).toBeVisible();
      await page.locator('[data-action="close-drawer"]').tap();
    }
  });
});

test('opening village keeps the tutorial controls aligned and reachable', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('.coach-banner')).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  for (const [width, height] of [[568, 320], [800, 600], [844, 390], [320, 480], [320, 568], [390, 650], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => obscuredControls(page), { message: `${width}×${height}` }).toEqual([]);
    const aligned = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      if (innerWidth > innerHeight) {
        const camera = rect('.camera-toggle');
        const help = rect('.status-chips [data-action="help"]');
        const worker = rect('.worker-count');
        return camera.top === help.top && camera.width === help.width &&
          Math.abs(worker.top + worker.height / 2 - camera.top - camera.height / 2) < 1;
      }
      const awards = rect('.left-tools [data-action="achievements"]');
      const zoom = rect('.camera-tools [data-action="zoom-in"]');
      return awards.top === zoom.top && awards.width === zoom.width &&
        rect('.collect-btn').bottom < rect('.attack-btn').top &&
        rect('.native-settings-btn').bottom < rect('.shop-btn').top;
    });
    expect(aligned, `${width}×${height} opening HUD`).toBe(true);
  }
});

test('compact first-run coaching leaves Collect, Shop and Skip actionable', async ({ page }) => {
  await boot(page);
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => {
      const m = window.__game.model;
      m.state.tutorial = false;
      m.state.goblinRaidSeen = true;
      m.state.stats.collected = 0;
      m.state.stats.built = 0;
      m.state.gold = 0;
      m.state.buildings.find((b) => b.kind === 'goldmine').stored = 300;
      m.changed();
    });
    await expect(page.locator('.coach-banner')).toContainText('Collect resources');
    await page.locator('.collect-btn.coach-target').click();
    await expect(page.locator('.coach-banner')).toContainText('Place a building');
    await page.locator('.shop-btn.coach-target').click();
    await expect(page.locator('.drawer-sheet')).toBeVisible();
    await page.locator('[data-action="close-drawer"]').click();
    await page.locator('[data-action="skip-tutorial"]').click();
    await expect(page.locator('.coach-banner')).toHaveCount(0);
  }
});

test.describe('short landscape onboarding', () => {
  test.use({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true });

  test('the opening coach leaves Battle Log reachable by touch', async ({ page }) => {
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 30000 });
    const coach = page.locator('.coach-banner');
    await expect(coach).toContainText('Build a Cannon');
    await page.getByRole('button', { name: 'Settings', exact: true }).tap();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).tap();
    const log = page.getByRole('button', { name: 'Battle log', exact: true });
    const box = (await log.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator('.battle-log-body')).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).tap();
    await buildOpeningCannon(page);
    await coach.getByRole('button', { name: 'Bring it on!' }).tap();
    await expect(page.getByRole('region', { name: 'Goblin raid' })).toBeVisible();
  });
});

test.describe('small portrait onboarding', () => {
  test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });

  for (const enlarged of [false, true]) {
    test(`Settings and the opening coach remain tappable ${enlarged ? 'with insets and enlarged text' : 'at default size'}`, async ({
      page,
      browserName,
    }) => {
      test.skip(enlarged && browserName !== 'chromium', 'Safe-area emulation requires CDP.');
      if (enlarged) {
        const session = await page.context().newCDPSession(page);
        await session.send('Emulation.setSafeAreaInsetsOverride' as never, {
          insets: { top: 59, right: 0, bottom: 34, left: 0 },
        } as never);
      }
      await page.goto('/?lazyart');
      await expect(page.locator('#loading')).toBeHidden({ timeout: 30000 });
      if (enlarged)
        await page.addStyleTag({
          content: '.coach-banner b { font-size: 22.5px } .coach-banner small { font-size: 15px }',
        });
      const coach = page.locator('.coach-banner');
      await expect(coach).toContainText('Build a Cannon');
      const settings = page.getByRole('button', { name: 'Settings', exact: true });
      const box = (await settings.boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
      await page.getByRole('button', { name: 'Close dialog' }).tap();
      await buildOpeningCannon(page);
      await coach.getByRole('button', { name: 'Bring it on!' }).tap();
      await expect(page.getByRole('region', { name: 'Goblin raid' })).toBeVisible();
      await page.getByRole('button', { name: 'Back to village' }).tap();
      await expect(coach).toContainText('Attack Payback');
      await settings.tap();
      await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
      await page.getByRole('button', { name: 'Close dialog' }).tap();
      await coach.getByRole('button', { name: 'Skip' }).tap();
      await expect(coach).toHaveCount(0);
    });
  }
});

test.describe('Campaign loot with compact battle controls', () => {
  test.use({ hasTouch: true, viewport: { width: 568, height: 320 } });

  test('short landscape actions leave loot readable and remain reachable by touch', async ({
    page,
  }) => {
    await boot(page);
    await page.evaluate(async () => {
      const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
      const { model } = window.__game;
      model.state.nativeCampaign = freshNativeCampaign();
      model.state.nativeCampaign.stars.fill(1);
      model.startCampaign(61);
    });
    await expect(page.locator('.loot-capacity-note')).toBeVisible();
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    await page.locator('[data-action="troop:swordsman"]').tap();

    const point = await page.evaluate(() => {
      const { model, scene } = window.__game;
      for (let y = 65; y < innerHeight - 130; y += 12)
        for (let x = 35; x < innerWidth - 35; x += 15) {
          if (document.elementFromPoint(x, y) !== scene.game.canvas) continue;
          const tile = scene.gridAtScreen(x, y);
          if (!model.deployBlocked(tile.x, tile.y)) return { x, y };
        }
      throw Error('No visible legal deployment tile');
    });
    await page.touchscreen.tap(point.x, point.y);
    const surrender = page.getByRole('button', { name: 'Surrender', exact: true });
    await expect(surrender).toBeVisible();

    for (const [width, height] of [
      [568, 320],
      [667, 375],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      const collisions = await page.evaluate(() => {
        const obstacles = ['.loot-bars', '.loot-capacity-note', '.army-tray'];
        return ['.end-battle', '.battle-speed'].flatMap((selector) => {
          const button = document.querySelector(selector)!;
          const rect = button.getBoundingClientRect();
          return obstacles
            .filter((obstacle) => {
              const other = document.querySelector(obstacle)!.getBoundingClientRect();
              return (
                rect.left < other.right &&
                rect.right > other.left &&
                rect.top < other.bottom &&
                rect.bottom > other.top
              );
            })
            .map((obstacle) => `${selector} overlaps ${obstacle}`);
        });
      });
      expect(collisions, `${width}×${height}`).toEqual([]);
      for (const button of [surrender, page.locator('.battle-speed')]) {
        const bounds = (await button.boundingBox())!;
        expect(bounds.height).toBeGreaterThanOrEqual(44);
        await button.tap({ trial: true });
      }
    }

    await page.setViewportSize({ width: 568, height: 320 });
    await page.locator('.battle-speed').tap();
    await expect(page.locator('.battle-speed')).toContainText('2×');
    await surrender.tap();
    await expect(page.locator('[data-action="end"]')).toBeVisible();
  });
});

test('compact Settings opens at its center with all four resources visible', async ({ page }) => {
  await boot(page);
  await useDevelopedVillage(page);
  await page.setViewportSize({ width: 550, height: 350 });
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.dark = 100000;
    model.changed();
    hud.render();
  });
  const settings = page.locator('#hud [data-action="settings"]');
  await expect(settings).toBeVisible();
  const box = (await settings.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
});

test('the status row keeps a gutter before the wallet on every portrait phone', async ({ page }) => {
  await boot(page);
  await useDevelopedVillage(page);
  for (const width of [320, 344, 360, 375, 390, 393, 412, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const gaps = await page.evaluate(() => {
      const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const wallet = Math.min(
        ...[...document.querySelectorAll('#hud .resource-bar')].map(
          (bar) => bar.getBoundingClientRect().left,
        ),
      );
      const [research, workers, help] = [
        '#hud .researcher-count',
        '#hud .worker-count',
        '#hud [data-action="help"]',
      ].map(rect);
      return [workers.left - research.right, help.left - workers.right, wallet - help.right];
    });
    for (const gap of gaps) expect(gap, `${width}px: ${gaps}`).toBeGreaterThanOrEqual(3.9);
  }
});
