import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

test.use({ reducedMotion: 'reduce' });
const researchCount = 58 + 19 + 12; // Troops and siege machines, spells, squads.
const evidence = 'output/ui-page-iterations/13-laboratory';

async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').click();
}

async function prepare(page: Page) {
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, scene, hud } = window.__game;
    scene.paused = true;
    m.state.buildings = [makeBuilding(1001, 'townhall', 20, 20, 18)];
    let id = 1010;
    for (const kind of [
      'laboratory',
      'barracks',
      'darkbarracks',
      'spellfactory',
      'darkspellfactory',
      'workshop',
      'elixirstorage',
      'darkstorage',
    ])
      m.state.buildings.push(makeBuilding(id++, kind, 10, 10, m.maxLevel(kind)));
    m.state.elixir = m.state.dark = 1e9;
    m.state.gems = 0;
    m.state.obstacles = [];
    m.state.decorations = [];
    m.state.magicItems = {};
    m.state.research = undefined;
    hud.show('research');
    hud.render();
  });
}

test('every research and hammer action charges the actual resource, advances the right item and respects derived troops', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  await prepare(page);
  const result = await page.evaluate(async () => {
    const { isSpellKind } = await import('/src/game/data.ts');
    const { model: m, hud } = window.__game;
    const initial = structuredClone(m.state);
    const direct = Array.from(
      document.querySelectorAll<HTMLElement>('[data-research-state="ready"]'),
    ).map((el) => el.dataset.researchKind!);
    const derived = Array.from(document.querySelectorAll('[data-research-state="derived"]'));
    const invalidDerived = derived.filter(
      (el) => el.querySelector('button') || !el.textContent?.includes('Boost requires level'),
    ).length;
    const results = [];
    for (const kind of direct) {
      m.state = structuredClone(initial);
      const cost = m.researchCost(kind),
        currency = m.researchResource(kind),
        seconds = m.researchSeconds(kind);
      const before = m.state[currency],
        level = m.researchLevel(kind);
      const hammer = isSpellKind(kind) ? 'hammer-of-spells' : 'hammer-of-fighting';
      const book = isSpellKind(kind) ? 'book-of-spells' : 'book-of-fighting';
      m.state.magicItems = { [hammer]: 1, [book]: 1 };
      hud.render();
      const card = document.querySelector<HTMLElement>(`[data-research-kind="${kind}"]`)!;
      const action = card.querySelector<HTMLButtonElement>(
        `[data-action="research-start:${kind}"]`,
      )!;
      const priceOk =
        action.textContent!.includes(cost.toLocaleString('en-US')) &&
        action.getAttribute('aria-label')!.includes(currency === 'dark' ? 'Dark elixir' : 'Elixir');
      const statsOk =
        !!card.querySelector('.research-stats') && !/NaN|undefined|Infinity/.test(card.innerText);
      action.click();
      const started =
        m.state.research?.kind === kind &&
        m.state.research.end === m.clock + seconds * 1000 &&
        m.state[currency] === before - cost;
      hud.render();
      const active = document.querySelector<HTMLElement>(`[data-research-kind="${kind}"]`)!;
      const activeOk =
        active.dataset.researchState === 'active' &&
        !active.querySelector('[data-action^="hammer-research:"]') &&
        document.querySelector<HTMLButtonElement>('[data-action="research-finish"]')!.disabled;
      const complete = document.querySelector<HTMLButtonElement>('[data-action="book-research"]')!;
      const bookLabel = complete.textContent!.includes(
        isSpellKind(kind) ? 'Book of Spells' : 'Book of Fighting',
      );
      complete.click();
      const booked =
        !m.state.research && m.researchLevel(kind) === level + 1 && m.magicItemCount(book) === 0;
      m.state = structuredClone(initial);
      m.state.magicItems = { [hammer]: 1 };
      // A different active job must not prevent an eligible Hammer upgrade.
      m.state.research = { kind: kind === 'giant' ? 'archer' : 'giant', end: m.clock + 12340000 };
      const other = m.state.research.kind;
      hud.render();
      document.querySelector<HTMLButtonElement>(`[data-action="hammer-research:${kind}"]`)!.click();
      const hammered =
        m.researchLevel(kind) === level + 1 &&
        m.magicItemCount(hammer) === 0 &&
        m.state[currency] === before &&
        m.state.research?.kind === other;
      results.push({ kind, priceOk, statsOk, started, activeOk, bookLabel, booked, hammered });
    }
    return { results, invalidDerived, derivedCount: derived.length };
  });
  expect(result.derivedCount).toBe(17);
  expect(result.invalidDerived).toBe(0);
  expect(result.results).toHaveLength(60);
  expect(result.results.map((entry) => entry.kind)).toContain('skywagon');
  expect(
    result.results.filter(({ kind, ...checks }) => Object.values(checks).some((ok) => !ok)),
  ).toEqual([]);
  mkdirSync(evidence, { recursive: true });
  writeFileSync(`${evidence}/action-audit.json`, JSON.stringify(result, null, 2));
});

