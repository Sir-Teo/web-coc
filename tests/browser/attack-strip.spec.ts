import { expect, test } from '@playwright/test';
import controls from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import score from '../../reference/hud/battle-score-19.json' with { type: 'json' };
import deployment from '../../reference/hud/deployment-19.json' with { type: 'json' };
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
  await expect(page.locator('.deployment-shortcut,[data-action="deployment-page"]')).toHaveCount(0);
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
          ':scope > button,.destruction,.deploy-label',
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
    if (width >= 960) {
      const name =
        width === 960
          ? 'iphone_attack_menu'
          : width === 1136
            ? 'iphone5_attack_menu'
            : 'attack_menu';
      const { bounds } = deployment.strips[name];
      expect.soft(info.height).toBe(-bounds[1]);
      const checkBounds = async (
        selector: string,
        [l, t, r, b]: number[],
        x: number,
        y: number,
      ) => {
        const rect = (await page.locator(selector).boundingBox())!;
        for (const [actual, expected] of [
          [rect.x, x + l],
          [rect.y, y + t],
          [rect.width, r - l],
          [rect.height, b - t],
        ])
          expect.soft(actual, `${stage} ${width} ${selector}`).toBeCloseTo(expected, 0);
      };
      const speed = controls.speedPlacement;
      await checkBounds('.battle-speed', controls.speedBounds, width + speed.x, height + speed.y);
      await expect(page.locator('.battle-clock > span')).toHaveCSS('font-size', `${score.clock.titleSize}px`);
      await expect(page.locator('#battle-timer')).toHaveCSS('font-size', `${score.clock.timeSize}px`);
      // Only the centered text consumes touches, not the full 400-unit export box.
      for (const [selector, field] of [
        ['.battle-clock > span', score.clock.slots.time_title],
        ['#battle-timer', score.clock.slots.time],
      ] as const) {
        const box = (await page.locator(selector).boundingBox())!;
        const [l, t, r, b] = field.bounds;
        expect.soft(box.x + box.width / 2, selector).toBeCloseTo(width / 2 + (l + r) / 2, 0);
        expect.soft(box.y, selector).toBeCloseTo(t, 0);
        expect.soft(box.height, selector).toBeCloseTo(b - t, 0);
      }
      if (stage === 'scout') {
        const next = deployment.slots[name].next_match;
        await checkBounds(
          '.next-match-btn',
          controls.nextBounds,
          width / 2 + next.x,
          height + next.y,
        );
        await expect(page.locator('.next-match-btn span')).toHaveCSS(
          'font-size',
          `${controls.fonts.next}px`,
        );
        await expect(page.locator('.next-match-btn b')).toHaveCSS(
          'font-size',
          `${controls.fonts.cost}px`,
        );
      } else {
        const end = controls.endPlacement;
        await checkBounds('#battle-exit', controls.endBounds, end.x, height + end.y);
        await checkBounds(
          '#battle-exit span',
          controls.slots.end.Text.bounds,
          end.x,
          height + end.y,
        );
        await checkBounds('.score-plate', score.progressBounds, width, height);
        const { damage_text, TID_OVERALL_DAMAGE, progress_bar, star1, star2, star3 } =
          score.slots.overall_damage_progress;
        await checkBounds('.score-plate > span', TID_OVERALL_DAMAGE.bounds, width, height);
        await checkBounds('#destruction-value', damage_text.bounds, width, height);
        await checkBounds(
          '.destruction-bar',
          score.trackBounds,
          width + progress_bar.x,
          height + progress_bar.y,
        );
        for (const [i, star] of [star1, star2, star3].entries()) {
          await checkBounds(
            `.battle-stars > span:nth-child(${i + 1}) img`,
            score.emptyBounds,
            width + star.x,
            height + star.y,
          );
        }
      }
      await expect(page.locator('#battle-exit span')).toHaveCSS(
        'font-size',
        `${stage === 'scout' ? controls.fonts.home : controls.fonts.end}px`,
      );
    }
    expect.soft(info.overlap).toEqual([]);
    expect.soft(info.usable).toBe(true);
    if (width >= 844) expect.soft(info.count).toBe(9);
  };
  for (const [w, h] of [
    [844, 390],
    [568, 320],
    [390, 844],
    [960, 640],
    [1136, 640],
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
    [960, 640],
    [1136, 640],
    [1024, 768],
  ])
    await check(w, h, 'live');

  // A spell must remain reachable on the shared strip after combat starts,
  // including when the viewport shrinks with a troop already selected.
  await page.setViewportSize({ width: 568, height: 320 });
  await page.getByRole('button', { name: 'Scroll army right' }).tap();
  const rage = cards.locator('[data-action="spell:rage"]');
  await expect(rage).toBeInViewport({ ratio: 1 });
  await rage.tap();
  await expect(rage).toHaveClass(/selected/);
  await expect(cards.locator('[data-action="troop:wizard"]')).toBeInViewport({ ratio: 1 });
  const remaining = () => page.evaluate(() => window.__game.model.battle!.spells.rage);
  const initial = await remaining();
  await page.screenshot({
    path: `output/menu-evidence/attack-strip-19/${browserName}-armed-568.png`,
  });
  await page.touchscreen.tap(284, 144);
  await expect.poll(remaining).toBe(initial - 1);
});
