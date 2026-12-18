import { buildingFinishAt } from '../game/work-forecast';
import { labels } from '../../reference/hud/treasury-19.json';
import {
  STAR_BONUS_STARS,
  TOWN_HALL_BOOST_MULTIPLIER,
  TREASURY_RESOURCES,
  type Treasury,
} from '../game/leagues';
import { formatTime as time, type GameModel } from '../game/model';
import { button, html, n, setText } from './menu-controls';
import { repairLink } from './castle-repair';
import { bonusOverviewButton } from './star-bonus-overview';
import { icon, resource } from './icons';
import { TREASURY_DARK_TOWN_HALL, TREASURY_NAMES, treasuryView } from './treasury-view';

type View = ReturnType<typeof treasuryView>;
type Row = View['rows'][number];
export type TreasuryReceipt = { moved: Treasury; remaining: Treasury };

export function treasuryTabs(active: 'magic-items' | 'treasury') {
  const tab = (target: typeof active, label: string) =>
    button(
      `treasury-tab:${target}`,
      html(label),
      'treasury-tab',
      target === active ? 'aria-current="page"' : '',
    );
  return `<nav class="treasury-tabs" aria-label="Treasury">
    ${tab('treasury', labels.TAB_TREASURY_RESOURCES)}
    ${tab('magic-items', labels.TAB_TREASURY_BOOSTERS)}
  </nav>`;
}

function collectionNote(view: View) {
  switch (view.state) {
    case 'empty':
      return labels.NO_TREASURY_LOOT_TO_COLLECT;
    case 'blocked':
      return 'None of the banked loot fits. Make room in village storages.';
    case 'unavailable':
      return view.gate === 'ready'
        ? 'Return to your village to collect.'
        : 'Finish the Clan Castle to collect.';
    case 'partial':
      return 'Collect what fits. The rest stays in the Treasury.';
    default:
      return 'All banked resources fit in village storages.';
  }
}

function barFill(row: Row) {
  return `scaleX(${Math.min(1, row.held / row.capacity)})`;
}

function resourceRow(row: Row) {
  const bar = row.capacity
    ? `<span role="progressbar" data-treasury-bar
    aria-label="${row.name} in the Treasury" aria-valuemin="0" aria-valuemax="${row.capacity}"
    aria-valuenow="${Math.min(row.held, row.capacity)}" aria-valuetext="${n(row.held)} of ${n(row.capacity)} ${row.name}">
    <i style="transform:${barFill(row)}"></i></span>`
    : '';
  return `<details class="treasury-row" data-treasury="${row.kind}" name="treasury-amounts">
    <summary aria-label="${row.name} transfer details">
      <span class="treasury-meter">${bar}<b data-treasury-balance>${n(row.held)} / ${n(row.capacity)}</b></span>
      <img src="/assets/hud-native/v19/wallet-${row.kind}.png" alt="${row.name}">
    </summary>
    <div class="treasury-transfer">
      <b>${row.name}</b><span>Bank room <b data-treasury-room>${n(row.bankRoom)}</b></span>
      <span data-treasury-over>${row.over ? `${n(row.over)} above current Treasury capacity.` : ''}</span>
      <span>Village storage</span><b data-storage-balance>${n(row.storage)} / ${n(row.storageCap)}</b>
      <span>Storage room</span><b data-storage-room>${n(row.storageRoom)}</b>
      <span>Collect now</span><b data-treasury-move>${n(row.move)}</b>
      <span>Stays banked</span><b data-treasury-remain>${n(row.remain)}</b>
    </div>
  </details>`;
}

function bonusStatus(m: GameModel, status: string) {
  return `${Math.min(m.starBonus.stars, STAR_BONUS_STARS)}/${STAR_BONUS_STARS} stars · ${status}`;
}

function bonusPreview(m: GameModel, view: View, status: string) {
  const rewards = view.rows
    .map(
      (
        row,
      ) => `<div class="${row.bonusLost ? 'loss' : ''}" data-treasury-bonus-resource="${row.kind}">
      <b>${resource(row.kind)} ${row.name}</b>
      <small>Reward <strong data-bonus-reward>${n(row.bonus)}</strong></small>
      <small>Fits <strong data-bonus-fit>${n(row.bonusFit)}</strong></small>
      <small>Lost <strong data-bonus-lost>${n(row.bonusLost)}</strong></small>
    </div>`,
    )
    .join('');
  return `<section class="treasury-bonus-section">
    <header><h2>${icon('Star', 17)} Star Bonus ${bonusOverviewButton()}</h2>
      <small data-treasury-bonus-status>${html(bonusStatus(m, status))}</small></header>
    <p class="treasury-boost" data-treasury-boost ${view.boostLeft ? '' : 'hidden'}>
      ${icon('Zap', 14)} ${TOWN_HALL_BOOST_MULTIPLIER}× Town Hall boost · <b data-treasury-boost-time>${time(view.boostLeft)}</b> left</p>
    ${
      view.gate === 'ready'
        ? `<p>Make room before claiming. Bonus loot above Treasury capacity is lost.</p>
      <div class="treasury-bonus-grid">${rewards}</div>`
        : '<p>Earn stars in Battle or Ladder after the Clan Castle is ready.</p>'
    }
    <p>Ore goes to the Blacksmith.</p>
    ${button('treasury-bonus', 'View Star Bonus', 'game-btn blue')}
  </section>`;
}

