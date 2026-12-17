import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, it } from 'vitest';

it('pins every version 19 HUD file to its extracted bytes, including nested portraits', () => {
  const base = 'assets/hud-native/v19';
  const hashes = new Map<string, string>();
  function visit(value: unknown) {
    if (!value || typeof value !== 'object') return;
    const { path, sha256 } = value as { path?: unknown; sha256?: unknown };
    if (typeof path === 'string' && path.startsWith(base + '/') && typeof sha256 === 'string') {
      if (hashes.has(path)) expect(sha256, path).toBe(hashes.get(path));
      hashes.set(path, sha256);
    }
    for (const field of Object.values(value)) visit(field);
  }

  for (const name of readdirSync('reference', { recursive: true, encoding: 'utf8' })) {
    if (!name.endsWith('.json')) continue;
    const data = readFileSync(join('reference', name));
    if (data.includes(base)) visit(JSON.parse(data.toString()));
  }
  const files = readdirSync(join('public', base), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative('public', join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
  expect(files.sort()).toEqual([...hashes.keys()].sort());
  for (const path of files) {
    const hash = createHash('sha256')
      .update(readFileSync(join('public', path)))
      .digest('hex');
    expect(hash, path).toBe(hashes.get(path));
  }
});
