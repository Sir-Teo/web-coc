import { test, expect, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

/** Touch rules key on (pointer: coarse), which not every engine's touch emulation reports. */
const coarsePointer = (page: Page) => page.evaluate(() => matchMedia('(pointer: coarse)').matches);

async function openArmy(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
  await useDevelopedVillage(page);
  await page.locator('.train-add').click();
  await expect(page.locator('.army-tile').first()).toBeVisible();
}

/** Button heights by action family on unlocked tiles, and tiles whose content spills out. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const heights: Record<string, number> = {};
    const spilled: string[] = [];
    const tiles = [...document.querySelectorAll<HTMLElement>('.army-tile:not(.army-locked)')];
    for (const tile of tiles) {
      const box = tile.getBoundingClientRect();
      for (const b of tile.querySelectorAll<HTMLElement>('button')) {
        const kind = b.dataset.action!.split(':')[0];
        // Translated drawer coordinates can report 31px as 30.999969px.
        const height = Math.round(b.getBoundingClientRect().height * 1000) / 1000;
        heights[kind] = Math.min(heights[kind] ?? Infinity, height);
      }
      const bottom = Math.max(...[...tile.children].map((c) => c.getBoundingClientRect().bottom));
      if (bottom > box.bottom + 0.5) spilled.push(tile.querySelector('h3')!.textContent!.trim());
    }
    return { unlocked: tiles.length, heights, spilled };
  });

test.describe('tall touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('army tile controls are finger-sized and still fit their tiles', async ({ page }, info) => {
    await openArmy(page);
    test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
    const { unlocked, heights, spilled } = await measure(page);
    expect(unlocked).toBeGreaterThan(4);
    for (const kind of [
      'train',
      'brew',
      'troop-info',
      'spell-info',
      'train-five',
      'train-fill',
      'brew-fill',
      'remove-troop',
      'remove-all-troop',
      'remove-spell',
      'remove-all-spell',
    ])
      expect(heights[kind], kind).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: info.outputPath('training.png') });
    await page.locator('[data-action="army-jump:spells"]').tap();
    await expect(page.locator('[data-action="brew:lightning"]')).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() =>
        page.locator('[data-action="brew:lightning"]').evaluate((button) => {
          const strip = document.querySelector('.army-strip')!;
          return Math.round(
            button.getBoundingClientRect().left - strip.getBoundingClientRect().left,
          );
        }),
      )
      .toBe(8);
    for (const verb of ['brew-fill', 'remove-spell', 'remove-all-spell']) {
      const positions = await page
        .locator(`[data-action="${verb}:lightning"],[data-action="${verb}:rage"]`)
        .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().top));
      expect(positions, verb).toHaveLength(2);
      expect(positions[0], verb).toBeCloseTo(positions[1], 0);
    }
    await page.screenshot({ path: info.outputPath('spells.png') });
    await page.locator('[data-action="army-jump:troops"]').tap();
    await expect(page.locator('[data-action="train:archer"]')).toBeInViewport({ ratio: 1 });
    expect(spilled).toEqual([]);

    // "Remove one" and "Remove every" sit apart.
    const [one, every] = await Promise.all(
      ['remove-troop:archer', 'remove-all-troop:archer'].map(
        async (a) => (await page.locator(`[data-action="${a}"]`).boundingBox())!,
      ),
    );
    expect(every.x - (one.x + one.width)).toBeGreaterThanOrEqual(8);

    // A finger on the enlarged row adds troops as before.
    const before = await page.evaluate(() => window.__game.model.state.army.archer);
    await page.locator('[data-action="train:archer"]').tap();
    await expect
      .poll(() => page.evaluate(() => window.__game.model.state.army.archer))
      .toBe(before + 1);
  });
});

test('a mouse keeps the compact army tiles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openArmy(page);
  test.skip(await coarsePointer(page), 'This engine reports a coarse pointer without touch.');
  const { heights } = await measure(page);
  expect(heights['train-five']).toBeLessThan(30);
  expect(heights['remove-troop']).toBeLessThan(30);
});

test.describe('shorter touch screens', () => {
  test.use({ isMobile: true, hasTouch: true });
  for (const [width, height, size] of [
    [844, 390, 44],
    [667, 375, 44],
    [375, 667, 44],
  ])
    test(`army tile rows grow to ${size} pixels where ${width}×${height} has room`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openArmy(page);
      test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
      const { heights, spilled } = await measure(page);
      for (const kind of ['train-five', 'train-fill', 'remove-troop', 'remove-all-troop'])
        expect(heights[kind], kind).toBeGreaterThanOrEqual(size);
      expect(spilled).toEqual([]);
    });
});
