import pass from '../../reference/starter-challenges/ui-19.json';
import { MAGIC_ITEMS, MAGIC_ITEM_KINDS } from '../game/magic-items';
import { STARTER_MAX_POINTS, STARTER_TITLE, type StarterGrant } from '../game/starter-challenges';
import type { GameModel } from '../game/model';
import { html, n, button, setText } from './menu-controls';
import {
  starterRewardName,
  starterChallengeScope,
  type starterPassView,
} from './starter-pass-view';

type Pass = ReturnType<typeof starterPassView>;
type Tier = Pass['tiers'][number];
const taskIcons: Readonly<Record<string, number>> = pass.icons;
const { columns, cell } = pass.assets.tasks.source;
const rows = pass.assets.tasks.size[1] / cell;

export function starterLauncher(ready: number, hint = false) {
  return `<button class="hud-art-button starter-launch" data-action="starter-pass" aria-label="Starter Pass"
    ${hint ? 'data-pass-hint="down"' : ''}
    aria-haspopup="dialog" aria-description="${hint ? 'Open to see your challenges. ' : ''}${ready} ready to claim" title="Starter Pass">
    <img src="/${pass.assets.silver.path}" alt="" draggable="false">
    ${ready ? `<span class="notification" aria-hidden="true">${ready}</span>` : ''}
  </button>`;
}

function pointsBar(points: number) {
  const value = Math.min(points, STARTER_MAX_POINTS);
  return `<span class="starter-bar" role="progressbar" aria-label="Starter Pass points" aria-valuemin="0" aria-valuemax="${STARTER_MAX_POINTS}" aria-valuenow="${value}" data-starter-progress>
    <i style="width:${(value / STARTER_MAX_POINTS) * 100}%"></i></span>`;
}

export function starterProfileCard(model: GameModel) {
  if (!model.starterActive) return '';
  const { points, rewards } = model.starterPassPreview;
  const ready = rewards.filter((row) => row.issue === null).length;
  const claimed = model.state.starter?.claimed.length ?? 0;
  const badge = ready ? `<span class="notification">${ready}</span>` : '';
  return `<div class="starter-card">
    <div class="star-bonus-head">
      <img src="/${pass.assets.emblem.path}" alt="" width="32" height="32" draggable="false">
      <b>${STARTER_TITLE}</b><small>${n(points)} / ${n(STARTER_MAX_POINTS)} points</small>
    </div>
    ${pointsBar(points)}
    <p class="starter-profile-status">${claimed} / ${rewards.length} rewards claimed · ${ready} ready</p>
    ${button('starter', `Challenges${badge}`, 'game-btn blue')}
  </div>`;
}

function starterGrantText(grant: StarterGrant) {
  const name = starterRewardName(grant);
  if (grant.reward.kind === 'item')
    return `${n(grant.kept)}× ${name} kept${grant.sold ? ` · ${n(grant.sold)} sold for ${n(grant.gems)} gems` : ''}.`;
  return `${n(grant.kept)} ${name} received${grant.lost ? ` · ${n(grant.lost)} did not fit` : ''}.`;
}
function starterTierStatus(row: Tier) {
  if (row.status === 'claimed') return 'Claimed';
  if (row.status === 'ready') return 'Ready to claim';
  if (row.status === 'points') return `Need ${n(row.needed)} more points`;
  if (row.status === 'storage') return `Storage Full · Need ${n(row.missingRoom)} more room`;
  return 'Unavailable';
}
function starterTierNote(row: Tier) {
  const grant = row.grant;
  if (row.status === 'claimed' || row.status === 'inactive') return '';
  if (grant.reward.kind === 'gold' || grant.reward.kind === 'elixir') {
    const room = Math.max(0, Math.floor((grant.capacity ?? 0) - grant.held));
    return grant.reward.amount > (grant.capacity ?? 0)
      ? `Storage capacity ${n(grant.capacity ?? 0)} · Upgrade storage for this reward.`
      : `Storage room: ${n(room)} · Reward needs ${n(grant.reward.amount)}.`;
  }
  if (grant.reward.kind === 'item')
    return `Inventory: ${n(grant.held)} / ${n(grant.capacity ?? 0)} · ${n(grant.kept)} kept${grant.sold ? `, ${n(grant.sold)} converted to ${n(grant.gems)} gems` : ''}.`;
  return `Gem wallet: ${n(grant.held)} · ${n(grant.gems)} added on claim.`;
}
function starterClaimLabel(row: Tier) {
  return `Claim reward tier ${row.index + 1}: ${n(row.grant.reward.amount)} ${starterRewardName(row.grant)}`;
}

