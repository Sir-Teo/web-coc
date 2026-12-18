import { expect, test, type Page } from '@playwright/test';
import inventory from '../../reference/hud/inventory-19.json' with { type: 'json' };
import { MAGIC_ITEMS, MAGIC_ITEM_KINDS } from '../../src/game/magic-items';

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const card = (page: Page, kind: string) =>
  page.locator(`[data-panel="magic-items"] [data-item="${kind}"]`);
const ctl = (page: Page, kind: string, action: string) =>
  card(page, kind).locator(`[data-action="${action}"]`);
const panel = (page: Page) => page.locator('[data-panel="magic-items"]');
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
    m.state.buildings = [
      makeBuilding(1001, 'townhall', 20, 20, 18),
      makeBuilding(1002, 'builder', 3, 3),
      makeBuilding(1003, 'builder', 6, 3),
    ];
    let id = 1030;
    for (const k of [
      'laboratory',
      'herohall',
      'pethouse',
      'barracks',
      'darkbarracks',
      'spellfactory',
      'darkspellfactory',
      'workshop',
    ])
      m.state.buildings.push(makeBuilding(id++, k, 4 + (id % 6) * 4, 12, m.maxLevel(k)));
    for (const k of ['goldstorage', 'elixirstorage', 'darkstorage'])
      for (let i = 0; i < m.maxCount(k); i++)
        m.state.buildings.push(makeBuilding(id++, k, 4 + i * 4, 28, m.maxLevel(k)));
    m.state.nextId = id;
    m.state.king = { level: 20 };
    m.state.heroes = { queen: { level: 15 } };
    m.state.heroLineup = ['king', 'queen'];
    m.state.pets = { levels: { lassi: 1 }, assigned: {} };
    m.state.magicItems = {};
    m.state.boosts = {};
    m.state.superBoosts = {};
    m.state.troopLevels = {};
    m.state.spellLevels = {};
    delete m.state.research;
    m.state.gems = 0;
    m.state.gold = m.state.elixir = m.state.dark = 0;
    m.selected = 1001;
    hud.show('magic-items');
    hud.render();
    hud.toast('');
  });
}
async function jump(page: Page, kind: string) {
  await panel(page).locator(`[data-action="item-view:${kind}"]`).tap();
  await expect(card(page, kind).locator('h3')).toBeFocused();
}

async function confirmItem(page: Page) {
  await expect(panel(page).locator('.inventory-cancel')).toBeFocused();
  await panel(page).locator('[data-action="item-confirm"]').tap();
}

test('every item jump and all 21 sale actions, legacy surplus and Magic Snack', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { MAGIC_ITEM_KINDS } = await import('/src/game/magic-items.ts');
    m.state.magicItems = Object.fromEntries(MAGIC_ITEM_KINDS.map((k) => [k, 1]));
    m.state.magicItems['wall-ring'] = 99;
    hud.render();
  });
  await expect(panel(page).locator('.inventory-tile')).toHaveCount(MAGIC_ITEM_KINDS.length);
  for (const kind of MAGIC_ITEM_KINDS) {
    await jump(page, kind);
    const d = MAGIC_ITEMS[kind];
    const sell = ctl(page, kind, `item-sell:${kind}`);
    if (!d.gemValue) {
      await expect(sell).toHaveCount(0);
      await expect(
        ctl(page, kind, kind === 'mighty-morsel' ? 'morsel-review' : `snack-use:${kind}`),
      ).toBeEnabled();
      continue;
    }
    const before = await page.evaluate(
      (kind) => ({
        count: window.__game.model.magicItemCount(kind),
        gems: window.__game.model.state.gems,
      }),
      kind,
    );
    await expect(sell).toContainText(d.gemValue.toLocaleString('en-US'));
    if (kind === 'wall-ring') await expect(card(page, kind)).toContainText('Legacy surplus');
    await sell.tap();
    await expect(panel(page).locator('.inventory-exchange')).toContainText(String(d.gemValue));
    expect(await page.evaluate((k) => window.__game.model.magicItemCount(k), kind)).toBe(
      before.count,
    );
    await confirmItem(page);
    expect(
      await page.evaluate(
        (kind) => ({
          count: window.__game.model.magicItemCount(kind),
          gems: window.__game.model.state.gems,
        }),
        kind,
      ),
    ).toEqual({ count: before.count - 1, gems: before.gems + d.gemValue });
    if (before.count === 1) {
      await expect(card(page, kind)).toHaveClass(/empty/);
      await expect(card(page, kind).locator('h3')).toBeFocused();
    } else await expect(sell).toBeFocused();
  }
  // All ten consumables are unsellable. The surplus stack retains 98 Wall Rings.
  await expect(panel(page).locator('[data-inventory-owned]')).toHaveText('11');
  await expect(panel(page).locator('[data-inventory-held]')).toHaveText('108');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(() => {
      const panel = document.querySelector('[data-panel="magic-items"]');
      const body = panel.querySelector('.modal-body');
      return {
        overflow: body.scrollWidth > body.clientWidth + 1,
        issues: Array.from(panel.querySelectorAll('button,select'))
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
  await panel(page).locator('[data-action="trader"]').tap();
  await expect(page.locator('[data-panel="trader"]')).toBeVisible();
  await page.locator('[data-panel="trader"] [data-action="panel-back"]').tap();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator('[data-action="trader"]')).toBeFocused();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(panel(page)).toHaveCount(0);
});

