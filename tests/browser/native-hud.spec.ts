import controls from '../../reference/hud/v19.json' with { type: 'json' };
import { openVillage } from './open-village';
import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`retained HUD icons and themed controls keep Battle, Build and Settings usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    await openVillage(page);
    const attack = page.getByRole('button', { name: 'Battle', exact: true });
    await expect(attack).toBeVisible();
    const build = page.getByRole('button', { name: 'Build', exact: true });
    const { width: w, height: h, y } = (await attack.boundingBox())!;
    expect(await build.boundingBox()).toMatchObject({ width: w, height: h, y });
    expect(w).toBe(h);
    expect(h).toBe(width === 390 ? 75 : 114);
    for (const face of controls.controls) {
      const image = page.locator(`[data-hud-face="${face.role}"]`);
      await expect(image).toHaveAttribute('alt', '');
      await expect(image).toHaveAttribute('src', '/' + face.path);
      await expect(image).toHaveCSS('object-fit', 'contain');
      expect(
        await image.evaluate(async (el: HTMLImageElement) => {
          await el.decode();
          return [el.naturalWidth, el.naturalHeight];
        }),
      ).toEqual([face.width, face.height]);
      if (width === 390 && face.role === 'shop') {
        await expect(image).toBeHidden();
        continue;
      }
      await expect(image).toBeVisible();
      expect(
        await image.evaluate((el) => {
          const box = el.getBoundingClientRect(),
            parent = el.closest('button')!,
            button = parent.getBoundingClientRect();
          return (
            box.left >= button.left &&
            box.top >= button.top &&
            box.right <= button.right &&
            box.bottom <= button.bottom &&
            parent.contains(
              document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
            )
          );
        }),
      ).toBe(true);
    }
    if (width === 1440) {
      await expect(page.locator('.village-portrait')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Zoom out' })).toHaveCount(0);
    }
    for (const action of [attack, build]) {
      const label = await action.locator('span').boundingBox();
      expect(label!.y).toBeGreaterThanOrEqual(y + 0.63 * h);
      expect(label!.y + label!.height).toBeLessThanOrEqual(y + h);
    }
    await page.addStyleTag({
      content: '* { animation: none !important; transition: none !important; }',
    });
    await page.screenshot({ path: `output/playtest/native-campaign-hud-${width}.png` });
    await attack.click();
    await page.getByRole('button', { name: 'Open campaign list' }).click();
    await expect(page.getByRole('dialog', { name: 'Campaign' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Scout Payback' })).toBeVisible();
    await page.keyboard.press('Escape');
    await build.click();
    await expect(page.locator('.drawer-sheet')).toBeVisible();
    await page.locator('[data-action="close-drawer"]').click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Settings', exact: true })).toBeVisible();
  });
}

test('Battle tracks the unlocked Star Bonus and carries extra stars after payout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page);
  const attack = page.getByRole('button', { name: 'Battle', exact: true });
  const counter = attack.locator('.battle-bonus-counter');
  await expect(counter).toHaveCount(0);
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m } = window.__game;
    m.townhall!.level = 7;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 26, 20, 1));
    m.state.starBonus = { stars: 0, readyAt: 0 };
    m.changed();
  });
  await expect(counter).toBeVisible();
  await expect(counter).toHaveCSS('background-image', /battle-stars.png/);
  await attack.focus();
  for (const count of [0, 1, 2, 3, 4, 5, 7]) {
    await page.evaluate((stars) => {
      const { model: m } = window.__game;
      m.state.starBonus!.stars = stars;
      m.changed(true);
    }, count);
    const shown = Math.min(5, count);
    await expect(counter).toHaveCSS('background-position-y', `${shown * 20}%`);
    await expect(attack).toHaveAttribute('aria-description', `Star Bonus · ${shown} of 5 stars`);
    await expect(attack).toBeFocused();
  }
  await page.evaluate(() => window.__game.model.collectStarBonus());
  await expect(counter).toHaveAttribute('data-stars', '2');
  await expect(page.locator('#toast')).not.toHaveClass(/\bshow\b/);
  await expect(page.locator('#toast')).toHaveCSS('opacity', '0');
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [568, 320],
    [320, 480],
    [667, 361],
    [700, 381],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const box = (await counter.boundingBox())!;
    const face = (await attack.boundingBox())!;
    expect(Math.abs(box.y - (face.y - (33 / 126) * face.height))).toBeLessThan(1);
    const edit = (await page.locator('.left-tools [data-action="edit"]').boundingBox())!;
    const manage = (await page.locator('.army-label button').boundingBox())!;
    expect(edit.x + edit.width <= manage.x || edit.y + edit.height <= manage.y).toBeTruthy();
    const blocked = await counter.evaluate((el) => {
      const c = el.getBoundingClientRect();
      return Array.from(document.querySelectorAll('#hud button:not(.attack-btn)')).flatMap(
        (button) => {
          const b = button.getBoundingClientRect();
          return b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top
            ? [button.getAttribute('data-action')]
            : [];
        },
      );
    });
    expect(blocked, `${width} × ${height} counter`).toEqual([]);
    await page.screenshot({ path: `output/menu-evidence/wallet/battle-${width}.png` });
  }
  await attack.click();
  await expect(page.getByRole('dialog', { name: 'Multiplayer' })).toBeVisible();
});

test('Battle, Build, Shop and achievement overlays track the cropped faces through rotation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openVillage(page);
  await page.locator('#loading').waitFor({ state: 'detached' });
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [1440, 960],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    for (const role of ['battle', 'build', 'shop', 'awards'] as const) {
      const face = controls.controls.find((c) => c.role === role)!;
      const overlay = controls.overlays[role];
      const image = page.locator(`[data-hud-face="${role}"]`);
      if (role === 'shop' && !(await image.isVisible())) continue;
      await expect(image).toBeVisible();
      const art = (await image.boundingBox())!;
      const scale = Math.min(art.width / face.width, art.height / face.height);
      const ox = art.x + (art.width - face.width * scale) / 2 - face.bounds[0] * scale;
      const oy = art.y + (art.height - face.height * scale) / 2 - face.bounds[1] * scale;
      const parent = image.locator('..');
      if ('label' in overlay) {
        const [l, t, r, b] = overlay.label.bounds;
        const caption = parent.locator('.hud-caption');
        await expect(caption).toHaveText(overlay.label.text);
        const box = (await caption.boundingBox())!;
        expect(Math.abs(box.x + box.width / 2 - (ox + ((l + r) * scale) / 2))).toBeLessThan(1);
        expect(Math.abs(box.y + box.height / 2 - (oy + ((t + b) * scale) / 2))).toBeLessThan(1);
        expect(Math.abs(box.width - (r - l) * scale)).toBeLessThan(1);
        expect(await caption.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      }
      if (role === 'awards' || role === 'battle') {
        const badge = parent.locator('.notification');
        await expect(badge).toBeVisible();
        const box = (await badge.boundingBox())!;
        expect(Math.abs(box.x + box.width / 2 - (ox + overlay.notice.x * scale))).toBeLessThan(1);
        expect(Math.abs(box.y + box.height / 2 - (oy + overlay.notice.y * scale))).toBeLessThan(1);
      }
    }
    await page.screenshot({ path: `output/menu-evidence/buttons-19/village-${width}.png` });
  }
});
