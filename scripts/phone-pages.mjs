/**
 * Smaller troop pages for phones.
 *
 * A troop's page keeps enough texels for a large desktop camera. A phone opens at 0.6–0.7 CSS
 * pixels per world pixel and draws at most two canvas pixels per CSS pixel, so it samples these
 * pages below their resolution while paying for all of it: a 4096×4096 page is 64 MiB of texture
 * memory. This writes a copy at three quarters of the size, 56% of the memory, for each large
 * page a phone shrinks at that zoom, and names it in the pack:
 *
 *   "0": { "path": "…/chr_yeti-2.webp", "phone": "…/chr_yeti-2.phone.webp", … }
 *
 * Texture coordinates are fractions of the page, so nothing else in the pack changes. A page
 * whose texels are already stretched on screen (the Golem's body) keeps its one size.
 *
 * Runs on dist after webp-dist.mjs, whose cache it shares, and before build-sw.mjs.
 *
 *   node scripts/phone-pages.mjs [distDir]
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { createWebpCache } from './webp-cache.mjs';

const { pixelsPerSourceUnit } = JSON.parse(
  await fs.readFile(new URL('../src/game/world-scale.json', import.meta.url), 'utf8'),
);
const SCALE = 0.75;
/** Below this the second file is not worth deploying. */
const MIN_BYTES = 4 << 20;
/**
 * Texels per world pixel a page needs. The opening view of a 390 to 430 pixel wide phone draws
 * 1.2 to 1.33 canvas pixels per world pixel, so a page at this density has texels to spare.
 */
const MIN_DENSITY = 1.35;
/** Lossless copies of resampled art are nearly as large as the full pages; alpha stays exact. */
const WEBP = { quality: 92, alphaQuality: 100, smartSubsample: true, effort: 5 };

const multiply = (a, b) => [
  a[0] * b[0] + a[1] * b[3],
  a[0] * b[1] + a[1] * b[4],
  a[3] * b[0] + a[4] * b[3],
  a[3] * b[1] + a[4] * b[4],
];
/** The rotation and scale of a retained matrix, laid out for `multiply`. */
const linear = (m) => [m[0], m[1], 0, m[3], m[4], 0];

/**
 * Median texels per world pixel of each page a pack draws, weighted by texels: smooth glows are
 * authored small and stretched, but cover too few texels to hide a detailed body.
 */
export function pageDensities(pack) {
  const samples = new Map();
  for (const level of pack.levels)
    for (const state of Object.values(level.states)) {
      const graph = pack.scenes[state.scene];
      if (!graph) continue;
      const scale = state.scale * pixelsPerSourceUnit;
      const draw = (id, matrix, depth) => {
        const [a, b, c, d] = matrix;
        for (const [texture, v] of graph.shapes[id] ?? []) {
          const page = graph.textures[texture];
          if (!page) continue;
          for (let i = 0; i + 11 < v.length; i += 12) {
            const cross = (x, y) =>
              Math.abs(
                (v[i + 4 + x] - v[i + x]) * (v[i + 8 + y] - v[i + y]) -
                  (v[i + 8 + x] - v[i + x]) * (v[i + 4 + y] - v[i + y]),
              );
            const drawn = cross(0, 1) * Math.abs(a * d - b * c);
            const texels = cross(2, 3) * page.width * page.height;
            if (drawn < 1e-6 || texels < 1e-3) continue;
            if (!samples.has(page.path)) samples.set(page.path, []);
            samples.get(page.path).push([Math.sqrt(texels / drawn), texels]);
          }
        }
        const clip = graph.clips[id];
        if (!clip || depth > 32) return;
        for (const [slot, transform] of clip.frames[clip.timeline[0]]) {
          const next = multiply(linear([a, b, 0, c, d, 0]), linear(graph.matrices[transform]));
          draw(clip.children[slot], next, depth + 1);
        }
      };
      for (const name of state.exports) draw(graph.exports[name], [scale, 0, 0, scale], 0);
    }
  const medians = new Map();
  for (const [page, rows] of samples) {
    rows.sort((x, y) => x[0] - y[0]);
    let left = rows.reduce((sum, row) => sum + row[1], 0) / 2;
    medians.set(page, rows.find((row) => (left -= row[1]) <= 0)[0]);
  }
  return medians;
}

/** The pages of a pack that a phone shrinks and that are large enough to matter. */
export function phonePages(pack) {
  const densities = pageDensities(pack);
  return Object.values(pack.scenes)
    .flatMap((graph) => Object.values(graph.textures))
    .filter(
      (page) =>
        page.width * page.height * 4 >= MIN_BYTES && (densities.get(page.path) ?? 0) >= MIN_DENSITY,
    );
}

async function main(dist) {
  const cached = createWebpCache(path.resolve('node_modules/.cache/webp-dist'));
  const troops = path.join(dist, 'assets/troops-native');
  const packs = (await fs.readdir(troops, { recursive: true }))
    .filter((file) => path.basename(file) === 'graph.json')
    .map((file) => path.join(troops, file));
  /** Shared pages are written once. */
  const jobs = new Map();
  let bytes = 0,
    saved = 0;
  for (const file of packs) {
    const pack = JSON.parse(await fs.readFile(file, 'utf8'));
    const pages = phonePages(pack);
    if (!pages.length) continue;
    for (const page of pages) {
      page.phone = page.path.replace(/\.webp$/, '.phone.webp');
      jobs.set(page.path, page);
    }
    await fs.writeFile(file, JSON.stringify(pack));
  }
  const queue = [...jobs.values()];
  await Promise.all(
    Array.from({ length: Math.min(availableParallelism(), 4) }, async () => {
      for (let page = queue.pop(); page; page = queue.pop()) {
        const source = await fs.readFile(path.join(dist, page.path));
        const hash = createHash('sha1')
          .update(JSON.stringify(['phone', SCALE, WEBP]))
          .update(source)
          .digest('hex');
        const small = await cached(hash, () =>
          // A linear kernel stays within the two-texel border around each packed shape.
          sharp(source)
            .resize(Math.round(page.width * SCALE), Math.round(page.height * SCALE), {
              fit: 'fill',
              kernel: 'linear',
            })
            .webp(WEBP)
            .toBuffer(),
        );
        await fs.writeFile(path.join(dist, page.phone), small);
        bytes += small.length;
        saved += source.length - small.length;
      }
    }),
  );
  console.log(
    `Phone pages: ${jobs.size} troop pages at ${SCALE * 100}% (${(bytes / 1e6).toFixed(1)} MB, ` +
      `${(saved / 1e6).toFixed(1)} MB less for a phone to download)`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(path.resolve(process.argv[2] ?? 'dist'));