function rewardFace(grant: StarterGrant) {
  const { kind, amount, item } = grant.reward;
  const magic = kind === 'item' && MAGIC_ITEM_KINDS.find((k) => MAGIC_ITEMS[k].name === item);
  const path = kind !== 'item' ? pass.assets[kind].path : magic && MAGIC_ITEMS[magic].icon?.path;
  return `<span class="starter-reward-label">
    ${path ? `<img src="/${path}" alt="" draggable="false">` : ''}
    <span class="starter-amount"><b class="${amount >= 100000 ? 'long' : ''}">${n(amount)}</b></span>
  </span>`;
}

function starterTierCard(row: Tier, receipt?: StarterGrant) {
  const status = starterTierStatus(row),
    note = starterTierNote(row);
  const name = html(starterRewardName(row.grant));
  const hidden = row.status === 'claimed' || row.status === 'inactive';
  return `<li class="starter-tier ${row.status}" data-tier="${row.index}" data-starter-tier-state="${row.status}">
    <header><h3 tabindex="-1" data-starter-tier-heading>Tier ${row.index + 1}</h3>
      <small class="starter-tier-score">${n(row.tier.score)} points</small></header>
    <div class="starter-reward">
      <div class="starter-prize">
      ${rewardFace(row.grant)}
      ${button(
        `starter-claim:${row.index}`,
        name,
        'starter-claim',
        `data-starter-claim ${row.status === 'ready' ? '' : 'disabled'} ${hidden ? 'hidden' : ''}
         aria-label="${html(starterClaimLabel(row))}" aria-description="${html(status + (note ? ' · ' + note : ''))}"`,
      )}
      <span class="starter-reward-name">${name}</span>
      </div>
      <b class="starter-tier-status" data-starter-tier-status>${html(status)}</b>
    </div>
    <p class="starter-tier-note" data-starter-tier-note ${note ? '' : 'hidden'}>${html(note)}</p>
    ${receipt ? `<p class="starter-tier-receipt" role="status">${html(starterGrantText(receipt))}</p>` : ''}
  </li>`;
}

function taskIcon(id: string) {
  const index = taskIcons[id];
  const x = (index % columns) / (columns - 1),
    y = Math.floor(index / columns) / (rows - 1);
  return `<span class="starter-task-icon" aria-hidden="true" style="background-size:${columns * 100}% ${rows * 100}%;background-position:${x * 100}% ${y * 100}%"></span>`;
}

function challengeRow({
  def,
  progress,
  done,
  unavailable,
}: Pass['groups'][number]['rows'][number]) {
  const scope = starterChallengeScope(def);
  const state = unavailable ? 'unavailable' : done ? 'done' : 'progress';
  return `<article class="starter-challenge ${state}" data-challenge="${def.id}" data-starter-challenge-state="${state}">
    ${taskIcon(def.id)}
    <div><h4>${html(def.title)}</h4><p>${html(def.info)}</p>
      ${
        unavailable
          ? `<small class="item-note">${html(unavailable)} · No progress in this village</small>`
          : `<span class="journey-bar" role="progressbar" aria-label="${html(def.title)}" aria-valuemin="0" aria-valuemax="${def.quantity}" aria-valuenow="${progress}">
          <i style="width:${(progress / def.quantity) * 100}%"></i></span>
         <small data-starter-challenge-progress>${n(progress)} / ${n(def.quantity)}${done ? ' · Complete' : ''}</small>
         ${scope ? `<small class="starter-scope">${html(scope)}</small>` : ''}`
      }
    </div>
    <b class="starter-points" data-starter-challenge-points>${done ? 'Earned ' : ''}${n(def.score)} pts</b>
  </article>`;
}

