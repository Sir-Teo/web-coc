import landmarks from '../../reference/campaign/map-landmarks.json';
import points from '../../reference/campaign/map-points.json';
import { NATIVE_CAMPAIGN } from '../game/native-campaign';

const positions: Record<string, number[]> = points;
const art = '/assets/hud-native';
const mapWidth = 512;
const mapHeight = 7680;
const villages = NATIVE_CAMPAIGN.flatMap((v, index) =>
  v.family === 'goblin' && positions[v.stage] ? [{ v, index, point: positions[v.stage] }] : [],
);
const tiles = Array.from({ length: 15 }, (_, i) =>
  `<img class="goblin-map-tile" src="${art}/map-${i}.webp" width="512" height="512" alt="" loading="${i ? 'lazy' : 'eager'}" draggable="false">`,
).join('');

export function goblinMapScore(stars: readonly number[]) {
  return { earned: villages.reduce((total, { index }) => total + (stars[index] ?? 0), 0), maximum: villages.length * 3 };
}

/** Anchors are in the map export's 512 × 7680 coordinate system. The name, stars
 * and Attack button are independent placements relative to each marker origin. */
export function goblinMapMarkup(
  stars: readonly number[],
  isOpen: (i: number) => boolean,
  selected: number | null,
  escape: (s: string) => string,
) {
  const placeNames = landmarks.map(({ name, x, y, size }) =>
    `<span class="goblin-map-landmark" aria-hidden="true" style="left:${100 * x / mapWidth}%;top:${100 * y / mapHeight}%;--label-size:${size}">${escape(name)}</span>`,
  ).join('');
  const pins = villages.map(({ v, index, point: [x, y] }) => {
    const name = escape(v.name);
    const open = isOpen(index);
    const active = index === selected;
    const score = stars[index] ?? 0;
    const face = open ? (active ? 'open' : 'inactive') : (active ? 'locked-selected' : 'locked');
    const earnedStars = open && score > 0 ? `<span class="map-pin-stars" aria-hidden="true">${[0, 1, 2].map(s =>
      `<img src="${art}/map-star-${s < score ? 'earned' : 'empty'}.webp" alt="" draggable="false">`).join('')}</span>` : '';
    const attack = active && open
      ? `<button class="map-pin-attack" data-action="map-attack:${index}" aria-label="Attack ${name}">Attack</button>`
      : '';
    return `<div class="goblin-map-marker${active ? ' selected' : ''}${open ? '' : ' locked'}" style="left:${100 * x / mapWidth}%;top:${100 * y / mapHeight}%">
      <button type="button" class="goblin-map-pin${open ? '' : ' locked'}" data-map-stage="${index}" data-action="map-select:${index}" aria-pressed="${active}" aria-label="Select ${name}, ${open ? score + ' of 3 stars' : 'locked'}">
        <img class="map-pin-face" src="${art}/village-${face}.webp" alt="" draggable="false"><span class="goblin-map-name">${name}</span>${earnedStars}
      </button>${attack}</div>`;
  }).join('');
  return `<div class="goblin-map-scroll" role="region" aria-label="Single Player map" tabindex="0"><div class="goblin-map-canvas">${tiles}${placeNames}${pins}</div></div>`;
}
