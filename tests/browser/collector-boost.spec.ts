import { test, expect, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({
  viewport: { width: 390, height: 650 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});

async function prepare(page: Page) {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, scene, hud } = window.__game;
    m.townhall!.level = 10;
    m.state.gems = 25;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    mine.level = 5;
    mine.stored = 0;
    m.state.elixir = m.upgradeCost(mine);
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'goldmine', 26, 23, 6));
    m.selected = mine.id;
    m.changed();
    scene.sync();
    hud.render();
  });
}

async function waitForArt(page: Page, selector: string) {
  await page.locator(selector).evaluate(async (el) => {
    const source = el.hasAttribute('data-collector-boost') ? '::before' : null;
    const url = getComputedStyle(el, source).backgroundImage.match(
      /url\(["']?([^"')]+)["']?\)/,
    )?.[1];
    if (!url) throw Error('Missing collector boost artwork');
    const image = new Image();
    image.src = url;
    await image.decode();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
const balances = (page: Page) =>
  page.evaluate(() => {
    const { state } = window.__game.model;
    return [
      state.gems,
      ...state.buildings.filter((b) => b.kind === 'goldmine').map((b) => !!b.gemBoostUntil),
    ];
  });
const proof = 'output/menu-evidence/collector-boost-19';

test('Boost All reviews both prices, cancels without charging, persists and expires', async ({
  page,
  browserName,
}) => {
  await prepare(page);
  const single = page.locator('[data-collector-boost="single"]');
  const all = page.locator('[data-collector-boost="all"]');
  const panel = page.getByRole('dialog', { name: 'Boost production!' });
  const close = panel.getByRole('button', { name: 'Close dialog' });
  const pay = panel.getByRole('button', { name: 'Spend 9 Gems' });
  await expect(single).toContainText('4');
  await expect(all).toContainText('9');
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [844, 390],
    [1024, 768],
    [390, 650],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(all).toBeVisible();
    await waitForArt(page, '[data-collector-boost="all"]');
    const wrapped = await page
      .locator('[data-context-collect-label]')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).lineHeight) + 1 ||
          el.scrollWidth > el.clientWidth + 1,
      );
    expect(wrapped, `${width}x${height} collection status`).toBe(false);
    const phone = width <= 700 || height <= 550;
    expect(await all.evaluate((el) => getComputedStyle(el, '::before').backgroundImage)).toContain(
      phone ? 'collector-boost-all-phone.png' : 'collector-boost-all.png',
    );
    const clipped = await page.locator('.building-menu').evaluate((el) => {
      const card = el.getBoundingClientRect();
      return [...el.querySelectorAll('button')]
        .filter((b) => {
          const { top, bottom, left, right } = b.getBoundingClientRect();
          return (
            top < card.top - 1 ||
            bottom > card.bottom + 1 ||
            left < card.left - 1 ||
            right > card.right + 1
          );
        })
        .map((b) => b.dataset.action);
    });
    expect(clipped, `${width}x${height} actions`).toEqual([]);
    await page.screenshot({ path: `${proof}/actions-${width}-${browserName}.png` });
    await all.tap();
    await expect(panel).toContainText(
      'Double the production of all 2 collectors of this type for 24h?',
    );
    await expect(pay).toBeEnabled();
    await Promise.all(
      ['[data-panel="collector-boost"]', '.boost-pay', '.modal .close-btn'].map((selector) =>
        waitForArt(page, selector),
      ),
    );
    const box = (await pay.boundingBox())!;
    const windowBox = (await panel.boundingBox())!;
    expect(box.y + box.height).toBeLessThan(windowBox.y + windowBox.height);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width / box.height).toBeCloseTo(175 / 80, 0);
    await page.screenshot({ path: `${proof}/review-${width}-${browserName}.png` });
    await close.tap();
    expect(await balances(page)).toEqual([25, false, false]);
  }
  await all.tap();
  await pay.tap();
  await expect(panel).toBeHidden();
  await expect(page.locator('[data-collector-boost="active"]')).toContainText('24h');
  expect(await balances(page)).toEqual([16, true, true]);
  await waitForArt(page, '[data-collector-boost="active"]');
  await page.screenshot({ path: `${proof}/active-${browserName}.png` });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await balances(page)).toEqual([16, true, true]);
  await page.evaluate(() => {
    const m = window.__game.model;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    m.selected = mine.id;
    m.tick(mine.gemBoostUntil!);
    m.changed();
  });
  await expect(all).toBeVisible();
  expect(await balances(page)).toEqual([16, false, false]);
});

test('a single paid boost ends only after the upgrade warning is accepted', async ({
  page,
  browserName,
}) => {
  await prepare(page);
  await page.locator('[data-collector-boost="single"]').tap();
  await expect(page.getByRole('dialog')).toContainText('Double the Gold production for 24h?');
  await page.getByRole('button', { name: 'Spend 4 Gems' }).tap();
  expect(await balances(page)).toEqual([21, true, false]);
  await page.locator('.building-menu [data-action^="upgrade:"]').tap();
  await expect(page.locator('#upgrade-note')).toContainText(
    'Upgrading the building will end the boost.',
  );
  await page.screenshot({ path: `${proof}/warning-${browserName}.png` });
  await page.locator('[data-action="confirm-upgrade"]').tap();
  expect(await balances(page)).toEqual([21, false, false]);
  await expect(page.locator('[data-collector-boost]')).toHaveCount(0);
});

