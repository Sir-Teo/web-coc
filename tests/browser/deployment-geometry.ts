import { expect, type Locator } from '@playwright/test';
import data from '../../reference/hud/deployment-19.json' with { type: 'json' };

/** Measure the actual transformed DOM rectangle, including selected cards and browser zoom. */
export async function checkDeploymentMeter(card: Locator, key: keyof typeof data.meters.portraits) {
  const { art, bar } = data.meters.portraits[key];
  const hero = key in data.abilities;
  const icon = (hero ? data.slots.hero_slot : data.slots.siege_slot).icon_ability.bounds;
  const faceBox = data.assets[hero ? 'hero-active' : 'siege-active'].source.crop;
  const { face, portrait, meter, fill, health, label } = await card.evaluate((el) => {
    const rect = (selector: string) => {
      const r = el.querySelector(selector)!.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    };
    return {
      face: rect('.deployment-face'),
      portrait: rect('.deployment-face > img'),
      meter: rect('.hero-health'),
      fill: rect('.hero-health i'),
      health: Number(el.querySelector('.hero-health')!.getAttribute('aria-valuenow')),
      label: el.getAttribute('aria-label'),
    };
  });
  const sx = (face[2] - face[0]) / (faceBox[2] - faceBox[0]);
  const sy = (face[3] - face[1]) / (faceBox[3] - faceBox[1]);
  const union = [
    Math.min(art[0], bar[0]),
    Math.min(art[1], bar[1]),
    Math.max(art[2], bar[2]),
    Math.max(art[3], bar[3]),
  ];
  const fit = Math.min(
    ((icon[2] - icon[0]) * sx) / (union[2] - union[0]),
    ((icon[3] - icon[1]) * sy) / (union[3] - union[1]),
  );
  // The two-row tray can be shorter without getting narrower. Fit once in screen pixels.
  const xy = [sx, sy].map(
    (scale, i) =>
      face[i] +
      ((icon[i] + icon[i + 2] - 2 * faceBox[i]) * scale - fit * (union[i] + union[i + 2])) / 2,
  );
  for (const [source, actual] of [
    [art, portrait],
    [bar, meter],
  ]) {
    for (let j = 0; j < 4; j++) {
      const axis = j % 2;
      const expected = xy[axis] + fit * source[j];
      expect(Math.abs(actual[j] - expected), `${label} edge ${j}`).toBeLessThan(0.15);
    }
  }
  const full = data.meters.fill,
    track = data.meters.track;
  const innerWidth = ((meter[2] - meter[0]) * (full[2] - full[0])) / (track[2] - track[0]);
  expect(Math.abs(fill[2] - fill[0] - (innerWidth * health) / 100), label ?? key).toBeLessThan(
    0.65,
  );
}
