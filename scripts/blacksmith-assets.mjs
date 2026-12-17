import sharp from 'sharp';
import fs from 'node:fs/promises';

const check = process.argv.includes('--check');
const root = 'art/source/blacksmith-v1';
async function emit(path, bytes) {
  if (check) {
    if (!bytes.equals(await fs.readFile(path))) throw Error(`${path} differs from source`);
  } else {
    await fs.mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true });
    await fs.writeFile(path, bytes);
  }
  console.log(`${check ? 'Verified' : 'Built'} ${path}: ${bytes.length} bytes`);
}
// Keep the building's generated alpha, registered to the scene's 88% ground origin.
const building = await sharp(`${root}/building.png`)
  .trim()
  .resize({ width: 430, height: 440, fit: 'inside' })
  .png()
  .toBuffer();
const meta = await sharp(building).metadata();
await emit(
  'public/assets/buildings/blacksmith.webp',
  await sharp({ create: { width: 512, height: 512, channels: 4, background: '#00000000' } })
    .composite([
      { input: building, left: Math.round((512 - meta.width) / 2), top: 451 - meta.height },
    ])
    .webp({ lossless: true })
    .toBuffer(),
);
