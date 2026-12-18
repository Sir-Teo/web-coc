import { SQUADS, SQUAD_KEYS } from '../game/squads';
import { leagueName } from './league-badge';
import { deployedUnit as card } from './deployed-unit';
import { bonusReceiptSummary } from './treasury-view';
import { slot } from './map-layout';
import { actions as faces, fields, glint, labels, rays, spin } from '../../reference/hud/battle-result-19.json';
import { campaignAmount, campaignResourceKeys } from '../game/campaign-loot';
import { SPELL_KEYS, SPELLS, TROOP_KEYS, TROOPS } from '../game/data';
import { GEM_TEXTS } from '../game/gem-costs';
import { formatTime as time, type GameModel } from '../game/model';
import { NATIVE_CAMPAIGN } from '../game/native-campaign';
import { HERO_SOURCE } from '../game/native-hero-data';
import { battleResultView } from './battle-result-view';
import { scoreGoals } from './battle-score';
import { bonusLocked } from './castle-repair';
import { oreImage } from './equipment-art';
import { icon, resource } from './icons';
import { button, html, n, starCountLabel } from './menu-controls';
import { heroRosterIcon, rosterIcon } from './roster-art';
import { leagueReceipt, snackReceipt } from './snacks';

type Result = NonNullable<ReturnType<typeof battleResultView>>;
const art = '/assets/hud-native/v19/result-';

function score(v: Result, training: boolean) {
  const { stars, destruction } = v.result;
  const slots = [0, 1, 2]
    .map(
      (i) =>
        `<span class="result-star${i < stars ? ' earned' : ''}"><img src="${art}${i < stars ? 'star' : 'empty'}.png" alt=""></span>`,
    )
    .join('');
  return `<header class="result-heading" style="--score-color:${fields.damage.color};--title-color:${stars || training ? fields.TID_VICTORY.color : fields.TID_DEFEAT.color}">
    <i class="result-rays" aria-hidden="true"></i>
    <div class="result-stars" role="img" aria-label="${starCountLabel(stars)}">${slots}</div>
    <div class="result-damage">${html(labels.TOTAL_DAMAGE)}<b>${destruction}%</b></div>
    <h1 id="result-title" tabindex="-1">${html(v.title)}</h1>
  </header>`;
}

function awarded(v: Result) {
  if (!v.loot.length && !v.ladder) return `<p class="result-training">${html(v.name)}</p>`;
  const hasStake = v.ladder && !v.ladder.casual;
  const rows = hasStake ? (v.leagueReward?.rows.filter((row) => row.gross) ?? []) : v.loot;
  const bonus = v.ladder?.casual ? v.leagueReward : undefined;
  const bonusRows = bonus?.rows.filter((row) => row.gross) ?? [];
  const resources = (items: Result['loot'], attr: 'loot' | 'league') => items
    .map(
      (row) => `<div data-result-${attr}="${row.kind}">
      <b data-count="${row.received}">${n(row.received)}</b>
      <img src="${art}${row.kind}.png" alt=""><small>${GEM_TEXTS[row.kind]} received</small>
    </div>`,
    )
    .join('');
  const trophy = hasStake && v.ladder
    ? `<div><b>${v.ladder.delta > 0 ? '+' : ''}${n(v.ladder.delta)}</b>
    <img src="${art}trophy.png" alt=""><small>Trophies</small></div>`
    : '';
  const lost = (items: Result['loot']) => items.filter((row) => row.lost)
    .map((row) => `${n(row.lost)} ${GEM_TEXTS[row.kind]}`).join(', ');
  const bonusLoss = lost(bonusRows);
  const overflow = [lost(rows), bonusLoss ? `Bonus ${bonusLoss}` : '']
    .filter(Boolean).join(' · ');
  const extra = bonus && bonusRows.length ? `<section class="result-league" aria-label="${html(labels.LEAGUE_BONUS)}">
      <h2>${html(labels.BONUS.replace('<percentage>', bonus.percent + '%'))}${bonus.multiplier > 1 ? ' × ' + bonus.multiplier : ''}</h2>
      <div class="result-bonus-rows">${resources(bonusRows, 'league')}</div>
    </section>` : '';
  return `<section class="result-winnings" aria-label="${v.ladder ? v.ladder.casual ? 'Battle rewards' : 'Ladder rewards' : 'Raid loot'}">
    <div class="result-earned"><h2>${html(labels.WHAT_YOU_GOT)}</h2>
    <div class="${hasStake ? 'result-ladder-loot' : 'result-loot'}">${resources(rows, 'loot')}${trophy}</div></div>
    ${extra}
    ${overflow ? `<p class="loot-overflow-note">Storages full: ${overflow} could not be stored.</p>` : ''}
  </section>`;
}