function starterGroups(groups: Pass['groups']) {
  return groups
    .map(
      (group) => `<section class="starter-challenge-group">
    <h3 class="starter-group" tabindex="-1" data-starter-group="${group.th}">Town Hall ${group.th}
      <small data-starter-group-count>${group.done} / ${group.total} complete</small></h3>
    ${group.rows.map(challengeRow).join('')}
  </section>`,
    )
    .join('');
}

function starterSummaries(view: Pass) {
  return {
    rewards: `${view.claimed} / ${view.tiers.length} rewards claimed${view.active ? ` · ${view.ready} ready · ${view.blocked} waiting for storage` : ''}`,
    challenges: `${view.completed} / ${view.revealed} revealed challenges complete · ${view.unrevealed} at later Town Halls · ${view.unavailable} unavailable here`,
    next: view.next
      ? `${n(view.next.needed)} more points for tier ${view.next.index + 1}.`
      : 'Final reward threshold reached.',
  };
}

type Direction = 'left' | 'right';

function trackArrow(side: Direction) {
  return button(
    `starter-move:${side}`,
    `<img src="/${pass.assets[`${side}-trophy`].path}" alt="" draggable="false">`,
    'starter-arrow',
    `disabled aria-controls="starter-rewards" aria-label="${side === 'left' ? 'Previous' : 'Next'} reward"`,
  );
}

// Navigate from the visible edge, even after a swipe or a change of orientation.
// The package provides the three faces. Their assignment here is local to the free track.
export function updateStarterArrows(root: HTMLElement, move?: Direction) {
  const track = root.querySelector<HTMLElement>('.starter-track');
  if (!track) return;
  const cards = track.children;
  if (cards.length < 2) return;
  // Preserve fractional steps across all 26 tiers at intermediate viewport sizes.
  const box = track.getBoundingClientRect();
  const first = cards[0].getBoundingClientRect();
  const step = cards[1].getBoundingClientRect().left - first.left;
  if (step <= 0) return;
  const left = Math.max(0, box.left - first.left);
  const right = Math.min(left + box.width, (cards.length - 1) * step + first.width);
  const targets = {
    left: Math.ceil((left - 1) / step) - 1,
    right: Math.floor((right + 1 - first.width) / step) + 1,
  };
  const select = root.querySelector<HTMLSelectElement>('#starter-reward-jump');
  if (select && (select.selectedIndex <= targets.left || select.selectedIndex >= targets.right)) {
    const center = Math.round((left + right - first.width) / (2 * step));
    select.selectedIndex = Math.max(0, Math.min(cards.length - 1, center));
  }
  for (const side of ['left', 'right'] as const) {
    const arrow = root.querySelector<HTMLButtonElement>(`[data-action="starter-move:${side}"]`);
    if (!arrow) continue;
    const card = cards[targets[side]] as HTMLElement | undefined;
    const status = card?.dataset.starterTierState;
    const face = status === 'ready' ? 'check' : status === 'points' ? 'drop' : 'trophy';
    const disabled = !card;
    if (arrow.disabled !== disabled) arrow.disabled = disabled;
    if (arrow.dataset.face !== face) {
      arrow.dataset.face = face;
      arrow.querySelector('img')!.src = '/' + pass.assets[`${side}-${face}`].path;
    }
  }
  if (move && cards[targets[move]]) return targets[move];
}

