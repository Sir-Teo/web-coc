import { expect, test, type Page } from '@playwright/test';
import standard from '../../reference/hud/building-menu-19.json' with { type: 'json' };
import phone from '../../reference/hud/phone-building-menu-19.json' with { type: 'json' };
import {
  HELPER_KINDS,
  helperLevels,
  type HelperKind,
  type ConvertResource,
} from '../../src/game/helpers';

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const action = (page: Page, name: string) =>
  page.locator(`[data-panel="helpers"] [data-action="${name}"]`);
const card = (page: Page, kind: HelperKind) => page.locator(`[data-helper="${kind}"]`);
async function boot(page: Page) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { model: m, hud, scene, game } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    scene.paused = true;
    game.loop.sleep();
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1001, 'townhall', 20, 20, 18),
      makeBuilding(1002, 'builder', 3, 3),
      makeBuilding(1003, 'builder', 6, 3),
      makeBuilding(1004, 'helperhut', 28, 20),
    ];
    let id = 1030;
    for (const k of ['goldstorage', 'elixirstorage', 'darkstorage'])
      for (let i = 0; i < m.maxCount(k); i++)
        m.state.buildings.push(makeBuilding(id++, k, 4 + i * 4, 28, m.maxLevel(k)));
    m.state.helpers = {};
    m.state.boosts = {};
    m.state.gems = 100000;
    m.state.gold = m.state.elixir = 1500000;
    m.state.dark = 10000;
    m.selected = 1004;
    hud.show('helpers');
    hud.render();
  });
}

test('every helper purchase and cap uses the actual model price and returns focus', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  for (const kind of HELPER_KINDS) {
    await action(page, `helper-jump:${kind}`).tap();
    await expect(card(page, kind).locator('h3')).toBeFocused();
    for (const row of helperLevels(kind)) {
      const buy = action(page, `helper-buy:${kind}`);
      await expect(card(page, kind)).toContainText(`Town Hall ${row.townHall} required`);
      await expect(buy).toContainText(row.cost ? row.cost.toLocaleString('en-US') : 'Free');
      const before = await page.evaluate(() => window.__game.model.state.gems);
      await buy.tap();
      await expect(card(page, kind)).toContainText(
        `Level ${row.level} / ${helperLevels(kind).length}`,
      );
      expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(before - row.cost);
    }
    await expect(action(page, `helper-buy:${kind}`)).toHaveCount(0);
    await expect(card(page, kind)).toContainText('Maximum level');
    await expect(card(page, kind).locator('h3')).toBeFocused();
  }
  await expect(page.locator('.helper-toolbar')).toContainText('3 / 3 hired');
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(page.locator('[data-panel="helpers"]')).toHaveCount(0);
});

