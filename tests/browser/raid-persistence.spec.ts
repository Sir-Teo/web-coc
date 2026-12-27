import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
});

test('a restored history entry cannot overwrite the next tab’s village', async ({ page }) => {
  // A page entering the back-forward cache releases its lock but stays in memory.
  await page.evaluate(() => {
    const { model, game } = window.__game;
    game.loop.sleep();
    model.state.gems = 321;
    model.changed();
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
  });

  const next = await page.context().newPage();
  try {
    await next.goto('/app-icon-192.png');
    const previous = await next.evaluate(async () => {
      const { acquireVillage } = await import('/src/game/session.ts');
      const { loadSave, saveGame } = await import('/src/game/save.ts');
      const release = await acquireVillage();
      try {
        const village = await loadSave();
        if (!village || !(await saveGame({ ...village, gems: 987 }))) throw Error('Save failed');
        return village.gems;
      } finally {
        release();
      }
    });
    expect(previous).toBe(321);
  } finally {
    await next.close();
  }

  // Restoring triggers a real reload, including a second pagehide on the old document.
  const navigation = page.waitForEvent('framenavigated');
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  );
  await navigation;
  await page.waitForFunction(() => window.__game?.scene.ready);
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(987);
});

function backgroundCheckpoint(page: Page, gems: number) {
  return page.evaluate((balance) => {
    const { model, game } = window.__game;
    game.loop.sleep();
    model.state.gems = balance;
    model.changed();
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    return JSON.parse(localStorage.getItem('crown-clan-save-v1')!);
  }, gems);
}

test('village autosave continues after the system clock moves backwards', async ({ page }) => {
  // Start the save cooldown at the original time.
  const before = await backgroundCheckpoint(page, 321);
  expect(before.gems).toBe(321);
  await page.evaluate((lastTick) => {
    // Move only wall time, leaving the running document's performance clock intact.
    Date.now = () => lastTick - 60 * 60 * 1000;
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const { model } = window.__game;
    model.state.gems = 322;
    model.changed();
  }, before.lastTick);
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('crown-clan-save-v1')!)), {
      timeout: 10000,
    })
    .toMatchObject({ gems: 322, lastTick: before.lastTick });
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
  await backgroundCheckpoint(page, 987);
  // Wait for the game's write to reach IndexedDB before removing the synchronous backup.
  const primary = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open('crown-and-clan', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const read = db.transaction('saves').objectStore('saves').get('village');
          read.onerror = () => reject(read.error);
          read.onsuccess = () => resolve(read.result?.gems);
          db.close();
        };
      }),
  );
  expect(primary).toBe(987);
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
