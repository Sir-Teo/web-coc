import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 844, height: 390 } });

test('the attack strip uses the available width without crossing the controls', async ({
  page,
  browserName,
}) => {
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.startLadder();
    model.changed();
    scene.sync();
  });
  await expect(page.locator('.scouting-hud-top')).toHaveAttribute('data-scout-art', 'ready');
  await page.evaluate(() => {
    window.__game.scene.paused = true;
  });
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const cards = page.locator('#deployment-cards');
  const check = async (width: number, height: number, stage: string) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    const info = await cards.evaluate((el) => {
      const area = el.closest('.battle-bottom')!;
      const tray = el.getBoundingClientRect();
      const visible = [...el.querySelectorAll('.troop-card')].filter((card) => {
        const box = card.getBoundingClientRect();
        return box.left >= tray.left && box.right <= tray.right;
      });
      const controls = [
        ...area.querySelectorAll(
          ':scope > button,.deployment-shortcut button,.destruction,.deploy-label',
        ),
      ];
      const overlap = controls.filter(
        (item) => item.getBoundingClientRect().bottom > tray.top + 0.5,
      );
      return {
        width: tray.width,
        bottom: tray.bottom,
        height: tray.height,
        count: visible.length,
        overlap: overlap.map((item) => item.className),
        usable: visible.every((card) => {
          const box = card.getBoundingClientRect();
          return card.contains(
            document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
          );
        }),
      };
    });
    await page.screenshot({
      path: `output/menu-evidence/attack-strip-19/${browserName}-${stage}-${width}.png`,
    });
    expect.soft(info.width).toBeCloseTo(width, 0);
    expect.soft(info.bottom).toBeCloseTo(height, 0);
    if (width === 1024) expect.soft(info.height).toBe(123);
    expect.soft(info.overlap).toEqual([]);
    expect.soft(info.usable).toBe(true);
    if (width >= 844) expect.soft(info.count).toBe(9);
  };
  for (const [w, h] of [
    [844, 390],
    [568, 320],
    [390, 844],
    [1024, 768],
  ])
    await check(w, h, 'scout');
  await page.locator('[data-action="troop:giant"]').tap();
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    if (!model.deploy(2, 2)) throw Error('Unable to deploy the Giant');
    model.changed();
    scene.sync();
  });
  await expect(page.locator('[data-action="surrender"]')).toBeVisible();
  for (const [w, h] of [
    [568, 320],
    [844, 390],
    [1024, 768],
  ])
    await check(w, h, 'live');
});
