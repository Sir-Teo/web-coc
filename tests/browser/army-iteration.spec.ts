import { expect, test, type Page } from '@playwright/test';
import type { BuildingKind, TroopKind, SpellKind } from '../../src/game/data';
import { mkdirSync, writeFileSync } from 'node:fs';

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const families = ['all', 'elixir', 'dark', 'super', 'siege', 'squads', 'spells'];
const sizes = [
  [390, 844],
  [568, 320],
  [320, 568],
  [844, 390],
  [1440, 960],
];
const evidence = 'output/ui-page-iterations/04-army';

async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
}
async function lateVillage(page: Page) {
  await page.evaluate(async () => {
    const m = window.__game.model;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { maxLevelFor, TROOP_KEYS, maxTroopLevel } = await import('/src/game/data.ts');
    m.townhall!.level = 18;
    for (const kind of [
      'barracks',
      'darkbarracks',
      'spellfactory',
      'darkspellfactory',
      'workshop',
      'squadbarracks',
      'laboratory',
      'camp',
      'darkstorage',
    ] as BuildingKind[]) {
      const level = maxLevelFor(kind, 18);
      const b = m.state.buildings.find((b) => b.kind === kind);
      if (b) b.level = level;
      else m.state.buildings.push(makeBuilding(m.state.nextId++, kind, 32, 32, level));
    }
    for (let i = 0; i < 3; i++)
      m.state.buildings.push(
        makeBuilding(m.state.nextId++, 'camp', 30 - i * 5, 30, maxLevelFor('camp', 18)),
      );
    m.state.troopLevels ??= {};
    for (const k of TROOP_KEYS) m.state.troopLevels[k] = maxTroopLevel(k);
    m.state.dark = 0;
    m.state.superBoosts = { superbarbarian: m.clock + 3600000 };
    m.state.army.superbarbarian = 1;
    m.state.spells.lightning = 1;
    m.addMagicItem('super-potion', 1);
    m.changed();
  });
}
for (const profile of ['starter', 'late'] as const) {
  test(`all Army families, every tile and its real preparation controls: ${profile}`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await boot(page);
    if (profile === 'late') await lateVillage(page);
    await page.locator('.train-add').tap();
    const observations = [];
    mkdirSync(evidence, { recursive: true });
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const family of families) {
        await page.locator('#army-family').selectOption(family);
        const context = `${profile} ${width}×${height} ${family}`;
        const view = await page.locator('.army-strip').evaluate(async (strip) => {
          const { SQUADS, SQUAD_KEYS, isSquad, squadSpace } = await import('/src/game/squads.ts');
          const { unitsThatFit } = await import('/src/game/army.ts');
          const { TROOPS, SPELLS, TROOP_KEYS, SPELL_KEYS } = await import('/src/game/data.ts');
          const m = window.__game.model;
          const box = strip.getBoundingClientRect();
          const header = document.querySelector('.army-head')!;
          const headerBox = header.getBoundingClientRect();
          const problems: string[] = [];
          const cards = [...strip.querySelectorAll<HTMLElement>('.army-tile')].map((tile) => {
            const tileBox = tile.getBoundingClientRect();
            const prepared = tile.querySelector<HTMLElement>('[data-army-count]')!;
            const [type, key] = prepared.dataset.armyCount!.split(':');
            const troop = type !== 'spell';
            const kind = key as TroopKind;
            const spell = key as SpellKind;
            const def = isSquad(key) ? SQUADS[key] : troop ? TROOPS[kind] : SPELLS[spell];
            const count = troop ? (m.state.army[kind] ?? 0) : m.state.spells[spell];
            const issue = isSquad(key)
              ? m.squadTrainingIssue(key)
              : troop
                ? m.troopTrainingIssue(kind)
                : m.spellTrainingIssue(spell);
            const room = isSquad(key)
              ? issue
                ? 0
                : unitsThatFit(
                    m.capacity - m.armySize - m.queuedSize,
                    squadSpace(key, m.squadLevel(key)),
                  )
              : troop
                ? m.troopRoom(kind)
                : m.spellRoom(spell);
            const add = tile.querySelector<HTMLButtonElement>(
              `[data-action="${troop ? 'train' : 'brew'}:${key}"]`,
            )!;
            const fill = tile.querySelector<HTMLButtonElement>('[data-army-fill]')!;
            const remove = tile.querySelector<HTMLButtonElement>(
              `[data-action="remove-${type}:${key}"]`,
            )!;
            const removeAll = tile.querySelector<HTMLButtonElement>(
              `[data-action="remove-all-${type}:${key}"]`,
            )!;
            const info = tile.querySelector<HTMLButtonElement>('.troop-info-button')!;
            const description = (message: string) => problems.push(`${key}: ${message}`);
            if (
              !tile
                .querySelector('h3')!
                .textContent!.includes(troop ? def.name : def.name.replace(' Spell', ''))
            )
              description('name');
            if (
              prepared.textContent !== String(count) ||
              tile.dataset.armyPrepared !== String(count > 0)
            )
              description('prepared count');
            if (add.disabled !== !room || tile.querySelector('.training-face') !== add)
              description('add eligibility');
            if (
              issue &&
              (tile.querySelector('.training-reason')?.textContent !== issue.label ||
                add.title !== issue.message)
            )
              description('unlock reason');
            if (
              fill.disabled !== !room ||
              fill.textContent!.trim() !== (room ? `Fill +${room}` : 'Fill')
            )
              description('fill quote');
            if (remove.disabled !== !count || removeAll.disabled !== !(count > 1))
              description('remove eligibility');
            if (info.disabled || info.getAttribute('aria-label') !== `About ${def.name}`)
              description('info action');
            if (tile.dataset.training === 'siege') {
              if (tile.querySelector('[data-action^="train-five:"]'))
                description('invalid siege batch');
            } else if (troop) {
              const five = tile.querySelector<HTMLButtonElement>(
                `[data-action="train-five:${key}"]`,
              )!;
              if (five.disabled !== room < 5) description('five eligibility');
            }
            const controls = [...tile.querySelectorAll<HTMLButtonElement>('button')].map((b) => {
              const r = b.getBoundingClientRect();
              return {
                action: b.dataset.action,
                text: b.innerText,
                enabled: !b.disabled,
                overflow: b.scrollWidth - b.clientWidth,
                clipped:
                  !r.width || !r.height
                    ? !(b.disabled && issue && !count && b.closest('.army-bulk'))
                    : r.left < tileBox.left - 1 ||
                      r.right > tileBox.right + 1 ||
                      r.bottom > tileBox.bottom + 1,
                below: r.bottom > box.bottom + 1,
              };
            });
            if (controls.some((c) => c.clipped || c.overflow > 1)) description('clipped control');
            return { key, type, count, room, locked: !!issue, controls };
          });
          const headerProblems = [...header.querySelectorAll<HTMLElement>('button,input,select')]
            .filter((el) => {
              // The prepared army is a horizontal strip. Check each chip at its
              // reachable position, including those beyond the initial viewport.
              const rail = el.closest<HTMLElement>('.army-overview-chips');
              if (rail && rail.clientWidth) {
                const previous = rail.scrollLeft;
                const bounds = rail.getBoundingClientRect();
                rail.scrollLeft += el.getBoundingClientRect().left - bounds.left;
                const chip = el.getBoundingClientRect();
                rail.scrollLeft = previous;
                if (chip.left < bounds.left - 1 || chip.right > bounds.right + 1) return true;
              }
              const r = (rail ?? el).getBoundingClientRect();
              return r.left < headerBox.left - 1 || r.right > headerBox.right + 1;
            })
            .map((el) => el.id || el.dataset.action);
          const tools = [...strip.querySelectorAll<HTMLButtonElement>('.army-actions button')].map(
            (el) => ({
              action: el.dataset.action,
              visible: el.getBoundingClientRect().bottom <= box.bottom + 1,
              written: !!el.getAttribute('aria-label'),
            }),
          );
          return {
            cards,
            problems,
            headerProblems,
            tools,
            roster: [...TROOP_KEYS, ...SPELL_KEYS, ...(m.townhallLevel >= 8 ? SQUAD_KEYS : [])],
            stripHeight: strip.clientHeight,
            stripScroll: strip.scrollHeight,
          };
        });
        expect(view.cards.length, context).toBeGreaterThan(0);
        expect(view.problems, context).toEqual([]);
        expect(view.headerProblems, context).toEqual([]);
        expect(
          view.tools.filter((x) => !x.visible || !x.written),
          context,
        ).toEqual([]);
        observations.push({ profile, width, height, family, ...view });
        if (family === 'all')
          expect(view.cards.map((card) => card.key).sort(), context).toEqual(view.roster.sort());
      }
    }
    writeFileSync(`${evidence}/verified-${profile}.json`, JSON.stringify(observations, null, 2));
  });
}

