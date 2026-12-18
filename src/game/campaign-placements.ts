import { applyRecord, type PackedRecord, type RecordDictionary } from './packed-records';
import type { NativePlacement, NativeStage } from './native-campaign';

function unpack(encoded: string, ids: number[]): NativePlacement[] {
  const bytes = atob(encoded);
  const size = bytes.length / 4;
  const placements = new Array<NativePlacement>(size);
  for (let i = 0; i < size; i++) {
    placements[i] = [
      ids[bytes.charCodeAt(i)],
      bytes.charCodeAt(size + i) - 1,
      bytes.charCodeAt(2 * size + i) - 1,
      bytes.charCodeAt(3 * size + i),
    ];
  }
  return placements;
}

/** Vite packs layouts. Raw JSON consumers, including data tools, already have arrays. */
export function readCampaignStages(source: {
  stages: unknown[];
  placementIds?: number[];
  stateDictionary?: RecordDictionary;
}): NativeStage[] {
  const ids = source.placementIds;
  const stages = source.stages as NativeStage[];
  if (!ids) return stages;
  for (const stage of stages) {
    for (const key of ['buildings', 'traps', 'obstacles', 'decos'] as const) {
      // Reusing a module must not invoke existing getters and unpack every board.
      const encoded: unknown = Object.getOwnPropertyDescriptor(stage, key)?.value;
      if (typeof encoded !== 'string') continue;
      defer(stage, key, () => unpack(encoded, ids));
    }
    const dictionary = source.stateDictionary;
    if (!dictionary) continue;
    for (const key of ['activeModes', 'infernoStates', 'lateStates'] as const) {
      const rows: PackedRecord<unknown>[] | undefined = Object.getOwnPropertyDescriptor(
        stage,
        key,
      )?.value;
      if (!rows || !Array.isArray(rows[0])) continue;
      defer(stage, key, () => rows.map((row) => applyRecord({}, row, dictionary)));
    }
  }
  return stages;
}

function defer(stage: NativeStage, key: keyof NativeStage, decode: () => unknown[]) {
  Object.defineProperty(stage, key, {
    configurable: true,
    enumerable: true,
    get() {
      const value = decode();
      Object.defineProperty(stage, key, { value, writable: true });
      return value;
    },
    set(value: unknown[]) {
      Object.defineProperty(stage, key, { value, writable: true });
    },
  });
}
