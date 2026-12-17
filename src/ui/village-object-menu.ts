import flags from '../../reference/hud/hero-banners-19.json';
import { HERO_KINDS } from '../game/native-hero-data';
import { heroRosterIcon } from './roster-art';
import menu from '../../reference/hud/building-menu-19.json';
import { PLACED_OBJECTS, type Decoration } from '../game/decorations';
import { OBSTACLES, SHOVEL_FULL, type Obstacle, type StashedObstacle } from '../game/obstacles';
import { formatTime, type GameModel } from '../game/model';
import { GEM_TEXTS } from '../game/gem-costs';
import { MAGIC_ITEMS } from '../game/magic-items';
import { buildingButton } from './building-menu';
import { effectAction } from './charge-effects';
import { button, html, n, setText } from './menu-controls';
import { icon, resource } from './icons';
import { shopPurchasePresentation } from './hud-state';
import { SHOVEL } from './object-decision';
import { projectTime } from './project-time';

const texts = menu.objects;

function objectMenu(
  m: GameModel,
  item: Decoration | Obstacle,
  state: 'placed' | 'fixed' | 'movable' | 'clearing',
  details: string,
  actions: string,
) {
  const placed = state === 'placed';
  const d = (placed ? PLACED_OBJECTS : OBSTACLES)[item.kind];
  const banner = placed && PLACED_OBJECTS[item.kind].defender;
  const type = banner ? 'banner' : placed ? 'decoration' : 'obstacle';
  const anchor = placed ? 'decoration-' + item.id : -item.id;
  const layout = m.editing ? 'editor-building' : 'building-menu';
  return `<section class="building-context world-object-context obstacle-context ${placed ? 'decoration-context' : ''} ${layout}" data-anchor="${anchor}" data-object-kind="${item.kind}" data-object-state="${state}" aria-label="${html(d.name)} ${type} controls">
    <img class="context-art" src="/${d.art.path}" alt="">
    <div class="context-info"><div class="building-caption"><h2>${html(d.name)}</h2></div>
      <small class="visually-hidden">${d.size}×${d.size} tiles · ${banner ? 'Defensive post' : placed ? 'Purely ornamental' : 'No builder needed'}</small>${details}
    </div>
    <div class="context-actions">${actions}</div>
    ${button('cancel', icon('X', 18), 'context-close', `aria-label="Close ${type}"`)}
  </section>`;
}

function moveButton(action: string, name: string) {
  return buildingButton(
    'move',
    action,
    'Move',
    'game-btn blue',
    `aria-label="Move ${html(name)}" title="Free move"`,
  );
}

export function decorationMenu(m: GameModel, item: Decoration) {
  const { kind, id } = item,
    d = PLACED_OBJECTS[kind];
  if (d.defender) {
    const hero = m.heroProgress(d.defender);
    const canSwap = !m.editing && HERO_KINDS.some(kind => m.canAssignBanner(kind, id));
    const swap = canSwap ? buildingButton('utility', 'banner-assign:' + id,
      `<img src="${heroRosterIcon(d.defender)}" alt="">
       <span>${hero?.level ?? ''}</span><img src="/${flags.assets.swap.path}" alt="">`,
      'game-btn banner-swap', `aria-label="${flags.labels.HERO_SWAP}" title="${flags.labels.HERO_SWAP}"`) : '';
    return objectMenu(m, item, 'placed', '',
      moveButton('decoration-move:' + id, d.name) + swap +
      buildingButton('store', 'banner-remove:' + id, 'Remove', 'game-btn stone',
        'aria-label="Return banner to Hero Hall"'));
  }
  const stored = m.stashedDecorations[kind] ?? 0;
  const count = `Owned ${m.decorationCount(kind)}/${d.max}${stored ? ' · ' + stored + ' in Shop' : ''}`;
  return objectMenu(
    m,
    item,
    'placed',
    `<small class="object-meta">${count}</small>`,
    moveButton('decoration-move:' + id, d.name) +
      buildingButton(
        'store',
        'decoration-stash:' + id,
        html(texts.stash),
        'game-btn stone',
        `aria-label="Stash ${html(d.name)}" aria-description="Return to Build for free replacement"`,
      ) +
      effectAction(m, id, item.chargeEffect),
  );
}

