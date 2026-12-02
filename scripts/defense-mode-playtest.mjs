import { chromium, webkit, expect } from '@playwright/test';
import { createServer, preview } from 'vite';
import { mkdir } from 'node:fs/promises';

const useWebKit = process.argv.includes('--webkit');
const record = process.argv.includes('--record');
const mortar = process.argv.includes('--mortar');
const kind = mortar ? 'mortar' : 'archertower';
const displayName = mortar ? 'Mortar' : 'Archer Tower';
const prefixName = mortar ? 'mortar' : 'archer-tower';
const level = mortar ? 8 : 11;
const modes = mortar ? [
  { id: 'burst', name: 'Burst', speed: '0.5s between shots', range: '4–11 Tiles', time: 1050, stage: '8-burst' },
  { id: 'normal', name: 'Normal', speed: '5s', range: '4–11 Tiles', time: 1050, stage: '8-equipped' },
] : [
  { id: 'fast', name: 'Fast Attack', speed: '0.25s', range: '8 Tiles', time: 5900, stage: '11-fast' },
  { id: 'long', name: 'Long Range', speed: '0.5s', range: '10 Tiles', time: 4900, stage: '11-long' },
];
const engine = useWebKit ? 'webkit' : 'chromium';
const modules = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, logLevel: 'error' });
const { initialSave, makeBuilding } = await modules.ssrLoadModule('/src/game/model.ts');
const infoArt = mortar
  ? (await modules.ssrLoadModule('/src/ui/mortar-demonstration.ts')).mortarInfoArt
  : (await modules.ssrLoadModule('/src/ui/archer-tower-demonstration.ts')).archerTowerInfoArt;
const save = initialSave();
save.tutorial = true;
save.openingLine = 3;
save.obstacles = [];
save.settings.reducedMotion = false;
save.gold = 1800000;
save.buildings = [makeBuilding(1, 'townhall', 20, 18, 14), makeBuilding(2, 'builder', 16, 20),
  makeBuilding(3, kind, 22, 25, level), makeBuilding(4, 'goldstorage', 26, 25, 14),
  makeBuilding(5, 'elixirstorage', 26, 20, 14), makeBuilding(6, 'builder', 18, 15)];
save.buildings[2].geared = true;
save.nextId = 7;
const { validateSave } = await modules.ssrLoadModule('/src/game/save.ts');
expect(validateSave(save)).toBe(true);
const icons = mortar ? 'cannon' : 'archer-tower';
const offlinePaths = infoArt(save.buildings).concat(modes.map(mode => '/assets/hud-native/' + icons + '-mode-' + mode.id + '.webp'));
await modules.close();
await mkdir('output/playtest', { recursive: true });

let offline = false;
const server = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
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
      ...(movie ? { recordVideo: { dir: 'output/playtest/' + prefixName + '-film', size: { width, height } } } : {}) });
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
    const prefix = `output/playtest/${prefixName}-modes-${engine}-${width}-`;
    const shot = async (name, surface = page) => {
      if (!movie) await surface.screenshot({ path: prefix + name + '.png', scale: 'css' });
    };
    const select = async () => {
      await page.keyboard.press('b');
      await page.locator('[data-action="select-building:3"]').tap();
      await expect(page.getByRole('region', { name: 'Selected ' + displayName })).toBeVisible();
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
    for (const [index, current] of modes.entries()) {
      const mode = current.id;
      const other = modes[1 - index].name;
      const toggle = page.getByRole('button', { name: current.name + ' mode. Switch to ' + other });
      await expect(toggle).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      if (movie) await page.waitForTimeout(1000);
      await shot(mode);
      await shot(mode + '-button', toggle);
      await page.getByRole('button', { name: 'Info', exact: true }).tap();
      const dialog = page.getByRole('dialog', { name: displayName + ' Level ' + level });
      await expect(dialog.locator('.ci-tiles')).toContainText(current.range);
      if (mortar) {
        await expect(dialog.locator('.mo-tower')).toHaveAttribute('src', new RegExp(current.stage + '\\.webp$'));
        await expect(dialog.locator('.mo-barbarian')).toHaveCount(4);
        await expect(dialog.locator('.ci-tiles')).toContainText('Area Splash');
      } else await expect(dialog.locator('.at-platform').first()).toHaveCSS('background-image', new RegExp(current.stage));
      // Sample the actual CSS timeline just after deployment to compare the same moment on both engines.
      if (movie) await page.waitForTimeout(current.time);
      else await page.evaluate(time => {
        for (const anim of document.querySelector('.at-field, .mo-field').getAnimations({ subtree: true })) {
          anim.pause();
          anim.currentTime = time;
        }
      }, current.time);
      await shot(mode + '-info', dialog);
      await dialog.getByRole('button', { name: displayName + ' details' }).tap();
      await expect(dialog.getByRole('row', { name: /Attack speed/ })).toContainText(current.speed);
      if (movie) await page.waitForTimeout(900);
      await dialog.getByRole('button', { name: 'Close dialog' }).tap();
      if (index === 0) {
        await toggle.tap();
        await expect(page.getByRole('button', { name: modes[1].name + ' mode. Switch to ' + modes[0].name })).toBeFocused();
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
    await expect(page.getByRole('button', { name: modes[1].name + ' mode. Switch to ' + modes[0].name })).toBeVisible();
    expect(errors).toEqual([]);
    console.log(engine, width, height, 'passed selection, targeting stats, Info, switch and reload');
    await context.close();
    if (movie) console.log('Recording', JSON.stringify({ path: await page.video().path(), selectedAt, finishedAt }));
  }
} finally {
  await browser.close();
  await server.close();
}
