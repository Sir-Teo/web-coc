import { localBoostEnd, collectorBoostTexts } from '../game/collector-boost';
import { isCollector } from '../game/collector-production';
import { BUILDINGS, BUILDING_KEYS, type BuildingKind } from '../game/data';
import { GEM_TEXTS } from '../game/gem-costs';
import type { Building, GameModel } from '../game/model';
import { hallBoostTiles } from './townhall-boosts';
import { projectTime } from './project-time';
import { townHallMergeInputs } from '../game/native-merges';
import { entryAllowance } from './townhall-progression';
import { compareBuildingStats, type BuildingStat } from './building-details';
import { button, html, n } from './menu-controls';
import { resourceEmblemSvg } from './clash-emblems';
import { statIcon } from './building-stats';
import { texts as chargeText } from '../../reference/hud/building-info-19.json';
import { shopPurchasePresentation } from './hud-state';
import { SPARKY } from '../game/sparky-stones';

export function buildingUpgradeQuote(m: GameModel, b: Building) {
  const issue = m.upgradeIssue(b);
  const resource = BUILDINGS[b.kind].resource;
  const cost = m.upgradeCost(b);
  const storage = issue?.kind === 'resources' && cost > m.resourceCap(resource);
  const state = storage
    ? 'storage'
    : issue?.kind === 'resources'
      ? 'short'
      : (issue?.kind ?? 'ready');
  return {
    issue,
    resource,
    cost,
    seconds: m.upgradeSeconds(b),
    state,
    canPurchase: state === 'ready' || state === 'short',
  };
}

// info_screen_new keeps the price and currency on the button, with a
// separate timer. Use the same live eligibility as the confirmation window.
export function buildingInfoPurchase(m: GameModel, b: Building) {
  const { resource, cost, seconds, issue, state, canPurchase } = buildingUpgradeQuote(m, b);
  const free = Math.max(0, m.builders - m.busy);
  const available = `${free} ${free === 1 ? 'builder' : 'builders'} free`;
  const note = state === 'storage' ? 'This upgrade exceeds your storage capacity.' : issue?.reason;
  const currency = resource === 'dark' ? 'dark_elixir' : resource;
  const label = `Upgrade to level ${b.level + 1} for ${n(cost)} ${GEM_TEXTS[resource]}`;
  const action = button(
    `upgrade:${b.id}`,
    `<strong>Upgrade to level ${b.level + 1}</strong><span>${n(cost)}<img src="/assets/hud-native/v19/info-${currency}.png" alt=""></span>`,
    `game-btn ${issue ? 'stone' : 'green'}`,
    `aria-label="${html(label)}" aria-describedby="info-upgrade-note" data-quote-state="${canPurchase ? state : 'blocked'}" ${canPurchase ? '' : 'disabled'}`,
  );
  return `<div class="info-cost info-purchase">
    <p class="info-action-note" id="info-upgrade-note"><strong>${available}</strong>${note ? html(note) : ''}</p>
    ${action}
    <div class="info-duration">${html(chargeText.time)}<strong>${projectTime(seconds)}</strong></div>
  </div>`;
}

// A confirmation only authorizes this particular building, level, price and duration.
export function reviewUpgrade(m: GameModel, b: Building) {
  const { resource, cost, seconds } = buildingUpgradeQuote(m, b);
  return { building: b, kind: b.kind, level: b.level, resource, cost, seconds };
}
export type UpgradeReview = ReturnType<typeof reviewUpgrade> & { charge?: number };

export function reviewSupercharge(m: GameModel, b: Building): UpgradeReview | null {
  const offer = m.superchargeOffer(b);
  if (!offer) return null;
  const { resource, cost, seconds, charge } = offer;
  return { building: b, kind: b.kind, level: b.level, resource, cost, seconds, charge };
}

export function upgradeTitle(review?: UpgradeReview) {
  if (!review) return 'Upgrade';
  if (!review.charge) return `Upgrade to level ${review.level + 1}?`;
  return chargeText.title
    .replace('<object>', BUILDINGS[review.kind].name)
    .replace('<number>', String(review.charge));
}