export function focusStarterReward(root: HTMLElement, index: number) {
  const track = root.querySelector<HTMLElement>('.starter-track');
  const tile = track?.children[index] as HTMLElement | undefined;
  const select = root.querySelector<HTMLSelectElement>('#starter-reward-jump');
  if (!track || !tile || !select) return;
  select.value = String(index);
  // Scrolling a whole stretched list item into view can bury the arrows above
  // the viewport. Only reveal the prize and controls on the vertical axis.
  track.scrollLeft = tile.offsetLeft - (track.clientWidth - tile.offsetWidth) / 2;
  (
    tile.querySelector('.starter-tier-receipt') ?? tile.querySelector('.starter-prize')
  )?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  select.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  tile.querySelector<HTMLElement>('[data-starter-tier-heading]')?.focus({ preventScroll: true });
  updateStarterArrows(root);
}

function starterStatus(view: Pass) {
  if (view.state === 'locked') return 'Complete the Town Hall 2 upgrade to unlock the pass.';
  if (view.state === 'ended')
    return view.claimed === view.tiers.length
      ? 'The Starter Pass has ended. All remaining reward tiers were granted at Town Hall 7, subject to storage room and item limits.'
      : 'This saved pass is marked complete. No more claims are available.';
  if (view.state === 'past')
    return 'This village is past the Starter Pass Town Hall range. No additional rewards are available.';
  if (view.state === 'battle') return 'Return to the village to claim rewards.';
  return 'Complete challenges at your own pace. Town Hall 7 grants the remaining rewards.';
}
function starterSummaryTitle(view: Pass) {
  return view.state === 'ended'
    ? 'Starter Pass complete'
    : view.state === 'active'
      ? 'Your progress'
      : 'Starter Pass unavailable';
}

function starterFinalReceipt(grants?: StarterGrant[] | null) {
  if (!grants) return '';
  const gold = grants.filter((g) => g.reward.kind === 'gold'),
    elixir = grants.filter((g) => g.reward.kind === 'elixir');
  const sum = (rows: StarterGrant[], key: 'kept' | 'lost' | 'gems') =>
    rows.reduce((a, g) => a + g[key], 0);
  return `<section class="starter-final-receipt"><h3 tabindex="-1" id="starter-final-heading">Automatic grant · ${n(grants.length)} remaining tiers</h3><p>Rewards received on the Town Hall 7 upgrade exclude earlier claims.</p><dl><div><dt>Gold</dt><dd data-final-kept="gold">${n(sum(gold, 'kept'))}</dd><small>${n(sum(gold, 'lost'))} did not fit</small></div><div><dt>Elixir</dt><dd data-final-kept="elixir">${n(sum(elixir, 'kept'))}</dd><small>${n(sum(elixir, 'lost'))} did not fit</small></div><div><dt>Gems (including sales)</dt><dd data-final-kept="gems">${n(sum(grants, 'gems'))}</dd></div>${grants
    .filter((g) => g.reward.kind === 'item')
    .map(
      (g) =>
        `<div data-final-item="${g.index}"><dt>${html(starterRewardName(g))}</dt><dd>${n(g.kept)} kept</dd><small>${g.sold ? `${n(g.sold)} sold for ${n(g.gems)} gems` : 'No items sold'}</small></div>`,
    )
    .join('')}</dl></section>`;
}

export type StarterTab = 'challenges' | 'rewards';

