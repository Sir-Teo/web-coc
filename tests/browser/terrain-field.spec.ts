import { test, expect, type Page } from '@playwright/test';

async function enterAwayField(page: Page) {
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.startBattle(0);
    scene.sync();
  });
  await page.waitForFunction(() =>
    window.__game.scene.children.list.some(
      (child) => child.depth === -1000 && child.texture?.key === 'battle-terrain',
    ),
  );
}

test('Classic terrain registers alternating grass under every buildable tile', async ({ page }) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  const result = await page.evaluate(() => {
    const s = window.__game.scene;
    const terrain = s.children.list.find((c) => c.texture?.key === 'terrain');
    const source = terrain.texture.getSourceImage();
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const failures = [];
    const checks = s.children.list.find(
      (child) => child.type === 'Container' && child.depth === -900,
    );
    const flags = s.children.list.filter((child) => child.texture?.key === 'flag' && child.visible);
    const green = [0, 0];
    for (let y = 2; y < 46; y++)
      for (let x = 2; x < 46; x++) {
        const wx = 896 + (x - y) * 32;
        const wy = 112 + (x + y + 1) * 24;
        const px = Math.floor(
          ((wx - terrain.x + terrain.displayWidth / 2) / terrain.displayWidth) * canvas.width,
        );
        const py = Math.floor(
          ((wy - terrain.y + terrain.displayHeight / 2) / terrain.displayHeight) * canvas.height,
        );
        const offset = (py * canvas.width + px) * 4;
        const [r, g, b] = pixels.slice(offset, offset + 3);
        green[(x + y) % 2] += g;
        // This palette check detects the stream, dark forest and dirt that crossed
        // the old field. Visual review still checks the full clearing and its edges.
        if (!(g > r * 1.03 && g > b * 1.4)) failures.push({ x, y, r, g, b });
      }
    return {
      failures,
      scaleX: terrain.displayWidth / 3696,
      scaleY: terrain.displayHeight / 2544,
      texture: new URL(source.src).pathname,
      checks: checks?.visible,
      flags: flags.length,
      greenDifference: (green[0] - green[1]) / 968,
    };
  });
  expect(result.failures).toEqual([]);
  expect(result.texture).toBe('/assets/environment/classic-home.webp');
  expect(result.checks).toBe(false);
  expect(result.flags).toBe(0);
  expect(result.scaleY).toBeCloseTo(result.scaleX, 10);
  expect(result.greenDifference).toBeGreaterThan(7);
});

test('Home and battle picking follow the same 4:3 diamond at all camera zooms', async ({
  page,
}) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  const samples = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const results = [];
    for (const mode of ['home', 'practice', 'away']) {
      if (model.battle) model.returnHome();
      if (mode !== 'home') model.startBattle(0, mode === 'practice');
      scene.sync();
      if (mode !== 'home' && !model.battle) throw Error('Missing battle for projection comparison');
      for (const zoom of [scene.minZoom, scene.baseZoom, scene.baseZoom * 2]) {
        scene.setZoom(zoom);
        scene.cameras.main.centerOn(896, 1264);
        scene.clampCamera();
        const x = 23.375,
          y = 24.625;
        const first = scene.screenFor(x + 1, y),
          second = scene.screenFor(x, y + 1);
        const top = scene.screenFor(x, y),
          bottom = scene.screenFor(x + 1, y + 1);
        const picked = scene.gridAtPointer(scene.canvasPoint(top.x, top.y));
        results.push({
          mode,
          ratio: (bottom.y - top.y) / (first.x - second.x),
          error: Math.hypot(picked.x - x, picked.y - y),
        });
      }
    }
    return results;
  });
  expect(samples).toHaveLength(9);
  for (const sample of samples) {
    expect(sample.ratio, sample.mode).toBeCloseTo(42 / 56, 5);
    expect(sample.error, sample.mode).toBeLessThan(0.0001);
  }
});