function obstacleProgress(m: GameModel, o: Obstacle) {
  if (!o.removeEnd || o.removeStart === undefined) return 0;
  return Math.round(
    Math.max(
      0,
      Math.min(100, ((m.clock - o.removeStart) / Math.max(1, o.removeEnd - o.removeStart)) * 100),
    ),
  );
}

function finishView(m: GameModel, o: Obstacle) {
  const price = m.finishCost({ upgradeEnd: o.removeEnd });
  const short = m.state.gems < price;
  const reason = short ? `Need ${n(price - m.state.gems)} more gems` : 'Finish clearing now';
  return {
    price,
    short,
    reason,
    label: `Finish clearing ${OBSTACLES[o.kind].name} for ${price} gems`,
  };
}

function clearingActions(m: GameModel, o: Obstacle) {
  const d = OBSTACLES[o.kind];
  const { price, short, reason, label } = finishView(m, o);
  const time = formatTime((o.removeEnd! - m.clock) / 1000);
  return (
    buildingButton(
      'speed_up',
      'obstacle-finish:' + o.id,
      `<span class="object-price"><i data-obstacle-finish-price>${price}</i></span><span>Finish</span><small data-obstacle-time="${o.id}">${time}</small><small class="context-quote-note" data-obstacle-finish-note>${short ? 'Need gems' : ''}</small>`,
      'game-btn green',
      `data-obstacle-finish data-quote-state="${short ? 'short' : 'ready'}" ${short ? 'disabled' : ''} aria-label="${html(label)}" aria-description="${html(reason)}" title="${html(reason)}"`,
    ) +
    buildingButton(
      'cancel',
      'obstacle-cancel:' + o.id,
      `<span>${html(GEM_TEXTS.cancel)}</span><small class="object-refund">Refund<span>${resource(d.resource)} ${n(d.cost)}</span></small>`,
      'game-btn stone',
      `aria-label="Cancel clearing ${html(d.name)}" aria-description="Refund ${n(d.cost)} ${GEM_TEXTS[d.resource]}"`,
    )
  );
}

function removeButton(m: GameModel, o: Obstacle) {
  const d = OBSTACLES[o.kind];
  const quote = shopPurchasePresentation({
    resource: d.resource,
    cost: d.cost,
    balance: m.state[d.resource],
    capacity: m.resourceCap(d.resource),
  });
  const note =
    quote.state === 'storage'
      ? 'Upgrade storage'
      : quote.state === 'short'
        ? `Need ${GEM_TEXTS[d.resource]}`
        : '';
  const reason =
    quote.state === 'storage'
      ? 'Upgrade storage to hold the removal cost.'
      : quote.state === 'short'
        ? `Not enough ${GEM_TEXTS[d.resource]} — review a gem offer.`
        : 'Clear without using a builder.';
  return buildingButton(
    `clear_${d.resource}`,
    'obstacle-remove:' + o.id,
    `<span class="object-price">${m.editing ? resource(d.resource) : ''}${n(d.cost)}</span><span>${html(texts.remove)}</span>
    <small>${icon('Clock3', 12)} ${projectTime(d.seconds)}</small>${note ? `<small class="context-quote-note">${note}</small>` : ''}`,
    'game-btn stone',
    `data-quote-state="${quote.state}" ${quote.canPurchase ? '' : 'disabled'} aria-label="Remove ${html(d.name)}" aria-description="${n(d.cost)} ${GEM_TEXTS[d.resource]} · ${html(reason)}" title="${html(reason)}"`,
  );
}

