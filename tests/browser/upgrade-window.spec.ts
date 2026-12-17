import { test, expect, type Page } from '@playwright/test';

test.use({
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
  viewport: { width: 844, height: 390 },
});

async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.selected = m.townhall!.id;
    m.state.settings.reducedMotion = true;
    hud.render();
  });
}

const evidence = 'output/menu-evidence/upgrade-window-19';
test('Town Hall review shows the next village tier and keeps payment separate from opening', async ({
  page,
}) => {
  await boot(page);
  const read = () =>
    page.evaluate(() => {
      const { model: m } = window.__game;
      return [m.state.gold, m.state.gems, m.busy, m.townhall!.upgradeEnd ?? null, m.selected];
    });
  const before = await read();
  const open = page.locator('.building-menu [data-action^="upgrade:"]');
  const dialog = page.getByRole('dialog', { name: 'Upgrade to level 3?' });
  await open.tap();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.upgrade-additions')).toContainText('Laboratory');
  await expect(dialog.locator('.upgrade-stats')).toContainText('Hitpoints');
  await expect(dialog.locator('.upgrade-time')).toContainText('30m');
  const buy = dialog.locator('[data-action="confirm-upgrade"]');
  await expect(buy).toContainText('4,000');
  await expect(buy).toHaveAttribute('data-quote-state', 'short');
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 568],
    [568, 320],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(buy).toBeInViewport({ ratio: 1 });
    const close = dialog.locator('.close-btn');
    await expect(close).toBeInViewport({ ratio: 1 });
    const tiles = await dialog
      .locator('.upgrade-additions li')
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().width));
    expect(tiles.length).toBe(10);
    expect(Math.min(...tiles)).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: `${evidence}/hall${width}.png`, animations: 'disabled' });
    expect(
      await dialog.evaluate((el) =>
        [
          el,
          ...el.querySelectorAll<HTMLElement>(
            '.modal-body, .upgrade-preview, .upgrade-stats, button',
          ),
        ]
          .filter((t) => t.scrollWidth > t.clientWidth + 1)
          .map((t) => t.className),
      ),
    ).toEqual([]);
    for (const target of [close, buy]) {
      const r = (await target.boundingBox())!;
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
    }
  }
  await dialog.locator('.close-btn').tap();
  await expect(open).toBeFocused();
  expect(await read()).toEqual(before);
  await open.tap();
  await buy.tap();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(dialog).toBeVisible();
  await expect(buy).toBeFocused();
  expect(await read()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await read()).toEqual(before);
});

test('payment rechecks the selected building, price and builder availability', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.elixir = 5000;
    m.selected = m.state.buildings.find((b) => b.kind === 'goldmine')!.id;
    hud.render();
  });
  const open = page.locator('.building-menu [data-action^="upgrade:"]');
  await open.tap();
  const buy = page.locator('[data-action="confirm-upgrade"]');
  await expect(buy).toHaveAttribute('data-quote-state', 'ready');
  await page.evaluate(async () => {
    const images = ['frame', 'buy', 'close', 'time', 'stats'].map((key) => {
      const image = new Image();
      image.src = '/assets/hud-native/v19/upgrade-' + key + '.png';
      return image.decode();
    });
    await Promise.all(images);
  });
  await page.screenshot({ path: `${evidence}/mine844.png`, animations: 'disabled' });
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    for (const b of m.state.buildings.filter((b) => b.kind === 'cannon').slice(0, m.builders))
      b.upgradeEnd = m.clock + 300000;
    hud.updateLive();
  });
  await expect(buy).toBeDisabled();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    for (const b of m.state.buildings) b.upgradeEnd = undefined;
    hud.updateLive();
  });
  await expect(buy).toBeEnabled();
  // Change the price between the last paint and the click.
  const after = await page.evaluate(() => {
    const { model: m } = window.__game;
    const b = m.state.buildings.find((v) => v.id === m.selected)!;
    b.level++;
    document.querySelector<HTMLButtonElement>('[data-action="confirm-upgrade"]')!.click();
    return [m.state.elixir, m.busy, !!b.upgradeEnd];
  });
  expect(after).toEqual([5000, 0, false]);
  await expect(buy).toHaveCount(0);
  await page.keyboard.press('Escape');
  await open.tap();
  await buy.tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.building-menu [data-action^="finish:"]')).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.busy)).toBe(1);
});

