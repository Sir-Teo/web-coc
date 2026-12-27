import { it, expect, vi, afterEach } from 'vitest';
import { IDBFactory, IDBObjectStore as FakeStore, IDBDatabase as FakeIDBDatabase } from 'fake-indexeddb';
import { GameModel, initialSave } from '../src/game/model';
import {
  forgetReplacedVillage,
  keepReplacedVillage,
  loadSave,
  replacedVillage,
  saveGame,
  SaveRecoveryError,
  validateSave,
} from '../src/game/save';
import { overfullArmyVillage } from './fixtures/legacy-army-village';
afterEach(() => vi.unstubAllGlobals());
async function replayStorage(rejectPendingBackup = false) {
  const local = new Map<string, string>();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    removeItem: (key: string) => local.delete(key),
    setItem: (key: string, value: string) => {
      if (rejectPendingBackup && value.includes('"steps"')) throw Error('QuotaExceededError');
      local.set(key, value);
    },
  });
  await loadSave();
  return { local, backup: () => JSON.parse(local.get('crown-clan-save-v1') ?? 'null') };
}
function recordedVillage() {
  const model = new GameModel();
  model.state.spells.lightning = 1;
  model.startBattle(0, true);
  model.activeSpell = 'lightning';
  expect(model.castSpell(10, 10)).toBe(true);
  model.step(0.05);
  model.finishBattle();
  model.returnHome();
  expect(model.state.raidLog![0].replay).toBeDefined();
  return model.state;
}

it('backs up a fresh recording before yielding and removes its inline copy after durable commit', async () => {
  const { backup } = await replayStorage(),
    state = recordedVillage();
  const pending = saveGame(state);
  // Reload/pagehide can happen before the IndexedDB transaction completes.
  try {
    expect(backup().raidLog[0].replay).toEqual(state.raidLog![0].replay);
    expect(validateSave(backup())).toBe(true);
  } finally {
    await pending;
  }
  expect(await pending).toBe(true);
  expect(backup().raidLog[0].replay).toBeUndefined();
  expect((await loadSave())!.raidLog![0].replay).toEqual(state.raidLog![0].replay);
});

it('does not let an older commit discard the newer pending-recording backup', async () => {
  const { backup } = await replayStorage(),
    first = recordedVillage(),
    next = structuredClone(first);
  first.gold = 111;
  next.gold = 222;
  const older = saveGame(first),
    newer = saveGame(next);
  try {
    expect(backup().gold).toBe(222);
    expect(backup().raidLog[0].replay).toBeDefined();
    await older;
    expect(backup().gold).toBe(222);
    expect(backup().saveRevision).toBe(next.saveRevision);
    expect(backup().raidLog[0].replay).toBeDefined();
    await newer;
    expect(backup().gold).toBe(222);
    expect(backup().raidLog[0].replay).toBeUndefined();
  } finally {
    await Promise.all([older, newer]);
  }
  const loaded = (await loadSave())!;
  expect(loaded.gold).toBe(222);
  expect(loaded.raidLog![0].replay).toEqual(next.raidLog![0].replay);
});

it('recovers the pending recording from the local backup when IndexedDB transactions fail', async () => {
  const { backup } = await replayStorage(),
    state = recordedVillage();
  const transaction = vi.spyOn(FakeIDBDatabase.prototype, 'transaction').mockImplementation(() => {
    throw Error('IndexedDB unavailable');
  });
  try {
    expect(await saveGame(state)).toBe(true);
    expect(backup().raidLog[0].replay).toEqual(state.raidLog![0].replay);
    const loaded = (await loadSave())!;
    expect(loaded.raidLog![0].replay).toEqual(state.raidLog![0].replay);
    expect(validateSave(loaded)).toBe(true);
  } finally {
    transaction.mockRestore();
  }
});

