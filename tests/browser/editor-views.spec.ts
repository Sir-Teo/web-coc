import { expect, test, type Page } from '@playwright/test';
import editor from '../../reference/hud/editor-views-19.json' with { type: 'json' };
import { openVillage } from './open-village';

const { slots } = editor;
test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });
const control = (page: Page, action: string) => page.locator(`[data-action="${action}"]`);

async function capture(page: Page, name: string) {
  await expect(page.locator('#toast')).not.toHaveClass(/show/);
  await page
    .locator('#toast')
    .evaluate((el) => Promise.allSettled(el.getAnimations().map((a) => a.finished)));
  await page.screenshot({ path: `output/menu-evidence/editor-views-19/${name}.png` });
}
test.beforeEach(async ({ page }) => {
  await openVillage(page, 'tap');
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, scene } = window.__game;
    m.state.obstacles = [];
    m.state.decorations = [];
    const buildings = [makeBuilding(1, 'townhall', 12, 20, 3), makeBuilding(2, 'tesla', 21, 12)];
    for (const x of [16, 21, 26])
      for (const y of [16, 21, 26])
        if (x !== 21 || y !== 21)
          buildings.push(makeBuilding(buildings.length + 1, 'cannon', x, y));
    for (let i = 16; i <= 28; i++) {
      buildings.push(makeBuilding(buildings.length + 1, 'wall', i, 19));
      if (i !== 18) buildings.push(makeBuilding(buildings.length + 1, 'wall', 19, i + 1));
    }
    m.state.buildings = buildings;
    m.changed();
    scene.sync();
    scene.focusVillageObject({ x: 22, y: 22 }, 1);
  });
  await control(page, 'edit').tap();
});
test('Move All previews village sprites on touch and commits a single undo step', async ({
  page,
}) => {
  const state = () =>
    page.evaluate(() => {
      const { scene, model } = window.__game;
      const sprite = scene.sprites.get(1);
      return { x: sprite.x, y: sprite.y, saved: model.state.buildings.map((b) => [b.x, b.y]) };
    });
  const start = await state();
  const move = control(page, 'edit-move-all');
  const confirm = control(page, 'shift-confirm');
  await move.tap();
  await expect(confirm).toBeDisabled();
  for (const [dir, x, y] of [
    ['nw', -32, -16],
    ['ne', 32, -16],
    ['sw', -32, 16],
    ['se', 32, 16],
  ] as const) {
    const before = await state();
    await control(page, 'shift-village:' + dir).tap();
    await expect.poll(state).toEqual({ x: before.x + x, y: before.y + y, saved: start.saved });
  }
  await expect(confirm).toBeDisabled();
  await control(page, 'shift-village:se').tap();
  await page.keyboard.press('Escape');
  await expect(move).toBeVisible();
  await expect.poll(state).toEqual(start);
  await move.tap();
  await control(page, 'shift-village:se').tap();
  await control(page, 'shift-village:sw').tap();
  await expect(confirm).toBeEnabled();
  await capture(page, 'move-all');
  await confirm.tap();
  const shifted = {
    x: start.x,
    y: start.y + 32,
    saved: start.saved.map(([x, y]) => [x + 1, y + 1]),
  };
  await expect.poll(state).toEqual(shifted);
  await control(page, 'undo').tap();
  await expect.poll(state).toEqual(start);
  await expect(control(page, 'undo')).toBeDisabled();
  await control(page, 'redo').tap();
  await expect.poll(state).toEqual(shifted);
});
test('View Walls and Check Gaps change the drawn village and fit small screens', async ({
  page,
}) => {
  const walls = control(page, 'edit-walls'),
    gaps = control(page, 'edit-gaps');
  await walls.tap();
  await expect(walls).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scene } = window.__game;
        const drawn = (id: number) =>
          scene.sprites.get(id).visible || scene.villageNativePresentation.views.has(id);
        return [drawn(1), drawn(11)];
      }),
    )
    .toEqual([false, true]);
  await capture(page, 'walls');
  await gaps.tap();
  await expect(walls).toHaveAttribute('aria-pressed', 'false');
  await expect(gaps).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scene, model } = window.__game;
        return [
          scene.sprites.get(1).visible || scene.villageNativePresentation.views.has(1),
          scene.markedGaps,
          model.scoutBoundary.gaps.length,
        ];
      }),
    )
    .toEqual([true, true, 1]);
  await capture(page, 'gaps');
  await gaps.tap();
  await expect.poll(() => page.evaluate(() => window.__game.scene.markedGaps)).toBe(false);
  for (const [width, height] of [
    [568, 320],
    [320, 480],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.editor-views button')).toHaveCount(7);
    for (const button of await page.locator('.editor-rail button,.edit-toolbar button').all()) {
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(
        await button.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }),
      ).toBe(true);
    }
    if (width === 1280) {
      const buttons = await page.locator('#editor-options button').evaluateAll((nodes) =>
        nodes.map((el) => {
          const { x, y } = el.getBoundingClientRect();
          return { x, y };
        }),
      );
      [
        slots.erase,
        slots.remove_all,
        slots.move_all,
        slots.walls_only,
        slots.check_gaps,
        slots.view_as_enemy,
        slots.photo_mode,
        slots.save,
        slots.discard,
      ].forEach((slot, i) => {
        // The Save and Cancel backgrounds start 3.9 units left of the other clips.
        const inset = i < 7 ? 0 : -3.9;
        expect(buttons[i].x - buttons[0].x).toBeCloseTo(slot.x - slots.erase.x + inset, 0);
        expect(buttons[i].y - buttons[0].y).toBeCloseTo(slot.y - slots.erase.y, 1);
      });
    }
    await capture(page, 'editor-' + width);
  }
});