export function obstacleMenu(m: GameModel, o: Obstacle) {
  const d = OBSTACLES[o.kind];
  const reward =
    d.loot === 'gems'
      ? d.lootCount === undefined
        ? 'Possible gem reward'
        : `${n(d.lootCount)} gems when cleared`
      : 'No gem reward';
  const state = o.removeEnd ? 'clearing' : o.movable ? 'movable' : 'fixed';
  const shovels = m.magicItemCount(SHOVEL);
  let details = `<small class="object-meta">${reward}</small>`;
  let actions = '';
  if (o.removeEnd) {
    details += `<progress class="context-job-progress" data-obstacle-progress max="100" value="${obstacleProgress(m, o)}" aria-label="Clearing progress"></progress>`;
    actions = clearingActions(m, o);
  } else {
    actions = removeButton(m, o);
    if (o.movable) {
      actions +=
        moveButton('obstacle-move:' + o.id, d.name) +
        buildingButton(
          'store',
          'obstacle-stash:' + o.id,
          html(texts.stash),
          'game-btn stone',
          `aria-label="Stash ${html(d.name)}" aria-description="Place again from Edit, Layouts"`,
        ) +
        effectAction(m, -o.id, o.chargeEffect);
    } else if (shovels) {
      const full = m.shovelLimitReached;
      if (full) details += '<small class="context-job-label">Shovel limit reached</small>';
      actions += buildingButton(
        'magic_item_upgrade',
        'obstacle-shovel:' + o.id,
        `<img src="/${MAGIC_ITEMS[SHOVEL].icon!.path}" alt=""><span>Use Shovel</span><small>${shovels} held</small>`,
        'game-btn blue object-shovel',
        `aria-label="Make movable with a Shovel of Obstacles" aria-description="${full ? html(SHOVEL_FULL) : 'Use one Shovel to permanently unlock movement'}" ${full ? 'disabled' : ''}`,
      );
    } else details += '<small class="context-job-label">Shovel needed to move</small>';
  }
  return objectMenu(m, o, state, details, actions);
}

export function updateObstacleTimer(m: GameModel, el: HTMLElement, o: Obstacle) {
  if (!o.removeEnd) return;
  setText(el, formatTime((o.removeEnd - m.clock) / 1000));
  const finish = el.closest<HTMLButtonElement>('[data-obstacle-finish]');
  if (!finish) return;
  const { price, short, reason, label } = finishView(m, o);
  if (finish.disabled !== short) finish.disabled = short;
  const state = short ? 'short' : 'ready';
  if (finish.dataset.quoteState !== state) finish.dataset.quoteState = state;
  setText(finish.querySelector('[data-obstacle-finish-price]'), String(price));
  setText(finish.querySelector('[data-obstacle-finish-note]'), short ? 'Need gems' : '');
  for (const [key, value] of [
    ['aria-label', label],
    ['aria-description', reason],
    ['title', reason],
  ])
    if (finish.getAttribute(key) !== value) finish.setAttribute(key, value);
  const progress = finish
    .closest('.world-object-context')
    ?.querySelector<HTMLProgressElement>('[data-obstacle-progress]');
  if (progress) {
    const value = obstacleProgress(m, o);
    if (progress.value !== value) progress.value = value;
  }
}

export function obstacleInventory(m: GameModel) {
  const stash = m.state.stashedObstacles;
  if (!m.editing || !stash?.length) return '';
  // Only group interchangeable objects. Keep hidden and visible purchases distinct.
  const groups = new Map<string, { item: StashedObstacle; count: number }>();
  for (const item of stash) {
    const key = item.kind + ':' + item.chargeEffect;
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { item, count: 1 });
  }
  const cards = Array.from(groups.values(), ({ item, count }) => {
    const d = OBSTACLES[item.kind];
    const effect =
      item.chargeEffect === undefined
        ? ''
        : item.chargeEffect
          ? ' · Effect on'
          : ' · Effect hidden';
    return button(
      'obstacle-restore:' + item.id,
      `<img src="/${d.art.path}" alt=""><span>${html(d.name)} × ${count}<small>Place free${effect}</small></span>`,
      'game-btn stone',
    );
  });
  return `<section class="obstacle-inventory"><h2>Stashed obstacles (${stash.length})</h2><div>${cards.join('')}</div></section>`;
}