test('filters and shortcuts reset both axes; compact touch can reach Super Troop options', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Native touch injection uses CDP.');
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page);
  await lateVillage(page);
  await page.locator('.train-add').tap();
  const strip = page.locator('.army-strip');
  await strip.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
    el.scrollTop = el.scrollHeight;
  });
  expect(await strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  await page.locator('#army-family').selectOption('super');
  expect(await strip.evaluate((el) => [el.scrollLeft, el.scrollTop])).toEqual([0, 0]);
  const tile = strip.locator('.army-tile').first();
  const rect = (await tile.boundingBox())!;
  const box = (await strip.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = rect.x + 20;
  const y = box.y + box.height - 17;
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, id: 1 }],
  });
  for (let step = 1; step <= 7; step++) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: y - step * 13, id: 1 }],
    });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => strip.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
  // Chromium may consume the first tap during a kinetic fling to stop it.
  // Let the real touch scroll settle before activating a separate header control.
  await expect
    .poll(async () => {
      const position = await strip.evaluate((el) => el.scrollTop);
      await page.waitForTimeout(250);
      return (await strip.evaluate((el) => el.scrollTop)) === position;
    })
    .toBe(true);
  await page.locator('[data-action="army-jump:troops"]').tap();
  await expect.poll(() => strip.evaluate((el) => [el.scrollLeft, el.scrollTop])).toEqual([0, 0]);
  await expect(strip.locator('[data-action="clear-army"]')).toBeInViewport({ ratio: 1 });
  await page.locator('#army-search').fill('no match');
  await expect(strip.locator('.army-empty')).toBeVisible();
  await strip.locator('[data-action="army-filter-clear"]').tap();
  await expect(page.locator('#army-search')).toHaveValue('');
  await expect(page.locator('#army-family')).toHaveValue('all');
  await page.locator('[data-action="army-jump:spells"]').tap();
  await expect(strip.locator('[data-action="brew:lightning"]')).toBeInViewport({ ratio: 0.8 });
  await page.locator('[data-action="army-jump:troops"]').tap();
  await expect(strip.locator('[data-action="heroes"]')).toBeInViewport({ ratio: 1 });
  await session.detach();
});

