import { test, expect, type Page } from '@playwright/test';
test.use({ hasTouch: true });

async function center(page: Page, x: number, y: number) {
  await page.waitForFunction(
    () =>
      window.__game.scene.cameras.main.width === window.__game.game.scale.width &&
      window.__game.scene.cameras.main.height === window.__game.game.scale.height &&
      window.__game.game.canvas.clientWidth === innerWidth &&
      window.__game.game.canvas.clientHeight === innerHeight,
  );
  return page.evaluate(
    async ({ x, y }) => {
      const s = window.__game.scene;
      s.cameras.main.centerOn(896 + (x - y) * 32, 112 + (x + y + 1) * 24);
      s.clampCamera();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return s.screenFor(x + 0.5, y + 0.5);
    },
    { x, y },
  );
}
async function begin(page: Page, editing = false) {
  if (editing) await page.getByRole('button', { name: 'Edit village layout', exact: true }).tap();
  const point = await center(page, 11, 19);
  await page.touchscreen.tap(point.x, point.y);
  await page.locator('[data-action="wall-row"]').tap();
  await expect(page.locator('.wall-context h2')).toHaveText('Wall (Level 2) x 5');
  await page.getByLabel('More wall actions').tap();
  await page.locator('[data-action="wall-move"]').tap();
  await expect(page.getByRole('region', { name: 'Move wall row' })).toBeVisible();
  return page.evaluate(() => window.__game.model.wallMove!.source);
}
async function clearGround(page: Page) {
  return page.evaluate(() => {
    const m = window.__game.model,
      move = m.wallMove!,
      original = { x: move.x, y: move.y };
    let result: { x: number; y: number } | undefined;
    for (let y = 22; y >= 3 && !result; y--)
      for (let x = 3; x < 24 && !result; x++) {
        move.x = x;
        move.y = y;
        if (!m.wallPlacementIssue && Math.hypot(x - original.x, y - original.y) > 4)
          result = { x, y };
      }
    Object.assign(move, original);
    if (!result) throw new Error('No valid row destination in fixture');
    return result;
  });
}
async function positions(page: Page, ids: number[]) {
  return page.evaluate(
    (ids) =>
      window.__game.model.state.buildings
        .filter((b) => ids.includes(b.id))
        .map(({ id, x, y }) => ({ id, x, y })),
    ids,
  );
}
async function nativeWallCounts(page: Page, ids: number[]) {
  return page.evaluate(
    (ids) =>
      ids.map(
        (id) =>
          window.__game.scene.children.list.filter(
            (object) =>
              object.visible && object.alpha > 0 && object.getData?.('nativeVillage') === id,
          ).length,
      ),
    ids,
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  await expect(page.locator('#loading')).toBeHidden();
});

test('moving one static wall on a phone updates its native body at the placed tile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const id = await page.evaluate(
    () =>
      window.__game.model.state.buildings.find(
        (b) => b.kind === 'wall' && b.x === 11 && b.y === 19,
      )!.id,
  );
  const start = await center(page, 11, 19);
  await expect.poll(async () => (await nativeWallCounts(page, [id]))[0]).toBeGreaterThan(0);
  await page.touchscreen.tap(start.x, start.y);
  await page.getByLabel('More wall actions').tap();
  await page.locator(`[data-action="move:${id}"]`).tap();
  const target = await page.evaluate(() => {
    const m = window.__game.model;
    for (let y = 22; y >= 3; y--)
      for (let x = 3; x < 24; x++)
        if (m.canPlace('wall', x, y, m.moving!) && Math.hypot(x - 11, y - 19) > 4) return { x, y };
    throw Error('No clear wall destination');
  });
  const end = await center(page, target.x, target.y);
  await page.touchscreen.tap(end.x, end.y);
  await expect.poll(() => positions(page, [id])).toEqual([{ id, ...target }]);
  const expected = { x: 896 + (target.x - target.y) * 32, y: 112 + (target.x + target.y + 1) * 24 };
  await expect
    .poll(() =>
      page.evaluate(
        ({ id, expected }) => {
          const meshes = window.__game.scene.children.list.filter(
            (object) =>
              object.type === 'Mesh2D' &&
              object.visible &&
              object.getData?.('nativeVillage') === id,
          );
          return (
            meshes.length > 0 &&
            meshes.every(
              (mesh) =>
                Math.abs(mesh.x - expected.x) < 1e-6 && Math.abs(mesh.y - expected.y) < 1e-6,
            )
          );
        },
        { id, expected },
      ),
    )
    .toBe(true);
});