export function checkedUpgrade(m: GameModel, review: UpgradeReview) {
  const { building: b, kind, level, resource, cost, seconds } = review;
  if (
    m.battle ||
    m.selected !== b.id ||
    !m.state.buildings.includes(b) ||
    b.kind !== kind ||
    b.level !== level ||
    b.upgradeEnd
  )
    return null;
  if (review.charge) {
    const offer = m.superchargeOffer(b);
    if (
      !offer ||
      offer.charge !== review.charge ||
      offer.cost !== cost ||
      offer.resource !== resource ||
      offer.seconds !== seconds
    )
      return null;
    const balance = m.state[resource];
    const presentation = shopPurchasePresentation({
      locked: offer.issue?.kind === 'locked',
      busy: offer.issue?.kind === 'busy',
      balance,
      cost,
      resource,
      capacity: m.resourceCap(resource),
    });
    return { ...offer, ...presentation };
  }
  const quote = buildingUpgradeQuote(m, b);
  return quote.cost === cost && quote.resource === resource && quote.seconds === seconds
    ? quote
    : null;
}

export function upgradeFooter(m: GameModel, review: UpgradeReview) {
  const quote = checkedUpgrade(m, review);
  if (!quote)
    return '<p role="status">The building or price changed. Close this window and review the upgrade again.</p>';
  const { cost, resource, issue, state, canPurchase } = quote;
  const note =
    state === 'storage'
      ? 'Upgrade storage to hold this amount.'
      : state === 'short' && review.charge
        ? `Need ${n(cost - m.state[resource])} more ${GEM_TEXTS[resource]}.`
        : issue?.reason;
  const merges = review.kind === 'townhall' ? townHallMergeInputs(review.level + 1) : [];
  const warning = merges.length
    ? `This permanently merges ${merges.map((v) => `level ${v.level} ${BUILDINGS[v.kind].name}`).join(', ')} into the Town Hall.`
    : '';
  const losesBoost = isCollector(review.kind) &&
    localBoostEnd(review.building, m.clock, m.state.boosts?.resources);
  const message = [warning, losesBoost ? collectorBoostTexts.warning : '', note].filter(Boolean).join(' ');
  const name = BUILDINGS[review.kind].name;
  const action = review.charge
    ? `${chargeText.action} ${name} to Charge ${review.charge}`
    : `Upgrade ${name} to level ${review.level + 1}`;
  const label = `${action} for ${n(cost)} ${GEM_TEXTS[resource]}`;
  const currency = resource === 'dark' ? 'dark_elixir' : resource;
  const prefix = review.charge ? 'info' : 'upgrade';
  return (
    `<p id="upgrade-note" role="status">${html(message)}</p>` +
    button(
      'confirm-upgrade',
      (review.charge ? `<span class="charge-action">${html(chargeText.action)}</span>` : '') +
        `<span>${n(cost)}</span><span aria-hidden="true" class="upgrade-currency" style="--currency:url('/assets/hud-native/v19/${prefix}-${currency}.png')">${resourceEmblemSvg(resource)}</span>`,
      'upgrade-purchase',
      `aria-label="${html(label)}" data-quote-state="${state}" ${cost >= 1000000 ? 'data-long-price' : ''} aria-describedby="upgrade-note" ${canPurchase ? '' : 'disabled'}`,
    ) +
    (review.charge
      ? `<div class="charge-time">${html(chargeText.time)}<b>${projectTime(review.seconds)}</b></div>`
      : '')
  );
}

function statBar(before: string, after: string) {
  // A bar shows the old share of the new value only for like-for-like quantities.
  const parse = (s: string) => /^\+?([\d,.]+)([^\d]*)$/.exec(s);
  const a = parse(before),
    b = parse(after);
  if (!a || !b || a[2] !== b[2]) return '';
  const from = Number(a[1].replaceAll(',', '')),
    to = Number(b[1].replaceAll(',', ''));
  return to > from && from >= 0
    ? `<div class="upgrade-bar" aria-hidden="true"><b style="width:${(from / to) * 100}%"></b></div>`
    : '';
}

