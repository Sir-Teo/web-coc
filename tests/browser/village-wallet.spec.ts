import { test, expect, type Locator } from '@playwright/test';
import wallet from '../../reference/hud/wallet-19.json' with { type: 'json' };
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';

async function checkPointer(popup: Locator, anchor: Locator) {
  const target = (await anchor.boundingBox())!;
  await popup.evaluate((el) =>
    Promise.all(Array.from(el.querySelectorAll('img'), (img) => img.decode())),
  );
  const tail = (await popup.locator('.wallet-tail').boundingBox())!;
  expect(Math.abs(tail.x + tail.width / 2 - (target.x + target.width / 2))).toBeLessThan(1);
}

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});

test('resource details follow Treasury, collector availability, and the correct Shop shortcut', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
  const data = await page.evaluate(() => {
    const m = window.__game.model;
    m.state.treasury = { gold: 120000, elixir: 3500, dark: 500 };
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    mine.stored = 0;
    m.changed();
    return { rate: m.productionPerHour('gold'), capacity: m.resourceCap('gold') };
  });
  expect(data.rate).toBeGreaterThan(0);
  const tracks = [
    wallet.assets.long,
    wallet.assets.long,
    wallet.assets.short,
    wallet.assets['gems-bar'],
  ];
  await expect
    .poll(() =>
      page.locator('.resources .resource-bar').evaluateAll(
        (bars, ratios) =>
          bars.map((bar, i) => {
            const { width, height } = bar.getBoundingClientRect();
            return height > 0 && Math.abs(width - height * ratios[i]) < 1;
          }),
        tracks.map(({ size: [width, height] }) => width / height),
      ),
    )
    .toEqual([true, true, true, true]);
  const gold = page.locator('#wallet-gold');
  const balances = gold.locator('dd');
  const trigger = page.getByRole('button', { name: 'Gold details' });
  await trigger.tap();
  await expect(gold).toBeVisible();
  await expect(balances).toHaveText([
    data.capacity.toLocaleString('en-US'),
    data.rate.toLocaleString('en-US'),
    '120,000',
  ]);
  const reads = await page.evaluate(() => {
    const { model, hud } = window.__game;
    const single = model.resourceCap;
    const all = model.resourceCaps;
    let separate = 0, shared = 0;
    model.resourceCap = kind => { separate++; return single.call(model, kind); };
    model.resourceCaps = () => { shared++; return all.call(model); };
    try {
      for (let i = 0; i < 4; i++) hud.updateLive();
      return { separate, shared };
    } finally {
      model.resourceCap = single;
      model.resourceCaps = all;
    }
  });
  expect(reads).toEqual({ separate: 0, shared: 4 });
  await page.screenshot({
    path: 'output/menu-evidence/wallet/gold-844.png',
    animations: 'disabled',
  });
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const b of m.state.buildings) if (b.kind === 'goldmine') b.stored = 99999999;
    m.state.treasury!.gold = 150000;
    m.changed(true);
  });
  await expect(balances.nth(1)).toHaveText('0');
  await expect(balances.nth(2)).toHaveText('150,000');
  await trigger.tap();
  await expect(gold).toBeHidden();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(gold).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(gold).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole('button', { name: 'Open Treasure for Gold' }).tap();
  await expect(page.locator('[data-drawer="shop"] [data-pack="gold-10"]')).toBeInViewport();
  await expect(gold).toBeHidden();
  await trigger.tap();
  await expect(gold).toBeInViewport({ ratio: 0.999 });
  const detailsBox = (await gold.boundingBox())!;
  const buttonBox = (await trigger.boundingBox())!;
  expect(Math.abs(detailsBox.y + detailsBox.height - buttonBox.y)).toBeLessThan(2);
  await checkPointer(gold, trigger);
  await page.screenshot({
    path: 'output/menu-evidence/wallet/treasure-844.png',
    animations: 'disabled',
  });
});

test('all three detail bubbles stay visible, correctly anchored and dismissible across rotation', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.treasury = { gold: 200000, elixir: 350000, dark: 800 };
    m.state.gold = 12345678;
    m.state.dark = 100000000;
    m.changed(true);
  });
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    for (const kind of ['gold', 'elixir', 'dark']) {
      const anchor = page.locator(`[popovertarget="wallet-${kind}"]`);
      const popup = page.locator(`#wallet-${kind}`);
      await anchor.tap();
      await expect(popup).toBeInViewport({ ratio: 0.999 });
      const box = (await anchor.boundingBox())!;
      const pop = (await popup.boundingBox())!;
      expect(Math.abs(pop.y - (box.y + box.height))).toBeLessThan(2);
      await checkPointer(popup, anchor);
      expect(await popup.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      if (kind === 'dark')
        await page.screenshot({
          path: `output/menu-evidence/wallet/dark-${width}.png`,
          animations: 'disabled',
        });
      await anchor.tap();
      await expect(popup).toBeHidden();
    }
  }
  await page.locator('[popovertarget="wallet-elixir"]').tap();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#wallet-elixir')).toBeInViewport({ ratio: 0.999 });
  await page.evaluate(() => window.__game.hud.show('achievements'));
  await expect(page.locator('#wallet-elixir')).toBeHidden();
});
