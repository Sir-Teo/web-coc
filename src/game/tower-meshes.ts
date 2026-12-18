import type { NativeMeshGraph } from './native-mesh';

type ShapeTable = { header: string; xy: string; uv: string; values: string };
type Shapes = NativeMeshGraph['shapes'];

function word(bytes: string, i: number) {
  return bytes.charCodeAt(i) | (bytes.charCodeAt(i + bytes.length / 2) << 8);
}

function coordinate(bytes: string, i: number) {
  const twips = (word(bytes, i) << 16) >> 16;
  return Math.fround(twips / 20);
}

function decode(table: ShapeTable): Shapes {
  const header = atob(table.header);
  const xy = atob(table.xy);
  const uv = atob(table.uv);
  const bytes = atob(table.values);
  const values = new DataView(new ArrayBuffer(bytes.length));
  const size = bytes.length / 8;
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < size; i++) values.setUint8(i * 8 + j, bytes.charCodeAt(j * size + i));

  const shapes: Shapes = {};
  // Header stores shape id, command count, then texture and XY component count per command.
  let offset = 0;
  for (let h = 0; h < header.length / 2;) {
    const id = word(header, h++);
    const count = word(header, h++);
    const start = h;
    const from = offset;
    for (let j = 0; j < count; j++, h += 2) offset += word(header, h + 1);
    // Only materialize facings used in this session. Cache the same arrays for the renderer.
    Object.defineProperty(shapes, id, {
      enumerable: true,
      configurable: true,
      get() {
        const commands: Shapes[string] = [];
        let k = from;
        for (let p = start; p < start + count * 2; p += 2) {
          const vertices = new Array<number>(word(header, p + 1) * 2);
          for (let a = 0; a < vertices.length; a += 4, k += 2) {
            vertices[a] = coordinate(xy, k);
            vertices[a + 1] = coordinate(xy, k + 1);
            vertices[a + 2] = values.getFloat64(word(uv, k) * 8, true);
            vertices[a + 3] = values.getFloat64(word(uv, k + 1) * 8, true);
          }
          commands.push([word(header, p), vertices]);
        }
        Object.defineProperty(shapes, id, { value: commands, writable: true });
        return commands;
      },
    });
  }
  return shapes;
}

export function readTowerGraph(raw: unknown): NativeMeshGraph {
  const graph = raw as NativeMeshGraph & { shapeTable?: ShapeTable };
  if (!graph.shapeTable) return graph;
  const { shapeTable, ...rest } = graph;
  let shapes: Shapes | undefined;
  return {
    ...rest,
    get shapes() {
      return (shapes ??= decode(shapeTable));
    },
  };
}
