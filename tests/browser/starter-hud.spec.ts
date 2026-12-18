import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';
import pass from '../../reference/starter-challenges/ui-19.json' with { type: 'json' };

test.use({ hasTouch: true, reducedMotion: 'reduce' });

test('the free pass has a reachable village shortcut, live claims and a Town Hall cutoff', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.starter = {
      counts: { TH2_Battle_LootGold: 4000, TH2_Destroy_HomeBuildings: 50 },
      claimed: [],
    };
    m.state.elixir = 0;
    m.changed();
  });
  const launch = page.locator('.starter-launch');
  await expect(launch).toHaveAccessibleName('Starter Pass');
  await expect(launch.locator('img')).toHaveAttribute('src', '/' + pass.assets.silver.path);
  const badge = launch.locator('.notification');
  const count = await page.evaluate(() => window.__game.model.starterClaimable);
  await expect(badge).toHaveText(String(count));
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(launch).toBeInViewport({ ratio: 1 });
    if (width >= 568) {
      const battle = (await page.locator('.attack-btn').boundingBox())!;
      const face = (await launch.boundingBox())!;
      const scale = battle.width / 126;
      expect(face.width).toBeCloseTo(pass.assets.silver.size[0] * scale, 1);
      expect(face.x + face.width / 2 - battle.x - battle.width / 2).toBeCloseTo(
        (pass.placement.x - pass.battle.x) * scale,
        1,
      );
      expect(face.y + face.height / 2 - battle.y - battle.height / 2).toBeCloseTo(
        (pass.placement.y - pass.battle.y) * scale,
        1,
      );
    }
    await page.screenshot({ path: info.outputPath(`village-${width}.png`) });
    const overlaps = await launch.evaluate((el) => {
      const a = el.getBoundingClientRect();
      return Array.from(document.querySelectorAll('#hud button'))
        .filter((other) => {
          const b = other.getBoundingClientRect();
          return (
            el !== other &&
            b.width > 0 &&
            b.height > 0 &&
            b.right > a.left &&
            b.left < a.right &&
            b.top < a.bottom &&
            b.bottom > a.top
          );
        })
        .map((b) => b.getAttribute('data-action'));
    });
    expect.soft(overlaps, String(width)).toEqual([]);
    await launch.tap({ trial: true, timeout: 3000 });
  }
  await launch.tap();
  const body = page.locator('.starter-body');
  await expect(body).toHaveAttribute('data-starter-state', 'active');
  await expect(body.locator('.starter-task-icon').first()).toHaveCSS(
    'background-image',
    /starter-tasks\.png/,
  );
  for (const [width, height] of [
    [1440, 960],
    [844, 390],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const art = body.locator('.starter-reward-label img');
    for (const [i, kind] of (['elixir', 'gold', 'gems'] as const).entries()) {
      await expect(art.nth(i)).toHaveAttribute('src', '/' + pass.assets[kind].path);
    }
    await expect(body.locator('[data-action="starter-claim:0"]')).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`rewards-${width}.png`) });
  }
  await body.locator('#starter-reward-jump').selectOption('5');
  await expect(body.locator('[data-action="starter-move:right"] img')).toHaveAttribute(
    'src',
    '/' + pass.assets['right-drop'].path,
  );
  await body.locator('#starter-reward-jump').selectOption('0');
  await body.locator('[data-action="starter-claim:0"]').tap();
  await expect(body.locator('[data-tier="0"]')).toContainText('Claimed');
  expect(await page.evaluate(() => window.__game.model.state.elixir)).toBe(2000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: info.outputPath('claim.png') });
  await expect(page.locator('#toast')).not.toHaveClass(/\bshow\b/);
  await body.getByRole('tab', { name: 'Challenges' }).tap();
  await expect(body.locator('.starter-challenges-section')).toBeVisible();
  await page.screenshot({ path: info.outputPath('challenges.png') });
  await page.locator('[data-action="close"]').tap();
  await expect(launch).toBeFocused();
  if (count === 1) await expect(badge).toHaveCount(0);
  else await expect(badge).toHaveText(String(count - 1));
  for (const level of [1, 6, 7]) {
    await page.evaluate((level) => {
      const m = window.__game.model;
      m.townhall!.level = level;
      m.changed();
    }, level);
    await expect(launch).toHaveCount(level === 6 ? 1 : 0);
    if (level === 6) {
      await launch.tap();
      await expect(body.locator('.starter-task-icon')).toHaveCount(60);
      const faces = await body
        .locator('.starter-task-icon')
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundPosition));
      expect(new Set(faces).size).toBe(pass.sources.length);
      await page.locator('[data-action="close"]').tap();
    }
  }
});
