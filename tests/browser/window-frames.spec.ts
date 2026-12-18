import { expect, test } from '@playwright/test';
import frames from '../../reference/hud/window-frames-19.json' with { type: 'json' };
import fonts from '../../reference/fonts/hud-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({ viewport: { width: 1200, height: 860 }, reducedMotion: 'reduce' });

test('shared popup, profile and guide register title and controls against the outer frame', async ({
  page,
}, info) => {
  await openVillage(page);
  for (const [panel, key, face] of [
    ['buildings', 'template', 'close'],
    ['achievements', 'profile', 'profile-close'],
    ['help', 'guide', 'guide-close'],
  ] as const) {
    await page.evaluate((id) => {
      const { hud } = window.__game;
      hud.show(id === 'buildings' ? 'builders' : id);
    }, panel);
    if (panel === 'buildings')
      await page.locator('[data-panel=builders] [data-action=buildings]').click();
    const modal = page.locator(`[data-panel="${panel}"]`);
    await expect(modal).toBeVisible();
    const title = modal.locator('#modal-title');
    const close = modal.locator('.close-btn');
    const frame = frames.assets[key];
    const art = frames.assets[face];
    await expect(modal).toHaveCSS('border-image-source', new RegExp(frame.path));
    await expect(title).toHaveCSS('font-size', fonts.titles[key].fontSize + 'px');
    expect(
      await close.evaluate((el) => getComputedStyle(el, '::before').backgroundImage),
    ).toContain(art.path);
    const box = (await modal.boundingBox())!;
    const text = (await title.boundingBox())!;
    const button = (await close.boundingBox())!;
    const native = frames.windows[key];
    expect(Math.abs(text.x + text.width / 2 - box.x - box.width / 2)).toBeLessThan(1);
    const right = frame.size[0] + frame.origin[0] - native.close.x - art.origin[0] - art.size[0];
    const top = native.close.y + art.origin[1] - frame.origin[1];
    expect(Math.abs(box.x + box.width - button.x - button.width - right)).toBeLessThan(1);
    expect(Math.abs(button.y - box.y - top)).toBeLessThan(1);
    expect([button.width, button.height]).toEqual(art.size);
    if (key === 'template') {
      const back = (await modal.locator('.panel-back-btn').boundingBox())!;
      const slot = frames.windows.template;
      expect([back.width, back.height]).toEqual(frames.assets.back.size);
      expect(back.x + back.width / 2 - box.x).toBeCloseTo(slot.back.x - frame.origin[0], 0);
      expect(back.y + back.height / 2 - box.y).toBeCloseTo(slot.back.y - frame.origin[1], 0);
      const bounds = slot.title.bounds;
      expect(text.y + text.height / 2 - box.y).toBeCloseTo(
        (bounds[1] + bounds[3]) / 2 - frame.origin[1],
        0,
      );
      const header = (await modal.locator('.modal-header').boundingBox())!;
      expect(header.height).toBeCloseTo(slot.container.y - frame.origin[1], 0);
    }
    await modal.screenshot({ path: info.outputPath(panel + '.png') });
    await close.click();
    await expect(modal).toBeHidden();
  }
});