test('assignment targets, repeat and stop, live savings, working/resting and gem blockers', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  const ids = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.state.helpers = { builder: { level: 4 }, lab: { level: 4 } };
    for (const [id, k, x, level, improving] of [
      [1101, 'cannon', 3, 12, undefined],
      [1102, 'cannon', 8, 12, undefined],
      [1103, 'goldmine', 12, 1, undefined],
      [1104, 'craftingstation', 16, 1, 'module'],
      [1105, 'cannon', 20, 12, 'gearup'],
      [1106, 'cannon', 24, 12, 'supercharge'],
      [1107, 'townhall', 28, 17, 'weapon'],
      [1108, 'townhall', 32, 18, 'guardian'],
    ]) {
      const b = makeBuilding(id, k, x, 8, level);
      b.upgradeStart = m.clock;
      b.upgradeEnd = m.clock + 3600000;
      b.improving = improving;
      if (id === 1103) b.constructing = true;
      if (id === 1104) {
        b.moduleUpgrade = { kind: 'candle', module: 1 };
        b.craftedModules = { candle: [1, 5, 1] };
      }
      m.state.buildings.push(b);
    }
    m.state.king = { level: 20, upgradeStart: m.clock, upgradeEnd: m.clock + 3600000 };
    m.state.research = { kind: 'archer', end: m.clock + 600000 };
    hud.render();
    return m
      .helperJobs('builder')
      .map((j) => ('building' in j.target ? `b.${j.target.building}` : `h.${j.target.hero}`));
  });
  const builder = card(page, 'builder');
  await expect(builder.locator('.helper-jobs li')).toHaveCount(ids.length);
  await expect(builder.locator('.helper-jobs')).toContainText('Tile 3, 8');
  await expect(builder.locator('.helper-jobs')).toContainText('Tile 8, 8');
  await expect(builder.locator('.helper-jobs')).toContainText('Construction');
  await expect(builder.locator('.helper-jobs')).toContainText('Gear-up');
  await expect(builder.locator('.helper-jobs')).toContainText('Supercharge');
  await expect(builder.locator('.helper-jobs')).toContainText('Weapon');
  for (const id of ids) {
    await page.evaluate(() => {
      const { model: m, hud } = window.__game;
      m.state.helpers.builder = { level: 4 };
      hud.render();
    });
    await action(page, 'helper-repeat:builder').tap();
    await expect(action(page, 'helper-repeat:builder')).toHaveAttribute('aria-pressed', 'true');
    await action(page, `helper-assign:builder.${id}`).tap();
    await page.locator('[data-action="confirm-helper"]').tap();
    const assigned = await page.evaluate(() => window.__game.model.helper('builder').job);
    expect(assigned.repeat).toBe(true);
    if (id.startsWith('b.')) expect(assigned.target.building).toBe(Number(id.slice(2)));
    else expect(assigned.target.hero).toBe(id.slice(2));
    await expect(builder).toHaveClass(/working/);
    await expect(action(page, 'helper-buy:builder')).toBeDisabled();
    await action(page, 'helper-stop:builder').tap();
    await page.locator('[data-action="confirm-helper"]').tap();
    expect(
      await page.evaluate(() => window.__game.model.helper('builder').job.repeat),
    ).toBeUndefined();
    await expect(builder).toHaveClass(/working/);
    await expect(builder.locator('h3')).toBeFocused();
  }
  const lab = card(page, 'lab');
  await expect(lab.locator('[data-helper-saving]')).toHaveText('8m');
  const before = await lab.locator('[data-helper-saving]').elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.research.end = m.clock + 300000;
    hud.updateLive();
  });
  await expect(lab.locator('[data-helper-saving]')).toHaveText('4m');
  expect(await before.evaluate((el) => el.isConnected)).toBe(true);
  await action(page, 'helper-assign:lab.r.archer').tap();
  await page.locator('[data-action="confirm-helper"]').tap();
  await expect(lab).toHaveClass(/working/);
  await expect(lab.locator('[data-helper-timer]')).toHaveText('1m');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers.lab = { level: 4, readyAt: m.clock + 3600000, saved: 300 };
    m.state.research = { kind: 'lightning', end: m.clock + 600000 };
    hud.render();
  });
  await expect(lab).toHaveClass(/resting/);
  await expect(lab).toContainText('Available in');
  await expect(action(page, 'helper-buy:lab')).toBeEnabled();
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { startHelperJob } = await import('/src/game/helpers.ts');
    const helper = m.state.helpers.lab;
    startHelperJob('lab', helper, m.helperJobs('lab')[0].target, m.clock - 7200000, true);
    helper.job.applied = helper.job.start + 3600000;
    hud.render();
  });
  await expect(lab).toContainText('Returns to');
  await action(page, 'helper-stop:lab').tap();
  await page.locator('[data-action="confirm-helper"]').tap();
  await expect(lab).toHaveClass(/resting/);
  expect(await page.evaluate(() => window.__game.model.helper('lab').job?.repeat)).toBeUndefined();
  await expect(lab).not.toContainText('Returns to');
  await expect(lab).toContainText('Resting after its last assignment');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers.lab = { level: 4 };
    m.state.gems = 0;
    hud.render();
  });
  await expect(action(page, 'helper-buy:lab')).toBeDisabled();
  await expect(lab).toContainText('Need 750 more gems');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems = 750;
    hud.updateLive();
  });
  await expect(action(page, 'helper-buy:lab')).toBeEnabled();
  await expect(lab).toContainText('After purchase: 0 gems remaining.');
  await action(page, 'helper-assign:lab.r.lightning').tap();
  await page.locator('[data-action="confirm-helper"]').tap();
  expect(await page.evaluate(() => window.__game.model.helper('lab').job.target.research)).toBe(
    'lightning',
  );
});

