import { afterEach, beforeEach, expect, it, vi } from 'vitest';

type StagedUpload = typeof import('../src/game/staged-upload');
const bitmaps: { width: number; height: number; close: ReturnType<typeof vi.fn> }[] = [];
let size = { width: 256, height: 256 };
let transferSize = 0;

/** A context that reads back `texels` for the probe. */
const context = (texels: number[]) =>
  new Proxy({} as Record<string, unknown>, {
    get: (_, name) =>
      name === 'readPixels'
        ? (...args: unknown[]) => (args[6] as Uint8Array).set(texels)
        : name === 'isContextLost'
          ? () => false
          : () => null,
  }) as unknown as WebGLRenderingContext;
const UPRIGHT = [0, 0, 255, 255, 128, 0, 0, 128];

function picture(src = 'https://game.test/page.webp') {
  return {
    src,
    currentSrc: src,
    naturalWidth: size.width,
    naturalHeight: size.height,
    decode: async () => {},
  } as unknown as HTMLImageElement;
}
async function load(texels = UPRIGHT) {
  vi.resetModules();
  const module: StagedUpload = await import('../src/game/staged-upload');
  module.enableStagedUploads(context(texels));
  return module;
}
/** Forget the probe's own bitmap. */
async function settled() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  bitmaps.length = 0;
}

beforeEach(() => {
  bitmaps.length = 0;
  size = { width: 256, height: 256 };
  transferSize = 0;
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(async () => {
      const bitmap = { ...size, close: vi.fn() };
      bitmaps.push(bitmap);
      return bitmap;
    }),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({ ok: true, url, blob: async () => new Blob(['bytes']) })),
  );
  vi.spyOn(performance, 'getEntriesByName').mockImplementation(
    () => [{ initiatorType: 'fetch', transferSize }] as unknown as PerformanceEntryList,
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('uploads the staged pixels once and then closes them', async () => {
  const { decodeForUpload, uploadStaged } = await load();
  await settled();
  const image = picture();
  await decodeForUpload(image);
  const upload = vi.fn();
  expect(uploadStaged(image, upload)).toBe(true);
  expect(upload).toHaveBeenCalledWith(bitmaps[0]);
  expect(bitmaps[0].close).toHaveBeenCalledTimes(1);
  // Context restoration uploads from the element.
  expect(uploadStaged(image, upload)).toBe(false);
  expect(createImageBitmap).toHaveBeenLastCalledWith(
    expect.any(Blob),
    expect.objectContaining({ imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }),
  );
});

it('keeps the ordinary upload where a browser ignores the bitmap options', async () => {
  const upsideDown = [128, 0, 0, 128, 0, 0, 255, 255];
  const straightAlpha = [0, 0, 255, 255, 255, 0, 0, 128];
  for (const texels of [upsideDown, straightAlpha]) {
    const { decodeForUpload, uploadStaged } = await load(texels);
    const image = picture();
    await decodeForUpload(image);
    expect(uploadStaged(image, vi.fn())).toBe(false);
  }
  expect(fetch).not.toHaveBeenCalled();
});

it('never rejects for an image that decoded, whatever staging meets', async () => {
  const { decodeForUpload, uploadStaged } = await load();
  await settled();
  vi.mocked(fetch).mockRejectedValueOnce(Error('offline'));
  const image = picture();
  await expect(decodeForUpload(image)).resolves.toBeUndefined();
  expect(uploadStaged(image, vi.fn())).toBe(false);
  const broken = picture();
  broken.decode = async () => {
    throw Error('undecodable');
  };
  await expect(decodeForUpload(broken)).rejects.toThrow('undecodable');
});

it('stops staging once the browser has had to download a file again', async () => {
  const { decodeForUpload } = await load();
  await settled();
  transferSize = 5000;
  await decodeForUpload(picture());
  await decodeForUpload(picture());
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('bounds the pixels held at once and refunds each page exactly once', async () => {
  const { stageUpload, uploadStaged, discardStaged } = await load();
  await settled();
  size = { width: 4096, height: 4096 };
  const pages = Array.from({ length: 4 }, () => picture());
  await Promise.all(pages.map(stageUpload));
  // Three 64 MiB pages fill the desktop budget; the fourth uploads from its element.
  expect(bitmaps).toHaveLength(3);
  expect(uploadStaged(pages[3], vi.fn())).toBe(false);
  uploadStaged(pages[0], vi.fn());
  discardStaged(pages[0]);
  await Promise.all([picture(), picture()].map(stageUpload));
  expect(bitmaps).toHaveLength(4);
});

it('lets go of a page cancelled mid-decode and of one nobody uploads', async () => {
  const { stageUpload, uploadStaged, discardStaged } = await load();
  await settled();
  const cancelled = picture();
  const staging = stageUpload(cancelled);
  discardStaged(cancelled);
  await staging;
  expect(bitmaps.every((bitmap) => bitmap.close.mock.calls.length === 1)).toBe(true);
  expect(uploadStaged(cancelled, vi.fn())).toBe(false);
  vi.useFakeTimers();
  const abandoned = picture();
  await stageUpload(abandoned);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(bitmaps.at(-1)!.close).toHaveBeenCalledTimes(1);
  expect(uploadStaged(abandoned, vi.fn())).toBe(false);
});
