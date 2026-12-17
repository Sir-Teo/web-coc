import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import profile from '../../reference/achievements/ui-19.json' with { type: 'json' };

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 844, height: 390 } });

for (const [width, height] of [
  [844, 390],
  [320, 480],
])
  test(`clearing the fifth obstacle announces the new tier once without paying it at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height });
    await openVillage(page, 'tap');
    const slider = page.locator('[data-award-notice]');
    await expect(slider).toHaveCount(0);
    const after = await page.evaluate(() => {
      const { model: m, hud, game } = window.__game;
      game.loop.sleep();
      m.state.gold = m.state.elixir = 5000000;
      m.state.achievements = { counts: { clear_obstacles: 4 }, claimed: {} };
      hud.render();
      const obstacle = m.obstacles[0];
      if (!m.removeObstacle(obstacle.id)) throw Error('Could not start clearing');
      m.tick(obstacle.removeEnd!);
      hud.render();
      return m.state.gems;
    });
    await expect(slider).toHaveAttribute('data-award-notice', 'clear_obstacles');
    await expect(slider).toContainText('Nice and Tidy');
    await expect(slider.locator('i')).toHaveCount(1);
    expect(await slider.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await page.screenshot({ path: info.outputPath(`unlocked-${width}.png`) });
    expect(
      await slider.evaluate((el) => {
        const a = el.getBoundingClientRect();
        return Array.from(document.querySelectorAll('#hud button, #toast.show'))
          .filter((b) => {
            const r = b.getBoundingClientRect();
            return (
              r.width &&
              r.height &&
              r.right > a.left &&
              r.left < a.right &&
              r.top < a.bottom &&
              r.bottom > a.top
            );
          })
          .map((b) => b.getAttribute('data-action') ?? b.id);
      }),
    ).toEqual([]);
    await expect(slider).toHaveCount(0);
    await page.evaluate(() => window.__game.hud.render());
    await expect(slider).toHaveCount(0);
    await page.locator('.left-tools [data-action="achievements"]').tap();
    await page.locator('[data-action="achievement-jump:awards"]').tap();
    const row = page.locator('[data-achievement="clear_obstacles"]');
    const claim = row.locator('.quest-claim');
    await expect(claim).toHaveText(profile.claim);
    const amount = await page.evaluate(
      () =>
        window.__game.model.achievements.find((a) => a.def.id === 'clear_obstacles')!.next!.gems,
    );
    await claim.tap();
    expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(after + amount);
    await expect(row.locator('.achievement-stars .won')).toHaveCount(1);
    await expect(row.locator('.quest-progress')).toHaveAttribute('aria-valuenow', '5');
    await expect(row.locator('.achievement-receipt')).toBeVisible();
    await page.locator('[data-action="close"]').tap();
    await expect(slider).toHaveCount(0);
  });

test('profile rows keep earned records, large progress counts and boss objectives readable', async ({
  page,
}, info) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.achievements = {
      counts: { victory_points: 1350, loot_gold: 99999999 },
      claimed: { victory_points: 3, loot_gold: 2 },
    };
    hud.render();
  });
  await page.locator('.left-tools [data-action="achievements"]').tap();
  await page.locator('[data-action="achievement-jump:awards"]').tap();
  const trophy = page.locator('[data-achievement="victory_points"]');
  await expect(trophy).toContainText('Trophy record: 1,350');
  await expect(trophy.locator('.achievement-stars .won')).toHaveCount(3);
  await expect(trophy.locator('.claimed-check')).toHaveAttribute(
    'src',
    '/' + profile.assets.check.path,
  );
  await expect(page.locator('.achievement-section')).not.toContainText('<value>');
  for (const id of ['dragon_slayer', 'pekka_slayer']) {
    const boss = page.locator(`[data-achievement="${id}"]`);
    await expect(boss.locator('.quest-progress')).toHaveCount(0);
    await expect(boss).toContainText('In progress');
  }
  const gold = page.locator('[data-achievement="loot_gold"]');
  await expect(gold.locator('.quest-count')).toHaveText('99,999,999 / 100,000,000');
  await expect(gold.locator('.quest-claim')).toHaveCount(0);
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await gold.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: info.outputPath(`rows-${width}.png`) });
    const bad = await page
      .locator('.achievement, .quest-count, .achievement-counters > span, .quest-claim')
      .evaluateAll((els) =>
        els
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 || (el.matches('button') && el.clientHeight < 44),
          )
          .map((el) => [
            el.className,
            el.textContent?.slice(0, 26),
            el.scrollWidth,
            el.clientWidth,
          ]),
      );
    expect.soft(bad, String(width)).toEqual([]);
  }
});

test('a third tier uses the package timing and stops when the profile opens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openVillage(page, 'tap');
  const timing = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.achievements = { counts: { clear_obstacles: 499 }, claimed: { clear_obstacles: 2 } };
    hud.render();
    m.state.achievements.counts.clear_obstacles++;
    hud.render();
    const notice = document.querySelector('[data-award-notice="clear_obstacles"]')!;
    return {
      stars: notice.querySelectorAll('i').length,
      duration: notice.getAnimations()[0].effect!.getTiming().duration,
      animations: notice.getAnimations({ subtree: true }).length,
    };
  });
  expect(timing).toEqual({
    stars: 3,
    duration: (1000 * profile.slider.frames) / profile.slider.fps,
    animations: 4,
  });
  await page.locator('.left-tools [data-action="achievements"]').tap();
  await expect(page.locator('[data-award-notice]')).toHaveCount(0);
  await expect(page.locator('[data-achievement="clear_obstacles"] .quest-claim')).toBeEnabled();
});
