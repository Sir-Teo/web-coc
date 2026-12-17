import { ORE_KEYS, ORES } from '../game/equipment';
import { EPIC_ITEM_GEMS, formatTime, type GameModel } from '../game/model';
import {
  HERO_KINDS,
  HERO_SOURCE,
  heroItems,
  itemLevelCap,
  itemMaxLevel,
  itemName,
  itemRarity,
  itemStats,
  itemUnlockBlacksmith,
  itemUpgradeCost,
  type HeroKind,
} from '../game/native-hero-data';
import type { blacksmithView } from './blacksmith-view';
import { equipmentAttributes, EQUIPMENT_DESCRIPTIONS } from './equipment-attributes';
import { oreImage, heroPortrait, nativeItemImage } from './equipment-art';
import { statBarMarkup } from './rea-helpers';
import { gem, icon } from './icons';
import { button, html, n, setText } from './menu-controls';

type View = ReturnType<typeof blacksmithView>;

/** Preserve each reading position independently when the live wallet or item
 * changes. Changing heroes starts a fresh catalog. */
export function rememberEquipment(root: HTMLElement) {
  const pages = root.querySelector<HTMLElement>('.equipment-pages');
  if (!pages) return;
  const hero = pages.getAttribute('aria-labelledby');
  const left = pages.scrollLeft;
  const top = (selector: string) => pages.querySelector(selector)?.scrollTop ?? 0;
  const inventory = top('.equipment-inventory');
  const strip = pages.querySelector('.equipment-catalog')?.scrollLeft ?? 0;
  const detail = top('.equipment-inspect .equipment-scroll');
  const review = top('.ore-confirm-body .equipment-scroll');
  return () => {
    const next = root.querySelector<HTMLElement>('.equipment-pages');
    if (!next || next.getAttribute('aria-labelledby') !== hero) return;
    next.scrollLeft = left;
    next.querySelector('.equipment-inventory')?.scrollTo(0, inventory);
    next.querySelector('.equipment-catalog')?.scrollTo(strip, 0);
    next.querySelector('.equipment-inspect .equipment-scroll')?.scrollTo(0, detail);
    next.querySelector('.ore-confirm-body .equipment-scroll')?.scrollTo(0, review);
  };
}

/** Move the page before focusing its heading. Scrolling the heading itself cuts off
 * the artwork and back button on short phones. */
export function revealEquipment(root: HTMLElement, page: 'detail' | 'review') {
  const pane = root.querySelector<HTMLElement>(
    page === 'review' ? '.ore-confirm-body' : '.equipment-inspect',
  );
  pane?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  pane?.querySelector('.equipment-scroll')?.scrollTo(0, 0);
  pane?.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
}

/** The four- and six-hero layouts both put two sockets under each portrait.
 * Keep the active sockets outside the tablist so they are separate controls. */
function heroStrip(m: GameModel, hero: HeroKind) {
  const heroes = HERO_KINDS.filter((k) => m.heroProgress(k));
  if (!heroes.length) return '';
  const { levels, loadouts } = m.gear;
  const pair = (kind: HeroKind, interactive: boolean) =>
    [0, 1]
      .map((index) => {
        const slug = loadouts[kind]?.[index];
        const slot = `data-equipment-slot="${index}"`;
        if (!slug || levels[slug] === undefined)
          return `<span class="equipment-slot" ${slot} aria-label="Slot ${index + 1} empty">+</span>`;
        const name = html(itemName(slug));
        const content = `${nativeItemImage(slug)}<span class="visually-hidden">${name}, level ${levels[slug]}</span>`;
        const attrs = `data-rarity="${itemRarity(slug)}"`;
        return interactive
          ? button(
              `native-slot:${slug}`,
              content,
              'equipment-slot',
              `${attrs} ${slot} title="${name}, level ${levels[slug]}" aria-label="Slot ${index + 1}: ${name}, level ${levels[slug]}"`,
            )
          : `<span class="equipment-slot" ${attrs}>${content}</span>`;
      })
      .join('');
  const tabs = heroes
    .map((k) => {
      const selected = hero === k;
      const label = html(HERO_SOURCE[k].replace('Barbarian ', ''));
      const heading = `<span class="smith-portrait"><img src="${heroPortrait(k)}" alt=""><b>${label}</b></span>`;
      const preview = selected
        ? ''
        : `<span class="smith-pair" aria-hidden="true">${pair(k, false)}</span>`;
      return button(
        `blacksmith-hero:${k}`,
        heading + preview,
        `tab ${selected ? 'active' : ''}`,
        `id="blacksmith-hero-tab-${k}" role="tab" aria-label="${label}" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" aria-controls="blacksmith-hero-panel"`,
      );
    })
    .join('');
  return `<div class="blacksmith-toolbar">
    <div class="smith-heroes" style="--heroes:${heroes.length};--current:${heroes.indexOf(hero) + 1}">
      <div class="shop-tabs" role="tablist" aria-label="Hero equipment">${tabs}</div>
      <div class="smith-pair equipment-slots" role="group" aria-label="${html(HERO_SOURCE[hero])} abilities">${pair(hero, true)}</div>
    </div>
  </div>`;
}

