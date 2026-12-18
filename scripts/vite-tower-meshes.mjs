// Group bytes of equal significance so gzip can compress repeated high bytes.
function planes(data, width) {
  const out = Buffer.alloc(data.length);
  const count = data.length / width;
  for (let i = 0; i < data.length; i++) out[(i % width) * count + Math.floor(i / width)] = data[i];
  return out.toString('base64');
}

function words(values, signed = false) {
  const data = Buffer.alloc(values.length * 2);
  values.forEach((value, i) => {
    if (!Number.isSafeInteger(value)) throw new Error('Invalid mesh word');
    if (signed) data.writeInt16LE(value, 2 * i);
    else data.writeUInt16LE(value, 2 * i);
  });
  return planes(data, 2);
}

function pack(shapes) {
  const header = [],
    xy = [],
    uv = [];
  const dictionary = new Map();
  for (const [id, commands] of Object.entries(shapes)) {
    if (String(Number(id)) !== id) throw new Error('Invalid shape id');
    header.push(Number(id), commands.length);
    for (const [texture, vertices] of commands) {
      if (vertices.length % 4) throw new Error('Incomplete mesh vertex');
      header.push(texture, vertices.length / 2);
      for (let i = 0; i < vertices.length; i++) {
        const value = vertices[i];
        if (!Number.isFinite(value)) throw new Error('Invalid mesh coordinate');
        if (i % 4 < 2) {
          const twips = Math.round(value * 20);
          if (!Object.is(Math.fround(twips / 20), value)) throw new Error('Lossy mesh coordinate');
          xy.push(twips);
        } else {
          // Atlas repacking creates fractional UVs. Keep their exact double values.
          if (!dictionary.has(value)) dictionary.set(value, dictionary.size);
          uv.push(dictionary.get(value));
        }
      }
    }
  }
  const values = Buffer.alloc(dictionary.size * 8);
  dictionary.forEach((index, value) => values.writeDoubleLE(value, index * 8));
  return { header: words(header), xy: words(xy, true), uv: words(uv), values: planes(values, 8) };
}

// Run after nativePages so it still sees the original commands and can remap UVs.
export function towerMeshes() {
  return {
    name: 'tower-meshes',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (id.endsWith('/reference/archer-tower/defenders-source.json'))
        return { code: JSON.stringify({ animations: JSON.parse(code).animations }), map: null };
      if (
        !/\/reference\/(?:cannon\/runtime|archer-tower\/(?:buildings-runtime|defenders-runtime))\.json$/.test(
          id,
        )
      )
        return null;
      const { shapes, ...graph } = JSON.parse(code);
      return { code: JSON.stringify({ ...graph, shapeTable: pack(shapes) }), map: null };
    },
  };
}