// Switching pages keeps the 26 reward cards and every revealed task mounted.
export function selectStarterTab(root: HTMLElement, active: StarterTab) {
  for (const tab of Array.from(root.querySelectorAll<HTMLButtonElement>('.starter-tabs [role="tab"]'))) {
    const selected = tab.id === 'starter-tab-' + active;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    tab.classList.toggle('green', selected);
    tab.classList.toggle('stone', !selected);
    const panel = root.querySelector<HTMLElement>('#' + tab.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  }
}

function starterTabs(active: StarterTab, hint: boolean) {
  return `<div class="starter-tabs" role="tablist" aria-label="Starter Pass">
    ${(['challenges', 'rewards'] as const).map((name) =>
      `<button role="tab" id="starter-tab-${name}" data-action="starter-tab:${name}"
        class="game-btn ${active === name ? 'green' : 'stone'}" aria-selected="${active === name}"
        tabindex="${active === name ? 0 : -1}" aria-controls="starter-page-${name}"
        ${hint && name === 'rewards' ? 'data-pass-hint="up" aria-description="Open Rewards to see what your points unlock."' : ''}>
        ${name === 'challenges' ? 'Challenges' : 'Rewards'}</button>`).join('')}
  </div>`;
}

export function starterPassBody(
  view: Pass,
  options: {
    finalGrants: StarterGrant[] | null;
    receipt?: StarterGrant;
    tab: StarterTab;
    hint: boolean;
    selectedTier: number;
    selectedGroup: number;
  },
) {
  const summary = starterSummaries(view);
  const receipts = new Map(options.finalGrants?.map((grant) => [grant.index, grant]));
  if (options.receipt) receipts.set(options.receipt.index, options.receipt);
  const tiers = view.tiers.map((row) => starterTierCard(row, receipts.get(row.index))).join('');
  const rewards = view.tiers
    .map(
      (
        row,
      ) => `<option value="${row.index}" ${row.index === options.selectedTier ? 'selected' : ''}>
    Tier ${row.index + 1} · ${n(row.tier.score)} pts
  </option>`,
    )
    .join('');
  const groups = view.groups
    .map(
      (group) =>
        `<option value="${group.th}" ${group.th === options.selectedGroup ? 'selected' : ''}>Town Hall ${group.th}</option>`,
    )
    .join('');
  return `<div class="modal-body starter-body" data-starter-state="${view.state}">
    <div class="starter-sidebar">
    ${view.active ? starterTabs(options.tab, options.hint) : ''}
    <section class="starter-overview">
      <h2 tabindex="-1" id="starter-summary-heading">${starterSummaryTitle(view)}</h2>
      ${
        view.active
          ? `<div class="starter-summary">
        <b data-starter-points>${n(view.points)}</b><small>of ${n(view.target)} points</small>
        ${pointsBar(view.progress)}
      </div>`
          : ''
      }
      <p data-starter-reward-summary>${summary.rewards}</p>
      ${view.active ? `<p data-starter-next>${summary.next}</p>` : ''}
      <p data-starter-status>${html(starterStatus(view))}</p>
    </section>
    </div>
    ${starterFinalReceipt(options.finalGrants)}
    <section class="starter-reward-panel" id="starter-page-rewards"
      ${view.active ? 'role="tabpanel" aria-labelledby="starter-tab-rewards"' : ''}
      ${view.active && options.tab !== 'rewards' ? 'hidden' : ''}>
      <div class="starter-track-tools">
        ${trackArrow('left')}
        <select id="starter-reward-jump" aria-label="Go to reward tier">${rewards}</select>
        ${trackArrow('right')}
      </div>
      <ol id="starter-rewards" class="starter-track" aria-label="Rewards" tabindex="0">${tiers}</ol>
      <div class="starter-track-foot">
        <p class="starter-track-hint">Excess magic items convert to gems.</p>
        ${button('starter-next-ready', 'Find ready reward', `game-btn ${view.ready ? 'blue' : 'stone'}`, view.ready ? '' : 'disabled')}
      </div>
    </section>
    ${
      view.active
        ? `<section class="starter-challenges-section" id="starter-page-challenges"
          role="tabpanel" aria-labelledby="starter-tab-challenges" ${options.tab !== 'challenges' ? 'hidden' : ''}>
      <header><h2>Challenges</h2><label for="starter-group-jump">Town Hall group<select id="starter-group-jump">${groups}</select></label></header>
      <p data-starter-challenge-summary>${summary.challenges}</p>
      <p>Each new Town Hall reveals more challenges. You can earn ${n(view.availablePoints)} points here. Some tasks require online features.</p>
      ${starterGroups(view.groups)}
    </section>`
        : ''
    }
  </div>`;
}

function setMeter(root: HTMLElement, value: number, total: number) {
  const meter = root.querySelector<HTMLElement>('[role="progressbar"]');
  if (!meter) return;
  meter.setAttribute('aria-valuenow', String(value));
  meter.querySelector('i')!.style.width = `${(value / total) * 100}%`;
}

/** Keep held controls and scroll positions stable while the village ticks. */
export function patchStarterPass(body: HTMLElement, previous: Pass, view: Pass) {
  if (view.points !== previous.points) {
    setText(body.querySelector('[data-starter-points]'), n(view.points));
    setMeter(body.querySelector<HTMLElement>('.starter-overview')!, view.progress, view.target);
  }
  if (
    view.points !== previous.points ||
    view.completed !== previous.completed ||
    view.claimed !== previous.claimed ||
    view.ready !== previous.ready ||
    view.blocked !== previous.blocked
  ) {
    const summary = starterSummaries(view);
    setText(body.querySelector('[data-starter-reward-summary]'), summary.rewards);
    setText(body.querySelector('[data-starter-challenge-summary]'), summary.challenges);
    setText(body.querySelector('[data-starter-next]'), summary.next);
  }
  if (!!view.ready !== !!previous.ready) {
    const next = body.querySelector<HTMLButtonElement>('[data-action="starter-next-ready"]')!;
    const focused = next === document.activeElement;
    next.disabled = !view.ready;
    next.classList.toggle('blue', !!view.ready);
    next.classList.toggle('stone', !view.ready);
    if (focused && next.disabled)
      body.querySelector<HTMLElement>('#starter-reward-jump')?.focus({ preventScroll: true });
  }
  let tierChanged = false;
  for (const row of view.tiers) {
    const before = previous.tiers[row.index];
    if (
      row.status === before.status &&
      row.needed === before.needed &&
      row.grant.held === before.grant.held &&
      row.grant.capacity === before.grant.capacity
    )
      continue;
    const tile = body.querySelector<HTMLElement>(`[data-tier="${row.index}"]`)!;
    const control = tile.querySelector<HTMLButtonElement>('[data-starter-claim]')!;
    if (before.status !== row.status) {
      tile.classList.replace(before.status, row.status);
      tile.dataset.starterTierState = row.status;
      tierChanged = true;
      const focused = control === document.activeElement;
      control.hidden = row.status === 'claimed' || row.status === 'inactive';
      control.disabled = row.status !== 'ready';
      if (focused && control.disabled)
        tile
          .querySelector<HTMLElement>('[data-starter-tier-heading]')
          ?.focus({ preventScroll: true });
    }
    const status = starterTierStatus(row),
      note = starterTierNote(row);
    setText(tile.querySelector('[data-starter-tier-status]'), status);
    const noteEl = tile.querySelector<HTMLElement>('[data-starter-tier-note]')!;
    if (noteEl.hidden !== !note) noteEl.hidden = !note;
    setText(noteEl, note);
    const description = status + (note ? ' · ' + note : '');
    if (control.getAttribute('aria-description') !== description)
      control.setAttribute('aria-description', description);
  }
  if (tierChanged) updateStarterArrows(body);
  if (!view.active) return;
  for (const [i, group] of view.groups.entries()) {
    if (group.done !== previous.groups[i].done)
      setText(
        body.querySelector(`[data-starter-group="${group.th}"] [data-starter-group-count]`),
        `${group.done} / ${group.total} complete`,
      );
  }
  // Compare in immutable catalog order. The on-screen groups sort completed tasks last.
  for (const [i, { def, progress, done }] of view.challenges.entries()) {
    if (progress === previous.challenges[i].progress) continue;
    const el = body.querySelector<HTMLElement>(`[data-challenge="${def.id}"]`)!;
    el.classList.toggle('done', done);
    el.dataset.starterChallengeState = done ? 'done' : 'progress';
    setMeter(el, progress, def.quantity);
    setText(
      el.querySelector('[data-starter-challenge-progress]'),
      `${n(progress)} / ${n(def.quantity)}${done ? ' · Complete' : ''}`,
    );
    setText(
      el.querySelector('[data-starter-challenge-points]'),
      `${done ? 'Earned ' : ''}${n(def.score)} pts`,
    );
  }
}
