import controls from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import type { GameModel } from '../game/model';
import { guideArrowSize } from '../game/practice-framing';
import { practiceUnitName } from '../game/practice-mode';
import type { VillageScene } from '../game/scene';

const {
  size: [width, height],
  source,
  path,
} = controls.assets.arrow;
const [left, top, right, bottom] = source.slots.Count.bounds;
const [ox, oy] = source.origin;
const light = controls.assets['arrow-light'];
const originX = source.slots.arrow.x - ox;
const originY = source.slots.arrow.y - oy;

// Frame zero and the last pose are at rest. Explicit offsets keep the
// short highlight tracks in sync with the 60 fps base throughout the loop.
const timing = { duration: (1000 * source.motion.length) / source.fps, iterations: Infinity };
const poses = source.motion.map(([scale, dy], index) => ({
  offset: index / source.motion.length,
  transform: `translateY(${(dy / height) * 100}%) scaleY(${scale})`,
}));
const highlights = light.source.tracks.map(({ samples }) => [
  { opacity: 0, offset: 0 },
  ...samples.map(([index, scale, y, opacity]) => ({
    offset: index / source.motion.length,
    transform: `translateY(${(y / light.size[1]) * 100}%) scaleY(${scale})`,
    opacity,
  })),
  { opacity: 0, offset: (samples.length + 1) / source.motion.length },
  { opacity: 0, offset: 1 },
]);

function makePointer() {
  const anchor = document.createElement('div');
  anchor.className = 'practice-arrow';
  anchor.setAttribute('role', 'img');
  anchor.innerHTML = `<div><img src="/${path}" width="${width}" height="${height}" alt=""><span></span></div>`;
  const base = anchor.querySelector('img')!;
  base.style.transformOrigin = `50% ${(originY / height) * 100}%`;
  const count = anchor.querySelector('span')!;
  count.style.left = `${(((left + right) / 2 - ox) / width) * 100}%`;
  count.style.top = `${(((top + bottom) / 2 - oy) / height) * 100}%`;
  for (const { x, scale } of light.source.tracks) {
    const overlay = document.createElement('img');
    overlay.alt = '';
    overlay.src = '/' + light.path;
    overlay.className = 'arrow-light';
    overlay.style.left = `${((originX + x) / width) * 100}%`;
    overlay.style.top = `${(originY / height) * 100}%`;
    overlay.style.width = `${((light.size[0] * scale) / width) * 100}%`;
    overlay.style.height = `${(light.size[1] / height) * 100}%`;
    count.before(overlay);
  }
  return anchor;
}

// Keep the arrow behind the HUD and outside its rebuilt regions. Camera changes
// only move this anchor. The compositor runs the small source transform track.
export function bindPracticeArrow(root: HTMLElement, model: GameModel, scene: VillageScene) {
  let anchor: HTMLDivElement | undefined;
  const motion: Animation[] = [];
  function stop() {
    for (const effect of motion) effect.cancel();
    motion.length = 0;
  }
  let lastStep: GameModel['guideStep'] = null;
  let lastCount = 0;
  let lastWidth = 0;
  let lastX = NaN,
    lastY = NaN;
  scene.onGuideScreen = (point) => {
    const step = model.guideStep;
    const guide = model.practiceGuide;
    if (!point || !step?.unit || step.ability || !guide?.spot) {
      if (anchor && !anchor.hidden) {
        anchor.hidden = true;
        stop();
      }
      return;
    }
    if (!anchor) {
      anchor = makePointer();
      root.prepend(anchor);
    }
    const { x, y } = point;
    if (x !== lastX || y !== lastY) {
      anchor.style.translate = `${x}px ${y}px`;
      lastX = x;
      lastY = y;
    }
    const canvas = scene.scale.canvasBounds;
    const size = guideArrowSize(canvas.width, canvas.height);
    if (size.width !== lastWidth) {
      anchor.style.width = `${size.width}px`;
      anchor.style.height = `${size.height}px`;
      anchor.style.fontSize = `${Math.max(11, (size.width / width) * source.fontSize)}px`;
      lastWidth = size.width;
    }
    const remaining = step.count - guide.placed;
    if (lastStep !== step || lastCount !== remaining) {
      anchor.querySelector('span')!.textContent = step.count > 1 ? String(remaining) : '';
      anchor.setAttribute(
        'aria-label',
        `${practiceUnitName(step.unit)}, ${remaining} left to deploy here`,
      );
      lastStep = step;
      lastCount = remaining;
    }
    if (anchor.hidden) anchor.hidden = false;
    if (model.reducedMotion) {
      if (motion.length) stop();
    } else if (!motion.length) {
      const [base, ...lights] = Array.from(anchor.querySelectorAll('img'));
      motion.push(base.animate(poses, timing));
      lights.forEach((layer, i) => motion.push(layer.animate(highlights[i], timing)));
    }
  };
}
