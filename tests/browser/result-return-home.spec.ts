import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1142, height: 644 }, hasTouch: true });

async function panHome(page: Page) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  return page.evaluate(() => {
    const { model, scene } = window.__game;
    model.townhall!.level = 3;
    model.state.gold = 2000;
    model.state.army.giant = 14;
    scene.resetCamera();
    scene.zoomBy(1.15);
    const c = scene.cameras.main, zoom = scene.viewZoom;
    const x = c.scrollX + c.width / 2, y = c.scrollY + c.height / 2;
    c.scrollX += 390;
    c.scrollY -= 180;
    scene.clampCamera();
    return { x, y, zoom, pannedX: c.scrollX + c.width / 2, pannedY: c.scrollY + c.height / 2 };
  });
}

async function regular(page: Page) {
  await page.evaluate(() => window.__game.model.findRegularMatch());
  await expect(page.locator('.regular-battle')).toBeVisible();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending() && document.querySelector('.cloud-veil')!.hidden);
}

test('a regular result covers once, restores the Home framing and accepts the Town Hall tap after reveal', async ({ page }) => {
  const before = await panHome(page);
  expect(Math.abs(before.pannedX - before.x)).toBeGreaterThan(150);
  await regular(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.activeTroop = 'giant';
    if (!m.deploy(2.5, 2.5)) throw Error('Deployment failed');
  });
  await page.locator('#battle-exit').tap();
  await page.getByRole('dialog', { name: 'Surrender?' }).getByRole('button', { name: 'Okay' }).tap();
  const receipt = page.getByRole('dialog', { name: 'Defeat' });
  // Send the trusted tap as soon as the camera has landed. A second automation
  // round trip can take longer than the entire opaque interval on a busy device.
  await page.exposeFunction('tapCoveredHall', (x: number, y: number) => page.touchscreen.tap(x, y));
  const trace = await page.evaluateHandle(() => {
    const el = document.querySelector<HTMLCanvasElement>('.cloud-veil')!;
    const { model, scene } = window.__game;
    const samples: { frame: number; observed: number; phase: string; hiddenHome: boolean; home: boolean; music: string | null; scale: number }[] = [];
    const readView = () => {
      const c = scene.cameras.main;
      return { blocked: scene.uiBlocked, selected: model.selected, x: c.scrollX + c.width / 2, y: c.scrollY + c.height / 2, zoom: scene.viewZoom };
    };
    let tapSent = false;
    let tapped: { target: string; view: ReturnType<typeof readView> } | undefined;
    const probe = () => {
      if (tapSent || !scene.homeViewReady || !el.hasAttribute('data-home-obscured')) return;
      tapSent = true;
      window.addEventListener('touchend', e => {
        const key = new KeyboardEvent('keydown', { key: '+', bubbles: true, cancelable: true });
        document.dispatchEvent(key);
        tapped = { target: (e.target as Element).className, view: readView() };
      }, { once: true, capture: true });
      const h = model.townhall!;
      const { x, y } = scene.screenFor(h.x + 2, h.y + 2);
      (window as unknown as { tapCoveredHall(x: number, y: number): Promise<void> }).tapCoveredHall(x, y);
    };
    const observer = new MutationObserver(() => {
      if (el.hidden) return;
      samples.push({ frame: Number(el.dataset.frame), observed: performance.now(), phase: el.dataset.phase!,
        hiddenHome: el.hasAttribute('data-home-obscured'), home: !model.battle, music: window.__game.audio.tracks.scene,
        scale: el.getContext('2d')!.getTransform().a });
      if (!tapSent && !model.battle) requestAnimationFrame(probe);
    });
    observer.observe(el, { attributes: true });
    return { samples, get tapped() { return tapped; }, end: () => observer.disconnect() };
  });
  await receipt.getByRole('button', { name: 'Return Home' }).tap();
  await expect(page.locator('.attack-btn')).toBeVisible();
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const probe = await trace.evaluate(t => t.tapped);
  expect(probe?.target).toBe('cloud-veil');
  const covered = probe!.view;
  expect(covered.blocked).toBe(true);
  expect(covered.selected).toBeNull();
  expect(covered.x).toBeCloseTo(before.x, 1);
  expect(covered.y).toBeCloseTo(before.y, 1);
  expect(covered.zoom).toBeCloseTo(before.zoom, 5);
  const hall = await page.evaluate(() => {
    const { scene, model } = window.__game;
    const h = model.townhall!;
    return { ...scene.screenFor(h.x + 2, h.y + 2), id: h.id, selected: model.selected };
  });
  expect(hall.selected).toBeNull();
  await page.touchscreen.tap(hall.x, hall.y);
  await expect.poll(() => page.evaluate(() => window.__game.model.selected)).toBe(hall.id);
  const samples = await trace.evaluate(t => { t.end(); return t.samples; });
  const cover = samples.filter(s => s.phase === 'cover'), reveal = samples.filter(s => s.phase === 'reveal');
  expect(cover[0].home).toBe(false);
  expect(cover.some(s => s.home && s.music === 'defeat')).toBe(true);
  expect(reveal.some(s => s.music === 'home')).toBe(true);
  expect(reveal[0].home && reveal[0].hiddenHome).toBe(true);
  expect(reveal.at(-1)!.hiddenHome).toBe(false);
  // Registered 1142 × 644 captures place about 1140 authored units across the viewport.
  expect(1142 / cover.at(-1)!.scale).toBeGreaterThan(1110);
  expect(1142 / cover.at(-1)!.scale).toBeLessThan(1160);
  const high = cover.find(s => s.frame === 49)!;
  expect(reveal[0].observed - high.observed).toBeGreaterThanOrEqual(475);
});

