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
    if (width === 568) {
      await expect(catalog.locator('.army-actions button')).toHaveCount(6);
      await expect(catalog.locator('.army-actions button').last()).toBeInViewport({ ratio: 1 });
      await expect(catalog.locator('[data-action="train:archer"]')).toBeInViewport({ ratio: 1 });
    }
    await about.tap({ trial: true });
    await face.tap({ trial: true });
    const metrics = await catalog.evaluate(async (strip) => {
      const cards = [...strip.querySelectorAll<HTMLElement>('.army-tile')];
      const sample = cards[0];
      const rect = (selector: string) => sample.querySelector(selector)!.getBoundingClientRect();
      const button = rect('.training-face'),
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
      const variants = (['troop', 'spell', 'siege', 'super'] as const).map((kind) => {
        const card = cards.find((node) => node.dataset.training === kind)!;
        const box = (selector: string) => card.querySelector(selector)!.getBoundingClientRect();
        const face = box('.training-face');
        const icon = box('.training-face img');
        const badge = box('h3 small');
        const strip = box('.training-cost');
        const target = box('.troop-info-button');
        const about = getComputedStyle(card.querySelector('.troop-info-button')!);
        return {
          kind,
          width: face.width,
          height: face.height,
          icon: [icon.x - face.x, icon.y - face.y, icon.right - face.x, icon.bottom - face.y],
          badge: [badge.x + badge.width / 2 - face.x, badge.y + badge.height / 2 - face.y],
          strip: [strip.width, strip.height],
          target: [
            target.left - face.left,
            target.top - face.top,
            target.right - face.left,
            target.bottom - face.top,
          ],
          info: about.backgroundImage,
          infoSize: about.backgroundSize.split(' ').map(parseFloat),
        };
      });
      return {
        variants,
        overlap,
        loaded,
        aspect: button.width / button.height,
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
    expect(Math.abs(metrics.levelY - (slots.lvlbadge.y - slots.bg.y) / 116)).toBeLessThan(0.04);
    expect(Math.abs(metrics.costY - (slots.text.y + 8 - slots.bg.y) / 116)).toBeLessThan(0.04);
    // Frame-zero pixel crops in the export's local coordinates.
    const origins = {
      troop: [-56, -60],
      spell: [-57, -60],
      siege: [-90, -102],
      super: [-57, -59.85],
    };
    for (const v of metrics.variants) {
      const kind = v.kind === 'super' ? 'troop' : v.kind;
      const frame = source.assets[v.kind === 'super' ? 'red' : kind === 'troop' ? 'blue' : kind];
      const { icon, lvlbadge, info_button } = source.cards[kind].slots;
      const scale = v.width / frame.size[0];
      const origin = origins[v.kind];
      // WebKit rounds the badge centering transform to device pixels.
      const near = (actual: number, expected: number) =>
        expect(Math.abs(actual - expected * scale), v.kind).toBeLessThan(0.55);
      near(v.height, frame.size[1]);
      icon.bounds.forEach((val, i) => near(v.icon[i], val - origin[i % 2]));
      near(v.badge[0], lvlbadge.x - origin[0]);
      near(v.badge[1], lvlbadge.y - origin[1]);
      source.assets[`${kind}-cost`].size.forEach((val, i) => near(v.strip[i], val));
      const image = source.assets[kind === 'spell' ? 'spell-info' : 'info'];
      // The APK icon must fall inside the larger hit area, clear of the portrait tap.
      const x = (info_button.x - origin[0]) * scale;
      const y = (info_button.y - origin[1]) * scale;
      expect(v.target[0]).toBeGreaterThan(v.width / 2);
      expect(x).toBeGreaterThan(v.target[0]);
      expect(x).toBeLessThan(v.target[2]);
      expect(y).toBeGreaterThan(v.target[1]);
      expect(y).toBeLessThan(v.target[3]);
      expect(v.info).toContain(image.path);
      image.size.forEach((val, i) => near(v.infoSize[i], val));
    }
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