test('held preparation updates housing live, stops at capacity and retains unavailable prepared units', async ({
  page,
}) => {
  await boot(page);
  await page.locator('.train-add').tap();
  const header = page.locator('[data-action="army-jump:troops"]');
  const add = page.locator('[data-action="train:swordsman"]');
  await add.hover();
  await page.mouse.down();
  await expect(header).toHaveAttribute('data-capacity-state', 'full');
  await expect(header).toHaveAttribute('aria-description', 'Housing full');
  const fill = page.locator('[data-action="train-fill:swordsman"]');
  await expect(fill).toHaveText('Fill');
  await expect(fill).toHaveAccessibleName(/Fill: add 0 .*0 housing spaces/);
  await expect(fill).toBeDisabled();
  await expect(fill).toHaveCSS('border-image-source', /button-disabled.png/);
  await expect(page.locator('[data-action="train-five:swordsman"]')).toBeDisabled();
  await page.waitForTimeout(350);
  expect(await page.evaluate(() => window.__game.model.armySize)).toBe(
    await page.evaluate(() => window.__game.model.capacity),
  );
  await page.mouse.up();
  await expect(add).toBeDisabled();
  const tile = page.locator('.army-tile').filter({ has: add });
  await expect(tile.locator('.army-prepared-count')).toContainText('ready');
  await expect(tile).toHaveAttribute('data-army-prepared', 'true');
  await tile.locator('[data-action="remove-troop:swordsman"]').tap();
  await expect(add).toBeEnabled();
  await expect(fill).toHaveText('Fill +1');
  await expect(fill).toHaveCSS('border-image-source', /button-green.png/);
  const clear = tile.locator('[data-action="remove-all-troop:swordsman"]');
  await expect(clear).toHaveCSS('border-image-source', /button-red.png/);
  await clear.tap();
  await expect(tile).toHaveAttribute('data-army-prepared', 'false');

  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.army.wizard = 2;
    m.state.spells.rage = 1;
    m.changed();
  });
  await page.locator('#army-show').selectOption('ready');
  const wizard = page
    .locator('.army-tile')
    .filter({ has: page.locator('[data-action="train:wizard"]') });
  await expect(wizard).toHaveAttribute('data-army-state', 'locked');
  await expect(wizard).toHaveAttribute('data-army-prepared', 'true');
  await expect(wizard.locator('.army-prepared-count')).toHaveText('2 ready');
  await expect(wizard.locator('[data-action="remove-all-troop:wizard"]')).toBeEnabled();
  await expect(page.locator('[data-action="brew:rage"]')).toBeDisabled();
  await expect(page.locator('[data-action="army-jump:spells"]')).toHaveAttribute(
    'data-capacity-state',
    'over-capacity',
  );
  await expect(page.locator('.army-over-capacity')).toContainText('Deploy or remove spells');
});