test('filter, search, empty state, reset, passive quotes and Finish remain actionable without losing the catalog', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page);
  await prepare(page);
  const dialog = page.locator('[data-panel="research"]');
  const filter = dialog.getByRole('button', { name: 'Filter research' });
  await filter.click();
  const search = dialog.locator('#research-search');
  const family = dialog.locator('#research-family');
  await expect(search).toBeFocused();
  for (const value of ['elixir', 'dark', 'siege', 'super', 'spells']) {
    await family.selectOption(value);
    const cards = dialog.locator('[data-research-kind]:visible');
    expect(await cards.count()).toBeGreaterThan(0);
    expect(
      await cards.evaluateAll((els) =>
        els.every(
          (el) =>
            (el as HTMLElement).dataset.researchFamily ===
            document.querySelector<HTMLSelectElement>('#research-family')!.value,
        ),
      ),
    ).toBe(true);
  }
  await search.fill('Poison');
  await expect(dialog.locator('[data-research-kind]:visible')).toHaveCount(1);
  await expect(dialog.locator('[data-research-count]')).toContainText(`Showing 1 of ${researchCount}`);
  await search.fill('no matching research');
  await expect(dialog.locator('.research-empty')).toBeVisible();
  await dialog.getByRole('button', { name: 'Reset research filters' }).click();
  await expect(dialog.locator('[data-research-kind]:visible')).toHaveCount(researchCount);
  await search.fill('Barbarian');
  const start = dialog.locator('[data-action="research-start:swordsman"]');
  await expect(start).toBeEnabled();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.elixir = 0;
    hud.updateLive();
  });
  await expect(start).toHaveClass(/stone/);
  await expect(start).toHaveAttribute('aria-description', 'Need 10,000 more Elixir');
  await expect(search).toHaveValue('Barbarian');
  await expect(dialog.locator('.research-wallet [data-resource="elixir"]')).toHaveText('0');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.elixir = 10000;
    hud.updateLive();
  });
  await expect(start).toHaveClass(/green/);
  await start.click();
  const finish = dialog.locator('[data-action="research-finish"]');
  await expect(finish).toBeDisabled();
  await expect(dialog.locator('[data-research-finish-note]')).toContainText('Need');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems = 100;
    hud.updateLive();
  });
  await expect(finish).toBeEnabled();
  await expect(dialog.locator('.research-wallet [data-resource="gems"]')).toHaveText('100');
  await finish.click();
  await page.locator('[data-action="confirm-finish"]').click();
  await expect(dialog.locator('[data-action="research-finish"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.researchLevel('swordsman'))).toBe(2);
  await expect(search).toHaveValue('Barbarian');
  await filter.click();
  await expect(search).toHaveCount(0);
  await expect(dialog.locator('[data-research-kind]:visible')).toHaveCount(researchCount);
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await expect(dialog).toHaveCount(0);
});

