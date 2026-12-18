import { openVillage } from './open-village';
import { expect, test, type Page } from '@playwright/test';
import { stoneSlammerRecording } from '../fixtures/attacking-stone-slammer';

async function seek(page: Page, at: number, id: number) {
  return page.evaluate(
    async ({ at, id }) => {
      const { model, scene } = window.__game,
        { iso } = await import('/src/game/scene.ts');
      model.seekReplay(at);
      while (model.replay.seeking) model.step(0.05);
      model.changed();
      scene.sync();
      const unit = model.battle.units.find((u) => u.id === id),
        point = iso(unit.x, unit.y),
        before = JSON.stringify(model.battle);
      scene.cameras.main.useBounds = false;
      scene.cameras.main.setZoom(innerWidth < 500 ? 1.8 : 2.3).centerOn(point.x, point.y - 45);
      scene.cameras.main.preRender();
      scene.drawOverlay(0);
      return { battle: before, readOnly: before === JSON.stringify(model.battle) };
    },
    { at, id },
  );
}

for (const c of [
  { level: 1, version: 222, x: 11.4, target: 'storage', width: 390 },
  { level: 6, version: 222, x: 5, target: 'storage', width: 1440 },
  { level: 1, version: 222, x: 11.4, target: 'garrison', width: 1440 },
  { level: 6, version: 222, x: 11.4, target: 'air-garrison', width: 390 },
  { level: 6, version: 221, x: 11.4, target: 'storage', width: 390 },
  { level: 1, version: 221, x: 5, target: 'storage', width: 1440 },
] as const)
  test(`Stone Slammer ${c.level}, ${c.target}, replay${c.version} at${c.width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    const r = stoneSlammerRecording(c.level, c.version, c.x, c.target),
      errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (response) => {
      if (response.status() >= 400 && response.url().includes('/assets/'))
        errors.push(response.url());
    });
    await page.setViewportSize({ width: c.width, height: c.width === 390 ? 844 : 960 });
    await openVillage(page);
    await page.evaluate(async (data) => {
      const { model, scene } = window.__game,
        { makeReplayFile, parseReplayFile } = await import('/src/game/replay-file.ts');
      scene.paused = true;
      if (!model.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data)))))
        throw Error('Stone Slammer replay rejected');
      model.replay.paused = true;
      scene.sync();
    }, r.data);
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    for (const snapshot of [...r.snapshots, ...r.snapshots.slice().reverse()]) {
      const state = await seek(page, snapshot.at, r.id);
      expect(JSON.parse(state.battle)).toEqual(snapshot.battle);
      expect(state.readOnly).toBe(true);
    }
    const witness = r.snapshots.find(
      (snapshot) => snapshot.battle.units.find((u) => u.id === r.id)?.native?.attacks,
    )!;
    await seek(page, witness.at, r.id);
    await expect
      .poll(
        () =>
          page.evaluate(
            ({ id, version }) => {
              const { scene } = window.__game;
              scene.drawOverlay(0);
              const body = scene.troopNativePresentation.views.get(id);
              return (
                body?.kind === 'stoneslammer' &&
                (version < 222 || body.sample.frame === 9) &&
                body.view.objects.some(
                  (o) => o.visible && o.alpha > 0 && o.texture?.key !== '__MISSING',
                )
              );
            },
            { id: r.id, version: c.version },
          ),
        { timeout: 30000 },
      )
      .toBe(true);
    const idle = await page.evaluate(() =>
      window.__game.scene.troopNativePresentation.packs.get('stoneslammer').levels.map(
        row => row.states.idle.exports[0],
      ));
    expect(idle).toEqual(Array.from({ length: 6 }, (_, i) => `Siege_Machine_Bowler${i + 1}_run1_1`));
    await page.screenshot({
      path: `output/playtest/stone-slammer-${c.level}-${c.target}-${c.version}-${c.width}.png`,
      animations: 'disabled',
    });
    const last = await seek(page, r.snapshots.at(-1)!.at, r.id);
    expect(await page.evaluate(() => !!window.__game.model.battle.nativeStoneSlammerAttacks)).toBe(
      c.version >= 222,
    );
    await page.evaluate(() => window.__game.model.toggleReducedMotion());
    expect(await page.evaluate(() => JSON.stringify(window.__game.model.battle))).toBe(last.battle);
    expect(await page.evaluate(() => window.__game.game.renderer.gl.getError())).toBe(0);
    expect(errors).toEqual([]);
  });
