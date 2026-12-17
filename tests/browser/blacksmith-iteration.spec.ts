import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { HeroKind } from '../../src/game/native-hero-data';
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/ui-page-iterations/22-blacksmith';
const kinds: HeroKind[] = ['king', 'queen', 'prince', 'warden', 'champion', 'duke'];
async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { model: m, hud, scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    const { makeBuilding } = await import('/src/game/model.ts');
    const {
      HERO_KINDS,
      heroItems,
      itemRarity,
      itemLevelCap,
      itemMaxLevel,
      itemUnlockBlacksmith,
      itemUpgradeCost,
      heroDefaultItems,
    } = await import('/src/game/native-hero-data.ts');
    const { oreQuote } = await import('/src/game/equipment.ts');
    const initial = structuredClone(m.state);
    window.__blacksmithFixture = (hero, slug, profile = 'ready', open = true) => {
      m.state = structuredClone(initial);
      m.state.buildings = [
        makeBuilding(1001, 'townhall', 20, 20, 18),
        makeBuilding(1002, 'builder', 3, 3, 1),
        makeBuilding(1003, 'herohall', 28, 20, 12),
      ];
      m.state.obstacles = [];
      m.state.decorations = [];
      m.state.king = { level: 1 };
      m.state.heroes = Object.fromEntries(
        HERO_KINDS.filter((k) => k !== 'king').map((k) => [k, { level: 1 }]),
      );
      m.state.heroLineup = [];
      m.state.gear = {
        levels: Object.fromEntries(
          HERO_KINDS.flatMap((k) => heroDefaultItems(k).map((s) => [s, 1])),
        ),
        loadouts: Object.fromEntries(HERO_KINDS.map((k) => [k, heroDefaultItems(k)])),
      };
      delete m.state.equipment;
      m.state.gems = profile === 'review-poor' || profile === 'default-poor' ? 0 : 1e6;
      m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
      const smith =
        profile === 'preview'
          ? 0
          : profile.startsWith('default')
            ? 1
            : profile === 'cap'
              ? Math.max(1, itemRarity(slug) === 'COMMON' ? itemUnlockBlacksmith(slug) : 1)
              : m.maxLevel('blacksmith');
      if (smith) {
        const b = makeBuilding(1004, 'blacksmith', 28, 26, smith);
        if (profile === 'building') {
          b.constructing = true;
          b.level = 1;
          b.upgradeEnd = m.clock + 600000;
        }
        m.state.buildings.push(b);
      }
      const gear = m.gear;
      // The action tour starts with the Legendary item already owned. It has no verified shop offer.
      if (profile === 'actions') gear.levels['blizzard-axe'] = 1;
      if (['ready', 'cap', 'max', 'short', 'review', 'review-poor'].includes(profile)) {
        gear.levels[slug] =
          profile === 'cap'
            ? Math.max(1, itemLevelCap(slug, smith))
            : profile === 'max'
              ? itemMaxLevel(slug)
              : 8;
        m.state.gear = gear;
      }
      if (['ready', 'cap', 'max', 'actions'].includes(profile)) m.state.ores = { ...m.oreCapacity };
      hud.inspectedSmithHero = hero;
      hud.inspectedNativeItem = slug;
      hud.nativeOrePurchase = null;
      if (profile.startsWith('review')) {
        const cost = itemUpgradeCost(slug, gear.levels[slug]),
          { gems } = oreQuote(cost, m.ores);
        hud.nativeOrePurchase = { slug, level: gear.levels[slug], gems };
      }
      m.selected = null;
      if (open) {
        hud.show('blacksmith');
        hud.render();
      } else {
        scene.sync();
        hud.render();
      }
    };
  });
}
const setup = (page: Page, hero: HeroKind, slug: string, profile = 'ready', open = true) =>
  page.evaluate(
    ({ hero, slug, profile, open }) => window.__blacksmithFixture(hero, slug, profile, open),
    { hero, slug, profile, open },
  );
const forge = (page: Page) => page.getByRole('dialog', { name: 'Hero Equipment', exact: true });