test('all Rune previews, full and no-storage blockers, live fill and focus', async ({ page }) => {
  await boot(page);
  for (const kind of MAGIC_ITEM_KINDS.filter((k) => 'fill' in MAGIC_ITEMS[k].effect)) {
    const effect = MAGIC_ITEMS[kind].effect as { fill: string };
    const r = effect.fill;
    await page.evaluate(
      ({ kind, r }) => {
        const { model: m, hud } = window.__game;
        m.state.magicItems[kind] = 1;
        m.state[r] = m.resourceCap(r);
        hud.render();
      },
      { kind, r },
    );
    await jump(page, kind);
    const use = ctl(page, kind, `item-rune:${kind}`);
    await expect(use).toBeDisabled();
    await expect(card(page, kind)).toContainText('Storage is already full');
    const handle = await use.elementHandle();
    const quote = await page.evaluate((r) => {
      const { model: m, hud } = window.__game;
      const cap = m.resourceCap(r);
      m.state[r] = cap - 12345;
      hud.updateLive();
      return cap;
    }, r);
    expect(await handle.evaluate((el) => el.isConnected)).toBe(true);
    await expect(use).toBeEnabled();
    await expect(card(page, kind)).toContainText('12,345');
    await use.tap();
    await confirmItem(page);
    expect(await page.evaluate((r) => window.__game.model.state[r], r)).toBe(quote);
    await expect(card(page, kind).locator('h3')).toBeFocused();
    await expect(use).toHaveCount(0);
  }
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall.level = 1;
    m.state.buildings = m.state.buildings.filter((b) => b.kind !== 'darkstorage');
    m.state.dark = 0;
    m.state.magicItems['rune-of-dark-elixir'] = 1;
    hud.render();
  });
  await jump(page, 'rune-of-dark-elixir');
  await expect(ctl(page, 'rune-of-dark-elixir', 'item-rune:rune-of-dark-elixir')).toBeDisabled();
  await expect(card(page, 'rune-of-dark-elixir')).toContainText('Build storage');
});

test('all six timed potions activate, extend, tick live and preserve empty active cards', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  for (const kind of MAGIC_ITEM_KINDS.filter((k) => 'boost' in MAGIC_ITEMS[k].effect)) {
    const effect = MAGIC_ITEMS[kind].effect as { boost: string; seconds: number };
    await page.evaluate((kind) => {
      const { model: m, hud } = window.__game;
      m.state.magicItems[kind] = 2;
      hud.render();
    }, kind);
    await jump(page, kind);
    const use = ctl(page, kind, `item-potion:${kind}`);
    await expect(use).toHaveText('Use');
    await use.tap();
    await confirmItem(page);
    await expect(use).toHaveText('Extend');
    await expect(use).toBeFocused();
    expect(await page.evaluate((k) => window.__game.model.boostLeft(k), effect.boost)).toBe(
      effect.seconds,
    );
    await use.tap();
    await confirmItem(page);
    await expect(use).toHaveCount(0);
    await expect(card(page, kind)).toContainText('active boost continues');
    expect(await page.evaluate((k) => window.__game.model.boostLeft(k), effect.boost)).toBe(
      effect.seconds * 2,
    );
    await expect(card(page, kind).locator('h3')).toBeFocused();
  }
  await expect(panel(page).locator('[data-inventory-active]')).toHaveText('6');
  await jump(page, 'builder-potion');
  const timer = card(page, 'builder-potion').locator('[data-item-boost-left]');
  const old = await timer.textContent();
  const handle = await timer.elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.clock += 60000;
    hud.updateLive();
  });
  expect(await handle.evaluate((el) => el.isConnected)).toBe(true);
  expect(await timer.textContent()).not.toBe(old);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { TROOP_KEYS, SPELL_KEYS } = await import('/src/game/data.ts');
    m.state.boosts = {};
    for (const k of TROOP_KEYS) m.state.troopLevels[k] = m.townHallTroopLevel(k);
    for (const k of SPELL_KEYS) m.state.spellLevels[k] = m.townHallSpellLevel(k);
    m.state.king = undefined;
    m.state.heroes = {};
    m.state.heroLineup = [];
    m.state.pets = { levels: {}, assigned: {} };
    m.state.magicItems['power-potion'] = 1;
    m.state.magicItems['hero-potion'] = 1;
    hud.render();
  });
  await jump(page, 'power-potion');
  await expect(ctl(page, 'power-potion', 'item-potion:power-potion')).toBeDisabled();
  await expect(card(page, 'power-potion')).toContainText('Town Hall maximum');
  await jump(page, 'hero-potion');
  await expect(ctl(page, 'hero-potion', 'item-potion:hero-potion')).toBeDisabled();
  await expect(card(page, 'hero-potion')).toContainText('no hero');
});

