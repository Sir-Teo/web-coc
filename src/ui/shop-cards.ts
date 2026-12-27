import { largePortrait } from './large-portrait';
import { BUILDINGS, unlockTownHall, type BuildingKind } from '../game/data';
import { DECORATIONS, DECORATION_KINDS, DECORATION_TEXTS, FANCY_KINDS } from '../game/decorations';
import { SPARKY } from '../game/sparky-stones';
import { GEM_TEXTS, TREASURE_PACKS, type GemResource } from '../game/gem-costs';
import type { GameModel } from '../game/model';
import { projectTime } from './project-time';
import { isMergedKind, mergeInputs, type MergeInput } from '../game/native-merges';
import { buildCatalog, type BuildFilter } from './build-catalog';
import { shopPurchasePresentation } from './hud-state';
import { icon } from './icons';
import { button, html, n } from './menu-controls';

function currency(kind: GemResource | 'gems' | 'sparkyStones') {
  const art = kind === 'sparkyStones' ? 'sapphire' : kind;
  return `<span class="shop-currency" aria-hidden="true" style="background-image:url('/assets/shop-native/v19/price-${art}.png')"></span>`;
}

function resourceName(kind: GemResource | 'gems' | 'sparkyStones') {
  if (kind === 'sparkyStones') return SPARKY.texts.name;
  return kind === 'gems' ? 'gems' : GEM_TEXTS[kind];
}

export function priceResource(kind: GemResource | 'gems' | 'sparkyStones') {
  return kind === 'gems' ? 'Gems' : resourceName(kind);
}

type Card = (
  { type: 'effect'; previews: string[] } | { type?: 'treasure' | 'decoration'; image: string }
) & {
  title: string;
  inputs?: (MergeInput & { image: string })[];
  state: string;
  count: string;
  action: string;
  label: string;
  actionName: string;
  reason: string;
  enabled: boolean;
  attributes?: string;
  drag?: BuildingKind;
  fresh?: boolean;
  description?: string;
};

// shop2_item and shop2_item_info share their footprint. Keep the price and
// the pickup target separate so inspecting a project can never buy it.
function card(c: Card) {
  const muted = c.state === 'locked' || c.state === 'limit' || c.state === 'storage';
  const info = c.description
    ? `<details class="shop-info" name="shop-inspection">
    <summary id="shop-about-${c.action}" aria-label="About ${html(c.title)}"></summary>
    <div id="shop-description-${c.action}" tabindex="0">${html(c.description)}</div></details>`
    : '';
  const attrs = `${c.enabled ? '' : 'disabled'} aria-label="${html(c.actionName)}" aria-description="${html(c.reason)}" title="${html(c.reason)}"`;
  const type = c.inputs ? 'merge-tile' : c.type ? c.type + '-tile' : '';
  const inputs =
    c.inputs
      ?.map(({ image, kind, level, geared }) => {
        const name = html(`${geared ? 'Geared ' : ''}${BUILDINGS[kind].name} level ${level}`);
        return `<img class="merge-source" src="${html(image)}" alt="${name}" title="${name}" draggable="false">`;
      })
      .join('') ?? '';
  const preview =
    c.type === 'effect'
      ? c.previews
          .map((image) => `<span><img src="${html(image)}" alt="" draggable="false"></span>`)
          .join('')
      : `${inputs}<img src="${html(c.image)}" alt="" draggable="false">`;
  return `<article class="shop-tile ${type} ${muted ? 'unavailable' : ''}" data-shop-state="${c.state}" ${c.attributes ?? ''} ${c.drag ? `data-drag="${c.drag}"` : ''}>
    <h3>${html(c.title)}</h3>${info}
    <div class="shop-tile-art">${preview}</div>
    ${c.fresh ? '<span class="shop-new-badge" title="Unlocked and not yet built">NEW</span>' : ''}
    <small class="shop-count">${c.count}</small>
    ${button(c.action, c.label, 'shop-buy', attrs)}
  </article>`;
}

