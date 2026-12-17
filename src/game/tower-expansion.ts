import type { NativeMeshGraph } from './native-mesh';

type TowerGraph = NativeMeshGraph & { levels?: Record<string, string>[] };
type Expansion = {
  levels: { level: number; refs: Record<string, { export: string }> }[];
  scenes: { buildings: NativeMeshGraph };
};

/** Join two releases once, when the corresponding art family loads. Display IDs,
 * texture indices and transform tables are local to the source file. Never
 * rewrite the modules themselves, since a scene restart can reuse both. */
export function withTowerLevel<T extends TowerGraph>(base: T, addition: unknown): T {
  const { levels: [level], scenes: { buildings: extra } } = addition as Expansion;
  const node = 1 + Math.max(...Object.keys(base.clips).map(Number), ...Object.keys(base.shapes).map(Number));
  const page = 1 + Math.max(...Object.keys(base.textures).map(Number));
  const shapes = { ...base.shapes }, clips = { ...base.clips };
  const textures = { ...base.textures }, exports = { ...base.exports };
  for (const [id, texture] of Object.entries(extra.textures)) textures[page + Number(id)] = texture;
  for (const [id, commands] of Object.entries(extra.shapes))
    shapes[node + Number(id)] = commands.map(([index, vertices]) => [page + index, vertices]);
  for (const [id, clip] of Object.entries(extra.clips)) {
    clips[node + Number(id)] = {
      ...clip,
      children: clip.children.map((child) => node + child),
      frames: clip.frames.map((frame) => frame.map(([slot, transform, tint]) =>
        [slot, base.matrices.length + transform, base.colors.length + tint])),
    };
  }
  for (const [name, id] of Object.entries(extra.exports))
    exports[name] ??= node + id;
  const graph = {
    ...base, exports, textures, shapes, clips,
    matrices: base.matrices.concat(extra.matrices),
    colors: base.colors.concat(extra.colors),
  };
  if (base.levels) {
    if (level.level !== base.levels.length + 1) throw Error('Nonconsecutive tower level');
    const refs = Object.fromEntries(Object.entries(level.refs).map(([key, ref]) => [key, ref.export]));
    graph.levels = [...base.levels, { ...base.levels.at(-1), ...refs }];
  }
  return graph;
}
