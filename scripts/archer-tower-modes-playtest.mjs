import { chromium, webkit, expect } from '@playwright/test';
import { createServer, preview } from 'vite';
import { mkdir } from 'node:fs/promises';

const useWebKit = process.argv.includes('--webkit');
const record = process.argv.includes('--record');
const engine = useWebKit ? 'webkit' : 'chromium';
const modules = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, logLevel: 'error' });
const { initialSave, makeBuilding } = await modules.ssrLoadModule('/src/game/model.ts');
const { archerTowerInfoArt } = await modules.ssrLoadModule('/src/ui/archer-tower-demonstration.ts');
const save = initialSave();
save.tutorial = true;
save.openingLine = 3;
save.obstacles = [];
save.settings.reducedMotion = false;
save.gold = 1800000;
save.buildings = [makeBuilding(1, 'townhall', 20, 18, 14), makeBuilding(2, 'builder', 16, 20),
  makeBuilding(3, 'archertower', 22, 25, 11), makeBuilding(4, 'goldstorage', 26, 25, 14),
  makeBuilding(5, 'elixirstorage', 26, 20, 14), makeBuilding(6, 'builder', 18, 15)];
save.buildings[2].geared = true;
save.nextId = 7;
const { validateSave } = await modules.ssrLoadModule('/src/game/save.ts');
expect(validateSave(save)).toBe(true);
const offlinePaths = archerTowerInfoArt(save.buildings).concat(['long', 'fast'].map(mode => '/assets/hud-native/archer-tower-mode-' + mode + '.webp'));
await modules.close();
await mkdir('output/playtest', { recursive: true });

let offline = false;
const server = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: useWebKit ? 4345 : 4344, strictPort: true },
  plugins: [{ name: 'origin-outage', configurePreviewServer(app) {
    app.middlewares.use((_req, res, next) => offline ? res.destroy() : next());
  } }],
});
const browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : { executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
try {
  for (const [width, height] of [[852, 393], [390, 844], [568, 320], [956, 440]]) {
    if (record && width !== 852) continue;
    const movie = record;
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true,
      ...(movie ? { recordVideo: { dir: 'output/playtest/archer-tower-film', size: { width, height } } } : {}) });
    const recordingStarted = performance.now();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(state => {
      if (!localStorage.getItem('crown-clan-save-v1')) {
        state.lastTick = Date.now();
        localStorage.setItem('crown-clan-save-v1', JSON.stringify(state));
      }
    }, save);
    const prefix = `output/playtest/archer-tower-modes-${engine}-${width}-`;
    const shot = async (name, surface = page) => {
      if (!movie) await surface.screenshot({ path: prefix + name + '.png', scale: 'css' });
    };
    const select = async () => {
      await page.keyboard.press('b');
      await page.locator('[data-action="select-building:3"]').tap();
      await expect(page.getByRole('region', { name: 'Selected Archer Tower' })).toBeVisible();
    };
    await page.goto(server.resolvedUrls.local[0] + '?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 90000 });
    await select();
    if (width === 852) {
      await expect.poll(() => page.evaluate(async paths => !!navigator.serviceWorker.controller &&
        (await Promise.all(paths.map(async path => (await caches.match(path))?.ok))).every(Boolean), offlinePaths),
      { timeout: 90000 }).toBe(true);
      offline = true;
      if (!useWebKit) await context.setOffline(true);
    }
    const selectedAt = (performance.now() - recordingStarted) / 1000;
    for (const fast of [true, false]) {
      const mode = fast ? 'fast' : 'long';
      const toggle = page.getByRole('button', { name: fast ? 'Fast Attack mode. Switch to Long Range' : 'Long Range mode. Switch to Fast Attack' });
      await expect(toggle).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      if (movie) await page.waitForTimeout(1000);
      await shot(mode);
      await shot(mode + '-button', toggle);
      await page.getByRole('button', { name: 'Info', exact: true }).tap();
      const dialog = page.getByRole('dialog', { name: 'Archer Tower Level 11' });
      await expect(dialog.locator('.ci-tiles')).toContainText(fast ? '8 Tiles' : '10 Tiles');
      await expect(dialog.locator('.at-platform').first()).toHaveCSS('background-image', new RegExp('11-' + mode));
      // Sample the actual CSS timeline just after deployment to compare the same moment on both engines.
      if (movie) await page.waitForTimeout(fast ? 5900 : 4900);
      else await page.evaluate(time => {
        for (const anim of document.querySelector('.at-field').getAnimations({ subtree: true })) {
          anim.pause();
          anim.currentTime = time;
        }
      }, fast ? 5900 : 4900);
      await shot(mode + '-info', dialog);
      await dialog.getByRole('button', { name: 'Archer Tower details' }).tap();
      await expect(dialog.getByRole('row', { name: /Attack speed/ })).toContainText(fast ? '0.25s' : '0.5s');
      if (movie) await page.waitForTimeout(900);
      await dialog.getByRole('button', { name: 'Close dialog' }).tap();
      if (fast) {
        await toggle.tap();
        await expect(page.getByRole('button', { name: 'Long Range mode. Switch to Fast Attack' })).toBeFocused();
      }
    }
    if (width === 852) {
      const decoded = await page.evaluate(async paths => Promise.all(paths.map(async path => {
        const img = new Image(); img.src = path; await img.decode(); return img.naturalWidth > 0;
      })), offlinePaths);
      expect(decoded.every(Boolean)).toBe(true);
      console.log(engine, 'first Info open, both modes and next-tier art decoded offline', decoded.length);
      offline = false;
      if (!useWebKit) await context.setOffline(false);
    }
    const finishedAt = (performance.now() - recordingStarted) / 1000;
    await page.reload();
    await expect(page.locator('#loading')).toBeHidden({ timeout: 90000 });
    await select();
    await expect(page.getByRole('button', { name: 'Long Range mode. Switch to Fast Attack' })).toBeVisible();
    expect(errors).toEqual([]);
    console.log(engine, width, height, 'passed selection, targeting stats, Info, switch and reload');
    await context.close();
    if (movie) console.log('Recording', JSON.stringify({ path: await page.video().path(), selectedAt, finishedAt }));
  }
} finally {
  await browser.close();
  await server.close();
}
