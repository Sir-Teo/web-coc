import { OBSTACLES } from '../game/obstacles';
import timer from '../../reference/hud/building-timer-19.json';
import { captureBuildingJob, currentBuildingJob } from '../game/building-job';
import { constructionTime } from '../game/building-timer';
import { BUILDINGS } from '../game/data';
import type { Building, GameModel } from '../game/model';
import { HERO_SOURCE, PET_DISPLAY, type HeroKind } from '../game/native-hero-data';
import { researchName } from '../game/laboratory';
import { remainingTime } from './project-time';
import { forecastWork, buildingFinishAt, heroFinishAt, laboratoryFinishAt } from '../game/work-forecast';
import { gemFooter } from './gem-offer';
import { html, n, setText } from './menu-controls';

export function finishOffer(name: string, price: number, gems: number, clearing = false) {
  const short = gems < price;
  const reason = short
    ? `Need ${n(price - gems)} more ${price - gems === 1 ? 'gem' : 'gems'}`
    : clearing
      ? 'Finish clearing now'
      : 'Finish this job now';
  const label = `Finish ${clearing ? 'clearing ' : ''}${name} for ${price} ${price === 1 ? 'gem' : 'gems'}`;
  return { price, short, label, reason };
}

export function finishFace(id: number, price: number, short: boolean, countdown?: string) {
  const obstacle = countdown !== undefined;
  return `<span class="finish-caption">${html(timer.texts.action)}</span>
    <span class="finish-price"><i ${obstacle ? 'data-obstacle-finish-price' : `data-finish="${id}"`}>${price}</i></span>
    ${obstacle ? `<small data-obstacle-time="${id}">${html(countdown)}</small>` : ''}
    <small class="context-quote-note" data-finish-note>${short ? 'Need gems' : ''}</small>`;
}

// The timer advances more frequently than the price. Keep the quote local
// to this button so a newly mounted review always receives a fresh update.
const displayed = new WeakMap<HTMLButtonElement, { price: number; missing: number }>();
export function patchFinishOffer(
  button: HTMLButtonElement,
  name: string,
  price: number,
  gems: number,
  clearing = false,
) {
  const missing = Math.max(0, price - gems);
  const previous = displayed.get(button);
  if (previous?.price === price && previous.missing === missing) return;
  displayed.set(button, { price, missing });
  const { short, label, reason } = finishOffer(name, price, gems, clearing);
  if (button.disabled !== short) button.disabled = short;
  const state = short ? 'short' : 'ready';
  if (button.dataset.quoteState !== state) button.dataset.quoteState = state;
  setText(button.querySelector('[data-finish], [data-obstacle-finish-price]'), String(price));
  setText(button.querySelector('[data-finish-note]'), short ? 'Need gems' : '');
  for (const [key, value] of [
    ['aria-label', label],
    ['aria-description', reason],
    ['title', reason],
  ])
    if (button.getAttribute(key) !== value) button.setAttribute(key, value);
}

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
function upgradePrompt(name: string, level: number) {
  return {
    name,
    level,
    job: `Level ${level} → ${level + 1}`,
    line: timer.texts.upgrade.replace('<item>', name),
  };
}

export function reviewHeroSpeedup(m: GameModel, hero: HeroKind) {
  const owner = m.heroProgress(hero);
  if (!owner?.upgradeEnd || owner.upgradeEnd <= m.clock || m.battle) return;
  return {
    ...upgradePrompt(HERO_SOURCE[hero], owner.level),
    hero,
    owner,
    start: owner.upgradeStart,
    end: owner.upgradeEnd,
  };
}

export function reviewPetSpeedup(m: GameModel) {
  const research = m.petProgress.research;
  if (!research || research.end <= m.clock || m.battle) return;
  const pet = research.kind;
  const level = m.petProgress.levels[pet];
  if (level === undefined) return;
  return {
    ...upgradePrompt(PET_DISPLAY[pet], level),
    pet,
    research,
    start: research.start,
    end: research.end,
  };
}

export function reviewResearchSpeedup(m: GameModel) {
  const lab = m.state.research;
  if (!lab || lab.end <= m.clock || m.battle) return;
  const kind = lab.kind;
  return { ...upgradePrompt(researchName(kind), m.researchLevel(kind)), lab, kind, end: lab.end };
}

