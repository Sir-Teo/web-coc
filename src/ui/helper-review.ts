import { labels } from '../../reference/hud/helper-prompts-19.json';
import {
  helperName,
  helperReady,
  helperWorking,
  type ConvertResource,
  type HelperTarget,
  type HelperKind,
} from '../game/helpers';
import { formatTime, type GameModel } from '../game/model';
import {
  conversionQuote,
  conversionResourceName,
  helperSessionPreview,
  helperTargetDetail,
} from './helper-hut';
import { button, html, n, setText } from './menu-controls';
import { resource } from './icons';

type Job = ReturnType<GameModel['helperJobs']>[number];
function owner(m: GameModel, t: HelperTarget) {
  if ('building' in t) return m.state.buildings.find((b) => b.id === t.building);
  if ('hero' in t) return m.heroProgress(t.hero);
  return m.state.research;
}
function same(a: HelperTarget, b: HelperTarget) {
  if (a.level !== b.level) return false;
  if ('building' in a) return 'building' in b && a.building === b.building;
  if ('hero' in a) return 'hero' in b && a.hero === b.hero;
  return 'research' in b && a.research === b.research;
}

export function reviewAssignment(m: GameModel, kind: HelperKind, job: Job, repeat: boolean) {
  const h = m.helper(kind);
  if (!h || h.job || !helperReady(h, m.clock) || kind === 'alchemist') return;
  return {
    action: 'assign' as const,
    kind,
    job,
    repeat,
    level: h.level,
    owner: owner(m, job.target),
    detail: helperTargetDetail(m, job.target),
  };
}
export function reviewStop(m: GameModel, kind: HelperKind) {
  const h = m.helper(kind);
  if (!h?.job?.repeat) return;
  const assignment = h.job;
  const job = m.helperJobs(kind).find((j) => same(j.target, assignment.target));
  if (!job) return;
  return {
    action: 'stop' as const,
    kind,
    assignment,
    owner: owner(m, job.target),
    job,
    detail: helperTargetDetail(m, job.target),
  };
}
export function reviewConversion(
  m: GameModel,
  from: ConvertResource,
  to: ConvertResource,
  amount: number | null,
) {
  const h = m.helper('alchemist');
  if (!h || !helperReady(h, m.clock)) return;
  const quote = conversionQuote(m, from, to, amount);
  if (!quote.take) return;
  return {
    action: 'convert' as const,
    kind: 'alchemist' as const,
    level: h.level,
    from,
    to,
    quote,
  };
}
export type HelperReview = NonNullable<
  ReturnType<typeof reviewAssignment | typeof reviewStop | typeof reviewConversion>
>;

// Time may advance while the player reads the prompt. Never transfer the
// approval to a replacement job or accept a different storage loss.
export function helperReviewCurrent(m: GameModel, r: HelperReview) {
  if (m.battle || m.editing || !m.helperHut) return false;
  const h = m.helper(r.kind);
  if (!h) return false;
  if (r.action === 'stop') {
    if (h.job !== r.assignment || !h.job.repeat || !same(h.job.target, r.job.target)) return false;
  } else if (h.level !== r.level || h.job || !helperReady(h, m.clock)) return false;
  if (r.action === 'convert') {
    const q = conversionQuote(m, r.from, r.to, r.quote.take);
    return q.take === r.quote.take && q.out === r.quote.out && q.kept === r.quote.kept;
  }
  const t = r.job.target;
  const current = owner(m, t);
  if (!current || current !== r.owner) return false;
  const end = 'end' in current ? current.end : current.upgradeEnd;
  if (!end || end <= m.clock || end > r.job.end) return false;
  if ('research' in t)
    return m.state.research?.kind === t.research && m.researchLevel(t.research) === t.level;
  return 'level' in current && current.level === t.level && helperTargetDetail(m, t) === r.detail;
}

export function applyHelperReview(m: GameModel, r: HelperReview) {
  if (!helperReviewCurrent(m, r)) return false;
  if (r.action === 'stop') return m.stopHelperRepeat(r.kind);
  if (r.action === 'assign') return m.assignHelper(r.kind, r.job.target, r.repeat);
  return m.convertResources(r.from, r.to, r.quote.take);
}

export function helperDialog(r: HelperReview) {
  let content: string;
  if (r.action === 'convert') {
    const { take, kept, lost } = r.quote;
    const side = (kind: ConvertResource, value: number) =>
      `<div>${resource(kind)}<b>${n(value)}</b><span>${conversionResourceName(kind)}</span></div>`;
    content = `<b>Convert resources?</b><div class="helper-exchange">${side(r.from, take)}${side(r.to, kept)}</div>
      <p ${lost ? 'class="helper-loss"' : ''}>${lost ? `${n(lost)} ${conversionResourceName(r.to)} will be lost to the storage limit.` : 'The Alchemist will rest after this conversion.'}</p>`;
  } else if (r.action === 'stop') {
    const [question, info] = labels.question
      .replaceAll('<villager>', helperName(r.kind))
      .replace('<building>', r.job.name)
      .split('\n');
    content = `<p>${html(question)}</p><small>${html(r.detail)}</small><p data-stop-effect></p><small>${html(info)}</small>`;
  } else {
    content = `<div><b>${html(r.job.name)}</b><br><small>${html(r.detail)}</small></div>
      <p data-session-estimate></p>
      ${button('helper-review-repeat', html(labels.repeat), 'helper-check', `aria-pressed="${r.repeat}"`)}`;
  }
  const confirm = button('confirm-helper', html(labels.confirm), 'helper-confirm', 'disabled');
  return {
    title: labels[r.action === 'assign' ? r.kind : r.action],
    confirm,
    body: `<div class="modal-body helper-review" data-review="${r.action}">${content}<p role="status" hidden></p>${confirm}</div>`,
  };
}

export function updateHelperDialog(root: HTMLElement, m: GameModel, r: HelperReview) {
  const control = root.querySelector<HTMLButtonElement>('.helper-confirm');
  if (!control) return;
  const valid = helperReviewCurrent(m, r);
  if (control.disabled === valid) control.disabled = !valid;
  const warning = root.querySelector<HTMLElement>('.helper-review [role=status]')!;
  if (warning.hidden !== valid) warning.hidden = valid;
  if (!valid) {
    setText(warning, 'The job or available storage changed. Close and review again.');
    return;
  }
  if (r.action === 'assign') {
    const o = r.owner!;
    const end = 'end' in o ? o.end : o.upgradeEnd!;
    const p = helperSessionPreview(m, r.kind, { target: r.job.target, end });
    setText(
      root.querySelector('[data-session-estimate]'),
      `${formatTime(p.elapsed)} of work · ${formatTime(p.saved)} helper progress`,
    );
  } else if (r.action === 'stop') {
    setText(
      root.querySelector('[data-stop-effect]'),
      helperWorking(r.kind, m.helper(r.kind))
        ? 'Today’s work will continue.'
        : 'The helper will stay at rest.',
    );
  }
}
