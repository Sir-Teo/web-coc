import { expect, test, type Page } from '@playwright/test';
import { homeLevels } from '../../src/game/home-expansion';
import { TREASURY_RESOURCES, treasuryCapacity, type Treasury } from '../../src/game/leagues';
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const panel = (page: Page) => page.locator('[data-panel="treasury"]');
const collect = (page: Page) => panel(page).locator('[data-action="treasury-collect"]');
const row = (page: Page, k: string) => panel(page).locator(`[data-treasury="${k}"]`);
async function boot(page: Page) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
  });
}
async function setup(page: Page, th: number, profile = 'partial') {
  return page.evaluate(
    async ({ th, profile }) => {
      const { model: m, hud } = window.__game;
      const { makeBuilding } = await import('/src/game/model.ts');
      m.state.buildings = [
        makeBuilding(1001, 'townhall', 20, 20, th),
        makeBuilding(1002, 'builder', 3, 3),
      ];
      if (!['missing', 'locked', 'missing-retained'].includes(profile)) {
        const castle = makeBuilding(
          1003,
          'clancastle',
          28,
          20,
          Math.max(1, m.maxLevel('clancastle')),
        );
        if (profile === 'constructing') {
          castle.constructing = true;
          castle.upgradeStart = m.clock;
          castle.upgradeEnd = m.clock + 600000;
        }
        if (profile === 'upgrading') castle.upgradeEnd = m.clock + 600000;
        m.state.buildings.push(castle);
      }
      let id = 1030;
      for (const k of ['goldstorage', 'elixirstorage', 'darkstorage'])
        for (let i = 0; i < m.maxCount(k); i++)
          m.state.buildings.push(makeBuilding(id++, k, 4 + i * 4, 28, m.maxLevel(k)));
      m.state.nextId = id;
      m.state.obstacles = [];
      m.state.decorations = [];
      m.state.king = undefined;
      m.state.heroes = {};
      m.state.heroLineup = [];
      m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
      m.state.starBonus = { stars: 0, readyAt: 0 };
      m.state.treasury = { gold: 0, elixir: 0, dark: 0 };
      const cap = m.treasuryCapacity;
      for (const k of ['gold', 'elixir', 'dark']) {
        m.state[k] = 0;
        if (
          profile === 'partial' ||
          profile === 'blocked' ||
          profile === 'exact' ||
          profile === 'upgrading'
        ) {
          m.state.treasury[k] = cap[k];
          m.state[k] =
            profile === 'blocked'
              ? m.resourceCap(k)
              : profile === 'partial'
                ? Math.max(0, m.resourceCap(k) - Math.floor(cap[k] / 3))
                : 0;
        }
      }
      if (profile === 'missing-retained')
        m.state.treasury = { gold: 12345, elixir: 23456, dark: 345 };
      m.selected = 1003;
      hud.treasuryReceipt = undefined;
      hud.show('treasury');
      hud.render();
      hud.toast('');
      return {
        cap,
        storage: { gold: m.state.gold, elixir: m.state.elixir, dark: m.state.dark },
        stats: m.state.stats.collected ?? 0,
        wealth: m.state.achievements?.counts.war_loot ?? 0,
      };
    },
    { th, profile },
  );
}
const bank = (page: Page) =>
  page.evaluate(() => {
    const m = window.__game.model;
    return {
      treasury: { ...m.treasury },
      storage: { gold: m.state.gold, elixir: m.state.elixir, dark: m.state.dark },
      stats: m.state.stats.collected ?? 0,
      wealth: m.state.achievements?.counts.war_loot ?? 0,
    };
  });