test('a depleted wallet or changed group cannot charge a stale offer', async ({
  page,
  browserName,
}) => {
  await prepare(page);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.locator('[data-collector-boost="all"]').tap();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gems = 3;
    m.changed();
  });
  const pay = page.locator('.boost-pay');
  await expect(pay).toBeDisabled();
  await expect(page.locator('#boost-issue')).toHaveText('Need 6 more Gems.');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gems = 25;
    m.state.buildings.find((b) => b.kind === 'goldmine' && b.level === 6)!.level = 7;
    m.changed();
  });
  await expect(page.locator('#boost-issue')).toContainText('producers changed');
  await page.screenshot({ path: `${proof}/changed-${browserName}.png` });
  await expect(pay).toBeDisabled();
  await pay.dispatchEvent('click');
  expect(await balances(page)).toEqual([25, false, false]);
});

test('the info panel also warns before ending a boost, and backing out keeps it', async ({
  page,
}) => {
  await prepare(page);
  await page.locator('[data-collector-boost="single"]').tap();
  await page.getByRole('button', { name: 'Spend 4 Gems' }).tap();
  await page.locator('.building-menu [data-action="info"]').tap();
  await page.locator('.modal [data-action^="upgrade:"]').tap();
  await expect(page.locator('#upgrade-note')).toContainText(
    'Upgrading the building will end the boost.',
  );
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(page.locator('[data-collector-boost="active"]')).toBeVisible();
  expect(await balances(page)).toEqual([21, true, false]);
});

test('the level gate applies to mines and pumps, and the first drill shows its own price', async ({
  page,
}) => {
  await prepare(page);
  for (const kind of ['goldmine', 'collector', 'darkdrill'] as const) {
    await page.evaluate(async (kind) => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const m = window.__game.model;
      const b = makeBuilding(m.state.nextId++, kind, 34, 25, kind === 'darkdrill' ? 1 : 4);
      m.state.buildings.push(b);
      m.selected = b.id;
      m.changed();
      window.__game.hud.render();
    }, kind);
    if (kind === 'darkdrill') {
      await page.getByRole('button', { name: 'Boost for 7 Gems, 24h' }).tap();
      await expect(page.getByRole('dialog')).toContainText(
        'Double the dark elixir production for 24h?',
      );
      await page.getByRole('button', { name: 'Spend 7 Gems' }).tap();
      expect(await balances(page)).toEqual([18, false, false]);
    } else {
      await expect(page.locator('[data-collector-boost]')).toHaveCount(0);
    }
    await page.evaluate(() => {
      const m = window.__game.model;
      m.state.buildings.pop();
      m.selected = null;
      m.changed();
    });
  }
});

test('the Hammer asks before ending a boost and consumes nothing on cancel', async ({
  page,
  browserName,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.addMagicItem('hammer-of-building');
    m.changed();
  });
  const status = () =>
    page.evaluate(() => {
      const m = window.__game.model;
      const b = m.state.buildings.find((v) => v.id === m.selected)!;
      return [b.level, !!b.gemBoostUntil, m.magicItemCount('hammer-of-building')];
    });
  await page.locator('[data-collector-boost="single"]').tap();
  await page.getByRole('button', { name: 'Spend 4 Gems' }).tap();
  const hammer = page.locator('.building-menu [data-action^="hammer-building:"]');
  await hammer.tap();
  const decision = page.getByRole('dialog', { name: 'End Boost?' });
  await expect(decision).toContainText('Upgrading the building will end the boost.');
  await page.screenshot({ path: `${proof}/hammer-${browserName}.png` });
  await decision.getByRole('button', { name: 'Cancel' }).tap();
  expect(await status()).toEqual([5, true, 1]);
  await hammer.tap();
  await decision.getByRole('button', { name: 'Use Hammer of Building' }).tap();
  await expect(decision).toBeHidden();
  expect(await status()).toEqual([6, false, 0]);
});

test('a first-level mine shows potion time and live production until its reservoir fills', async ({
  page,
}) => {
  await prepare(page);
  const start = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const mine = m.state.buildings.find((b) => b.id === m.selected)!;
    mine.level = 1;
    mine.stored = 900;
    m.state.boosts = { resources: { start: m.clock, applied: m.clock, end: m.clock + 3600000 } };
    m.changed();
    hud.render();
    return m.clock;
  });
  await expect(page.locator('[data-collector-boost="active"]')).toContainText('1h');
  await expect(page.locator('[data-collector-boost="single"]')).toHaveCount(0);
  await page.locator('.building-menu [data-action="info"]').tap();
  const panel = page.locator('[data-collector-details]');
  await expect(panel).toContainText('Production Rate: 400 per hour');
  await expect(panel).toContainText('Capacity: 900 / 1,000');
  await expect(panel).toContainText('Boost left: 1h');
  await expect(page.locator('.info-table')).toContainText('200 / hour');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await panel.scrollIntoViewIfNeeded();
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: `${proof}/production-${width}.png` });
  }
  await page.clock.setFixedTime(start + 900000);
  await expect(panel).toContainText('Full');
  await expect(panel).toContainText('Production Rate: 0 per hour');
  await expect(panel.locator('progress')).toHaveAttribute('value', '100');
  await expect(panel).toContainText('Boost left: 45m');
  await page.clock.setFixedTime(start + 3600000);
  await expect(panel).not.toContainText('Boost left');
  await expect(panel).toContainText('Full');
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(page.locator('[data-collector-boost]')).toHaveCount(0);
});
