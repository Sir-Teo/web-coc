import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test('tower defenders and deployed troops share the same character proportions', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await openVillage(page);
  await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { wizardTowerVillage } = await import('/tests/fixtures/wizard-tower-battle.ts');
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy } = await import('/src/game/army.ts');
    const { iso } = await import('/src/game/scene.ts');
    scene.paused = true;
    model.state = wizardTowerVillage();
    model.state.buildings.push(makeBuilding(7, 'archertower', 14, 22, 1));
    model.state.nextId = 8;
    model.state.army = { ...emptyArmy(), archer: 1, wizard: 1, swordsman: 1, giant: 1 };
    model.state.settings.reducedMotion = true;
    model.changed();
    model.startBattle(0, true);
    scene.sync();
    const p = iso(18, 22);
    scene.cameras.main.setZoom(1.55).centerOn(p.x, p.y - 10);
    for (const [i, kind] of ['archer', 'swordsman', 'giant', 'wizard'].entries()) {
      model.activeTroop = kind;
      if (!model.deploy(18 + i * 1.6, 27 - i * 1.6)) throw Error('Could not deploy ' + kind);
    }
    scene.sync();
  });
  await page.waitForFunction(
    () => {
      const { scene, model } = window.__game;
      scene.drawOverlay(0);
      return (
        scene.villageArcherTowers.views.get(7)?.resident.objects.some((o) => o.visible) &&
        scene.wizardTowerPresentation.defenders.get(6)?.objects.some((o) => o.visible) &&
        model.battle.units.every((u) => scene.troopNativePresentation.drewUnit(u.id))
      );
    },
    undefined,
    { timeout: 15000 },
  );
  const measurements = await page.evaluate(async () => {
    const { scene, model } = window.__game;
    const { nativeSceneBounds } = await import('/src/game/native-mesh.ts');
    const { villageArcherTowerPoses } = await import('/src/game/archer-tower-scene.ts');
    const { towerWizardPoses } = await import('/src/game/wizard-tower-poses.ts');
    const tower = model.battle.buildings.find((b) => b.kind === 'archertower');
    const size = (poses) => {
      const [x0, y0, x1, y1] = nativeSceneBounds(poses);
      return [x1 - x0, y1 - y0];
    };
    return ['archer', 'wizard'].map((kind) => {
      const u = model.battle.units.find((u) => u.kind === kind);
      const { sample } = scene.troopNativePresentation.views.get(u.id);
      const pose = { direction: Number(sample.name.at(-1)), flip: false, action: 'idle', time: 0 };
      const roof =
        kind === 'archer'
          ? villageArcherTowerPoses(tower, 0, model.battle, false, pose).residents
          : towerWizardPoses(1, pose);
      return { kind, field: size(sample.poses), roof: size(roof) };
    });
  });
  for (const { kind, field, roof } of measurements) {
    expect(field[0], kind + ' width').toBeCloseTo(roof[0], 3);
    expect(field[1], kind + ' height').toBeCloseTo(roof[1], 3);
  }
  await expect(page.locator('.deployment-message')).toHaveCSS('opacity', '0');
  await page.screenshot({ path: info.outputPath('field.png') });
});
