import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { expect, test } from '@playwright/test';

test('desktop catalog titles clear tabs and the battle clock stays centered', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 700 });
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  for (const button of ['.shop-btn', '.train-add']) {
    await page.locator(button).click();
    const title = page.locator(button === '.train-add'
      ? '.army-head [role="tab"][aria-selected="true"]'
      : '.drawer-head h2');
    await expect(title).toBeInViewport({ ratio: 1 });
    for (const width of [960, 1152, 1440]) {
      await page.setViewportSize({ width, height: 700 });
      await expect
        .poll(() =>
          title.evaluate((node) => {
            const text = document.createRange();
            text.selectNodeContents(node);
            const rect = text.getBoundingClientRect();
            const head = node.closest('header')!;
            return (
              rect.left >= head.getBoundingClientRect().left &&
              rect.top >= head.getBoundingClientRect().top &&
              [...head.querySelectorAll('button, input, select')].every((control) => {
                const box = control.getBoundingClientRect();
                return (
                  control === node || !box.width ||
                  box.bottom <= rect.top ||
                  box.top >= rect.bottom ||
                  box.left >= rect.right ||
                  box.right <= rect.left
                );
              })
            );
          }),
        )
        .toBe(true);
    }
    await page.locator('[data-action="close-drawer"]').click();
  }
  await openCampaignList(page, 'click');
  await page.locator('[data-action="attack:0"]').click();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  for (const mode of ['scouting-hud-top', 'battle-live-top']) {
    if (mode === 'battle-live-top')
      await page.evaluate(() => {
        const { model, hud } = window.__game;
        model.deploy(8, 8);
        hud.render();
      });
    const clock = page.locator('.' + mode + ' .battle-clock');
    await expect(clock).toBeVisible();
    for (const width of [960, 1152, 1440]) {
      await page.setViewportSize({ width, height: 700 });
      await expect
        .poll(() =>
          clock.evaluate((node) => {
            const text = document.createRange();
            text.selectNodeContents(node);
            const rect = text.getBoundingClientRect();
            return Math.abs(rect.x + rect.width / 2 - innerWidth / 2);
          }),
        )
        .toBeLessThanOrEqual(1);
    }
  }
});