it('does not commit a partial village when queuing a recording throws', async () => {
  const { backup } = await replayStorage();
  const state = recordedVillage();
  const put = FakeStore.prototype.put;
  const writes = vi.spyOn(FakeStore.prototype, 'put').mockImplementation(function (
    this: IDBObjectStore,
    value,
    key,
  ) {
    if (String(key).startsWith('replay:'))
      throw new DOMException('Storage full', 'QuotaExceededError');
    return put.call(this, value, key);
  });
  try {
    expect(await saveGame(state)).toBe(true);
    expect(backup().raidLog[0].replay).toEqual(state.raidLog![0].replay);
  } finally {
    writes.mockRestore();
  }
  // A partial primary would win the revision tie and hide the complete backup.
  expect((await loadSave())!.raidLog).toEqual(state.raidLog);
});

it('keeps the small village backup and IndexedDB recording when the pending backup exceeds quota', async () => {
  const { backup } = await replayStorage(true),
    state = recordedVillage();
  expect(await saveGame(state)).toBe(true);
  expect(backup().raidLog[0].replay).toBeUndefined();
  expect(validateSave(backup())).toBe(true);
  expect((await loadSave())!.raidLog![0].replay).toEqual(state.raidLog![0].replay);
});
async function storePrimary(factory: IDBFactory, save: unknown) {
  await new Promise<void>((resolve, reject) => {
    const request = factory.open('crown-and-clan', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(save, 'village');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}
it.each([false, true])(
  'preserves a newer unplaceable historical save without rolling back progress (primary=%s)',
  async (primaryBlocked) => {
    const factory = new IDBFactory();
    const old = overfullArmyVillage();
    const current = initialSave();
    current.lastTick = old.lastTick - 10000;
    const primary = primaryBlocked ? old : current;
    const backup = primaryBlocked ? current : old;
    vi.stubGlobal('indexedDB', factory);
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(backup) });
    await storePrimary(factory, primary);
    const error = await loadSave().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SaveRecoveryError);
    const copies = (error as SaveRecoveryError).copies;
    expect(JSON.parse(copies.find((c) => c.source === 'primary')!.text)).toEqual(primary);
    expect(JSON.parse(copies.find((c) => c.source === 'backup')!.text)).toEqual(backup);
  },
);
it('loads a newer usable save even when an older store cannot migrate', async () => {
  const factory = new IDBFactory();
  const old = overfullArmyVillage();
  const current = initialSave();
  current.lastTick = old.lastTick + 10000;
  vi.stubGlobal('indexedDB', factory);
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(old) });
  await storePrimary(factory, current);
  expect(await loadSave()).toEqual(current);
});
it('keeps unreadable stored data available for recovery instead of starting a fresh village', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', { getItem: () => '{broken' });
  const error = await loadSave().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(SaveRecoveryError);
  expect((error as SaveRecoveryError).copies).toEqual([{ source: 'backup', text: '{broken' }]);
});
it('starts a new village only when neither store contains a save', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', { getItem: () => null });
  expect(await loadSave()).toBeUndefined();
});
it('recovers a valid IndexedDB save when the local backup is corrupt', async () => {
  const factory = new IDBFactory();
  vi.stubGlobal('indexedDB', factory);
  vi.stubGlobal('localStorage', { getItem: () => '{broken' });
  const expected = initialSave();
  expected.gold = 87654;
  await new Promise<void>((resolve, reject) => {
    const request = factory.open('crown-and-clan', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(expected, 'village');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
  expect((await loadSave())?.gold).toBe(87654);
});
it('recovers the local backup when IndexedDB is unavailable', async () => {
  const expected = initialSave();
  expected.gold = 65432;
  vi.stubGlobal('indexedDB', {
    open: () => {
      throw new Error('Unavailable');
    },
  });
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(expected) });
  expect((await loadSave())?.gold).toBe(65432);
});
it('prefers the newer commit when both stores share an economy clock', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const local = new Map<string, string>();
  let localFails = false;
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (localFails) throw new Error('QuotaExceededError');
      local.set(key, value);
    },
  });
  expect(await loadSave()).toBeUndefined();
  const state = initialSave();
  state.gold = 100;
  expect(await saveGame(state)).toBe(true);
  // The next commit reaches IndexedDB only; lastTick has not moved.
  localFails = true;
  state.gold = 200;
  expect(await saveGame(state)).toBe(true);
  const loaded = await loadSave();
  expect(loaded?.gold).toBe(200);
  expect(loaded?.saveRevision).toBeGreaterThan(JSON.parse([...local.values()][0]).saveRevision);
});
it('keeps revisions increasing after an older backup is imported', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const local = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
  });
  await loadSave();
  const current = initialSave();
  for (let i = 0; i < 3; i++) await saveGame(current);
  // A backup exported long ago carries a low revision of its own.
  const imported = { ...initialSave(), gold: 4242, saveRevision: 1 };
  await saveGame(imported);
  expect(imported.saveRevision).toBeGreaterThan(current.saveRevision!);
  expect((await loadSave())?.gold).toBe(4242);
});
it('keeps recordings out of the village snapshot and stores each one once', async () => {
  const factory = new IDBFactory();
  vi.stubGlobal('indexedDB', factory);
  const local = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
  });
  await loadSave();
  const m = new GameModel();
  m.state.spells.lightning = 2;
  for (let i = 0; i < 2; i++) {
    m.startBattle(0, true);
    m.activeSpell = 'lightning';
    m.castSpell(10, 10);
    m.step(0.05);
    m.finishBattle();
    m.returnHome();
  }
  expect(m.state.raidLog!.filter((r) => r.replay)).toHaveLength(2);
  expect(await saveGame(m.state)).toBe(true);
  // Neither store's village carries a recording; the backup stays small.
  expect(local.get('crown-clan-save-v1')).not.toContain('"steps"');
  const keys = async () =>
    new Promise<IDBValidKey[]>((resolve) => {
      const request = factory.open('crown-and-clan', 1);
      request.onsuccess = () => {
        const req = request.result.transaction('saves').objectStore('saves').getAllKeys();
        req.onsuccess = () => {
          request.result.close();
          resolve(req.result);
        };
      };
    });
  expect((await keys()).filter((k) => String(k).startsWith('replay:'))).toHaveLength(2);
  // Loading attaches them again, identical to what was recorded.
  const loaded = await loadSave();
  expect(loaded!.raidLog!.map((r) => r.replay)).toEqual(m.state.raidLog!.map((r) => r.replay));
  expect(validateSave(loaded)).toBe(true);
  // A recording that leaves the log leaves the store with it.
  m.state.raidLog = m.state.raidLog!.slice(0, 1);
  await saveGame(m.state);
  expect((await keys()).filter((k) => String(k).startsWith('replay:'))).toHaveLength(1);
});

