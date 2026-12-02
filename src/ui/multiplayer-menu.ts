import native from '../../reference/hud/multiplayer-menu.json';
import leagues from '../../reference/leagues/ranked-ui.json';
import type { GameModel } from '../game/model';
import { STAR_BONUS_STARS } from '../game/leagues';
import { html } from './html';
import './multiplayer-menu.css';

const art = '/assets/hud-native/multiplayer/';
const words = native.text;
export type MatchHelp = 'battle' | 'bonus';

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
      ${iconButton('info', rank.info, 'match-ranking', 'About Ranked Battles')}
      ${locked ? '' : '<img class="mm-rank" src="/assets/hud-native/multiplayer/unranked.webp" alt="Unranked">'}
      <h2>${words.ranked}</h2>
      ${locked ? `<p class="mm-lock">${html(words.lock.replace('<num>', String(leagues.minimumTH)))}</p>` :
        `<button class="mm-rank-open" data-action="match-league">${html(leagues.labels.ranking)}</button>`}</article></div>
    <button class="mm-bonus" data-action="match-help:bonus" aria-label="Star Bonus, ${count} of ${STAR_BONUS_STARS} stars">
      <img src="${art}info.webp" alt=""><b>${words.bonus}</b><span>${Array.from({length:STAR_BONUS_STARS}, (_, i) =>
        `<img src="${art}${i < count ? 'star' : 'empty-star'}.webp" alt="">`).join('')}</span></button>`;
}

export function matchInformation(topic: MatchHelp, bonus: string) {
  return `<div class="modal-backdrop"><section class="modal small-modal mm-help" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header"><h1 id="modal-title">${topic === 'battle' ? words.battle : words.bonus}</h1>
    <button data-action="close" class="square-btn small close-btn" aria-label="Close"></button></header>
    <div class="modal-body">${topic === 'bonus' ? bonus : `<p>${html(words.nextHint)}</p><p>${html(words.trophyHint)}</p>`}</div></section></div>`;
}
