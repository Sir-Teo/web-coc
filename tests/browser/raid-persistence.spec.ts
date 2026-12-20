import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
});

test('a second background checkpoint updates a running raid without further commands', async ({
  page,
}) => {
  // Keep the economy clock still so only the simulation advances.
  await page.clock.setFixedTime(Date.now());
  const scores = await page.evaluate(async () => {
    const { game, model } = window.__game;
    game.loop.sleep();
    const { initialSave } = await import('/src/game/model.ts');
    model.state = initialSave(Date.now());
    model.tick(Date.now());
    model.startCampaign(0, false);
    model.activeTroop = 'swordsman';
    for (let i = 0; i < 10; i++) if (!model.deploy(4, 4)) throw Error('Deployment failed');
    const visibility = (hidden: boolean) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    const checkpoint = (steps: number) => {
      for (let i = 0; i < steps; i++) model.step(0.05);
      const expected = model.settledState().raidLog![0].result.gold;
      visibility(true);
      const stored = JSON.parse(localStorage.getItem('crown-clan-save-v1')!).raidLog[0].result.gold;
      return { expected, stored, revision: model.revision };
    };
    const first = checkpoint(20);
    await new Promise((resolve) => setTimeout(resolve, 150));
    visibility(false);
    return [first, checkpoint(440)];
  });
  expect(scores[1].revision).toBe(scores[0].revision);
  expect(scores[1].expected).toBeGreaterThan(scores[0].expected);
  for (const score of scores) expect(score.stored).toBe(score.expected);
});

test('import without dark elixir survives a completed practice raid and reload', async ({
  page,
}) => {
  const text = await page.evaluate(() => {
    const { dark, ...backup } = window.__game.model.state;
    return JSON.stringify({ ...backup, gems: 987 });
  });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#import-file').setInputFiles({
    name: 'older-village.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await page.getByRole('button', { name: 'Replace village' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const before = await page.evaluate(() => {
    const { model } = window.__game;
    model.startBattle(0, true);
    model.finishBattle();
    model.returnHome();
    return [model.state.dark, model.state.raidLog![0].id];
  });
  expect(before[0]).toBe(0);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.ready);
  expect(
    await page.evaluate(() => {
      const { dark, gems, raidLog } = window.__game.model.state;
      return [dark, raidLog?.[0].id, gems];
    }),
  ).toEqual([...before, 987]);
});

test('a failed primary read shows Retry and leaves the stored village intact', async ({ page }) => {
  await page.evaluate(async () => {
    const { model } = window.__game;
    model.state.gems = 987;
    const { saveGame } = await import('/src/game/save.ts');
    if (!(await saveGame(model.state))) throw Error('Could not seed the village');
  });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('failed-once')) return;
    sessionStorage.setItem('failed-once', 'true');
    localStorage.removeItem('crown-clan-save-v1');
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key) {
      if (key === 'village') throw new DOMException('Transient read error', 'UnknownError');
      return get.call(this, key);
    };
  });
  await page.reload();
  await expect(page.locator('#retry-startup')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('crown-clan-save-v1'))).toBeNull();
  await page.locator('#retry-startup').click();
  await page.waitForFunction(() => window.__game?.scene.ready);
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(987);
});

test('a Barch Squad and Recall raid survives an actual reload', async ({ page }) => {
  await page.evaluate(async () => {
    const { model: m, game } = window.__game;
    game.loop.sleep();
    const { makeBuilding, initialSave } = await import('/src/game/model.ts');
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    m.state = initialSave();
    m.state.army = emptyArmy();
    m.state.spells = { ...emptySpells(), recall: 1 };
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 20, 20, 19),
      makeBuilding(2, 'squadbarracks', 26, 20, 12),
      makeBuilding(3, 'camp', 20, 26, 12),
      makeBuilding(4, 'builder', 32, 30),
    ];
    m.state.nextId = 5;
    if (!m.trainSquad('barchersquad')) throw Error('Training failed');
    m.startBattle(0, true);
    m.selectSquad('barchersquad');
    if (!m.deploy(3, 3)) throw Error('Deployment failed');
    m.activeSpell = 'recall';
    if (!m.castSpell(4, 4)) throw Error('Recall failed');
    for (let i = 0; i < 50; i++) m.step(0.05);
    m.finishBattle();
    m.returnHome();
  });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.ready);
  const raid = await page.evaluate(() => window.__game.model.state.raidLog?.[0]);
  expect(raid?.deployed).toMatchObject({ barchersquad: 1, archer: 0, swordsman: 0 });
  expect(raid?.replay).toBeDefined();
});