it('preserves a recording restored while its earlier deletion is still pending', async () => {
  const { backup } = await replayStorage();
  const restored = recordedVillage();
  await saveGame(restored);
  const deletion = saveGame({ ...restored, raidLog: [] });
  const restore = saveGame(restored);
  const pendingReplay = backup().raidLog[0].replay;
  await Promise.all([deletion, restore]);

  expect((await loadSave())!.raidLog![0].replay).toEqual(restored.raidLog![0].replay);
  expect(pendingReplay).toEqual(restored.raidLog![0].replay);
  expect(backup().raidLog[0].replay).toBeUndefined();
});

it('stores the completed recording over an earlier checkpoint with the same raid key', async () => {
  await replayStorage();
  const model = new GameModel();
  model.state.spells.lightning = 1;
  model.startBattle(0);
  model.activeSpell = 'lightning';
  expect(model.castSpell(10, 10)).toBe(true);
  model.step(0.05);
  const checkpoint = model.settledState();
  expect(checkpoint.raidLog![0].replay).toBeDefined();
  await saveGame(checkpoint);
  model.step(0.1);
  model.finishBattle();
  const completed = model.state.raidLog![0];
  expect(completed.id).toBe(checkpoint.raidLog![0].id);
  expect(completed.at).toBe(checkpoint.raidLog![0].at);
  expect(completed.replay).not.toEqual(checkpoint.raidLog![0].replay);

  await saveGame(model.state);
  expect((await loadSave())!.raidLog![0]).toEqual(completed);
});

