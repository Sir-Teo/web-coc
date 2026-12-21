import { expect, test } from '@playwright/test';
import metrics from '../../reference/troops/camp-metrics-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test('camp sheets load once per occupied kind and keep their authored ground points', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    // The upload's own read of the cached file is not another download.
    if (request.resourceType() === 'fetch') return;
    const path = new URL(request.url()).pathname;
    if (path.includes('/camp-troops/')) requests.push(path);
  });
  await openVillage(page);
  await expect.poll(() => requests.length).toBe(2);
  expect(requests.sort()).toEqual([
    '/assets/camp-troops/archer.webp',
    '/assets/camp-troops/swordsman.webp',
  ]);
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy } = await import('/src/game/army.ts');
    const { model, scene } = window.__game;
    model.state.settings.reducedMotion = true;
    model.state.obstacles = [];
    model.state.buildings = [
      makeBuilding(1, 'townhall', 14, 14, 18),
      makeBuilding(2, 'camp', 23, 23, 14),
    ];
    model.state.army = { ...emptyArmy(), hogrider: 2, babydragon: 1, superbarbarian: 1 };
    model.changed();
    scene.sync();
    scene.setZoom(2);
    scene.cameras.main.centerOn(896, 880);
  });
  const ready = () =>
    page.evaluate(
      () =>
        window.__game.scene.ambientUnits.filter((im) => im.visible && !im.getData('isFallback'))
          .length,
    );
  await expect.poll(ready).toBe(4);
  expect(requests).toHaveLength(5);
  await page.screenshot({ path: 'output/menu-evidence/camp-troops.png' });
  await page.evaluate(async () => {
    const { TROOP_KEYS } = await import('/src/game/data.ts');
    const { model, scene } = window.__game;
    for (const kind of TROOP_KEYS) model.state.army[kind] = 1;
    scene.sync();
  });
  await expect.poll(ready, { timeout: 15000 }).toBe(58);
  expect(requests.sort()).toEqual(
    Object.keys(metrics.levels)
      .map((k) => `/assets/camp-troops/${k}.webp`)
      .sort(),
  );
  const poses = await page.evaluate(() =>
    window.__game.scene.ambientUnits.map((im) => ({
      kind: im.getData('kind') as keyof typeof metrics.troops,
      key: im.texture.key,
      width: im.displayWidth,
      origin: im.originY,
      frame: Number(im.frame.name),
      imageWidth: im.texture.getSourceImage().width,
    })),
  );
  for (const pose of poses) {
    const row = metrics.troops[pose.kind];
    expect(pose.key).toBe(`camp-${pose.kind}-walk`);
    expect(pose.width).toBeCloseTo(row.span * 1.2);
    expect(pose.origin).toBeCloseTo(row.origin, 5);
    expect(pose.frame).toBe(row.walkFrames);
    expect(pose.imageWidth).toBe((row.walkFrames + 1) * metrics.cell);
  }
});

test('research changes the existing camp actors only when their new tier is ready', async ({
  page,
}) => {
  const requests: string[] = [];
  let resume!: () => void;
  const held = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/assets/camp-troops/swordsman*.webp', async (route) => {
    const path = new URL(route.request().url()).pathname;
    requests.push(path);
    if (path.endsWith('swordsman-3.webp')) await held;
    await route.continue();
  });
  await openVillage(page);
  await page.waitForFunction(() =>
    window.__game.scene.ambientUnits.some((im) => im.texture.key === 'camp-swordsman-walk'),
  );
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.state.settings.reducedMotion = true;
    model.changed();
    scene.sync();
  });
  const first = await page.evaluateHandle(() =>
    window.__game.scene.ambientUnits.find((im) => im.getData('kind') === 'swordsman')!,
  );
  const read = () =>
    first.evaluate((im) => ({
      active: window.__game.scene.ambientUnits.includes(im) && im.visible,
      key: im.texture.key,
      x: im.x,
      y: im.y,
      width: im.displayWidth,
      origin: im.originY,
    }));
  const finish = () =>
    page.evaluate(() => {
      const { model } = window.__game;
      model.state.research = { kind: 'swordsman', end: model.clock };
      model.tick(model.clock);
      return model.troopLevel('swordsman');
    });
  const base = await read();
  expect(await finish()).toBe(2);
  expect(await read()).toEqual(base);
  expect(await finish()).toBe(3);
  await expect.poll(() => requests.length).toBe(2);
  expect(await read()).toEqual(base);
  resume();
  await expect.poll(read).toMatchObject({
    active: true,
    key: 'camp-swordsman-3-walk',
    x: base.x,
    y: base.y,
    origin: metrics.troops['swordsman-3'].origin,
  });
  expect((await read()).width).toBeCloseTo(metrics.troops['swordsman-3'].span * 1.2);
  expect(await finish()).toBe(4);
  expect(requests).toEqual([
    '/assets/camp-troops/swordsman.webp',
    '/assets/camp-troops/swordsman-3.webp',
  ]);
});

test('Electro Dragon upgrades grow the same sprite without a new texture request', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    // The upload's own read of the cached file is not another download.
    if (request.resourceType() === 'fetch') return;
    if (request.url().includes('/camp-troops/electrodragon')) requests.push(request.url());
  });
  await openVillage(page);
  await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { emptyArmy } = await import('/src/game/army.ts');
    model.state.settings.reducedMotion = true;
    model.state.army = { ...emptyArmy(), electrodragon: 1 };
    model.changed();
    scene.sync();
  });
  await page.waitForFunction(
    () => window.__game.scene.ambientUnits[0]?.texture.key === 'camp-electrodragon-walk',
  );
  const report = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const actor = scene.ambientUnits[0];
    const width = actor.displayWidth;
    const texture = actor.texture;
    const levels = [];
    for (let level = 2; level <= 3; level++) {
      model.state.research = { kind: 'electrodragon', end: model.clock };
      model.tick(model.clock);
      scene.sync();
      levels.push({
        level: model.troopLevel('electrodragon'),
        factor: actor.displayWidth / width,
        reused: actor === scene.ambientUnits[0] && actor.texture === texture,
      });
    }
    return levels;
  });
  for (const [index, row] of report.entries()) {
    expect(row.level).toBe(index + 2);
    expect(row.reused).toBe(true);
    expect(row.factor).toBeCloseTo([0.9 / 0.8, 1 / 0.8][index], 4);
  }
  expect(requests).toHaveLength(1);
});
