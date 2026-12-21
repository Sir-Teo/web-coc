import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';
import { phaserFlag } from '../scripts/vite-phaser-engine.mjs';

/**
 * Production bundles scripts/phaser-engine.cjs instead of all of Phaser, while development and
 * the browser specs run the full package. These checks catch a feature that would work in
 * development and be undefined once deployed.
 */
const engine = readFileSync('scripts/phaser-engine.cjs', 'utf8');
const sources = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.ts'))
  .map((file) => readFileSync(path.join('src', file), 'utf8'));
const modules = [...engine.matchAll(/require\('\.\.\/(node_modules\/phaser\/src\/[^']+)'\)/g)].map(
  (match) => match[1],
);

/** `{ A: { B: require(..) }, ...require(..) }` as the set of dotted names the engine publishes. */
function published() {
  const names = new Set<string>();
  const stack: string[] = [];
  const body = engine.slice(engine.indexOf('const Phaser = {'), engine.indexOf('module.exports'));
  for (const line of body.split('\n').slice(1)) {
    for (const [, name, open] of line.matchAll(/(\w+): (\{|require)/g)) {
      names.add([...stack, name].join('.'));
      if (open === '{') stack.push(name);
    }
    for (const _ of line.matchAll(/\}/g)) stack.pop();
  }
  return names;
}

it('publishes every Phaser class and namespace the game reads at runtime', () => {
  const names = published();
  const constants = readFileSync('node_modules/phaser/src/const.js', 'utf8');
  const loader = readFileSync('node_modules/phaser/src/loader/const.js', 'utf8');
  const read = new Set<string>();
  for (const text of sources) {
    // The compiler erases types, so every reference left is a runtime read.
    const { outputText } = ts.transpileModule(text, {
      compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
    });
    for (const [, chain] of outputText.matchAll(/\bPhaser((?:\.[A-Za-z_]\w*)+)/g))
      read.add(chain.slice(1));
  }
  // Guards the scan itself: these are read in several modules.
  expect([...read]).toEqual(expect.arrayContaining(['Math.Vector2', 'Scenes.Events.SHUTDOWN']));
  const missing = [...read].filter((chain) => {
    const parts = chain.split('.');
    if (parts.length === 1) return !names.has(chain) && !constants.includes(`${chain}:`);
    if (parts[0] === 'Loader' && loader.includes(`${parts[1]}:`)) return false;
    // The deepest published prefix must be a module (its members come with it), never one of
    // the plain namespaces above, whose members are listed one by one.
    let depth = parts.length;
    while (depth && !names.has(parts.slice(0, depth).join('.'))) depth--;
    const prefix = parts.slice(0, depth).join('.');
    return !depth || (depth < parts.length && [...names].some((n) => n.startsWith(prefix + '.')));
  });
  expect(missing).toEqual([]);
});

it('registers every factory and loader the scene calls', () => {
  const registered = (method: string) => {
    const names = new Set<string>();
    for (const file of modules) {
      if (!existsSync(file + '.js')) continue; // a directory index registers nothing itself
      const text = readFileSync(file + '.js', 'utf8');
      for (const [, name] of text.matchAll(new RegExp(`${method}\\.register\\('(\\w+)'`, 'g')))
        names.add(name);
    }
    return names;
  };
  const called = (owner: string) =>
    new Set(
      sources.flatMap((text) =>
        [
          ...text.matchAll(new RegExp(`(?:scene|this|s)\\s*\\.${owner}\\s*\\.(\\w+)\\s*\\(`, 'g')),
        ].map((match) => match[1]),
      ),
    );
  const add = registered('GameObjectFactory');
  add.add('existing');
  expect([...called('add')].filter((name) => !add.has(name))).toEqual([]);
  const make = registered('GameObjectCreator');
  expect([...called('make')].filter((name) => !make.has(name))).toEqual([]);
  const load = registered('FileTypesManager');
  for (const name of ['on', 'once', 'off', 'start', 'isLoading']) load.add(name);
  expect([...called('load')].filter((name) => !load.has(name))).toEqual([]);
});

it('carries every plugin Phaser installs into a scene', () => {
  // Without a core plugin Phaser logs a warning and never starts.
  const seen = new Set<string>();
  const queue = modules.map((file) => path.resolve(file));
  const plugins = new Set<string>();
  while (queue.length) {
    const target = queue.pop()!;
    const file = [target, target + '.js', path.join(target, 'index.js')].find(
      (candidate) => candidate.endsWith('.js') && existsSync(candidate),
    );
    if (!file || seen.has(file)) continue;
    seen.add(file);
    const text = readFileSync(file, 'utf8');
    for (const [, name] of text.matchAll(/PluginCache\.register(?:Core)?\('(\w+)'/g))
      plugins.add(name);
    for (const [, id] of text.matchAll(/require\('(\.[^']+)'\)/g))
      queue.push(path.resolve(path.dirname(file), id));
  }
  const defaults = readFileSync('node_modules/phaser/src/plugins/DefaultPlugins.js', 'utf8');
  const names = (group: string) =>
    [...defaults.match(new RegExp(`${group}: \\[([^\\]]*)`))![1].matchAll(/'(\w+)'/g)].map(
      (m) => m[1],
    );
  const wanted = [...names('CoreScene'), ...names('DefaultScene')];
  expect(wanted).toContain('EventEmitter');
  // Dynamic lights are never used; Phaser skips an absent optional plugin.
  expect(wanted.filter((name) => !plugins.has(name) && name !== 'LightsPlugin')).toEqual([]);
});

it('keeps canvas painting only for Graphics.generateTexture', () => {
  const graphics = 'node_modules/phaser/src/gameobjects/graphics/GraphicsRender.js';
  expect(phaserFlag('CANVAS_RENDERER', graphics)).toBe(true);
  expect(phaserFlag('CANVAS_RENDERER', 'node_modules/phaser/src/core/CreateRenderer.js')).toBe(
    false,
  );
  expect(phaserFlag('WEBGL_RENDERER', graphics)).toBe(true);
  expect(phaserFlag('FEATURE_SOUND', graphics)).toBe(false);
});
