import { labels as snackLabels } from '../../reference/hud/snacks-19.json';
import { isSnack } from '../game/snacks';
import { snackClock, snackControls, patchSnackClocks } from './snacks';
import data from '../../reference/hud/inventory-19.json';
import { MAGIC_ITEMS, MORSEL, validMagicItem } from '../game/magic-items';
import { GEM_TEXTS } from '../game/gem-costs';
import { OBSTACLES } from '../game/obstacles';
import { formatTime as time, type GameModel } from '../game/model';
import { button, html, n, setText } from './menu-controls';
import { resource, icon } from './icons';
import {
  inventoryIcon,
  inventoryStock,
  magicInventoryView,
  magicInventorySummary,
} from './magic-inventory';
import { morselControls } from './morsel';

const labels = data.labels;
const art = '/assets/hud-native/v19/inventory-';

function tile(
  m: GameModel,
  { kind, held, running }: ReturnType<typeof inventoryStock>[number],
  selected: string,
) {
  const d = MAGIC_ITEMS[kind];
  const snack = isSnack(kind) && (held || running);
  const timer = isSnack(kind) ? m.state.snacks?.[kind] : undefined;
  const uses = kind === MORSEL ? m.morselBattles : timer?.uses;
  const style = snack ? (running ? 'active' : 'snack') : held || running ? 'held' : 'empty';
  const deadline = !running && (kind === MORSEL ? m.state.morsels?.autoAt[0] : timer?.autoAt[0]);
  const end = deadline || timer?.end;
  const queued = running && (kind === 'castle-slice' || kind === 'loot-cart-lolly');
  const state = queued
    ? snackLabels.WAITING
    : deadline
      ? snackLabels.STORAGE_ITEM_USES_EXPIRES
      : running && snack
        ? uses
          ? snackLabels.STORAGE_ITEM_USES_LEFT
          : snackLabels.STORAGE_ITEM_USES_ACTIVE
        : '';
  const count = end
    ? snackClock(end, m.clock)
    : uses
      ? n(uses)
      : running && snack
        ? 'Ready'
        : `${held}/${d.max}`;
  const badge =
    snack && !running
      ? `<small>${labels.BOOSTER_USE_BUTTON}</small>`
      : running && !uses
        ? `<img class="inventory-clock" src="${art}clock.png" alt="">`
        : '';
  return button(
    `item-view:${kind}`,
    `${inventoryIcon(kind)}${badge}
      <b>${state ? `<span class="snack-label">${html(state)}</span>` : ''}${count}</b>`,
    `inventory-tile inventory-tile-${style}`,
    `aria-label="${html(d.name)}, ${held} of ${d.max}${running ? ', active' : ''}" title="${html(d.name)}" aria-pressed="${kind === selected}" aria-controls="inventory-detail"`,
  );
}

export function inventoryWindow(m: GameModel, selected?: string) {
  const kinds = inventoryStock(m).sort((a, b) => a.rank - b.rank);
  const summary = magicInventorySummary(m, kinds);
  const kind = selected && validMagicItem(selected) ? selected : kinds[0].kind;
  const tray = kinds.map((item) => tile(m, item, kind)).join('');
  const card = detail(m, kind);
  const footer = `<footer class="inventory-summary">
      <span><b data-inventory-held>${n(summary.held)}</b> ${summary.held === 1 ? 'item' : 'items'} · <b data-inventory-owned>${summary.owned}</b>/${kinds.length} kinds<br><b data-inventory-active>${summary.active}</b> active</span>
      <span><img src="${art}gems.png" alt="Gems"><b data-inventory-gems>${n(m.state.gems)}</b></span>
      ${button('trader', 'Weekly Deals', 'game-btn orange')}
    </footer>`;
  const body = `<div class="modal-body magic-items-body inventory-body">
    <div class="inventory-tray" role="group" aria-label="${labels.TAB_TREASURY_BOOSTERS}">${tray}</div>
    ${card}
    ${footer}
  </div>`;
  return {
    body,
    kind,
    card,
    footer,
    tray: tray.replace('aria-pressed="true"', 'aria-pressed="false"'),
  };
}

