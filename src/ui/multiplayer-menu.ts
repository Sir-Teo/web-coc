import native from '../../reference/hud/multiplayer-menu.json';
import leagues from '../../reference/leagues/ranked-ui.json';
import type { GameModel } from '../game/model';
import { STAR_BONUS_STARS } from '../game/leagues';
import { html } from './html';
import './multiplayer-menu.css';

const art = '/assets/hud-native/multiplayer/';
const words = native.text;
export type MatchHelp = 'battle' | 'ranked' | 'bonus';

function placement([left, top, width, height]: number[]) {
  return `left:${left}%;top:${top}%;width:${width}%;height:${height}%`;
}

function iconButton(icon: 'log' | 'info', rect: number[], action: string, label: string) {
  return `<button class="mm-icon" style="${placement(rect)}" data-action="${action}" aria-label="${label}">
    <img src="${art}${icon}.webp" alt=""></button>`;
}

export function multiplayerMenu(m: GameModel) {
  const locked = m.townhallLevel < leagues.minimumTH;
  const left = locked ? 'wide' : 'battle', right = locked ? 'locked' : 'ranked';
  const card = native.cards[left], rank = native.cards[right];
  const count = Math.min(STAR_BONUS_STARS, m.starBonus.stars);
  return `<div class="mm-cards ${locked ? 'mm-locked' : ''}">
    <article class="mm-card" aria-label="Battle" style="background-image:url('${art}${left}.webp')">
      ${iconButton('log', card.log, 'match-log', 'Battle Log')}
      ${iconButton('info', card.info, 'match-help:battle', 'About regular Battles')}
      <h2>${words.battle}</h2>
      <button class="mm-find" style="${placement(card.search)}" data-action="regular-review" aria-label="Find a Match for ${m.matchSearchCost} gold">
        ${words.find}<span>${m.matchSearchCost}<img src="/assets/hud-native/shop-gold.webp" alt=""></span></button></article>
    <article class="mm-card" aria-label="Ranked Battle" style="background-image:url('${art}${right}.webp')">
      ${iconButton('info', rank.info, 'match-help:ranked', 'About Ranked Battles')}
      ${locked ? '' : '<img class="mm-rank" src="/assets/hud-native/multiplayer/unranked.webp" alt="Unranked">'}
      <h2>${words.ranked}</h2>
      ${locked ? `<p class="mm-lock">${html(words.lock.replace('<num>', String(leagues.minimumTH)))}</p>` :
        `<button class="mm-rank-open" data-action="match-league">${html(leagues.labels.ranking)}</button>`}</article></div>
    <button class="mm-bonus" data-action="match-help:bonus" aria-label="Star Bonus, ${count} of ${STAR_BONUS_STARS} stars">
      <img src="${art}info.webp" alt=""><b>${words.bonus}</b><span>${Array.from({length:STAR_BONUS_STARS}, (_, i) =>
        `<img src="${art}${i < count ? 'star' : 'empty-star'}.webp" alt="">`).join('')}</span></button>`;
}

export function matchInformation(topic: MatchHelp, index: number, bonus: string) {
  if (topic === 'bonus') return `<div class="modal-backdrop"><section class="modal small-modal mm-help" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header"><h1 id="modal-title">${words.bonus}</h1>
    <button data-action="close" class="square-btn small close-btn" aria-label="Close"></button></header>
    <div class="modal-body">${bonus}</div></section></div>`;

  const help = native.info[topic];
  const page = help.pages[index] ?? help.pages[0];
  const image = `${art}info-${topic}-${page.key}.webp`;
  return `<div class="modal-backdrop battle-info-backdrop"><section class="battle-info-window" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <h1 id="modal-title">${html(help.title)}</h1>
    <button class="battle-info-close" style="${placement(native.info.close)}" data-action="close" aria-label="Close"></button>
    <div role="tablist" aria-label="${html(help.title)}">${help.pages.map((p,i) => `<button type="button" id="battle-info-tab-${i}" class="battle-info-tab"
      role="tab" aria-controls="battle-info-content" aria-selected="${p === page}" tabindex="${p === page ? 0 : -1}"
      data-action="match-page:${i}" style="${placement(p.tab)}">${html(p.label)}</button>`).join('')}</div>
    <div id="battle-info-content" role="tabpanel" aria-labelledby="battle-info-tab-${index}">
      <div class="battle-info-art" aria-hidden="true" style="${placement(page.art)};background-image:url('${image}')"></div>
      ${page.rows.map(row => `<p class="battle-info-row" style="${placement(row.rect)}">${html(row.text)}</p>`).join('')}
      ${'guide' in page && Array.isArray(page.guide) ? `<a class="battle-info-guide" style="${placement(page.guide)}" href="https://support.supercell.com/clash-of-clans/en/articles/battle-vs-ranked-battle-whats-the-difference.html" target="_blank" rel="noopener noreferrer" aria-label="Open Supercell’s Battle and Ranked Battle guide">${html(native.info.guideLabel)}</a>` : ''}
    </div></section></div>`;
}