function deployed(m: GameModel, v: Result) {
  const u = v.usage;
  const wardenMode = m.battleHero('warden')?.wardenAir ? 'air' : 'ground';
  const cards = [
    ...TROOP_KEYS.filter((k) => u.army[k]).map((k) =>
      card(TROOPS[k].name, rosterIcon(k), u.army[k], m.troopDisplayLevel(k)),
    ),
    ...SQUAD_KEYS.filter(k => u.army[k]).map(k =>
      card(SQUADS[k].name, '/' + SQUADS[k].icon, u.army[k]!, m.squadLevel(k))),
    ...u.heroes.map((h) => card(HERO_SOURCE[h.kind], heroRosterIcon(h.kind, wardenMode), 1, h.level)),
    ...SPELL_KEYS.filter((k) => u.spells[k]).map((k) =>
      card(SPELLS[k].name, rosterIcon(k), u.spells[k], m.spellLevel(k)),
    ),
  ];
  return `<section class="result-army"><h2 style="color:${fields.TID_TROOPS_USED.color}">${html(labels.TROOPS_USED)}</h2>
    ${cards.length ? `<div class="result-army-list" tabindex="0" role="region" aria-label="Deployed units">${cards.join('')}</div>` : '<small>None deployed</small>'}
  </section>`;
}

// Register text against each cropped face. Replay and Next have different icon gutters.
function actionText(kind: keyof typeof faces, label: string) {
  const { bounds, text, size } = faces[kind];
  const scale = (100 * size) / (bounds[2] - bounds[0]);
  return `<span style="${slot(bounds, text)};--face-font:${scale}cqw">${html(label)}</span>`;
}

function actions(v: Result) {
  const controls = [
    button(
      'raid-again',
      actionText('retry', v.repeatLabel),
      'result-retry',
      `${v.searchCost ? `data-search-cost="${v.searchCost}" aria-label="Find a Match"` : ''} aria-description="${v.searchCost ? `${v.searchCost} gold. ` : ''}${html(v.rematchNote)}"`,
    ),
    v.mode === 'trial'
      ? button('home', actionText('home', 'Back to details'), 'result-home')
      : button(
          'home',
          actionText('home', labels.BUTTON_HOME),
          'result-home',
          'aria-description="Return home with the settled result"',
        ),
  ];
  if (v.replay.id !== null)
    controls.push(button(`replay:${v.replay.id}`, actionText('replay', v.mode === 'provided' ? labels.BUTTON_WATCH_REPLAY : 'Watch replay'),
      'result-play', 'aria-description="Watch this recorded attack without spending your army"'));
  if (v.nextLesson !== undefined)
    controls.push(button(`practice-next:${v.nextLesson}`, actionText('next', labels.NEXT_LEVEL), 'result-next',
      `aria-description="Start ${html(NATIVE_CAMPAIGN[v.nextLesson].name)} with the supplied army"`));
  if (v.next !== undefined)
    controls.push(button('campaign-next', actionText('next', labels.NEXT_LEVEL), 'result-next',
      `aria-label="Next Level · Scout ${html(NATIVE_CAMPAIGN[v.next].name)}" aria-description="Review the next accessible village before attacking"`));
  return `<footer class="result-actions" data-count-actions="${controls.length}">${controls.join('')}</footer>`;
}