it('keeps an undo recording in IndexedDB when local storage is full and prunes it after undo', async () => {
  await replayStorage(true);
  const keys = async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('crown-and-clan', 1);
      request.onsuccess = () => resolve(request.result);
    });
    try {
      return await new Promise<IDBValidKey[]>((resolve) => {
        const request = db.transaction('saves').objectStore('saves').getAllKeys();
        request.onsuccess = () => resolve(request.result);
      });
    } finally {
      db.close();
    }
  };
  const original = recordedVillage();
  const expected = original.raidLog![0].replay;
  await saveGame(original);
  expect(await keepReplacedVillage(original)).toBe(true);

  const replacement = { ...original, raidLog: [] };
  await saveGame(replacement);
  expect((await loadSave())!.raidLog).toEqual([]);
  expect(await keys()).toEqual(['crown-clan-save-v1-before-import', 'village']);
  const undo = replacedVillage()!.state;
  expect(undo.raidLog![0].replay).toEqual(expected);
  await saveGame(undo);
  forgetReplacedVillage();

  expect((await loadSave())!.raidLog![0].replay).toEqual(expected);
  expect(replacedVillage()).toBeNull();
  await saveGame(replacement);
  expect(await keys()).toEqual(['village']);
});

it('opens an existing progress-only undo backup', async () => {
  const { local } = await replayStorage();
  const state = initialSave();
  state.gold = 314;
  local.set('crown-clan-save-v1-before-import', JSON.stringify({ at: 123, state }));
  expect(replacedVillage()).toMatchObject({ at: 123, state: { gold: 314 } });
});

it('keeps the last valid copies when a bad checkpoint would corrupt them', async () => {
  const { backup } = await replayStorage();
  const state = initialSave();
  state.gems = 987;
  expect(await saveGame(state)).toBe(true);
  state.gems = 250;
  state.dark = NaN;
  expect(await saveGame(state)).toBe(false);
  expect(backup().gems).toBe(987);
  expect((await loadSave())!.gems).toBe(987);
});

it('does not boot a blank village after a failed primary read', async () => {
  const { local } = await replayStorage();
  await saveGame({ ...initialSave(), gems: 987 });
  local.clear();
  const read = vi.spyOn(FakeStore.prototype, 'get').mockImplementationOnce(() => {
    throw Error('Transient village read failure');
  });
  try {
    await expect(loadSave()).rejects.toThrow('Transient village read failure');
  } finally {
    read.mockRestore();
  }
  expect((await loadSave())!.gems).toBe(987);
});

it('preserves an unread replay across autosave and loads its healthy sibling', async () => {
  await replayStorage();
  const state = recordedVillage();
  const second = structuredClone(state.raidLog![0]);
  second.id = state.nextId++;
  state.raidLog!.push(second);
  expect(await saveGame(state)).toBe(true);
  const get = FakeStore.prototype.get;
  const read = vi.spyOn(FakeStore.prototype, 'get').mockImplementation(function (this: IDBObjectStore, key) {
    if (String(key).startsWith('replay:' + second.id + ':')) throw Error('Transient replay read failure');
    return get.call(this, key);
  });
  try {
    const loaded = (await loadSave())!;
    expect(loaded.raidLog![0].replay).toBeDefined();
    expect(loaded.raidLog![1].replay).toBeUndefined();
    expect(await saveGame(loaded)).toBe(true);
  } finally {
    read.mockRestore();
  }
  expect((await loadSave())!.raidLog).toEqual(state.raidLog);
});

