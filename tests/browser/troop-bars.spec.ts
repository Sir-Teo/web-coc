import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { openVillage } from './open-village';

test.use({ viewport: { width: 1200, height: 760 }, reducedMotion: 'reduce' });

test('mixed army keeps its clip scale and ground line when the troop health sheet arrives', async ({
  page,
}, info) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/troop-health.png', async (route) => {
    await held;
    await route.continue();
  });
  await openVillage(page);
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const { iso } = await import('/src/game/scene.ts');
    const { model, scene } = window.__game;
    model.state.buildings = [makeBuilding(1, 'townhall', 28, 28, 18)];
    model.state.obstacles = [];
    model.state.army = { ...emptyArmy(), swordsman: 1, archer: 1, giant: 1, pekka: 1, dragon: 1 };
    model.state.spells = emptySpells();
    model.startBattle(0, true);
    scene.paused = true;
    for (const [i, kind] of (
      ['swordsman', 'archer', 'giant', 'pekka', 'dragon'] as const
    ).entries()) {
      model.activeTroop = kind;
      if (!model.deploy(10, 10)) throw Error('Deployment failed for ' + kind);
      const unit = model.battle.units.at(-1);
      unit.x = 15 + (i - 2) * 1.5;
      unit.y = 15 - (i - 2) * 1.5;
      unit.hp = unit.maxHp * [0.22, 0.4, 0.55, 0.75, 0.95][i];
    }
    model.battle.defenders = [
      { id: -5, kind: 'giant', level: 1, x: 12, y: 12, hp: 80, maxHp: 100, spawnedAt: 0, path: [] },
    ];
    scene.sync();
    const p = iso(15, 15);
    scene.cameras.main.setZoom(2).centerOn(p.x, p.y - 50);
    scene.drawOverlay(0);
  });
  await page.waitForFunction(() => {
    const { scene, model } = window.__game;
    scene.drawOverlay(0);
    return (
      scene.defenderBarBatch.packed.count > 0 &&
      !scene.battleArtPending() &&
      model.battle.units.every((u) => scene.troopNativePresentation.drewUnit(u.id))
    );
  });
  const read = () =>
    page.evaluate(() => {
      const { scene, model } = window.__game;
      scene.drawOverlay(0);
      const batch = scene.unitBarBatch;
      return {
        count: batch.packed.count,
        enemy: scene.defenderBarBatch.packed.count,
        enemyQuad: Array.from(scene.defenderBarBatch.packed.data.slice(0, 16)) as number[],
        quads: Array.from(batch.packed.data.slice(0, 80)) as number[],
        bodies: model.battle.units.map((u) => {
          const view = scene.troopNativePresentation.views.get(u.id);
          return [u.kind, view.sample.scale, scene.troopNativePresentation.barHeight(u.id)];
        }),
      };
    });
  await page.evaluate(() => window.__game.hud.render());
  const before = await read();
  await page.screenshot({ path: info.outputPath('mixed-army-fallback.png') });
  release();
  expect(before.count).toBe(20);
  await page.waitForFunction(() => window.__game.scene.unitBarBatch.palette.strips === 'ready');
  const after = await read();
  expect(after.bodies).toEqual(before.bodies);
  expect(after.count).toBe(5);
  expect(after.enemy).toBe(1);
  for (let i = 0; i < 5; i++) {
    const q = after.quads.slice(i * 16, i * 16 + 16);
    expect(q[8] - q[0]).toBeCloseTo(30.6, 2);
    expect(q[1] - q[5]).toBeCloseTo(6, 2);
    expect(q[1] + Number(after.bodies[i][2])).toBeCloseTo(592, 2);
    expect(q[0] + 15).toBeCloseTo(896 + (i - 2) * 96, 2);
  }
  const shot = await page.screenshot({ path: info.outputPath('mixed-army.png') });
  const pixels = await sharp(shot).removeAlpha().raw().toBuffer();
  // Sample the filled portion at the same world offset in each bar.
  const rgb = (quad: number[]) => {
    const x = Math.round(600 + 2 * (quad[0] + 4 - 896));
    const y = Math.round(380 + 2 * (quad[1] - 3 - 542));
    const i = (1200 * y + x) * 3;
    return [...pixels.subarray(i, i + 3)];
  };
  const low = rgb(after.quads),
    high = rgb(after.quads.slice(64)),
    enemy = rgb(after.enemyQuad);
  expect(low[0]).toBeGreaterThan(low[1] + 80);
  expect(high[1]).toBeGreaterThan(high[0] + 30);
  expect(enemy[2]).toBeGreaterThan(enemy[1] + 80);
  expect(enemy[0]).toBeGreaterThan(enemy[1] + 50);
});
