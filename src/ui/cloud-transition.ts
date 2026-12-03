type Theme = 'light' | 'dark';
type FieldLoad = { terrain?: Promise<void>; readyToReveal: () => boolean; homeResult?: boolean };
type Rect = [number, number, number, number];
type Layer = [tint: number, x: number, y: number, width: number, height: number, opacity: number];
type Tint = [shape: number, r: number, g: number, b: number, addR: number, addG: number, addB: number];
interface CloudClip { fps: number; tints: Tint[]; frames: Layer[][] }
interface CloudData { shapes: Record<number, Rect>; light: CloudClip; dark: CloudClip }

const asset = '/assets/hud-native/match-clouds';
// Registered frames from four recorded Return Home transitions. See the gameplay screen checklist.
const homeClouds = { coverFps: 100, revealFps: 50, peakMs: 500, stageHeight: 640, opaqueWidth: 1700 };

async function loadClouds() {
  const image = new Image();
  image.src = asset + '.webp';
  const [data] = await Promise.all([
    fetch(asset + '.json').then(async response => {
      if (!response.ok) throw new Error('Cloud timeline unavailable');
      return await response.json() as CloudData;
    }),
    image.decode(),
  ]);
  const atlas = document.createElement('canvas');
  atlas.width = image.width;
  atlas.height = image.height;
  const ctx = atlas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const shapes = new Map<number, ImageData>();
  for (const [key, rect] of Object.entries(data.shapes)) shapes.set(Number(key), ctx.getImageData(...rect));
  return { data, shapes };
}

function tintedStamp(source: ImageData, tint: Tint) {
  const stamp = document.createElement('canvas');
  stamp.width = source.width;
  stamp.height = source.height;
  const ctx = stamp.getContext('2d')!;
  const result = ctx.createImageData(stamp.width, stamp.height);
  const dst = result.data, src = source.data;
  const [, r, g, b, ar, ag, ab] = tint;
  for (let i = 0; i < src.length; i += 4) {
    dst[i] = src[i] * r / 255 + ar;
    dst[i + 1] = src[i + 1] * g / 255 + ag;
    dst[i + 2] = src[i + 2] * b / 255 + ab;
    dst[i + 3] = src[i + 3];
  }
  ctx.putImageData(result, 0, 0);
  return stamp;
}

/** Switch boards while the authored clouds cover the screen. */
export class CloudTransition {
  private readonly el = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D | null;
  private art: Awaited<ReturnType<typeof loadClouds>> | null = null;
  private loading = false;
  private destroyed = false;
  private theme: Theme = 'light';
  private readonly stamps = new Map<number, HTMLCanvasElement>();
  private raf = 0;
  private frame = -1;
  private homeResult = false;
  private atPeak: (() => void) | null = null;
  private intent: string | null = null;
  private swapping = false;

  constructor(host: HTMLElement, private readonly onHomeObscuredChange: () => void) {
    this.el.className = 'cloud-veil';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.hidden = true;
    host.append(this.el);
    this.ctx = this.el.getContext('2d');
    this.prepare();
    document.addEventListener('visibilitychange', this.visibilityChanged);
  }

  prepare() {
    if (!this.ctx || this.destroyed || this.art || this.loading) return;
    this.loading = true;
    void loadClouds().then(art => { if (!this.destroyed) this.art = art; })
      .catch(() => { /* The board can switch immediately if offline art is missing. */ })
      .finally(() => { this.loading = false; });
  }

  get holdingResultCover() { return this.homeResult && this.swapping; }

  get homeObscured() { return this.el.hasAttribute('data-home-obscured'); }

  private setHomeObscured(value: boolean) {
    if (this.homeObscured === value) return;
    this.el.toggleAttribute('data-home-obscured', value);
    if (!this.destroyed) this.onHomeObscuredChange();
  }

  private visibilityChanged = () => { if (document.hidden) this.clear(); };

