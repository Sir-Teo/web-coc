import type { Page } from '@playwright/test';
import sharp from 'sharp';

/** Wait for both the game to draw and the browser compositor to present the frozen scene. */
export async function waitForDeploymentPaint(page: Page) {
  await page.evaluate(async () => {
    const frame = () =>
      new Promise<void>((resolve) => window.__game.game.events.once('postrender', resolve));
    await frame();
    await frame();
  });
}

/** Isolate painted orange pixels by comparing the same frozen frame with its crosshair hidden. */
export async function measureDeploymentCrosshair(
  marked: Buffer,
  clear: Buffer,
  crop: { left: number; top: number; width: number; height: number },
) {
  const [shown, hidden] = await Promise.all(
    [marked, clear].map((buf) => sharp(buf).extract(crop).removeAlpha().raw().toBuffer()),
  );
  let pixels = 0,
    left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (let i = 0; i < shown.length; i += 3) {
    const r = shown[i],
      g = shown[i + 1],
      b = shown[i + 2];
    const delta =
      Math.abs(r - hidden[i]) + Math.abs(g - hidden[i + 1]) + Math.abs(b - hidden[i + 2]);
    if (delta <= 60 || r <= 145 || r <= g || g <= 1.6 * b) continue;
    const x = crop.left + ((i / 3) % crop.width),
      y = crop.top + Math.floor(i / 3 / crop.width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    pixels++;
  }
  return {
    pixels,
    width: right - left + 1,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  };
}