test('Treasury all playable Town Hall caps, previews and actual partial receipts', async ({
  page,
}) => {
  test.setTimeout(180000);
  await boot(page);
  for (let th = 1; th <= homeLevels.townhall.level; th++) {
    const before = await setup(page, th);
    expect(before.cap).toEqual(treasuryCapacity(th));
    await expect(panel(page).locator('[data-collection-state]')).toHaveAttribute(
      'data-collection-state',
      'partial',
    );
    const quote = await page.evaluate(async () => {
      const { treasuryView } = await import('/src/ui/treasury-view.ts');
      return treasuryView(window.__game.model).rows;
    });
    for (const q of quote) {
      const r = row(page, q.kind);
      if (!q.visible) {
        await expect(r).toHaveCount(0);
        continue;
      }
      await expect(r.locator('[data-treasury-balance]')).toHaveText(
        `${q.held.toLocaleString('en-US')} / ${q.capacity.toLocaleString('en-US')}`,
      );
      await expect(r.locator('[data-treasury-move]')).toHaveText(q.move.toLocaleString('en-US'));
      await expect(r.locator('[data-treasury-remain]')).toHaveText(
        q.remain.toLocaleString('en-US'),
      );
      await expect(r.locator('[data-treasury-bar]')).toHaveAttribute(
        'aria-valuenow',
        String(q.capacity),
      );
    }
    await expect(collect(page)).toBeEnabled();
    await collect(page).tap();
    const after = await bank(page);
    let total = 0;
    for (const q of quote) {
      expect(after.treasury[q.kind]).toBe(q.remain);
      expect(after.storage[q.kind] - before.storage[q.kind]).toBe(q.move);
      total += q.move;
      if (q.held > 0)
        await expect(panel(page).locator(`[data-receipt-moved="${q.kind}"]`)).toHaveText(
          q.move.toLocaleString('en-US'),
        );
    }
    expect(after.stats).toBe(before.stats + total);
    expect(after.wealth).toBe(before.wealth + quote[0].move);
    await expect(panel(page).locator('#treasury-receipt-heading')).toBeFocused();
    await expect(collect(page)).toBeDisabled();
    await expect(panel(page).locator('[data-collection-state]')).toHaveAttribute(
      'data-collection-state',
      'blocked',
    );
  }
});

test('Treasury live storage room, empty, full, retained surplus and whole-unit transfer', async ({
  page,
}) => {
  await boot(page);
  await setup(page, 18, 'blocked');
  await expect(collect(page)).toBeDisabled();
  await expect(panel(page).locator('[data-treasury-collection-note]')).toContainText(
    'None of the banked loot fits',
  );
  const old = await collect(page).elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = m.resourceCap('gold') - 12345;
    hud.updateLive();
  });
  await expect(collect(page)).toBeEnabled();
  expect(await old.evaluate((el) => el.isConnected)).toBe(true);
  await expect(row(page, 'gold').locator('[data-treasury-move]')).toHaveText('12,345');
  await collect(page).tap();
  await expect(panel(page).locator('[data-receipt-moved="gold"]')).toHaveText('12,345');
  await expect(collect(page)).toBeDisabled();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = m.state.elixir = m.state.dark = 0;
    hud.updateLive();
  });
  await expect(collect(page)).toBeEnabled();
  await collect(page).tap();
  expect((await bank(page)).treasury).toEqual({ gold: 0, elixir: 0, dark: 0 });
  await expect(panel(page).locator('[data-treasury-collection-note]')).toContainText('empty');
  await expect(collect(page)).toBeDisabled();
  await setup(page, 6, 'empty');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.treasury = { gold: m.treasuryCapacity.gold + 100, elixir: 0, dark: 123 };
    hud.render();
  });
  await expect(row(page, 'gold')).toContainText('100 above current Treasury capacity');
  await expect(row(page, 'dark')).toContainText('123 / 0');
  await expect(row(page, 'dark').locator('[data-treasury-bar]')).toHaveCount(0);
  await expect(row(page, 'dark').locator('[data-treasury-remain]')).toHaveText('123');
  await setup(page, 18, 'empty');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.treasury = { gold: 10, elixir: 0, dark: 0 };
    m.state.gold = m.resourceCap('gold') - 0.5;
    hud.render();
  });
  await expect(collect(page)).toBeDisabled();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = m.resourceCap('gold') - 1.5;
    hud.updateLive();
  });
  await expect(row(page, 'gold').locator('[data-treasury-move]')).toHaveText('1');
  await collect(page).tap();
  expect((await bank(page)).treasury.gold).toBe(9);
});

