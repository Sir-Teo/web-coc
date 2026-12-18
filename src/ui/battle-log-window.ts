import { SQUADS, SQUAD_KEYS } from '../game/squads';
import { labels } from '../../reference/hud/battle-log-19.json';
import { SPELL_KEYS, SPELLS, TROOP_KEYS, TROOPS } from '../game/data';
import { GEM_TEXTS } from '../game/gem-costs';
import type { GameModel } from '../game/model';
import { HERO_SOURCE } from '../game/native-hero-data';
import { raidLevels } from '../game/raid-history';
import { REPLAY_LIMIT } from '../game/replay';
import { superLevelOffset, superOriginal } from '../game/special-troops';
import { battleLogView, type battleLogRow } from './battle-log-view';
import { deployedUnit } from './deployed-unit';
import { button, html, n, starCountLabel } from './menu-controls';
import { heroRosterIcon, rosterIcon } from './roster-art';

type Row = ReturnType<typeof battleLogRow>;
const art = '/assets/hud-native/v19/';

// Reuse locale data across the history and only load it when a record is shown.
let calendar: Intl.DateTimeFormat | undefined;
let time: Intl.DateTimeFormat | undefined;
function date(at: number) {
  const d = new Date(at);
  if (!Number.isFinite(d.getTime())) return 'Unknown date';
  calendar ??= new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  time ??= new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${calendar.format(d)} · ${time.format(d)}`;
}

function rewards(view: Row) {
  const { record: r } = view;
  const trophies = r.result.trophies;
  const points =
    (r.ladder && !r.ladder.casual) || trophies !== 0
      ? `<p class="raid-trophies"><img src="${art}log-trophy.png" alt="Trophies"><b data-log-trophies>${trophies > 0 ? '+' : ''}${trophies}</b></p>`
      : '';
  const wallet = view.loot
    .map(
      (l) =>
        `<span data-log-loot="${l.kind}"><img src="${art}result-${l.kind}.png" alt="${GEM_TEXTS[l.kind]}"><b data-log-received>${n(l.received)}</b></span>`,
    )
    .join('');
  return `<div class="raid-loot">${points}${wallet ? `<div class="raid-wallet" aria-label="Raid loot received">${wallet}</div>` : r.ladder ? '<p>Victory bonuses go to storage.</p>' : '<p>Practice · no army losses or rewards</p>'}</div>`;
}

function bonusStats({ leagueReward: bonus }: Row['record']) {
  if (!bonus) return '';
  const rows = bonus.rows.filter((row) => row.gross).map((row) =>
    `<li data-log-bonus="${row.kind}">${GEM_TEXTS[row.kind]} +${n(row.received)}${row.lost ? ` · ${n(row.lost)} lost` : ''}</li>`,
  );
  if (!rows.length) return '';
  return `<h4>League Bonus · ${bonus.percent}%${bonus.multiplier > 1 ? ` × ${bonus.multiplier}` : ''}</h4><ul>${rows.join('')}</ul>`;
}

function lineup(view: Row) {
  const { record: r } = view;
  const levels = raidLevels(r);
  const warden = r.replay?.initial.heroes?.find((entry) => entry.kind === 'warden');
  const wardenMode = warden?.wardenAir ? 'air' : 'ground';
  const units = [
    ...TROOP_KEYS.filter((k) => r.deployed[k]).map((k) => ({
      name: TROOPS[k].name,
      image: rosterIcon(k),
      count: r.deployed[k],
      level: levels[k] ? levels[k]! + (superOriginal(k) ? superLevelOffset(k) : 0) : undefined,
    })),
    ...SQUAD_KEYS.filter(k => r.deployed[k]).map(k => ({
      name: SQUADS[k].name, image: '/' + SQUADS[k].icon, count: r.deployed[k]!, level: levels[k] ?? 1,
    })),
    ...view.heroes.map((h) => ({
      name: HERO_SOURCE[h.kind],
      image: heroRosterIcon(h.kind, wardenMode),
      count: 1,
      level: h.level,
      ability: h.abilityUsed ? 'Ability used' : 'Ability unused',
    })),
    ...SPELL_KEYS.filter((k) => r.spells[k]).map((k) => ({
      name: SPELLS[k].name,
      image: rosterIcon(k),
      count: r.spells[k],
      level: levels[k],
    })),
  ];
  const cards = units.map((u) => deployedUnit(u.name, u.image, u.count, u.level)).join('');
  const details = units
    .map(
      (u) =>
        `<li>${n(u.count)} × ${html(u.name)}${u.level ? ` · Level ${u.level}` : ''}${'ability' in u ? ` · ${u.ability}` : ''}</li>`,
    )
    .join('');
  const cargo = view.cargo
    ? `<section class="raid-cargo"><h4>Practice siege cargo · Castle level ${view.cargo.castleLevel}</h4><ul>${view.cargo.troops.map((t) => `<li data-log-cargo-kind="${t.kind}">${n(t.count)} × ${html(TROOPS[t.kind].name)} · Level ${t.level}</li>`).join('')}</ul><p>Separate from the army used. Review cargo uses current troop levels.</p></section>`
    : '';
  const summary = `${n(view.troops)} troops · ${n(view.siege)} siege machines · ${n(view.spellCount)} spells`;
  return {
    army: `<section class="raid-army"><h4>Army used</h4>
      ${cards ? `<div role="region" aria-label="Deployed units" tabindex="0" class="raid-lineup">${cards}</div>` : '<p>None deployed</p>'}</section>`,
    stats: `<section id="raid-stats-${r.id}" class="raid-stats" hidden>
      <h4>${summary}</h4>${details ? `<ul>${details}</ul>` : ''}
      ${r.ladder?.casual ? '<p>Regular battle · No trophy change</p>' : r.ladder ? `<p>Opponent ${n(r.ladder.opponent)} · stake +${n(r.ladder.win)} / −${n(r.ladder.loss)}</p>` : ''}
      ${bonusStats(r)}${cargo}</section>`,
  };
}

function attack(view: Row, clock: (seconds: number) => string) {
  const { record: r, retry } = view;
  const { destruction, stars } = r.result;
  const score = `<div class="raid-score"><strong>${view.title}</strong><b>${destruction}%</b>
    <span role="img" aria-label="${starCountLabel(stars)}">${[0, 1, 2].map((i) => `<img src="${art}log-${i < stars ? 'star' : 'empty'}.png" alt="">`).join('')}</span></div>`;
  const { army, stats } = lineup(view);
  const overflow = view.lost
    ? `<p class="raid-overflow">Loot lost to storage limits · ${view.loot
        .filter((l) => l.lost)
        .map((l) => `<span data-log-lost="${l.kind}">${n(l.lost)} ${GEM_TEXTS[l.kind]}</span>`)
        .join(' · ')}</p>`
    : '';
  const watch = view.canReplay
    ? button(
        `replay:${r.id}`,
        html(labels.BUTTON_REPLAY),
        'log-button',
        `id="log-watch-${r.id}" aria-label="Watch replay" aria-description="Watch this attack without changing your village"`,
      )
    : '';
  const share = view.canReplay
    ? button(
        `replay-export:${r.id}`,
        `<img src="${art}log-share.png" alt="">`,
        'log-button log-export',
        `id="log-export-${r.id}" aria-label="Export replay" title="Download replay"`,
      )
    : '';
  const again = retry
    ? button(
        retry.action,
        html(retry.label),
        'log-button log-retry',
        `id="log-retry-${r.id}" ${view.searchCost ? `data-search-cost="${view.searchCost}"` : ''} ${retry.enabled ? '' : 'disabled'} aria-description="${html(retry.reason)}"`,
      )
    : '';
  const note =
    retry && !retry.enabled
      ? `<p class="raid-retry-note" data-log-retry-note>${html(retry.reason)}</p>`
      : view.mode === 'legacy'
        ? '<p class="raid-retry-note">Historic valley record. Legacy maps are unavailable in the current campaign.</p>'
        : '';
  return `<article class="raid-record" data-raid-id="${r.id}" data-log-mode="${view.mode}" aria-labelledby="raid-title-${r.id}">
    <div class="raid-entry">
      <header class="raid-record-head"><h3 id="raid-title-${r.id}" tabindex="-1">${html(view.name)}</h3><span>${view.modeLabel}</span></header>
      ${army}
      <div class="raid-outcome" data-outcome="${r.practice ? 'practice' : stars ? 'win' : 'loss'}">${rewards(view)}${score}</div>
      <div class="raid-actions">
        ${watch}
        ${button(`log-stats:${r.id}`, html(labels.BUTTON_STATS), 'log-button', `id="log-stats-${r.id}" aria-expanded="false" aria-controls="raid-stats-${r.id}"`)}
        ${share}${again}
      </div>
      <div class="raid-when"><span class="raid-date">${html(date(r.at))}</span><span class="raid-duration">Elapsed ${clock(r.duration)}</span></div>
    </div>
    ${stats}${overflow}${view.canReplay ? '' : `<p class="replay-unavailable">Replay unavailable · ${html(view.replayReason)}</p>`}${note}
  </article>`;
}

export function battleLogWindow(model: GameModel, clock: (seconds: number) => string) {
  const v = battleLogView(model);
  return `<div class="battle-log-toolbar"><div>
    <h2 id="battle-log-heading" tabindex="-1">${v.rows.length}/20 attacks</h2>
    <small>${v.recordings} compatible ${v.recordings === 1 ? 'recording' : 'recordings'} · up to ${REPLAY_LIMIT} recent replays</small></div>
    ${button('replay-import', 'Open shared replay', 'log-button', 'id="log-import" aria-description="Watch a replay file without replacing your village"')}
    </div><div class="modal-body battle-log-body" id="battle-log-details" role="region" aria-label="${html(labels.BATTLE_LOG_OFFENSE)}" tabindex="0">
    ${
      v.rows.length
        ? v.rows.map((row) => attack(row, clock)).join('')
        : `<div class="empty-log"><h2>${html(labels.BATTLE_LOG_MISSING_ATTACK)}</h2>
      <p>Complete a campaign, Ladder or practice attack to record the result and army used.</p>
      ${v.armyReady ? button('practice', 'Practice your defense', 'log-button', 'id="log-empty-action"') : button('log-prepare', 'Prepare army', 'log-button', 'id="log-empty-action" aria-description="Open Army and prepare for a practice attack"')}</div>`
    }
  </div>`;
}
