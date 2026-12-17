import queue from '../../reference/builder-menu/queue-19.json';
import { isSpellKind, maxTroopLevel, SPELLS, TROOPS, type ResearchKind } from '../game/data';
import { formatTime, type GameModel } from '../game/model';
import { superOriginal } from '../game/special-troops';
import { maxSpellLevelFor } from '../game/spell-progression';
import { SPELL_ORDER, TROOP_ORDER } from './army-roster';
import { button, html, n } from './menu-controls';
import { projectTime } from './project-time';
import { boostedFinish, queuePotion } from './work-potions';
import { statArt } from './unit-stat-art';
import { rosterIcon } from './roster-art';
import { queueArt, queueSection } from './builder-queue';

// Only the two research entry points need the review frame. Let the browser
// fetch it once while the player chooses a unit, without loading 76 portraits.
let requestedReview = false;
export function prepareResearchReview() {
  if (requestedReview || typeof Image === 'undefined') return;
  requestedReview = true;
  const { portrait, dial, buy } = queue.assets;
  for (const url of [
    '/' + portrait.path, '/' + dial.path, '/' + buy.path,
    statArt('hp'), statArt('damage'),
    '/assets/hud-native/v19/info-stat.png',
    '/assets/hud-native/v19/info-track.png',
    '/assets/hud-native/v19/info-fill.png',
    '/assets/hud-native/v19/info-extra.png',
  ]) {
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = url;
  }
}

export function researchQuote(m: GameModel, kind: ResearchKind) {
  const spell = isSpellKind(kind);
  const level = m.researchLevel(kind);
  const maximum = spell ? maxSpellLevelFor(kind) : maxTroopLevel(kind);
  const max = level >= maximum;
  const nextLevel = Math.min(level + 1, maximum);
  const unlockIssue = spell ? m.spellTrainingIssue(kind) : m.troopTrainingIssue(kind);
  const requiredLab = m.researchLaboratory(kind);
  const lab = m.laboratory;
  const gated = !!unlockIssue || !lab || lab.level < requiredLab;
  const researchResource = m.researchResource(kind);
  const currency = researchResource === 'dark' ? 'Dark elixir' : 'Elixir';
  const cost = m.researchCost(kind);
  const missing = Math.max(0, cost - m.state[researchResource]);
  const short = missing > 0;
  const storage = short && cost > m.resourceCap(researchResource);
  const active = m.state.research?.kind === kind;
  const state = active
    ? 'active'
    : max
      ? 'max'
      : gated
        ? 'locked'
        : m.state.research
          ? 'busy'
          : storage
            ? 'storage'
            : short
              ? 'short'
              : 'ready';
  const disabled = max || gated || !!m.state.research || storage;
  const reason = active
    ? 'Research in progress'
    : max
      ? 'Maximum level'
      : gated
        ? (unlockIssue?.message ?? `Requires Laboratory level ${requiredLab}`)
        : m.state.research
          ? 'The Laboratory is busy'
          : storage
            ? `Upgrade storage to hold ${n(cost)} ${currency}`
            : short
              ? `Need ${n(missing)} more ${currency}`
              : 'Available to research';
  const priced = !active && !max && !gated;
  const hammer = spell ? 'hammer-of-spells' : 'hammer-of-fighting';
  const hammerCount = !max && !gated && !active ? m.magicItemCount(hammer) : 0;
  return {
    level,
    maximum,
    max,
    nextLevel,
    unlockIssue,
    requiredLab,
    gated,
    researchResource,
    currency,
    cost,
    missing,
    short,
    storage,
    active,
    state,
    disabled,
    reason,
    priced,
    hammerCount,
  };
}

const kinds = [...TROOP_ORDER.filter((kind) => !superOriginal(kind)), ...SPELL_ORDER];