function gate(m: GameModel, view: View, facility: string) {
  const building = view.building;
  const buildingNow = view.gate === 'constructing' && building;
  const locked = view.gate === 'locked';
  return `<section class="treasury-gate">
    <h2 tabindex="-1" data-treasury-summary-heading>${buildingNow ? 'Clan Castle under construction' : 'Treasury unavailable'}</h2>
    <p>${
      buildingNow
        ? `Finish the Clan Castle to access the Treasury.${
            building.upgradeEnd
              ? ` Time left <b data-upgrade="${building.id}">${time((buildingFinishAt(m, building) - m.clock) / 1000)}</b>.`
              : ''
          }`
        : locked
          ? `The Clan Castle unlocks at Town Hall ${view.unlock}. Your Town Hall is level <span data-treasury-townhall>${view.townhall}</span>.`
          : 'Build the Clan Castle to bank and collect bonus loot.'
    }</p>
    ${
      buildingNow
        ? button(`select-building:${building.id}`, 'Locate Clan Castle', 'game-btn blue')
        : locked
          ? button('progression', 'Town Hall progression', 'game-btn blue')
          : repairLink() + facility
    }
    ${
      view.any
        ? `<div class="treasury-retained"><b>Previously banked resources remain saved until the castle is available.</b>
      ${view.rows.map((row) => `<span>${resource(row.kind)} ${row.name} <b data-treasury-retained="${row.kind}">${n(row.held)}</b></span>`).join('')}</div>`
        : ''
    }
  </section>`;
}

function lastCollection(receipt: TreasuryReceipt) {
  return `<section class="treasury-receipt">
    <h2 id="treasury-receipt-heading" tabindex="-1">Last collection</h2>
    ${TREASURY_RESOURCES.filter((k) => receipt.moved[k] || receipt.remaining[k])
      .map(
        (k) =>
          `<p>${resource(k)} <b>${TREASURY_NAMES[k]}</b> · <strong data-receipt-moved="${k}">${n(receipt.moved[k])}</strong> collected · <strong data-receipt-remained="${k}">${n(receipt.remaining[k])}</strong> left</p>`,
      )
      .join('')}
  </section>`;
}

export function treasuryWindow(
  m: GameModel,
  receipt: TreasuryReceipt | undefined,
  status: string,
  facility: string,
) {
  const view = treasuryView(m);
  const rows = view.rows.filter((row) => row.visible);
  const castle = view.castle;
  const note = html(collectionNote(view));
  const content = !castle
    ? gate(m, view, facility)
    : `
    ${receipt ? lastCollection(receipt) : ''}
    <div class="treasury-overview">
    <div class="treasury-bank">
      ${button('treasury-details', '', 'treasury-details', 'aria-label="View storage and Star Bonus details"')}
      <div class="treasury-illustration" aria-hidden="true">
        <i class="treasury-halo"></i><i class="treasury-halo"></i>
        <img class="treasury-loot" src="/assets/hud-native/v19/treasury-loot.png" alt="">
        <b class="treasury-glint"></b><b class="treasury-glint"></b>
        <b class="treasury-glint"></b><b class="treasury-glint"></b>
      </div>
      <div>${rows.map(resourceRow).join('')}</div>
    </div>
    <p class="treasury-copy">${html(labels.TREASURY_DESCRIPTION)}</p>
    </div>
    <section class="treasury-summary">
      <b tabindex="-1" data-treasury-summary-heading>Town Hall <span data-treasury-townhall>${view.townhall}</span> · Clan Castle level <span data-treasury-castle-level>${castle.level}</span></b>
      ${castle.upgradeEnd ? `<span>Upgrading · <span data-upgrade="${castle.id}">${time((buildingFinishAt(m, castle) - m.clock) / 1000)}</span> left</span>` : ''}
      ${view.townhall < TREASURY_DARK_TOWN_HALL && !rows.some((r) => r.kind === 'dark') ? `<span>Dark Elixir unlocks at Town Hall ${TREASURY_DARK_TOWN_HALL}.</span>` : ''}
      ${button('treasury-storage', 'View village storages', 'game-btn blue')}
    </section>`;
  return `${treasuryTabs('treasury')}
    <div class="modal-body treasury-body" data-treasury-gate="${view.gate}"
      data-treasury-rows="${rows.map((r) => r.kind).join(',')}" data-treasury-any="${view.any}" data-collection-state="${view.state}">
      ${content}
      ${bonusPreview(m, view, status)}
    </div>
    <footer class="treasury-footer">
      <p data-treasury-collection-note>${note}</p>
      ${button(
        'treasury-collect',
        html(labels.BUTTON_COLLECT),
        'treasury-collect',
        `${view.canCollect ? '' : 'disabled'} aria-description="${note}" aria-label="Collect all resources that fit in village storages"`,
      )}
    </footer>`;
}