test('late building reviews keep the full price, currency and reachable controls on small screens', async ({
  page,
}) => {
  await boot(page);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(async () => {
      const { BUILDING_KEYS, BUILDINGS } = await import('/src/game/data.ts');
      const { makeBuilding } = await import('/src/game/model.ts');
      const { model: m, hud, scene } = window.__game;
      scene.paused = true;
      const issues: string[] = [];
      const original = structuredClone(m.state);
      let checked = 0;
      m.state.gold = m.state.elixir = m.state.dark = 200_000_000;
      m.townhall!.level = 18;
      for (const kind of BUILDING_KEYS) {
        if (kind === 'wall' || kind === 'townhall' || BUILDINGS[kind].maxLevel < 2) continue;
        const b = makeBuilding(2000, kind, 22, 22, BUILDINGS[kind].maxLevel - 1);
        m.state.buildings.push(b);
        m.selected = b.id;
        hud.render();
        const open = document.querySelector<HTMLButtonElement>('[data-action="upgrade:2000"]');
        open?.click();
        const dialog = document.querySelector<HTMLElement>('[data-panel="building-upgrade"]');
        if (!dialog) {
          issues.push(kind + ' did not open');
          m.state.buildings.pop();
          continue;
        }
        checked++;
        const buy = dialog.querySelector<HTMLButtonElement>('.upgrade-purchase')!;
        const close = dialog.querySelector<HTMLButtonElement>('.close-btn')!;
        const price = m.upgradeCost(b).toLocaleString('en-US');
        const currency = BUILDINGS[kind].resource;
        if (
          buy?.innerText.trim() !== price ||
          !getComputedStyle(
            buy.querySelector('.upgrade-currency')!,
            '::after',
          ).backgroundImage.includes(
            'upgrade-' + (currency === 'dark' ? 'dark_elixir' : currency) + '.png',
          )
        )
          issues.push(kind + ' wrong quote');
        for (const el of [close, buy]) {
          const rect = el.getBoundingClientRect();
          if (
            el.disabled ||
            rect.height < 44 ||
            rect.width < 44 ||
            !el.contains(
              document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2),
            )
          )
            issues.push(kind + ' hidden ' + el.className);
        }
        for (const el of [
          dialog,
          ...dialog.querySelectorAll<HTMLElement>(
            '.modal-body,.upgrade-purchase,.upgrade-stats,.upgrade-art',
          ),
        ]) {
          if (el.scrollWidth > el.clientWidth + 1) issues.push(kind + ' clipped ' + el.className);
        }
        close.click();
        m.state.buildings.pop();
      }
      m.state = original;
      m.cancel();
      hud.render();
      return { issues, checked };
    });
    expect(result.issues, String(width)).toEqual([]);
    expect(result.checked).toBeGreaterThan(40);
  }
});

test('Town Hall 17 keeps the permanent merger in view until the price is confirmed', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page);
  const before = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, hud } = window.__game;
    m.townhall!.level = 16;
    m.state.gold = 50_000_000;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'eagleartillery', 30, 30, 7));
    for (let i = 0; i < 2; i++) {
      m.state.buildings.push(makeBuilding(m.state.nextId++, 'ricochetcannon', 2 + i * 4, 34, 1));
      m.state.buildings.push(makeBuilding(m.state.nextId++, 'multiarchertower', 2 + i * 4, 38, 1));
    }
    hud.render();
    return { gold: m.state.gold, cost: m.upgradeCost(m.townhall!) };
  });
  const open = page.locator('.building-menu [data-action^="upgrade:"]');
  const warning = page.locator('#upgrade-note');
  const pay = page.locator('.upgrade-purchase');
  const read = () =>
    page.evaluate(() => {
      const { model: m } = window.__game;
      return { gold: m.state.gold, eagles: m.countOf('eagleartillery'), busy: m.busy };
    });
  await open.tap();
  await expect(page.locator('.upgrade-time')).toContainText('9d 12h');
  await expect(warning).toContainText('permanently merges level 7 Eagle Artillery');
  await expect(pay).toHaveAccessibleDescription(/permanently merges/);
  await expect(pay).toBeInViewport({ ratio: 1 });
  await page.locator('.upgrade-body').evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(warning).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  expect(await read()).toEqual({ gold: before.gold, eagles: 1, busy: 0 });
  await open.tap();
  await page.screenshot({ path: `${evidence}/merge568.png`, animations: 'disabled' });
  await pay.tap();
  expect(await read()).toEqual({ gold: before.gold - before.cost, eagles: 0, busy: 1 });
});

