import { expect, test } from '@playwright/test';
import { initialSave, makeBuilding } from '../../src/game/model';
import frames from '../../reference/hud/classic-home-frame.json' with { type: 'json' };
import news from '../../reference/hud/home-news.json' with { type: 'json' };
import { enableVillageShortcuts } from '../../scripts/enable-village-shortcuts.mjs';

for (const frame of frames.frames) {
  const [width, height] = frame.viewport;
  test(`Home News, Shop and the field receive separate taps at ${width} × ${height}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height });
    const now = Date.now();
    await page.clock.setFixedTime(now);
    const save = initialSave(now);
    save.tutorial = true;
    save.gold = 0;
    for (const building of save.buildings) building.stored = 0;
    save.buildings.push({ ...makeBuilding(save.nextId++, 'goldmine', 28, 14), stored: 100 });
    await page.addInitScript(s => {
      if (!localStorage.getItem('crown-clan-save-v1')) localStorage.setItem('crown-clan-save-v1', JSON.stringify(s));
    }, save);
    // Exercise the real top-level navigation while keeping third-party content out of the test.
    await context.route(news.url, route => route.fulfill({ body: 'News', contentType: 'text/html' }));
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
    const link = page.getByRole('link', { name: /News/ });
    const face = (await link.locator('img').boundingBox())!;
    const [x, y] = frame.centers.news;
    expect(Math.abs(face.x + face.width / 2 - x)).toBeLessThan(1.5);
    expect(Math.abs(face.y + face.height / 2 - y)).toBeLessThan(1.5);
    expect(Math.abs(face.width - frame.artSizes.news[0])).toBeLessThan(1);
    expect(Math.abs(face.height - frame.artSizes.news[1])).toBeLessThan(1);
    const wallet = page.locator('[data-resource="gold"]');
    await expect(page.locator('.collect-btn')).toHaveCount(0);
    const field = { x: x - 32, y };
    expect(await page.evaluate(p => document.elementFromPoint(p.x, p.y)?.tagName, field)).toBe('CANVAS');
    await page.mouse.click(field.x, field.y);
    await expect(wallet).toHaveText('0');
    const [opened] = await Promise.all([page.waitForEvent('popup'), page.mouse.click(x, y)]);
    await expect(opened).toHaveURL(news.url);
    await opened.close();
    await expect(wallet).toHaveText('0');
    await page.locator('.shop-btn').click();
    await expect(page.locator('.drawer-sheet')).toBeVisible();
    await page.locator('[data-action="close-drawer"]').click();
    await enableVillageShortcuts(page);
    await expect(link).toBeVisible();
    await page.locator('.collect-btn').click();
    await expect(wallet).toHaveText('100');
    await page.reload();
    await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
    await expect(wallet).toHaveText('100');
    await expect(link).toHaveAttribute('href', news.url);
  });
}