function wallet(m: GameModel) {
  const smith = m.blacksmith;

  const balances = ORE_KEYS.map(
    (k) => `<div class="ore-balance ${k}">
    ${oreImage(k)}<span><span class="ore-name">${ORES[k].name}</span>
    <b data-ore-held="${k}">${n(m.ores[k])}</b><small> / <span data-ore-cap="${k}">${n(m.oreCapacity[k])}</span></small></span></div>`,
  ).join('');
  return `<div class="ore-wallet" aria-label="Ore storage">
      <div class="blacksmith-overview"><b>${smith ? `Blacksmith ${smith.level}${smith.upgradeEnd ? ` → ${smith.level + 1}` : ''}` : 'Preview'}</b>
        <span>${gem} <b data-smith-gems>${n(m.state.gems)}</b></span></div>
      ${balances}
    </div>`;
}

function readyForUpgrade(m: GameModel, slug: string, level: number) {
  if (!m.blacksmith || m.battle || level >= itemLevelCap(slug, m.blacksmithLevel)) return false;
  const cost = itemUpgradeCost(slug, level);
  return !!cost && ORE_KEYS.every((key) => m.ores[key] >= cost[key]);
}

function inventory(m: GameModel, hero: HeroKind, view: View, facilityLink: string) {
  const { levels } = m.gear;
  const catalog = heroItems(hero);
  const owned = catalog.filter((s) => levels[s] !== undefined).length;
  const cards = catalog
    .map((s) => {
      const level = levels[s],
        epic = itemRarity(s) === 'EPIC';
      const state = view.slots.includes(s)
        ? 'equipped'
        : level !== undefined
          ? 'owned'
          : epic
            ? 'epic'
            : 'locked';
      const capped = level !== undefined && level >= itemLevelCap(s, m.blacksmithLevel);
      const ready = state === 'owned' && readyForUpgrade(m, s, level);
      const badge =
        state === 'locked'
          ? icon('LockKeyhole', 15)
          : state === 'epic'
            ? icon('ShoppingBasket', 15)
            : '';
      const status =
        state === 'equipped'
          ? 'Equipped'
          : state === 'locked'
            ? `Blacksmith ${itemUnlockBlacksmith(s)}`
            : state === 'epic'
              ? 'Not owned'
              : 'Available';
      const number =
        level === undefined ? (epic ? 'Epic' : `Forge ${itemUnlockBlacksmith(s)}`) : n(level);
      const label = `${itemName(s)} · ${status}${level === undefined ? '' : ` · Level ${level} / ${itemMaxLevel(s)}${capped ? ' · At cap' : ''}`}`;
      const draggable =
        level !== undefined && view.unlocked && !!m.heroProgress(hero) && !view.review && !m.battle;
      return button(
        `native-item:${s}`,
        `<span class="equipment-face">${nativeItemImage(s)}
          <span class="equipment-badge" aria-hidden="true">${badge}</span>
          <span class="${level === undefined ? 'equipment-requirement' : 'equipment-level'}" data-max="${level === itemMaxLevel(s)}">${number}</span>
        </span><strong>${html(itemName(s))}</strong>`,
        'equipment-card',
        `data-item-state="${state}" ${state === 'owned' ? `data-upgrade-item="${s}"` : ''} ${ready ? 'aria-description="Upgrade ready"' : ''} data-rarity="${itemRarity(s)}" aria-label="${html(label)}" title="${html(label)}" aria-pressed="${s === view.slug}" ${draggable ? `data-equipment-drag="${s}"` : ''}`,
      );
    })
    .join('');

  const building = view.building;
  const gate = view.unlocked
    ? ''
    : `<div class="equipment-locked">${
        building?.constructing
          ? `<span>Blacksmith under construction · <b data-upgrade="${building.id}">${formatTime(((building.upgradeEnd ?? m.clock) - m.clock) / 1000)}</b> left</span>${button(`select-building:${building.id}`, 'Locate Blacksmith', 'game-btn blue')}`
          : `<span>Build a Blacksmith at Town Hall 8 to equip and upgrade items. ${m.heroProgress(hero) ? 'Your default equipment is ready for battle.' : 'Recruit a hero to use equipment.'}</span>${facilityLink}`
      }</div>`;
  return `<section class="equipment-inventory">
    ${gate}
    <h3 class="equipment-catalog-title">${html(HERO_SOURCE[hero].toUpperCase())} <span>${owned} / ${catalog.length} owned</span></h3>
    ${view.unlocked && m.heroProgress(hero) ? '<p class="equipment-hint">Drag icons to assign Equipment to Heroes. Tap for details.</p>' : ''}
    <div class="equipment-catalog" role="group" aria-label="${html(HERO_SOURCE[hero])} equipment">${cards}</div>
    <p>Active items trigger together when the hero uses their ability. Passive effects work while deployed.</p>
    <p>Collect ore from the Star Bonus in Achievements and from Hero’s Journey chests. You can buy missing ore with gems during an upgrade.</p>
  </section>`;
}