test('review controls stay legible and dismissible if the artwork cannot load', async ({
  page,
}) => {
  await page.route('**/assets/hud-native/v19/upgrade-*.png', (route) => route.abort());
  await boot(page);
  await page.locator('.building-menu [data-action^="upgrade:"]').tap();
  const dialog = page.locator('[data-panel="building-upgrade"]');
  await expect(dialog.locator('.close-btn svg')).toBeVisible();
  await expect(dialog.locator('[data-action="confirm-upgrade"]')).toHaveAccessibleName(
    /4,000 Gold/,
  );
  await expect(dialog.locator('.upgrade-currency svg')).toBeVisible();
  expect(await dialog.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(234, 232, 224)',
  );
  await page.screenshot({ path: `${evidence}/fallback.png`, animations: 'disabled' });
  await dialog.locator('.close-btn').tap();
  await expect(dialog).toHaveCount(0);
});

test('Town Hall boosts show the next tier, explain each effect and count down after completion', async ({
  page,
}) => {
  await boot(page);
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, hud, scene } = window.__game;
    scene.paused = true;
    m.townhall!.level = 7;
    m.state.king = { level: 1 };
    m.state.gold = 10_000_000;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 4, 30, 1));
    hud.render();
  });
  await page.locator('.building-menu [data-action^="upgrade:"]').tap();
  const preview = page.locator('[data-hall-boosts="preview"]');
  const tiles = preview.locator('button');
  await expect(tiles).toHaveCount(4);
  await expect(preview.locator('h3')).toContainText('4d');
  await preview
    .locator('img')
    .evaluateAll((images) => Promise.all(images.map((i) => (i as HTMLImageElement).decode())));
  const pay = page.locator('[data-action="confirm-upgrade"]');
  for (const [width, height] of [
    [844, 390],
    [320, 568],
    [390, 844],
    [568, 320],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await preview.scrollIntoViewIfNeeded();
    expect(
      await tiles.evaluateAll((items) =>
        items.every(
          (t) =>
            t.clientWidth >= 44 &&
            t.clientHeight >= 44 &&
            t.querySelector('span')!.scrollWidth <= t.querySelector('span')!.clientWidth + 1 &&
            t.querySelector('span')!.scrollHeight <= t.querySelector('span')!.clientHeight + 1,
        ),
      ),
    ).toBe(true);
    await expect(pay).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: evidence + '/boost' + width + '.png', animations: 'disabled' });
  }
  for (const [name, text] of [
    ['Power Boost', 'Troops and Spells'],
    ['Hero Boost', 'Heroes'],
    ['Resource Boost', 'Doubles'],
    ['Star Bonus Boost', '4x rewards'],
  ]) {
    const tile = preview.getByRole('button', { name, exact: true });
    await tile.tap();
    await expect(tile).toHaveAttribute('aria-expanded', 'true');
    await expect(preview.locator('[aria-expanded="true"]')).toHaveCount(1);
    await expect(preview.getByRole('status')).toContainText(text);
  }
  expect(await page.evaluate(() => window.__game.model.starBonusBoosted)).toBe(false);
  await pay.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.townhall!.upgradeEnd!);
    m.selected = m.townhall!.id;
    hud.render();
  });
  await page.locator('.building-menu [data-action="info"]').tap();
  const active = page.locator('[data-hall-boosts="active"]');
  await expect(active.locator('h3')).toContainText('96h');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.clock + 3600000);
  });
  await expect(active.locator('h3')).toContainText('95h');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.starBonus.boostUntil!);
  });
  await expect(active).toHaveCount(0);
  expect(errors).toEqual([]);
});