test('all research cards and controls fit six village states at five screen sizes', async ({
  page,
}) => {
  test.setTimeout(120000);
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
    await prepare(page);
    const samples = await page.evaluate(async () => {
      const { TROOP_KEYS, SPELL_KEYS, maxTroopLevel } = await import('/src/game/data.ts');
      const { maxSpellLevelFor } = await import('/src/game/spell-progression.ts');
      const { model: m, hud } = window.__game;
      const base = structuredClone(m.state);
      const data = [];
      for (const profile of ['funded', 'short', 'gated', 'items', 'storage', 'maximum']) {
        m.state = structuredClone(base);
        if (profile === 'gated') {
          m.townhall!.level = 3;
          m.state.buildings.filter((b) => b.kind !== 'townhall').forEach((b) => (b.level = 1));
        }
        if (profile === 'short' || profile === 'storage') m.state.elixir = m.state.dark = 0;
        if (profile === 'storage')
          m.state.buildings = m.state.buildings.filter((b) => !b.kind.endsWith('storage'));
        if (profile === 'storage' || profile === 'maximum') {
          m.state.troopLevels = Object.fromEntries(
            TROOP_KEYS.map((k) => [
              k,
              Math.max(1, maxTroopLevel(k) - Number(profile === 'storage')),
            ]),
          );
          m.state.spellLevels = Object.fromEntries(
            SPELL_KEYS.map((k) => [
              k,
              Math.max(1, maxSpellLevelFor(k) - Number(profile === 'storage')),
            ]),
          );
        }
        if (profile === 'items') {
          m.state.magicItems = {
            'hammer-of-fighting': 1,
            'hammer-of-spells': 1,
            'book-of-fighting': 1,
            'book-of-spells': 1,
          };
          m.state.research = { kind: 'giant', end: m.clock + 12340000 };
        }
        hud.show('research');
        hud.render();
        const panel = document.querySelector<HTMLElement>('[data-panel="research"]')!;
        const body = panel.querySelector<HTMLElement>('.research-body')!;
        const cards = Array.from(body.querySelectorAll<HTMLElement>('[data-research-kind]')).map(
          (card) => {
            const bounds = Array.from(card.querySelectorAll('button')).map((b) =>
              b.getBoundingClientRect(),
            );
            return {
              kind: card.dataset.researchKind,
              state: card.dataset.researchState,
              overflow: card.scrollWidth > card.clientWidth + 2,
              overlap: bounds.some((r, i) =>
                bounds
                  .slice(i + 1)
                  .some(
                    (s) =>
                      Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 &&
                      Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1,
                  ),
              ),
            };
          },
        );
        // Narrow portrait grids scroll vertically and omit the two horizontal arrows.
        const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('button'));
        const controls = buttons
          .filter((el) => !el.classList.contains('lab-arrow') || el.offsetWidth)
          .map((el) => {
            el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            const r = el.getBoundingClientRect(),
              p = panel.getBoundingClientRect();
            return {
              action: el.dataset.action,
              width: r.width,
              height: r.height,
              fit:
                r.left >= p.left - 1 &&
                r.right <= p.right + 1 &&
                r.top >= p.top - 1 &&
                r.bottom <= p.bottom + 1,
              hit:
                el.disabled ||
                el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
            };
          });
        data.push({ profile, cards, controls, overflow: body.scrollWidth > body.clientWidth + 2 });
        hud.closePanel();
      }
      return data;
    });
    for (const sample of samples) {
      // The gated Town Hall 3 village predates the squad section.
      expect(sample.cards).toHaveLength(sample.profile === 'gated' ? 58 + 19 : researchCount);
      expect(sample.cards.filter((c) => c.overflow || c.overlap)).toEqual([]);
      expect(
        sample.controls.filter((c) => c.width < 44 || c.height < 44 || !c.fit || !c.hit),
      ).toEqual([]);
      expect(sample.overflow).toBe(false);
      expect(sample.cards.filter((c) => c.state === 'derived')).toHaveLength(17);
    }
    audit.push({ width, height, samples });
  }
  mkdirSync(evidence, { recursive: true });
  writeFileSync(`${evidence}/regression-audit.json`, JSON.stringify(audit, null, 2));
});

test('spell research jumps to the intended item and Back and Filter remain reachable with a cutout', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Safe-area override requires Chromium');
  const session = await page.context().newCDPSession(page);
  await boot(page);
  await prepare(page);
  await page.evaluate(() => {
    const { hud } = window.__game;
    hud.closePanel();
    hud.inspectedSpell = 'poison';
    hud.show('spell-info');
    hud.render();
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await session.send(
    'Emulation.setSafeAreaInsetsOverride' as never,
    {
      insets: { top: 59, bottom: 34, left: 0, right: 0 },
    } as never,
  );
  await page.locator('[data-action="research-view:poison"]').click();
  const dialog = page.locator('[data-panel="research"]');
  const heading = dialog.locator('[data-research-kind="poison"] h3');
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  const title = dialog.locator('#modal-title');
  const titleLines = await title.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getClientRects().length;
  });
  expect(titleLines).toBe(1);
  for (const action of ['panel-back', 'research-filter', 'close']) {
    const button = dialog.locator(`[data-action="${action}"]`);
    await expect(button).toBeInViewport({ ratio: 1 });
    const bounds = await button.boundingBox();
    expect(bounds!.width).toBeGreaterThanOrEqual(44);
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }
  await dialog.locator('[data-action="research-filter"]').click();
  await expect(dialog.locator('#research-search')).toBeFocused();
  await dialog.locator('[data-action="panel-back"]').click();
  await expect(page.locator('[data-panel="spell-info"]')).toBeVisible();
  await expect(page.locator('[data-action="research-view:poison"]')).toBeFocused();
});

