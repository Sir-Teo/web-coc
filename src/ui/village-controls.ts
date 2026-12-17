import { leagueName } from './league-badge';
import queue from '../../reference/builder-menu/queue-19.json';
import village from '../../reference/hud/v19.json';
import type { GameModel } from '../game/model';
import { armyCapacityView } from './army-lineup';
import { fillScale } from './hud-state';
import { closeButton, html, n } from './menu-controls';
import { icon, resource } from './icons';
import type { BuildFilter } from './build-catalog';
import { SPARKY } from '../game/sparky-stones';

// The small silhouettes share a dark rim and a highlight along the upper edge.
// They stay readable when the label is only available via the button's name.
const drawings = {
  filter: `<path fill="#e49926" d="M4 9h40v6L29 30v10l-10 5V30L4 15z"/>
    <path fill="#ffe47c" d="M4 9q20-8 40 0-20 9-40 0z"/>
    <path d="M13 19l9 10v9" stroke="#ffdf76"/>`,
  layout: `<path fill="#649cdb" d="m4 11 13-5 14 6 13-5v30l-13 5-14-6-13 5z"/>
    <path d="m17 7 1 28m13-22v27M7 31l8-5 12 5 11-6" stroke="#d2faff" stroke-width="2"/>
    <path fill="#ffd14e" d="m13 35 4-12L35 4l9 9-19 19z"/><path fill="#ec6b52" d="m31 8 5-5 9 9-5 5z"/>
    <path fill="#ffe5a5" d="m13 35 4-12 8 9z"/><path d="M22 22 32 12" stroke="#fff8a6"/>`,
  collect: `<path fill="#a55229" d="M4 18q0-12 10-12h20q10 0 10 12v22H4z"/>
    <path fill="#ed9031" d="M4 18q0-12 10-12h20q10 0 10 12v5H4z"/>
    <path stroke="#ffcf34" stroke-width="5" d="M12 10v27m24-27v27M6 22h36"/>
    <path fill="#ffde61" d="M18 18h12v12H18z"/><path d="M24 22v4M7 41h34"/><path d="M18 10h12" stroke="#ffecaa"/>`,
};

export function villageIcon(name: keyof typeof drawings | 'army' | 'log' | 'awards') {
  if (name === 'awards') return villageArt('hud-native/v19/chief-trophy.png');
  if (name === 'log')
    return `<img class="village-icon" src="/${queue.assets.log.path}" alt="" draggable="false">`;
  if (name === 'army')
    return `<img class="village-icon" src="/${village.army.assets.edit.path}" alt="" draggable="false">`;
  return `<svg class="village-icon" aria-hidden="true" viewBox="0 0 48 48" width="34" height="34"
    fill="none" stroke="#422817" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${drawings[name]}</svg>`;
}

// The cropped face is centered in a square hit target with object-fit: contain.
// Convert hud.sc coordinates once, including the crop offset and letterboxing.
function faceLayers(control: (typeof village.controls)[number]) {
  const { role, width, height, bounds, path } = control;
  const image = `<img class="village-face" data-hud-face="${role}" src="/${path}" alt="" draggable="false">`;
  const overlay = village.overlays[role as keyof typeof village.overlays];
  if (!overlay) return { image };
  const side = Math.max(width, height);
  const percent = (n: number) => ((100 * n) / side).toFixed(4);
  const box = (x: number, y: number, w: number, size: number) =>
    `left:${percent(x - bounds[0] + (side - width) / 2)}%;top:${percent(y - bounds[1] + (side - height) / 2)}%;--field:${percent(w)}%;--text:${percent(size)}cqi`;
  const { x, y, scale, size } = overlay.notice;
  const notice = box(x, y, village.profile.assets.notice.width * scale, size * scale);
  if (!('label' in overlay)) return { image, notice };
  const {
    bounds: [l, t, r, b],
    text,
    size: font,
  } = overlay.label;
  const style = box((l + r) / 2, (t + b) / 2, r - l, font);
  return {
    image: image + `<span class="hud-caption" style="${style}">${html(text)}</span>`,
    notice,
  };
}

const faces = new Map(village.controls.map((control) => [control.role, faceLayers(control)]));
faces.set('log', {
  image: `<img class="village-face" data-hud-face="log" src="/${queue.assets.log.path}" alt="" draggable="false">`,
});

export function villageFace(
  role: 'battle' | 'build' | 'settings' | 'shop' | 'items' | 'awards' | 'edit' | 'log',
  badge?: number | '!',
) {
  const { image, notice } = faces.get(role)!;
  return badge && notice
    ? image + `<b class="notification" aria-hidden="true" style="${notice}">${badge}</b>`
    : image;
}

/** The portrait and both text fields open the same profile. The badge
 * carries the chief level, while the second line follows the Town Hall. */
