import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';
import source from '../../reference/hud/training-cards-19.json' with { type: 'json' };

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

test('Army uses the training slots and keeps portraits, information and bulk actions separate', async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
  await page.locator('.train-add').tap();
  const catalog = page.locator('.army-strip');
  const face = page.locator('[data-action="train:swordsman"]');
  const about = page.locator('[data-action="troop-info:swordsman"]');
  await expect(face).toBeEnabled();
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(face).toBeInViewport({ ratio: 0.95 });
    await about.tap({ trial: true });
    await face.tap({ trial: true });
    const metrics = await catalog.evaluate(async (strip) => {
      const cards = [...strip.querySelectorAll<HTMLElement>('.army-tile')];
      const sample = cards[0];
      const rect = (selector: string) => sample.querySelector(selector)!.getBoundingClientRect();
      const button = rect('.training-face'),
        info = rect('.troop-info-button'),
        level = rect('h3 small'),
        cost = rect('.training-cost');
      const overlap = cards
        .filter((card, i) => {
          const a = card.getBoundingClientRect(),
            b = cards[i + 1]?.getBoundingClientRect();
          return b && b.x < a.right - 0.5 && b.y < a.bottom - 0.5;
        })
        .map((card) => card.querySelector('h3')!.textContent);
      const loaded = await Promise.all(
        ['.training-face', '.training-cost', '.troop-info-button'].map(async (selector) => {
          const image = new Image();
          image.src = getComputedStyle(sample.querySelector(selector)!).backgroundImage.slice(
            5,
            -2,
          );
          await image.decode();
          return [image.naturalWidth, image.naturalHeight];
        }),
      );
      return {
        overlap,
        loaded,
        aspect: button.width / button.height,
        infoX: (info.x + info.width / 2 - button.x) / button.width,
        levelY: (level.y + level.height / 2 - button.y) / button.height,
        costY: (cost.y + cost.height / 2 - button.y) / button.height,
      };
    });
    await page.screenshot({ path: info.outputPath(`army-${width}.png`) });
    expect(metrics.loaded).toEqual([
      source.assets.blue.size,
      source.assets['troop-cost'].size,
      source.assets.info.size,
    ]);
    const { slots } = source.cards.troop;
    expect(metrics.aspect).toBeCloseTo(112 / 116, 2);
    expect(Math.abs(metrics.infoX - (slots.info_button.x - slots.bg.x) / 112)).toBeLessThan(0.05);
    expect(Math.abs(metrics.levelY - (slots.lvlbadge.y - slots.bg.y) / 116)).toBeLessThan(0.04);
    expect(Math.abs(metrics.costY - (slots.text.y + 8 - slots.bg.y) / 116)).toBeLessThan(0.04);
    expect(metrics.overlap).toEqual([]);
  }
  const rider = catalog.locator('.army-tile:has([data-action="train:rootrider"])');
  await expect(rider.locator('[title="Attack"]')).toHaveText('209');
  const count = () => page.evaluate(() => window.__game.model.state.army.swordsman);
  const initial = await count();
  await about.tap();
  await expect(page.locator('[data-panel="troop-info"]')).toBeVisible();
  await page.locator('[data-panel="troop-info"] [data-action="close"]').tap();
  expect(await count()).toBe(initial);
  await face.press('Enter');
  await expect.poll(count).toBe(initial + 1);
});
