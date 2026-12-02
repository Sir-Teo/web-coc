import { test, expect } from '@playwright/test';
import { developedSave } from '../fixtures/developed-village';
import { freshNativeCampaign } from '../../src/game/native-campaign';
import { waitForDeploymentPaint } from './deployment-crosshair-pixels';

test.use({ viewport: { width: 1126, height: 520 } });

test('scouting three Goblin villages swaps their fields and building bases, then restores Home', async ({
  page,
}, info) => {
  test.setTimeout(150000);
  const save = developedSave();
  save.tutorial = true;
  save.nativeCampaign = freshNativeCampaign();
  save.nativeCampaign.stars.fill(1, 0, 13);
  await page.addInitScript(
    (save) => localStorage.setItem('crown-clan-save-v1', JSON.stringify(save)),
    save,
  );
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  for (const [index, key] of [
    [10, 'payback-field'],
    [2, 'goblin-field-2'],
    [12, 'goblin-field-3'],
  ] as const) {
    await page.evaluate((index) => window.__game.model.startCampaign(index), index);
    await page.waitForFunction((key) => {
      const { model, scene } = window.__game;
      return (
        model.battle &&
        scene.artSettled &&
        scene.terrain.texture.key === key &&
        scene.goblinBases.length > 0 &&
        scene.goblinBases.every((o) => o.visible)
      );
    }, key);
    const snapshot = await page.evaluate(() => {
      const { scene, model } = window.__game;
      const b = model.battle;
      return {
        checks: scene.fieldChecks.visible,
        textures: [...new Set(scene.goblinBases.map((o) => o.texture.key))],
        elapsed: b.elapsed,
        started: b.started,
        hud: document.querySelector('#game')?.classList.contains('payback-field'),
      };
    });
    expect(snapshot.checks).toBe(false);
    expect(snapshot.hud).toBe(false);
    expect(snapshot.started).toBe(false);
    expect(snapshot.textures).toContain(
      (index === 12 ? 'goblin-field-3-' : 'payback-') + 'base_3x3',
    );
    await waitForDeploymentPaint(page);
    await page.screenshot({ path: info.outputPath('goblin-stage-' + (index + 1) + '.png') });
    await page.evaluate(() => window.__game.model.returnHome());
    await page.waitForFunction(() => {
      const { scene, model } = window.__game;
      return (
        !model.battle && scene.terrain.texture.key === 'terrain' && scene.goblinBases.length === 0
      );
    });
  }
});