export function villageProfile(model: GameModel, portrait: string) {
  const { level, into, needed } = model.chiefProgress;
  const xp = needed ? `${n(into)} of ${n(needed)} XP to level ${level + 1}` : 'Maximum level';
  const { assets, townHall } = village.profile;
  const hall = html(townHall.replace('<level>', String(model.townhallLevel)));
  return `<header class="player-hud">
    <button class="village-profile" data-action="achievements" aria-label="Chief level ${level}, ${xp}"
      aria-description="${html(model.chiefName)} · ${hall} · Open profile" title="${xp}">
      <span class="profile-face">
        <img class="village-portrait" alt="" draggable="false" src="${portrait}">
        <span class="level-shield${level >= 100 ? ' three-digits' : ''}"><img alt="" draggable="false" src="/${assets.level.path}"><b>${level}</b></span>
      </span>
      <span class="player-info"><span class="player-name">${html(model.chiefName)}</span><span class="player-hall">${hall}</span></span>
    </button>
  </header>`;
}

export function chiefXpLine(model: GameModel) {
  const { level, into, needed } = model.chiefProgress;
  const progress = needed ? `${n(into)} of ${n(needed)} XP` : 'Maximum chief level';
  return `<div class="chief-xp"><div class="journey-bar" role="progressbar" aria-label="Chief experience"
    aria-valuemin="0" aria-valuemax="${needed || 1}" aria-valuenow="${needed ? into : 1}" aria-valuetext="${progress}">
    <i style="transform:${fillScale(needed ? (into / needed) * 100 : 100)}"></i></div>
    <small>${needed ? `${n(into)} / ${n(needed)} XP to level ${level + 1}` : progress}</small></div>`;
}

export function villageRoster(model: GameModel, expanded: boolean, cards: string) {
  const { label, assets } = village.army;
  const { amount: size, limit: capacity, description, meter } = armyCapacityView(model, 'troops');
  const arrow = expanded ? assets.close : assets.open;
  const manage = `<div class="army-label">
    <button class="train-add" data-action="army" aria-label="${html(label)}"
      data-capacity-state="${meter.state}" aria-description="${size} of ${capacity} housing spaces. ${description}">
      ${villageIcon('army')}<span class="army-housing"><span class="army-manage-label">${html(label)}</span>${size}/${capacity}</span>
    </button>
  </div>`;
  if (model.state.settings.compactVillage) return manage;
  return `${manage}
  <button class="roster-toggle" data-action="toggle-roster" aria-label="Army roster" aria-expanded="${expanded}" aria-controls="village-roster">
    <img src="/${arrow.path}" alt="" draggable="false">
  </button>
  <div class="army-tray" id="village-roster">${cards || '<span class="roster-empty">No troops prepared</span>'}</div>`;
}

export function villageActivities(model: GameModel, ready: number) {
  const trophies = `${html(leagueName(model.league.name))} · ${n(model.state.trophies)} trophies`;
  const actions = [
    ['inventory', 'Magic items', 'items', 'Items'],
    ['achievements', `Achievements${ready ? `, ${ready} ready to claim` : ''}`, 'awards', 'Awards'],
    ['edit', 'Edit village layout', 'edit', 'Edit'],
    ['battle-log', 'Battle log', 'log', 'Log'],
  ] as const;
  return `<nav class="left-tools" aria-label="Village activities">${actions
    .map(
      ([action, label, face, caption]) =>
        `<button class="hud-art-button square-btn" data-action="${action}" aria-label="${label}"
      ${face === 'awards' ? `aria-description="${trophies}" title="${trophies}"` : `title="${label}"`}>
      ${villageFace(face, face === 'awards' ? ready : 0)}<span class="tool-label">${caption}</span>
    </button>`,
    )
    .join('')}</nav>`;
}

export function villageArt(path: string) {
  // Prioritize the persistent controls over building thumbnails below the fold.
  return `<img class="village-icon" fetchpriority="high" src="/assets/${path}" alt="" draggable="false">`;
}

export const BUILD_LINKS = [
  ['builders', 'Upgrades', 'magic-items-native/hammer-of-building.png'],
  ['research', 'Research', 'catalog-native/laboratory/level-1.png'],
  ['heroes', 'Heroes', 'catalog-native/hero-hall/level-1.png'],
  ['blacksmith', 'Gear', 'catalog-native/blacksmith/level-1.png'],
  ['pets', 'Pets', 'catalog-native/pet-house/level-1.png'],
] as const;

export function buildTools() {
  const links = BUILD_LINKS.map(
    ([panel, label, path]) =>
      `<button class="game-btn" data-action="build-menu:${panel}" title="${label}" aria-label="${label}">${villageArt(path)}<span>${label}</span></button>`,
  );
  links.push(
    `<button class="game-btn" data-action="build-edit" title="Layout" aria-label="Layout">${villageIcon('layout')}<span>Layout</span></button>`,
  );
  return `<nav class="build-tools" aria-label="Village improvements">${links.join('')}</nav>`;
}