function details(v: Result) {
  const r = v.result;
  const name = (kind: 'gold' | 'elixir' | 'dark') => GEM_TEXTS[kind];
  const ladder = v.ladder && !v.ladder.casual
    ? `<section class="result-reward-section"><h2>Trophy result</h2><p class="ladder-result">${icon('Trophy', 20)} <b>${r.trophies > 0 ? '+' : ''}${r.trophies}</b> trophies · now ${n(v.ladder.after)} · ${html(leagueName(v.ladder.afterLeague))}</p><p data-result-trophy-balance>${n(v.ladder.before)} → ${n(v.ladder.after)} trophies${v.ladder.beforeLeague === v.ladder.afterLeague ? '' : ` · ${html(leagueName(v.ladder.beforeLeague))} → ${html(leagueName(v.ladder.afterLeague))}`}</p></section>`
    : '';
  const campaign = v.campaign
    ? `<section class="result-reward-section result-campaign-record"><h2>Campaign record</h2><p data-result-best>Best stars: ${v.campaign.bestBefore} → ${v.campaign.bestAfter} of 3</p><p class="result-remaining" aria-label="Loot remaining at target">${campaignResourceKeys(
        v.campaign.remaining,
      )
        .map(
          (k) =>
            `<span>${resource(k)} <b data-result-remaining="${k}">${n(campaignAmount(v.campaign!.remaining, k))}</b> ${name(k)}</span>`,
        )
        .join(
          '',
        )}</p><p>${campaignResourceKeys(v.campaign.remaining).some((k) => campaignAmount(v.campaign!.remaining, k) > 0) ? 'Remaining loot stays available for another raid.' : 'No loot remains. The village stays attackable.'} Campaign attacks do not change trophies.</p></section>`
    : '';
  const bonus = v.bonus?.locked
    ? `<section class="result-reward-section result-bonus"><h2>Star Bonus</h2><p>${html(bonusLocked)}</p></section>`
    : v.bonus
      ? `<section class="result-reward-section result-bonus" aria-label="Star Bonus receipt"><h2>${icon('Star', 17)} Star Bonus${v.bonus.payout ? ' collected' : ''}</h2><p data-result-bonus-stars>${v.bonus.before} + ${v.bonus.earned} stars${v.bonus.payout ? ` − ${v.bonus.required} used` : ''} = <b>${v.bonus.after} banked</b></p>${v.bonus.payout ? `<p>${bonusReceiptSummary(v.bonus.payout)}</p><table class="result-bonus-table"><thead><tr><th scope="col">Reward</th><th scope="col">Received</th><th scope="col">Lost</th></tr></thead><tbody>${v.bonus.rows.map((row) => `<tr data-result-bonus="${row.kind}"><th scope="row">${row.kind === 'gold' || row.kind === 'elixir' || row.kind === 'dark' ? resource(row.kind) : oreImage(row.kind)} ${html(row.name)}</th><td data-result-bonus-received>${n(row.received)}</td><td data-result-bonus-lost>${n(row.lost)}</td></tr>`).join('')}</tbody></table>` : ''}<p>${v.bonus.cooldownAtEnd ? `Cooldown at settlement: ${time(v.bonus.cooldownAtEnd)}.` : v.bonus.after >= v.bonus.required ? 'Ready to collect at home.' : `${Math.max(0, v.bonus.required - v.bonus.after)} more stars for the next bonus.`}</p></section>`
      : '';
  const u = v.usage;
  const usage = `<section class="result-reward-section result-army-use"><h2>Army used</h2><p data-result-usage>${n(u.troops)} ${u.troops === 1 ? 'troop' : 'troops'} · ${n(u.siege)} ${u.siege === 1 ? 'siege machine' : 'siege machines'} · ${n(u.spellCount)} ${u.spellCount === 1 ? 'spell' : 'spells'}</p>${u.heroes.length ? `<ul class="result-hero-use">${u.heroes.map((h) => `<li>${html(HERO_SOURCE[h.kind])} · Level ${h.level} · ${h.abilityUsed ? 'Ability used' : 'Ability unused'}</li>`).join('')}</ul>` : ''}<p>Net troops and siege machines after recalls, plus spells cast. ${html(u.note)}</p></section>`;

  return `${v.ladder?.casual ? '<p class="result-note">Trophies unchanged.</p>' : ''}${ladder}${leagueReceipt(v.leagueReward)}${campaign}
    ${v.xp ? `<p class="result-xp" data-result-xp>${icon('Zap', 15)} +${n(v.xp)} XP · Town Hall destroyed</p>` : ''}
    ${bonus}${snackReceipt(v.drops)}${usage}
    <p class="result-note">${html(v.rematchNote)}${v.campaign ? ' Loot does not replenish.' : ''}</p>
    ${v.replay.reason ? `<p class="result-replay-unavailable" data-result-replay-reason>${icon('Info', 15)} <span>${html(v.replay.reason)}</span></p>` : ''}`;
}

