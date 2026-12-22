import type { Page } from '@playwright/test';

/**
 * Holds full detail and canvas density. A slow host otherwise lowers both during a test, which
 * changes particle counts and buffer sizes. Call it right after `page.goto`.
 */
export async function holdQuality(page: Page) {
  await page.waitForFunction(() => !!window.__game?.scene);
  await page.evaluate(async () => {
    const { scene } = window.__game;
    scene['detailGovernor'].sample = () => 0;
    scene.detailLevel = 0;
    // The module the page loaded: after a hot reload the plain path is a second copy.
    const path = '/src/game/render-quality.ts';
    const loaded = performance.getEntriesByType('resource').find(({ name }) => name.includes(path));
    const { RenderQuality } = await import(loaded?.name ?? path);
    RenderQuality.prototype.sample = () => false;
  });
}