test('Treasury boosted Star Bonus preview, payout through Achievements and return', async ({
  page,
}) => {
  await boot(page);
  await setup(page, 18, 'empty');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const cap = m.treasuryCapacity;
    m.state.treasury = { gold: cap.gold - 1234, elixir: cap.elixir - 2345, dark: cap.dark - 12 };
    m.state.starBonus = { stars: 5, readyAt: 0, boostUntil: m.clock + 3600000 };
    hud.render();
  });
  await expect(panel(page).locator('[data-treasury-boost]')).toBeVisible();
  await expect(panel(page).locator('[data-treasury-bonus-status]')).toContainText(
    'Ready to collect',
  );
  const quote = await page.evaluate(async () => {
    const { treasuryView } = await import('/src/ui/treasury-view.ts');
    return treasuryView(window.__game.model).rows;
  });
  for (const q of quote) {
    const b = panel(page).locator(`[data-treasury-bonus-resource="${q.kind}"]`);
    await expect(b.locator('[data-bonus-fit]')).toHaveText(q.bonusFit.toLocaleString('en-US'));
    await expect(b.locator('[data-bonus-lost]')).toHaveText(q.bonusLost.toLocaleString('en-US'));
  }
  const before = await bank(page);
  await panel(page).locator('[data-action="treasury-bonus"]').tap();
  const bonus = page.locator('[data-panel="achievements"] .star-bonus [data-action="star-bonus"]');
  await expect(bonus).toBeFocused();
  await bonus.tap();
  await page.locator('[data-panel="achievements"] [data-action="panel-back"]').tap();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator('[data-action="treasury-bonus"]')).toBeFocused();
  const after = await bank(page);
  for (const q of quote) expect(after.treasury[q.kind] - before.treasury[q.kind]).toBe(q.bonusFit);
  expect(after.storage).toEqual(before.storage);
  const timer = panel(page).locator('[data-treasury-boost-time]');
  const old = await timer.textContent();
  const handle = await timer.elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.clock += 60000;
    m.state.lastTick = m.clock;
    hud.updateLive();
  });
  expect(await timer.textContent()).not.toBe(old);
  expect(await handle.evaluate((el) => el.isConnected)).toBe(true);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.clock = m.starBonus.boostUntil;
    m.state.lastTick = m.clock;
    hud.updateLive();
  });
  await expect(panel(page).locator('[data-treasury-boost]')).toBeHidden();
  const ordinary = await page.evaluate(() => window.__game.model.starBonusPayout);
  await expect(
    panel(page).locator('[data-treasury-bonus-resource="gold"] [data-bonus-reward]'),
  ).toHaveText(ordinary.gold.toLocaleString('en-US'));
});