const statIcons: Record<string, string> = {
  'Recall healing': 'HeartPulse',
  'Recall capacity': 'Users',
  'Movement speed': 'Gauge',
  'Haste duration': 'Timer',
  'Damage absorbed': 'ShieldCheck',
  'Burst damage': 'Zap',
  'Burst radius': 'Radar',
  'Hitpoint increase': 'Heart',
  'Hitpoint recovery': 'HeartPulse',
  'Damage per second': 'Swords',
  'Attack speed': 'Gauge',
  'Regeneration per pulse': 'HeartPulse',
  'Damage reduction': 'ShieldCheck',
  'Target slowdown': 'Wind',
  'Activation delay': 'Timer',
  'Slow duration': 'Timer',
  'Freeze duration': 'Timer',
  'Dash speed': 'FastForward',
  'Aura radius': 'Radar',
  Radius: 'Radar',
};

function statsTable(view: View) {
  const { slug, owned, level, cost } = view;
  const next = owned && cost ? new Map(equipmentAttributes(slug, level + 1)) : null;
  const maximum = new Map(equipmentAttributes(slug, view.max));
  const entries = equipmentAttributes(slug, level ?? 1)
    .map(([label, value]) => {
      const after = next?.get(label) ?? value;
      const bar = after !== value ? statBarMarkup(value, after, maximum.get(label)) : '';
      const glyph = icon(statIcons[label] ?? 'Sparkles', 16);
      return `<tr><td><span class="equipment-stat-name">${glyph}${html(label)}</span>${bar}</td><td>${html(value)}</td>${next ? `<td class="${after !== value ? 'better' : ''}">${html(after)}</td>` : ''}</tr>`;
    })
    .join('');
  return `<table class="equipment-stats">
    <thead><tr><th>Attribute</th><th>Level ${level ?? 1}</th>${next ? `<th>Level ${level + 1}</th>` : ''}</tr></thead>
    <tbody>${entries}</tbody>
  </table>`;
}

