import source from '../../reference/hud/super-boost-19.json' with { type: 'json' };
import { TROOPS, type TroopKind } from '../game/data';
import type { GameModel } from '../game/model';
import { rosterIcon } from './roster-art';
import { button, html, n } from './menu-controls';
import { icon, resource } from './icons';

export type BoostReview = NonNullable<ReturnType<typeof boostOptions>>;
export type StopReview = { kind: TroopKind; end: number; count: number };

export function boostInventory(m: GameModel) {
  return {
    slots: m.superBoostSlots(),
    darkCapacity: m.resourceCap('dark'),
    potions: m.magicItemCount('super-potion'),
  };
}

export function boostOptions(m: GameModel, kind: TroopKind, inventory = boostInventory(m)) {
  const offer = m.superBoostOffer(kind, inventory.slots);
  if (!offer) return;
  const short = m.state.dark < offer.cost;
  const { darkCapacity, potions } = inventory;
  const storage = short && darkCapacity < offer.cost;
  const duration = offer.hours % 24 ? `${offer.hours}h` : `${offer.hours / 24} days`;
  return {
    ...offer,
    short,
    storage,
    potions,
    duration,
    dark: !m.battle && !offer.issue && !storage,
    potion: !m.battle && !offer.issue && potions > 0,
  };
}

export function boostControls(offer?: BoostReview) {
  if (!offer) return { actions: '', details: '' };
  const {
    kind,
    original,
    townHall,
    minimum,
    duration,
    active,
    end,
    eligible,
    issue,
    cost,
    short,
    storage,
    potions,
  } = offer;
  if (active)
    return {
      actions: `<small class="boost-left">${icon('Clock3', 11)} Boosted · <b data-boost-end="${end}"></b> left</small>`,
      details: button(`super-cancel-request:${kind}`, 'Cancel boost', 'game-btn stone shop-buy'),
    };
  const name = html(TROOPS[kind].name);
  const warning =
    issue ??
    (storage
      ? 'Upgrade Dark Elixir Storage'
      : short
        ? 'Need Dark Elixir — review a gem offer'
        : null);
  const reason = html(warning ?? `Activate for ${duration}`);
  const hint = !eligible
    ? ''
    : (issue ?? (storage ? 'Upgrade storage' : short ? 'Need Dark Elixir' : ''));
  const actions =
    button(
      `boost-super:${kind}`,
      `<span>Boost</span> <span class="catalog-price">${resource('dark')} ${n(cost)}</span>`,
      `game-btn ${short ? 'stone' : 'purple'} shop-buy catalog-wrap`,
      `${offer.dark ? '' : 'disabled'} aria-label="Boost ${name} for ${n(cost)} Dark Elixir for ${duration}" aria-description="${reason}" title="${reason}"`,
    ) +
    (potions
      ? button(
          `super-potion:${kind}`,
          `<span>Super Potion (${potions})</span>`,
          'game-btn blue shop-buy catalog-wrap',
          `${offer.potion ? '' : 'disabled'} aria-label="Boost ${name} with a Super Potion" aria-description="${html(issue ?? `Activate for ${duration}`)}"`,
        )
      : '');
  return {
    actions,
    details: `<small class="army-boost-requirement">${duration} · TH${townHall} · ${html(TROOPS[original].name)} level ${minimum}</small>${hint ? `<small class="army-boost-requirement">${html(hint)}</small>` : ''}`,
  };
}

export function sameBoost(a: BoostReview, b?: BoostReview) {
  return (
    !!b &&
    a.kind === b.kind &&
    a.hours === b.hours &&
    a.cost === b.cost &&
    a.dark === b.dark &&
    a.potion === b.potion &&
    a.short === b.short &&
    a.end === b.end
  );
}

function portrait(m: GameModel, k: TroopKind) {
  const level = m.troopDisplayLevel(k);
  return `<span class="boost-portrait"><img src="${rosterIcon(k)}" alt="${html(TROOPS[k].name)}"><b aria-label="Level ${level}">${level}</b></span>`;
}

export function boostDialog(m: GameModel, offer: BoostReview) {
  const { kind, original, dark, potion, duration, cost, short } = offer;
  const layout = potion ? (dark ? 'both' : 'potion') : 'dark';
  const name = TROOPS[kind].name;
  const prompt = source.texts.PURCHASE_TEXT.replace('<original>', TROOPS[original].name)
    .replace('<name>', name)
    .replace('<duration>', duration);
  const label = short
    ? `Review missing Dark Elixir for ${name}`
    : `Spend ${n(cost)} Dark Elixir to boost ${name}`;
  const pay = potion
    ? button(
        `super-use:${kind}`,
        `1<img src="/assets/magic-items-native/super-potion.png" alt="">`,
        'boost-pay boost-potion',
        `aria-label="Use one Super Potion to boost ${html(name)}"`,
      )
    : '';
  const buy = dark
    ? button(
        `super-buy:${kind}`,
        `${n(cost)}<img src="/assets/hud-native/v19/raid-dark.png" alt="">`,
        'boost-pay boost-dark',
        `aria-label="${html(label)}"`,
      )
    : '';
  return `<div class="modal-body boost-review" data-offer="${layout}">
  <div class="boost-pair">${portrait(m, original)}${portrait(m, kind)}</div>
  <p>${html(prompt)}</p>
  <div class="boost-payments">${pay}${buy}</div>
  ${short && dark ? '<small>Missing Dark Elixir · Review gem cost first</small>' : ''}
 </div>`;
}

export function stopReview(m: GameModel, kind: TroopKind): StopReview | undefined {
  const offer = m.superBoostOffer(kind);
  if (!offer?.active || m.battle) return;
  return {
    kind,
    end: offer.end,
    count: m.state.army[kind] + m.state.queue.filter((item) => item.kind === kind).length,
  };
}
export function stopDialog(review: StopReview) {
  const name = html(TROOPS[review.kind].name);
  const detail = review.count ? `Remove ${review.count} × ${name}` : name;
  return {
    body: `<div class="modal-body"><p>${html(source.texts.CANCEL_TEXT)}<strong>${detail}</strong></p></div>`,
    confirm: button(`super-cancel-confirm:${review.kind}`, 'Stop boost', 'decision-yes'),
  };
}