test('paging opens a no-spend review and returns to the same column before and after research', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 720 });
  await boot(page);
  await prepare(page);
  const catalog = page.locator('[data-panel="research"]');
  const grid = catalog.locator('.research-grid');
  const shot = (name: string) =>
    catalog.screenshot({ path: `output/menu-evidence/laboratory/${name}.png` });
  const scroll = () => grid.evaluate((el) => el.scrollLeft);
  await expect(catalog.locator('.research-banner')).toContainText(
    'Select what you want to upgrade',
  );
  await expect(catalog.locator('[data-action="lab-page:previous"]')).toBeDisabled();
  await shot('idle');
  const next = catalog.getByRole('button', { name: 'Show next upgrades' });
  await next.click();
  const offset = await scroll();
  expect(offset).toBeGreaterThan(0);
  const review = grid.locator('.lab-inspect').nth(12);
  await expect(review).toBeInViewport({ ratio: 0.98 });
  const kind = (await review.getAttribute('data-action'))!.split(':')[1];
  const read = () =>
    page.evaluate(() => {
      const { model: m } = window.__game;
      return {
        elixir: m.state.elixir,
        dark: m.state.dark,
        project: m.state.research?.kind ?? null,
      };
    });
  const before = await read();
  await review.click();
  const details = page.locator('[data-panel="research-review"]');
  await expect(details.locator('.lab-stats')).toBeVisible();
  const back = details.locator('[data-action="panel-back"]');
  await back.click();
  expect(await read()).toEqual(before);
  await expect(review).toBeFocused();
  expect(await scroll()).toBe(offset);
  await page.keyboard.press('Enter');
  await details.locator(`[data-action="research-start:${kind}"]`).click();
  await expect(details.locator('[data-action="research-finish"]')).toBeVisible();
  expect((await read()).project).toBe(kind);
  await back.click();
  await expect(review).toBeFocused();
  await expect(catalog.locator(`[data-research-kind="${kind}"]`)).toHaveAttribute(
    'data-research-state',
    'active',
  );
  expect(await scroll()).toBe(offset);
  await shot('project');
  await catalog.getByRole('button', { name: 'Show previous upgrades' }).click();
  expect(await scroll()).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(catalog.locator('.lab-arrow').first()).toBeHidden();
  await shot('portrait');
});

test('ability panels and the active card timer follow the selected Laboratory project', async ({ page }, info) => {
  await boot(page);
  await prepare(page);
  for (const [kind, title] of [['rootrider', 'Crush'], ['babydragon', 'Tantrum']]) {
    await page.setViewportSize({ width: 1024, height: 768 });
    const review = page.locator(`[data-action="research-review:${kind}"]`);
    await review.click();
    const dialog = page.locator('[data-panel="research-review"]');
    const ability = dialog.getByRole('region', { name: 'Special Ability' });
    await expect(ability.locator('strong')).toHaveText(title);
    const start = dialog.locator(`[data-action="research-start:${kind}"]`);
    for (const [width, height] of [[1024, 768], [320, 568], [568, 320], [844, 390]]) {
      await page.setViewportSize({ width, height });
      if (width === 1024) {
        const portrait = await dialog.locator('.lab-portrait').boundingBox();
        const box = await ability.boundingBox();
        expect(Math.abs(box!.y - portrait!.y - portrait!.height)).toBeLessThan(1);
      } else await ability.scrollIntoViewIfNeeded();
      await expect(ability).toBeInViewport({ ratio: 1 });
      await expect(start).toBeInViewport({ ratio: 1 });
      await ability.locator('img').evaluate((img: HTMLImageElement) => img.decode());
      await page.screenshot({ path: info.outputPath(kind + '-' + width + '.png') });
    }
    if (kind === 'babydragon') await start.click();
    await dialog.locator('[data-action="panel-back"]').click();
    await expect(review).toBeFocused();
  }
  const card = page.locator('[data-lab-countdown]');
  const banner = page.locator('.research-banner [data-research]');
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(card).toHaveText(await banner.innerText());
  const node = await card.elementHandle();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.research!.end = m.clock + 3 * 3600_000;
  });
  await expect(banner).toHaveText('3h');
  await expect(card).toHaveText('3h');
  expect(await node!.evaluate(el => el.isConnected)).toBe(true);
  const portrait = page.locator('.research-banner .lab-illustration');
  await expect(portrait).toBeInViewport({ ratio: 1 });
  expect((await portrait.boundingBox())!.height).toBeGreaterThanOrEqual(60);
  await page.screenshot({ path: info.outputPath('timer.png') });
});