test('all six Alchemist paths, zero and live balance, overflow receipts and actual conversion', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  await action(page, 'helper-buy:alchemist').tap();
  const alch = card(page, 'alchemist');
  const slider = alch.locator('#alchemy-amount');
  const resources: ConvertResource[] = ['gold', 'elixir', 'dark'];
  for (const from of resources)
    for (const to of resources.filter((r) => r !== from)) {
      await page.evaluate(() => {
        const { model: m, hud } = window.__game;
        m.state.helpers.alchemist = { level: 7 };
        m.state.gold = m.state.elixir = 1500000;
        m.state.dark = 10000;
        hud.alchemyAmount = null;
        hud.render();
      });
      await action(page, `alchemy-from:${from}`).tap();
      await expect(action(page, `alchemy-to:${from}`)).toBeDisabled();
      await action(page, `alchemy-to:${to}`).tap();
      await expect(action(page, `alchemy-from:${from}`)).toHaveAttribute('aria-pressed', 'true');
      await expect(action(page, `alchemy-to:${to}`)).toHaveAttribute('aria-pressed', 'true');
      await slider.fill('0');
      await expect(action(page, 'alchemy-convert')).toBeDisabled();
      await expect(alch.locator('[data-alchemy-zero]')).toBeVisible();
      await slider.fill(from === 'dark' ? '5000' : '500000');
      await expect(action(page, 'alchemy-convert')).toBeEnabled();
      const handle = await slider.elementHandle();
      const quote = await page.evaluate(
        async ({ from, to }) => {
          const { model: m, hud } = window.__game;
          const { conversionQuote } = await import('/src/ui/helper-hut.ts');
          m.state[to] = m.resourceCap(to) - 100;
          hud.updateLive();
          return conversionQuote(m, from, to, hud.alchemyAmount);
        },
        { from, to },
      );
      expect(await handle.evaluate((el) => el.isConnected)).toBe(true);
      await expect(alch.locator('[data-alchemy-out]')).toHaveText(
        quote.out.toLocaleString('en-US'),
      );
      await expect(alch.locator('[data-alchemy-kept]')).toHaveText('100');
      await expect(alch.locator('[data-alchemy-lost]')).toHaveText(
        quote.lost.toLocaleString('en-US'),
      );
      await expect(alch.locator('[data-alchemy-warn]')).toBeVisible();
      await action(page, 'alchemy-convert').tap();
      await page.locator('[data-action="confirm-helper"]').tap();
      await expect(alch).toContainText('Available in');
      expect(
        await page.evaluate(
          ({ to }) => window.__game.model.state[to] === window.__game.model.resourceCap(to),
          { to },
        ),
      ).toBe(true);
    }
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers.alchemist = { level: 7 };
    m.state.dark = 10000;
    hud.render();
  });
  await action(page, 'alchemy-from:dark').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.dark = 0;
    hud.updateLive();
  });
  await expect(slider).toBeDisabled();
  await expect(action(page, 'alchemy-convert')).toBeDisabled();
});

test('locked and unfinished hut routes and narrow landscape controls', async ({ page }) => {
  await boot(page);
  for (const profile of ['locked', 'missing', 'building']) {
    await page.evaluate(async (profile) => {
      const { model: m, hud } = window.__game;
      const { makeBuilding } = await import('/src/game/model.ts');
      m.state.buildings = m.state.buildings.filter((b) => b.kind !== 'helperhut');
      m.townhall.level = profile === 'locked' ? 8 : 9;
      if (profile === 'building') {
        const b = makeBuilding(1004, 'helperhut', 28, 20);
        b.constructing = true;
        b.upgradeEnd = m.clock + 600000;
        m.state.buildings.push(b);
      }
      hud.show('helpers');
      hud.render();
    }, profile);
    if (profile === 'locked') {
      await action(page, 'progression').tap();
      await expect(page.locator('[data-panel="progression"]')).toBeVisible();
    } else if (profile === 'missing') {
      await action(page, 'find-building').tap();
      await expect(page.locator('[data-action="build:helperhut"]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.shop-tabs')).toBeVisible();
    } else {
      await action(page, 'select-building:1004').tap();
      expect(await page.evaluate(() => window.__game.model.selected)).toBe(1004);
    }
  }
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall.level = 18;
    m.state.buildings.find((b) => b.kind === 'helperhut').constructing = false;
    m.state.helpers = { builder: { level: 1 }, lab: { level: 1 }, alchemist: { level: 1 } };
    hud.show('helpers');
    hud.render();
  });
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(() => {
      const panel = document.querySelector('[data-panel="helpers"]');
      const body = panel.querySelector('.modal-body');
      return {
        overflow: body.scrollWidth > body.clientWidth + 1,
        issues: Array.from(panel.querySelectorAll('button,input'))
          .map((el) => {
            el.scrollIntoView({ block: 'nearest' });
            const r = el.getBoundingClientRect(),
              p = panel.getBoundingClientRect();
            return {
              action: el.dataset.action || el.id,
              bad:
                r.width < 44 ||
                r.height < 44 ||
                r.left < p.left - 1 ||
                r.right > p.right + 1 ||
                r.top < p.top - 1 ||
                r.bottom > p.bottom + 1 ||
                (!el.disabled &&
                  !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))),
            };
          })
          .filter((x) => x.bad),
      };
    });
    expect(result).toEqual({ overflow: false, issues: [] });
  }
});

