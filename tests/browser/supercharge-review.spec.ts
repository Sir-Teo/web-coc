import { test, expect, type Page } from '@playwright/test';

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});

const evidence = 'output/menu-evidence/building-info-19';
const open = (page: Page) => page.locator('.building-menu [data-action^="supercharge:"]');
const review = (page: Page) => page.locator('[data-panel="building-upgrade"]');
const pay = (page: Page) => review(page).locator('[data-action="confirm-upgrade"]');

async function boot(page: Page, dark = 500000) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async (dark) => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { BUILDINGS } = await import('/src/game/data.ts');
    m.state.settings.reducedMotion = true;
    m.townhall!.level = 18;
    m.state.dark = dark;
    m.state.gems = 5000;
    const b = makeBuilding(m.state.nextId++, 'monolith', 30, 30, 5);
    m.state.buildings.push(
      b,
      makeBuilding(m.state.nextId++, 'darkstorage', 34, 30, BUILDINGS.darkstorage.maxLevel),
    );
    m.selected = b.id;
    hud.render();
  }, dark);
}
const read = (page: Page) =>
  page.evaluate(() => {
    const m = window.__game.model;
    const b = m.state.buildings.find((b) => b.kind === 'monolith')!;
    return {
      dark: m.state.dark,
      gems: m.state.gems,
      busy: m.busy,
      level: b.level,
      charge: b.supercharge ?? 0,
      job: b.improving ?? null,
      seconds: b.upgradeEnd ? (b.upgradeEnd - b.upgradeStart!) / 1000 : 0,
    };
  });

test('review the two charge stages, learn the rules and spend only on confirmation', async ({
  page,
}) => {
  await boot(page);
  const before = await read(page);
  await open(page).tap();
  const dialog = review(page);
  await expect(dialog).toHaveAccessibleName('Supercharge Monolith to Charge 1?');
  await expect(pay(page)).toHaveAccessibleName(
    'Supercharge Monolith to Charge 1 for 220,000 Dark Elixir',
  );
  await expect(dialog.locator('.charge-time')).toContainText('5d');
  const dps = dialog.locator('[data-stat="Damage per second"]');
  const hp = dialog.locator('[data-stat="Hitpoints"]');
  await expect(dps).toHaveAttribute('data-change', 'better');
  await expect(dps).toContainText('225 → 235');
  await expect(hp).toHaveAttribute('data-change', 'same');
  await expect(dialog.locator('.stone-reward')).toContainText('+10 Sparky Stones');
  await expect(dialog.locator('.charge-art > img')).toHaveAttribute('alt', 'Monolith level 5');
  await expect(dialog.locator('.charge-title')).toHaveCSS('color', 'rgb(0, 255, 255)');
  for (const [width, height] of [
    [1440, 900],
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(pay(page)).toBeInViewport({ ratio: 1 });
    const portrait = (await dialog.locator('.charge-art > img').boundingBox())!;
    const reward = (await dialog.locator('.stone-reward').boundingBox())!;
    expect(reward.y).toBeGreaterThanOrEqual(portrait.y + portrait.height - 1);
    await expect(dialog.locator('.close-btn')).toBeInViewport({ ratio: 1 });
    expect(
      await dialog.evaluate((el) =>
        [
          el,
          ...el.querySelectorAll<HTMLElement>(
            'button,.charge-art,.charge-time,.charge-stats,.panel-heading,.upgrade-footer',
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.className),
      ),
      String(width),
    ).toEqual([]);
    await page.screenshot({ path: `${evidence}/charge${width}.png`, animations: 'disabled' });
  }
  await dialog.locator('.close-btn').focus();
  await page.keyboard.press('Tab');
  await expect(dialog.locator('summary')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog.locator('details p').last()).toContainText('new upgrade level');
  await dialog.locator('summary').tap();
  await dialog.locator('.close-btn').tap();
  await expect(open(page)).toBeFocused();
  expect(await read(page)).toEqual(before);
  await open(page).tap();
  await pay(page).evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
  await expect(dialog).toHaveCount(0);
  expect(await read(page)).toEqual({
    ...before,
    dark: 280000,
    busy: 1,
    job: 'supercharge',
    seconds: 432000,
  });
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.state.buildings.find((b) => b.id === m.selected)!.upgradeEnd!);
    hud.toast('');
  });
  await open(page).tap();
  await expect(dialog).toHaveAccessibleName('Supercharge Monolith to Charge 2?');
  await expect(hp).toHaveAttribute('data-change', 'better');
  await expect(dps).toHaveAttribute('data-change', 'same');
  await expect(dialog.locator('[data-earned="true"]')).toHaveCount(1);
  await expect(pay(page)).toContainText('200,000');
  await expect(dialog.locator('.charge-time')).toContainText('7d');
});

