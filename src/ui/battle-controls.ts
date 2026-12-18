import data from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import { formatTime, type Battle, type GameModel } from '../game/model';
import { GEM_TEXTS } from '../game/gem-costs';
import { bonusLocked } from './castle-repair';
import { TREASURY_NAMES } from './treasury-view';
import { icon, resource } from './icons';
import { button, html, n, setText } from './menu-controls';
import { battleClockValue, clock } from './battle-clock';
import { slot } from './map-layout';
import { surrenderView } from './surrender-view';

const { labels } = data;
export const allForcesDeployed = labels.ALL_TROOPS_USED;
export const placementHint = labels.PLACEMENT_HINT;
const retreat = {
  button: labels.SURRENDER_BUTTON,
  title: labels.SURRENDER_POPUP_TITLE,
  prompt: labels.SURRENDER_POPUP_TEXT,
};
const finish = {
  button: labels.END_BATTLE_BUTTON,
  title: labels.END_BATTLE_POPUP_TITLE,
  prompt: labels.END_BATTLE_POPUP_TEXT,
};

// The local settlement awards victory as soon as the first star is earned.
export const exitCopy = (stars: number) => (stars > 0 ? finish : retreat);

export function battleSpeedControl(model: GameModel, scoutNote?: string) {
  if (!model.battleFastForward || model.replay) return '';
  const { speedBounds, speedFont, speedPlacement, slots, assets } = data;
  // The authored viewport includes the standard 123px strip. CSS anchors to the actual strip.
  const right = -(speedPlacement.x + speedBounds[2]);
  const lift = -(speedPlacement.y + speedBounds[3]) - 123;
  const speed = model.battleSpeed + '×';
  const note = html(scoutNote ?? 'Change combat speed between 1×, 2× and 4×');
  const fontSize = (100 * speedFont) / assets.speed.size[0];
  return button(
    'battle-speed',
    `<b style="${slot(speedBounds, slots.speed.Text.bounds)};font-size:${fontSize}cqw">${speed}</b>`,
    'battle-speed',
    `style="--speed-right:${right}px;--speed-lift:${lift}px;background-image:url('/${assets.speed.path}')" aria-label="Battle speed ${speed}, tap to change" aria-description="${note}" title="${note}"`,
  );
}

export function battleControls(battle: Battle, searchCost: number, exitNote?: string) {
  const { endBounds, homeBounds, fonts, slots, nextBounds } = data;
  const label = battle.started
    ? exitCopy(battle.stars).button
    : battle.trial
      ? 'Back to details'
      : labels.BUTTON_HOME;
  const field = battle.started
    ? slot(endBounds, slots.end.Text.bounds)
    : slot(homeBounds, slots.home.TID_BUTTON_HOME.bounds);
  const exit = button(
    battle.started ? 'surrender' : 'home',
    `<span style="${field};--label-size:${battle.started ? fonts.end : fonts.home}px">${html(label)}</span>`,
    'end-battle',
    `id="battle-exit" aria-description="${html(exitNote ?? 'Review the current attack before ending it')}"`,
  );
  if (battle.started || !battle.ladder) return exit;
  const cost = battle.ladder.casual ? searchCost : 0;
  const { next } = slots;
  return (
    exit +
    button(
      'next-ladder',
      `<span style="${slot(nextBounds, next.TID_NEXT_MATCH.bounds)};--label-size:${fonts.next}px">${html(labels.NEXT_MATCH)}</span>
       <b style="${slot(nextBounds, next.cost.bounds)};--label-size:${fonts.cost}px">${n(cost)}</b>`,
      'next-match-btn',
      `${cost ? `data-search-cost="${cost}"` : ''} aria-label="Next opponent" aria-description="Skip this opponent for ${cost} gold before the attack starts"`,
    )
  );
}

/** A guide step's words: the client's <cRRGGBB>…</c> colours as spans, everything else text. */
const guideMarkup = (text: string) =>
  html(text)
    .replace(/&lt;c([0-9a-f]{6})&gt;/gi, '<b class="guide-word" style="color:#$1">')
    .replace(/&lt;\/c&gt;/g, '</b>');

