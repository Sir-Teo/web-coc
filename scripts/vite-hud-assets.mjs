import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The digest belongs to the extracted file. Production converts PNGs to WebP,
 * and the service worker hashes the resulting bytes separately. Verify the source
 * before dropping its audit fields from the client bundle. Audio uses its own
 * integrity checks at playback and never passes through this transform.
 */
export function hudAssets() {
  let publicDir;
  return {
    name: 'hud-asset-integrity',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    transform(code, id) {
      if (!/\/reference\/.*\.json$/.test(id)) return;
      // Some panels keep their HUD images beside their gameplay tables.
      if (!id.includes('/reference/hud/') && !code.includes('assets/hud-native/')) return;
      const data = JSON.parse(code, (_, asset) => {
        if (
          typeof asset?.path === 'string' &&
          /^assets\/hud-native\/(?:[\w-]+\/)*[\w-]+\.(?:png|webp)$/.test(asset.path) &&
          Object.hasOwn(asset, 'sha256')
        ) {
          const actual = createHash('sha256')
            .update(readFileSync(join(publicDir, asset.path)))
            .digest('hex');
          if (actual !== asset.sha256) throw Error(`HUD checksum mismatch: ${asset.path}`);
          delete asset.sha256;
          delete asset.sourceSha256;
          delete asset.rgbaSha256;
          // Keep bounds, tracks, atlas cells and other layout data. Only these
          // identifiers describe how the importer rendered the finished image.
          const source = asset.source;
          if (source && typeof source === 'object' && !Array.isArray(source)) {
            for (const key of ['clip', 'layer', 'layers', 'frame']) delete source[key];
            if (!Object.keys(source).length) delete asset.source;
          }
        }
        return asset;
      });
      return { code: JSON.stringify(data), map: null };
    },
  };
}
