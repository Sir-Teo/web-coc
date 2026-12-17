import data from '../../reference/hud/guardians-19.json' with { type: 'json' };
import { guide } from '../../reference/hud/guardian-sources-19.json' with { type: 'json' };
import type { GameModel } from '../game/model';
import {
  GUARDIAN_KINDS,
  GUARDIAN_NAMES,
  GUARDIAN_SOURCE,
  guardianLevelFor,
  guardianLevels,
  guardianUpgrade,
  trainingGuardian,
  type GuardianKind,
} from '../game/native-guardians';
import { button, html, n } from './menu-controls';
import { projectTime } from './project-time';

export const guardianLabels = data;

export function guardianView(m: GameModel, kind: GuardianKind) {
  const hall = m.guardianHome;
  const owned = !!hall;
  const level = owned ? guardianLevelFor(hall, kind) : 1;
  const training = owned && trainingGuardian(hall) === kind;
  const active = owned && !training && (hall.guardian ?? 'longshot') === kind;
  const next = guardianUpgrade(kind, level, hall);
  const needsShrine = owned && !next && level < guardianLevels(kind);
  const source = data.guardians[GUARDIAN_SOURCE[kind]];
  const destination = !owned
    ? m.townhallLevel >= 19 ? 'Guardian Shrine' : 'Town Hall 18'
    : training
      ? 'Upgrading'
      : active
        ? data.active
        : data.select;
  const disabled = !owned || training || active || !!m.battle;
  return { owned, level, training, active, next, needsShrine, source, destination, disabled };
}

export function guardianMenu(m: GameModel) {
  const hall = m.guardianHome;
  if (!hall) return '';
  const cards = GUARDIAN_KINDS.map((kind) => {
    const { level, active, training, next, needsShrine, source, destination, disabled } = guardianView(m, kind);
    const name = GUARDIAN_NAMES[kind];
    const note = training ? data.busy : source.short;
    const caption = training
      ? 'Training'
      : !next
        ? needsShrine ? 'Town Hall 19' : 'Max level'
        : hall.upgradeEnd
          ? 'Details'
          : 'Upgrade';
    const status = training
      ? `<span data-guardian-end>${remainingTraining(m)}</span>`
      : `<span>${html(destination)}</span>`;
    return `<article data-defender="${kind}" data-guard-state="${training ? 'training' : active ? 'active' : 'ready'}">
      <button class="guardian-picture" data-action="roster-info:${kind}" aria-label="${name} level ${level}, details and upgrades">
        <img src="/${source.path}" alt="" draggable="false">
        <strong>${name} <b>${level}</b></strong>
        <small>${html(note)}</small>
      </button>
      <div class="guardian-options">
        ${button(`guardian-select:${kind}`, status, 'guardian-choose', `aria-label="${name} · ${html(destination)}" ${disabled ? 'disabled' : ''}`)}
        ${button(`guardian-details:${kind}`, caption, 'guardian-details', `aria-label="${caption} · ${name}"`)}
      </div>
    </article>`;
  });
  const training = trainingGuardian(hall);
  const current = hall.guardian ?? 'longshot';
  const status =
    training === current
      ? 'Choose a free Guardian to defend!'
      : `${GUARDIAN_NAMES[current]} · ${data.active}`;
  return `<div class="modal-body guardian-menu">
    <div class="guardian-line" role="status">${html(status)}</div>
    <div class="guardian-cards">${cards.join('')}</div>
  </div>`;
}

export function remainingTraining(m: GameModel) {
  return projectTime(
    Math.max(1, Math.ceil(((m.guardianHome?.upgradeEnd ?? m.clock) - m.clock) / 1000)),
  );
}

export function guardianOffer(m: GameModel, kind: GuardianKind) {
  const { owned, training, next } = guardianView(m, kind);
  const hall = m.guardianHome;
  if (!owned || !hall || !next || training || m.battle) return null;
  const issue = hall.upgradeEnd
    ? hall.kind === 'guardianshrine' ? 'Shrine busy' : 'Town Hall busy'
    : m.busy >= m.builders
      ? 'Builders busy'
      : next.cost > m.state.elixir && next.cost > m.resourceCap('elixir')
        ? 'Storage too small'
        : '';
  return { next, issue, action: `guardian-upgrade:${kind}:${next.level}` };
}

export function guardianPayment(m: GameModel, kind: GuardianKind) {
  const offer = guardianOffer(m, kind);
  if (!offer) return '';
  const { next, issue, action } = offer;
  const label = `Upgrade ${GUARDIAN_NAMES[kind]} to level ${next.level} for ${n(next.cost)} Elixir in ${projectTime(next.seconds)}`;
  return button(
    action,
    `<span>${issue || `Upgrade · ${projectTime(next.seconds)}`}</span>
     <span>${n(next.cost)} <img src="/assets/hud-native/v19/queue-elixir.png" alt="Elixir"></span>`,
    'guardian-payment unit-upgrade',
    `aria-label="${label}${issue ? ' · ' + issue : ''}" ${issue ? 'disabled' : ''}`,
  );
}

// Only the three named card instances are on stage when anim_stop is reached.
export function guardianGuide() {
  const cards = guide.items.map(({ control, text }, index) => {
    const label = html(text).replace(/&lt;cffcc33&gt;(.*?)&lt;\/c&gt;/g, '<strong>$1</strong>');
    const delay = guide.starts[control as keyof typeof guide.starts] / guide.fps;
    return `<article style="--arrival:${delay}s"><img src="/assets/hud-native/v19/guardian-info_item${index + 1}.png" alt=""><p>${label}</p></article>`;
  });
  return `<div class="modal-body guardian-guide">
    <div class="guardian-cards">${cards.join('')}</div>
    ${button('guardian-continue', html(guide.action), 'guardian-continue', `style="--arrival:${guide.starts.button_continue / guide.fps}s"`)}
  </div>`;
}