test('dragging gear replaces or swaps slots without opening the item or spending resources', async ({
  page,
}) => {
  await boot(page);
  for (const [width, height] of [
    [390, 844],
    [568, 320],
    [956, 440],
  ]) {
    await page.setViewportSize({ width, height });
    await setup(page, 'king', 'barbarian-puppet');
    const dialog = forge(page);
    const boots = dialog.locator('[data-action="native-item:earthquake-boots"] .equipment-face');
    const slot = (i: number) => dialog.locator(`.equipment-slots [data-equipment-slot="${i}"]`);
    const state = () =>
      page.evaluate(() => {
        const m = window.__game.model;
        return { items: m.gear.loadouts.king, gems: m.state.gems, ores: m.ores };
      });
    const before = await state();
    await boots.dragTo(slot(0));
    expect(await state()).toEqual({ ...before, items: ['earthquake-boots', 'rage-vial'] });
    await expect(slot(0)).toHaveAccessibleName(/Earthquake Boots/);
    await expect(boots).toBeInViewport();
    await boots.dragTo(slot(1));
    expect(await state()).toEqual({ ...before, items: ['rage-vial', 'earthquake-boots'] });
    await boots.dragTo(dialog.locator('.equipment-catalog-title'));
    await expect(boots).toBeInViewport();
    await expect(page.locator('.equipment-drag-icon,.drop-target')).toHaveCount(0);
    expect(await state()).toEqual({ ...before, items: ['rage-vial', 'earthquake-boots'] });
    await expect(dialog.locator('[data-action="native-item:giant-gauntlet"]')).not.toHaveAttribute(
      'data-equipment-drag',
    );
    await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  }
});

test('item actions and the quoted total stay on screen without scrolling', async ({ page }) => {
  await boot(page);
  const dialog = forge(page);
  const action = (name: string) => dialog.locator(`[data-action="${name}"]`);
  const upgrade = action('native-upgrade:barbarian-puppet,8');
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await setup(page, 'king', 'barbarian-puppet', 'short');
    const slot = action('native-slot:barbarian-puppet');
    await expect(slot).toBeInViewport({ ratio: 1 });
    await slot.tap();
    await expect(dialog.locator('#blacksmith-item-heading')).toBeInViewport({ ratio: 1 });
    await expect(action('native-equip:barbarian-puppet,1')).toBeInViewport({ ratio: 1 });
    await expect(upgrade).toBeInViewport({ ratio: 1 });
    if (width >= 844) await expect(slot).toBeInViewport({ ratio: 1 });
    await upgrade.tap();
    await expect(dialog.locator('#ore-review-heading')).toBeInViewport({ ratio: 1 });
    await expect(action('native-ore-cancel')).toBeInViewport({ ratio: 1 });
    await expect(action('native-ore-buy')).toBeInViewport({ ratio: 1 });
    const before = await page.evaluate(() => {
      const { model, hud } = window.__game;
      const balance = model.state.gems;
      // A stale item event cannot redirect a pending purchase or replace a slot.
      hud.action('native-equip:earthquake-boots,0');
      hud.action('epic-buy:giant-gauntlet');
      model.state.ores.shiny = 100;
      hud.render();
      return balance;
    });
    await expect(action('native-ore-buy')).toBeInViewport({ ratio: 1 });
    await expect(dialog.locator('[data-review-gems]')).toHaveText('1,450');
    await page.keyboard.press('Escape');
    await expect(upgrade).toBeFocused();
    await expect(upgrade).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(() => {
        const m = window.__game.model;
        return [m.state.gems, m.gear.loadouts.king[0], m.gear.levels['barbarian-puppet']];
      }),
    ).toEqual([before, 'barbarian-puppet', 8]);
    await upgrade.tap();
    await page.evaluate(() => {
      const { model, hud } = window.__game;
      model.state.ores.shiny = 350;
      hud.updateLive();
    });
    await action('native-ore-buy').tap();
    const receipt = dialog.locator('[data-equipment-receipt]');
    await expect(receipt).toHaveText('Upgraded · 1,325 gems spent');
    await expect(receipt).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#toast')).not.toHaveClass(/show/);
    expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(before - 1325);
    await action('equipment-catalog-back').tap();
    await expect(action('native-item:barbarian-puppet')).toBeInViewport({ ratio: 1 });
    await action('close').tap();
  }
});

