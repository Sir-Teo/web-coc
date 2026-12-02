import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

async function home(page: Page) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
}

async function review(page: Page) {
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Battle', exact: true }).tap();
  await page.getByRole('button', { name: /Find a Match for/ }).tap();
  return page.getByRole('button', { name: 'Attack!', exact: true });
}

function observeFrames(page: Page) {
  return page.evaluateHandle(() => {
    const el = document.querySelector<HTMLCanvasElement>('.cloud-veil')!;
    const samples: { phase: string; theme: string; frame: number; seed: number; center: number[]; edgeAlpha: number }[] = [];
    new MutationObserver(() => {
      if (el.hidden) return;
      const frame = Number(el.dataset.frame);
      let center: number[] = [], edgeAlpha = 0;
      if (frame === 49) {
        const ctx = el.getContext('2d')!;
        center = [...ctx.getImageData(el.width >> 1, el.height >> 1, 1, 1).data];
        edgeAlpha = Math.min(...[[0, 0], [0, el.height - 1], [el.width - 1, 0], [el.width - 1, el.height - 1]]
          .map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]));
      }
      samples.push({ phase: el.dataset.phase!, theme: el.dataset.theme!, frame,
        seed: window.__game.model.state.regularMatchSeed ?? 0, center, edgeAlpha });
    }).observe(el, { attributes: true });
    return samples;
  });
}

for (const dark of [false, true]) {
  test(`${dark ? 'dark' : 'light'} clouds cover the outgoing army and each paid scout before the board changes`, async ({ page }) => {
    await home(page);
    if (dark) {
      await page.getByRole('button', { name: 'Settings', exact: true }).tap();
      await page.getByRole('button', { name: 'More Settings', exact: true }).tap();
      const toggle = page.getByRole('switch', { name: 'Show Dark Clouds in Matchmaking' });
      await expect(toggle).not.toBeChecked();
      await toggle.tap();
      await expect(toggle).toBeChecked();
      await page.reload();
      await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
    }
    const attack = await review(page);
    const bank = () => page.evaluate(() => window.__game.model.state.gold);
    const before = await bank();
    const price = await page.evaluate(() => window.__game.model.matchSearchCost);
    const frames = await observeFrames(page);
    const veil = page.locator('.cloud-veil');
    await attack.evaluate(el => { el.click(); el.click(); });
    await expect(page.locator('.battle-enemy')).toBeVisible();
    await expect(veil).toBeHidden();
    const next = page.getByRole('button', { name: 'Next opponent for ' + price + ' gold' });
    await next.evaluate(el => { el.click(); el.click(); });
    await expect.poll(bank).toBe(before - 2 * price);
    await expect(veil).toBeHidden();
    const trace = await frames.jsonValue();
    expect(trace.filter(row => row.phase === 'cover' && row.frame === 49).map(row => row.seed)).toEqual([0, 1]);
    expect(trace.filter(row => row.phase === 'reveal' && row.frame === 49).map(row => row.seed)).toEqual([1, 2]);
    expect(trace.every(row => row.theme === (dark ? 'dark' : 'light'))).toBe(true);
    for (const row of trace.filter(row => row.frame === 49)) {
      expect(row.edgeAlpha).toBeGreaterThanOrEqual(253);
      const expected = dark ? [78, 82, 105, 255] : [253, 255, 255, 255];
      expected.forEach((v, i) => expect(Math.abs(row.center[i] - v)).toBeLessThanOrEqual(3));
    }
    await page.locator('#battle-exit').tap();
    await expect(page.locator('.attack-btn')).toBeVisible();
    await expect(veil).toBeHidden();
    const returned = (await frames.jsonValue()).slice(trace.length);
    expect(returned.some(row => row.theme === 'light' && row.phase === 'reveal')).toBe(true);
    expect(await bank()).toBe(before - 2 * price);
  });
}

test('escaping a closing search keeps the fee, and reduced motion enters once immediately', async ({ page }) => {
  await home(page);
  await review(page);
  const result = await page.evaluate(() => {
    const m = window.__game.model;
    document.querySelector<HTMLButtonElement>('[data-action="regular-start"]')!.click();
    const phase = document.querySelector<HTMLElement>('.cloud-veil')!.dataset.phase;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return { phase, gold: m.state.gold };
  });
  expect(result.phase).toBe('cover');
  const find = page.getByRole('button', { name: /Find a Match for/ });
  await expect(find).toBeVisible();
  await page.waitForTimeout(1000); // Past the abandoned cover's final frame.
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(result.gold);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await find.tap();
  const instant = await page.locator('[data-action="regular-start"]').evaluate(el => {
    (el as HTMLButtonElement).click();
    const m = window.__game.model;
    return { seed: m.state.regularMatchSeed, hidden: document.querySelector<HTMLElement>('.cloud-veil')!.hidden,
      gold: m.state.gold, price: m.matchSearchCost };
  });
  expect(instant).toEqual({ seed: 1, hidden: true, gold: result.gold - instant.price, price: instant.price });
});

test('an unavailable cloud atlas still admits one paid opponent', async ({ page }) => {
  await page.route('**/match-clouds.webp', route => route.abort());
  await home(page);
  const attack = await review(page);
  const seed = await attack.evaluate(el => {
    el.click(); el.click();
    return window.__game.model.state.regularMatchSeed;
  });
  expect(seed).toBe(1);
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await expect(page.locator('.battle-enemy')).toBeVisible();
});