test('holding Add and Remove on squads and spells stops at the actual limits', async ({ page }) => {
  await boot(page);
  await lateVillage(page);
  await page.evaluate(() => window.__game.model.clearArmy());
  await page.locator('.train-add').tap();
  for (const [type, verb, kind] of [
    ['squad', 'train', 'barchersquad'],
    ['spell', 'brew', 'rage'],
  ]) {
    await page.locator('#army-family').selectOption(type + 's');
    const tile = page
      .locator('.army-tile')
      .filter({ has: page.locator(`[data-action="${verb}:${kind}"]`) });
    const counter = tile.locator('[data-army-count]');
    const room = Number((await tile.locator('[data-army-fill]').innerText()).split('+')[1]);
    expect(room).toBeGreaterThan(1);
    for (const [action, expected] of [
      [verb, room],
      ['remove-' + type, 0],
    ] as const) {
      const target = tile.locator(`[data-action="${action}:${kind}"]`);
      await target.hover();
      await page.mouse.down();
      try {
        await expect(counter).toHaveText(String(expected), { timeout: 6500 });
        await expect(target).toBeVisible();
      } finally {
        await page.mouse.up();
      }
      await expect(target).toBeDisabled();
      await expect(counter).toHaveText(String(expected));
    }
  }
});

test('compact Army pickers fit their longest labels without shrinking the search prompt', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page);
  await page.locator('.train-add').tap();
  await page.getByLabel('Army availability').selectOption('unlocked');
  const search = page.getByRole('searchbox', { name: 'Search troops and spells' });
  expect(
    await search.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  const clipped = await page.locator('.army-filters').evaluate(async (filters) => {
    await document.fonts.ready;
    const context = document.createElement('canvas').getContext('2d')!;
    return [...filters.querySelectorAll<HTMLInputElement | HTMLSelectElement>('select,input')]
      .filter((control) => {
        const style = getComputedStyle(control);
        const usableWidth =
          control.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        // The prompt has its own, smaller size on narrow phones.
        const { fontSize } = getComputedStyle(
          control,
          control instanceof HTMLInputElement ? '::placeholder' : undefined,
        );
        context.font = `${style.fontWeight} ${fontSize} ${style.fontFamily}`;
        const labels =
          control instanceof HTMLSelectElement
            ? [...control.options].map((option) => option.label)
            : [control.placeholder];
        return labels.some((label) => context.measureText(label).width > usableWidth + 1);
      })
      .map((control) => control.id);
  });
  expect(clipped).toEqual([]);
  await expect(page.getByLabel('Army family')).toHaveCSS('background-image', /url\(/);
  await page.getByLabel('Army family').selectOption('elixir');
  await expect(page.locator('.army-tile[data-army-prepared="true"]').first()).toBeVisible();
});