function equipmentUpgradeNote(view: View) {
  return (
    view.upgradeIssue ??
    (view.gems
      ? `Next upgrade needs ${n(view.gems)} gems for missing ore.`
      : 'All required ore is available.')
  );
}
function equipmentConfirmNote(view: View) {
  return (
    view.reviewIssue ??
    (view.reviewGems
      ? `Use stored ore first, then pay ${n(view.reviewGems)} gems for the missing ore.`
      : 'Your stored ore now covers the entire upgrade. No gems are needed.')
  );
}

function itemActions(view: View) {
  const { slug, level, equippedSlot, canUpgrade, review, gems } = view;
  if (!view.owned)
    return view.rarity === 'EPIC'
      ? button(
          `epic-buy:${slug}`,
          `Buy Epic equipment ${gem} ${n(EPIC_ITEM_GEMS)}`,
          `game-btn ${view.canBuyEpic ? 'green' : 'stone'}`,
          view.canBuyEpic ? '' : 'disabled',
        )
      : '';
  const equips = [0, 1]
    .filter((index) => index !== equippedSlot)
    .map((index) => {
      const target = view.slots[index];
      const replace = target
        ? `Replace ${itemName(target)}${equippedSlot >= 0 ? ' by exchanging slots' : ''}`
        : 'Equip in the empty slot';
      return button(
        `native-equip:${slug},${index}`,
        equippedSlot >= 0 ? `Move to slot ${index + 1}` : `Equip in slot ${index + 1}`,
        'game-btn blue',
        `${view.canEquip && !review ? '' : 'disabled'} aria-description="${html(replace)}"`,
      );
    })
    .join('');
  if (!view.cost) return equips;
  const enabled = canUpgrade && !review;
  const prices = view.rows
    .map(
      (row) =>
        `<span title="${ORES[row.kind].name}">${oreImage(row.kind)}${n(row.required)}<span class="visually-hidden"> ${ORES[row.kind].name}</span></span>`,
    )
    .join('');
  const upgrade = button(
    `native-upgrade:${slug},${level}`,
    `<span data-upgrade-label>${gems ? 'Review missing ore' : 'Upgrade'}</span><span class="equipment-price">${prices}</span>`,
    `game-btn blacksmith-upgrade ${enabled ? (gems ? 'blue' : 'green') : 'stone'}`,
    `data-equipment-state="${view.state}" ${enabled ? '' : 'disabled'} aria-description="${html(equipmentUpgradeNote(view))}"`,
  );
  return equips + upgrade;
}

function inspect(view: View) {
  const { slug, level, max, owned, rarity, cap, unlockLevel, equippedSlot } = view;
  const subtitle = owned
    ? `Level ${level} / ${max} · Blacksmith cap ${cap}`
    : rarity === 'COMMON'
      ? `Requires Blacksmith level ${unlockLevel}`
      : 'Epic item · Not owned';
  const equipped = owned
    ? `<span class="equipped-label">${equippedSlot >= 0 ? `Equipped in slot ${equippedSlot + 1}` : 'Not equipped'}</span>`
    : '';
  const costs = view.rows
    .map(
      (row) => `<div data-cost-ore="${row.kind}" class="${row.missing ? 'short' : ''}">
    ${oreImage(row.kind)}<span><b>${n(row.required)} ${ORES[row.kind].name}</b>
    <small>Available <b data-cost-held>${n(row.held)}</b><span class="ore-shortfall"> · Missing <b data-cost-missing>${n(row.missing)}</b></span></small></span>
  </div>`,
    )
    .join('');
  const note = owned
    ? view.cost
      ? `<p role="status" data-upgrade-note>${html(equipmentUpgradeNote(view))}</p>`
      : '<p data-equipment-state="maximum">Maximum item level</p>'
    : rarity === 'EPIC'
      ? `<p data-epic-note>${html(view.epicIssue ?? 'Available for purchase with gems.')}</p>`
      : '';
  const actions = itemActions(view);
  return `<section class="equipment-inspect">
    <div class="equipment-scroll">
      <div class="equipment-detail-heading" data-rarity="${rarity}">
        ${button('equipment-catalog-back', icon('ArrowLeft', 22), 'game-btn stone', 'aria-label="Back to equipment catalog"')}
        ${nativeItemImage(slug)}
        <div><h2 id="blacksmith-item-heading" tabindex="-1">${html(itemName(slug))}</h2><p>${subtitle}</p><strong data-equipment-receipt role="status"></strong></div>
        ${button(
          `unit-preview:${slug}`,
          '',
          'equipment-preview',
          `aria-label="Watch ${html(itemName(slug))} in action" ${view.review ? 'disabled' : ''}`,
        )}
      </div>
      ${note}
      <p class="equipment-type">${rarity} · ${itemStats(slug, level ?? 1).passive ? 'Passive' : 'Active ability'} ${equipped}</p>
      <p>${html(EQUIPMENT_DESCRIPTIONS[slug] ?? 'Equipment attributes at the inspected level.')}</p>
      ${statsTable(view)}
      ${costs ? `<h3>Level ${level + 1} · Instant upgrade</h3><div class="equipment-cost">${costs}</div>` : ''}
    </div>
    ${actions ? `<div class="equipment-actions">${actions}</div>` : ''}
  </section>`;
}