test('Treasury facility and storage routes, castle upgrade and compact controls', async ({
  page,
}) => {
  await boot(page);
  await setup(page, 1, 'locked');
  await expect(collect(page)).toBeDisabled();
  await panel(page).locator('[data-action="progression"]').tap();
  await expect(page.locator('[data-panel="progression"]')).toBeVisible();
  await page.locator('[data-panel="progression"] [data-action="panel-back"]').tap();
  await expect(panel(page).locator('[data-action="progression"]')).toBeFocused();
  await setup(page, 18, 'missing-retained');
  await expect(panel(page)).toContainText('Previously banked resources remain saved');
  await expect(collect(page)).toBeDisabled();
  await panel(page).locator('[data-action="find-building"]').tap();
  await expect(page.locator('[data-action="build:clancastle"]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-drawer="shop"]')).toBeVisible();
  await page.locator('[data-action="build:clancastle"]').tap();
  const repair = page.locator('[data-panel="castle-repair"]');
  await expect(repair.locator('[data-action="castle-place"]')).toBeVisible();
  await repair.locator('[data-action="close"]').tap();
  await expect(page.locator('[data-action="build:clancastle"]')).toBeInViewport();
  await page.locator('[data-action="close-drawer"]').tap();
  await setup(page, 18, 'constructing');
  await expect(panel(page)).toContainText('Clan Castle under construction');
  await expect(collect(page)).toBeDisabled();
  await panel(page).locator('[data-action="select-building:1003"]').tap();
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(1003);
  await setup(page, 18, 'upgrading');
  await expect(collect(page)).toBeEnabled();
  await expect(panel(page).locator('.treasury-summary')).toContainText('Upgrading');
  await collect(page).tap();
  await panel(page).locator('[data-action="treasury-storage"]').tap();
  await expect(page.locator('[data-panel="buildings"] #building-search')).toHaveValue('Storage');
  await page.locator('[data-panel="buildings"] [data-action="panel-back"]').tap();
  await expect(panel(page).locator('[data-action="treasury-storage"]')).toBeFocused();
  await expect(panel(page).locator('.treasury-receipt')).toBeVisible();
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [700, 390],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(() => {
      const panel = document.querySelector('[data-panel="treasury"]');
      const body = panel.querySelector('.modal-body');
      return {
        overflow: body.scrollWidth > body.clientWidth + 1,
        issues: Array.from(panel.querySelectorAll('button'))
          .map((el) => {
            el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            const r = el.getBoundingClientRect(),
              p = panel.getBoundingClientRect();
            return {
              action: el.dataset.action,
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
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(panel(page)).toHaveCount(0);
});

test('Treasury tabs, resource details and collection remain usable across screen sizes', async ({
  page,
}) => {
  await boot(page);
  await setup(page, 18);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.treasury = { gold: 4300000, elixir: 2345678, dark: 31234 };
    hud.updateLive();
  });
  const before = await bank(page);
  for (const [width, height] of [
    [960, 600],
    [390, 844],
    [320, 480],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const tabs = page.locator('.treasury-tabs');
    await expect(tabs.locator('[aria-current]')).toHaveText('Resources');
    await expect(collect(page)).toBeInViewport({ ratio: 1 });
    await expect(row(page, 'gold').locator('summary')).toBeInViewport({ ratio: 1 });
    expect(
      await panel(page)
        .locator('.treasury-body')
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `output/menu-evidence/treasury-19/resources-${width}.png` });
    await expect(panel(page).locator('.treasury-summary')).not.toBeInViewport();
    await panel(page).locator('[data-action="treasury-details"]').tap();
    await expect(panel(page).locator('[data-action="treasury-storage"]')).toBeInViewport();
    await panel(page)
      .locator('.treasury-body')
      .evaluate((el) => (el.scrollTop = 0));
    await tabs.getByText('Magic Items').tap();
    await expect(tabs.locator('[aria-current]')).toHaveText('Magic Items');
    await expect(page.locator('.inventory-tray')).toBeVisible();
    await page.screenshot({ path: `output/menu-evidence/treasury-19/items-${width}.png` });
    await tabs.getByText('Resources').tap();
    await expect(panel(page).locator('[data-action="panel-back"]')).toHaveCount(0);
  }
  expect(await bank(page)).toEqual(before);
  const gold = row(page, 'gold');
  await gold.locator('summary').tap();
  await expect(gold.locator('[data-treasury-move]')).toBeVisible();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = m.resourceCap('gold') - 12000;
    hud.updateLive();
  });
  await expect(gold.locator('[data-treasury-move]')).toHaveText('12,000');
  await expect(gold.locator('[data-treasury-remain]')).toHaveText('4,288,000');
  await collect(page).tap();
  await page.locator('.treasury-tabs').getByText('Magic Items').tap();
  await page.locator('.treasury-tabs').getByText('Resources').tap();
  await expect(panel(page).locator('[data-receipt-moved="gold"]')).toHaveText('12,000');
  expect((await bank(page)).treasury.gold).toBe(4288000);
});

test('Treasury chest follows both APK clocks and meters stay live without replacing the art', async ({
  page,
}, info) => {
  await boot(page);
  await setup(page, 18);
  const art = panel(page).locator('.treasury-illustration');
  const tracks = () =>
    art.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .map((animation) => Number(animation.effect!.getTiming().duration)),
    );
  expect(await tracks()).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(async () => (await tracks()).length).toBe(6);
  const durations = await tracks();
  for (const [i, duration] of durations.entries())
    expect(duration).toBeCloseTo(((i < 2 ? 194 : 193) * 1000) / 60, 2);
  const handle = await art.elementHandle();
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    const caps = model.treasuryCapacity;
    model.state.treasury = { gold: caps.gold / 2, elixir: caps.elixir, dark: 0 };
    hud.updateLive();
  });
  expect(await handle!.evaluate((el) => el.isConnected)).toBe(true);
  for (const [kind, ratio] of [
    ['gold', 0.5],
    ['elixir', 1],
    ['dark', 0],
  ] as const) {
    const bar = row(page, kind).locator('[data-treasury-bar]');
    await expect
      .poll(() =>
        bar.evaluate(
          (el) =>
            el.querySelector('i')!.getBoundingClientRect().width / el.getBoundingClientRect().width,
        ),
      )
      .toBeCloseTo(ratio, 2);
  }
  expect(
    await panel(page).evaluate((el) => {
      const { hud } = window.__game;
      hud.updateLive();
      const observer = new MutationObserver(() => {});
      observer.observe(el, {
        subtree: true,
        attributes: true,
        childList: true,
        characterData: true,
      });
      hud.updateLive();
      const writes = observer.takeRecords().length;
      observer.disconnect();
      return writes;
    }),
  ).toBe(0);
  await art.evaluate((el) => {
    for (const track of el.getAnimations({ subtree: true })) {
      track.pause();
      track.currentTime = (96 * 1000) / 60;
    }
  });
  for (const [width, height] of [
    [960, 600],
    [390, 844],
    [568, 320],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(collect(page)).toBeInViewport({ ratio: 1 });
    expect(
      await panel(page)
        .locator('.treasury-body')
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    await page.screenshot({
      path: info.outputPath('chest-' + width + '.png'),
      animations: 'allow',
    });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(tracks).toEqual([]);
});
