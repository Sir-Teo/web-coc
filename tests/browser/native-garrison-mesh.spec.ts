import { test, expect } from '@playwright/test';
import { holdQuality } from './hold-quality';
import { readFileSync } from 'node:fs';
import index from '../fixtures/native-garrison-mesh/index.json' with { type: 'json' };
import deathIndex from '../fixtures/native-dragon-death-mesh/index.json' with { type: 'json' };
import particleIndex from '../fixtures/native-garrison-particles-mesh/index.json' with { type: 'json' };
test.use({ deviceScaleFactor: 2 });

// displaySize caps the actual framebuffer at 16 million pixels. Render source
// sheets in row-aligned strips, keeping the original independent PNGs intact.
const witnesses = [
  ...index.map((v) => ({ ...v, folder: 'native-garrison-mesh' })),
  ...deathIndex.map((v) => ({ ...v, folder: 'native-dragon-death-mesh' })),
  ...particleIndex.map((v) => ({ ...v, folder: 'native-garrison-particles-mesh' })),
].flatMap(({ category, folder }) => {
  const source = JSON.parse(readFileSync(`tests/fixtures/${folder}/${category}.json`, 'utf8'));
  const stripHeight = source.cell * 20;
  return Array.from({ length: Math.ceil(source.height / stripHeight) }, (_, i) => {
    const sourceY = i * stripHeight;
    return {
      ...source,
      folder,
      sourceCategory: category,
      sourceY,
      category: source.height > stripHeight ? `${category}-part-${i + 1}` : category,
      height: Math.min(stripHeight, source.height - sourceY),
      cases: source.cases
        .filter((c) => c.y >= sourceY && c.y < sourceY + stripHeight)
        .map((c) => ({ ...c, sourceY: c.y, y: c.y - sourceY })),
    };
  });
});

