import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import fast from '../reference/archer-tower/fast-portraits.json';
import modes from '../reference/hud/archer-tower-modes.json';
import portraits from '../reference/archer-tower/portraits.json';
import definitions from '../reference/archer-tower/native.json';
import { archerTowerPortrait } from '../src/ui/archer-tower-portrait';
import { archerTowerComposition } from '../src/game/archer-tower-art';
import { nativeVertices } from '../src/game/native-mesh';

it('binds every portrait to original source graphics and the live rooftop composition', async () => {
  for (const [name, hash] of Object.entries(portraits.sourceSha256))
    expect(
      createHash('sha256')
        .update(readFileSync(`reference/archer-tower/${name}`))
        .digest('hex'),
    ).toBe(hash);
  expect(portraits.portraits.map((p) => p.level)).toEqual(
    Array.from({ length: 21 }, (_, i) => i + 1),
  );
  expect(fast.portraits.map(p => p.level)).toEqual(Array.from({ length: 12 }, (_, i) => i + 10));
  for (const portrait of [...portraits.portraits, ...fast.portraits]) {
    const lowered = fast.portraits.includes(portrait);
    const row = definitions.levels[portrait.level - 1];
    expect(portrait.bodyExport).toBe(lowered ? row.AlternateExportName : row.ExportName);
    expect(portrait.baseExport).toBe(row.ExportNameBase);
    expect(portrait.residentRoot).toEqual([1, 0, 0, 0, 1, 60 - Number(lowered ? row.AltDefenderZ : row.DefenderZ) * 0.5]);
    const composition = archerTowerComposition(portrait.level, 'ready', 0, lowered);
    const pending = [...composition.body, ...composition.residents];
    const xs: number[] = [],
      ys: number[] = [];
    while (pending.length) {
      const pose = pending.pop()!;
      if ('group' in pose) {
        pending.push(...pose.group);
        continue;
      }
      const vertices = nativeVertices(pose);
      for (let i = 0; i < vertices.length; i += 4) {
        xs.push(vertices[i]);
        ys.push(vertices[i + 1]);
      }
    }
    expect(portrait.bounds).toEqual([
      Math.floor(Math.min(...xs)) - 2,
      Math.floor(Math.min(...ys)) - 2,
      Math.ceil(Math.max(...xs)) + 2,
      Math.ceil(Math.max(...ys)) + 2,
    ]);
    const { data, info } = await sharp(`public/${portrait.path}`)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([portrait.width, portrait.height]);
    expect(portrait.width).toBe((portrait.bounds[2] - portrait.bounds[0]) * 2);
    expect(portrait.height).toBe((portrait.bounds[3] - portrait.bounds[1]) * 2);
    expect(createHash('sha256').update(data).digest('hex')).toBe(portrait.rgbaSha256);
    expect(archerTowerPortrait(portrait.level, lowered)).toBe('/' + portrait.path);
  }
});
it('rejects missing tiers instead of substituting another tower portrait', () => {
  for (const level of [0, 22, 1.5, NaN]) expect(() => archerTowerPortrait(level)).toThrow();
});

it('uses the original English mode faces and source-length firing strips at every supported level', async () => {
  for (const face of Object.values(modes.faces)) {
    const data = readFileSync('public/' + face.path);
    expect(createHash('sha256').update(data).digest('hex')).toBe(face.sha256);
    const { width, height } = await sharp(data).metadata();
    expect([width, height]).toEqual(face.size);
  }
  for (const row of definitions.levels) {
    const level = Number(row.BuildingLevel);
    for (const mode of level >= 10 ? ['long', 'fast'] : ['long']) {
      const ms = Number(mode === 'fast' ? row.AltAttackSpeed : row.AttackSpeed);
      const { width, height } = await sharp(`public/assets/archer-tower-native/demo/${level}-${mode}.webp`).metadata();
      expect(height).toBe(220);
      expect(width).toBe(220 * Math.round(24 * ms / 1000));
    }
  }
});
