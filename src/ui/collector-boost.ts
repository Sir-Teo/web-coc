import controls from '../../reference/hud/collector-boost-19.json' with { type: 'json' };
import {
  collectorBoostCost,
  collectorBoostMs,
  collectorBoostPrompt,
  collectorStatus,
  collectorBoostTexts as texts,
  currentCollectorBoost,
  localBoostEnd,
  reviewCollectorBoost,
  type CollectorBoostReview,
} from '../game/collector-boost';
import { isCollector } from '../game/collector-production';
import { formatTime, type Building, type GameModel } from '../game/model';
import { button, html, n, setText } from './menu-controls';

const duration = formatTime(collectorBoostMs / 1000);

function face(key: 'single' | 'all' | 'active') {
  const assets = controls.assets;
  return `data-collector-boost="${key}" style="--standard:url('/${assets[key].path}');--phone:url('/${assets[`${key}-phone`].path}')"`;
}

function offer(key: 'single' | 'all', b: Building, cost: number) {
  const label = key === 'single' ? texts.boost : texts.all;
  return button(
    `collector-boost-${key}:${b.id}`,
    `<span class="boost-cost">${n(cost)}</span><span class="boost-duration">${duration}</span><span class="boost-label">${html(label)}</span>`,
    'game-btn',
    `${face(key)} aria-label="${html(label)} for ${n(cost)} Gems, ${duration}"`,
  );
}

export function collectorBoostActions(m: GameModel, b: Building) {
  if (b.upgradeEnd || b.constructing || m.editing || !isCollector(b.kind)) return '';
  const until = Math.max(
    m.townHallBoostEnd('resources'),
    localBoostEnd(b, m.clock, m.state.boosts?.resources),
  );
  if (until) {
    return `<button class="game-btn" disabled ${face('active')}><span class="boost-label">${html(texts.left)}</span><span class="boost-duration" data-boost-end="${until}">${formatTime(Math.ceil((until - m.clock) / 1000))}</span></button>`;
  }
  const cost = collectorBoostCost(b);
  if (!cost) return '';
  const all = reviewCollectorBoost(m, b, true);
  return offer('single', b, cost) + (all ? offer('all', b, all.cost) : '');
}

export function collectorBoostDialog(review: CollectorBoostReview) {
  const prompt = collectorBoostPrompt(review, duration);
  return `<div class="collector-boost-review">
    <p>${html(prompt)}</p>
    <div role="status" id="boost-issue" data-boost-issue></div>
    ${button(
      'confirm-collector-boost',
      n(review.cost),
      'boost-pay',
      `aria-label="Spend ${n(review.cost)} Gems" aria-describedby="boost-issue"`,
    )}
  </div>`;
}

export function updateCollectorBoost(
  root: HTMLElement,
  m: GameModel,
  review: CollectorBoostReview,
) {
  const pay = root.querySelector<HTMLButtonElement>('.boost-pay');
  if (!pay) return;
  const issue =
    m.selected !== review.source.id || !currentCollectorBoost(m, review)
      ? 'The producers changed. Close and review the boost again.'
      : m.state.gems < review.cost
        ? `Need ${n(review.cost - m.state.gems)} more Gems.`
        : '';
  if (pay.disabled !== !!issue) pay.disabled = !!issue;
  setText(root.querySelector('[data-boost-issue]'), issue);
}

function readings(m: GameModel, b: Building) {
  const { rate, capacity, stored, until, state } = collectorStatus(m, b)!;
  const condition = state === 'paused' ? 'Production paused' : state === 'full' ? 'Full' : '';
  const left = until ? texts.left + ' ' + formatTime(Math.ceil((until - m.clock) / 1000)) : '';
  return {
    rate: texts.rate.replace('<number>', n(rate)),
    amount: texts.capacity.replace('<number>', n(stored) + ' / ' + n(capacity)),
    note: [condition, left].filter(Boolean).join(' · '),
    percent: Math.min(100, Math.floor((100 * stored) / capacity)),
  };
}

export function collectorDetails(m: GameModel, b: Building) {
  if (!isCollector(b.kind)) return '';
  const { rate, amount, note, percent } = readings(m, b);
  return `<div class="collector-details" data-collector-details>
    <strong data-collector-rate>${html(rate)}</strong>
    <span data-collector-amount>${html(amount)}</span>
    <progress aria-label="Collector fullness" max="100" value="${percent}"></progress>
    <b data-collector-note>${html(note)}</b>
  </div>`;
}

export function updateCollectorDetails(root: HTMLElement, m: GameModel, b: Building) {
  if (!isCollector(b.kind)) return;
  const panel = root.querySelector('[data-collector-details]');
  if (!panel) return;
  const { rate, amount, note, percent } = readings(m, b);
  setText(panel.querySelector('[data-collector-rate]'), rate);
  setText(panel.querySelector('[data-collector-amount]'), amount);
  setText(panel.querySelector('[data-collector-note]'), note);
  const bar = panel.querySelector('progress');
  if (bar && bar.value !== percent) bar.value = percent;
}
