import { test, expect } from '@playwright/test';
import { nativeDirectBattle } from '../fixtures/native-direct-attacks';
import { openVillage } from './open-village';

test('Sky Wagon shows its Workshop 9 requirement, split payload and research', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page);
  await page.locator('.village-profile').click();
  await page.locator('[data-action="troop-info:skywagon"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Sky Wagon');
  await expect(page.locator('.troop-info-hero img')).toHaveAttribute(
    'src',
    /air-troop-launcher.webp/,
  );
  await page.locator('.troop-info-hero img').evaluate((img: HTMLImageElement) => img.decode());
  const stats = page.locator('.troop-stats');
  for (const [label, value] of [
    ['Minions per barrel', '2'],
    ['Balloons per barrel', '1'],
    ['Baby Dragons per barrel', '1'],
    ['Payload troop levels', '10 / 9 / 8'],
    ['Barrel stock', '4'],
    ['Unlock requirement', 'Siege Workshop 9'],
  ]) {
    await expect(
      stats
        .locator('div')
        .filter({ has: page.getByText(label, { exact: true }) })
        .locator('dd'),
    ).toHaveText(value);
  }
  await expect(page.locator('.troop-research-quote')).toContainText('22,000,000 Elixir');
  await page.screenshot({ path: info.outputPath('sky-wagon-details.png') });
  await page.getByRole('button', { name: 'Train troops', exact: true }).click();
  const tile = page
    .locator('.army-tile')
    .filter({ has: page.locator('[data-action="troop-info:skywagon"]') });
  await expect(tile.locator('.training-face img')).toHaveAttribute(
    'src',
    /siege-train-air-troop-launcher/,
  );
  await expect(tile.locator('.shop-count')).toContainText('4 barrels');
  await expect(tile.locator('[data-action="train:skywagon"]')).toBeDisabled();
});
for (const level of [1, 4])
  test(`level ${level} renders the wagon, airborne barrel and payload in a portable replay`, async ({
    page,
  }, info) => {
    const run = nativeDirectBattle('skywagon', level, undefined, 8.5);
    run.until(5);
    run.model.finishBattle();
    const data = run.model.state.raidLog![0].replay!;
    const failures: string[] = [];
    const textures: string[] = [];
    page.on('pageerror', (e) => failures.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().includes('/assets/')) failures.push(r.url());
      if (r.url().includes('troops-native/skywagon/') && r.url().endsWith('webp'))
        textures.push(r.url().split('/').at(-1)!);
    });
    await page.setViewportSize({ width: 1024, height: 640 });
    await openVillage(page);
    await page.evaluate(async (data) => {
      const { model, scene } = window.__game;
      const { makeReplayFile, parseReplayFile } = await import('/src/game/replay-file.ts');
      scene.paused = true;
      if (!model.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data)))))
        throw Error('Replay rejected');
      model.replay.paused = true;
      scene.sync();
    }, data);
    const seek = async (at: number) => {
      await page.evaluate(async (at) => {
        const { model, scene } = window.__game;
        const { iso } = await import('/src/game/scene.ts');
        model.seekReplay(at);
        while (model.replay.seeking) model.step(0.05);
        model.changed();
        scene.sync();
        const p = iso(11.5, 11.5);
        scene.cameras.main.useBounds = false;
        scene.cameras.main.setZoom(1.65).centerOn(p.x, p.y - 63);
        scene.cameras.main.preRender();
        scene.drawOverlay(0);
      }, at);
      await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    };
    await seek(2.7);
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const { model, scene } = window.__game;
            scene.drawOverlay(0);
            const body = model.battle.units[0],
              barrel = model.battle.projectiles.find((p) => p.sourceId === body.id);
            const visible = (v) =>
              v?.view.objects.some(
                (o) => o.visible && o.alpha > 0 && o.texture?.key !== '__MISSING',
              );
            return !!(
              visible(scene.troopNativePresentation.views.get(body.id)) &&
              visible(scene.nativeProjectiles.views.get(barrel.id))
            );
          }),
        { timeout: 15000 },
      )
      .toBe(true);
    expect([...new Set(textures)].sort()).toEqual(
      level === 1 ? ['texture-3.webp'] : ['texture-2.webp', 'texture-3.webp'],
    );
    await page.screenshot({ path: info.outputPath('sky-wagon-flight.png') });
    await seek(4.4);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const { model, scene } = window.__game;
          scene.drawOverlay(0);
          return [
            ...new Set(
              model.battle.units
                .filter((u) => scene.troopNativePresentation.hasView(u.id))
                .map((u) => u.kind),
            ),
          ].sort();
        }),
      )
      .toEqual(['babydragon', 'balloon', 'minion', 'skywagon']);
    await page.screenshot({ path: info.outputPath('sky-wagon-reinforcements.png') });
    expect(failures).toEqual([]);
  });
