import inventory from '../../reference/hud/inventory-19.json';
import work from '../../reference/hud/work-potions-19.json';
import { GEM_TEXTS } from '../game/gem-costs';
import { MAGIC_ITEMS, validMagicItem } from '../game/magic-items';
import { formatTime, type Building, type GameModel } from '../game/model';
import { selectedItemBuilding } from './building-items';
import { inventoryIcon, magicInventoryView, type InventoryBookTarget } from './magic-inventory';
import { button, html, n, setText } from './menu-controls';

const labels = inventory.labels;
const art = '/assets/hud-native/v19/inventory-';
type Operation = 'sell' | 'rune' | 'potion' | 'book';
export interface InventoryReview {
  kind: string;
  held: number;
  building?: Building;
  operation: Operation;
  action: string;
  title: string;
  prompt: string;
  target?: InventoryBookTarget;
  boostEnd?: number;
  fill?: number;
  capacity?: number;
}

export function reviewItem(
  m: GameModel,
  kind: string,
  action: string,
  bookKey?: string,
): InventoryReview | undefined {
  if (m.battle || !validMagicItem(kind)) return;
  const d = MAGIC_ITEMS[kind];
  const book = 'finish' in d.effect;
  const { held, rune, boost, books } = magicInventoryView(
    m,
    kind,
    book && bookKey ? undefined : [],
  );
  if (!held) return;
  const base = { kind, held, action };
  if (action === `item-sell:${kind}` && d.gemValue)
    return { ...base, operation: 'sell', title: labels.POPUP_SELL_BOOSTER_TITLE, prompt: d.name };
  if (rune && action === `item-rune:${kind}` && rune.added > 0) {
    const text =
      rune.added <= rune.capacity / 10
        ? labels.POPUP_BOOSTER_FILL_STORAGE_ALMOST_FULL
        : labels.POPUP_BOOSTER_FILL_STORAGE;
    return {
      ...base,
      operation: 'rune',
      title: labels.POPUP_BOOSTER_FILL_STORAGE_TITLE,
      fill: rune.added,
      capacity: rune.capacity,
      prompt: text
        .replace('<booster>', d.name)
        .replace('<num>', n(rune.added))
        .replaceAll('<res>', GEM_TEXTS[rune.resource]),
    };
  }
  if (boost && action === `item-potion:${kind}` && !boost.issue) {
    const { title, prompt } =
      boost.kind === 'heroes'
        ? {
            title: labels.BOOSTER_USE_HERO_POTION_QUESTION_TITLE,
            prompt: labels.BOOSTER_USE_HERO_POTION_QUESTION,
          }
        : boost.kind === 'army'
          ? { title: labels.POPUP_MAX_OUT_ARMY_TITLE, prompt: labels.POPUP_MAX_OUT_ARMY }
          : boost.kind === 'resources'
            ? { title: d.name, prompt: labels.POPUP_BOOST_RESOURCES }
            : work.effects[boost.kind];
    return {
      ...base,
      operation: 'potion',
      boostEnd: boost.left ? boost.end : undefined,
      title,
      prompt: prompt
        .replace('<booster>', d.name)
        .replace('<time>', formatTime(boost.seconds))
        .replace('<multiplier>', String(boost.multiplier ?? 1)),
    };
  }
  const target = books.find((job) => job.action === action && job.key === bookKey);
  if (target) {
    const job = target.target;
    const text =
      'building' in job && m.state.buildings.find((b) => b.id === job.building)?.constructing
        ? labels.POPUP_SPEED_UP_BOOSTER_CONSTRUCTION
        : labels.POPUP_SPEED_UP_BOOSTER_UPGRADE;
    return {
      ...base,
      operation: 'book',
      target,
      title: d.name,
      prompt: text.replace('<item>', target.name).replace('<booster>', d.name),
    };
  }
}

// Check the exact payout and destination again, including Book priority and potion expiry.
// Work progress can shorten a job without changing the player's chosen target.
export function itemReviewCurrent(m: GameModel, review: InventoryReview) {
  const { building } = review;
  if (building && selectedItemBuilding(m, review.kind, building.id) !== building) return false;
  const next = reviewItem(m, review.kind, review.action, review.target?.key);
  return (
    !!next &&
    next.operation === review.operation &&
    next.held === review.held &&
    next.boostEnd === review.boostEnd &&
    next.fill === review.fill &&
    next.capacity === review.capacity &&
    next.target?.detail === review.target?.detail
  );
}

export function useReviewedItem(m: GameModel, review: InventoryReview) {
  if (!itemReviewCurrent(m, review)) return false;
  const { operation, kind, target } = review;
  switch (operation) {
    case 'sell':
      return m.sellMagicItem(kind);
    case 'rune':
      return m.useRune(kind);
    case 'potion':
      return m.usePotion(kind);
    case 'book':
      return !!target && m.useBook(kind, target.target);
  }
}

export function inventoryPrompt(review: InventoryReview) {
  const { kind, operation, title, prompt, target, boostEnd } = review;
  const d = MAGIC_ITEMS[kind];
  const name = html(d.name);
  const icon = inventoryIcon(kind);
  const sale = operation === 'sell';
  const verb = sale
    ? labels.BOOSTER_SELL_BUTTON
    : operation === 'rune'
      ? labels.BUTTON_USE_FILL_STORAGE_BOOSTER
      : boostEnd
        ? 'Extend'
        : labels.BOOSTER_USE_BUTTON;
  const content = sale
    ? `<div class="inventory-exchange">${icon}<img src="${art}arrow.png" alt="for"><span><img src="${art}gems.png" alt=""><b>${d.gemValue}</b><span class="visually-hidden"> gems</span></span></div><strong>1 × ${name}</strong>`
    : `<div class="inventory-question">${icon}<p>${html(prompt)}</p></div><strong>${target ? html(target.detail) : boostEnd ? 'Adds time to the current boost' : name}</strong>`;
  return {
    title,
    confirm: '',
    body: `<div class="modal-body inventory-review">
    <div>${content}<small data-inventory-message role="status"></small></div>
    <footer>${button('item-cancel', labels.BUTTON_CANCEL, 'inventory-cancel')}
      ${button('item-confirm', verb, 'inventory-confirm', `aria-label="${verb} ${name}"`)}</footer>
  </div>`,
  };
}

export function updateInventoryPrompt(root: HTMLElement, m: GameModel, review: InventoryReview) {
  const confirm = root.querySelector<HTMLButtonElement>('.inventory-confirm');
  if (!confirm || confirm.disabled || itemReviewCurrent(m, review)) return;
  confirm.disabled = true;
  setText(
    root.querySelector('[data-inventory-message]'),
    'This offer changed. Cancel to review it again.',
  );
}
