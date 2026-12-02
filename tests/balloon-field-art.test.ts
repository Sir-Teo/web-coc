import fs from 'node:fs';
import { expect, it } from 'vitest';
import { nativeScenePoses, type NativeMeshGraph } from '../src/game/native-mesh';
import { FIELD_ART_SCALE } from '../src/game/tile-projection';

it('every Balloon tier carries one registered ground shadow until its empty death frame', () => {
  const pack = JSON.parse(
    fs.readFileSync('public/assets/troops-native/balloon/graph.json', 'utf8'),
  );
  const g: NativeMeshGraph = pack.scenes.chr_balloon;
  const vertices = g.shapes[0][0][1];
  const checked = new Set<string>();
  expect(pack.levels).toHaveLength(13);
  for (const level of pack.levels) {
    for (const state of Object.values(level.states) as { exports: string[] }[]) {
      for (const name of state.exports) {
        if (checked.has(name)) continue;
        checked.add(name);
        const clip = g.clips[g.exports[name]];
        for (let frame = 0; frame < clip.timeline.length; frame++) {
          const scale = FIELD_ART_SCALE;
          const poses = nativeScenePoses(g, name, frame / clip.fps, {}, [scale, 0, 0, 0, scale, 0]);
          if (!poses.length) {
            expect(name).toContain('_die');
            expect(frame).toBe(clip.timeline.length - 1);
            continue;
          }
          const count = poses.filter((p) => 'vertices' in p && p.vertices === vertices).length;
          expect(count).toBe(1);
          const shadow = poses[0];
          expect('vertices' in shadow && shadow.vertices === vertices).toBe(true);
          expect('matrix' in shadow && shadow.matrix.slice(2, 3)).toEqual([0]);
          expect('matrix' in shadow && shadow.matrix[5]).toBe(0);
        }
      }
    }
  }
  expect(checked.size).toBe(33);
});
