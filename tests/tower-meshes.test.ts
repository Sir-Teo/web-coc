import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { nativePages } from '../scripts/vite-native-pages.mjs';
import { towerMeshes } from '../scripts/vite-tower-meshes.mjs';
import { readTowerGraph } from '../src/game/tower-meshes';

const meshes = towerMeshes();
const pages = nativePages();
pages.configResolved({ root: process.cwd(), command: 'build', build: { outDir: 'dist' } });

it.each(['cannon/runtime', 'archer-tower/buildings-runtime', 'archer-tower/defenders-runtime'])(
  'round trips every paged %s command and materializes only requested shapes',
  async (file) => {
    const path = resolve('reference', file + '.json');
    const source = readFileSync(path, 'utf8');
    const paged = await pages.transform.call({ emitFile() {} }, source, path);
    const original = JSON.parse(paged?.code ?? source);
    expect(readTowerGraph(original)).toBe(original);
    const raw = JSON.stringify(original);
    const packed = meshes.transform(raw, path)!.code;
    expect(gzipSync(packed).length).toBeLessThan(gzipSync(raw).length);
    const graph = readTowerGraph(JSON.parse(packed));
    const [first, second] = Object.keys(graph.shapes);
    const cold = (id: string) => Object.getOwnPropertyDescriptor(graph.shapes, id)?.get;
    expect(cold(first)).toBeTypeOf('function');
    const commands = graph.shapes[first];
    expect(cold(first)).toBeUndefined();
    expect(graph.shapes[first]).toBe(commands);
    expect(cold(second)).toBeTypeOf('function');
    expect(graph).toStrictEqual(original);
  },
);

it.each([0.01, 2000])('rejects coordinates that cannot round trip (%s)', (x) => {
  const code = JSON.stringify({ shapes: { 1: [[0, [x, 0, 0, 1]]] } });
  expect(() => meshes.transform(code, '/reference/cannon/runtime.json')).toThrow();
});

it('retains every defender animation and ignores unrelated files', () => {
  const path = resolve('reference/archer-tower/defenders-source.json');
  const raw = readFileSync(path, 'utf8');
  expect(JSON.parse(meshes.transform(raw, path)!.code)).toStrictEqual({
    animations: JSON.parse(raw).animations,
  });
  expect(meshes.transform(raw, '/reference/other/defenders-source.json')).toBeNull();
});
