import { runtimeBudget } from './runtime-budget';

/**
 * Off-thread decoding for texture uploads.
 *
 * `image.decode()` finishes off the main thread, but Chrome keeps that result for painting only:
 * `texImage2D` decodes the file again, synchronously (about 50 ms for a 1672×941 page and 370 ms
 * for a 4096×4096 one on a desktop CPU). An ImageBitmap made from the file's bytes is already in
 * the layout a texture wants, so uploading it only copies.
 *
 * A bitmap holds its decoded pixels, so it lives just long enough to be uploaded once. The image
 * element stays the texture's source: it keeps the encoded bytes, which is all that context
 * restoration and the tint bakes need.
 */
interface Staged {
  promise: Promise<void>;
  bitmap?: ImageBitmap;
  bytes: number;
  expiry?: ReturnType<typeof setTimeout>;
}

/** Smaller images decode in well under a millisecond, less than a second trip to the cache. */
const MIN_PIXELS = 128 * 128;
/** A page nobody uploads (a destroyed scene, a texture another loader added) is let go. */
const EXPIRY_MS = 10_000;
/** WebGL ignores its unpack flags for a bitmap, so it is created flipped and premultiplied. */
const OPTIONS: ImageBitmapOptions = {
  imageOrientation: 'flipY',
  premultiplyAlpha: 'premultiply',
  colorSpaceConversion: 'default',
};
/** A 1×2 PNG: half-transparent red above opaque blue. */
const PROBE =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAACCAYAAACZgbYnAAAAEklEQVR42mP4z8DQwMDA8P8/AA7+A36pTBSbAAAAAElFTkSuQmCC';

const staged = new Map<HTMLImageElement, Staged>();
let stagedBytes = 0;
let support: Promise<boolean> | undefined;

function release(image: HTMLImageElement, entry: Staged) {
  if (staged.get(image) === entry) staged.delete(image);
  clearTimeout(entry.expiry);
  entry.bitmap?.close();
  entry.bitmap = undefined;
  stagedBytes -= entry.bytes;
  // Releasing twice must not refund the budget twice.
  entry.bytes = 0;
}

/**
 * Uploads the probe exactly as a page is uploaded and reads it back. Browsers differ in which
 * bitmap options they honor, and a page that arrives upside down breaks every atlas, so a
 * browser that gets a single texel wrong keeps the ordinary path.
 */
async function probe(gl: WebGLRenderingContext) {
  const bytes = Uint8Array.from(atob(PROBE), (c) => c.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), OPTIONS);
  if (gl.isContextLost()) return false;
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  const boundTexture = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
  const boundFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
  const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL) as boolean;
  const premultiply = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL) as boolean;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const read = new Uint8Array(8);
  gl.readPixels(0, 0, 1, 2, gl.RGBA, gl.UNSIGNED_BYTE, read);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
  gl.bindFramebuffer(gl.FRAMEBUFFER, boundFramebuffer);
  gl.bindTexture(gl.TEXTURE_2D, boundTexture);
  gl.deleteFramebuffer(framebuffer);
  gl.deleteTexture(texture);
  bitmap.close();
  // Bottom row first: flipped, the image's lower pixel is the texture's upper one.
  return [0, 0, 255, 255, 128, 0, 0, 128].every((value, i) => Math.abs(read[i] - value) <= 1);
}

/** Until this has run, and wherever the probe or the browser's cache fails, images upload themselves as before. */
export function enableStagedUploads(gl: WebGLRenderingContext) {
  support ??=
    typeof createImageBitmap === 'function' ? probe(gl).catch(() => false) : Promise.resolve(false);
}

/** Whether the browser kept no copy of the element's file, so that this one crossed the network. */
function downloaded(url: string, size: number) {
  const entry = performance.getEntriesByName(url, 'resource').at(-1) as
    PerformanceResourceTiming | undefined;
  return !!entry && entry.initiatorType === 'fetch' && entry.transferSize >= size;
}

/**
 * Prepares a decoded image's pixels for its coming upload. Never rejects: an image that cannot
 * be staged still uploads from the element.
 */
export function stageUpload(image: HTMLImageElement): Promise<void> {
  if (!support) return Promise.resolve();
  const existing = staged.get(image);
  if (existing) return existing.promise;
  const bytes = image.naturalWidth * image.naturalHeight * 4;
  // Over budget is not worth waiting for: a level uploads only once all of its pages are here.
  if (bytes < MIN_PIXELS * 4 || stagedBytes + bytes > runtimeBudget.stagedUploadBytes)
    return Promise.resolve();
  const entry: Staged = { promise: Promise.resolve(), bytes };
  stagedBytes += bytes;
  staged.set(image, entry);
  entry.promise = (async () => {
    try {
      if (!(await support)) return release(image, entry);
      // The element has just downloaded this file, so the browser's cache answers.
      const response = await fetch(image.currentSrc || image.src, { cache: 'force-cache' });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      if (downloaded(response.url, blob.size)) support = Promise.resolve(false);
      const bitmap = await createImageBitmap(blob, OPTIONS);
      if (
        staged.get(image) !== entry ||
        bitmap.width !== image.naturalWidth ||
        bitmap.height !== image.naturalHeight
      ) {
        bitmap.close();
        return release(image, entry);
      }
      entry.bitmap = bitmap;
      entry.expiry = setTimeout(() => release(image, entry), EXPIRY_MS);
    } catch {
      release(image, entry);
    }
  })();
  return entry.promise;
}

/** Runs `upload` with the image's staged pixels, if it has any, and then lets them go. */
export function uploadStaged(image: unknown, upload: (bitmap: ImageBitmap) => void) {
  const entry = staged.get(image as HTMLImageElement);
  if (!entry?.bitmap) return false;
  try {
    upload(entry.bitmap);
  } finally {
    release(image as HTMLImageElement, entry);
  }
  return true;
}

/** Forgets a page whose load was cancelled. */
export function discardStaged(image: HTMLImageElement) {
  const entry = staged.get(image);
  if (entry) release(image, entry);
}

/** Decodes an image and stages it for its upload. Rejects for a failed or undecodable file. */
export async function decodeForUpload(image: HTMLImageElement) {
  await image.decode();
  await stageUpload(image);
}
