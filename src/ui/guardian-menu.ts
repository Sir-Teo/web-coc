import motion from '../../reference/hud/guardian-menu-poses.json';
import source from '../../reference/hud/guardians.json';
import { GUARDIAN_KINDS, guardianLevels, guardianStats, type GuardianKind } from '../game/native-guardians';
import { shieldTime } from '../game/magic-shield';
import { MAGIC_ITEMS } from '../game/magic-items';
import type { GameModel } from '../game/model';
import { html } from './html';
import './guardian-help-entry.css';
import './guardian-menu.css';

const words = source.text;
const art = '/assets/hud-native/guardians/';
const amount = (n: number) => n.toLocaleString('en-US').replaceAll(',', '\u00a0');
const close = '<button data-action="close" class="gd-close" aria-label="Close"></button>';
export type GuardianReview = { view: 'help' } | { view: 'info'; kind: GuardianKind } |
  { view: 'upgrade'; kind: GuardianKind; key: string; level: number; cost: number; seconds: number } |
  { view: 'cancel' | 'finish' | 'book'; kind: GuardianKind; revision: number; book?: string };

function card(m: GameModel, kind: GuardianKind, selected: GuardianKind) {
  const text = source.guardians[kind], g = m.guardianProgress(kind), offer = m.guardianOffer(kind);
  const active = selected === kind, working = !!g.upgradeEnd;
  const books = working ? m.booksFor({ guardian: kind }) : [];
  const book = books[0];
  const base = art + kind;
  const body = m.reducedMotion ? `<img src="${base}.webp" alt="">` :
    `<img src="${base}-intro.webp" data-portrait-motion="${base}" data-entrance-ms="${motion.poses[kind].introMs}" alt="" draggable="false">`;
  const upgrade = offer ? `<button class="gd-upgrade ${m.state[offer.resource] < offer.cost ? 'short' : ''}" data-action="guardian-upgrade:${kind}" aria-label="Upgrade ${text.name} to level ${offer.level}"><span>${words.upgrade}</span><b>${amount(offer.cost)}</b></button>` :
    working ? `<div class="gd-running"><span data-guardian-timer="${kind}">${shieldTime(g.upgradeEnd! - m.clock)}</span>
      <button class="gd-cancel" data-action="guardian-cancel:${kind}" aria-label="Cancel ${text.name} upgrade">${words.cancel}</button>
      <button class="gd-finish" data-action="guardian-finish:${kind}" aria-label="Finish ${text.name} now">${words.finish}<b data-guardian-gems="${kind}">${m.finishCost(g)}</b></button></div>` :
    '<span class="gd-max">Max Level</span>';
  const status = active && !working ? `<span class="gd-on">${words.active}</span>` : working ?
    `<span class="gd-busy">${html(words.busy)}</span>` :
    `<button class="gd-select" data-action="guardian-select:${kind}" aria-label="Select ${text.name}">${words.select}</button>`;
  return `<article class="gd-card ${working ? 'upgrading' : active ? 'selected' : ''}" data-guardian="${kind}" aria-label="${text.name} level ${g.level}" aria-current="${active}">
    <div class="gd-model">${body}</div><b class="gd-level">${g.level}</b><h3>${text.name}</h3>
    <button class="gd-card-info" data-action="guardian-info:${kind}" aria-label="Info about ${text.name}"></button>
    ${book ? `<button class="gd-book" data-action="guardian-book:${kind}" aria-label="Use ${html(MAGIC_ITEMS[book].name)} for ${text.name}"><img src="/${MAGIC_ITEMS[book].icon!.path}" alt=""></button>` : ''}
    ${upgrade}${status}</article>`;
}

function guardianInfo(kind: GuardianKind, level: number) {
  const unit = source.guardians[kind], labels = words.stats;
  const stats = guardianStats(kind, level), max = guardianStats(kind, guardianLevels(kind));
  const tile = (label: string, value: string) =>
    `<div class="gd-stat"><dt>${html(label)}</dt><dd>${html(value)}</dd></div>`;
  const meter = (label: string, current: number, maximum: number, icon: string) =>
    `<div class="gd-stat gd-meter" style="--unfilled:${3 + 94 * (1 - current / maximum)}%">
      <img src="${icon}" alt=""><dt>${html(label)}</dt><dd>${amount(current)}</dd></div>`;
  const dps = (s: typeof stats) => Math.round(s.damage / s.interval);
  const reach = stats.pierce && max.pierce ?
    meter(labels.pushback, stats.pushback, max.pushback, art + 'pushback.webp') +
    meter(labels.postHit, stats.pierce.extra, max.pierce.extra, art + 'post-hit.webp') : '';
  return `<section class="native-info-window gd-info" role="dialog" aria-modal="true" aria-labelledby="gd-detail-title">
    <header class="ci-head"><h2 id="gd-detail-title">${html(unit.name)} (Level ${level})</h2>
      <button class="ci-close" data-action="close" aria-label="Close"></button></header>
    <div class="ci-preview gd-info-portrait"><img src="${art}${kind}.webp" alt=""></div>
    <div class="gd-info-data"><div class="ci-well"><dl class="gd-stat-grid" aria-label="${unit.name} statistics">
      ${meter(labels.hp, stats.hp, max.hp, '/assets/hud-native/info-hp.webp')}
      ${meter(labels.dps, dps(stats), dps(max), '/assets/hud-native/info-damage.webp')}${reach}
      ${tile(labels.range, labels.tiles.replace('<number>', amount(stats.range)))}${tile(labels.type, labels.splash)}
      ${tile(labels.targets, labels.both)}${tile(labels.speed, amount(stats.speed * 8))}
    </dl></div><p class="gd-info-description">${html(unit.description)}</p></div></section>`;
}

