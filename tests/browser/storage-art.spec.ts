import { test, expect } from '@playwright/test';
import portraits from '../../reference/full-client/world-portraits.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({ viewport: { width: 1320, height: 830 }, reducedMotion: 'reduce' });

test('all twenty Gold Storages show the selected body, base and live resource track', async ({
  page,
}) => {
  const failures: string[] = [];
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) failures.push(r.url());
  });
  await openVillage(page);
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { iso } = await import('/src/game/scene.ts');
    const { model: m, scene } = window.__game;
    m.state.buildings = [makeBuilding(1, 'townhall', 1, 1, 19)];
    for (let n = 0; n < 20; n++) {
      const x = n % 5,
        y = Math.floor(n / 5);
      m.state.buildings.push(
        makeBuilding(n + 2, 'goldstorage', 9 + 3 * x + 5 * y, 21 - 3 * x + 5 * y, n + 1),
      );
    }
    m.state.nextId = 22;
    m.state.obstacles = [];
    m.changed();
    scene.sync();
    const p = iso(24, 24);
    scene.cameras.main.setZoom(1.05).centerOn(p.x, p.y - 32);
  });
  for (const [gold, frame] of [
    [1, 120],
    [0.5, 60],
    [0, 0],
  ]) {
    await page.evaluate((gold) => {
      const { model: m, scene } = window.__game;
      m.state.gold = Math.round(gold * m.resourceCap('gold'));
      m.changed();
      scene.sync();
    }, gold);
    await expect
      .poll(
        () =>
          page.evaluate((frame) => {
            const { views } = window.__game.scene.villageNativePresentation;
            const missing: number[] = [];
            for (let level = 1; level <= 20; level++) {
              const base = level === 20 ? 10 : level === 19 ? 7 : Math.min(11, level);
              const signature = [...(views.get(level + 1)?.values() ?? [])]
                .map((v) => v.signature)
                .join(' ');
              if (
                !signature.includes(`gold_storage_lvl${base}_base/`) ||
                !signature.includes(`gold_storage_lvl${level}/`) ||
                !signature.includes(`resource=${frame},`)
              )
                missing.push(level);
            }
            return missing;
          }, frame),
        { timeout: 12000 },
      )
      .toEqual([]);
    await page.screenshot({
      path: `output/menu-evidence/storage-19/gold-${frame}.png`,
      style: 'body *:not(canvas):not(:has(canvas)) {visibility:hidden!important}',
    });
  }
  // If the live mesh is unavailable, even the expansion level keeps its
  // original footprint. Check the real underlying Phaser images.
  const poses = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const stores = model.state.buildings.filter((b) => b.kind === 'goldstorage');
    await scene.prefetchDeferredArt(stores);
    scene.sync();
    return stores.map(({ id }) => {
      const im = scene.sprites.get(id)!;
      return {
        key: im.texture.key,
        x: -im.originX * im.displayWidth,
        y: -im.originY * im.displayHeight,
        scale: [im.scaleX, im.scaleY],
        tint: im.tintTopLeft,
      };
    });
  });
  expect(poses).toHaveLength(20);
  poses.forEach((pose, i) => {
    const [left, top] = portraits.goldstorage.origins[i];
    expect(pose.key).toBe(i ? `goldstorage-level-${i + 1}` : 'goldstorage');
    expect(pose.x).toBeCloseTo(left * 1.2);
    expect(pose.y).toBeCloseTo(top * 1.2 - 96);
    expect(pose.scale).toEqual([1.2, 1.2]);
    expect(pose.tint).toBe(0xffffff);
  });
  expect(failures).toEqual([]);
});