test('boosted helper job and session countdowns follow the displayed assignment', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers.lab = { level: 4 };
    m.state.helpers.alchemist = { level: 1, readyAt: m.clock + 60000 };
    m.state.research = { kind: 'archer', end: m.clock + 1860000 };
    m.state.boosts.laboratory = { start: m.clock, applied: m.clock, end: m.clock + 3600000 };
    m.addMagicItem('study-soup');
    m.useSnack('study-soup');
    hud.render();
  });
  const lab = card(page, 'lab');
  await expect(lab.locator('[data-helper-job]')).toHaveText('1m 9s');
  await expect(lab.locator('[data-helper-saving]')).toHaveText('4m');
  await action(page, 'helper-assign:lab.r.archer').tap();
  await page.locator('[data-action="confirm-helper"]').tap();
  await expect(lab.locator('[data-helper-job]')).toHaveText('1m');
  await expect(lab.locator('[data-helper-timer]')).toHaveText('1m');
  const timer = await lab.locator('[data-helper-timer]').elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.clock + 15000);
    hud.updateLive();
  });
  await expect(lab.locator('[data-helper-job]')).toHaveText('45s');
  await expect(lab.locator('[data-helper-timer]')).toHaveText('45s');
  await expect(lab.locator('[data-helper-current-saving]')).toHaveText('3m');
  await expect(card(page, 'alchemist').locator('[data-helper-timer]')).toHaveText('45s');
  expect(await timer!.evaluate((el) => el.isConnected)).toBe(true);
});

test('Prospector shows a locked preview, reviews an active exchange, and relocks on expiry', async ({
  page,
}) => {
  await boot(page);
  const jump = action(page, 'prospector:jump');
  const panel = page.locator('[data-prospector]');
  await jump.tap();
  await expect(panel.locator('h3')).toBeFocused();
  await expect(panel).toHaveAttribute('data-prospector', 'pass');
  await expect(panel).toContainText('Gold Pass');
  await page.screenshot({ path: 'output/menu-evidence/prospector-locked-390.png' });
  await expect(panel).toContainText('2,000 Shiny Ore → 120 Glowy Ore');
  await action(page, 'prospector:get.starry').tap();
  await expect(panel).toContainText('2,000 Shiny Ore → 2 Starry Ore');
  await expect(action(page, 'prospector:review')).toHaveCount(0);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.prospector = { level: 1, expiresAt: m.clock + 2 * 3600000 };
    m.state.ores = { shiny: 1700, glowy: 0, starry: 0 };
    hud.render();
  });
  await jump.tap();
  await expect(panel).toContainText('1,000 Shiny Ore → 1 Starry Ore');
  await page.screenshot({ path: 'output/menu-evidence/prospector-390.png' });
  await action(page, 'prospector:review').tap();
  await expect(panel).toContainText('700 Shiny Ore and 1 Starry Ore');
  await action(page, 'prospector:cancel').tap();
  expect(await page.evaluate(() => window.__game.model.ores.shiny)).toBe(1700);
  await action(page, 'prospector:review').tap();
  await action(page, 'prospector:confirm').tap();
  await expect(panel).toHaveAttribute('data-prospector', 'resting');
  expect(await page.evaluate(() => window.__game.model.ores)).toEqual({
    shiny: 700,
    glowy: 0,
    starry: 1,
  });
  await page.evaluate(() => {
    const { model: m, hud, game } = window.__game;
    m.tick(m.state.prospector.expiresAt);
    hud.updateLive();
    game.loop.wake();
  });
  await expect(panel).toHaveAttribute('data-prospector', 'pass');
  await expect(action(page, 'prospector:review')).toHaveCount(0);
});