test('all equipment and nine ownership, quote and payment states fit five viewports', async ({
  page,
}) => {
  test.setTimeout(180000);
  await boot(page);
  const audit = [];
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    const samples = await page.evaluate(async () => {
      const { model: m, hud } = window.__game;
      const {
        HERO_KINDS,
        heroItems,
        itemLevelCap,
        itemMaxLevel,
        itemRarity,
        itemUpgradeCost,
        itemName,
      } = await import('/src/game/native-hero-data.ts');
      const { ORE_KEYS, oreQuote } = await import('/src/game/equipment.ts');
      const { equipmentAttributes } = await import('/src/ui/equipment-attributes.ts');
      const out = [];
      for (const hero of HERO_KINDS)
        for (const slug of heroItems(hero))
          for (const profile of [
            'preview',
            'default',
            'default-poor',
            'ready',
            'cap',
            'max',
            'short',
            'review',
            'review-poor',
          ]) {
            window.__blacksmithFixture(hero, slug, profile);
            const panel = document.querySelector<HTMLElement>('[data-panel="blacksmith"]')!,
              body = panel.querySelector<HTMLElement>('.blacksmith-body')!,
              detail = body.querySelector<HTMLElement>('.equipment-detail')!,
              controls = [],
              failures = [];
            hud.toast('');
            const level = m.gear.levels[slug],
              owned = level !== undefined,
              cap = itemLevelCap(slug, m.blacksmithLevel),
              max = itemMaxLevel(slug),
              cost = owned ? itemUpgradeCost(slug, level) : null,
              review = profile.startsWith('review'),
              eligible = owned && !!m.blacksmith && level < cap && level < max;
            if (
              detail.dataset.equipmentSlug !== slug ||
              detail.querySelector('h2')?.textContent !== itemName(slug)
            )
              failures.push('item identity');
            const actual = [...detail.querySelectorAll('tbody tr')].map((row) => [
              row.cells[0].textContent,
              row.cells[1].textContent,
            ]);
            for (const row of detail.querySelectorAll<HTMLTableRowElement>(
              '.equipment-stats tbody tr',
            )) {
              const changed =
                !!row.cells[2] && row.cells[1].textContent !== row.cells[2].textContent;
              if (row.dataset.changed !== String(changed)) failures.push('stat state');
              if (row.scrollWidth > row.clientWidth + 1) failures.push('stat overflow');
            }
            if (JSON.stringify(actual) !== JSON.stringify(equipmentAttributes(slug, level ?? 1)))
              failures.push('attributes');
            if (cost) {
              const next = equipmentAttributes(slug, level + 1),
                rows = [...detail.querySelectorAll('tbody tr')];
              if (rows.some((r, i) => r.cells[2]?.textContent !== next[i][1]))
                failures.push('next level');
              const action = detail.querySelector<HTMLButtonElement>(
                `[data-action="native-upgrade:${slug},${level}"]`,
              );
              if (!action || action.disabled !== (!eligible || review))
                failures.push('upgrade gate');
              for (const k of ORE_KEYS.filter((k) => cost[k])) {
                const el = detail.querySelector<HTMLElement>(`[data-cost-ore="${k}"]`)!;
                if (
                  !el.innerText.includes(cost[k].toLocaleString('en-US')) ||
                  el.querySelector('[data-cost-missing]')?.textContent !==
                    Math.max(0, cost[k] - m.ores[k]).toLocaleString('en-US')
                )
                  failures.push(`cost ${k}`);
              }
            }
            if (owned && level === max && !detail.innerText.includes('Maximum item level'))
              failures.push('maximum');
            if (
              owned &&
              level >= cap &&
              level < max &&
              m.blacksmith &&
              !detail.innerText.includes('Requires Blacksmith level')
            )
              failures.push('cap notice');
            if (!owned && itemRarity(slug) === 'EPIC') {
              const buy = detail.querySelector<HTMLButtonElement>(
                `[data-action="epic-buy:${slug}"]`,
              );
              if (!buy || buy.disabled !== (!m.blacksmith || m.state.gems < 1500))
                failures.push('epic gate');
            }
            if (review) {
              const { gems } = oreQuote(cost, m.ores);
              const buy = detail.querySelector<HTMLButtonElement>(
                '[data-action="native-ore-buy"]',
              )!;
              if (
                buy.disabled !== gems > m.state.gems ||
                detail.querySelector('[data-review-gems]')?.textContent !==
                  gems.toLocaleString('en-US')
              )
                failures.push('review price');
            }
            for (const k of ORE_KEYS)
              if (
                panel.querySelector(`[data-ore-held="${k}"]`)?.textContent !==
                  m.ores[k].toLocaleString('en-US') ||
                panel.querySelector(`[data-ore-cap="${k}"]`)?.textContent !==
                  m.oreCapacity[k].toLocaleString('en-US')
              )
                failures.push(`wallet ${k}`);
            if (body.scrollWidth > body.clientWidth + 2) failures.push('body overflow');
            if (/\b(?:NaN|undefined|Infinity)\b/.test(detail.innerText))
              failures.push('invalid display value');
            for (const el of panel.querySelectorAll<HTMLButtonElement>('button')) {
              el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
              const r = el.getBoundingClientRect(),
                p = panel.getBoundingClientRect(),
                good =
                  r.width >= 44 &&
                  r.height >= 44 &&
                  r.left >= p.left - 1 &&
                  r.right <= p.right + 1 &&
                  r.top >= p.top - 1 &&
                  r.bottom <= p.bottom + 1 &&
                  (el.disabled ||
                    el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)));
              controls.push({ action: el.dataset.action, good });
              if (!good) failures.push(`control ${el.dataset.action}`);
            }
            out.push({ hero, slug, profile, failures, controls, rows: actual.length });
            hud.closePanel();
          }
      return out;
    });
    for (const s of samples)
      expect(s.failures, `${s.slug} ${s.profile} ${width}×${height}`).toEqual([]);
    audit.push({ width, height, samples });
  }
  mkdirSync(evidence, { recursive: true });
  writeFileSync(`${evidence}/regression-audit.json`, JSON.stringify(audit, null, 2));
});