test('a gem offer returns to the exact charge and confirms only the missing amount', async ({
  page,
}) => {
  await boot(page, 219900);
  const before = await read(page);
  await open(page).tap();
  await expect(pay(page)).toHaveAttribute('data-quote-state', 'short');
  await pay(page).tap();
  await expect(page.locator('.shortfall-body')).toContainText('100 Dark Elixir');
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(pay(page)).toBeFocused();
  expect(await read(page)).toEqual(before);
  await pay(page).tap();
  const gems = await page.evaluate(() => window.__game.model.shortfallOffer!.gems);
  await page.locator('[data-action="shortfall-buy"]').tap();
  await expect(review(page)).toHaveCount(0);
  expect(await read(page)).toEqual({
    ...before,
    dark: 0,
    gems: before.gems - gems,
    busy: 1,
    job: 'supercharge',
    seconds: 432000,
  });
});

test('a change in builder availability or charge invalidates the displayed decision', async ({
  page,
}) => {
  await boot(page);
  await open(page).tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    for (const b of m.state.buildings.filter((b) => b.kind === 'builder')) b.constructing = true;
    hud.updateLive();
  });
  await expect(pay(page)).toBeDisabled();
  await expect(review(page)).toContainText('All builders are busy.');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    for (const b of m.state.buildings.filter((b) => b.kind === 'builder')) b.constructing = false;
    hud.updateLive();
  });
  await expect(pay(page)).toBeEnabled();
  await pay(page).evaluate((el: HTMLButtonElement) => {
    const m = window.__game.model;
    m.state.buildings.find((b) => b.id === m.selected)!.supercharge = 1;
    el.click();
  });
  await expect(pay(page)).toHaveCount(0);
  await expect(review(page)).toContainText('building or price changed');
  expect(await read(page)).toMatchObject({ dark: 500000, charge: 1, job: null });
});

test('all current Supercharge stages show real bonuses and reachable prices on compact screens', async ({
  page,
}) => {
  await boot(page);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(async () => {
      const { model: m, hud } = window.__game;
      const { makeBuilding } = await import('/src/game/model.ts');
      const { BUILDINGS, BUILDING_KEYS } = await import('/src/game/data.ts');
      const { superchargeQuote } = await import('/src/game/native-supercharge.ts');
      m.state.gold = m.state.dark = 100000000;
      const problems: string[] = [];
      let stages = 0;
      for (const kind of BUILDING_KEYS) {
        for (let earned = 0; earned < 2; earned++) {
          const q = superchargeQuote(kind, earned);
          if (!q) continue;
          stages++;
          const b = makeBuilding(m.state.nextId++, kind, 20, 30, BUILDINGS[kind].maxLevel);
          if (earned) b.supercharge = earned;
          m.state.buildings.push(b);
          m.selected = b.id;
          hud.render();
          document
            .querySelector<HTMLButtonElement>('.building-menu [data-action^="supercharge:"]')!
            .click();
          const el = document.querySelector<HTMLElement>('[data-panel="building-upgrade"]')!;
          const pay = el.querySelector<HTMLButtonElement>('.upgrade-purchase')!;
          const key = kind + ' ' + q.charge;
          const improved = el.querySelectorAll('[data-change="better"]');
          if (
            !improved.length ||
            (earned === 1 && !el.querySelector('[data-stat="Hitpoints"][data-change="better"]'))
          )
            problems.push(key + ' stats');
          if (!pay.textContent!.includes(q.cost.toLocaleString('en-US')) || pay.disabled)
            problems.push(key + ' price');
          for (const target of el.querySelectorAll<HTMLElement>(
            '.upgrade-purchase,.upgrade-purchase span,.panel-heading,.charge-stats,.charge-time,.close-btn',
          )) {
            const r = target.getBoundingClientRect();
            if (
              r.top < 0 ||
              r.bottom > innerHeight + 1 ||
              target.scrollWidth > target.clientWidth + 1 ||
              (!target.matches('.charge-stats') && target.scrollHeight > target.clientHeight + 1)
            )
              problems.push(key + ' ' + target.className);
          }
          el.querySelector<HTMLButtonElement>('.close-btn')!.click();
          m.state.buildings.pop();
        }
      }
      return { stages, problems };
    });
    expect(result, String(width)).toEqual({ stages: 14, problems: [] });
  }
});