test('Book targets, specific priority, fallback, stale selection and all job types', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.state.magicItems = {
      'book-of-building': 8,
      'book-of-fighting': 1,
      'book-of-spells': 1,
      'book-of-heroes': 3,
      'book-of-everything': 1,
    };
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
    m.state.king.upgradeStart = m.clock;
    m.state.king.upgradeEnd = m.clock + 3600000;
    m.state.heroes.queen.upgradeStart = m.clock;
    m.state.heroes.queen.upgradeEnd = m.clock + 3600000;
    m.state.pets.research = { kind: 'lassi', start: m.clock, end: m.clock + 3600000 };
    m.state.research = { kind: 'archer', end: m.clock + 3600000 };
    hud.render();
  });
  await jump(page, 'book-of-building');
  const buildings = card(page, 'book-of-building');
  await expect(buildings.locator('[data-item-book-key]')).toHaveCount(8);
  await expect(buildings).toContainText('Tile 3, 8');
  await expect(buildings).toContainText('Tile 8, 8');
  await expect(buildings).toContainText('Hot Candle');
  await jump(page, 'book-of-everything');
  await expect(card(page, 'book-of-everything')).toContainText('specific Book available first');
  await jump(page, 'book-of-building');
  for (let id = 1101; id <= 1108; id++) {
    await ctl(page, 'book-of-building', `book-building:${id}`).tap();
    await confirmItem(page);
    expect(
      await page.evaluate(
        (id) => window.__game.model.state.buildings.find((b) => b.id === id).upgradeEnd,
        id,
      ),
    ).toBeUndefined();
  }
  await jump(page, 'book-of-fighting');
  await expect(card(page, 'book-of-fighting')).toContainText('Archer');
  await ctl(page, 'book-of-fighting', 'book-research').tap();
  await confirmItem(page);
  expect(await page.evaluate(() => window.__game.model.state.research)).toBeUndefined();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.research = { kind: 'lightning', end: m.clock + 3600000 };
    hud.render();
  });
  await jump(page, 'book-of-spells');
  await expect(card(page, 'book-of-spells')).toContainText('Lightning');
  await ctl(page, 'book-of-spells', 'book-research').tap();
  await confirmItem(page);
  await jump(page, 'book-of-heroes');
  for (const target of ['book-hero:king', 'book-hero:queen', 'book-pet']) {
    await ctl(page, 'book-of-heroes', target).tap();
    await confirmItem(page);
  }
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.research = { kind: 'archer', end: m.clock + 3600000 };
    hud.render();
  });
  await jump(page, 'book-of-everything');
  await expect(card(page, 'book-of-everything')).toContainText('Archer');
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.research = { kind: 'lightning', end: m.clock + 3600000 };
    document
      .querySelector('[data-item="book-of-everything"] [data-action="book-research"]')
      .click();
  });
  expect(await page.evaluate(() => window.__game.model.magicItemCount('book-of-everything'))).toBe(
    1,
  );
  await expect(card(page, 'book-of-everything')).toContainText('Lightning');
  await ctl(page, 'book-of-everything', 'book-research').tap();
  await confirmItem(page);
  expect(await page.evaluate(() => window.__game.model.magicItemCount('book-of-everything'))).toBe(
    0,
  );
});

