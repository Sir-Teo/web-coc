import controls from '../../reference/hud/collector-boost-19.json' with { type: 'json' };
import {
  collectorBoostCost,
  collectorBoostMs,
  collectorBoostPrompt,
  collectorBoostTexts as texts,
  currentCollectorBoost,
  localBoostEnd,
  reviewCollectorBoost,
  type CollectorBoostReview,
} from '../game/collector-boost';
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
  if (b.upgradeEnd || b.constructing || m.editing || !collectorBoostCost(b)) return '';
  const until = Math.max(
    m.townHallBoostEnd('resources'),
    localBoostEnd(b, m.clock, m.state.boosts?.resources),
  );
  if (until) {
    return `<button class="game-btn" disabled ${face('active')}><span class="boost-label">${html(texts.left)}</span><span class="boost-duration" data-boost-end="${until}">${formatTime((until - m.clock) / 1000)}</span></button>`;
  }
  const all = reviewCollectorBoost(m, b, true);
  return offer('single', b, collectorBoostCost(b)) + (all ? offer('all', b, all.cost) : '');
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
