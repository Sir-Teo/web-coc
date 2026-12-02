import { labels } from '../../reference/hud/producer-info.json';
import { BUILDINGS, isStorage, type StorageKind } from '../game/data';
import { isCollector, producerBoost, type CollectorKind } from '../game/collector-production';
import type { Building, GameModel } from '../game/model';
import { superchargeCount, superchargeQuote } from '../game/native-supercharge';
import { shieldTime } from '../game/magic-shield';
import { requiredTownHall } from '../game/progression';
import { producerAmount, productionStats, producerStats, storageStats } from './producer-stats';
import { infoPageButtons } from './recipe-choice-detail';

export function resourceBuildingInfo(m: GameModel, b: Building, portrait: (kind: CollectorKind | StorageKind, level: number) => string, page: 'stats' | 'details',
  review: boolean, purchase: () => string) {
  const kind = b.kind;
  if (!isCollector(kind) && !isStorage(kind)) return '';
  const { name, description, maxLevel } = BUILDINGS[kind];
  const capped = b.level >= maxLevel, active = !!b.upgradeEnd;
  const next = Math.min(maxLevel, b.level + 1);
  const level = review || (active && !b.constructing && !b.improving) ? next : b.level;
  const charge = b.supercharge ?? 0, maxCharge = superchargeCount(kind);
  const template = review ? labels.upgrade : active && !b.constructing && !b.improving ? labels.upgrading : labels.info;
  const title = buildingInfoTitle(template, name, level);
  const { tiles, rows } = isStorage(kind) ? storageStats(kind, b.level, capped ? undefined : next, maxLevel, review)
    : producerStats(kind, productionStats(kind, b.level, charge), capped ? undefined : productionStats(kind, next),
      productionStats(kind, maxLevel, capped ? maxCharge : 0), review);
  const bolts = capped && maxCharge ? `<div class="charge-review-bolts" aria-label="Charge ${charge} of ${maxCharge}">${Array.from({ length: maxCharge }, (_, i) =>
    `<img src="/assets/hud-native/producer-charge-${i < charge ? 'on' : 'off'}.webp" alt="">`).join('')}</div>` : '';
  const details = `<p>${description}</p><table><thead><tr><th>Stat</th><th>Level ${b.level}</th>${capped ? '' : `<th>Level ${next}</th>`}</tr></thead><tbody>${rows}</tbody></table>`;
  const warning = review && isCollector(kind) && m.producerBoostEnd(b) > m.clock
    ? `<p class="producer-boost-warning" role="note">${producerBoost.labels.endText}</p>` : '';
  let footer: string;
  if (active) {
    footer = fieldJobFooter(m, b);
  } else if (capped) {
    const quote = superchargeQuote(kind, charge);
    footer = quote && m.townhallLevel >= quote.townhall
      ? `<button class="ci-upgrade" data-action="supercharge:${b.id}" aria-label="Supercharge ${name}"><b>Supercharge</b><span>${producerAmount(quote.cost)} <img src="/assets/hud-native/shop-${quote.resource}.webp" alt="${quote.resource}"></span></button>
        <div class="ci-time">Upgrade time<strong>${shieldTime(quote.seconds * 1000)}</strong></div>`
      : `<div class="producer-info-sign${quote ? ' locked' : ''}">${quote ? 'Requires Town Hall ' + quote.townhall : 'Fully upgraded'}</div>`;
  } else if (b.level >= m.maxLevel(kind)) {
    const hall = requiredTownHall(kind, next);
    footer = `<div class="producer-info-sign locked">${hall ? 'Requires Town Hall ' + hall : 'Maximum level for this Town Hall'}</div>`;
  } else footer = purchase();
  return `<div class="modal-backdrop ci-backdrop"><section class="native-info-window producer-info${review ? ' producer-upgrade-review' : ''}" role="dialog" aria-modal="true" aria-labelledby="producer-info-title">
    <header class="ci-head"><h2 id="producer-info-title">${title}</h2>
      <div class="ci-progress" role="progressbar" aria-label="${name} level" aria-valuemin="0" aria-valuemax="${maxLevel}" aria-valuenow="${level}"><i style="width:${100 * level / maxLevel}%"></i></div>
      ${bolts}<button class="ci-close" data-action="close" aria-label="Close dialog"></button></header>
    <div class="ci-preview"><div class="ci-field"><img src="${portrait(kind, level)}" alt="Level ${level} ${name}"></div></div>
    <div class="ci-well"><div class="ci-content info-body">${warning}${page === 'stats' ? `<dl class="ci-tiles">${tiles}</dl>` : details}</div>
      <div class="ci-pages" role="group" aria-label="Information pages">${infoPageButtons(name, page, 'producer-info-page')}</div></div>
    <footer class="ci-footer">${footer}</footer></section></div>`;
}

export function fieldJobFooter(m: GameModel, b: Building) {
  return `<button class="ci-upgrade" data-action="finish:${b.id}" aria-label="Finish ${BUILDINGS[b.kind].name} now"><b>${labels.finish}</b><span><b data-finish="${b.id}">${m.finishCost(b)}</b><img src="/assets/hud-native/shop-gems.webp" alt="gems"></span></button>
      <div class="ci-time">Time left<strong data-upgrade="${b.id}" data-long-units>${shieldTime(b.upgradeEnd! - m.clock)}</strong></div>`;
}

export function buildingInfoTitle(template: string, name: string, level: number) {
  return template.replace('<object>', name).replace('<number>', String(level))
    .replace('<cffcc33>', '<span>').replace('</c>', '</span>');
}
