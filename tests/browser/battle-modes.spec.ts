import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  reducedMotion: 'reduce',
});
const out = 'output/menu-evidence/battle-modes';
test('Battle cards use both package widths, keep the local trophy offer and lead to the full campaign', async ({
  page,
  browserName,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.attack-btn').tap();
  const card = page.locator('.battle-card');
  const battle = page.getByRole('tab', { name: 'Multiplayer' });
  const back = page.locator('[data-action="panel-back"]');
  const log = page.locator('[data-action="campaign-log"]');
  await expect(battle).toHaveAttribute('aria-selected', 'true');
  await expect(card).toHaveCount(2);
  await expect(page.locator('.campaign-card')).toHaveCount(0);
  const misses: string[] = [];
  for (const th of [6, 7]) {
    await page.evaluate((th) => {
      const { model, hud } = window.__game;
      model.townhall!.level = th;
      hud.render();
    }, th);
    await expect(card.first()).toHaveAttribute('data-mode', th < 7 ? 'wide' : 'casual');
    await expect(card.last()).toHaveAttribute('data-mode', th < 7 ? 'locked' : 'ranked');
    for (const [width, height] of [
      [320, 480],
      [390, 844],
      [568, 320],
      [844, 390],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({ path: `${out}/th${th}-${width}-${browserName}.png` });
      const bad = await page.locator('.campaign-modal').evaluate((el) => {
        const errors: string[] = [];
        const rect = el.getBoundingClientRect();
        for (const b of el.querySelectorAll<HTMLElement>('button:not([hidden])')) {
          const box = b.getBoundingClientRect();
          if (
            box.width < 44 ||
            box.height < 44 ||
            box.left < rect.left - 1 ||
            box.right > rect.right + 1 ||
            box.bottom > rect.bottom ||
            !b.contains(
              document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
            )
          )
            errors.push(b.dataset.action!);
        }
        return errors;
      });
      if (bad.length) misses.push(`${th}/${width}: ${bad}`);
    }
  }
  expect.soft(misses).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await log.tap();
  await expect(page.locator('[data-panel="battle-log"]')).toBeVisible();
  await back.tap();
  await expect(log).toBeFocused();
  for (const verb of ['battle-info', 'ranked-info', 'league-guide']) {
    const btn = page.locator(`[data-action="${verb}"]`);
    await btn.tap();
    await expect(page.locator('.mode-guide')).toBeVisible();
    if (verb === 'battle-info') await expect(page.locator('.mode-guide')).toContainText('350');
    else await expect(page.locator('.mode-guide tbody tr')).toHaveCount(36);
    await back.tap();
    await expect(btn).toBeFocused();
  }
  await page.locator('[data-action="campaign-view:list"]').tap();
  await expect(page.locator('.campaign-card')).toHaveCount(156);
  await battle.tap();
  await expect(card).toHaveCount(2);
  await page.locator('[data-action="ladder"]').tap();
  await expect(page.locator('.ladder-stake')).toBeVisible();
});
