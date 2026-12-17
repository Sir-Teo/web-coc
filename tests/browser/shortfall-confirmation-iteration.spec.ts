import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
const offer = (page: Page) => page.locator('[data-panel="shortfall"]');
const primary = (page: Page) => offer(page).locator('[data-shortfall-primary]');
const state = (page: Page) => offer(page).locator('.shortfall-review-body');
async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('#loading').waitFor({ state: 'detached' });
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { model: m, hud, scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    m.state.gems = 1000;
    m.townhall!.level = 5;
    hud.render();
  });
}

test('Shop shortfall keeps the reviewed amount and price even if clicks race a live update', async ({
  page,
}, info) => {
  await boot(page);
  const cost = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { buildPrice } = await import('/src/game/data.ts');
    const cost = buildPrice('mortar', m.countOf('mortar')).cost;
    if (cost < 1000) throw new Error('Choose a tile that can be short by 1,000 Gold');
    m.state.gold = cost - 500;
    hud.render();
    return cost;
  });
  await page.locator('[data-action="shop"]').last().tap();
  await page.locator('[data-action="tab:Defenses"]').tap();
  const tile = page.locator('[data-action="build:mortar"]');
  await tile.tap();
  await expect(offer(page)).toBeVisible();
  await expect(offer(page).locator('[data-shortfall-subject]')).toHaveText('Place Mortar');
  await expect(offer(page).locator('[data-shortfall-missing]')).toHaveText('500');
  await expect(primary(page)).toHaveAccessibleName('Buy 500 Gold for 3 gems');
  // A stale mounted Buy button must not silently charge for a new quote.
  await page.evaluate((cost) => {
    const { model: m } = window.__game;
    m.state.gold = cost - 499;
    document.querySelector<HTMLButtonElement>('[data-shortfall-primary]')!.click();
  }, cost);
  await expect(state(page)).toHaveAttribute('data-shortfall-state', 'changed');
  await expect(offer(page).locator('[data-shortfall-change]')).toContainText(
    '500 Gold for 3 gems. Current quote: 499 Gold for 3 gems.',
  );
  await expect(primary(page)).toHaveText('Accept updated quote');
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(1000);
  // A quote acceptance itself must correspond to the new terms that were shown.
  await page.evaluate((cost) => {
    window.__game.model.state.gold = cost - 1000;
    document.querySelector<HTMLButtonElement>('[data-shortfall-primary]')!.click();
  }, cost);
  await expect(state(page)).toHaveAttribute('data-shortfall-state', 'changed');
  await expect(offer(page).locator('[data-shortfall-change]')).toContainText(
    '1,000 Gold for 5 gems',
  );
  await primary(page).tap();
  await expect(state(page)).toHaveAttribute('data-shortfall-state', 'ready');
  await expect(primary(page)).toHaveAccessibleName('Buy 1,000 Gold for 5 gems');
  await offer(page).getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(tile).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(1000);
  await tile.tap();
  await page.screenshot({ path: info.outputPath('shop-gold-confirmation.png') });
  await primary(page).tap();
  await expect(page.locator('.placement-banner')).toBeVisible();
  expect(
    await page.evaluate(() => ({
      gems: window.__game.model.state.gems,
      gold: window.__game.model.state.gold,
      placement: window.__game.model.placement,
    })),
  ).toEqual({ gems: 995, gold: cost, placement: 'mortar' });
  await expect(page.locator('#game')).toBeFocused();
});

test('a live Laboratory offer recovers, requires a zero-gem review and resumes the same research', async ({
  page,
}, info) => {
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall!.level = 3;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'laboratory', 32, 27, 1));
    m.state.elixir = 5000;
    hud.show('research');
  });
  const launch = page.locator('[data-action="research-start:swordsman"]');
  await launch.tap();
  await expect(offer(page).locator('[data-shortfall-subject]')).toContainText('level 2');
  await expect(primary(page)).toHaveAccessibleName('Buy 5,000 Elixir for 12 gems');
  const mounted = await primary(page).elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.elixir = 10000;
    hud.updateLive();
  });
  await expect(state(page)).toHaveAttribute('data-shortfall-state', 'changed');
  await expect(offer(page).locator('[data-shortfall-line]')).toHaveText(
    'You have enough Elixir now.',
  );
  expect(await mounted!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(offer(page).locator('[data-shortfall-charge]')).toHaveText('0');
  await primary(page).tap();
  await expect(state(page)).toHaveAttribute('data-shortfall-state', 'funded');
  await expect(primary(page)).toHaveText('Continue · no gems');
  await page.screenshot({ path: info.outputPath('research-funded.png') });
  await primary(page).tap();
  await expect(offer(page)).toHaveCount(0);
  await expect(page.locator('[data-panel="research"]')).toBeVisible();
  await expect(page.locator('[data-action="research-finish"]')).toBeFocused();
  expect(
    await page.evaluate(() => ({
      gems: window.__game.model.state.gems,
      elixir: window.__game.model.state.elixir,
      research: window.__game.model.state.research?.kind,
    })),
  ).toEqual({ gems: 1000, elixir: 0, research: 'swordsman' });
});

