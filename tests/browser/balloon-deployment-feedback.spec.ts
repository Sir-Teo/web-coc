import { test, expect } from '@playwright/test';
import { emptyArmy } from '../../src/game/army';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';
import { waitForDeploymentPaint } from './deployment-crosshair-pixels';

test.use({ viewport: { width: 1126, height: 520 }, hasTouch: true });

test('the Balloon plays its deploy sample and marks the defense without ground particles', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const village = wizardTowerVillage(2);
  village.army = { ...emptyArmy(), balloon: 2 };
  await page.addInitScript(
    (save) => localStorage.setItem('crown-clan-save-v1', JSON.stringify(save)),
    village,
  );
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.evaluate(() => window.__game.model.startBattle(0, true));
  const card = page.locator('[data-action="troop:balloon"]');
  await card.tap();
  await page.evaluate(async () => {
    const { audio } = window.__game;
    audio.enabled = true;
    audio.unlock();
    await audio.context.resume();
  });
  await page.waitForFunction(() => {
    const { audio, scene, model } = window.__game;
    return (
      model.battle &&
      !scene.battleArtPending() &&
      scene.deploymentFeedbackView.prefetch() &&
      audio.samples.has('troop-balloon_deploy_02.ogg')
    );
  });
  const point = await page.evaluate(async () => {
    const { audio, scene, model, game } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const center = iso(21.5, 19.5);
    scene.setZoom(1.1);
    scene.cameras.main.centerOn(center.x, center.y);
    scene.cameras.main.preRender();
    const sample = audio.samples.buffers.get('troop-balloon_deploy_02.ogg');
    const heard = new Set<AudioBufferSourceNode>();
    const observation = (window.__balloonDrop = {
      nodes: 0,
      sparks: 0,
      ellipses: 0,
      ripples: 0,
      rings: 0,
      marked: false,
    });
    const monitor = () => {
      const balloon = model.battle.units[0];
      if (!balloon) return;
      for (const [key, playing] of audio.samples.active) {
        if (key === 'troop:' + balloon.id + ':deploy' && playing.source.buffer === sample)
          heard.add(playing.source);
      }
      observation.nodes = heard.size;
      observation.sparks = Math.max(observation.sparks, scene.liveSparks.size);
      observation.ellipses = Math.max(
        observation.ellipses,
        scene.children.list.filter((o) => o.type === 'Ellipse' && o.depth === 7150).length,
      );
      observation.ripples = Math.max(observation.ripples, scene.deployRipples.length);
      observation.rings = Math.max(
        observation.rings,
        scene.deploymentFeedbackView.rings.views.size,
      );
      observation.marked ||=
        balloon.target === 6 &&
        scene.deploymentFeedbackView.actors.some((view) => view.objects.some((o) => o.visible));
      if (model.battle.elapsed >= 0.2) {
        scene.paused = true;
        game.events.off('postrender', monitor);
      }
    };
    game.events.on('postrender', monitor);
    return scene.screenFor(24, 19.5);
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(card.locator('.troop-count')).toHaveText('x1');
  await page.waitForFunction(() => window.__game.scene.paused);
  expect(await page.evaluate(() => window.__balloonDrop)).toEqual({
    nodes: 1,
    sparks: 0,
    ellipses: 0,
    ripples: 0,
    rings: 0,
    marked: true,
  });
  await waitForDeploymentPaint(page);
  await page.screenshot({ path: info.outputPath('balloon-deployment.png') });
});