test('result clouds advance at the registered cover and reveal rates', async ({ page }) => {
  // Isolate the authored clip from the game's render workload. A slow compositor
  // can skip intermediate paints even when the animation clock is correct.
  await page.route('**/return-clip.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><style>.cloud-veil{position:fixed;inset:0;width:100%;height:100%}</style>',
  }));
  await page.goto('/return-clip.html');
  const clip = await page.evaluateHandle(async () => {
    const { CloudTransition } = await import('/src/ui/cloud-transition.ts');
    const clouds = new CloudTransition(document.body, () => {});
    const veil = document.querySelector<HTMLCanvasElement>('.cloud-veil')!;
    const cover = () => clouds.cover('home', false, false, () => {}, { homeResult: true, readyToReveal: () => true });
    // Unavailable artwork intentionally completes synchronously. Wait for a painted
    // first frame before taking control of the animation clock.
    while (veil.hidden) {
      cover();
      if (veil.hidden) await new Promise(resolve => setTimeout(resolve, 20));
    }
    clouds.cancelCover();
    return { cover, frame: () => [veil.dataset.phase, Number(veil.dataset.frame)], destroy: () => clouds.destroy() };
  });
  await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'));
  await clip.evaluate(c => c.cover());
  await page.clock.runFor(256);
  expect(await clip.evaluate(c => c.frame())).toEqual(['cover', 25]);
  await page.clock.runFor(256);
  expect(await clip.evaluate(c => c.frame())).toEqual(['cover', 49]);
  await page.clock.runFor(416);
  expect(await clip.evaluate(c => c.frame())).toEqual(['cover', 49]);
  await page.clock.runFor(208);
  const [phase, frame] = await clip.evaluate(c => c.frame());
  expect(phase).toBe('reveal');
  expect(frame).toBeGreaterThanOrEqual(43);
  expect(frame).toBeLessThanOrEqual(45);
  await clip.evaluate(c => c.destroy());
});

test('leaving a scout without attacking restores the Home pan', async ({ page }) => {
  const before = await panHome(page);
  await regular(page);
  await page.locator('#battle-exit').tap();
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const view = await page.evaluate(() => {
    const s = window.__game.scene;
    const c = s.cameras.main;
    return [c.scrollX + c.width / 2, c.scrollY + c.height / 2, s.viewZoom];
  });
  for (const [i, expected] of [before.pannedX, before.pannedY, before.zoom].entries())
    expect(view[i]).toBeCloseTo(expected, 2);
});

test('a finished Balloon Parade lesson recenters the village even with reduced motion', async ({ page }) => {
  const before = await panHome(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 5;
    m.startCampaign(91, false);
  });
  await expect(page.locator('.training-field h2')).toHaveText('Balloon Parade');
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.evaluate(() => {
    const m = window.__game.model;
    m.activeTroop = 'balloon';
    if (!m.deploy(2.5, 2.5)) throw Error('Balloon deployment failed');
    m.finishBattle();
  });
  await page.getByRole('dialog', { name: 'Defeat' }).getByRole('button', { name: 'Return Home' }).tap();
  await page.waitForFunction(() => window.__game.scene.homeViewReady);
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const view = await page.evaluate(() => {
    const s = window.__game.scene, c = s.cameras.main;
    return [c.scrollX + c.width / 2, c.scrollY + c.height / 2, s.viewZoom];
  });
  for (const [i, expected] of [before.x, before.y, before.zoom].entries())
    expect(view[i]).toBeCloseTo(expected, 2);
});