test('hut shortcuts open each card, preserve selection and update status on expiry', async ({
  page,
}) => {
  await boot(page);
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const { model: m, hud, game, scene } = window.__game;
    scene.paused = false;
    game.loop.wake();
    m.state.helpers = {
      builder: { level: 1 },
      lab: { level: 1, readyAt: m.clock + 60000 },
      alchemist: { level: 1 },
    };
    m.selected = 1004;
    hud.render();
  });
  const menu = page.locator('[data-building-kind="helperhut"]');
  const shortcut = (role: string) => menu.locator(`[data-hut-role="${role}"]`);
  await expect(shortcut('builder').locator('[data-helper-badge]')).toHaveAttribute(
    'data-helper-badge',
    'ready',
  );
  await expect(shortcut('lab').locator('[data-helper-badge]')).toHaveAttribute(
    'data-helper-badge',
    'cooldown',
  );
  await expect(shortcut('prospector').locator('[data-helper-badge]')).toHaveAttribute(
    'data-helper-badge',
    'gold_pass',
  );
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(menu).toBeVisible();
    const rows = await menu
      .locator('.context-actions button')
      .evaluateAll(
        (controls) =>
          new Set(controls.map((el) => Math.round(el.getBoundingClientRect().top))).size,
      );
    expect(rows).toBe(width < 568 ? 2 : 1);
    for (const role of ['builder', 'lab', 'alchemist', 'prospector']) {
      const control = shortcut(role);
      await expect(control).toBeInViewport({ ratio: 1 });
      const box = (await control.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      const sheet = width <= 700 || height <= 550 ? phone : standard;
      if (role === 'lab') {
        await expect(control.locator('.hut-label')).toHaveText(sheet.helperTimers.labels.resting);
        await expect(control.locator('.hut-time')).toHaveText('1m');
        await page.keyboard.press('Tab');
        await control.focus();
        await expect(control.locator('.action-caption')).toBeVisible();
      }
      const layout = await control.evaluate((el) => {
        const b = el.getBoundingClientRect();
        const label = el.querySelector<HTMLElement>('.action-caption')!;
        const r = label.getBoundingClientRect();
        const mark = el.querySelector<HTMLElement>('[data-helper-badge]')!;
        const badge = mark.getBoundingClientRect();
        return {
          caption: [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top],
          fits: label.scrollWidth <= label.clientWidth + 1 && label.scrollHeight <= label.clientHeight + 1,
          kind: mark.dataset.helperBadge as keyof typeof standard.helperBadges,
          dx: badge.x - b.x, dy: badge.y - b.y,
        };
      });
      const scale = box.width / sheet.cell;
      const source = sheet.helperBadges[layout.kind];
      expect(Math.abs(layout.dx - source.dx * scale)).toBeLessThan(0.06);
      expect(Math.abs(layout.dy - source.dy * scale)).toBeLessThan(0.06);
      for (const [i, edge] of sheet.faces.villager.slots.text.bounds.entries())
        expect(Math.abs(layout.caption[i] - box.width / 2 - edge * scale)).toBeLessThan(0.06);
      expect(layout.fits, `${role} at ${width}`).toBe(true);
      if (role === 'lab') await control.blur();
      await control.tap({ trial: true, timeout: 3000 });
    }
    await page.screenshot({ path: `output/menu-evidence/hut-actions-${width}.png` });
    if (width === 844) {
      const titles = await page.evaluate(() => {
        const { scene, hud } = window.__game;
        hud.positionContext();
        const camera = scene.cameras.main;
        const original = camera.scrollY;
        const read = (dy: number) => {
          camera.scrollY = original + dy / scene.viewZoom;
          scene.drawOverlay(performance.now());
          return scene.selectedNameplateText;
        };
        return [read(0), read(130), read(0)];
      });
      expect(titles).toEqual(['', 'Helper Hut (Level 1)', '']);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const role of ['builder', 'lab', 'alchemist', 'prospector']) {
    await shortcut(role).tap();
    const heading = page.locator(
      role === 'prospector' ? '[data-prospector] h3' : `[data-helper="${role}"] h3`,
    );
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(menu).toBeVisible();
    expect(await page.evaluate(() => window.__game.model.selected)).toBe(1004);
  }
  await page.evaluate(() => {
    const { model: m, hud, game } = window.__game;
    m.state.prospector = { level: 1, readyAt: m.clock + 30000, expiresAt: m.clock + 60000 };
    hud.render();
    game.loop.wake();
  });
  await expect(shortcut('prospector')).toHaveAttribute('data-hut-state', 'resting');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.state.prospector.readyAt);
  });
  await expect(shortcut('prospector')).toHaveAttribute('data-hut-state', 'ready');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.state.prospector.expiresAt);
  });
  await expect(shortcut('prospector')).toHaveAttribute('data-hut-state', 'pass');
  await expect(shortcut('lab')).toHaveAttribute('data-hut-state', 'ready');
});