test('a late away background cannot replace Home after returning from a battle', async ({
  page,
}) => {
  let release!: () => void;
  const held = new Promise<void>((done) => {
    release = done;
  });
  let requests = 0;
  await page.route('**/assets/environment/terrain-field-v4.webp', async (route) => {
    requests++;
    await held;
    await route.continue();
  });
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  expect(requests).toBe(0);
  try {
    await page.evaluate(() => window.__game.model.startBattle(0));
    await expect.poll(() => requests).toBe(1);
    await page.evaluate(() => window.__game.model.returnHome());
  } finally {
    release();
  }
  await page.waitForFunction(() => window.__game.scene.textures.exists('battle-terrain'));
  const result = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const terrain = () => scene.children.list.find((child) => child.depth === -1000).texture.key;
    const home = terrain();
    model.startBattle(0, true);
    scene.sync();
    const practice = model.battle?.practice && terrain();
    model.returnHome();
    model.startBattle(0);
    scene.sync();
    return [home, practice, terrain()];
  });
  expect(result).toEqual(['terrain', 'terrain', 'battle-terrain']);
});

test('away-field turf checks follow tile centers, stop at the buildable boundary and survive graphics restoration', async ({
  page,
}) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await enterAwayField(page);
  const result = await page.evaluate(async () => {
    const { scene: s, game } = window.__game;
    const ground = s.children.list.find(
      (child) => child.type === 'Container' && child.depth === -900,
    )!;
    document.querySelector<HTMLElement>('#ui')!.style.display = 'none';
    s.paused = true;
    s.tweens.pauseAll();
    for (const child of s.children.list)
      child.setVisible(child.texture?.key === 'battle-terrain' || child === ground);
    s.setZoom(1);
    const gl = game.renderer.gl;
    const capture = (points: number[][]) =>
      new Promise<number[][]>((resolve) => {
        game.events.once('postrender', () => {
          resolve(
            points.map(([x, y]) => {
              const p = s.screenFor(x, y);
              const pixel = new Uint8Array(4);
              gl.readPixels(
                Math.floor((p.x * gl.drawingBufferWidth) / s.scale.canvasBounds.width),
                gl.drawingBufferHeight -
                  1 -
                  Math.floor((p.y * gl.drawingBufferHeight) / s.scale.canvasBounds.height),
                1,
                1,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                pixel,
              );
              return [...pixel].slice(0, 3);
            }),
          );
        });
      });
    // [x, y, shaded]: fixed examples cover alternate cells and all four edges.
    const groups = [
      [
        [23.5, 24.5, 1],
        [24.5, 24.5, 0],
        [25.5, 24.5, 1],
      ],
      [
        [2.5, 3.5, 1],
        [2.5, 2.5, 0],
        [1.5, 4.5, 0],
        [4.5, 1.5, 0],
      ],
      [
        [44.5, 45.5, 1],
        [45.5, 45.5, 0],
        [46.5, 43.5, 0],
        [43.5, 46.5, 0],
      ],
      [
        [2.5, 45.5, 1],
        [2.5, 44.5, 0],
        [1.5, 44.5, 0],
      ],
      [
        [45.5, 2.5, 1],
        [44.5, 2.5, 0],
        [44.5, 1.5, 0],
      ],
    ];
    const failures = [];
    const probes = [];
    for (const restored of [false, true]) {
      if (restored) {
        const extension = gl.getExtension('WEBGL_lose_context');
        if (!extension) throw Error('Context restoration unavailable');
        await new Promise<void>((resolve) => {
          game.canvas.addEventListener(
            'webglcontextlost',
            () => setTimeout(() => extension.restoreContext(), 50),
            { once: true },
          );
          game.canvas.addEventListener(
            'webglcontextrestored',
            () => {
              s.paused = true;
              resolve();
            },
            { once: true },
          );
          extension.loseContext();
        });
      }
      for (const points of groups) {
        const [x, y] = points[0];
        s.cameras.main.centerOn(896 + (x - y) * 32, 112 + (x + y) * 24);
        s.clampCamera();
        ground.setVisible(true);
        const checked = await capture(points);
        ground.setVisible(false);
        const bare = await capture(points);
        points.forEach(([x, y, shaded], i) => {
          const delta = bare[i].reduce((sum, channel, c) => sum + channel - checked[i][c], 0);
          if (shaded ? delta < 8 : delta !== 0) failures.push({ restored, x, y, shaded, delta });
        });
      }
      // Removing the stencil must leave later world objects visible outside the field.
      const probeX = 896 + (1.5 - 44.5) * 32;
      const probeY = 112 + (1.5 + 44.5) * 24;
      const probe = s.add.rectangle(probeX, probeY, 8, 8, 0xff00ff).setDepth(-899);
      s.cameras.main.centerOn(probeX, probeY);
      s.clampCamera();
      ground.setVisible(true);
      probes.push((await capture([[1.5, 44.5]]))[0]);
      probe.destroy();
    }
    return {
      failures,
      probes,
      texture: [ground.list[0].texture.source[0].width, ground.list[0].texture.source[0].height],
      glError: gl.getError(),
    };
  });
  expect(result.failures).toEqual([]);
  expect(result.texture).toEqual([64, 32]);
  expect(result.probes).toEqual([
    [255, 0, 255],
    [255, 0, 255],
  ]);
  expect(result.glError).toBe(0);
});

