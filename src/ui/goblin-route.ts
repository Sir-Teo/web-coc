import source from '../../reference/hud/goblin-map-19.json' with { type: 'json' };
import { button, html, n } from './menu-controls';
import { GEM_TEXTS } from '../game/gem-costs';
import type { CampaignStageView } from './campaign-view';
import { campaignBiome } from './rea-helpers';

export const goblinAttack = source.labels.NPC_ATTACK_BUTTON;
export const goblinBadge = source.assets.tab.path;
export const goblinScore = (count: number) =>
  `<span class="goblin-score" aria-label="${source.labels.STARS_TOTAL} ${count} / ${source.pins.length * 3}"><img alt="" src="/${source.assets.star.path}">${count} / ${source.pins.length * 3}</span>`;

// The exported strip is continuous. Cut between the last and first pin of
// adjacent regions to retain the web game's regional star counters.
function routeLayout() {
  const terrain = new Map<number, string>();
  const positions: string[] = [];
  let top = 0;
  for (let start = 0, row = 2; start < source.pins.length; row += 2) {
    const region = campaignBiome(start + 1).id;
    let end = start + 1;
    while (end < source.pins.length && campaignBiome(end + 1).id === region) end++;
    const last = Math.max(...source.pins.slice(start, end).map(([, y]) => y));
    const next = Math.min(...source.pins.slice(end).map(([, y]) => y));
    const bottom = end === source.pins.length ? source.height : Math.round((last + next) / 2);
    const height = bottom - top;
    const percent = (y: number) => ((100 * y) / height).toFixed(5) + '%';
    const images = source.strips
      .filter((strip) => strip.y < bottom && strip.y + strip.height > top)
      .map(
        (strip) =>
          `<img alt="" draggable="false" data-route-src="/${strip.path}" style="top:${percent(strip.y - top)};height:${percent(strip.height)}">`,
      )
      .join('');
    terrain.set(
      start,
      `<div id="goblin-map-${start}" class="goblin-terrain" aria-hidden="true" style="grid-row:${row};aspect-ratio:${source.width}/${height}">${images}</div>`,
    );
    for (const [x, y] of source.pins.slice(start, end)) {
      positions.push(
        `--route-row:${row};--pin-x:${(100 * x) / source.width}%;--pin-y:${percent(y - top)}`,
      );
    }
    start = end;
    top = bottom;
  }
  return { terrain, positions };
}
export const goblinRoute = routeLayout();

export function routeLoot(row: CampaignStageView) {
  const amounts = (['gold', 'elixir', 'dark'] as const)
    .filter((kind) => row.loot[kind] !== undefined)
    .map(
      (kind) =>
        `<span data-route-loot="${kind}">${n(row.loot[kind]!)}<img alt="${html(GEM_TEXTS[kind])}" src="/${source.assets[kind].path}"></span>`,
    )
    .join('');
  const scout = button(
    `route-scout:${row.index}`,
    'Scout',
    'game-btn blue',
    `aria-label="Scout selected village"`,
  );
  return `<div><strong>${html(row.stage.name)} · ${html(source.labels.SINGLE_PLAYER_AVAILABLE_LOOT)}</strong><div>${amounts}</div></div>${scout}`;
}