function decorations(m: GameModel, kinds = DECORATION_KINDS) {
  return kinds.map((k) => {
    const d = DECORATIONS[k],
      owned = m.decorationCount(k),
      stashed = m.stashedDecorations[k] ?? 0;
    const locked = !stashed && m.chiefLevel < d.chiefLevel;
    const full = !stashed && owned >= d.max;
    const { state, canPurchase } = shopPurchasePresentation({
      locked,
      full,
      resource: d.resource,
      balance: m.state[d.resource] ?? 0,
      cost: stashed ? 0 : d.cost,
      capacity:
        d.resource === 'gems' || d.resource === 'sparkyStones'
          ? Infinity
          : m.resourceCap(d.resource),
    });
    const shortage =
      state === 'storage'
        ? 'Upgrade storage'
        : state === 'short'
          ? d.resource === 'sparkyStones'
            ? SPARKY.texts.short
            : `Need ${resourceName(d.resource)}`
          : '';
    const reason = locked
      ? `Requires Chief level ${d.chiefLevel}`
      : full
        ? 'Decoration limit reached'
        : state === 'storage'
          ? 'Upgrade storage to afford this decoration'
          : shortage || 'Available to place';
    const label = stashed
      ? `${icon('Move', 13)} Place · free`
      : locked
        ? `${icon('LockKeyhole', 13)} Level ${d.chiefLevel}`
        : full
          ? 'At limit'
          : `${n(d.cost)}${currency(d.resource)}`;
    const actionName = stashed
      ? `Place stored ${d.name} for free`
      : locked
        ? `${d.name}: requires Chief level ${d.chiefLevel}`
        : full
          ? `${d.name}: at limit`
          : `Place ${d.name} for ${n(d.cost)} ${priceResource(d.resource)}`;

    return card({
      type: 'decoration',
      title: d.name,
      description: d.description,
      image: largePortrait('/' + d.art.path),
      state,
      attributes: `data-decoration="${k}"`,
      count: `<span>${owned}/${d.max}</span>${stashed ? `<span>${stashed} in Shop</span>` : shortage ? `<span>${shortage}</span>` : ''}`,
      action: `decoration:${k}`,
      label,
      actionName,
      reason,
      enabled: canPurchase,
    });
  });
}

function treasure(m: GameModel) {
  const caps = m.resourceCaps();
  return TREASURE_PACKS.filter((p) => caps[p.resource] > 0).map((p) => {
    const { quote: pack, fillInstead } = m.treasureOffer(p.resource, p.share, caps[p.resource]),
      blocked = !!pack.issue && pack.issue !== GEM_TEXTS.notEnoughGems;
    const name = resourceName(p.resource);
    const reason = blocked
      ? GEM_TEXTS.packLocked
      : pack.issue
        ? 'Not enough gems'
        : fillInstead ? 'Only the remaining storage space can be filled.' : 'Available to purchase';

    return card({
      type: 'treasure',
      title: p.name,
      image: largePortrait('/' + p.art.path),
      state: blocked ? 'storage' : pack.issue ? 'short' : 'ready',
      attributes: `data-pack="${p.resource}-${p.share}"`,
      count: `<span>${name}</span><span>${pack.amount ? '+' + n(pack.amount) : '—'}</span>`,
      action: `treasure-pack:${p.resource},${p.share}`,
      label: blocked
        ? 'No space'
        : `${n(pack.gems)}${currency('gems')}${pack.issue ? '<span class="shop-price-note">Need gems</span>' : fillInstead ? '<span class="shop-price-note">Fill instead</span>' : ''}`,
      actionName: `${fillInstead ? `Fill ${name} instead` : p.name}: ${pack.amount ? `${n(pack.amount)} ${name} for ${n(pack.gems)} gems` : `${name}: ${GEM_TEXTS.packLocked}`}`,
      reason,
      enabled: !blocked,
    });
  });
}

