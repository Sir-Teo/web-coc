import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ENGINE = fileURLToPath(new URL('./phaser-engine.cjs', import.meta.url));
const SOURCE = /\/node_modules\/phaser\/src\/.*\.js$/;
/** Phaser guards optional features with `typeof FLAG`, which its own builds define this way. */
const FLAG =
  /typeof (CANVAS_RENDERER|WEBGL_RENDERER|WEBGL_DEBUG|FEATURE_SOUND|PLUGIN_CAMERA3D|PLUGIN_FBINSTANT)\b/g;

/** Resolves one feature flag for one Phaser source file. */
export function phaserFlag(flag, id) {
  if (flag === 'WEBGL_RENDERER') return true;
  // `Graphics.generateTexture` paints through the Canvas code even in a WebGL game.
  if (flag === 'CANVAS_RENDERER') return id.includes('/gameobjects/graphics/');
  return false;
}

/**
 * Production builds take Phaser from scripts/phaser-engine.cjs, which lists only what the game
 * uses. Development keeps the published bundle: Vite pre-bundles it once and starts faster.
 */
export function phaserEngine() {
  return {
    name: 'phaser-engine',
    apply: 'build',
    enforce: 'pre',
    resolveId(id) {
      if (id === 'phaser') return ENGINE;
    },
    transform(code, id) {
      const file = id.split(path.sep).join('/');
      if (!SOURCE.test(file) || !code.includes('typeof ')) return;
      const next = code.replace(FLAG, (_, flag) => String(phaserFlag(flag, file)));
      return next === code ? undefined : { code: next, map: null };
    },
  };
}