test('every hero tab, equipment slot and item operates on its named equipment', async ({
  page,
}) => {
  test.setTimeout(240000);
  await boot(page);
  await setup(page, 'king', 'barbarian-puppet', 'actions');
  const dialog = forge(page);
  const catalog = await page.evaluate(async () => {
    const { HERO_KINDS, heroItems, itemRarity } = await import('/src/game/native-hero-data.ts');
    return Object.fromEntries(
      HERO_KINDS.map((h) => [h, heroItems(h).map((slug) => ({ slug, rarity: itemRarity(slug) }))]),
    );
  });
  for (const hero of kinds) {
    const tab = dialog.locator(`[data-action="blacksmith-hero:${hero}"]`);
    await tab.tap();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    for (let slot = 0; slot < 2; slot++) {
      const button = dialog.locator('.equipment-slots button').nth(slot);
      await button.tap();
      await expect(dialog.locator('#blacksmith-item-heading')).toBeFocused();
      await dialog.getByRole('button', { name: 'Back to equipment catalog' }).tap();
    }
    for (const { slug, rarity } of catalog[hero]) {
      const tile = dialog.locator(`[data-action="native-item:${slug}"]`);
      await tile.tap();
      await expect(dialog.locator('.equipment-detail')).toHaveAttribute(
        'data-equipment-slug',
        slug,
      );
      await expect(dialog.locator('#blacksmith-item-heading')).toBeFocused();
      if (rarity === 'EPIC') {
        const balance = await page.evaluate(() => window.__game.model.state.gems);
        await dialog.locator(`[data-action="epic-buy:${slug}"]`).tap();
        expect(
          await page.evaluate(
            (s) => ({
              level: window.__game.model.gear.levels[s],
              gems: window.__game.model.state.gems,
            }),
            slug,
          ),
        ).toEqual({ level: 1, gems: balance - 1500 });
      }
      // The model swaps the two slots if an already-equipped item moves.
      const slot0 = dialog.locator(`[data-action="native-equip:${slug},0"]`);
      if (await slot0.count()) await slot0.tap();
      const slot1 = dialog.locator(`[data-action="native-equip:${slug},1"]`);
      await slot1.tap();
      expect(
        await page.evaluate(
          ({ hero, slug }) => window.__game.model.gear.loadouts[hero][1] === slug,
          { hero, slug },
        ),
      ).toBe(true);
      await dialog.locator(`[data-action="native-equip:${slug},0"]`).tap();
      expect(
        await page.evaluate(
          ({ hero, slug }) => window.__game.model.gear.loadouts[hero][0] === slug,
          { hero, slug },
        ),
      ).toBe(true);
      const q = await page.evaluate(async (slug) => {
        const { model: m, hud } = window.__game;
        const { itemUpgradeCost } = await import('/src/game/native-hero-data.ts');
        m.state.ores = { ...m.oreCapacity };
        hud.updateLive();
        return {
          level: m.gear.levels[slug],
          cost: itemUpgradeCost(slug, m.gear.levels[slug]),
          ores: m.ores,
        };
      }, slug);
      await dialog.locator(`[data-action="native-upgrade:${slug},${q.level}"]`).tap();
      expect(await page.evaluate((s) => window.__game.model.gear.levels[s], slug)).toBe(
        q.level + 1,
      );
      await page.evaluate(() => {
        const { model: m, hud } = window.__game;
        m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
        hud.updateLive();
      });
      const upgrade = dialog.locator(`[data-action="native-upgrade:${slug},${q.level + 1}"]`);
      await upgrade.tap();
      const review = dialog.locator('.ore-confirm-body');
      await expect(review).toBeVisible();
      const before = await page.evaluate(() => window.__game.model.state.gems);
      await review.getByRole('button', { name: 'Cancel', exact: true }).tap();
      await expect(upgrade).toBeFocused();
      expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(before);
      await upgrade.tap();
      const price = Number(
        (await review.locator('[data-review-gems]').textContent()).replaceAll(',', ''),
      );
      await review.locator('[data-action="native-ore-buy"]').tap();
      expect(
        await page.evaluate(
          (s) => ({
            level: window.__game.model.gear.levels[s],
            gems: window.__game.model.state.gems,
          }),
          slug,
        ),
      ).toEqual({ level: q.level + 2, gems: before - price });
      await dialog.getByRole('button', { name: 'Back to equipment catalog' }).tap();
      await expect(tile).toBeFocused();
    }
  }
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(dialog).toHaveCount(0);
});

