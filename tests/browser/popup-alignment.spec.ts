import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ reducedMotion: 'reduce' });

test('popup tabs and progress bars stay aligned as the viewport changes', async ({ page }) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.townhall!.upgradeStart = model.clock - 60000;
    model.townhall!.upgradeEnd = model.clock + 60000;
    model.changed();
    hud.render();
  });

  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [1200, 860],
  ]) {
    await page.setViewportSize({ width, height });
    for (const panel of [
      'layouts',
      'battle-log',
      'deployment-size',
      'treasure',
      'troop-info',
      'builders',
      'progression',
      'starter',
    ] as const) {
      await page.evaluate((id) => {
        const { hud } = window.__game;
        hud.show(null);
        hud.show(id);
      }, panel);
      const modal = page.locator(`[data-panel="${panel}"]`);
      await expect(modal).toBeVisible();
      // The wide Attack Log has a separate tab slot beside its toolbar.
      if (panel !== 'battle-log' || width < 736) {
        const offset = await modal.evaluate((dialog) => {
          const box = dialog.getBoundingClientRect();
          const title = dialog.querySelector('#modal-title')!.getBoundingClientRect();
          return Math.abs(title.left + title.width / 2 - box.left - box.width / 2);
        });
        expect(offset, `${panel} at ${width}`).toBeLessThanOrEqual(1);
      }
      if (panel === 'layouts' && width === 1200) {
        await expect(modal).toHaveCSS('width', '904px');
        await expect(modal).toHaveCSS('height', '631px');
      }
      if (panel === 'troop-info') {
        const bars = modal.locator('.unit-meter');
        await expect(bars.first()).toBeVisible();
        for (const bar of await bars.all()) {
          expect(
            await bar.evaluate((el) => {
              const value = el.closest('dd')!.getBoundingClientRect();
              const track = el.getBoundingClientRect();
              return track.top >= value.bottom && Math.abs(track.left - value.left) <= 1;
            }),
          ).toBe(true);
        }
      }
      if (panel === 'builders' || panel === 'progression') {
        const meter = modal.locator('progress').first();
        await expect(meter).toHaveAttribute('value', '50');
        await expect(meter).toHaveCSS('height', '14px');
        await expect(meter).toHaveCSS('border-image-source', /popup-main-bg[.]png/);
        expect(
          await meter.evaluate((el) => {
            const box = el.getBoundingClientRect();
            const row = el.parentElement!.getBoundingClientRect();
            return box.left >= row.left && box.right <= row.right;
          }),
        ).toBe(true);
      }
      if (panel === 'starter') {
        await modal.getByRole('tab', { name: 'Challenges' }).click();
        const bars = modal.locator('.starter-challenge .journey-bar');
        await expect(bars.first()).toHaveCSS('border-image-source', /popup-small-bg[.]png/);
        const tracks = await bars.evaluateAll((bars) =>
          bars.map((bar) => {
            const { left, right } = bar.getBoundingClientRect();
            return [left, right];
          }),
        );
        expect(tracks.length).toBeGreaterThan(1);
        for (const track of tracks) expect(track).toEqual(tracks[0]);
      }
    }
  }
});
