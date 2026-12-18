import { ORE_KEYS, ORES, type OreKind } from '../game/equipment';
import {
  convertOre,
  isOre,
  oreExchange,
  prospectorGate,
  prospectorStatus,
  type OreExchange,
} from '../game/prospector';
import { formatTime, type GameModel } from '../game/model';
import { oreImage } from './equipment-art';
import { button, n, setText } from './menu-controls';

export class ProspectorView {
  private from: OreKind = 'shiny';
  private to: OreKind = 'glowy';
  private review?: OreExchange;

  action(m: GameModel, action: string) {
    const [verb, key] = action.split('.');
    const review = this.review;
    this.review = undefined;
    if (verb === 'give' && isOre(key)) {
      if (key === this.to) this.to = this.from;
      this.from = key;
    } else if (verb === 'get' && isOre(key) && key !== this.from) this.to = key;
    else if (verb === 'review') this.review = oreExchange(m, this.from, this.to).quote;
    else if (verb === 'confirm' && review) {
      if (!convertOre(m, review)) m.notify('The exchange changed. Review the amounts again.');
      else {
        m.notify(
          `Converted ${n(review.take)} ${ORES[review.from].name} into ${n(review.give)} ${ORES[review.to].name}.`,
        );
        return true;
      }
    }
    return false;
  }

  card(m: GameModel) {
    const status = prospectorStatus(m);
    const active = status === 'ready' || status === 'resting';
    const { from, to } = this;
    const { quote, cap, output, inputLot, outputLot, room } = oreExchange(m, from, to);
    const choice = (give: boolean) =>
      ORE_KEYS.map((k) => {
        const selected = (give ? from : to) === k;
        return button(
          `prospector:${give ? 'give' : 'get'}.${k}`,
          `${oreImage(k)}<span>${ORES[k].name}${give ? `<b>${n(m.ores[k])}</b>` : ''}</span>`,
          'alchemy-choice' + (selected ? ' on' : ''),
          `aria-pressed="${selected}" ${!give && k === from ? 'disabled' : ''}`,
        );
      }).join('');
    const label =
      status === 'locked'
        ? `Town Hall ${prospectorGate} required`
        : status === 'pass'
          ? 'Convert ore daily with Gold Pass. Season claims are unavailable offline.'
          : status === 'resting'
            ? 'The Prospector is resting.'
            : 'Choose two ores to exchange once per day.';
    if (
      !active ||
      !quote ||
      this.review?.held !== quote.held ||
      this.review.balance !== quote.balance ||
      this.review.season.expiresAt !== quote.season.expiresAt ||
      this.review.season.level !== quote.season.level ||
      this.review.take !== quote.take
    )
      this.review = undefined;
    const r = this.review;
    const summary = (take: number, give: number) =>
      `${n(take)} ${ORES[from].name} → ${n(give)} ${ORES[to].name}`;
    const exchange = r
      ? `<b>Confirm ore exchange</b><p>${summary(r.take, r.give)}</p>
      <small>You’ll have ${n(m.ores[from] - r.take)} ${ORES[from].name} and ${n(m.ores[to] + r.give)} ${ORES[to].name}. The Prospector will rest after this exchange.</small>
      ${button('prospector:confirm', 'Convert Ore')}${button('prospector:cancel', 'Cancel', 'game-btn stone')}`
      : `<b>Give</b><div class="alchemy-row">${choice(true)}</div>
      <b>Receive</b><div class="alchemy-row">${choice(false)}</div>
      <small>Daily maximum<br>${summary(cap, output)}</small>
      ${
        quote
          ? `<strong>${summary(quote.take, quote.give)}</strong>${button('prospector:review', 'Review exchange')}`
          : status === 'ready'
            ? `<small>${room < outputLot ? `Make room for ${n(outputLot)} ${ORES[to].name}.` : `You need at least ${n(inputLot)} ${ORES[from].name}.`}</small>`
            : ''
      }`;
    return `<article class="helper-card prospector ${active ? status : 'locked'}" data-prospector="${status}">
      <header><img class="helper-portrait" src="/assets/hud-native/v19/menu-prospector.png" alt="" loading="lazy">
      <div><h3 tabindex="-1">Prospector</h3><small>${active ? `Level ${m.state.prospector!.level}` : 'Gold Pass'}</small></div>
      <span class="helper-status">${active ? (status === 'ready' ? 'Ready' : 'Resting') : 'Locked'}</span></header>
      <p class="helper-info">${label}</p>
      ${active ? `<small data-prospector-time>${this.time(m)}</small>` : ''}
      <section class="alchemy-form">${exchange}</section></article>`;
  }

  private time(m: GameModel) {
    const { readyAt, expiresAt } = m.state.prospector!;
    const left = (end: number) => formatTime((end - m.clock) / 1000);
    return (
      (readyAt && readyAt > m.clock && readyAt < expiresAt
        ? `Available in ${left(readyAt)} · `
        : '') + `Season ends in ${left(expiresAt)}`
    );
  }

  patch(m: GameModel, card: HTMLElement) {
    const status = prospectorStatus(m);
    if (status !== card.dataset.prospector) {
      this.review = undefined;
      return false;
    }
    if (status === 'ready' || status === 'resting')
      setText(card.querySelector('[data-prospector-time]'), this.time(m));
    return true;
  }
}