function overlay(m: GameModel, review: GuardianReview) {
  if (review.view === 'help') {
    const tips = words.help.map(t => html(t).replace(/&lt;cffcc33&gt;(.*?)&lt;\/c&gt;/g, '<strong>$1</strong>'));
    return `<section class="gd-help" role="dialog" aria-modal="true" aria-label="About Guardians" data-still="${m.reducedMotion}">
      <h2 class="gd-help-heading">${words.helpTitle}</h2>
      ${tips.slice(0, 3).map((tip, i) => `<article class="gd-help-${i+1}"><img src="${art}help-${i+1}.webp" alt=""><p>${tip}</p></article>`).join('')}
      <button class="gd-help-continue" data-action="close">${words.continue}</button></section>`;
  }
  const kind = review.kind, unit = source.guardians[kind], g = m.guardianProgress(kind);
  if (review.view === 'info') return guardianInfo(kind, g.level);
  if (review.view === 'upgrade') {
    const stats = guardianStats(kind, review.level - 1), next = guardianStats(kind, review.level);
    const row = (label: string, current: number, gain: number) => `<li><small>${label}</small><b>${amount(current)}${gain ? ` <em>(+${amount(Math.round(gain))})</em>` : ''}</b></li>`;
    const available = m.guardianOffer(kind)?.key === review.key;
    const reason = !available ? 'This upgrade is no longer available.' : m.busy >= m.builders ? 'All builders are busy.' :
      m.state.elixir < review.cost && m.resourceCap('elixir') < review.cost ? 'Increase your Elixir Storage capacity first.' : '';
    return `<section class="opening-hall-window gd-detail" role="dialog" aria-modal="true" aria-labelledby="gd-detail-title">
      <h2 id="gd-detail-title">Upgrade to level ${review.level}?</h2><button data-action="close" class="opening-hall-close" aria-label="Close"></button>
      <div class="gd-portrait"><img src="${art}${kind}.webp" alt="${unit.name}"></div>
      <ul>${row('Damage per second', stats.damage / stats.interval, next.damage / next.interval - stats.damage / stats.interval)}${row('Hitpoints', stats.hp, next.hp - stats.hp)}</ul>
      <p class="gd-description">${html(unit.description)}</p>
      <p class="hall-timer">Upgrade time<b>${shieldTime(review.seconds * 1000)}</b></p>
      ${reason ? `<p class="gd-warning" role="status">${html(reason)}</p>` : ''}
      <button class="opening-cost-button ${m.state.elixir < review.cost ? 'short' : ''}" data-action="guardian-commit" aria-label="Upgrade ${unit.name} for ${review.cost.toLocaleString('en-US')} elixir"${reason ? ' disabled' : ''}>${amount(review.cost)}<img src="/assets/hud-native/shop-elixir.webp" alt=""></button>
      </section>`;
  }
  const live = !!g.upgradeEnd && g.revision === review.revision;
  const cancel = review.view === 'cancel', book = review.view === 'book' && review.book;
  const canUse = book ? live && m.booksFor({ guardian: kind }).includes(book) : live;
  const name = book && MAGIC_ITEMS[book].name;
  const prompt = !canUse ? 'This upgrade is no longer available.' : cancel ? `Do you really want to stop upgrading ${unit.name}? Only 50% of the cost will be refunded.` :
    book ? `Do you want to finish the upgrade of ${unit.name} with ${name}?` : `Do you want to finish the upgrade of ${unit.name} now?`;
  return `<section class="native-gem-dialog ${cancel ? 'job-stop-dialog' : book ? 'job-book-dialog' : ''}" role="dialog" aria-modal="true" aria-labelledby="gd-question">
    <h2 id="gd-question">${cancel ? 'Stop upgrade?' : 'Finish now!'}</h2><p class="gem-dialog-text">${html(prompt)}</p>
    ${cancel ? `<button class="job-keep" data-action="close">Cancel</button><button class="job-stop" data-action="guardian-commit"${!live ? ' disabled' : ''}>Okay</button>` :
      `<button class="gem-dialog-close" data-action="close" aria-label="Close"></button><button class="gem-dialog-buy" data-action="guardian-commit" ${!canUse || (!book && m.state.gems < m.finishCost(g)) ? 'disabled' : ''} aria-label="Finish ${unit.name} with ${name || 'gems'}"><span ${book ? '' : `data-guardian-gems="${kind}"`}>${book ? 1 : m.finishCost(g)}</span>${book ? `<img src="/${MAGIC_ITEMS[book].icon!.path}" alt="">` : ''}</button>`}</section>`;
}

export function guardianMenu(m: GameModel, review?: GuardianReview) {
  const kind = m.townhall?.guardian ?? 'longshot', current = source.guardians[kind];
  return `<div class="modal-backdrop gd-backdrop"><section class="gd-window" ${review ? 'inert aria-hidden="true"' : 'role="dialog" aria-modal="true" aria-labelledby="gd-title"'}>
    <h2 id="gd-title">${words.title}</h2>${close}<b class="gd-wallet" aria-label="${m.state.elixir} elixir">${amount(Math.floor(m.state.elixir))}</b>
    <div class="gd-banner"><img src="${art}banner-${kind}.webp" alt=""><span>${m.guardianProgress(kind).upgradeEnd ? html(words.upgrading) : words.active}</span><h3>${current.name}</h3><p>${html(current.subtitle)}</p></div>
    <button class="gd-help-open" data-action="guardian-help" aria-label="About Guardians"></button>
    <div class="gd-cards" role="region" aria-label="Guardian cards">${GUARDIAN_KINDS.map(k => card(m,k,kind)).join('')}</div>
    </section>${review ? `<div class="gd-shade">${overlay(m, review)}</div>` : ''}</div>`;
}
