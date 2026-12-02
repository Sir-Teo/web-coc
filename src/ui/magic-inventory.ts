import source from '../../reference/hud/magic-inventory.json';
import { labels as jobs } from '../../reference/hud/resource-jobs.json';
import { MAGIC_ITEMS, MAGIC_ITEM_KINDS } from '../game/magic-items';
import { isSpellKind, SPELLS, TROOPS } from '../game/data';
import { GUARDIAN_KINDS, GUARDIAN_NAMES } from '../game/native-guardians';
import { isCollector } from '../game/collector-production';
import { HERO_KINDS, HERO_SOURCE, PET_DISPLAY } from '../game/native-hero-data';
import { buildingJobName, formatTime, type BookTarget, type GameModel } from '../game/model';
import { html } from './html';
import './magic-inventory.css';

const words = source.text;
const frame = (key: keyof typeof source.frames) => `style="background-image:url('/${source.frames[key].path}')"`;
const close = '<button class="mi-close" data-action="close" aria-label="Close dialog"></button>';
function itemImage(kind: string) {
  const face = MAGIC_ITEMS[kind].icon;
  return face ? `<img src="/${face.path}" alt="" draggable="false">` : `<span>${html(MAGIC_ITEMS[kind].name)}</span>`;
}

export interface InventoryReview {
  key: string;
  title: string;
  text: string;
  target?: BookTarget;
  researchJob?: GameModel['state']['research'];
}

/** Bind a Book to the job that was reviewed, even if another job starts before confirmation. */
function bookOffers(m: GameModel, kind: string) {
  const offers: InventoryReview[] = [];
  const add = (target: BookTarget, key: string, name: string, construction = false) => {
    if (!m.booksFor(target).includes(kind)) return;
    const text = (construction ? jobs.bookConstruct : jobs.bookUpgrade).replace('<item>', name).replace('<booster>', MAGIC_ITEMS[kind].name);
    offers.push({ key, target, title: name, text, researchJob: 'research' in target ? m.state.research : undefined });
  };
  for (const b of m.buildings) {
    if (b.upgradeEnd) add({ building: b.id }, `b-${b.id}-${b.level}-${b.upgradeStart ?? 0}`, buildingJobName(b), !!b.constructing);
  }
  for (const guardian of GUARDIAN_KINDS) {
    const g = m.state.guardians?.[guardian];
    if (g?.upgradeEnd) add({ guardian }, `g-${guardian}-${g.revision}`, GUARDIAN_NAMES[guardian]);
  }
  const r = m.state.research;
  if (r) add({ research: true }, `r-${r.kind}-${m.researchLevel(r.kind)}`, isSpellKind(r.kind) ? SPELLS[r.kind].name : TROOPS[r.kind].name);
  for (const hero of HERO_KINDS) {
    const h = m.heroProgress(hero);
    if (h?.upgradeEnd) add({ hero }, `h-${hero}-${h.level}-${h.upgradeStart ?? 0}`, HERO_SOURCE[hero]);
  }
  const p = m.state.pets?.research;
  if (p) add({ pet: true }, `p-${p.kind}-${p.start}`, PET_DISPLAY[p.kind]);
  return offers;
}

export function useOffers(m: GameModel, kind: string): InventoryReview[] {
  const item = MAGIC_ITEMS[kind];
  if (!item || !m.magicItemCount(kind) || m.battle) return [];
  const e = item.effect;
  if ('finish' in e) return bookOffers(m, kind);
  if ('fill' in e) {
    const amount = Math.floor(m.resourceCap(e.fill) - m.state[e.fill]);
    if (amount <= 0) return [];
    const text = words.fill.replace('<booster>', item.name).replace('<num>', amount.toLocaleString('en-US'))
      .replace('<res>', { gold: 'Gold', dark: 'Dark Elixir', elixir: 'Elixir' }[e.fill]);
    return [{ key: `fill-${amount}`, title: words.fillTitle, text }];
  }
  const review = boostReview(m, kind);
  return review ? [review] : [];
}

function boostReview(m: GameModel, kind: string): InventoryReview | undefined {
  const item = MAGIC_ITEMS[kind], e = item.effect;
  if (!('boost' in e)) return;
  const prompts = {
    builders: [words.buildersTitle, words.builders], laboratory: [words.researchTitle, words.research],
    pets: [words.petsTitle, words.pets], heroes: [words.heroTitle, words.hero],
    army: [words.armyTitle, words.army], resources: [item.name, words.resources],
  };
  const [title, prompt] = prompts[e.boost];
  const text = prompt.replace('<booster>', item.name).replace('<time>', formatTime(e.seconds))
    .replace('<multiplier>', String(e.multiplier ?? 1))
    .replace('<number>', String(m.buildings.filter(b => isCollector(b.kind) && b.level > 0).length));
  return { key: 'boost', title, text };
}

