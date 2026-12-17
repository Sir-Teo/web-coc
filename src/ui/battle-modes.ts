import modes from '../../reference/hud/battle-modes-19.json' with { type: 'json' };
import controls from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import type { GameModel } from '../game/model';
import { NATIVE_CAMPAIGN } from '../game/native-campaign';
import { canOpenPracticeCargo } from './practice-cargo-view';
import { button, html, n } from './menu-controls';
import { pct, slot } from './map-layout';
import { attackFooter } from './attack-footer';

const { assets, cards, labels, minTownHall, leagues } = modes;
const art = (key: keyof typeof assets) => `background-image:url('/${assets[key].path}')`;
const badge = modes.league.league_icon.bounds;
type Point = { x: number; y: number };
function action(
  plate: number[],
  at: Point,
  key: 'log' | 'find' | 'signup',
  verb: string,
  face: string,
  attrs: string,
) {
  const frame = slot(plate, assets[key].source.bounds, at);
  return button(verb, face, `mode-${key}`, `style="${frame};${art(key)}" ${attrs}`);
}
function info(plate: number[], point: Point, ranked = false) {
  const left = pct(point.x - plate[0], plate[2] - plate[0]);
  const top = pct(point.y - plate[1], plate[3] - plate[1]);
  return button(
    ranked ? 'ranked-info' : 'battle-info',
    '',
    'mode-info',
    `style="--info-x:${left};--info-y:${top}" aria-label="${ranked ? labels.RANKED_MODE_INFO_TITLE : 'Battle info'}"`,
  );
}
const unlock = labels.FORGE_SLOT_UNLOCKS.replace('<num>', String(minTownHall));

export function battleModes(m: GameModel, offer: GameModel['ladderPreview']) {
  const { index, match } = offer;
  const ready = m.armyReady;
  const key = m.townhallLevel < minTownHall ? 'wide' : 'casual';
  const locked = key === 'wide';
  const plate = assets[key].source.bounds;
  const slots = cards[key].slots;
  const opponent = html(NATIVE_CAMPAIGN[index].name);
  const prepare = 'Prepare a deployable army first.';
  const log = action(plate, slots.button_log, 'log', 'campaign-log', '', 'aria-label="Battle log"');
  const find = action(
    plate,
    slots.button_attack,
    'find',
    'ladder',
    `${labels.PVP_BUTTON}<small>+${match.win} / −${match.loss}</small>`,
    `${ready ? '' : 'disabled'} aria-label="Ladder match: win up to ${match.win} trophies, lose ${match.loss}" aria-description="${ready ? `Local opponent ${opponent}, ${n(match.opponent)} trophies. Timed. Wins earn trophies and a resource bonus.` : prepare}"`,
  );
  const casual = `<section class="battle-card" data-mode="${key}" style="${art(key)}">
 ${log}${info(plate, slots.info)}
 <h2 style="${slot(plate, slots.TID_MODE_SELECT_CASUAL.bounds)}">${labels.MODE_SELECT_CASUAL}</h2>
 ${find}<span class="mode-note">Local Ladder · Free</span></section>`;
  const right = locked ? 'locked' : 'ranked';
  const base = assets[right].source.bounds;
  const r = cards[right].slots;
  const ranked = `<section class="battle-card" data-mode="${right}" style="${art(right)}">
 ${info(base, r.info, true)}
 <h2 style="${slot(base, r.TID_MODE_SELECT_RANKED.bounds)}">${labels.MODE_SELECT_RANKED}</h2>
 ${
   locked
     ? `<span class="mode-unlock" style="${slot(base, cards.locked.slots.TID_FORGE_SLOT_UNLOCKS.bounds)}">${unlock}</span>`
     : `<img class="mode-badge" alt="${leagues[0].name}" src="/${assets.unranked.path}" style="${slot(base, badge, cards.ranked.slots.league_icon)}">
 ${action(base, cards.ranked.slots.button_signup, 'signup', 'league-guide', 'View leagues', 'aria-label="View ranked leagues"')}
 <span class="mode-note">Online only</span>`
 }</section>`;
  const practice = button(
    'practice',
    `<img src="/${assets.defense.path}" alt="">Test defense`,
    'mode-defense',
    `${ready ? '' : 'disabled'} aria-label="Practice your defense" aria-description="${ready ? 'Timed practice against your village without spending your army.' : prepare}"`,
  );
  const cargo = canOpenPracticeCargo(m)
    ? button('practice-cargo', 'Siege cargo', 'mode-cargo', 'aria-label="Practice siege cargo"')
    : '';
  return `<div class="campaign-summary battle-modes">
 <div class="mode-pair" data-locked="${locked}">${casual}${ranked}</div>
 <div class="mode-tools">${practice}${cargo}${button('campaign-view:list', 'Campaign', 'mode-campaign', 'aria-label="Open campaign list"')}</div>
 </div>${attackFooter(ready)}`;
}

export function battleInfo(m: GameModel) {
  const { index, match } = m.ladderPreview;
  const cost = controls.attackCost[String(m.townhallLevel) as keyof typeof controls.attackCost];
  return `<div class="modal-body mode-guide">
 <h2>Local Ladder</h2>
 <p>Scout for ${controls.prepSeconds} seconds, then attack for up to ${controls.battleSeconds / 60} minutes. Deployed troops leave your army. Victories earn a League Bonus.</p>
 <h3>${html(NATIVE_CAMPAIGN[index].name)} · ${n(match.opponent)} trophies</h3>
 <p>Win up to ${match.win} trophies or lose ${match.loss}. ${m.starBonusUnlocked ? 'Stars count toward your Star Bonus.' : 'Rebuild the Clan Castle to earn Star Bonus rewards.'}</p>
 <p>Your opponent is a local village. Searching here is free. The mobile match price at Town Hall ${m.townhallLevel} is <b>${n(cost)} <img src="/${assets.gold.path}" alt="gold"></b>.</p>
 </div>`;
}

export function rankedInfo(m: GameModel) {
  return `<div class="modal-body mode-guide">
 <h2>${m.townhallLevel < minTownHall ? unlock : leagues[0].name}</h2>
 <p>Ranked Battle uses online tournaments with sign-up, battle and results phases. This village plays locally. Ladder matches do not enter you in a tournament.</p>
 <table><thead><tr><th>League</th><th>Group size</th><th>Attacks</th></tr></thead>
 <tbody>${leagues
   .slice(1)
   .map(
     (row) =>
       `<tr><th scope="row">${html(row.name)}</th><td>${row.minPlayers ? `${row.minPlayers}–` : '≤'}${n(row.maxPlayers)}</td><td>${row.attacks}</td></tr>`,
   )
   .join('')}</tbody></table></div>`;
}
