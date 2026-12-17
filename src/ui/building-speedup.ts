import timer from '../../reference/hud/building-timer-19.json';
import { captureBuildingJob, currentBuildingJob } from '../game/building-job';
import { constructionTime } from '../game/building-timer';
import { BUILDINGS } from '../game/data';
import type { Building, GameModel } from '../game/model';
import { gemFooter } from './gem-offer';
import { html, n, setText } from './menu-controls';

export const finishAction = timer.texts.action;

export function reviewSpeedup(b: Building) {
  const name = BUILDINGS[b.kind].name;
  const prompt = b.constructing
    ? timer.texts.construction
    : b.improving === 'supercharge'
      ? timer.texts.supercharge
      : timer.texts.upgrade;
  return {
    ...captureBuildingJob(b),
    line: prompt.replace('<item>', name),
  };
}
export type SpeedupReview = ReturnType<typeof reviewSpeedup>;

export function speedupQuote(model: GameModel, review: SpeedupReview) {
  const b = review.building;
  const left = (b.upgradeEnd ?? 0) - model.clock;
  const active = currentBuildingJob(model, review);
  const gems = active ? model.finishCost(b) : 0;
  const wallet = model.state.gems;
  return {
    active,
    gems,
    wallet,
    seconds: active ? Math.ceil(left / 1000) : 0,
    enabled: active && wallet >= gems,
  };
}
export type SpeedupQuote = ReturnType<typeof speedupQuote>;

function presentation(review: SpeedupReview, quote: SpeedupQuote) {
  const { active, gems, wallet, seconds, enabled } = quote;
  const missing = gems - wallet;
  return {
    label: active
      ? `Finish ${review.name} for ${n(gems)} ${gems === 1 ? 'gem' : 'gems'}`
      : 'Job unavailable',
    values: {
      time: active ? `${review.job} · ${constructionTime(seconds)}` : review.job,
      line: active ? review.line : 'This job has finished or changed.',
      wallet: n(wallet),
      after: enabled ? n(wallet - gems) : '—',
      price: active ? n(gems) : 'Unavailable',
      note: !active
        ? 'No gems will be charged.'
        : missing > 0
          ? `Need ${n(missing)} more ${missing === 1 ? 'gem' : 'gems'}.`
          : '',
      charge: active ? n(gems) : '—',
    },
  };
}

export function speedupBody(review: SpeedupReview, quote: SpeedupQuote) {
  const { label, values } = presentation(review, quote);
  const value = (k: keyof typeof values) => `<span data-speedup-${k}>${html(values[k])}</span>`;
  return `<div class="offer-body">
    <div class="modal-body">
      <div class="offer-question">
        ${value('time')}${value('line')}
        <div class="offer-wallet">Gems ${value('wallet')} → ${value('after')}</div>
        <div id="offer-status" role="status">${value('note')}</div>
      </div>
      <dl id="offer-details" hidden>
        <dt>Building</dt><dd>${html(review.name)}</dd>
        <dt>Job</dt><dd>${html(review.job)}</dd>
        <dt>Gem cost</dt><dd>${value('charge')}</dd>
      </dl>
    </div>
    ${gemFooter('speedup', 'confirm-finish', label, value('price'), quote.active, !quote.enabled, 'speedup-footer')}
  </div>`;
}

export function patchSpeedup(root: HTMLElement, review: SpeedupReview, quote: SpeedupQuote) {
  const { label, values } = presentation(review, quote);
  for (const [key, value] of Object.entries(values))
    setText(root.querySelector(`[data-speedup-${key}]`), value);
  const buy = root.querySelector<HTMLButtonElement>('[data-speedup-primary]');
  if (!buy) return;
  const focused = document.activeElement === buy;
  if (buy.getAttribute('aria-label') !== label) buy.setAttribute('aria-label', label);
  if (buy.disabled === quote.enabled) buy.disabled = !quote.enabled;
  buy.toggleAttribute('data-priced', quote.active);
  if (focused && buy.disabled)
    root
      .querySelector<HTMLElement>('.speedup-footer [data-action="close"]')
      ?.focus({ preventScroll: true });
}