function oreReview(view: View) {
  if (!view.review) return '';
  const { review, reviewGems, canConfirm } = view;
  const rows = view.reviewRows
    .map(
      (row) => `<div data-review-ore="${row.kind}">
    ${oreImage(row.kind)}<span><b data-review-missing>${n(row.missing)}</b> ${ORES[row.kind].name}
    <small>Use <b data-review-used>${n(row.used)}</b> from storage</small></span>
    <strong>${gem}<b data-review-ore-gems>${n(row.gems)}</b></strong>
  </div>`,
    )
    .join('');
  const confirm = button(
    'native-ore-buy',
    `<span data-review-action-label>${reviewGems ? 'Buy & upgrade' : 'Upgrade with stored ore'}</span> ${gem} <span data-review-gems>${n(reviewGems)}</span>`,
    `game-btn ${canConfirm ? 'green' : 'stone'}`,
    `${canConfirm ? '' : 'disabled'} aria-description="${html(equipmentConfirmNote(view))}"`,
  );
  return `<section class="ore-confirm-body" aria-label="Review missing ore">
    <div class="equipment-scroll">
      <div class="equipment-detail-heading" data-rarity="${view.rarity}">${nativeItemImage(view.slug)}<div>
        <h3 id="ore-review-heading" tabindex="-1">Review ore purchase</h3>
        <p>${html(itemName(view.slug))} · Level ${review.level} → ${review.level + 1}</p>
      </div></div>
      <p role="status" data-ore-review-note class="${view.reviewIssue ? 'ore-insufficient' : ''}">${html(equipmentConfirmNote(view))}</p>
      <div class="missing-ores">${rows}</div>
      <p class="gem-balance">Balance ${gem} <b data-review-wallet>${n(view.wallet)}</b> · Limit ${n(review.gems)}</p>
    </div>
    <div class="equipment-actions">${button('native-ore-cancel', 'Cancel', 'game-btn stone')}${confirm}</div>
  </section>`;
}

export function blacksmithPanel(m: GameModel, hero: HeroKind, view: View, facilityLink: string) {
  const tab = m.heroProgress(hero)
    ? `id="blacksmith-hero-panel" role="tabpanel" aria-labelledby="blacksmith-hero-tab-${hero}"`
    : '';
  return `${heroStrip(m, hero)}
    <div class="modal-body blacksmith-body">
      <div class="equipment-pages" ${tab}>
        ${inventory(m, hero, view, facilityLink)}
        <section class="equipment-detail" aria-label="${html(itemName(view.slug))} details" data-equipment-slug="${view.slug}">
          ${inspect(view)}${oreReview(view)}
        </section>
      </div>
    </div>${wallet(m)}`;
}