test('all contextual item routes and return controls', async ({ page }) => {
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { MAGIC_ITEM_KINDS } = await import('/src/game/magic-items.ts');
    m.state.magicItems = Object.fromEntries(MAGIC_ITEM_KINDS.map((k) => [k, 1]));
    hud.render();
  });
  for (const [kind, action, destination] of [
    ['hammer-of-building', 'buildings', 'buildings'],
    ['hammer-of-fighting', 'research', 'research'],
    ['hammer-of-spells', 'item-route:spells', 'research'],
    ['hammer-of-heroes', 'heroes', 'heroes'],
    ['hammer-of-heroes', 'pets', 'pets'],
    ['wall-ring', 'item-route:wall', 'buildings'],
  ]) {
    await jump(page, kind);
    const link = ctl(page, kind, action);
    await link.tap();
    const dest = page.locator(`[data-panel="${destination}"]`);
    await expect(dest).toBeVisible();
    if (kind === 'wall-ring') await expect(dest.locator('#building-search')).toHaveValue('Wall');
    if (kind === 'hammer-of-spells')
      await expect(dest.locator('#research-family')).toHaveValue('spells');
    await dest.locator('[data-action="panel-back"]').tap();
    await expect(panel(page)).toBeVisible();
    await expect(link).toBeFocused();
  }
  await jump(page, 'super-potion');
  await ctl(page, 'super-potion', 'item-route:super').tap();
  await expect(page.locator('[data-drawer="army"]')).toBeVisible();
  expect(await page.evaluate(() => window.__game.hud.armyFilter.family)).toBe('super');
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(panel(page)).toBeVisible();
  await expect(ctl(page, 'super-potion', 'item-route:super')).toBeFocused();
  await jump(page, 'shovel-of-obstacles');
  const locate = card(page, 'shovel-of-obstacles').locator('[data-action^="item-obstacle:"]');
  const id = Number((await locate.getAttribute('data-action')).split(':')[1]);
  await locate.tap();
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(-id);
  await expect(page.locator(`[data-action="obstacle-shovel:${id}"]`)).toBeVisible();
});

async function checkReview(page: Page, sale: boolean) {
  const { reviewBounds: bounds, slots } = inventory;
  const { button, no_button, Text } = slots.pop_up_use_magic_item;
  const [left, top, right, bottom] = bounds.review;
  const popup = panel(page);
  const frame = (await popup.boundingBox())!;
  const controls: [string, number[], { x: number; y: number }?][] = [
    ['.inventory-confirm', bounds.confirm, button],
    ['.inventory-cancel', bounds.cancel, no_button],
  ];
  if (sale) {
    controls.push(
      ['.inventory-exchange .inventory-icon', slots.pop_up_sell_to_gems.icon.bounds],
      ['.inventory-exchange b', slots.pop_up_sell_to_gems.amount.bounds],
      ['.inventory-exchange > img:nth-child(2)', bounds.arrow],
      ['.inventory-exchange > img:nth-child(3)', bounds.gems],
    );
  } else controls.push(['.inventory-question', Text.bounds]);
  for (const [selector, [l, t, r, b], origin = { x: 0, y: 0 }] of controls) {
    const box = (await popup.locator(selector).boundingBox())!;
    const dx = frame.width / (right - left),
      dy = frame.height / (bottom - top);
    expect(box.x - frame.x, selector).toBeCloseTo((l + origin.x - left) * dx, 0);
    expect(box.y - frame.y, selector).toBeCloseTo((t + origin.y - top) * dy, 0);
    expect(box.width, selector).toBeCloseTo((r - l) * dx, 0);
    expect(box.height, selector).toBeCloseTo((b - t) * dy, 0);
  }
}