test('spell review shows the actual gain above unchanged stats without spending', async ({ page }, info) => {
  await boot(page);
  await prepare(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.spellLevels = { ...m.state.spellLevels, haste: 6, earthquake: 5, poison: 13 };
    hud.render();
  });
  for (const [kind, gain, count] of [
    ['haste', '4 tiles → 5 tiles', 1],
    ['earthquake', '0% → 5%', 1],
    ['poison', '400', 0],
  ] as const) {
    const open = page.locator(`[data-action="research-review:${kind}"]`);
    await open.click();
    const panel = page.locator('.research-review');
    const first = panel.locator('.lab-stat').first();
    await expect(first).toContainText(gain);
    await expect(panel.locator('.stat-gain')).toHaveCount(count);
    await panel.locator('img').evaluateAll(images => Promise.all(images.map(img => (img as HTMLImageElement).decode())));
    for (const [width, height] of [[1024, 768], [320, 568], [568, 320], [844, 390]]) {
      await page.setViewportSize({width, height});
      const art = await panel.locator('.lab-spell').boundingBox();
      expect(art!.width).toBeLessThanOrEqual(208);
      expect(art!.height).toBeLessThanOrEqual(225);
      await expect(first.locator('.stat-bar')).toBeInViewport({ratio: 1});
      await expect(panel.locator('.lab-price')).toBeInViewport({ratio: 1});
      expect(await panel.locator('.lab-stat').evaluateAll(rows => rows.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true);
      await page.screenshot({path:info.outputPath(kind + '-' + width + '.png')});
    }
    await page.locator('[data-action="panel-back"]').click();
    await expect(open).toBeFocused();
    await expect(open).toBeInViewport({ratio: 1});
  }
  expect(await page.evaluate(() => window.__game.model.state.dark)).toBe(1e9);
});

test('troop reviews distinguish damage rates, hits, healing and destruction on touch layouts', async ({
  page,
}, info) => {
  await boot(page);
  await prepare(page);
  const dialog = page.locator('[data-panel="research-review"]');
  for (const [kind, labels] of [
    ['balloon', ['Damage per second', 'Damage per hit', 'Damage on destruction']],
    ['healer', ['Healing per second', 'Hero healing per second', 'Healing per pulse']],
    ['wallbreaker', ['Attack damage vs walls', 'Death damage vs walls']],
    [
      'flameflinger',
      ['Direct damage per second', 'Damage per projectile', 'Maximum sustained burn DPS'],
    ],
    ['furnace', ['Direct attack', 'Firemite hitpoints']],
  ] as const) {
    const open = page.locator(`[data-action="research-review:${kind}"]`);
    await open.click();
    for (const label of labels) await expect(dialog.locator('.lab-stats')).toContainText(label);
    if (kind === 'balloon') {
      await expect(dialog.locator('.lab-stat b')).toHaveText([
        '150 → 180',
        '25 → 32',
        '75 → 96',
        '25 → 32',
      ]);
    }
    await dialog
      .locator('img')
      .evaluateAll((images) =>
        Promise.all(images.map((img) => (img as HTMLImageElement).decode())),
      );
    const start = dialog.locator('.lab-price');
    for (const [width, height] of [
      [1024, 768],
      [320, 568],
      [568, 320],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const content = dialog.locator('.lab-review-content');
      await content.evaluate((el) => (el.scrollTop = 0));
      await expect(start).toBeInViewport({ ratio: 1 });
      await expect(dialog.locator('.stat-bar').first()).toBeInViewport({ ratio: 1 });
      expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      if (kind === 'balloon')
        await expect(dialog.locator('.lab-stat').last()).toBeInViewport({ ratio: 1 });
      if (kind === 'balloon' || width === 844)
        await page.screenshot({ path: info.outputPath(kind + '-' + width + '.png') });
      const last = dialog.locator('.lab-stat').last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 1 });
      await expect(start).toBeInViewport({ ratio: 1 });
    }
    await dialog.locator('[data-action="panel-back"]').click();
    await expect(open).toBeFocused();
  }
  expect(await page.evaluate(() => window.__game.model.state.research)).toBeUndefined();
});