export function reviewObstacleSpeedup(m: GameModel, id: number) {
  const obstacle = m.selectedObstacle;
  if (!obstacle || obstacle.id !== id || !obstacle.removeEnd || obstacle.removeEnd <= m.clock)
    return;
  const { kind, removeStart: start, removeEnd: end } = obstacle;
  const { name } = OBSTACLES[kind];
  return {
    obstacle,
    id,
    kind,
    name,
    start,
    end,
    editing: m.editing,
    job: 'Removal time',
    line: `Do you want to finish clearing ${name}?`,
  };
}

export type SpeedupReview = NonNullable<
  ReturnType<
    | typeof reviewSpeedup
    | typeof reviewHeroSpeedup
    | typeof reviewPetSpeedup
    | typeof reviewResearchSpeedup
    | typeof reviewObstacleSpeedup
  >
>;

// Pet Potions reduce only the deadline. Builder boosts move both hero endpoints.
// Never let a new job inherit approval just because its icon or price matches.
function currentEnd(m: GameModel, review: SpeedupReview) {
  if (m.battle) return;
  if ('obstacle' in review) {
    const o = m.selectedObstacle;
    if (
      o === review.obstacle &&
      o.id === review.id &&
      o.kind === review.kind &&
      m.editing === review.editing &&
      o.removeStart === review.start &&
      o.removeEnd === review.end
    )
      return o.removeEnd;
    return;
  }
  if (m.editing) return;
  if ('building' in review)
    return currentBuildingJob(m, review) ? review.building.upgradeEnd : undefined;
  if ('lab' in review) {
    const r = m.state.research;
    if (
      r === review.lab &&
      r.kind === review.kind &&
      m.researchLevel(r.kind) === review.level &&
      r.end <= review.end
    )
      return r.end;
    return;
  }
  if ('pet' in review) {
    const r = m.petProgress.research;
    if (
      r === review.research &&
      r.kind === review.pet &&
      r.start === review.start &&
      m.petProgress.levels[review.pet] === review.level &&
      r.end <= review.end
    )
      return r.end;
    return;
  }
  const h = m.heroProgress(review.hero);
  if (h !== review.owner || h.level !== review.level || !h.upgradeEnd || h.upgradeEnd > review.end)
    return;
  if (
    review.start === undefined
      ? h.upgradeStart === undefined && h.upgradeEnd === review.end
      : h.upgradeStart !== undefined && h.upgradeEnd - h.upgradeStart === review.end - review.start
  )
    return h.upgradeEnd;
}

export function speedupQuote(model: GameModel, review: SpeedupReview) {
  const end = currentEnd(model, review) ?? 0;
  const active = end > model.clock;
  // The price uses outstanding work. The countdown shows elapsed time to completion.
  const gems = active ? model.finishCost({ upgradeEnd: end }) : 0;
  let finish = end;
  if (active && 'building' in review) finish = buildingFinishAt(model, review.building);
  if (active && 'lab' in review) finish = laboratoryFinishAt(model);
  if (active && 'pet' in review) finish = forecastWork(model, 'pets', end).end;
  if (active && 'hero' in review) finish = heroFinishAt(model, review.hero, end);
  const left = finish - model.clock;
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
      ? `Finish ${'obstacle' in review ? 'clearing ' : ''}${review.name} for ${n(gems)} ${gems === 1 ? 'gem' : 'gems'}`
      : 'Job unavailable',
    values: {
      time: active
        ? `${review.job} · ${'lab' in review || 'obstacle' in review ? remainingTime(seconds) : constructionTime(seconds)}`
        : review.job,
      line: active ? review.line : 'This job has finished or changed.',
      wallet: n(wallet),
      after: enabled ? n(wallet - gems) : '—',
      price: active ? n(gems) : 'Unavailable',
      note: !active
        ? 'No gems will be charged.'
        : missing > 0
          ? `Need ${n(missing)} more ${missing === 1 ? 'gem' : 'gems'}.`
          : 'obstacle' in review && OBSTACLES[review.kind].loot === 'gems'
            ? 'Balance shown before clearing rewards.'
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
        <dt>${'hero' in review ? 'Hero' : 'pet' in review ? 'Pet' : 'lab' in review ? 'Research' : 'obstacle' in review ? 'Obstacle' : 'Building'}</dt><dd>${html(review.name)}</dd>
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