function reviewWindow(review: InventoryReview, body: string, action: string, allowed: boolean) {
  const sale = review.key === 'sell', choose = review.key === 'choose';
  return `<section class="mi-review${sale ? ' mi-sale' : ''}${choose ? ' mi-choose' : ''}" ${frame(sale ? 'sale-review' : choose ? 'job-choice' : 'use-review')} role="dialog" aria-modal="true" aria-labelledby="mi-review-title">
      <h2 id="mi-review-title">${html(review.title)}</h2>${close}${body}
      <button class="mi-cancel" data-action="close">${words.cancel}</button>
      <button class="mi-confirm" data-action="${action}" ${allowed ? '' : 'disabled'}>${words.okay}</button></section>`;
}

export function scoutingHeroBoostDialog(m: GameModel) {
  const review = boostReview(m, 'hero-potion')!;
  const body = `<p class="mi-question">${html(review.text)}</p>`;
  return `<div class="modal-backdrop mi-backdrop">${reviewWindow(review, body, 'scout-hero-confirm', true)}</div>`;
}

function useLocation(kind: string) {
  const e = MAGIC_ITEMS[kind].effect;
  if ('upgrade' in e) return e.upgrade.includes('building') ? 'Use it from a building’s card.'
    : e.upgrade.includes('hero') ? 'Use it in the Hero Hall or Pet House.' : 'Use it in the Laboratory.';
  if ('ring' in e) return 'Use it from a wall’s card.';
  if ('shovel' in e) return 'Use it from an obstacle’s card.';
  if ('super' in e) return 'Use it on a Super Troop in the army.';
  if ('finish' in e) return 'Nothing it can finish is upgrading.';
  return '';
}

export function magicInventory(m: GameModel, selected?: string, review?: InventoryReview) {
  const kinds = MAGIC_ITEM_KINDS.filter(k => MAGIC_ITEMS[k].icon || m.magicItemCount(k))
    .sort((a, b) => Number(!m.magicItemCount(a)) - Number(!m.magicItemCount(b)));
  const grid = kinds.map(k => {
    const d = MAGIC_ITEMS[k], qty = m.magicItemCount(k);
    return `<button class="mi-slot" data-item="${k}" data-action="mi-select:${k}" aria-label="${html(d.name)}, ${qty} of ${d.max}" data-empty="${!qty}">
      <span class="mi-cushion" ${frame('pouch')}></span>${itemImage(k)}<b>${qty}/${d.max}</b></button>`;
  }).join('');
  const base = `<section class="mi-window magic-items-body" ${frame('inventory')} ${selected ? 'inert aria-hidden="true"' : 'role="dialog" aria-modal="true" aria-labelledby="mi-title"'}>
    <h2 id="mi-title">${words.title}</h2>${close}<div class="mi-bed" ${frame('tray')}><div class="mi-scroll" aria-label="Magic Items inventory">
    <div class="mi-grid">${grid}</div><button class="mi-deals" data-action="trader">Weekly Deals</button></div></div><p class="mi-caption">${html(words.description)}</p></section>`;
  if (!selected) return `<div class="modal-backdrop mi-backdrop">${base}</div>`;
  const d = MAGIC_ITEMS[selected], qty = m.magicItemCount(selected), e = d.effect;
  const offers = useOffers(m, selected);
  const sell = !!qty && !!d.gemValue;
  const note = !qty ? words.empty : !offers.length ? useLocation(selected) : '';
  const end = 'boost' in e && m.boostLeft(e.boost) ? m.state.boosts?.[e.boost]?.end : undefined;
  const detail = `<section class="mi-detail" ${frame('detail')} role="dialog" aria-modal="true" aria-labelledby="mi-detail-title">
    <h2 id="mi-detail-title">${html(d.name)}</h2>${close}<div class="mi-feature">${itemImage(selected)}</div><b class="mi-amount">${qty}/${d.max}</b>
    <div class="mi-copy"><p>${html(d.description)}</p>${note ? `<p class="mi-note">${html(note)}</p>` : ''}
    ${end ? `<p><b data-boost-end="${end}">${formatTime((end - m.clock) / 1000)}</b> left</p>` : ''}</div>
    <button class="mi-sell" ${frame('sell')} data-action="mi-sell:${selected}" ${sell ? '' : 'disabled'}>${words.sell}</button>
    <button class="mi-use" ${frame('use')} data-action="mi-use:${selected}" ${offers.length ? '' : 'disabled'}>${words.use}</button></section>`;
  let front = detail;
  if (review) {
    const sale = review.key === 'sell', choose = review.key === 'choose', allowed = sale ? sell : offers.some(o => o.key === review.key && o.researchJob === review.researchJob);
    const body = sale ? `<div class="mi-sale-item">${itemImage(selected)}</div><b class="mi-gems" aria-label="${d.gemValue} gems">${d.gemValue}</b>`
      : choose ? `<div class="mi-choices">${offers.map(o => `<button data-action="mi-job:${o.key}">${html(o.title)}</button>`).join('')}</div>`
      : `<p class="mi-question">${html(review.text)}</p>`;
    front = reviewWindow(review, body, `mi-confirm:${selected}`, allowed);
  }
  return `<div class="modal-backdrop mi-backdrop">${base}<div class="mi-shade">${front}</div></div>`;
}
