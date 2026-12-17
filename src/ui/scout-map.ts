import { NATIVE_CAMPAIGN, NATIVE_COMBAT, nativeBuildings } from '../game/native-campaign';
import { BUILD_MIN } from '../game/grid';
import { isTrap } from '../game/data';
import { npcArt } from '../game/npc-buildings';
import { scoutDefenseName, scoutDefenseSummary, visibleScoutDefense } from './scout-view';

// Both maps share the same crop. Hidden placements must not even affect the bounds.
function frame(index: number) {
  const shown = NATIVE_CAMPAIGN[index].buildings.flatMap(([id, x, y], slot) =>
    id === 1000019
      ? []
      : [{ id, slot, x: x + BUILD_MIN, y: y + BUILD_MIN, size: NATIVE_COMBAT[id].size }],
  );
  if (!shown.length) return { shown, side: 48, left: 0, top: 0 };
  const minX = Math.min(...shown.map((b) => b.x)),
    minY = Math.min(...shown.map((b) => b.y)),
    maxX = Math.max(...shown.map((b) => b.x + b.size)),
    maxY = Math.max(...shown.map((b) => b.y + b.size));
  const side = Math.max(14, maxX - minX + 3, maxY - minY + 3);
  return { shown, side, left: (minX + maxX - side) / 2, top: (minY + maxY - side) / 2 };
}

const thumbnails = new Map<number, string>();
export function campaignMapSource(index: number) {
  const cached = thumbnails.get(index);
  if (cached) return cached;
  const { left, top, side, shown } = frame(index);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${side} ${side}">
    <pattern id="grass" patternUnits="userSpaceOnUse" width="4" height="4">
      <path fill="#7da748" d="M0 0H4V4H0z"/><path fill="#86ae50" d="M0 0H2V2H0zM2 2H4V4H2z"/>
    </pattern>
    <rect x="${left}" y="${top}" width="${side}" height="${side}" fill="url(#grass)"/>
    ${shown
      .map(({ id, x, y, size }) => {
        const color =
          id === 1000010
            ? '#c0b9a9'
            : [1000001, 1000017, 1000069].includes(id)
              ? '#ffcd55'
              : '#d9c996';
        return `<rect x="${x + 0.06}" y="${y + 0.06}" width="${size - 0.12}" height="${size - 0.12}" rx=".22" stroke="#494426" stroke-width=".11" fill="${color}"/>`;
      })
      .join('')}</svg>`;
  const url =
    typeof URL.createObjectURL === 'function' && typeof Blob === 'function'
      ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
      : `data:image/svg+xml,${encodeURIComponent(svg)}`;
  thumbnails.set(index, url);
  return url;
}

export function scoutMap(
  index: number,
  escapedName: string,
  portrait: (kind: string, level: number) => string,
) {
  const { left, top, side, shown } = frame(index);
  const buildings = nativeBuildings(index);
  const groups = scoutDefenseSummary(index);
  const percent = (tiles: number) => ((100 * tiles) / side).toFixed(3) + '%';
  const markers = shown
    .map(({ slot, x, y, size }) => {
      const b = buildings[slot];
      if (b.kind === 'wall' || isTrap(b.kind)) return '';
      const group = visibleScoutDefense(b)
        ? groups.findIndex((g) => g.name === scoutDefenseName(b))
        : -1;
      const art = b.npc && npcArt(b.npc);
      const src =
        art && 'asset' in art
          ? art.asset
          : art && 'export' in art
            ? '/assets/buildings/goblin-native/' + art.export + '.png'
            : portrait(b.kind, b.level);
      return `<img class="scout-marker" alt="" draggable="false" src="${src}" ${group < 0 ? '' : `data-defense-group="${group}"`} style="left:${percent(x - left)};top:${percent(y - top)};width:${percent(size)};height:${percent(size)}">`;
    })
    .join('');
  return `<div class="scout-board"><img class="campaign-scout-map" src="${campaignMapSource(index)}" alt="${escapedName} base layout" width="320" height="320">${markers}</div>
    <small role="status" data-map-caption>${groups.length ? 'Tap a defense to locate it' : 'Layout overview'}</small>`;
}

export function highlightScoutGroup(root: HTMLElement, key: string) {
  const button = root.querySelector<HTMLButtonElement>(
    `[data-action="scout-highlight:${Number(key)}"]`,
  );
  const board = root.querySelector<HTMLElement>('.scout-board');
  if (!button || !board) return;
  const active = button.getAttribute('aria-pressed') !== 'true';
  root
    .querySelector('[data-action^="scout-highlight:"][aria-pressed="true"]')
    ?.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-pressed', String(active));
  for (const marker of Array.from(board.querySelectorAll<HTMLElement>('[data-defense-group]')))
    marker.classList.toggle('located', active && marker.dataset.defenseGroup === key);
  root.querySelector('[data-map-caption]')!.textContent = active
    ? button.querySelector('[data-scout-defense-heading]')!.textContent
    : 'Tap a defense to locate it';
  if (active) board.parentElement!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