  private animate(reduced: boolean, dark: boolean, change?: () => void, field?: FieldLoad) {
    if (change && this.atPeak) return;
    const theme = dark ? 'dark' : 'light';
    const previous = this.theme === theme ? this.frame : -1;
    this.clear();
    if (!this.art || !this.ctx || reduced || document.hidden ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change?.();
      return;
    }
    if (this.theme !== theme) this.stamps.clear();
    this.theme = theme;
    this.homeResult = !!field?.homeResult;
    this.atPeak = change ?? null;
    const clip = this.art.data[theme];
    const fps = this.homeResult ? (change ? homeClouds.coverFps : homeClouds.revealFps) : clip.fps;
    const last = clip.frames.length - 1;
    const start = change ? Math.max(0, previous) : last;
    const end = change ? last : 0;
    this.el.hidden = false;
    this.el.dataset.cloudActive = 'true';
    this.el.dataset.theme = theme;
    this.el.dataset.phase = change ? 'cover' : 'reveal';
    this.draw(clip, start);
    const began = performance.now();
    let terrainReady = !field?.terrain;
    const releaseTerrain = () => { terrainReady = true; };
    void field?.terrain?.then(releaseTerrain, releaseTerrain);
    // A slow or unavailable texture must still allow the scout to open and the player to leave.
    const releaseBy = began + (last - start) * 1000 / fps + 2000;
    const tick = (now: number) => {
      const elapsed = Math.floor(Math.max(0, now - began) * fps / 1000);
      const frame = change ? Math.min(last, start + elapsed) : Math.max(0, start - elapsed);
      // Leave the terminal frame painted for a refresh before changing the village.
      if (frame !== end || this.frame !== end) {
        this.draw(clip, frame);
        this.raf = requestAnimationFrame(tick);
      } else if (change && !terrainReady && now < releaseBy) {
        this.draw(clip, last);
        this.raf = requestAnimationFrame(tick);
      } else if (change) {
        this.atPeak = null;
        this.swapping = true;
        if (this.homeResult) this.setHomeObscured(true);
        const earliestReveal = performance.now() + (this.homeResult ? homeClouds.peakMs : 0);
        try { change(); } finally {
          const reveal = () => {
            const time = performance.now();
            if (time < earliestReveal || (field && !field.readyToReveal() && time < releaseBy)) {
              this.draw(clip, last);
              this.raf = requestAnimationFrame(reveal);
            } else {
              this.swapping = false;
              this.animate(reduced, dark, undefined, field);
            }
          };
          reveal();
        }
      } else this.clear();
    };
    this.raf = requestAnimationFrame(tick);
  }

  private draw(clip: CloudClip, frame: number) {
    const ctx = this.ctx!, el = this.el;
    const width = Math.max(1, el.clientWidth), height = Math.max(1, el.clientHeight);
    if (this.homeResult && el.dataset.phase === 'reveal') {
      // At frame 31 the mean cloud opacity exceeds 96% on the photographed field.
      this.setHomeObscured(frame >= 31);
    }
    if (frame === this.frame && el.width === width && el.height === height) return;
    if (el.width !== width || el.height !== height) { el.width = width; el.height = height; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    // The 1142 × 644 captures fit about 1140 authored units across. At very wide
    // aspect ratios the solid 1700-unit center still has to cover both corners.
    const scale = this.homeResult && width >= height
      ? Math.max(height / homeClouds.stageHeight, width / homeClouds.opaqueWidth)
      : Math.max(width / 1024, height / 768);
    ctx.setTransform(scale, 0, 0, scale, width / 2, height / 2);
    for (const [tint, x, y, w, h, opacity] of clip.frames[frame]) {
      if (!opacity || x * scale >= width / 2 || y * scale >= height / 2 ||
          (x + w) * scale <= -width / 2 || (y + h) * scale <= -height / 2) continue;
      let stamp = this.stamps.get(tint);
      if (!stamp) {
        const color = clip.tints[tint];
        stamp = tintedStamp(this.art!.shapes.get(color[0])!, color);
        this.stamps.set(tint, stamp);
      }
      ctx.globalAlpha = opacity / 255;
      ctx.drawImage(stamp, x, y, w, h);
    }
    this.frame = frame;
    el.dataset.frame = String(frame);
  }

  cover(intent: string, reduced: boolean, dark: boolean, change: () => void, field?: FieldLoad) {
    this.animate(reduced, dark, change, field);
    if (this.atPeak) this.intent = intent;
  }

  reveal(reduced: boolean, dark: boolean) {
    if (!this.swapping) this.animate(reduced, dark);
  }

  cancelCover(keeping?: string) { if (this.atPeak && this.intent !== keeping) this.clear(); }

  private clear() {
    cancelAnimationFrame(this.raf);
    this.atPeak = null;
    this.intent = null;
    this.swapping = false;
    this.frame = -1;
    this.homeResult = false;
    this.setHomeObscured(false);
    this.el.hidden = true;
    delete this.el.dataset.phase;
    delete this.el.dataset.frame;
    delete this.el.dataset.cloudActive;
  }

  destroy() {
    this.destroyed = true;
    this.clear();
    this.stamps.clear();
    this.art = null;
    document.removeEventListener('visibilitychange', this.visibilityChanged);
    this.el.remove();
  }
}