test('APK inventory grid, sale dismissal and stale Rune receipt', async ({ page }) => {
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { MAGIC_ITEM_KINDS } = await import('/src/game/magic-items.ts');
    MAGIC_ITEM_KINDS.forEach((kind, i) => {
      if (i % 4 !== 1 || kind.startsWith('rune') || kind === 'mighty-morsel')
        m.addMagicItem(kind, 1);
    });
    m.state.gold = m.resourceCap('gold') - 100;
    hud.render();
  });
  const dir = 'output/menu-evidence/inventory-19';
  const dialog = panel(page);
  for (const [width, height] of [
    [1440, 810],
    [390, 844],
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const issues = await dialog.locator('.inventory-tray').evaluate((tray) => {
      const errors: string[] = [];
      for (const tile of tray.querySelectorAll('button')) {
        tile.scrollIntoView({ block: 'nearest' });
        const r = tile.getBoundingClientRect();
        if (
          r.width < 44 ||
          r.height < 44 ||
          !tile.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
          errors.push(tile.title);
      }
      return errors;
    });
    expect(issues).toEqual([]);
    await jump(page, 'rune-of-gold');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({ path: `${dir}/items-${width}.png` });
    await expect(dialog.locator('.inventory-card')).toHaveCount(1);
    await expect(dialog.locator('.inventory-tile')).toHaveCount(MAGIC_ITEM_KINDS.length);
    await ctl(page, 'rune-of-gold', 'item-sell:rune-of-gold').tap();
    await checkReview(page, true);
    await dialog.locator('.inventory-exchange img').evaluateAll(async (images) => {
      await Promise.all(images.map((image) => (image as HTMLImageElement).decode()));
    });
    await page.screenshot({ path: `${dir}/sell-${width}.png` });
    await expect(dialog.locator('.inventory-confirm')).toBeInViewport({ ratio: 1 });
    await dialog.locator('[data-action="item-cancel"]').tap();
    await expect(ctl(page, 'rune-of-gold', 'item-sell:rune-of-gold')).toBeFocused();
    await ctl(page, 'rune-of-gold', 'item-rune:rune-of-gold').tap();
    await expect(dialog).toContainText('almost full');
    await checkReview(page, false);
    await page.screenshot({ path: `${dir}/fill-${width}.png` });
    await page.keyboard.press('Escape');
    await expect(ctl(page, 'rune-of-gold', 'item-rune:rune-of-gold')).toBeFocused();
  }
  await ctl(page, 'rune-of-gold', 'item-rune:rune-of-gold').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold += 1;
    hud.updateLive();
  });
  await expect(dialog.locator('.inventory-confirm')).toBeDisabled();
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(card(page, 'rune-of-gold')).toContainText('99 Gold');
  expect(await page.evaluate(() => window.__game.model.magicItemCount('rune-of-gold'))).toBe(1);
});

test('switching items retains the tray and keeps Use and Sell fully reachable', async ({
  page,
}, info) => {
  await boot(page);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.addMagicItem('rune-of-gold', 1);
    model.addMagicItem('builder-potion', 2);
    hud.render();
  });
  const tray = panel(page).locator('.inventory-tray');
  const original = await tray.elementHandle();
  for (const [width, height] of [
    [568, 320],
    [320, 480],
    [390, 844],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    for (const kind of ['builder-potion', 'rune-of-gold']) {
      await jump(page, kind);
      expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
      await expect(tray.locator('[aria-pressed="true"]')).toHaveAttribute(
        'data-action',
        'item-view:' + kind,
      );
      const actions = card(page, kind).locator('.inventory-dual button');
      await expect(actions).toHaveCount(2);
      for (const button of await actions.all()) {
        await expect(button).toBeInViewport({ ratio: 1 });
        expect(
          await button.evaluate((el) => {
            const rect = el.getBoundingClientRect();
            return (
              rect.height >= 44 &&
              [rect.top + 2, rect.bottom - 2].every((y) =>
                el.contains(document.elementFromPoint(rect.x + rect.width / 2, y)),
              )
            );
          }),
        ).toBe(true);
      }
      if (width === 390 && kind === 'rune-of-gold') {
        await page.evaluate(() =>
          window.__game.hud.toast('Greedy Raven is ready at the Pet House!'),
        );
        const toast = page.locator('#toast.show');
        await expect(toast).toBeVisible();
        await expect
          .poll(async () => {
            const notice = await toast.boundingBox();
            const frame = await panel(page).boundingBox();
            return notice!.y + notice!.height <= frame!.y || notice!.y >= frame!.y + frame!.height;
          })
          .toBe(true);
      }
      await page.screenshot({ path: info.outputPath(kind + '-' + width + '.png') });
      expect(
        await card(page, kind).evaluate((el) => {
          const { hud } = window.__game;
          hud.updateLive();
          const observer = new MutationObserver(() => {});
          observer.observe(el, {
            attributes: true,
            subtree: true,
            childList: true,
            characterData: true,
          });
          hud.updateLive();
          const writes = observer.takeRecords().length;
          observer.disconnect();
          return writes;
        }),
      ).toBe(0);
    }
  }
  await tray.evaluate((el) => (el.scrollTop = el.scrollHeight));
  const offset = await tray.evaluate((el) => el.scrollTop);
  expect(offset).toBeGreaterThan(0);
  // Tap at the actual screen position without Playwright auto-scrolling the tile.
  const last = tray.locator('button').last();
  const box = (await last.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  expect(await tray.evaluate((el) => el.scrollTop)).toBe(offset);
});
