import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

it('never gives waitForFunction an async predicate, which it does not await', () => {
  const files = [
    ...readdirSync('tests/browser').map((file) => `tests/browser/${file}`),
    ...readdirSync('scripts').map((file) => `scripts/${file}`),
  ].filter((file) => /\.(ts|mjs)$/.test(file));
  const offenders = files.filter((file) =>
    /waitForFunction\(\s*async\b/.test(readFileSync(file, 'utf8')),
  );
  expect(offenders).toEqual([]);
});