export function battleResultWindow(m: GameModel, clock: (seconds: number) => string) {
  const v = battleResultView(m);
  if (!v) return '';
  const training = !!m.battle!.practice;
  return `<div class="modal-backdrop result-backdrop">
  <section class="result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title" data-result-mode="${v.mode}" data-result-record="${v.recordId ?? ''}">
    <div class="result-summary" id="result-details" role="region" aria-label="Battle result details" tabindex="0">
      <div class="result-scene" data-training="${training}">
        <div class="result-stage">
          <img class="result-archer" alt="" src="${art}archer.png">
          <img class="result-wizard" alt="" src="${art}wizard.png">
          ${score(v, training)}
          ${v.mode === 'provided' ? '' : awarded(v)}
          ${deployed(m, v)}
        </div>
        ${button('result-breakdown', `${icon('Info', 18)} Battle details`, 'result-link', 'aria-controls="battle-receipt"')}
      </div>
      <section class="result-settlement" id="battle-receipt" tabindex="-1" aria-label="Battle receipt">
        <header><div><h2 class="result-opponent">${html(v.modeLabel)} · ${html(v.name)}</h2>
        <p class="result-time">Elapsed ${clock(v.duration)}</p></div>
        ${button('result-score', 'Back to score', 'result-link', 'aria-controls="result-title"')}</header>
        ${scoreGoals(m.battle!)}
        ${v.mode === 'provided' ? awarded(v) : ''}
        ${details(v)}
      </section>
    </div>
    ${actions(v)}
  </section></div>`;
}

// Clip 5945 shares one texture between two layers. Only transforms and opacity
// change during its 21-second loop, with no per-frame game or DOM updates.
function turnRays(scene: HTMLElement) {
  const primary = scene.querySelector<HTMLElement>('.result-rays');
  if (!primary) return;
  const secondary = primary.cloneNode() as HTMLElement;
  primary.after(secondary);
  const loop = { duration: (1000 * rays.frames) / rays.fps, iterations: Infinity };
  primary.animate([{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }], loop);
  const samples = rays.secondary.map(([frame, opacity, a, b, c, d]) => ({
    offset: frame / rays.frames,
    opacity,
    transform: `matrix(${a},${b},${c},${d},0,0)`,
  }));
  const first = samples[0], last = samples[samples.length - 1];
  secondary.animate([
    { ...first, opacity: 0, offset: 0 },
    ...samples,
    { ...last, opacity: 0, offset: last.offset + 1 / rays.frames },
    { ...last, opacity: 0, offset: 1 },
  ], loop);
}

// Enter a freshly settled result once. Later structural renders use the final frame.
export function presentResult(root: HTMLElement, reducedMotion: boolean) {
  if (reducedMotion) return;
  const scene = root.querySelector<HTMLElement>('.result-scene');
  if (!scene) return;
  turnRays(scene);
  if (scene.querySelector('.result-star.earned')) {
    scene.style.setProperty('--glint-start', `${(1000 * glint.start) / spin.fps}ms`);
    scene.style.setProperty('--glint-duration', `${(1000 * glint.frames) / spin.fps}ms`);
    scene.style.setProperty('--glint-steps', String(glint.frames));
    scene.style.setProperty('--spin-duration', `${(1000 * (spin.frames - 1)) / spin.fps}ms`);
    scene.style.setProperty('--spin-steps', String(spin.frames - 1));
    scene.classList.add('result-arrival');
  }
  const counters = Array.from(scene.querySelectorAll<HTMLElement>('[data-count]'), (el) => {
    const target = Number(el.dataset.count);
    return { text: el.firstChild as Text, target, displayed: target };
  }).filter(({ target }) => target > 0 && Number.isFinite(target));
  if (!counters.length) return;
  const format = new Intl.NumberFormat('en-US');
  const start = performance.now();
  function step(now: number) {
    if (!scene?.isConnected) return;
    const t = Math.max(0, Math.min(1, (now - start) / 780));
    const progress = 1 - (1 - t) ** 3;
    for (const counter of counters) {
      const value = Math.floor(counter.target * progress);
      if (value === counter.displayed) continue;
      counter.displayed = value;
      counter.text.data = format.format(value);
    }
    if (t < 1) requestAnimationFrame(step);
  }
  step(start);
}
