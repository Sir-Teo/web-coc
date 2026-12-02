import { chromium, webkit, expect } from '@playwright/test';
import { createServer, preview } from 'vite';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';

// This verifies shipping asset delivery; the live browser suite checks presentation.
const native = JSON.parse(await fs.readFile('reference/cannon/native.json', 'utf8'));
await fs.mkdir('output/playtest', { recursive: true });
// The release pages the live Cannon graph by level and encodes its source PNGs as WebP.
const modules = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
let graph;
try {
  ({ default: graph } = await modules.ssrLoadModule('/reference/cannon/runtime.json'));
} finally {
  await modules.close();
}
const modes = JSON.parse(await fs.readFile('reference/hud/cannon-modes.json', 'utf8'));
const modeFaces = Object.values(modes.faces);
const previewArt = [
  { path: 'assets/hud-native/info-cannons.webp', width: 1540, height: 1128 },
  { path: 'assets/hud-native/info-barbarian.webp', width: 2090, height: 77 },
  { path: 'assets/hud-native/info-tombstone.webp', width: 61, height: 42 },
];
const assets = [
  ...modeFaces,
  ...previewArt,
  ...Object.values(graph.textures),
  ...Object.values(native.previews),
  ...Object.values(native.icons),
  ...Object.values(native.sounds),
  { path: 'assets/payback/cannon-idle.webp' },
  { path: 'assets/payback/cannon-rubble.webp' },
].map(({ path }) => '/' + path.replace(/\.png$/, '.webp'));
const expectedHashes = new Map(
  await Promise.all(
    assets.map(async (path) => [
      path,
      createHash('sha256')
        .update(await fs.readFile(`dist${path}`))
        .digest('hex'),
    ]),
  ),
);
for (const face of modeFaces)
  expect(expectedHashes.get('/' + face.path)).toBe(face.sha256);
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, strictPort: true },
  logLevel: 'warn',
});
const report = {};
try {
  const url = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const [name, engine] of [
    ['chromium', chromium],
    ['webkit', webkit],
  ]) {
    const browser = await engine.launch({
      headless: true,
      ...(name === 'chromium' && process.platform === 'darwin'
        ? { args: ['--use-angle=metal'] }
        : {}),
    });
    try {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      const page = await context.newPage(),
        errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(response.url());
      });
      await page.goto(url + '/?lazyart');
      await page.locator('[data-action="skip-tutorial"]').click();
      await page.locator('#loading').waitFor({ state: 'detached' });
      // Warm assets through the active release worker before exercising its offline cache.
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller)
          await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
      });
      expect(await page.evaluate(() => window.__game)).toBeUndefined();
      const decode = () =>
        page.evaluate(async (paths) => {
          const audio = new AudioContext();
          try {
            return await Promise.all(
              paths.map(async (path) => {
                const response = await fetch(path);
                if (!response.ok) throw Error(`Missing source asset: ${path}`);
                const bytes = await response.arrayBuffer();
                const byteLength = bytes.byteLength;
                const sha256 = Array.from(
                  new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
                  (value) => value.toString(16).padStart(2, '0'),
                ).join('');
                if (path.endsWith('.ogg')) {
                  const buffer = await audio.decodeAudioData(bytes);
                  return {
                    path,
                    bytes: byteLength,
                    sha256,
                    seconds: buffer.duration,
                    channels: buffer.numberOfChannels,
                  };
                }
                const image = new Image();
                image.src = path;
                await image.decode();
                return {
                  path,
                  bytes: bytes.byteLength,
                  sha256,
                  width: image.naturalWidth,
                  height: image.naturalHeight,
                };
              }),
            );
          } finally {
            await audio.close();
          }
        }, assets);
      const online = await decode();
      expect(online).toHaveLength(Object.keys(graph.textures).length + 49 + modeFaces.length + previewArt.length);
      for (const face of modeFaces)
        expect(online.find(asset => asset.path === '/' + face.path)).toMatchObject({
          width: modes.faceSize[0], height: modes.faceSize[1], sha256: face.sha256,
        });
      for (const { path, width, height } of previewArt)
        expect(online.find(asset => asset.path === '/' + path)).toMatchObject({ width, height });
      expect(online.filter((v) => v.seconds !== undefined)).toHaveLength(5);
      for (const value of online) {
        expect(value.sha256).toBe(expectedHashes.get(value.path));
        if (value.seconds !== undefined) expect(value.seconds).toBeGreaterThan(0.1);
        else {
          expect(value.width).toBeGreaterThan(0);
          expect(value.height).toBeGreaterThan(0);
        }
      }
      expect(online.find((v) => v.path.endsWith('/level-21.webp'))).toMatchObject({
        width: 410,
        height: 346,
      });
      expect(online.find(v => v.path.endsWith('/cannon-idle.webp'))).toMatchObject({ width: 410, height: 346 });
      expect(online.find(v => v.path.endsWith('/cannon-rubble.webp'))).toMatchObject({ width: 1000, height: 148 });
      let offline = false;
      if (name === 'chromium') {
        await context.setOffline(true);
        await page.reload();
        await expect(page.locator('.shop-btn')).toBeVisible();
        expect(await decode()).toEqual(online);
        offline = true;
      }
      expect(errors).toEqual([]);
      report[name] = { errors, dpr: 2, online, offline, scope: 'source-asset-delivery' };
    } finally {
      await browser.close();
    }
  }
  await fs.writeFile(
    'output/playtest/native-cannon-live-assets-report.json',
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
} finally {
  await server.close();
}
