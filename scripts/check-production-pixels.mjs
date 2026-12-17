/** Compare shipped textures to their PNGs after npm run build. */
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Compare a single pair at a time. Avoid retaining large decoded sheets in libvips.
sharp.cache(false);
sharp.concurrency(1);
const decode = (file) =>
  sharp(file).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });

const files = (await readdir('public/assets', { recursive: true }))
  .filter((file) => file.endsWith('.png'))
  .sort();
if (!files.length) throw new Error('No source PNGs found');
let failures = 0;
for (const file of files) {
  try {
    const source = await decode(path.join('public/assets', file));
    const built = await decode(path.join('dist/assets', file.slice(0, -4) + '.webp'));
    if (
      source.info.width !== built.info.width ||
      source.info.height !== built.info.height ||
      !source.data.equals(built.data)
    )
      throw new Error('Dimensions or decoded RGBA pixels changed');
  } catch (error) {
    console.error(file, error.message);
    failures++;
  }
}
console.log(
  `${files.length - failures} of ${files.length} production textures match their source pixels.`,
);
if (failures) process.exitCode = 1;