export function practiceGuideBanner(model: GameModel, artNotice?: string | null) {
  const prompt = model.guideText;
  const exit = button(
    'guide-skip',
    html(labels.BUTTON_DISABLE_TUTORIAL),
    'tutorial-toggle',
    'aria-description="Review restarting without deployment instructions."',
  );
  return `<div class="practice-guide">
    <div class="practice-guide-copy" role="status"><p>${prompt ? guideMarkup(prompt) : 'Follow the guide.'}</p>
      <small data-guide-art ${artNotice ? '' : 'hidden'}>${html(artNotice ?? '')}</small>
    </div>${exit}
  </div>`;
}

export function playTutorialButton(model: GameModel) {
  if (!model.canPlayPracticeGuide) return '';
  return button(
    'guide-play',
    html(labels.BUTTON_ENABLE_TUTORIAL),
    'tutorial-toggle',
    'aria-description="Review restarting with deployment instructions."',
  );
}

export type PracticeRestart = 'on' | 'off' | 'perfect';

export function practiceRestartAvailable(model: GameModel, battle: Battle, mode: PracticeRestart) {
  if (battle !== model.battle || !battle.fixedArmy || battle.trial || model.replay) return false;
  if (mode === 'perfect')
    return data.threeStarWarning && battle.finished && battle.result?.stars === 3;
  return !battle.finished && (mode === 'on' ? model.canPlayPracticeGuide : !!model.practiceGuide);
}

export function practiceRestartWindow(mode: PracticeRestart) {
  const perfect = mode === 'perfect';
  const [title, question] = perfect
    ? [labels.NPC_CHALLENGE_PROGRESS_WARNING_TITLE, labels.NPC_CHALLENGE_PROGRESS_WARNING_TEXT]
    : mode === 'on'
      ? [labels.NPC_DEPLOY_STEPS_ON_TITLE, labels.NPC_DEPLOY_STEPS_ON_TEXT]
      : [labels.NPC_DEPLOY_STEPS_OFF_TITLE, labels.NPC_DEPLOY_STEPS_OFF_TEXT];
  const cancel = perfect
    ? button('practice-restart:on', 'Guided attack', 'decision-no')
    : button('close', 'Cancel', 'decision-no');
  const action = perfect
    ? 'Attack without guide'
    : mode === 'on'
      ? labels.BUTTON_ENABLE_TUTORIAL
      : labels.BUTTON_DISABLE_TUTORIAL;
  const confirm = button(
    `practice-restart:${mode === 'on' ? 'on' : 'off'}`,
    html(action),
    'decision-yes',
  );
  return {
    title,
    body: `<div class="modal-body"><p>${html(question)}</p>${perfect ? '' : '<p>This attempt will be discarded, including any loot.</p>'}</div>
      <footer>${cancel}${confirm}</footer>`,
    confirm: '',
  };
}

export function signedTrophies(value: number) {
  return value > 0 ? `+${n(value)}` : value < 0 ? `−${n(-value)}` : '0';
}

type Review = NonNullable<ReturnType<typeof surrenderView>>;

function surrenderTime(model: GameModel, view: Review) {
  return `Elapsed ${clock(view.elapsed)} · ${view.timed ? `${battleClockValue(model.battle!)} left` : 'No time limit'}`;
}
function surrenderBonus(view: Review) {
  const bonus = view.bonus;
  if (!bonus) return '';
  const reward = view.leagueReward;
  const lost = reward?.rows.filter((r) => r.lost)
    .map((r) => `${n(r.lost)} ${TREASURY_NAMES[r.kind]}`).join(', ');
  const win = reward
    ? `Victory bonus · ${reward.percent}%${reward.multiplier > 1 ? ` × ${reward.multiplier}` : ''} · ${reward.rows
        .filter((r) => r.gross)
        .map((r) => `${n(r.received)} ${TREASURY_NAMES[r.kind]}`)
        .join(', ')}. ${lost ? `Bonus lost to full storage: ${lost}. ` : ''}`
    : '';
  if (bonus.locked) return win + bonusLocked;
  return (
    win +
    (bonus.auto
      ? `${bonus.before} + ${bonus.earned} = ${bonus.total} stars. A Star Bonus will pay into the Treasury and ore storage (storage limits apply); ${bonus.total - bonus.full} stars remain banked.`
      : `${bonus.before} + ${bonus.earned} = ${bonus.total}/${bonus.full} stars banked. ${bonus.cooldownSeconds ? `Cooldown: ${formatTime(bonus.cooldownSeconds)}.` : bonus.total >= bonus.full ? 'Ready to collect after returning home.' : 'Progress toward your next Star Bonus.'}`)
  );
}