test('helper reviews preserve choices on cancel and reject a replaced job', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers = { lab: { level: 4 }, alchemist: { level: 1 } };
    m.state.research = { kind: 'archer', end: m.clock + 600000 };
    hud.render();
  });
  const assign = action(page, 'helper-assign:lab.r.archer');
  const dialog = page.locator('[data-panel="helper-review"]');
  const confirm = dialog.locator('[data-action="confirm-helper"]');
  const repeat = dialog.locator('[data-action="helper-review-repeat"]');
  await assign.tap();
  await expect(dialog).toContainText('Assign the Lab Assistant?');
  await expect(dialog).toContainText('2m of work · 8m helper progress');
  await repeat.tap();
  await expect(repeat).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.__game.model.helper('lab').job)).toBeUndefined();
  await page.keyboard.press('Escape');
  await expect(assign).toBeFocused();
  await expect(action(page, 'helper-repeat:lab')).toHaveAttribute('aria-pressed', 'false');
  await assign.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.research = { ...m.state.research };
    hud.updateLive();
  });
  await expect(confirm).toBeDisabled();
  await page.keyboard.press('Escape');
  await assign.tap();
  await repeat.tap();
  async function checkPrompt(name: string) {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(confirm).toBeInViewport({ ratio: 1 });
      await expect(confirm).toBeEnabled();
      expect((await confirm.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await page.screenshot({ path: `output/menu-evidence/helper-${name}-${width}.png` });
    }
  }
  await checkPrompt('assign');
  await confirm.tap();
  await action(page, 'helper-stop:lab').tap();
  await checkPrompt('stop');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.__game.model.helper('lab').job.repeat)).toBe(true);
  await action(page, 'alchemy-convert').tap();
  await checkPrompt('convert');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(1500000);
});

test('resting helper plays only the active clock frames and respects reduced motion', async ({
  page,
}, info) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('helper-clock.png')) requests.push(request.url());
  });
  await boot(page);
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers = { lab: { level: 1, readyAt: m.clock + 60000 } };
    m.selected = 1004;
    hud.render();
  });
  const lab = page.locator('[data-hut-role="lab"]');
  await page.keyboard.press('Tab');
  await lab.focus();
  const clock = lab.locator('.helper-clock');
  const animations = () => clock.evaluate((el) => el.getAnimations({ subtree: true }).length);
  await expect(lab).toHaveAttribute('data-hut-state', 'resting');
  expect(await animations()).toBe(0);
  expect(requests).toHaveLength(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [width, height, sheet] of [[390, 844, phone], [1440, 960, standard]] as const) {
    await page.setViewportSize({ width, height });
    const source = sheet.helperClock;
    await expect.poll(animations).toBe(1);
    await expect.poll(() => requests.some((url) => url.endsWith('/' + source.path))).toBe(true);
    const frames = await clock.evaluate(async (el) => {
      const animation = el.getAnimations({ subtree: true })[0];
      animation.pause();
      await animation.ready;
      const duration = Number(animation.effect!.getTiming().duration);
      const offsets = [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
        animation.currentTime = duration * fraction + 1;
        const style = getComputedStyle(el, '::before');
        return new DOMMatrix(style.transform).m41 / parseFloat(style.width);
      });
      return { duration, offsets };
    });
    expect(frames.duration).toBeCloseTo(source.frames * 1000 / source.fps, 2);
    frames.offsets.forEach((offset, i) => expect(offset).toBeCloseTo(-(i % 4) / 4, 2));
    await lab.screenshot({ path: info.outputPath('clock-' + width + '.png') });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(animations).toBe(0);
  await expect(lab.locator('[data-helper-badge]')).toHaveCSS('background-image', /building-menu/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(animations).toBe(1);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.state.helpers.lab.readyAt);
    hud.render();
  });
  await expect(clock).toHaveCount(0);
  await expect(lab.locator('[data-helper-badge]')).toHaveAttribute('data-helper-badge', 'ready');
});