test('ore review reprices downward without remounting and blocks increased or stale quotes', async ({
  page,
}) => {
  await boot(page);
  await setup(page, 'king', 'barbarian-puppet', 'short');
  const dialog = forge(page),
    upgrade = dialog.locator('[data-action="native-upgrade:barbarian-puppet,8"]');
  const boots = dialog.locator('[data-action="native-item:earthquake-boots"]');
  const arrow = boots.locator('.equipment-badge');
  await expect(arrow).toBeHidden();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.ores.shiny = 500;
    hud.updateLive();
  });
  await expect(arrow).toBeVisible();
  await expect(boots).toHaveAccessibleDescription('Upgrade ready');
  await upgrade.tap();
  const review = dialog.locator('.ore-confirm-body'),
    buy = review.locator('[data-action="native-ore-buy"]');
  await buy.focus();
  const node = await buy.elementHandle();
  const initial = Number(
    (await review.locator('[data-review-gems]').textContent()).replaceAll(',', ''),
  );
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.ores.shiny = 600;
    hud.updateLive();
  });
  await expect(review.locator('[data-review-gems]')).toHaveText(
    (initial - 50).toLocaleString('en-US'),
  );
  expect(await node!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(buy).toBeFocused();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.ores.shiny = 0;
    hud.updateLive();
  });
  await expect(buy).toBeDisabled();
  await expect(review.locator('[data-ore-review-note]')).toContainText('price increased');
  await expect(review.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await review.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(arrow).toBeHidden();
  await upgrade.tap();
  const wallet = await page.evaluate(() => window.__game.model.state.gems);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.gear.levels['barbarian-puppet'] = 9;
    hud.render();
  });
  await expect(buy).toBeDisabled();
  await expect(review.locator('[data-ore-review-note]')).toContainText('level has changed');
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(wallet);
  await review.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.gear.levels['barbarian-puppet'] = 8;
    m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
    hud.render();
  });
  await upgrade.tap();
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { itemUpgradeCost } = await import('/src/game/native-hero-data.ts');
    m.state.ores = { ...itemUpgradeCost('barbarian-puppet', 8) };
    hud.updateLive();
  });
  await expect(buy).toContainText('Upgrade with stored ore');
  await buy.tap();
  expect(
    await page.evaluate(() => ({
      level: window.__game.model.gear.levels['barbarian-puppet'],
      gems: window.__game.model.state.gems,
    })),
  ).toEqual({ level: 9, gems: wallet });
});

