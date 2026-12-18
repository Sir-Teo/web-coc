export interface RecordDictionary {
  fields: string[];
  shapes: number[][];
}

export type PackedRecord<T> = [number, ...T[]];

/** Merge one sparse row directly into the next level without expanding its whole table. */
export function applyRecord<T>(
  target: Record<string, T>,
  row: PackedRecord<T> | Record<string, T> | undefined,
  dictionary?: RecordDictionary,
) {
  if (!Array.isArray(row)) return Object.assign(target, row);
  const { fields, shapes } = dictionary!;
  const shape = shapes[row[0]];
  for (let i = 0; i < shape.length; i++) target[fields[shape[i]]] = row[i + 1] as T;
  return target;
}