// The three meter rows only depend on these quantities while the facility
// and visible resources stay the same. Timers and the footer update separately.
const displayedRows = new WeakMap<HTMLElement, View['rows']>();
function unchanged(a: Row | undefined, b: Row) {
  return (
    a &&
    a.kind === b.kind &&
    a.held === b.held &&
    a.capacity === b.capacity &&
    a.storage === b.storage &&
    a.storageCap === b.storageCap &&
    a.bonus === b.bonus &&
    a.bonusFit === b.bonusFit &&
    a.bonusLost === b.bonusLost
  );
}

/** Keep the focused control and any open transfer breakdown mounted across ticks.
 * Return false when the facility or available resource rows have changed. */
export function patchTreasury(root: HTMLElement, m: GameModel, status: string) {
  const body = root.querySelector<HTMLElement>('.treasury-body');
  if (!body) return true;
  const view = treasuryView(m),
    rows = view.rows.filter((row) => row.visible);
  if (
    body.dataset.treasuryGate !== view.gate ||
    body.dataset.treasuryRows !== rows.map((row) => row.kind).join(',') ||
    (view.gate !== 'ready' && body.dataset.treasuryAny !== String(view.any))
  ) {
    return false;
  }
  if (body.dataset.collectionState !== view.state) body.dataset.collectionState = view.state;
  setText(root.querySelector('[data-treasury-townhall]'), String(view.townhall));
  setText(root.querySelector('[data-treasury-castle-level]'), String(view.castle?.level ?? 0));
  const previous = displayedRows.get(body);
  for (const [index, row] of view.rows.entries()) {
    if (unchanged(previous?.[index], row)) continue;
    const card = body.querySelector<HTMLElement>(`[data-treasury="${row.kind}"]`);
    if (card) {
      setText(card.querySelector('[data-treasury-balance]'), `${n(row.held)} / ${n(row.capacity)}`);
      setText(card.querySelector('[data-treasury-room]'), n(row.bankRoom));
      setText(
        card.querySelector('[data-treasury-over]'),
        row.over ? `${n(row.over)} above current Treasury capacity.` : '',
      );
      setText(
        card.querySelector('[data-storage-balance]'),
        `${n(row.storage)} / ${n(row.storageCap)}`,
      );
      setText(card.querySelector('[data-storage-room]'), n(row.storageRoom));
      setText(card.querySelector('[data-treasury-move]'), n(row.move));
      setText(card.querySelector('[data-treasury-remain]'), n(row.remain));
      const bar = card.querySelector<HTMLElement>('[data-treasury-bar]');
      if (!!bar !== !!row.capacity) return false;
      const value = `${n(row.held)} of ${n(row.capacity)} ${row.name}`;
      if (bar && bar.getAttribute('aria-valuetext') !== value) {
        bar.setAttribute('aria-valuemax', String(row.capacity));
        bar.setAttribute('aria-valuenow', String(Math.min(row.held, row.capacity)));
        bar.setAttribute('aria-valuetext', value);
        const fill = bar.querySelector<HTMLElement>('i');
        if (fill) fill.style.transform = barFill(row);
      }
    }
    setText(body.querySelector(`[data-treasury-retained="${row.kind}"]`), n(row.held));
    const bonus = body.querySelector<HTMLElement>(`[data-treasury-bonus-resource="${row.kind}"]`);
    setText(bonus?.querySelector('[data-bonus-reward]'), n(row.bonus));
    setText(bonus?.querySelector('[data-bonus-fit]'), n(row.bonusFit));
    setText(bonus?.querySelector('[data-bonus-lost]'), n(row.bonusLost));
    bonus?.classList.toggle('loss', row.bonusLost > 0);
  }
  displayedRows.set(body, view.rows);
  setText(body.querySelector('[data-treasury-bonus-status]'), bonusStatus(m, status));
  body.querySelector('[data-treasury-boost]')?.toggleAttribute('hidden', !view.boostLeft);
  setText(body.querySelector('[data-treasury-boost-time]'), time(view.boostLeft));
  const note = collectionNote(view);
  setText(root.querySelector('[data-treasury-collection-note]'), note);
  const collect = root.querySelector<HTMLButtonElement>('[data-action="treasury-collect"]');
  if (collect) {
    const focused = document.activeElement === collect;
    if (collect.disabled === view.canCollect) collect.disabled = !view.canCollect;
    if (collect.getAttribute('aria-description') !== note)
      collect.setAttribute('aria-description', note);
    if (focused && collect.disabled)
      root
        .querySelector<HTMLElement>('[data-treasury-summary-heading]')
        ?.focus({ preventScroll: true });
  }
  return true;
}