test('Dark Elixir offer reacts to wallet, lost eligibility, Close and Escape at every viewport', async ({
  page,
}, info) => {
  await boot(page);
  const q = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall!.level = 18;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'pethouse', 30, 26, 1));
    for (let i = 0; i < m.maxCount('darkstorage'); i++)
      m.state.buildings.push(
        makeBuilding(m.state.nextId++, 'darkstorage', 4 + i * 4, 28, m.maxLevel('darkstorage')),
      );
    m.state.pets = { levels: { lassi: 1 }, assigned: {} };
    m.state.dark = 0;
    m.state.gems = 100000;
    // Read the actual action's quote, then restore the Pet House and tap its review control.
    m.researchPet('lassi');
    const q = m.shortfallOffer!;
    m.dismissShortfall();
    hud.closePanel();
    m.state.dark = q.cost - 100;
    m.state.gems = 19;
    hud.show('pets');
    return q;
  });
  const review = page.locator('[data-action="pet-resource-review:lassi"]');
  await review.tap();
  await expect(offer(page).locator('#modal-title')).toHaveText('You need more Dark Elixir');
  await expect(primary(page)).toBeDisabled();
  await expect(offer(page).locator('[data-shortfall-note]')).toContainText('Need 1 more gem');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    const boxes = await offer(page)
      .locator('button')
      .evaluateAll((nodes) =>
        nodes.map((el) => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height, top: r.top, bottom: r.bottom };
        }),
      );
    for (const box of boxes) {
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(height);
    }
    await page.screenshot({ path: info.outputPath(`dark-shortfall-${width}x${height}.png`) });
  }
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems = 20;
    hud.updateLive();
  });
  await expect(primary(page)).toBeEnabled();
  await expect(offer(page).locator('[data-shortfall-after]')).toHaveText('0');
  await page.keyboard.press('Escape');
  await expect(review).toBeFocused();
  await review.tap();
  await offer(page).getByRole('button', { name: 'Close dialog' }).tap();
  await expect(review).toBeFocused();
  await review.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.pets!.research = { kind: 'lassi', start: m.clock, end: m.clock + 60000 };
    hud.updateLive();
  });
  await expect(state(page)).toHaveAttribute('data-shortfall-state', 'invalid');
  await expect(primary(page)).toHaveText('Return to review');
  // A displayed return action must remain a return even if eligibility recovers before dispatch.
  await page.evaluate(() => {
    delete window.__game.model.state.pets!.research;
    document.querySelector<HTMLButtonElement>('[data-shortfall-primary]')!.click();
  });
  await expect(page.locator('[data-panel="pets"]')).toBeVisible();
  expect(
    await page.evaluate(() => ({
      dark: window.__game.model.state.dark,
      gems: window.__game.model.state.gems,
    })),
  ).toEqual({ dark: q.cost - 100, gems: 20 });
});

test('purchase frame retains its source dimensions, updates only on change and supports keyboard details', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 2;
    m.state.gold = 750;
    m.selected = m.townhall!.id;
    hud.render();
  });
  await page.locator('.building-menu [data-action^="upgrade:"]').tap();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  const panel = offer(page);
  await expect(panel).toBeVisible();
  const evidence = 'output/menu-evidence/gem-offer-19';
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    const frame = (await panel.boundingBox())!;
    const buy = (await primary(page).boundingBox())!;
    expect(Math.abs(frame.x + frame.width / 2 - (buy.x + buy.width / 2))).toBeLessThan(1);
    expect(frame.width).toBeLessThanOrEqual(width - 16);
    expect(frame.y).toBeGreaterThan(0);
    expect(frame.y + frame.height).toBeLessThan(height);
    if (width >= 568) {
      expect(frame.width).toBe(446);
      expect(frame.height).toBe(271);
      expect(buy.width).toBe(175);
      expect(buy.height).toBe(83);
      expect(buy.y - frame.y).toBe(163);
    }
    await page.screenshot({ path: `${evidence}/gold${width}.png`, animations: 'disabled' });
  }
  const toggle = panel.getByRole('button', { name: 'Details' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(panel.locator('[data-shortfall-cost]')).toBeVisible();
  await expect(panel.locator('[data-shortfall-held]')).toHaveText('750');
  await expect(panel.locator('[data-shortfall-missing]')).toHaveText('3,250');
  await expect(panel.locator('#offer-details')).toBeInViewport({ ratio: 0.95 });
  expect(
    await panel.evaluate((el) => {
      const observer = new MutationObserver(() => {});
      observer.observe(el, {
        subtree: true,
        attributes: true,
        childList: true,
        characterData: true,
      });
      for (let i = 0; i < 10; i++) window.__game.hud.updateLive();
      const mutations = observer.takeRecords();
      observer.disconnect();
      return mutations.length;
    }),
  ).toBe(0);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold += 250;
    hud.updateLive();
  });
  await expect(panel.locator('[data-shortfall-held]')).toHaveText('1,000');
  await expect(panel.locator('[data-shortfall-missing]')).toHaveText('3,000');
  await expect(panel.getByRole('button', { name: 'Hide' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(panel.locator('#offer-details')).toBeHidden();
  await expect(primary(page)).toHaveText('Accept updated quote');
  await page.screenshot({ path: `${evidence}/changed.png`, animations: 'disabled' });
  // A held acceptance cannot turn into a purchase if the original balance returns.
  const accept = (await primary(page).boundingBox())!;
  await page.mouse.move(accept.x + accept.width / 2, accept.y + accept.height / 2);
  await page.mouse.down();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = 750;
    hud.updateLive();
  });
  await expect(primary(page)).toHaveText('Accept updated quote');
  await page.mouse.up();
  await expect(primary(page)).toHaveAccessibleName(/Buy 3,250 Gold/);
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(1000);
});