export function upgradeBody(
  review: UpgradeReview,
  portrait: string,
  current: BuildingStat[],
  next: BuildingStat[],
  unlocks: string[],
  art: (kind: BuildingKind) => string,
) {
  const { kind, level, seconds } = review;
  const movingGuardians = kind === 'townhall' && level === 18;
  const data = compareBuildingStats(current, next).filter(
    row => !movingGuardians || !row.label.startsWith('Guardian'),
  );
  const changes = data.filter((row) => row.change !== 'same');
  const shown = review.charge
    ? [...changes, ...data.filter((row) => row.change === 'same')]
    : changes.length
      ? changes
      : data.slice(0, 3);
  const rows = shown
    .map(
      (row) => `
    <li data-change="${row.change}" data-stat="${html(row.label)}">${statIcon(kind, row.label, row.icon)}
      <div><span>${html(row.label)}</span>
      <strong>${html(row.current)}${row.change === 'same' ? '' : ` → <em>${html(row.next)}</em>`}</strong>
      ${row.label === 'Attack speed' ? '' : statBar(row.current, row.next)}</div>
    </li>`,
    )
    .join('');
  if (review.charge) {
    const earned = review.charge - 1;
    return `<div class="modal-body charge-review">
      <div class="charge-art">
        <img src="${portrait}" alt="${html(BUILDINGS[kind].name)} level ${level}">
        <span class="stone-reward"><img src="/${SPARKY.assets.stone.path}" alt="">+${SPARKY.supercharge} ${html(SPARKY.texts.name)}</span>
        <details class="charge-help">
          <summary aria-label="${html(chargeText.helpTitle)}" title="${html(chargeText.hint)}">i</summary>
          <div tabindex="0"><h2>${html(chargeText.helpTitle)}</h2>
            ${[chargeText.item1, chargeText.item2, chargeText.item3].map((item) => `<p>${html(item)}</p>`).join('')}
          </div>
        </details>
      </div>
      <div class="charge-stats" tabindex="0">
        <ul class="upgrade-stats" aria-label="Charge ${earned} to Charge ${review.charge}">${rows}</ul>
        <p>${html(chargeText.info)}</p>
      </div>
    </div>`;
  }
  const additions =
    kind === 'townhall'
      ? BUILDING_KEYS.flatMap((key) => {
          const before = entryAllowance(key, level).count;
          const delta = entryAllowance(key, level + 1).count - before;
          if (delta <= 0) return [];
          return [
            `<li title="${html(BUILDINGS[key].name)}"><img src="${art(key)}" alt=""><strong>+${delta}</strong><span>${html(BUILDINGS[key].name)}</span></li>`,
          ];
        })
      : [];
  return `<div class="modal-body upgrade-body">
    <div class="upgrade-preview">
      <div class="upgrade-art"><h2>${html(BUILDINGS[kind].name)}</h2>
        <img src="${portrait}" alt="${html(BUILDINGS[kind].name)} level ${level + 1}">
        <div class="upgrade-time"><span>Upgrade time</span><b>${projectTime(seconds)}</b></div>
      </div>
      <ul class="upgrade-stats" aria-label="Level ${level} to level ${level + 1}">${rows}</ul>
    </div>
    ${movingGuardians ? '<p class="upgrade-description">Guardians keep their levels. Place the free Guardian Shrine to resume defense.</p>' : ''}
    ${kind === 'townhall' ? hallBoostTiles(level + 1) : ''}
    ${additions.length ? `<h3>New buildings and traps</h3><ul class="upgrade-additions">${additions.join('')}</ul>` : ''}
    ${unlocks.length ? `<h3>Unlocks at level ${level + 1}</h3><p class="upgrade-unlocks">${html(unlocks.join(', '))}</p>` : ''}
    ${!additions.length && !unlocks.length ? `<p class="upgrade-description">${html(BUILDINGS[kind].description)}</p>` : ''}
  </div>`;
}
