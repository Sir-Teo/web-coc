// Assign an ordered list of field indices to each distinct row shape. Keep
// values verbatim, including empty strings, false flags and sparse overrides.
export function recordEncoder() {
  const keys = new Map();
  const indices = new Map();
  const shapes = [];
  function encode(row) {
    if (!row || typeof row !== 'object' || Array.isArray(row))
      throw Error('Expected a record in the source table');
    const shape = Object.keys(row).map((key) => {
      if (key === '__proto__') throw Error('Unsupported record field');
      if (!keys.has(key)) keys.set(key, keys.size);
      return keys.get(key);
    });
    const signature = shape.join(',');
    if (!indices.has(signature)) {
      indices.set(signature, shapes.length);
      shapes.push(shape);
    }
    return [indices.get(signature), ...Object.values(row)];
  }
  return { encode, dictionary: () => ({ fields: [...keys.keys()], shapes }) };
}
