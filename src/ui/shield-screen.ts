import { MAGIC_SHIELD, SHIELD_HOUR, shieldTime, type MagicShield, type ShieldOffer } from '../game/magic-shield';

const { labels } = MAGIC_SHIELD;
const gem = '<img src="/assets/hud-native/shop-gems.webp" alt="gems" draggable="false">';

export function homeShield() {
  return `<div class="home-shield-art" data-shield-status>
    <button data-action="shield-info" aria-label="Magic Shield information"><b data-shield-timer></b></button>
    <button data-action="shield-shop" aria-label="Open Shield Shop"></button></div>`;
}

export function shieldScreen() {
  const cards = MAGIC_SHIELD.instructions.map((rule, i) =>
    `<li class="shield-item shield-item-${i + 1}"><p>${rule}</p></li>`).join('');
  return `<div class="modal-backdrop shield-backdrop"><div class="shield-shade" aria-hidden="true"></div><section class="shield-screen" role="dialog" aria-modal="true" aria-labelledby="shield-title">
    <header class="shield-heading"><h2 id="shield-title" tabindex="-1">${labels.title}</h2>
    <div class="shield-status" data-shield-status>
      <span class="shield-inactive">${labels.inactive}</span>
      <span class="shield-active"><span data-shield-level></span><b data-shield-timer></b></span>
      <span class="shield-shop-wait">${labels.cooldown}<b></b></span>
      <button class="shield-buy" data-action="shield-shop">${labels.buy}</button>
      <button class="shield-remove" data-action="shield-remove">${labels.remove}</button>
    </div></header><ol>${cards}</ol>
    <button class="shield-continue" data-action="close">${labels.next}</button></section></div>`;
}

/** Five authored frames. The backdrop disappears on the second frame while the cards fade. */
export async function playShieldExit(view: HTMLElement) {
  const layers = { title: '.shield-heading', info_item1: '.shield-item-1', info_item2: '.shield-item-2',
    info_item3: '.shield-item-3', button_continue: '.shield-continue', bg: '.shield-shade' } as const;
  const clips = Object.entries(layers).map(([key, selector]) => {
    const alphas = MAGIC_SHIELD.exitAlpha[key as keyof typeof layers];
    return view.querySelector(selector)!.animate(alphas.map(opacity => ({ opacity })), {
      duration: (alphas.length - 1) * 1000 / MAGIC_SHIELD.fps,
      easing: 'linear', fill: 'forwards',
    }).finished;
  });
  await Promise.allSettled(clips);
}

export function shieldShopCards() {
  return MAGIC_SHIELD.offers.map(offer => `<article class="shield-shop-card" data-shield-hours="${offer.hours}">
    <h3>${offer.name}</h3><button class="shield-shop-info" data-action="shield-detail:${offer.hours}" aria-label="About ${offer.name}"></button>
    <img class="shield-shop-icon" src="/assets/shields/shop-shield.webp" alt="" draggable="false"><b class="shield-duration">${shieldTime(offer.hours * SHIELD_HOUR)}</b>
    <span class="shield-cooldown">Cooldown:<b>${shieldTime(offer.cooldown * 1000)}</b></span>
    <button class="shield-price" data-action="shield-buy:${offer.hours}" aria-label="Buy ${offer.name} for ${offer.gems} gems"><span>${offer.gems} ${gem}</span><b></b></button></article>`);
}

export function shieldPrompt(mode: 'buy' | 'remove' | 'detail', offer?: ShieldOffer) {
  const title = mode === 'remove' ? labels.confirmRemove : mode === 'buy' ? labels.confirmBuy : offer!.name;
  const message = mode === 'remove' ? labels.removeText : mode === 'buy'
    ? labels.buyText.replace('<name>', offer!.name) : offer!.info;
  const confirm = mode === 'buy' ? `<button class="game-btn green" data-action="shield-buy-confirm">${offer!.gems} ${gem}</button>`
    : mode === 'remove' ? `<button class="game-btn red" data-action="shield-remove-confirm">${labels.remove}</button>` : '';
  return `<div class="modal-backdrop"><section class="modal small-modal shield-prompt" role="dialog" aria-modal="true" aria-labelledby="shield-prompt-title">
    <header class="modal-header"><h2 id="shield-prompt-title">${title}</h2></header><div class="modal-body"><p>${message}</p>
    <div class="confirm-actions"><button class="game-btn stone" data-action="close">${mode === 'detail' ? 'Close' : 'Cancel'}</button>${confirm}</div></div></section></div>`;
}

export function updateShieldStatus(el: HTMLElement, shield: MagicShield | undefined, now: number) {
  const remaining = (shield?.until ?? 0) - now;
  const active = remaining > 0;
  if (el.dataset.active !== String(active)) el.dataset.active = String(active);
  const timer = el.querySelector('[data-shield-timer]');
  const text = active ? shieldTime(remaining) : labels.none;
  if (timer && timer.textContent !== text) timer.textContent = text;
  const level = el.querySelector('[data-shield-level]');
  if (level) {
    const warning = active && remaining <= MAGIC_SHIELD.lowSeconds * 1000;
    const label = warning ? labels.low : labels.active;
    if (level.textContent !== label) level.textContent = label;
    const ready = Math.min(...MAGIC_SHIELD.offers.map(o => shield?.cooldowns?.[o.hours] ?? 0));
    const cooling = !active && ready > now;
    if (el.dataset.cooling !== String(cooling)) el.dataset.cooling = String(cooling);
    const wait = el.querySelector('.shield-shop-wait b');
    const duration = cooling ? shieldTime(ready - now) : '';
    if (wait && wait.textContent !== duration) wait.textContent = duration;
  }
  const button = el.querySelector('[data-action="shield-info"]');
  const description = labels.title + ', ' + text;
  if (button && button.getAttribute('aria-label') !== description) button.setAttribute('aria-label', description);
}

export function updateShieldOffer(card: HTMLElement, shield: MagicShield | undefined, now: number) {
  const hours = card.dataset.shieldHours!;
  const remaining = (shield?.cooldowns?.[hours] ?? 0) - now;
  const price = card.querySelector<HTMLButtonElement>('.shield-price')!;
  if (price.disabled !== (remaining > 0)) price.disabled = remaining > 0;
  const timer = price.querySelector('b')!;
  const text = remaining > 0 ? shieldTime(remaining) : '';
  if (timer.textContent !== text) timer.textContent = text;
  if (remaining > 0) {
    const description = `${labels.cooling} ${text}`;
    if (price.getAttribute('aria-label') !== description) price.setAttribute('aria-label', description);
  }
  else if (price.getAttribute('aria-label')?.startsWith(labels.cooling)) {
    const offer = MAGIC_SHIELD.offers.find(o => o.hours === Number(hours))!;
    price.setAttribute('aria-label', `Buy ${offer.name} for ${offer.gems} gems`);
  }
}