test('transient notices stay clear of Shop tabs and Army actions in compact landscape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page);
  for (const [launcher, drawer] of [
    ['.shop-btn', 'shop'],
    ['.train-add', 'army'],
  ]) {
    await page.evaluate(() => window.__game.hud.toast('Diggy is ready at the Pet House!'));
    await page.locator(launcher).tap();
    const toast = page.locator('#toast');
    await expect(toast).toHaveClass('show');
    await expect
      .poll(() =>
        toast.evaluate((el) => {
          const message = el.getBoundingClientRect();
          const sheet = document.querySelector('.drawer-sheet')!.getBoundingClientRect();
          // Build reserves space beside the wallet. Army leaves the map above it.
          return (
            message.top >= 0 &&
            message.left >= 0 &&
            message.bottom <= innerHeight &&
            message.right <= innerWidth &&
            (message.bottom <= sheet.top ||
              message.top >= sheet.bottom ||
              message.right <= sheet.left ||
              message.left >= sheet.right)
          );
        }),
      )
      .toBe(true);
    if (drawer === 'shop') {
      await page.getByRole('tab', { name: 'Resources' }).tap();
      await expect(page.getByRole('tab', { name: 'Resources' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    } else {
      const remove = page.locator('[data-action="remove-troop:swordsman"]');
      const count = page.locator('[data-army-count="troop:swordsman"]');
      const before = Number(await count.textContent());
      await expect(remove).toBeInViewport({ ratio: 1 });
      await remove.tap();
      await expect(count).toHaveText(String(before - 1));
    }
    await page.locator('[data-action="close-drawer"]').tap();
  }
});

test('every Super Troop quote, availability filter, cancellation and potion action agrees with the model', async ({
  page,
}) => {
  await boot(page);
  await lateVillage(page);
  await page.locator('.train-add').tap();
  await page.locator('#army-show').selectOption('unlocked');
  const unlocked = await page.evaluate(async () => {
    const { TROOP_KEYS, SPELL_KEYS } = await import('/src/game/data.ts');
    const { SQUAD_KEYS } = await import('/src/game/squads.ts');
    const m = window.__game.model;
    return (
      SQUAD_KEYS.filter((k) => !m.squadTrainingIssue(k)).length +
      TROOP_KEYS.filter((k) => m.troopUnlocked(k)).length +
      SPELL_KEYS.filter((k) => m.spellUnlocked(k)).length
    );
  });
  await expect(page.locator('.army-tile')).toHaveCount(unlocked);
  await page.locator('#army-show').selectOption('all');
  await page.locator('#army-family').selectOption('super');
  await expect(page.locator('.army-tile')).toHaveCount(17);
  const mismatches = await page.locator('.army-tile').evaluateAll(async (tiles) => {
    const { superOriginal, superLicence, superMinimum } =
      await import('/src/game/special-troops.ts');
    const m = window.__game.model;
    const problems: string[] = [];
    for (const tile of tiles) {
      const kind = tile
        .querySelector<HTMLElement>('[data-army-count]')!
        .dataset.armyCount!.split(':')[1] as TroopKind;
      const original = superOriginal(kind)!;
      const cost = Number(superLicence(kind)?.ResourceCost);
      const active = (m.state.superBoosts?.[kind] ?? 0) > m.clock;
      const boost = tile.querySelector<HTMLButtonElement>('[data-action^="boost-super:"]');
      const potion = tile.querySelector<HTMLButtonElement>('[data-action^="super-potion:"]');
      const cancel = tile.querySelector<HTMLButtonElement>(
        '[data-action^="super-cancel-request:"]',
      );
      const eligible =
        m.townhallLevel >= m.superMinimumTownHall(kind) &&
        m.troopLevel(original) >= superMinimum(kind) &&
        !m.superBoostCapacityIssue(kind);
      if (active) {
        if (boost || potion || !cancel || cancel.disabled) problems.push(kind + ': active actions');
      } else {
        if (!boost || !potion || cancel) problems.push(kind + ': inactive actions');
        else {
          if (!boost.innerText.includes(cost.toLocaleString('en-US')))
            problems.push(kind + ': boost price');
          const currencyPossible = m.state.dark >= cost || m.resourceCap('dark') >= cost;
          if (boost.disabled !== !(eligible && currencyPossible) || potion.disabled !== !eligible)
            problems.push(kind + ': boost eligibility');
          if (
            eligible &&
            currencyPossible &&
            !boost.getAttribute('aria-description')?.includes('Need Dark Elixir')
          )
            problems.push(kind + ': wallet explanation');
        }
      }
    }
    return problems;
  });
  expect(mismatches).toEqual([]);
  await page.locator('#army-search').fill('Super Barbarian');
  const tile = page.locator('.army-tile').first();
  await tile.locator('[data-action="super-cancel-request:superbarbarian"]').tap();
  const stop = page.locator('[data-panel=super-stop]');
  await expect(stop).toContainText('You will not be refunded');
  await expect(stop).toContainText('Remove 1 × Super Barbarian');
  await stop.locator('[data-action="close"]').tap();
  await expect(tile.locator('[data-army-count="troop:superbarbarian"]')).toHaveText('1');
  await tile.locator('[data-action="super-cancel-request:superbarbarian"]').tap();
  await stop.locator('[data-action="super-cancel-confirm:superbarbarian"]').tap();
  await expect(tile.locator('[data-army-count="troop:superbarbarian"]')).toHaveText('0');
  await expect(tile.locator('[data-action="train:superbarbarian"]')).toBeDisabled();
  await tile.locator('[data-action="super-potion:superbarbarian"]').tap();
  await page.locator('[data-action="super-use:superbarbarian"]').tap();
  await expect(tile.locator('[data-action="train:superbarbarian"]')).toBeEnabled();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('super-potion'))).toBe(0);
  await page.locator('#army-search').fill('Super Minion');
  await page.locator('[data-action="boost-super:superminion"]').tap();
  await page.locator('[data-action="super-buy:superminion"]').tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(page.locator('#army-search')).toHaveValue('Super Minion');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.army.swordsman = m.capacity + 1;
    m.addMagicItem('power-potion', 1);
    m.usePotion('power-potion');
    m.changed();
  });
  await expect(page.locator('.army-over-capacity')).toContainText('Your troops are kept');
  await expect(page.locator('.army-over-capacity')).toContainText('Power Potion');
  await expect(page.locator('[data-siege-reserve]')).toBeVisible();
});

