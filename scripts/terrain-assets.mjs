/**
 * Encodes the village terrain. AVIF is half the size of WebP at the same measured error, and the
 * terrain is the largest image a first visit waits for; WebP serves browsers without AVIF.
 *
 *   node scripts/terrain-assets.mjs           # write both
 *   node scripts/terrain-assets.mjs --check   # verify the committed files
 */
import sharp from 'sharp';
import fs from 'node:fs/promises';

const source = 'art/source/terrain-field-v4.png';
const output = 'public/assets/environment/terrain-field-v4';
/** Peak signal-to-noise ratio against the source, in dB, that both files reach. */
const MIN_QUALITY = 34.5;

const webp = await sharp(source).webp({ quality: 90 }).toBuffer();
const pixels = (input) => sharp(input).removeAlpha().raw().toBuffer();
async function quality(file) {
  const [a, b] = await Promise.all([pixels(source), pixels(file)]);
  if (a.length !== b.length) return 0;
  let error = 0;
  for (let i = 0; i < a.length; i++) error += (a[i] - b[i]) ** 2;
  return 10 * Math.log10(255 ** 2 / (error / a.length));
}

if (process.argv.includes('--check')) {
  // The AVIF encoder's bytes can differ between processors, so its picture is compared.
  const stale =
    !webp.equals(await fs.readFile(`${output}.webp`)) ||
    (await quality(`${output}.avif`)) < MIN_QUALITY;
  if (stale) throw new Error('Terrain asset is stale. Run node scripts/terrain-assets.mjs.');
  console.log('Village field terrain matches its source.');
} else {
  await fs.writeFile(`${output}.webp`, webp);
  await fs.writeFile(
    `${output}.avif`,
    await sharp(source).avif({ quality: 66, effort: 6 }).toBuffer(),
  );
  console.log('Village field terrain prepared.');
}