test('diamond tiles stay within one color step of the stencil reference with two fewer draws', async ({
  page,
}) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await enterAwayField(page);
  const cases = [];
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      (width) => window.__game.scene.cameras.main.width === Math.floor(width * devicePixelRatio),
      width,
    );
    cases.push(
      ...(await page.evaluate(async () => {
        const { scene: s, game } = window.__game;
        const ground = s.children.list.find(
          (child) => child.type === 'Container' && child.depth === -900,
        )!;
        s.paused = true;
        s.tweens.pauseAll();
        const gl = game.renderer.gl;
        // Independent previous renderer: rectangular repeating tiles with corner stencils.
        const outline = s.add.graphics().fillStyle(0xffffff);
        outline.fillTriangle(-512, 208, 896, 208, -512, 1264);
        outline.fillTriangle(896, 208, 2304, 208, 2304, 1264);
        outline.fillTriangle(-512, 1264, -512, 2320, 896, 2320);
        outline.fillTriangle(2304, 1264, 2304, 2320, 896, 2320);
        const stencil = s.add.stencil(0, 0, [outline], {
          stencilInvert: false,
          stencilLayerMode: 'addLayer',
          stencilCompositeCheck: false,
        });
        const tiles = s.add
          .tileSprite(896, 1264, 2816, 1408, 'field-checks')
          .setScale(1, 1.5)
          .setTint(0x23491d)
          .setAlpha(0.065);
        const release = s.add.stencilreference(stencil, {
          stencilInvert: false,
          stencilLayerMode: 'subtractLayer',
          stencilCompositeCheck: false,
        });
        const referenceField = s.add
          .container(0, 0, [stencil, tiles, release])
          .setDepth(-900)
          .setVisible(false);
        const drawElements = gl.drawElements,
          drawArrays = gl.drawArrays;
        let draws = 0;
        gl.drawElements = function (...args) {
          draws++;
          return drawElements.apply(this, args);
        };
        gl.drawArrays = function (...args) {
          draws++;
          return drawArrays.apply(this, args);
        };
        const capture = () =>
          new Promise<{ pixels: Uint8Array; draws: number }>((resolve) => {
            draws = 0;
            game.events.once('postrender', () => {
              const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
              gl.readPixels(
                0,
                0,
                gl.drawingBufferWidth,
                gl.drawingBufferHeight,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                pixels,
              );
              resolve({ pixels, draws });
            });
          });
        const result = [];
        try {
          // Fractional zoom and camera positions exercise both sides of every
          // diamond edge, including where the field crosses the viewport border.
          for (const [x, y, zoom] of [
            [896, 880, 1],
            [896.3, 600.7, 0.83],
            [896.3, 900.7, 1.37],
            [-400.3, 200.7, 1.03],
            [2000.3, 1200.7, 0.9],
            [896.3, 1500.7, 2.11],
          ]) {
            s.cameras.main
              .setZoom(zoom * s.scale.displayScale.x, zoom * s.scale.displayScale.y)
              .centerOn(x, y);
            ground.setVisible(true);
            referenceField.setVisible(false);
            const actual = await capture();
            ground.setVisible(false);
            referenceField.setVisible(true);
            const reference = await capture();
            let maxDelta = 0;
            for (let i = 0; i < actual.pixels.length; i++)
              maxDelta = Math.max(maxDelta, Math.abs(actual.pixels[i] - reference.pixels[i]));
            result.push({
              x,
              y,
              zoom,
              maxDelta,
              savedDraws: reference.draws - actual.draws,
              error: gl.getError(),
            });
          }
        } finally {
          ground.setVisible(true);
          referenceField.destroy();
          gl.drawElements = drawElements;
          gl.drawArrays = drawArrays;
        }
        return result;
      })),
    );
  }
  expect(cases).toHaveLength(18);
  expect(cases.filter((c) => c.maxDelta > 1 || c.savedDraws !== 2 || c.error)).toEqual([]);
});
