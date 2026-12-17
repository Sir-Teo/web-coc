import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

for (const viewport of [
  { width: 1440, height: 960 },
  { width: 390, height: 844 },
]) {
  test(`the level shield and profile show chief XP at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').click();
    await page.locator('#loading').waitFor({ state: 'detached' });
    const profile = page.locator('.village-profile');
    const shield = profile.locator('.level-shield');
    // A new village holds 1,850 XP: level 10 on the client curve, 20 of 450 toward level 11.
    await expect(shield).toHaveText('10');
    await expect(profile).toHaveAttribute('aria-label', 'Chief level 10, 20 of 450 XP to level 11');
    await expect(shield.locator('img')).toHaveAttribute(
      'src',
      '/assets/hud-native/v19/profile-level.png',
    );
    await expect(profile.locator('.village-portrait')).toBeVisible();
    await page.evaluate(async () => {
      const { model } = window.__game;
      const { makeBuilding } = await import('/src/game/model.ts');
      model.townhall!.level = 8;
      model.state.buildings.push(makeBuilding(model.state.nextId++, 'clancastle', 26, 20, 1));
    });
    await page.screenshot({ path: `output/menu-evidence/profile/home-${viewport.width}.png` });
    await profile.click();
    await expect(page.locator('.chief-xp')).toContainText('20 / 450 XP to level 11');
    // Ore art ships at several hundred pixels; the Star Bonus row must hold it to icon size.
    const sizes = await page
      .locator('.star-bonus-reward img:visible')
      .evaluateAll((images) => images.map((img) => img.getBoundingClientRect().height));
    expect(sizes.length).toBeGreaterThan(0);
    for (const height of sizes) expect(height).toBeLessThanOrEqual(24);
    await page.screenshot({ path: `output/playtest/chief-experience-${viewport.width}.png` });
  });
}

test('a completed upgrade updates the profile and XP meter across a level boundary', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page);
  const profile = page.locator('.village-profile');
  const badge = profile.locator('.level-shield');
  const expected = await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    scene.paused = true;
    m.state.gold = 7000;
    m.state.xp = 2279; // One point short of level 11.
    const cannon = m.state.buildings.find((b) => b.kind === 'cannon')!;
    m.upgrade(cannon.id);
    if (!cannon.upgradeEnd) throw Error('Upgrade failed to start');
    const earned = Math.floor(Math.sqrt((cannon.upgradeEnd - m.clock) / 1000));
    m.tick(cannon.upgradeEnd);
    return earned - 1;
  });
  await expect(badge).toHaveText('11');
  await expect(profile).toHaveAccessibleName(`Chief level 11, ${expected} of 500 XP to level 12`);
  await expect(page.locator('#toast')).toContainText('Chief level 11!');
  await page.screenshot({ path: 'output/menu-evidence/profile/level-up.png' });
  await profile.locator('.player-name').click();
  const meter = page.getByRole('progressbar', { name: 'Chief experience' });
  await expect(meter).toHaveAttribute('aria-valuenow', String(expected));
  await expect(meter).toHaveAttribute('aria-valuemax', '500');
  await page.keyboard.press('Escape');
  await expect(profile).toBeFocused();
  await expect(page.locator('#toast')).not.toHaveClass(/\bshow\b/);
  await expect(page.locator('#toast')).toHaveCSS('opacity', '0');

  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.xp = 100000000;
    m.changed();
  });
  await expect(badge).toHaveText('500');
  await expect(profile).toHaveAccessibleName('Chief level 500, Maximum level');
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(profile).toBeInViewport({ ratio: 1 });
    const layout = await profile.evaluate((el) => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const name = box('.player-name'),
        hall = box('.player-hall');
      const label = box('.level-shield b'),
        badge = box('.level-shield');
      return {
        order: name.bottom <= hall.top + 0.5,
        fits: label.left >= badge.left && label.right <= badge.right,
        safe: el.getBoundingClientRect().right < box('.resources').left,
      };
    });
    expect(layout, `${width} × ${height}`).toEqual({ order: true, fits: true, safe: true });
    await page.screenshot({ path: `output/menu-evidence/profile/cap-${width}.png` });
  }
  await profile.locator('.village-portrait').click();
  await expect(meter).toHaveAttribute('aria-valuetext', 'Maximum chief level');
});