test('touch rotates and places a whole row atomically, with ghost cleanup and saved coordinates', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const before = await begin(page),
    ids = before.map((b) => b.id);
  const gold = await page.evaluate(() => window.__game.model.state.gold);
  await page.getByRole('button', { name: 'Rotate wall row 90 degrees' }).tap();
  const target = await clearGround(page),
    point = await center(page, target.x, target.y);
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('[data-action="wall-place"]')).toBeEnabled();
  expect(await positions(page, ids)).toEqual(before);
  const preview = await page.evaluate(() => window.__game.model.wallPreview);
  expect(new Set(preview.map((b) => b.x)).size).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__game.scene.wallGhosts.size)).toBe(5);
  expect(
    await page.evaluate(
      (ids) => ids.every((id) => !window.__game.scene.sprites.get(id)!.visible),
      ids,
    ),
  ).toBe(true);
  await expect.poll(() => nativeWallCounts(page, ids)).toEqual(ids.map(() => 0));
  const previewIds = ids.map((id) => -2 - id);
  await expect.poll(async () => (await nativeWallCounts(page, previewIds)).every((n) => n > 0)).toBe(true);
  expect(await page.evaluate(() => [...window.__game.scene.wallGhosts.values()].some((s) => s.visible))).toBe(false);
  await page.screenshot({
    path: `output/playtest/wall-move-phone-${test.info().project.name}.png`,
  });
  await page.locator('[data-action="wall-place"]').tap();
  await expect(page.locator('.wall-move-toolbar')).toHaveCount(0);
  expect(await positions(page, ids)).toEqual(preview);
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(gold);
  await expect.poll(() => page.evaluate(() => window.__game.scene.wallGhosts.size)).toBe(0);
  await expect.poll(() => nativeWallCounts(page, previewIds)).toEqual(ids.map(() => 0));
  // Native wall bodies draw after placement; their fallback images stay hidden.
  await expect
    .poll(async () => (await nativeWallCounts(page, ids)).every((count) => count > 0))
    .toBe(true);
  await page.getByLabel('More wall actions').tap();
  await page.getByRole('button', { name: 'Close wall selection', exact: true }).tap();
  await expect(page.locator('.wall-context')).toHaveCount(0);
  await page.screenshot({ path: `output/playtest/wall-row-placed-${browserName}.png` });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await positions(page, ids)).toEqual(preview);
  expect(await page.evaluate(() => window.__game.model.wallMove)).toBeNull();
});

test('blocked destinations turn the entire preview red and Cancel preserves the original row', async ({
  page,
}) => {
  const before = await begin(page),
    ids = before.map((b) => b.id);
  const point = await center(page, 11, 10);
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('[data-action="wall-place"]')).toBeDisabled();
  await expect(page.locator('.wall-move-status')).toContainText('clear ground');
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...window.__game.scene.wallGhosts.values()].every((s) => s.tintTopLeft === 0xff7272),
      ),
    )
    .toBe(true);
  expect(await positions(page, ids)).toEqual(before);
  await page.screenshot({
    path: `output/playtest/wall-move-blocked-${test.info().project.name}.png`,
  });
  await page.locator('.wall-move-toolbar [data-action="cancel"]').tap();
  expect(await positions(page, ids)).toEqual(before);
  await expect.poll(() => page.evaluate(() => window.__game.scene.wallGhosts.size)).toBe(0);
});

test('dragging a preview keeps its grabbed offset, while release does not commit the move', async ({
  page,
}) => {
  const before = await begin(page),
    ids = before.map((b) => b.id);
  const points = await page.evaluate(async () => {
    const s = window.__game.scene,
      m = window.__game.model;
    const move = m.wallMove!,
      grabbed = m.wallPreview.find((w) => w.x === move.x - 1)!;
    s.cameras.main.centerOn(
      896 + (grabbed.x - grabbed.y) * 32,
      112 + (grabbed.x + grabbed.y + 1) * 24,
    );
    s.clampCamera();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
      from: s.screenFor(grabbed.x + 0.5, grabbed.y + 0.5),
      to: s.screenFor(grabbed.x + 2.5, grabbed.y + 1.5),
      x: move.x,
      y: move.y,
    };
  });
  await page.mouse.move(points.from.x, points.from.y);
  await page.mouse.down();
  await page.mouse.move(points.to.x, points.to.y, { steps: 8 });
  await page.mouse.up();
  expect(
    await page.evaluate(() => ({
      x: window.__game.model.wallMove!.x,
      y: window.__game.model.wallMove!.y,
    })),
  ).toEqual({ x: points.x + 2, y: points.y + 1 });
  expect(await positions(page, ids)).toEqual(before);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.__game.model.wallMove)).toBeNull();
});

