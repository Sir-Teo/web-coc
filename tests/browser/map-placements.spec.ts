import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test('all shop decorations, banners and movable obstacles keep their placed poses when picked up', async ({
  page,
}) => {
  await openVillage(page);
  await page.locator('#loading').waitFor({ state: 'detached' });
  const count = await page.evaluate(async () => {
    const { PLACED_OBJECTS } = await import('/src/game/decorations.ts');
    const { OBSTACLES } = await import('/src/game/obstacles.ts');
    const { iso } = await import('/src/game/scene.ts');
    const { model: m, scene } = window.__game;
    let i = 0;
    function item(kind: string) {
      const c = i % 7,
        r = Math.floor(i / 7);
      return { id: 8000 + i++, kind, x: 3 + 3 * c + 4 * r, y: 21 - 3 * c + 4 * r };
    }
    m.state.buildings = [m.townhall!];
    m.townhall!.x = m.townhall!.y = 1;
    m.state.decorations = Object.keys(PLACED_OBJECTS).map(item);
    m.state.obstacles = Object.keys(OBSTACLES)
      .filter((k) => !['trees', 'rocks'].includes(k))
      .map((kind) => ({ ...item(kind), movable: true }));
    m.state.nextId = 8000 + i;
    m.changed();
    scene.sync();
    const p = iso(23, 23);
    scene.cameras.main.setZoom(0.96).centerOn(p.x, p.y - 32);
    return { decorations: m.decorations.length, obstacles: m.obstacles.length };
  });
  expect(count.obstacles).toBe(21);
  expect(count.decorations).toBe(20);
  expect(await page.evaluate(() => window.__game.scene.textures.exists('flag'))).toBe(false);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scene } = window.__game;
        return [...scene.obstacleSprites.values(), ...scene.decorationSprites.values()].filter(
          (im) => im.visible && !im.texture.key.startsWith('__'),
        ).length;
      }),
    )
    .toBe(count.decorations + count.obstacles);
  await page.screenshot({
    path: 'output/menu-evidence/storage-19/map-items.png',
    style: 'body *:not(canvas):not(:has(canvas)) {visibility:hidden!important}',
  });
  const failures = await page.evaluate(async () => {
    const { model: m, scene } = window.__game;
    const { PLACED_OBJECTS } = await import('/src/game/decorations.ts');
    const { OBSTACLES } = await import('/src/game/obstacles.ts');
    const errors: string[] = [];
    for (const obstacle of [false, true]) {
      for (const { id, kind } of obstacle ? m.obstacles : m.decorations) {
        const source = (obstacle ? OBSTACLES : PLACED_OBJECTS)[kind];
        const placed = (obstacle ? scene.obstacleSprites : scene.decorationSprites).get(id)!;
        if (obstacle) m.moveObstacle(id);
        else m.moveDecoration(id);
        scene.sync();
        const ghost = obstacle ? scene.obstacleGhost : scene.decorationGhost;
        if (
          !ghost?.visible ||
          ghost.texture.key !== source.texture ||
          placed.texture.key !== source.texture ||
          ghost.originX !== placed.originX ||
          ghost.originY !== placed.originY ||
          ghost.displayWidth !== placed.displayWidth ||
          ghost.displayHeight !== placed.displayHeight
        )
          errors.push(kind);
        m.cancel();
      }
    }
    return errors;
  });
  expect(failures).toEqual([]);
});