test('preview and construction routes, keyboard tabs and safe-area catalog controls work', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'CDP safe area simulation');
  const cdp = await page.context().newCDPSession(page);
  await boot(page);
  await setup(page, 'king', 'barbarian-puppet', 'preview');
  await forge(page).getByRole('button', { name: 'Find Blacksmith', exact: true }).tap();
  await expect(page.locator('[data-action="build:blacksmith"]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.shop-strip')).toBeVisible();
  await page.locator('[data-action="close-drawer"]').tap();
  await setup(page, 'king', 'barbarian-puppet', 'building');
  await forge(page).getByRole('button', { name: 'Locate Blacksmith' }).tap();
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(1004);
  for (const { width, height, insets } of [
    { width: 320, height: 568, insets: { top: 44, left: 0, right: 0, bottom: 24 } },
    { width: 568, height: 320, insets: { top: 0, left: 44, right: 44, bottom: 21 } },
  ]) {
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets } as never);
    await setup(page, 'warden', 'fireball', 'review');
    const dialog = forge(page);
    const failures = await dialog.evaluate(
      (el, safe) =>
        Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
          .filter((btn) => {
            btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            const r = btn.getBoundingClientRect();
            return (
              r.left < safe.left - 1 ||
              r.right > innerWidth - safe.right + 1 ||
              r.top < safe.top - 1 ||
              r.bottom > innerHeight - safe.bottom + 1 ||
              r.width < 44 ||
              r.height < 44 ||
              (!btn.disabled &&
                !btn.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
            );
          })
          .map((btn) => btn.dataset.action),
      insets,
    );
    expect(failures).toEqual([]);
    await dialog.getByRole('tab', { name: 'Grand Warden' }).focus();
    await page.keyboard.press('End');
    await expect(dialog.getByRole('tab', { name: 'Dragon Duke' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(dialog.getByRole('tab', { name: 'King' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  }
});

test('Shield Brooch shows the linked upgrade, spends ore and equips on the Champion', async ({
  page,
  browserName,
}) => {
  await boot(page);
  await setup(page, 'champion', 'shield-brooch');
  const dialog = forge(page);
  const slot = (action: string) => dialog.locator(`[data-action="${action}"]`);
  const card = slot('native-item:shield-brooch');
  expect(await dialog.evaluate((el) => getComputedStyle(el, '::before').backgroundImage)).toContain(
    'smith-stage.png',
  );
  await expect(dialog.locator('.close-btn')).toHaveCSS('background-image', /inventory-close\.png/);
  await expect(dialog.locator('.ore-balance')).toHaveCount(3);
  await expect(dialog.locator('.ore-balance').first()).toHaveCSS(
    'border-image-source',
    /smith-counter\.png/,
  );
  // Compare rendered rectangles in gear_selection_item coordinates, including PNG padding.
  const boxes = await card.locator('.equipment-face').evaluate((el) => {
    const face = el.getBoundingClientRect();
    return ['img', '.equipment-level', '.equipment-badge'].map((selector) => {
      const box = el.querySelector(selector)!.getBoundingClientRect();
      return [
        ((box.left - face.left) / face.width) * 112.834 - 56.417,
        ((box.top - face.top) / face.height) * 116.215 - 61.095,
        (box.width / face.width) * 112.834,
        (box.height / face.height) * 116.215,
      ];
    });
  });
  const expected = [
    [-53.5, -58.5, 106, 107],
    [-51.496, 12.904, 33.592, 33.592],
    [37, -67, 27, 31],
  ];
  boxes.forEach((box, i) => box.forEach((v, j) => expect(v).toBeCloseTo(expected[i][j], 0)));
  await expect(dialog.locator('.equipment-slots .equipment-level')).toHaveCount(0);
  await expect(card.locator('.equipment-face')).toHaveCSS('background-image', /smith-epic\.png/);
  await expect(card.locator('.equipment-badge')).toHaveCSS(
    'background-image',
    /smith-upgrade\.png/,
  );
  await expect(dialog.locator('[data-item-state="equipped"] .equipment-badge').first()).toHaveCSS(
    'background-image',
    /smith-equipped\.png/,
  );
  await expect(dialog.locator('.equipment-slots .equipment-slot').first()).toHaveCSS(
    'background-image',
    /smith-common\.png/,
  );
  await dialog.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
  await page.screenshot({
    path: `output/menu-evidence/shield-brooch/catalog-${browserName}.png`,
    animations: 'disabled',
  });
  await card.tap();
  const detail = dialog.locator('[data-equipment-slug="shield-brooch"]');
  await expect(detail.locator('h2')).toHaveText('Shield Brooch');
  await expect(detail.locator('tr[data-changed=true]').first()).toHaveCSS(
    'border-image-source',
    /smith-stat-changed\.png/,
  );
  await expect(slot('native-equip:shield-brooch,0')).toHaveCSS(
    'border-image-source',
    /smith-action-equip\.png/,
  );
  await expect(slot('native-upgrade:shield-brooch,8')).toHaveCSS(
    'border-image-source',
    /smith-action-upgrade\.png/,
  );
  await expect(detail.locator('.equipment-detail-heading > img')).toHaveCSS(
    'background-image',
    /smith-epic\.png/,
  );
  await expect(detail).toContainText('Damage absorbed');
  await expect(detail).toContainText('4,100');
  await expect(detail).toContainText('4,500');
  await detail
    .locator('img[src*="equipment-shield-brooch"]')
    .first()
    .evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({
    path: `output/menu-evidence/shield-brooch/forge-${browserName}.png`,
    animations: 'disabled',
  });
  const before = await page.evaluate(() => window.__game.model.ores);
  await slot('native-upgrade:shield-brooch,8').tap();
  await expect(detail).toContainText('4,500');
  await slot('native-equip:shield-brooch,0').tap();
  expect(
    await page.evaluate(() => {
      const { gear, ores } = window.__game.model;
      return { level: gear.levels['shield-brooch'], slot: gear.loadouts.champion![0], ores };
    }),
  ).toEqual({
    level: 9,
    slot: 'shield-brooch',
    ores: { shiny: before.shiny - 1800, glowy: before.glowy - 100, starry: before.starry - 10 },
  });
});

test('Portal Pendant displays its linked tier at the Prince’s level 9 upgrade', async ({
  page,
  browserName,
}) => {
  await boot(page);
  await setup(page, 'prince', 'cosmic-portal');
  const dialog = forge(page);
  const tile = dialog.locator('[data-action="native-item:cosmic-portal"]');
  await expect(tile).toHaveAccessibleName(/Portal Pendant.*Level 8/);
  await tile.tap();
  const detail = dialog.locator('[data-equipment-slug="cosmic-portal"]');
  await expect(detail.locator('h2')).toHaveText('Portal Pendant');
  const values = (label: string) =>
    detail.locator('tbody tr').filter({ hasText: label }).locator('td');
  await expect(values('Recall capacity')).toHaveText(['Recall capacity', '190', '205']);
  await expect(values('Recall healing')).toHaveText(['Recall healing', '26%', '28%']);
  await expect(values('Haste duration')).toHaveText(['Haste duration', '4.5s', '5s']);
  await detail
    .locator('.equipment-detail-heading > img')
    .first()
    .evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({
    path: `output/menu-evidence/portal-pendant/upgrade-${browserName}.png`,
    animations: 'disabled',
  });
  await detail.locator('[data-action="native-upgrade:cosmic-portal,8"]').tap();
  await detail.locator('[data-action="native-equip:cosmic-portal,1"]').tap();
  await expect(
    dialog
      .locator('.equipment-slots')
      .getByRole('button', { name: /Slot 2: Portal Pendant, level 9/ }),
  ).toBeVisible();
});

test('equipment previews play the selected level, return to details and leave the village intact', async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await boot(page);
  const stock = () =>
    page.evaluate(() => {
      const { gear, ores, gems, army, spells, raidLog } = window.__game.model.state;
      return { gear, ores, gems, army, spells, raidLog };
    });
  for (const [hero, slug, name, profile, level] of [
    ['king', 'blizzard-axe', 'Blizzard Axe', 'ready', 8],
    ['prince', 'cosmic-portal', 'Portal Pendant', 'ready', 8],
    ['champion', 'shield-brooch', 'Shield Brooch', 'default', 1],
  ] as const) {
    await setup(page, hero, slug, profile);
    const panel = forge(page);
    await panel.locator('[data-action="native-item:' + slug + '"]').tap();
    const play = panel.getByRole('button', { name: 'Watch ' + name + ' in action' });
    await expect(play).toBeInViewport({ ratio: 1 });
    if (hero === 'king') {
      await expect(panel.locator('.equipment-detail-heading')).toHaveAttribute('data-rarity', 'LEGENDARY');
      await expect(panel.locator('.equipment-detail-heading > img')).toHaveCSS('background-image', /smith-legendary/);
      await page.screenshot({ path: 'output/menu-evidence/apk-native/axe-forge-' + browserName + '.png' });
    }
    const before = await stock();
    await play.tap();
    await page.evaluate(() => {
      const { scene, game, model } = window.__game;
      scene.paused = false;
      game.loop.wake();
      model.setReplaySpeed(2);
    });
    await expect(page.locator('.battle-enemy')).toContainText(name + ' · Level ' + level);
    await expect(page.locator('[data-action=replay-export], .battle-replay-top, .destruction')).toHaveCount(0);
    await expect(page.locator('[data-equipment-field]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.gear-portrait > img')).toHaveAttribute('src', new RegExp(slug + '\\.png$'));
    await page.waitForFunction(
      (hero) => window.__game.model.battle?.nativeHeroes?.find((h) => h.kind === hero)?.abilityUsed,
      hero,
    );
    if (hero === 'king') {
      await page.waitForFunction(() => (window.__game.model.replay?.time ?? 0) > 4);
      await page.locator('[data-action=replay-pause]').tap();
      expect(await page.evaluate(() => window.__game.model.battle?.defenders?.map(d => d.kind)))
        .toEqual(['giant', 'giant', 'wizard', 'valkyrie']);
      for (const [width, height] of [[844, 390], [1280, 800], [568, 320], [320, 568], [390, 844]]) {
        await page.setViewportSize({ width, height });
        const demo = page.locator('.equipment-demo');
        await expect(demo.locator('.gear-tier')).toHaveText('Legendary');
        await expect(demo.locator('.gear-balances > span')).toHaveCount(3);
        if (width > height) {
          const bounds = await demo.evaluate((root) => {
            const frame = root.querySelector('.gear-window')!.getBoundingClientRect();
            const field = root.querySelector('[data-equipment-field]')!.getBoundingClientRect();
            return [
              (field.x - frame.x) * 901 / frame.width,
              (field.y - frame.y) * 586 / frame.height,
              field.width * 901 / frame.width,
              field.height * 586 / frame.height,
            ];
          });
          // info_area_small → info_video → video_field, after the parent's Y scale.
          [416.45, 86.13, 466, 307.2].forEach((value, i) =>
            expect(Math.abs(bounds[i] - value)).toBeLessThan(0.25));
        }
        await expect.poll(() => demo.evaluate(async (root) => {
          const { scene, model } = window.__game;
          const { iso } = await import('/src/game/scene.ts');
          const field = root.querySelector('[data-equipment-field]')!.getBoundingClientRect();
          const canvas = scene.game.canvas.getBoundingClientRect();
          const camera = scene.cameras.main;
          const points = [...model.battle!.buildings, ...model.replay!.preview!.guards!];
          return points.every(({ x, y }) => {
            const world = iso(x, y);
            const px = canvas.left + canvas.width / 2 + (world.x - camera.scrollX - camera.width / 2) * scene.viewZoom;
            const py = canvas.top + canvas.height / 2 + (world.y - camera.scrollY - camera.height / 2) * scene.viewZoom;
            return px >= field.left && px <= field.right && py >= field.top && py <= field.bottom;
          });
        })).toBe(true);
        for (const control of await demo.locator('button, input').all())
          await expect(control).toBeInViewport({ ratio: 1 });
        const label = width === 390 ? 'web' : String(width);
        await page.screenshot({ path: `output/menu-evidence/apk-native/axe-${label}-${browserName}.png` });
      }
      await page.locator('[data-action=replay-pause]').tap();
      await page.waitForFunction(() => window.__game.model.battle?.nativeHeroes?.[0].repeat?.remaining === 1);
    }
    if (hero === 'prince') {
      await page.waitForFunction(() => (window.__game.model.replay?.time ?? 0) > 5.1);
      await page.locator('[data-action=replay-pause]').tap();
      expect(
        await page.evaluate(() =>
          window.__game.model
            .battle!.nativeHeroes!.filter((h) => h.kind === 'prince')
            .map((h) => [h.items, h.unitId !== null]),
        ),
      ).toEqual([[[{ slug, level }], true]]);
      await page.screenshot({
        path: 'output/menu-evidence/apk-native/portal-web-' + browserName + '.png',
      });
      await page.locator('[data-action=replay-restart]').tap();
    }
    await page.getByRole('button', { name: 'Back to details' }).tap();
    await expect(play).toBeFocused();
    await expect(play).toBeInViewport({ ratio: 1 });
    expect(await stock()).toEqual(before);
    await page.evaluate(() => {
      window.__game.scene.paused = true;
      window.__game.game.loop.sleep();
    });
  }
  await setup(page, 'champion', 'shield-brooch', 'review');
  await expect(forge(page).locator('.equipment-preview')).toBeDisabled();
  await page.evaluate(() => window.__game.hud.action('unit-preview:shield-brooch'));
  await expect(forge(page).locator('.ore-confirm-body')).toBeVisible();
  expect(errors).toEqual([]);
});