it('archives the original JSON before repairing a non-finite post-import balance', async () => {
  const { local } = await replayStorage();
  const state = recordedVillage();
  state.dark = NaN;
  const text = JSON.stringify(state);
  local.set('crown-clan-save-v1', text);
  expect((await loadSave())!.dark).toBe(0);
  expect(JSON.parse(local.get('crown-clan-save-v1-damaged')!).copies[0].text).toBe(text);
});

it('retains progress-only Undo when neither store has room for the recordings', async () => {
  const { local } = await replayStorage(true);
  // The synchronous store still fits a village, but the database is offline.
  vi.stubGlobal('indexedDB', undefined);
  await loadSave();
  const state = recordedVillage();
  state.gems = 543;
  const summaryOnly = vi.fn();
  expect(await keepReplacedVillage(state, summaryOnly)).toBe(true);
  expect(summaryOnly).toHaveBeenCalledOnce();
  expect(state.raidLog![0].replay).toBeDefined();
  expect(local.get('crown-clan-save-v1-before-import')).not.toContain('"steps"');

  await saveGame({ ...initialSave(), gems: 100 });
  expect((await loadSave())!.gems).toBe(100);
  const undo = replacedVillage()!.state;
  expect(undo.gems).toBe(543);
  expect(undo.raidLog![0].replay).toBeUndefined();
  expect(undo.raidLog![0].result).toEqual(state.raidLog![0].result);
});

it.each(['building', 'obstacle', 'decoration', 'recording'])(
  'ignores a corrupt %s kind without hiding the healthy primary village',
  async (source) => {
    const { local } = await replayStorage();
    const current = initialSave();
    await saveGame(current);
    const broken = recordedVillage();
    const kind = { toString: null };
    if (source === 'building') Object.assign(broken.buildings[0], { kind });
    if (source === 'obstacle') Object.assign(broken.obstacles![0], { kind });
    if (source === 'decoration') Object.assign(broken, { decorations: [{ kind }] });
    if (source === 'recording')
      Object.assign(broken.raidLog![0].replay!.initial.buildings[0], { kind });
    local.set('crown-clan-save-v1', JSON.stringify(broken));
    expect(validateSave(broken)).toBe(false);
    expect(await loadSave()).toEqual(current);
  },
);

it('rejects malformed building fields before they can disable a working collector', () => {
  const current = initialSave();
  const mine = current.buildings.find((b) => b.kind === 'goldmine')!;
  Object.assign(mine, { kind: [mine.kind] });
  expect(validateSave(current)).toBe(false);
  Object.assign(mine, { kind: 'goldmine', constructing: 'false' });
  expect(validateSave(current)).toBe(false);
});

it.each([true, false])(
  'isolates a copy that throws before validation (primary=%s)',
  async (primaryDamaged) => {
    const factory = new IDBFactory();
    vi.stubGlobal('indexedDB', factory);
    const broken = recordedVillage();
    Object.assign(broken.raidLog![0].spells, { recall: { toString: null } });
    const healthy = initialSave();
    healthy.gems = 789;
    const backup = primaryDamaged ? healthy : broken;
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(backup) });
    await storePrimary(factory, primaryDamaged ? broken : healthy);
    expect(await loadSave()).toEqual(healthy);
  },
);

it('offers the original damaged data for recovery when both copies throw during migration', async () => {
  const factory = new IDBFactory();
  vi.stubGlobal('indexedDB', factory);
  const broken = recordedVillage();
  Object.assign(broken.raidLog![0].spells, { recall: { toString: null } });
  const text = JSON.stringify(broken);
  vi.stubGlobal('localStorage', { getItem: () => text });
  await storePrimary(factory, broken);
  await expect(loadSave()).rejects.toMatchObject({
    name: 'SaveRecoveryError',
    copies: [
      { source: 'backup', text },
      { source: 'primary', text: JSON.stringify(broken, null, 2) },
    ],
  });
});