test('every trainable stack can be added, filled and removed from the tile and lineup', async ({
  page,
}, info) => {
  await boot(page);
  await lateVillage(page);
  await page.evaluate(async () => {
    const { model: m } = window.__game;
    const { maxLevelFor } = await import('/src/game/data.ts');
    m.townhall!.level = 19;
    for (const b of m.state.buildings) {
      if (
        [
          'barracks',
          'darkbarracks',
          'workshop',
          'spellfactory',
          'darkspellfactory',
          'squadbarracks',
        ].includes(b.kind)
      )
        b.level = maxLevelFor(b.kind, 19);
    }
    m.clearArmy();
  });
  await page.locator('.train-add').tap();
  const rows = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { TROOP_KEYS, SPELL_KEYS, TROOPS, SPELLS, isSpellKind } =
      await import('/src/game/data.ts');
    const { SQUAD_KEYS, SQUADS, isSquad } = await import('/src/game/squads.ts');
    const { superOriginal } = await import('/src/game/special-troops.ts');
    const rows = [];
    for (const kind of [...TROOP_KEYS, ...SQUAD_KEYS, ...SPELL_KEYS]) {
      const spell = isSpellKind(kind);
      const squad = isSquad(kind);
      if (!spell && !squad && superOriginal(kind))
        m.state.superBoosts = { [kind]: m.clock + 3600000 };
      const type = spell ? 'spell' : squad ? 'squad' : 'troop';
      const verb = spell ? 'brew' : 'train';
      const name = (spell ? SPELLS[kind] : squad ? SQUADS[kind] : TROOPS[kind]).name;
      const stock = () => (spell ? m.state.spells[kind] : (m.state.army[kind] ?? 0));
      const room = spell ? m.spellRoom(kind) : m.troopRoom(kind);
      if (!room || stock()) throw Error(`${kind}: expected an empty unlocked stack`);
      // Filter before exercising each stack so the drawer only patches matching cards.
      const field = document.querySelector<HTMLInputElement>('#army-search')!;
      field.value = name;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      const actions: string[] = [];
      function use(action: string, expected: number, parent = '.army-tile') {
        const button = document.querySelector<HTMLButtonElement>(
          `${parent} [data-action="${action}:${kind}"]`,
        );
        if (!button || button.disabled || !button.offsetWidth)
          throw Error(`${kind}: unavailable ${action}`);
        button.click();
        hud.render();
        const count = document.querySelector(`[data-army-count="${type}:${kind}"]`);
        if (stock() !== expected || count?.textContent !== String(expected))
          throw Error(
            `${kind} after ${action}: expected ${expected}, got ${stock()} / ${count?.textContent}`,
          );
        actions.push(action);
      }
      use(verb, 1);
      use(squad ? 'remove-squad' : 'lineup-' + type, 0, '.army-overview-chips');
      if (!spell && room >= 5) use('train-five', 5);
      if (spell || room !== 5) use(verb + '-fill', room);
      const full = document.querySelector<HTMLButtonElement>(`[data-action="${verb}:${kind}"]`);
      if (!full?.disabled) throw Error(kind + ' still enabled at capacity');
      use('remove-' + type, room - 1);
      if (room > 1) use('remove-' + (room > 2 ? 'all-' : '') + type, 0);
      rows.push({ kind, name, room, type, actions });
    }
    return rows;
  });
  writeFileSync(info.outputPath('preparation.json'), JSON.stringify(rows, null, 2));
});