export function buildHeader(
  tab: string,
  decorations: string,
  treasure: string,
  filtered: boolean,
  builders: { free: number; total: number },
  stones: number,
) {
  const fancy = tab === SPARKY.texts.tab;
  const { texts, module, supercharge, assets } = SPARKY;
  const description = fancy
    ? texts.description
        .replace('<num1>', n(module))
        .replace('<num2>', n(supercharge))
        .replaceAll('<resource>', texts.name)
    : '';
  const filter =
    tab === decorations || tab === treasure || fancy
      ? ''
      : `<button class="build-filter-toggle" data-action="build-filter" data-filtered="${filtered}" aria-label="Filter buildings" aria-haspopup="dialog" title="Filter buildings${filtered ? ' · Active' : ''}">${villageIcon('filter')}</button>`;
  const counter = fancy
    ? `<span class="fancy-wallet"><img src="/${assets.stone.path}" alt="${html(texts.name)}">${n(stones)}</span>`
    : `<span class="build-availability" title="${builders.free} of ${builders.total} builders free">${icon('Hammer', 15)} ${builders.free}/${builders.total}<span class="visually-hidden"> builders free</span></span>`;
  const tabs = [
    ['All', 'shop-native/v19/all.png'],
    ['Resources', 'shop-native/v19/resources.png'],
    ['Army', 'shop-native/v19/army.png'],
    ['Defenses', 'shop-native/v19/defenses.png'],
    ['Traps', 'buildings/bomb.webp'],
    [decorations, 'shop-native/v19/decorations.png'],
    [texts.tab, 'shop-native/v19/sapphire.png'],
    [treasure, 'shop-native/v19/treasure.png'],
  ]
    .map(
      ([
        name,
        art,
      ]) => `<button data-action="tab:${name}" class="tab${tab === name ? ' active' : ''}"
      id="shop-tab-${name.toLowerCase()}" role="tab" aria-selected="${tab === name}" title="${name}"
      aria-label="${name}" tabindex="${tab === name ? 0 : -1}" aria-controls="shop-category-panel">${villageArt(art)}<span>${name}</span></button>`,
    )
    .join('');
  const theme = fancy
    ? 'sapphire'
    : tab === decorations
      ? 'deco'
      : tab === treasure
        ? 'treasure'
        : 'buildings';
  const title = tab === 'All' ? 'Buildings' : fancy ? texts.title : tab;
  const hint = fancy ? `<p class="fancy-description">${html(description)}</p>` : '';
  return `<header class="drawer-head"><h2 data-shop-heading="${theme}" tabindex="-1">${html(title)}</h2>${hint}${counter}${filter}
    <div class="shop-tabs" role="tablist" aria-label="Building category">${tabs}</div>
    ${closeButton('drawer')}</header>`;
}

export function filterPanel(filter: BuildFilter, count: number) {
  const option = (value: string, label: string, selected: boolean, art = '') =>
    `<button class="game-btn" data-action="build-choice:${value}" aria-pressed="${selected}">${art}${label}</button>`;
  const payments = [
    ['any', 'All'],
    ['gold', 'Gold'],
    ['elixir', 'Elixir'],
    ['dark', 'Dark'],
    ['gems', 'Gems'],
  ]
    .map(([kind, label]) =>
      option(kind, label, filter.payment === kind, kind === 'any' ? '' : resource(kind)),
    )
    .join('');
  return `<div class="modal-body build-filter-body">
    <fieldset><legend>Pay with</legend><div>${payments}</div></fieldset>
    <fieldset><legend>Sort by</legend><div>
      ${option('default', 'Default', filter.order === 'default')}
      ${option('time', 'Time', filter.order === 'time', icon('Clock3', 16))}
      ${option('cost', 'Cost', filter.order === 'cost', icon('Coins', 17))}
      <button class="game-btn" data-action="build-choice:reverse" aria-label="${filter.descending ? 'Descending' : 'Ascending'}" title="Reverse order" ${filter.order === 'default' ? 'disabled' : ''}>${icon(filter.descending ? 'ArrowBigDown' : 'ArrowBigUp', 21)}</button>
    </div></fieldset>
    <button class="build-ready" data-action="build-choice:ready" aria-pressed="${filter.ready}"><span>${filter.ready ? icon('Check', 19) : ''}</span>Ready now<small>Only projects you can start immediately</small></button>
  </div><footer class="modal-footer build-filter-apply">
    <button class="game-btn stone" data-action="build-choice:reset">Reset</button>
    <button class="game-btn green" data-action="build-apply">Show ${count} ${count === 1 ? 'project' : 'projects'}</button>
  </footer>`;
}