/** Selection changes only the detail pane. Keep decoded tiles and the tray scroll position. */
export function selectInventoryTile(
  root: HTMLElement,
  before: ReturnType<typeof inventoryWindow> | undefined,
  view: ReturnType<typeof inventoryWindow> | undefined,
) {
  if (!before || !view || before.tray !== view.tray || before.footer !== view.footer) return false;
  const { kind } = view;
  const previous = root.querySelector('.inventory-tile[aria-pressed="true"]');
  const next = root.querySelector(`.inventory-tile[data-action="item-view:${kind}"]`);
  const card = root.querySelector('#inventory-detail');
  const tray = next?.parentElement;
  if (!previous || !next || !card || !tray) return false;
  // During pane replacement WebKit can clamp a scrolled tray to the
  // temporary layout with no detail row. Restore before revealing the tile.
  const offset = tray.scrollTop;
  if (previous !== next) {
    previous.setAttribute('aria-pressed', 'false');
    next.setAttribute('aria-pressed', 'true');
  }
  card.outerHTML = view.card;
  if (offset) tray.scrollTop = offset;
  return true;
}

export function revealInventoryTile(root: HTMLElement) {
  const selected = root.querySelector<HTMLElement>('.inventory-tile[aria-pressed="true"]');
  if (!selected?.parentElement) return;
  // Skip scrollIntoView for fully visible tiles, including the last row.
  const tile = selected.getBoundingClientRect();
  const tray = selected.parentElement.getBoundingClientRect();
  if (tile.top < tray.top || tile.bottom > tray.bottom)
    selected.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function magicRuneNote(rune: NonNullable<ReturnType<GameModel['runeFill']>>) {
  return !rune.capacity
    ? `Build storage for ${GEM_TEXTS[rune.resource]} first.`
    : !rune.added
      ? 'Storage is already full.'
      : `Using one Rune adds ${n(rune.added)} ${GEM_TEXTS[rune.resource]}, filling storage.`;
}
function magicPotionNote(view: ReturnType<typeof magicInventoryView>) {
  const boost = view.boost!;
  if (view.held && boost.issue) return boost.issue;
  if (!view.held)
    return boost.left ? 'The active boost continues even with no potion held.' : 'No potion held.';
  return boost.left
    ? `Extend by ${time(boost.seconds)} · ${time(boost.left + boost.seconds)} total remaining.`
    : `Activate for ${time(boost.seconds)}.`;
}
function magicItemRoutes(m: GameModel, kind: string) {
  const effect = MAGIC_ITEMS[kind].effect;
  if ('upgrade' in effect) {
    if (effect.upgrade.includes('building')) {
      const eligible = m.state.buildings.filter((b) => {
        if (b.kind === 'wall' || b.constructing || b.upgradeEnd) return false;
        const issue = m.upgradeIssue(b);
        return !issue || issue.kind === 'resources';
      }).length;
      return `<p class="inventory-note">${eligible} ${eligible === 1 ? 'building' : 'buildings'} can use this Hammer now. It covers the upgrade cost but requires an eligible target and free builder.</p>${button('buildings', 'Browse buildings', 'game-btn blue')}`;
    }
    if (effect.upgrade.includes('hero'))
      return `<p class="inventory-note">Instantly upgrade an eligible hero or pet. Heroes still need a free builder.</p>${button('heroes', 'Hero Hall', 'game-btn blue')}${button('pets', 'Pet House', 'game-btn blue')}`;
    return `<p class="inventory-note">Choose eligible ${effect.upgrade.includes('spell') ? 'spell' : 'troop'} research in the Laboratory; the Hammer covers its cost.</p>${button(effect.upgrade.includes('spell') ? 'item-route:spells' : 'research', 'Laboratory', 'game-btn blue')}`;
  }
  if ('ring' in effect) {
    const walls = m.state.buildings
      .filter((b) => b.kind === 'wall')
      .flatMap((b) => {
        const rings = m.wallRingQuote([b.id])?.rings;
        return rings ? [rings] : [];
      });
    const affordable = walls.filter((cost) => cost <= m.magicItemCount(kind)).length;
    return `<p class="inventory-note">${affordable} of ${walls.length} upgradeable walls can be paid for with your Rings.${walls.length ? ` Lowest cost: ${Math.min(...walls)}.` : ''} No builder needed.</p>${button('item-route:wall', 'Browse walls', 'game-btn blue')}`;
  }
  if ('super' in effect)
    return `<p class="inventory-note">Choose an eligible Super Troop; the potion pays for its normal boost.</p>${button('item-route:super', 'Super Troops', 'game-btn blue')}`;
  if ('shovel' in effect) {
    const candidates = m.obstacles.filter((o) => !o.movable && !o.removeEnd);
    const first = candidates[0];
    return `<p class="inventory-note">${candidates.length} fixed ${candidates.length === 1 ? 'obstacle can' : 'obstacles can'} be made movable. Choose an obstacle on the village map.</p>${first ? button(`item-obstacle:${first.id}`, `Locate ${html(OBSTACLES[first.kind].name)}`, 'game-btn blue', `aria-label="Locate ${html(OBSTACLES[first.kind].name)} at tile ${first.x}, ${first.y}"`) : '<small class="inventory-note">No eligible obstacle currently available.</small>'}`;
  }
  return '';
}

function updateUse(button: HTMLButtonElement, disabled: boolean, note: string, label?: string) {
  if (button.disabled !== disabled) button.disabled = disabled;
  if (label && button.getAttribute('aria-label') !== label)
    button.setAttribute('aria-label', label);
  if (button.getAttribute('aria-description') !== note)
    button.setAttribute('aria-description', note);
}

export function patchInventory(root: HTMLElement, m: GameModel) {
  patchSnackClocks(root, m);
  const card = root.querySelector<HTMLElement>('[data-item]');
  if (!card) return;
  const kind = card.dataset.item!;
  const effect = MAGIC_ITEMS[kind].effect;
  if (!('fill' in effect || 'boost' in effect || 'finish' in effect)) return;
  const view = magicInventoryView(m, kind);
  if (view.rune) {
    setText(card.querySelector('[data-item-rune-balance]'), n(view.rune.balance));
    setText(card.querySelector('[data-item-rune-capacity]'), n(view.rune.capacity));
    setText(card.querySelector('[data-item-rune-note]'), magicRuneNote(view.rune));
    const use = card.querySelector<HTMLButtonElement>('[data-action^="item-rune:"]');
    if (use) updateUse(use, !view.rune.added, magicRuneNote(view.rune));
  }
  if (view.boost) {
    setText(card.querySelector('[data-item-boost-left]'), time(view.boost.left));
    card.querySelector('[data-item-boost-active]')?.toggleAttribute('hidden', !view.boost.left);
    setText(card.querySelector('[data-item-potion-note]'), magicPotionNote(view));
    const use = card.querySelector<HTMLButtonElement>('[data-action^="item-potion:"]');
    if (use) {
      const verb = view.boost.left ? 'Extend' : 'Use';
      setText(use, verb);
      updateUse(use, !!view.boost.issue, magicPotionNote(view), `${verb} ${view.definition.name}`);
    }
  }
  for (const target of Array.from(
    card.querySelectorAll<HTMLButtonElement>('[data-item-book-key]'),
  )) {
    const job = view.books.find((j) => j.key === target.dataset.itemBookKey);
    if (target.disabled !== !job) target.disabled = !job;
    setText(
      target.querySelector('[data-item-book-timer]'),
      job ? time(Math.ceil((job.finishAt - m.clock) / 1000)) : 'Job changed',
    );
  }
}
function detail(m: GameModel, kind: string) {
  const view = magicInventoryView(m, kind),
    d = view.definition,
    effect = d.effect;
  let body = '',
    primary = '';
  if (view.rune) {
    const r = view.rune;
    body = `<div class="inventory-use"><div class="inventory-facts"><span>Available ${resource(r.resource)} <b data-item-rune-balance>${n(r.balance)}</b></span><span>Capacity <b data-item-rune-capacity>${n(r.capacity)}</b></span></div><p class="inventory-note" data-item-rune-note>${html(magicRuneNote(view.rune))}</p></div>`;
    primary = view.held
      ? button(
          `item-rune:${kind}`,
          'Use',
          'game-btn green',
          `${r.added ? '' : 'disabled'} aria-label="Use ${html(d.name)}" aria-description="${html(magicRuneNote(view.rune))}"`,
        )
      : '';
  } else if (view.boost) {
    const b = view.boost;
    body = `<div class="inventory-use"><div class="inventory-facts"><span>${icon('Clock3', 14)} ${time(b.seconds)}</span><span>${b.multiplier ? `${b.multiplier}× speed` : 'Town Hall combat level'}</span></div><span class="inventory-active" data-item-boost-active ${b.left ? '' : 'hidden'}>${icon('Clock3', 15)} Active · <b data-item-boost-left>${time(b.left)}</b> left</span><p class="inventory-note" data-item-potion-note>${html(magicPotionNote(view))}</p></div>`;
    primary = view.held
      ? button(
          `item-potion:${kind}`,
          b.left ? 'Extend' : 'Use',
          'game-btn green',
          `${b.issue ? 'disabled' : ''} aria-label="${b.left ? 'Extend' : 'Use'} ${html(d.name)}" aria-description="${html(magicPotionNote(view))}"`,
        )
      : '';
  } else if ('finish' in effect && view.held) {
    body = `<div class="inventory-use">${view.books.length ? `<small class="inventory-target-label">Choose an upgrade to finish now</small><div class="inventory-book-targets">${view.books.map((job) => button(job.action, `<span><b>Finish ${html(job.name)}</b><small>${html(job.detail)}</small></span><small class="inventory-book-time">${icon('Clock3', 14)} <b data-item-book-timer>${time(Math.ceil((job.finishAt - m.clock) / 1000))}</b></small>`, 'game-btn green inventory-book-target', `data-item-book-key="${html(job.key)}" aria-label="Use ${html(d.name)} to finish ${html(job.name)}, ${html(job.detail)}"`)).join('')}</div>` : '<p class="inventory-note">No eligible upgrade is currently running.</p>'}${view.reserved ? `<p class="inventory-note">${view.reserved} ${view.reserved === 1 ? 'target has' : 'targets have'} a specific Book available first.</p>` : ''}</div>`;
  } else if ('snack' in effect) {
    if (kind === MORSEL) {
      if (view.held || m.morselBattles) body = morselControls(m);
    } else if (isSnack(kind)) body = snackControls(m, kind);
  } else if (view.held)
    body = `<div class="inventory-use inventory-routes">${magicItemRoutes(m, kind)}</div>`;
  const stock = view.surplus
    ? 'Legacy surplus'
    : !view.held
      ? 'Empty'
      : !view.space
        ? 'Item limit reached'
        : `${view.space} free ${view.space === 1 ? 'slot' : 'slots'}`;

  const sale =
    view.held && d.gemValue
      ? button(
          `item-sell:${kind}`,
          `${labels.BOOSTER_SELL_BUTTON} <img src="${art}gems.png" alt=""> ${n(d.gemValue)}`,
          'inventory-sell',
          `aria-label="Sell one ${html(d.name)} for ${n(d.gemValue)} gems"`,
        )
      : '';
  const content = `<div class="inventory-content"><h3 tabindex="-1" id="inventory-heading-${kind}">${html(d.name)} <b>${view.held}/${d.max}</b></h3>
    <p>${html(d.description)}</p>
    <small>${!view.held ? (m.snackActive(kind) ? 'In use' : labels.TREASURY_BOOSTERS_EMPTY) : stock}${view.surplus ? ` · ${view.surplus} above limit` : ''}</small></div>`;
  return `<article id="inventory-detail" class="inventory-card${view.held ? '' : ' empty'}" data-item="${kind}">
    ${
      primary
        ? `<div class="inventory-reading">${content}${body}</div>
        <div class="inventory-actions inventory-dual">${primary}${sale}</div>`
        : `${content}<div class="inventory-actions">${body}${sale}</div>`
    }
  </article>`;
}
