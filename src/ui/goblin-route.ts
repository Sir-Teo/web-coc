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
        // Relative top percentages collapse to zero on WebKit's max-content rows.
        // Derive both axes from the strip's known source width and the map container.
        `--route-row:${row};--pin-x:${(100 * x) / source.width}%;--pin-y:${(100 * (y - top)) / source.width}cqw`,
      );
    }
    start = end;
    top = bottom;
  }
  return { terrain, positions };
}
export const goblinRoute = routeLayout();

// Place live text and icons in the local coordinates of each map.sc plate.
const pct = (v: number, size: number) => ((v * 100) / size).toFixed(4) + '%';
function slot([x, y, right, bottom]: number[], [l, t, r, b]: number[]) {
  return `right:${pct(right - r, right - x)};top:${pct(t - y, bottom - y)};width:${pct(r - l, right - x)};height:${pct(b - t, bottom - y)}`;
}

export function routeHeading(stars: number) {
  const { heading, layout, labels, stars: total } = source;
  const { plate, fields } = total;
  const [start, , end] = layout.content_area.bounds;
  const origin = layout.singleplayer_header.x;
  const x = origin + heading.stars_asset.x;
  const track = [start, plate[1], end, plate[3]];
  const [left, , right] = heading.TID_SINGLEPLAYER.bounds;
  const title = slot(track, [origin + left, plate[1], origin + right, plate[3]]);
  const counter = slot(track, [x + plate[0], plate[1], x + plate[2], plate[3]]);
  return `<div class="goblin-heading">
    <strong style="${title}">${html(labels.SINGLEPLAYER)}</strong>
    <div class="goblin-total" style="${counter}">
      <span style="${slot(plate, fields.TID_STARS_TOTAL.bounds)}">${html(labels.STARS_TOTAL)}</span>
      <b style="${slot(plate, fields.star_amount.bounds)}">${stars} / ${source.pins.length * 3}</b>
    </div>
  </div>`;
}

function levelWarning(level: number) {
  const { labels, warning } = source;
  const text = labels.SINGLE_PLAYER_LEVEL_WARNING.replace('<number>', String(level));
  const [l, , r] = warning.plate;
  const [left, , right] = warning.fields.warning_text.bounds;
  // Keep the line box beside the portrait, allowing it to wrap on narrow screens.
  return `<div class="goblin-warning" style="padding-inline:${pct(left - l, r - l)} ${pct(r - right, r - l)}">
    <strong>${html(labels.SINGLE_PLAYER_LEVEL_WARNING_HEADER)}</strong>
    <span>${html(text)}</span>
  </div>`;
}

export function routeLoot(row: CampaignStageView, townHall: number) {
  const { regular, dark } = source.available;
  const panel = row.loot.dark === undefined ? regular : dark;
  const { fields, plate, icons } = panel;
  const amount = (kind: 'gold' | 'elixir' | 'dark', bounds: number[], icon: number[]) =>
    `<span data-route-loot="${kind}" style="${slot(plate, bounds)}">${n(row.loot[kind]!)}</span>` +
    `<img alt="${html(GEM_TEXTS[kind])}" style="${slot(plate, icon)}" src="/${source.assets[kind].path}">`;
  const recommendation = row.stage.recommendedTownHall;
  const scout = button(
    `route-scout:${row.index}`,
    'Scout',
    'game-btn blue',
    `aria-label="Scout selected village" aria-description="${html(row.stage.name)}"`,
  );
  return `${recommendation && townHall < recommendation ? levelWarning(recommendation) : ''}
    <div class="goblin-rewards">
      <strong style="${slot(plate, fields.TID_SINGLE_PLAYER_AVAILABLE_LOOT.bounds)}">${html(row.stage.name)} · ${html(source.labels.SINGLE_PLAYER_AVAILABLE_LOOT)}</strong>
      ${amount('gold', fields.single_player_loot_gold.bounds, icons.gold)}
      ${amount('elixir', fields.single_player_loot_elixir.bounds, icons.elixir)}
      ${panel === dark ? amount('dark', dark.fields.single_player_loot_dark_elixir.bounds, dark.icons.dark) : ''}
    </div>${scout}`;
}