test('hut timers follow a short job through work, rest and readiness', async ({ page }, info) => {
  await boot(page);
  await page.keyboard.press('Escape');
  const end = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.helpers = {
      lab: { level: 1 },
      builder: { level: 1, readyAt: m.clock + 5999000 },
      alchemist: { level: 1, readyAt: m.clock + 60000 },
    };
    m.state.prospector = { level: 1, readyAt: m.clock + 60000, expiresAt: m.clock + 90000 };
    m.state.research = { kind: 'archer', end: m.clock + 120000 };
    m.assignHelper('lab', m.helperJobs('lab')[0].target);
    m.selected = 1004;
    hud.render();
    return m.state.helpers.lab.readyAt;
  });
  const menu = page.locator('[data-building-kind="helperhut"]');
  const lab = menu.locator('[data-hut-role="lab"]');
  const time = lab.locator('.hut-time');
  await expect(lab).toHaveAttribute('data-hut-state', 'working');
  await expect(time).toHaveText('1m');
  for (const [width, height, sheet] of [
    [390, 844, phone], [320, 568, phone], [568, 320, phone], [1440, 960, standard],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(menu.locator('.hut-time:visible')).toHaveCount(4);
    for (const role of ['lab', 'builder', 'alchemist', 'prospector']) {
      const control = menu.locator(`[data-hut-role="${role}"]`);
      const state = role === 'lab' ? 'working' : 'resting';
      await expect(control.locator('.hut-label')).toHaveText(sheet.helperTimers.labels[state]);
      const actual = await control.evaluate((el) => {
        const b = el.getBoundingClientRect();
        return {
          art: getComputedStyle(el, '::before').backgroundImage,
          width: b.width,
          fields: ['.hut-time', '.hut-label'].map((selector) => {
            const node = el.querySelector<HTMLElement>(selector)!;
            const r = node.getBoundingClientRect();
            return {
              edges: [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top],
              fits: node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1,
            };
          }),
        };
      });
      expect(actual.art).toContain(sheet.helperTimers.path);
      const { working, resting } = sheet.helperTimers.fields;
      const fields = state === 'working'
        ? [working.time_left, working.TID_BOOST_TIME_LEFT]
        : [resting.time, resting.TID_BUTTON_TIMER_AVAILABLE_IN];
      for (const [i, field] of fields.entries()) {
        expect(actual.fields[i].fits, `${width} ${role} ${i}`).toBe(true);
        for (const [j, v] of field.bounds.entries())
          expect(Math.abs(actual.fields[i].edges[j] - actual.width * (0.5 + v / sheet.cell))).toBeLessThan(0.08);
      }
    }
    await menu.screenshot({ path: info.outputPath('hut-' + width + '.png') });
  }
  const box = (await lab.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(lab.locator('.action-caption')).toBeVisible();
  await expect(time).toBeHidden();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(time).toBeVisible();
  const node = await time.elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.clock + 1000);
    hud.updateLive();
  });
  await expect(time).toHaveText('59s');
  expect(await node!.evaluate((el) => el.isConnected)).toBe(true);
  const advance = (at: number) => page.evaluate((at) => {
    const { model: m, hud } = window.__game;
    m.tick(at);
    hud.render();
  }, at);
  await advance(await page.evaluate(() => window.__game.model.clock + 60000));
  await expect(lab).toHaveAttribute('data-hut-state', 'resting');
  await expect(lab.locator('.hut-label')).toHaveText(standard.helperTimers.labels.resting);
  await advance(end!);
  await expect(lab).toHaveAttribute('data-hut-state', 'ready');
  await expect(time).toHaveCount(0);
});