function lootNote(view: Review) {
  if (view.casual)
    return view.lost || view.leagueReward?.rows.some((row) => row.lost)
      ? 'Storage limits reduce your haul. Raid loot fills storage before the victory bonus.'
      : 'Trophies stay unchanged. Wins earn a separate victory bonus.';
  return view.lost
    ? 'Storage limits prevent some taken loot from being kept. Lost loot does not return to the target.'
    : 'Taken loot fits in your village storage. Loot left at the target remains available.';
}
function bestStars(best: NonNullable<Review['best']>) {
  return `Best stars: ${best.before} → ${best.after} of 3. A lower result never replaces your best.`;
}
function trophyBalance(view: Review) {
  return `${n(view.trophiesBefore)} → ${n(view.trophiesAfter)} trophies`;
}
function starText(stars: number) {
  return `${stars} ${stars === 1 ? 'star' : 'stars'}`;
}

function rewards(v: Review) {
  if (v.mode === 'ladder' && !v.casual)
    return `<section><h2>Trophies</h2>
      <div class="surrender-trophy">
        <b data-surrender-trophy>${icon('Trophy', 19)} <span>${signedTrophies(v.settlement.trophies)}</span></b>
        <span data-surrender-trophy-balance>${trophyBalance(v)}</span>
      </div>
      <p>No raid loot. Wins earn a separate victory bonus.</p>
    </section>`;
  if (!v.loot.length)
    return '<section><h2>Practice rewards</h2><p>No loot, trophies or Star Bonus progress from this practice.</p></section>';
  const rows = v.loot.map(
    (row) => `<tr data-surrender-loot="${row.kind}">
    <th scope="row">${resource(row.kind)} <span>${GEM_TEXTS[row.kind]}</span></th>
    <td data-surrender-taken>${n(row.taken)}</td>
    <td class="surrender-positive" data-surrender-kept>${n(row.keep)}</td>
    <td class="surrender-lost" data-surrender-lost>${n(row.lost)}</td>
  </tr>`,
  );
  return `<section aria-label="Raid loot"><h2>Raid loot</h2>
    <table class="surrender-table">
      <thead><tr><th scope="col">Resource</th><th scope="col">Taken</th><th scope="col">Keep</th><th scope="col">Lost</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>
    <p data-surrender-loot-note>${lootNote(v)}</p>
  </section>`;
}

function armyReport(v: Review) {
  const rows = v.groups.map(
    (g) => `<tr data-surrender-army="${g.kind}">
    <th scope="row">${g.label}</th>
    <td data-surrender-carried>${n(g.carried)}</td>
    <td data-surrender-retained>${n(g.retained)}</td>
    <td class="surrender-positive" data-surrender-home>${n(g.home)}</td>
  </tr>`,
  );
  return `<section><h2>Army</h2><p>${html(v.armyNote)}</p>
    <table class="surrender-table">
      <thead><tr><th scope="col">Units</th><th scope="col">At entry</th><th scope="col">In tray</th><th scope="col">Home now</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>
    <p data-surrender-splits ${v.splitRetained ? '' : 'hidden'}>Recalled split units in tray: <b>${n(v.splitRetained)}</b>. These units are battle-only.</p>
  </section>`;
}

const combatNotice = (art: string | null) =>
  art ? `Combat paused. ${art}` : 'Combat continues while you decide.';