for (const witness of witnesses)
  test(`native garrison ${witness.category} matches original pixels and survives context restoration`, async ({
    page,
    browserName,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 1250, height: Math.ceil(witness.height / 2) + 50 });
    await page.goto('/');
    await holdQuality(page);
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('#loading').waitFor({ state: 'detached' });
    const report = await page.evaluate(async (reference) => {
      const { scene, game } = window.__game;
      const { default: castle } = await import('/reference/garrison/castle.json');
      const { default: dragon7 } = await import('/reference/garrison/dragon7.json');
      const { default: balloon8 } = await import('/reference/garrison/balloon8.json');
      const { default: death } = await import('/reference/garrison/dragon-death.json');
      const { default: particles } = await import('/reference/garrison/particle-art.json');
      // Test-only roots exercise each nested source clip independently.
      for (const id of Object.keys(particles.clips))
        particles.exports[`witness_clip_${id}`] = Number(id);
      const worlds = { castle, dragon7, balloon8, death, particles };

      const { nativeScenePoses } = await import('/src/game/native-mesh.ts');
      const { preloadNativeMeshes } = await import('/src/game/native-mesh-scene.ts');
      const { NativeSceneView } = await import('/src/game/native-scene-view.ts');
      const { compareSourcePixels } = await import('/tests/fixtures/source-pixel-comparison.ts');
      document.querySelector<HTMLElement>('#ui')!.style.display = 'none';
      scene.paused = true;
      // Keep the independent pixel witness at source resolution even if loading
      // pressure made the runtime governor lower the framebuffer density.
      const displayUrl = performance
        .getEntriesByType('resource')
        .find((entry) => entry.name.includes('/src/game/display.ts'))!.name;
      const { setMaxDensity } = await import(displayUrl);
      setMaxDensity(game, 1);
      setMaxDensity(game, 2);
      scene.tweens.pauseAll();
      for (const child of scene.children.list) child.setVisible(false);
      scene.cameras.main.setScroll(0, 0).setZoom(1).setBackgroundColor(reference.background);
      for (const family of new Set(reference.cases.map((c) => c.family)))
        preloadNativeMeshes(scene, worlds[family], `garrison-test-${family}`);
      await new Promise<void>((resolve) => {
        scene.load.once('complete', resolve);
        scene.load.start();
      });
      // Upload only the bounded strip; full 9000-pixel sheets exceed some GPUs' limits.
      const gl = game.renderer.gl;
      const subpixelBits = gl.getParameter(gl.SUBPIXEL_BITS);
      // SwiftShader reports a four-bit window-space raster grid. Its interpolation
      // differs from the ideal CPU sampler even with identical source vertices/UVs.
      const rasterSuffix = subpixelBits === 4 && reference.subpixel4RgbaSha256 ? '-subpixel4' : '';
      const original = new Image();
      original.src = `/tests/fixtures/${reference.folder}/${reference.sourceCategory}${rasterSuffix}.png`;
      await original.decode();
      const strip = document.createElement('canvas');
      strip.width = reference.width;
      strip.height = reference.height;
      const context = strip.getContext('2d')!;
      context.imageSmoothingEnabled = false;
      context.drawImage(
        original,
        0,
        reference.sourceY,
        reference.width,
        reference.height,
        0,
        0,
        reference.width,
        reference.height,
      );
      scene.textures.addCanvas('garrison-source-reference', strip);
      const roundingLayers: number[] = [];
      const views = reference.cases.map((c) => {
        const world = worlds[c.family];
        const view = new NativeSceneView(scene, `garrison-test-${c.family}`);
        const poses = c.base ? nativeScenePoses(world, c.base, 0, {}, c.root) : [];
        poses.push(...nativeScenePoses(world, c.export, c.time, c.controls, c.root));
        roundingLayers.push(
          poses.every(
            (pose) =>
              !('group' in pose) &&
              pose.blend === 0 &&
              pose.multiply[3] > 0 &&
              pose.multiply[3] < 1,
          )
            ? poses.length
            : 0,
        );
        view.render(poses, c.x, c.y, 0);
        return view;
      });
      if (gl.drawingBufferWidth < reference.width || gl.drawingBufferHeight < reference.height)
        throw Error(
          `Source comparison exceeds framebuffer: ${reference.width}×${reference.height} vs ${gl.drawingBufferWidth}×${gl.drawingBufferHeight}`,
        );
      const glErrors = [gl.getError()];
      const capture = () =>
        new Promise<Uint8Array>((resolve) =>
          game.events.once('postrender', () => {
            const pixels = new Uint8Array(reference.width * reference.height * 4);
            gl.readPixels(
              0,
              gl.drawingBufferHeight - reference.height,
              reference.width,
              reference.height,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              pixels,
            );
            glErrors.push(gl.getError());
            resolve(pixels);
          }),
        );
      const multisampled = await capture();
      const defaultFramebufferSamples = gl.getParameter(gl.SAMPLES);
      const node = game.renderer.renderNodes.getNode('BatchHandlerTri');
      const slots = node.maxTexturesPerBatch;
      node.updateTextureCount(1);
      const single = await capture();
      node.updateTextureCount(slots);
      const extension = gl.getExtension('WEBGL_lose_context');
      if (!extension) throw Error('Context-loss extension unavailable');
      await new Promise<void>((resolve) => {
        game.canvas.addEventListener(
          'webglcontextlost',
          () => setTimeout(() => extension.restoreContext(), 50),
          { once: true },
        );
        game.canvas.addEventListener(
          'webglcontextrestored',
          () => {
            scene.paused = true;
            resolve();
          },
          { once: true },
        );
        extension.loseContext();
      });
      const restored = await capture();
      // CPU witnesses sample pixel centers. Compare through a single-sample
      // texture framebuffer; the default canvas uses MSAA polygon edge coverage.
      // Lifecycle and batching above still exercise the production canvas path.
      scene.cameras.main.setForceComposite(true);
      const actual = await capture();
      for (const view of views) for (const object of view.objects) object.setVisible(false);
      const image = scene.add.image(0, 0, 'garrison-source-reference').setOrigin(0, 0);
      const expected = await capture();
      image.destroy();
      for (const view of views) for (const object of view.objects) object.setVisible(true);
      // Present the restored native scene before saving its screenshot.
      await new Promise<void>((resolve) => game.events.once('postrender', () => resolve()));
      const frame = { width: reference.width, height: reference.height };
      const cases = reference.cases.map((c, i) => ({
        export: c.export,
        time: c.time,
        controls: c.controls,
        category: c.category,
        family: c.family,
        frame: c.frame,
        control: c.control,
        mirror: c.mirror,
        empty: c.empty,
        rasterEmpty: c.rasterEmpty,
        roundingLayers: roundingLayers[i],
        ...compareSourcePixels(actual, expected, frame, {
          x: c.x,
          y: c.y,
          width: reference.cell,
          height: reference.cell,
        }),
      }));
      const changed = (other: Uint8Array) => {
        let count = 0;
        for (let i = 0; i < multisampled.length; i++) if (multisampled[i] !== other[i]) count++;
        return count;
      };
      return {
        cases,
        sourceCategory: reference.sourceCategory,
        sourceY: reference.sourceY,
        subpixelBits,
        rasterSuffix,
        framebuffer: { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight },
        sourceImage: { width: original.naturalWidth, height: original.naturalHeight },
        referenceTexture: { width: strip.width, height: strip.height },
        maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
        compared: { width: reference.width, height: reference.height },
        defaultFramebufferSamples,
        singleTextureChanges: changed(single),
        contextChanges: changed(restored),
        meshes: views.reduce((n, v) => n + v.meshes.size, 0),
        groups: views.reduce((n, v) => n + v.groups.size, 0),
        // Isolated groups plus additive/screen leaves (single-leaf groups draw directly).
        blended: views.reduce(
          (n, v) =>
            n + v.groups.size + [...v.meshes.values()].filter((m) => m.blendMode !== 0).length,
          0,
        ),
        tintedTextures: scene.textures
          .getTextureKeys()
          .filter((k) => k.startsWith('garrison-test') && k.includes(':color:')).length,
        glError: gl.getError(),
        glErrors,
        clip: {
          x: game.canvas.getBoundingClientRect().left,
          y: game.canvas.getBoundingClientRect().top,
          width: (reference.width * game.canvas.getBoundingClientRect().width) / game.canvas.width,
          height:
            (reference.height * game.canvas.getBoundingClientRect().height) / game.canvas.height,
        },
      };
    }, witness);
    await (
      await import('node:fs/promises')
    ).writeFile(
      `output/playtest/native-garrison-${witness.category}-${browserName}.json`,
      JSON.stringify(report, null, 2),
    );
    console.log('Native garrison GPU comparison', browserName, JSON.stringify(report));
    await page.screenshot({
      path: `output/playtest/native-garrison-${witness.category}-${browserName}.png`,
      clip: report.clip,
    });
    expect(report.framebuffer.width).toBeGreaterThanOrEqual(report.compared.width);
    expect(report.framebuffer.height).toBeGreaterThanOrEqual(report.compared.height);
    expect(report.glError).toBe(0);
    expect(report.glErrors).toEqual([0, 0, 0, 0, 0, 0]);
    expect(report.singleTextureChanges).toBe(0);
    expect(report.contextChanges).toBe(0);
    expect(report.meshes).toBeGreaterThan(0);
    if (witness.cases.some((c) => c.family === 'dragon7'))
      expect(report.blended).toBeGreaterThan(0);
    expect(report.cases).toHaveLength(witness.cases.length);
    for (const c of report.cases) {
      if (c.empty || c.rasterEmpty === true) {
        expect(c.colored).toBe(0);
        expect(c.maximum).toBe(0);
      } else expect(c.colored).toBeGreaterThan(0);
      // Several fractional-opacity leaves accumulate RGBA8 rounding. In that case only,
      // also accept a maximum channel error of one byte per leaf, capped at three bytes.
      const roundingOnly = c.roundingLayers >= 2 && c.maximum <= Math.min(3, c.roundingLayers);
      expect(c.meanError < 1 || roundingOnly, `${c.export}:${c.time}`).toBe(true);
      expect(c.largeFraction, `${c.export}:${c.time}`).toBeLessThan(0.003);
    }
  });