function chargeOffer(m: GameModel) {
  const { texts, effectCost } = SPARKY;
  const short = (m.state.sparkyStones ?? 0) < effectCost;
  return card({
    type: 'effect',
    title: texts.effect,
    description: texts.effectInfo,
    previews: ['torch', 'builder-bust', 'flower-box-2'].map((k) => largePortrait('/' + DECORATIONS[k].art.path)),
    state: short ? 'short' : 'ready',
    count: html(short ? texts.short : texts.effectType),
    action: 'charge-pick',
    actionName: `${texts.effect} · ${effectCost} ${texts.name}`,
    reason: short ? texts.short : texts.effectInfo,
    label: n(effectCost) + currency('sparkyStones'),
    enabled: !short,
  });
}

export function shopCards(
  m: GameModel,
  tab: string,
  filter: BuildFilter,
  portrait: (kind: BuildingKind, level?: number) => string,
) {
  if (tab === DECORATION_TEXTS.shopTab) return decorations(m);
  if (tab === SPARKY.texts.tab) return [...decorations(m, FANCY_KINDS), chargeOffer(m)];
  if (tab === GEM_TEXTS.treasureTab) return treasure(m);
  const cards = buildCatalog(m, tab, filter).map(
    ({ k, d, count, limit, retired, locked, full, price, state, canPurchase, canDrag }) => {
      const base = { title: d.name, image: portrait(k), fresh: !locked && !full && count === 0 };
      const countLabel = locked
        ? `Town Hall ${unlockTownHall(k)}`
        : retired
          ? `${count} placed`
          : `${count}/${limit}`;
      const duration = projectTime(d.build);
      const timing = `<span class="build-duration" data-seconds="${d.build}">${duration}</span>`;
      if (isMergedKind(k))
        return card({
          ...base,
          inputs: mergeInputs(k).map((input) => ({
            ...input,
            image: portrait(input.kind, input.level),
          })),
          state,
          count: `${timing}<span>${locked ? '' : full ? 'At limit' : 'Available'}<b>${countLabel}</b></span>`,
          action: `merge-details:${k}`,
          label: `${n(price.cost)}${currency(price.resource)}<span class="merge-info" aria-hidden="true"></span>`,
          actionName: `Merge details for ${d.name}`,
          reason: `View merge requirements · ${n(price.cost)} ${resourceName(price.resource)} · ${duration}`,
          enabled: true,
        });
      const status =
        state === 'busy'
          ? 'Busy builders'
          : state === 'storage'
            ? 'Upgrade storage'
            : state === 'short'
              ? `Need ${resourceName(price.resource)}`
              : '';
      const reason = locked
        ? `Requires Town Hall ${unlockTownHall(k)}`
        : full
          ? retired
            ? 'No additional builds available at this Town Hall'
            : 'Building limit reached'
          : state === 'busy'
            ? 'All builders are busy'
            : state === 'storage'
              ? 'Upgrade storage to afford this building'
              : state === 'short'
                ? `Not enough ${resourceName(price.resource)}${canPurchase ? ' — review a gem offer' : ''}`
                : 'Available to build';
      const priceName = price.cost
        ? `${n(price.cost)} ${price.resource === 'gems' ? 'Gems' : GEM_TEXTS[price.resource]}`
        : 'free';
      const actionName =
        locked || full ? `${d.name}: ${reason}` : `Build ${d.name} for ${priceName}`;

      return card({
        ...base,
        state,
        description: d.description,
        drag: canDrag ? k : undefined,
        count: `<span>${countLabel}</span>${locked || full ? '' : timing}${status ? `<span class="shop-status">${status}</span>` : ''}`,
        action: `build:${k}`,
        label: locked
          ? `${icon('LockKeyhole', 13)} Locked`
          : full
            ? 'At limit'
            : price.cost === 0
              ? 'Free'
              : `${n(price.cost)}${currency(price.resource)}`,
        actionName,
        reason: canPurchase ? `${reason} · ${duration}` : reason,
        enabled: canPurchase,
      });
    },
  );
  return cards.length
    ? cards
    : [
        `<div class="build-empty"><b>No matching projects</b>${button('build-clear', 'Clear filters', 'game-btn blue')}</div>`,
      ];
}