export function surrenderWindow(model: GameModel, art: string | null) {
  const v = surrenderView(model);
  if (!v) return '';
  const r = v.settlement;
  return `<div class="modal-body surrender-body" data-surrender-mode="${v.mode}" role="region" aria-label="Current battle outcome" tabindex="0">
    <p data-surrender-prompt>${html(exitCopy(r.stars).prompt)}</p>
    <p class="surrender-guide" data-surrender-guide ${v.guideActive ? '' : 'hidden'}>Ending also closes the active practice guide.</p>
    <details>
      <summary><span class="confirm-line"><b data-surrender-destruction>${r.destruction}% destruction</b> · <b data-surrender-stars>${starText(r.stars)}</b></span> · Details</summary>
      <div class="surrender-report">
        <section>
          <div class="surrender-match"><small>${html(v.modeLabel)}</small><h2>${html(v.name)}</h2></div>
          <b data-surrender-outcome>${v.outcome}</b><small data-surrender-time>${surrenderTime(model, v)}</small>
        </section>
        ${rewards(v)}
        ${v.best ? `<section><h2>Campaign record</h2><p data-surrender-best>${bestStars(v.best)}</p></section>` : ''}
        ${armyReport(v)}
        ${v.bonus ? `<section><h2>Star Bonus</h2><p data-surrender-bonus>${html(surrenderBonus(v))}</p></section>` : ''}
      </div>
    </details>
    <small data-combat-notice>${html(combatNotice(art))}</small>
  </div>
  <footer class="surrender-actions">
    ${button('close', 'Keep fighting', 'decision-no', 'data-surrender-keep aria-description="Dismiss this review and continue combat"')}
    ${button('end', html(exitCopy(r.stars).button), 'decision-yes', 'aria-description="Finish this battle at the current result"')}
  </footer>`;
}

// The review stays mounted during combat, including while Details is
// collapsed. Resolve its live fields once per dialog, never across raids.
const reviewFields = new WeakMap<HTMLElement, Map<string, HTMLElement | null>>();

export function patchSurrender(
  modal: HTMLElement,
  model: GameModel,
  expected: Battle | undefined,
  live: Parameters<typeof surrenderView>[1],
  art: string | null,
) {
  const view = expected === model.battle ? surrenderView(model, live) : null;
  const body = modal.querySelector<HTMLElement>('.surrender-body');
  if (
    !view ||
    !body ||
    body.dataset.surrenderMode !== view.mode ||
    body.querySelector('.surrender-match h2')?.textContent !== view.name
  ) {
    const end = modal.querySelector<HTMLButtonElement>('[data-action="end"]');
    if (end) end.disabled = true;
    return;
  }
  const r = view.settlement;
  let fields = reviewFields.get(body);
  if (!fields) reviewFields.set(body, (fields = new Map()));
  const field = (selector: string) => {
    const cached = fields.get(selector);
    if (cached !== undefined) return cached;
    const node = modal.querySelector<HTMLElement>(selector);
    fields.set(selector, node);
    return node;
  };
  const patch = (selector: string, value: string) => setText(field(selector), value);
  patch('[data-surrender-destruction]', `${r.destruction}% destruction`);
  patch('[data-surrender-stars]', starText(r.stars));
  patch('[data-surrender-outcome]', view.outcome);
  patch('[data-combat-notice]', combatNotice(art));
  patch('[data-surrender-time]', surrenderTime(model, view));
  const copy = exitCopy(r.stars);
  patch('#modal-title', copy.title);
  patch('[data-action="end"]', copy.button);
  patch('[data-surrender-prompt]', copy.prompt);
  for (const row of view.loot) {
    const item = `[data-surrender-loot="${row.kind}"]`;
    patch(`${item} [data-surrender-taken]`, n(row.taken));
    patch(`${item} [data-surrender-kept]`, n(row.keep));
    patch(`${item} [data-surrender-lost]`, n(row.lost));
  }
  if (view.loot.length) patch('[data-surrender-loot-note]', lootNote(view));
  if (view.mode === 'ladder' && !view.casual) {
    patch('[data-surrender-trophy] span', signedTrophies(r.trophies));
    patch('[data-surrender-trophy-balance]', trophyBalance(view));
  }
  if (view.best) patch('[data-surrender-best]', bestStars(view.best));
  for (const row of view.groups) {
    const item = `[data-surrender-army="${row.kind}"]`;
    patch(`${item} [data-surrender-carried]`, n(row.carried));
    patch(`${item} [data-surrender-retained]`, n(row.retained));
    patch(`${item} [data-surrender-home]`, n(row.home));
  }
  const splits = field('[data-surrender-splits]');
  if (splits) {
    if (splits.hidden !== !view.splitRetained) splits.hidden = !view.splitRetained;
    patch('[data-surrender-splits] b', n(view.splitRetained));
  }
  patch('[data-surrender-bonus]', surrenderBonus(view));
  const guide = field('[data-surrender-guide]');
  if (guide && guide.hidden !== !view.guideActive) guide.hidden = !view.guideActive;
}
