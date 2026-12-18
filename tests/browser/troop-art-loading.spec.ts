import { openVillage } from './open-village';
import { expect, test } from '@playwright/test';

for (const stage of ['graph', 'textures'] as const) {
  for (const width of [1440, 390]) {
    test(`walk-sheet fallback stays visible with Invisibility until native ${stage} load at ${width}px`, async ({
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      let releaseArt!: () => void;
      const art = new Promise<void>((resolve) => (releaseArt = resolve));
      await page.route('**/assets/troops-native/archer/graph.json', async (route) => {
        if (stage === 'graph') {
          await art;
          await route.continue();
          return;
        }
        // Development and production page these textures; use the graph's served URLs.
        const response = await route.fetch();
        const pack = (await response.json()) as {
          scenes: Record<string, { textures: Record<string, { path: string }> }>;
        };
        const paths = new Set(
          Object.values(pack.scenes).flatMap((scene) =>
            Object.values(scene.textures).map((texture) => texture.path),
          ),
        );
        for (const path of paths)
          await page.route('**/' + path, async (pageRoute) => {
            await art;
            await pageRoute.continue();
          });
        await route.fulfill({ response });
      });
      await openVillage(page);
      const id = await page.evaluate(async () => {
        const { makeBuilding } = await import('/src/game/model.ts');
        const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
        const { iso } = await import('/src/game/scene.ts');
        const { model, scene } = window.__game;
        model.state.buildings = [
          makeBuilding(1, 'townhall', 24, 24, 18),
          makeBuilding(2, 'goldmine', 34, 34, 1),
        ];
        model.state.obstacles = [];
        model.state.army = { ...emptyArmy(), archer: 1 };
        model.state.spells = emptySpells();
        model.state.settings.reducedMotion = false;
        model.startBattle(0, true);
        scene.paused = true;
        model.activeTroop = 'archer';
        if (!model.deploy(10, 10)) throw Error('Could not deploy Archer');
        const unit = model.battle.units[0];
        const point = iso(unit.x, unit.y);
        scene.cameras.main.setZoom(2).centerOn(point.x, point.y - 20);
        scene.sync();
        scene.drawOverlay(0);
        return unit.id;
      });
      await page.waitForFunction((id) => {
        const scene = window.__game.scene;
        scene.drawOverlay(0);
        return scene.unitSprites.get(id)?.texture.key === 'camp-archer-walk';
      }, id);
      await page.waitForFunction((stage) => {
        const scene = window.__game.scene;
        scene.drawOverlay(0);
        const p = scene.troopNativePresentation;
        return stage === 'graph' ? p.pending.has('archer') : p.pendingLevels.has('archer#1');
      }, stage);
      const initial = await page.evaluate((id) => {
        const { scene } = window.__game;
        const sprite = scene.unitSprites.get(id);
        return {
          visible: sprite.visible,
          native: scene.troopNativePresentation.drewUnit(id),
          alpha: sprite.alpha,
        };
      }, id);
      expect(initial.native).toBe(false);
      expect(initial.alpha).toBe(1);
      expect(initial.visible).toBe(true);
      await page.screenshot({
        path: `output/playtest/troop-loading-${stage}-${width}-${browserName}-normal.png`,
      });
      const report = await page.evaluate(async (id) => {
        const { castNativeSpell, stepNativeSpells } = await import('/src/game/native-spells.ts');
        const { unitInvisible } = await import('/src/game/native-status.ts');
        const { model, scene } = window.__game;
        const battle = model.battle;
        const unit = battle.units.find((u) => u.id === id);
        const cast = castNativeSpell(battle, 'Invisibility', 1, 'attack', unit.x, unit.y);
        battle.elapsed = cast.firstHit + 0.01;
        stepNativeSpells({ battle, damageBuilding() {}, effect: (fx) => scene.effect(fx) });
        scene.drawOverlay(0);
        const sprite = scene.unitSprites.get(id);
        return {
          invisible: unitInvisible(unit, battle.elapsed),
          native: scene.troopNativePresentation.drewUnit(id),
          texture: sprite.texture.key,
          visible: sprite.visible,
          alpha: sprite.alpha,
          width: sprite.displayWidth,
          glError: scene.game.renderer.gl.getError(),
        };
      }, id);
      expect(report.invisible).toBe(true);
      expect(report.native).toBe(false);
      expect(report.texture).toBe('camp-archer-walk');
      expect(report.visible).toBe(true);
      expect(report.width).toBeGreaterThan(0);
      expect(report.glError).toBe(0);
      expect(report.alpha).toBeCloseTo(0.35);
      await page.screenshot({
        path: `output/playtest/troop-loading-${stage}-${width}-${browserName}-concealed.png`,
      });
      await page.evaluate(() => {
        window.__game.model.state.settings.reducedMotion = true;
        window.__game.scene.drawOverlay(0);
      });
      expect(
        await page.evaluate((id) => window.__game.scene.unitSprites.get(id).alpha, id),
      ).toBeCloseTo(0.35);
      const end = await page.evaluate(async () => {
        const { stepNativeSpells, spellRow } = await import('/src/game/native-spells.ts');
        const { seconds } = await import('/src/game/native-data.ts');
        const { model, scene } = window.__game;
        model.state.settings.reducedMotion = false;
        const battle = model.battle;
        const cast = battle.nativeSpells.find((c) => c.name === 'Invisibility');
        const end =
          cast.firstHit +
          (cast.total - 1) * cast.interval +
          seconds(spellRow(cast.name, cast.level), 'InvisibilityTime');
        battle.elapsed = end + 0.01;
        stepNativeSpells({ battle, damageBuilding() {}, effect: (fx) => scene.effect(fx) });
        scene.drawOverlay(0);
        return end;
      });
      expect(
        await page.evaluate((id) => {
          const sprite = window.__game.scene.unitSprites.get(id);
          return { visible: sprite.visible, alpha: sprite.alpha };
        }, id),
      ).toEqual({ visible: true, alpha: 1 });
      await page.evaluate((end) => {
        const { model, scene } = window.__game;
        model.battle.elapsed = end - 0.01;
        scene.drawOverlay(0);
      }, end);
      expect(
        await page.evaluate((id) => window.__game.scene.unitSprites.get(id).alpha, id),
      ).toBeCloseTo(0.35);
      releaseArt();
      await page.waitForFunction((id) => {
        const scene = window.__game.scene;
        scene.drawOverlay(0);
        return scene.troopNativePresentation.drewUnit(id);
      }, id);
      const native = await page.evaluate((id) => {
        const scene = window.__game.scene;
        const objects = scene.troopNativePresentation.views.get(id).view.objects;
        return {
          fallback: scene.unitSprites.get(id).visible,
          alpha: Math.max(...objects.filter((o) => o.visible).map((o) => o.alpha)),
          glError: scene.game.renderer.gl.getError(),
        };
      }, id);
      expect(native.fallback).toBe(false);
      expect(native.alpha).toBeCloseTo(0.35);
      expect(native.glError).toBe(0);
      await page.screenshot({
        path: `output/playtest/troop-loading-${stage}-${width}-${browserName}-native.png`,
      });
      const restored = await page.evaluate(
        ({ id, end }) => {
          const { model, scene } = window.__game;
          model.battle.elapsed = end + 0.01;
          scene.drawOverlay(0);
          return Math.max(
            ...scene.troopNativePresentation.views
              .get(id)
              .view.objects.filter((o) => o.visible)
              .map((o) => o.alpha),
          );
        },
        { id, end },
      );
      expect(restored).toBeCloseTo(1);
      expect(
        await page.evaluate((id) => {
          const { model, scene } = window.__game;
          model.battle.units = [];
          scene.drawOverlay(0);
          return {
            sprite: scene.unitSprites.has(id),
            native: scene.troopNativePresentation.views.has(id),
          };
        }, id),
      ).toEqual({ sprite: false, native: false });
      expect(errors).toEqual([]);
    });
  }
}

test('upgraded ground and flying troops keep camp scale and registration until their battle meshes draw', async ({
  page,
}) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url().includes('/camp-troops/')) requests.push(new URL(r.url()).pathname);
  });
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/troops-native\/(electrodragon|hogrider)\/graph\.json$/, async (route) => {
    await held;
    await route.continue();
  });
  await openVillage(page);
  const ready = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { emptyArmy } = await import('/src/game/army.ts');
    const { makeBuilding } = await import('/src/game/model.ts');
    model.state.buildings = [
      makeBuilding(1, 'townhall', 30, 30, 18),
      makeBuilding(2, 'camp', 24, 24, 14),
    ];
    model.state.nextId = 3;
    model.state.obstacles = [];
    model.state.settings.reducedMotion = true;
    model.state.army = { ...emptyArmy(), electrodragon: 1, hogrider: 1 };
    model.state.troopLevels = { ...model.state.troopLevels, electrodragon: 3, hogrider: 5 };
    model.changed();
    scene.sync();
    await Promise.all(
      ['camp-electrodragon-walk', 'camp-hogrider-5-walk'].map((key) =>
        scene.deferredArt.whenSettled(key),
      ),
    );
    scene.drawCampUnits();
    return scene.ambientUnits.map((im) => ({
      kind: im.getData('kind'),
      key: im.texture.key,
      width: im.displayWidth,
      origin: im.originY,
    }));
  });
  expect(ready).toHaveLength(2);
  const before = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    scene.paused = true;
    model.startBattle(0, true);
    for (const [kind, x, y] of [
      ['electrodragon', 9, 13],
      ['hogrider', 13, 9],
    ] as const) {
      model.activeTroop = kind;
      if (!model.deploy(x, y)) throw Error('Deployment failed ' + kind);
    }
    model.changed();
    scene.sync();
    const center = iso(11, 11);
    scene.cameras.main.setZoom(2).centerOn(center.x, center.y - 40);
    scene.cameras.main.preRender();
    scene.drawOverlay(0);
    return model.battle.units.map((u) => {
      const im = scene.unitSprites.get(u.id);
      const point = iso(u.x, u.y);
      const anchor = scene.projectileAnchors({
        type: 'projectile',
        targetId: u.id,
        x: 8,
        y: 8,
        toX: u.x,
        toY: u.y,
        toAir: u.kind === 'electrodragon',
      });
      return {
        kind: u.kind,
        level: u.level,
        visible: im.visible,
        key: im.texture.key,
        width: im.displayWidth,
        origin: im.originY,
        flipX: im.flipX,
        frame: Number(im.frame.name),
        dy: im.y - point.y,
        hit: point.y - anchor.to.y,
      };
    });
  });
  for (const actor of before) {
    const camp = ready.find((row) => row.kind === actor.kind)!;
    expect(actor).toMatchObject({ ...camp, visible: true, flipX: false, dy: 0, frame: 4 });
    expect(actor.hit).toBeGreaterThan(actor.kind === 'electrodragon' ? 35 : 0);
    expect(actor.hit).toBeLessThan(actor.width * actor.origin);
  }
  expect(requests.filter((p) => p.endsWith('/electrodragon.webp'))).toHaveLength(1);
  expect(requests.filter((p) => p.endsWith('/hogrider-5.webp'))).toHaveLength(1);
  await page.screenshot({ path: 'output/playtest/army-loading.png' });
  release();
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    scene.drawOverlay(0);
    return model.battle.units.every(
      (u) => scene.troopNativePresentation.drewUnit(u.id) && !scene.unitSprites.get(u.id).visible,
    );
  });
  await page.screenshot({ path: 'output/playtest/army-mesh.png' });
  expect(errors).toEqual([]);
});