function researchRow(m: GameModel, kind: ResearchKind, q: ReturnType<typeof researchQuote>) {
  const name = html(isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name);
  const level = `Level ${q.level} → ${q.nextLevel}`;
  const duration = projectTime(m.researchSeconds(kind));
  const details = q.active ? 'Research in progress' : duration;
  const note = q.storage
    ? 'Storage too small'
    : q.short
      ? `Need ${n(q.missing)} more ${q.currency}`
      : '';
  const facts =
    q.active && m.state.research
      ? `<em data-research>${formatTime((m.state.research.end - m.clock) / 1000)}</em>`
      : `<em class="${q.short ? 'short' : ''}">${queueArt(q.researchResource === 'dark' ? 'dark_elixir' : 'elixir')}${n(q.cost)}<span class="visually-hidden"> ${q.currency}</span></em>`;
  return `<li>${button(
    'research-review:' + kind,
    `<span class="builder-option-main"><img class="research-portrait" src="${rosterIcon(kind)}" loading="lazy" alt=""><span><b>${name}</b>
      <small>${level} · ${details}</small>
      ${note && !q.active ? `<small class="builder-option-status">${note}</small>` : ''}</span></span>
      <span class="builder-option-facts">${facts}</span>`,
    'builder-option',
    `data-research-option="${kind}" data-research-state="${q.state}" aria-description="Review this upgrade in the Laboratory."`,
  )}</li>`;
}

export function researchQueue(m: GameModel) {
  const labels = queue.research;
  const jobs: string[] = [],
    suggested: string[] = [],
    other: string[] = [];
  let locked = false;
  for (const kind of kinds) {
    const q = researchQuote(m, kind);
    if (q.max) continue;
    if (!q.active && q.gated) {
      locked = true;
      continue;
    }
    const target = q.active ? jobs : !q.short && suggested.length < 5 ? suggested : other;
    target.push(researchRow(m, kind, q));
  }
  const empty = locked
    ? 'Upgrade the Laboratory or unlock more units to continue.'
    : labels.complete;
  return `<div class="modal-body work-queue research-queue">
    <div class="builder-overview" data-builder-availability="${jobs.length ? 'busy' : 'free'}">
      <span>Researcher <b>${jobs.length ? 0 : 1} / 1</b></span>
      <small>Laboratory level ${m.laboratory?.level ?? 0}</small>
    </div>
    ${queuePotion(m, 'laboratory', !!jobs.length)}
    ${queueSection('jobs', labels.inProgress, jobs, 'The Laboratory is free.')}
    ${queueSection('suggested', labels.suggested, suggested, other.length ? 'No affordable upgrades right now.' : jobs.length ? 'No more upgrades available.' : empty)}
    ${other.length ? queueSection('other', labels.other, other, '') : ''}
    <div class="builder-directory-entry">${button('research', 'Open Laboratory', 'game-btn blue')}</div>
  </div>`;
}

export function researchReview(
  m: GameModel,
  kind: ResearchKind,
  q: ReturnType<typeof researchQuote>,
  stats: string,
  actions: string,
  portrait: string,
) {
  const name = isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name;
  const duration =
    q.active && m.state.research
      ? `<strong data-research>${formatTime((m.state.research.end - m.clock) / 1000)}</strong>`
      : q.max
        ? ''
        : projectTime(m.researchSeconds(kind));
  const wallet = q.active ? 'gems' : q.researchResource;
  return `<article class="modal-body research-review" data-research-kind="${kind}" data-research-state="${q.state}">
    <div class="lab-portrait">
      <h3 tabindex="-1">${html(name)}</h3>
      <b>Level ${q.level}${q.max ? '' : ' → ' + q.nextLevel}</b>
      <img src="${portrait}" fetchpriority="high" alt="">
    </div>
    <div class="lab-benefits">
      <h2>${html(queue.research.benefits)}</h2>
      <div class="lab-stats">${stats}</div>
      <p><span data-research-reason>${html(q.reason)}</span>${q.active ? boostedFinish(m, 'laboratory') : ''}</p>
      <div class="lab-balance">${q.active ? 'Gems' : q.currency} <b data-resource="${wallet}">${n(m.state[wallet])}</b></div>
    </div>
    <footer class="lab-controls">${duration ? `<span class="lab-dial">${duration}</span>` : ''}${actions}</footer>
  </article>`;
}