export function patchBlacksmith(root: HTMLElement, m: GameModel, view: View) {
  let oreChanged = false;
  for (const k of ORE_KEYS) {
    const balance = root.querySelector(`[data-ore-held="${k}"]`);
    const held = n(m.ores[k]);
    if (balance && balance.textContent !== held) {
      balance.textContent = held;
      oreChanged = true;
    }
    setText(root.querySelector(`[data-ore-cap="${k}"]`), n(m.oreCapacity[k]));
  }
  if (oreChanged) {
    const { levels } = m.gear;
    root.querySelectorAll<HTMLElement>('[data-upgrade-item]').forEach((card) => {
      const slug = card.dataset.upgradeItem!;
      if (readyForUpgrade(m, slug, levels[slug]))
        card.setAttribute('aria-description', 'Upgrade ready');
      else card.removeAttribute('aria-description');
    });
  }
  setText(root.querySelector('[data-smith-gems]'), n(view.wallet));
  for (const row of view.rows) {
    const card = root.querySelector<HTMLElement>(`[data-cost-ore="${row.kind}"]`);
    card?.classList.toggle('short', row.missing > 0);
    setText(card?.querySelector('[data-cost-held]'), n(row.held));
    setText(card?.querySelector('[data-cost-missing]'), n(row.missing));
  }
  for (const row of view.reviewRows) {
    const extra = root.querySelector<HTMLElement>(`[data-review-ore="${row.kind}"]`);
    setText(extra?.querySelector('[data-review-missing]'), n(row.missing));
    setText(extra?.querySelector('[data-review-used]'), n(row.used));
    setText(extra?.querySelector('[data-review-ore-gems]'), n(row.gems));
  }
  const upgrade = root.querySelector<HTMLButtonElement>(
    `[data-action="native-upgrade:${view.slug},${view.level}"]`,
  );
  const update = (
    control: HTMLButtonElement | null,
    enabled: boolean,
    color: string,
    reason?: string,
  ) => {
    if (!control) return;
    const focused = document.activeElement === control;
    control.disabled = !enabled;
    for (const c of ['green', 'blue', 'stone'])
      control.classList.toggle(c, c === (enabled ? color : 'stone'));
    if (reason && control.getAttribute('aria-description') !== reason)
      control.setAttribute('aria-description', reason);
    if (focused && !enabled) {
      const fallback =
        root.querySelector<HTMLElement>('[data-action="native-ore-cancel"]') ??
        root.querySelector<HTMLElement>('#blacksmith-item-heading');
      fallback?.focus({ preventScroll: true });
    }
  };
  const note = equipmentUpgradeNote(view);
  setText(root.querySelector('[data-upgrade-label]'), view.gems ? 'Review missing ore' : 'Upgrade');
  setText(root.querySelector('[data-upgrade-note]'), note);
  update(upgrade, view.canUpgrade && !view.review, view.gems ? 'blue' : 'green', note);
  if (upgrade && upgrade.dataset.equipmentState !== view.state)
    upgrade.dataset.equipmentState = view.state;
  const epicNote = view.epicIssue ?? 'Available for purchase with gems.';
  setText(root.querySelector('[data-epic-note]'), epicNote);
  update(
    root.querySelector<HTMLButtonElement>(`[data-action="epic-buy:${view.slug}"]`),
    view.canBuyEpic,
    'green',
    epicNote,
  );
  if (view.review) {
    const reviewNote = equipmentConfirmNote(view),
      status = root.querySelector<HTMLElement>('[data-ore-review-note]');
    status?.classList.toggle('ore-insufficient', !!view.reviewIssue);
    setText(status, reviewNote);
    setText(root.querySelector('[data-review-wallet]'), n(view.wallet));
    setText(root.querySelector('[data-review-gems]'), n(view.reviewGems));
    setText(
      root.querySelector('[data-review-action-label]'),
      view.reviewGems ? 'Buy & upgrade' : 'Upgrade with stored ore',
    );
    update(
      root.querySelector<HTMLButtonElement>('[data-action="native-ore-buy"]'),
      view.canConfirm,
      'green',
      reviewNote,
    );
  }
}