test('edit mode moves a rotated row in one undo step, and Escape cancels only its preview', async ({
  page,
}) => {
  const before = await begin(page, true),
    ids = before.map((b) => b.id);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.__game.model.editing)).toBe(true);
  expect(await positions(page, ids)).toEqual(before);
  const point = await center(page, 11, 19);
  await page.touchscreen.tap(point.x, point.y);
  await page.locator('[data-action="wall-row"]').tap();
  await page.getByLabel('More wall actions').tap();
  await page.locator('[data-action="wall-move"]').tap();
  await page.keyboard.press('r');
  const target = await clearGround(page),
    p = await center(page, target.x, target.y);
  await page.touchscreen.tap(p.x, p.y);
  await page.keyboard.press('Enter');
  const after = await positions(page, ids);
  expect(after).not.toEqual(before);
  await page.locator('[data-action="undo"]').tap();
  expect(await positions(page, ids)).toEqual(before);
  await expect(page.locator('[data-action="undo"]')).toBeDisabled();
  await page.locator('[data-action="redo"]').tap();
  expect(await positions(page, ids)).toEqual(after);
});

test('movement controls remain reachable on narrow portrait and short landscape screens', async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 740],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await begin(page);
    const toolbar = page.locator('.wall-move-toolbar');
    for (const button of await toolbar.getByRole('button').all()) {
      await expect(button).toBeInViewport({ ratio: 1 });
      const box = (await button.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: `output/playtest/wall-move-tools-${width}-${test.info().project.name}.png`,
    });
    await toolbar.locator('[data-action="cancel"]').tap();
  }
});

test('dragging ground pans the camera without moving or committing the row preview', async ({
  page,
}) => {
  const before = await begin(page),
    ids = before.map((b) => b.id);
  await page.evaluate(() => window.__game.scene.zoomBy(1.3));
  const cameraBefore = await page.evaluate(() => ({
    x: window.__game.scene.cameras.main.scrollX,
    y: window.__game.scene.cameras.main.scrollY,
  }));
  const preview = await page.evaluate(() => window.__game.model.wallPreview);
  await page.mouse.move(1030, 320);
  await page.mouse.down();
  await page.mouse.move(1090, 350, { steps: 8 });
  await page.mouse.up();
  const cameraAfter = await page.evaluate(() => ({
    x: window.__game.scene.cameras.main.scrollX,
    y: window.__game.scene.cameras.main.scrollY,
  }));
  expect(cameraAfter).not.toEqual(cameraBefore);
  expect(await page.evaluate(() => window.__game.model.wallPreview)).toEqual(preview);
  expect(await positions(page, ids)).toEqual(before);
  await expect(page.locator('.wall-move-toolbar')).toBeVisible();
});

test('a selected row can be dragged directly, or rotated from its command plate', async ({ page }) => {
  const point = await center(page, 11, 19);
  await page.touchscreen.tap(point.x, point.y);
  await page.locator('[data-action="wall-row"]').tap();
  const selected = await page.evaluate(() => window.__game.model.selectedWalls.map(w => w.id));
  const before = await positions(page, selected);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 42, point.y - 30, { steps: 7 });
  await page.mouse.up();
  await expect(page.getByRole('region', { name: 'Move wall row' })).toBeVisible();
  expect(await positions(page, selected)).toEqual(before);
  expect(await page.evaluate(() => window.__game.model.wallPreview)).not.toEqual(before);
  await page.keyboard.press('Escape');
  await page.touchscreen.tap(point.x, point.y);
  await page.locator('[data-action="wall-row"]').tap();
  await page.getByRole('button', { name: 'Rotate selected row' }).tap();
  await expect(page.getByRole('region', { name: 'Move wall row' })).toBeVisible();
  expect(await page.evaluate(() => new Set(window.__game.model.wallPreview.map(w => w.x)).size)).toBe(1);
  expect(await positions(page, selected)).toEqual(before);
});
