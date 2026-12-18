import collection from '../../reference/hud/collection-19.json';
import { GEM_TEXTS } from '../game/gem-costs';
import { currencyImage } from './icons';
import { button, html, n, setText } from './menu-controls';
import { shortfallNumber, type shortfallReviewView } from './shortfall-review';
import type { treasureReviewView } from './treasure-review';

type Pack = ReturnType<typeof treasureReviewView>;
type View = NonNullable<ReturnType<typeof shortfallReviewView>>;

export function gemOfferTitle(view: View | null) {
  if (!view) return 'Resource offer';
  if (view.issue) return 'Resource offer unavailable';
  if (!view.offer.missing) return 'Resources ready';
  return GEM_TEXTS.header.replace('<resource>', view.name);
}

function shortfallTerms(view: View) {
  const { offer, reviewed, issue, name, state, canReview } = view;
  const quote = ({ missing, gems }: Pick<View['offer'], 'missing' | 'gems'>) =>
    `${shortfallNumber(missing)} ${name} for ${n(gems)} ${gems === 1 ? 'gem' : 'gems'}`;
  const note = issue
    ? `${issue} No gems will be charged.`
    : state === 'gems'
      ? `${GEM_TEXTS.notEnoughGems} · Need ${n(view.missingGems)} more ${view.missingGems === 1 ? 'gem' : 'gems'}.`
      : canReview
        ? 'Accept the new quote before continuing.'
        : '';
  const action = issue ? 'shortfall-return' : canReview ? 'shortfall-review' : 'shortfall-buy';
  const label = issue
    ? 'Return to review'
    : canReview
      ? 'Accept updated quote'
      : !offer.missing
        ? 'Continue · no gems'
        : `Buy ${quote(offer)}`;
  const priced = action === 'shortfall-buy' && offer.missing > 0;
  return {
    action,
    label,
    priced,
    disabled: state === 'gems',
    values: {
      subject: view.subject,
      line: offer.missing
        ? GEM_TEXTS.text
            .replace('<count>', shortfallNumber(offer.missing))
            .replace('<resource>', name)
        : `You have enough ${name} now.`,
      wallet: n(view.wallet),
      after: view.afterGems < 0 || issue ? '—' : n(view.afterGems),
      cost: shortfallNumber(offer.cost),
      held: shortfallNumber(view.held),
      capacity: shortfallNumber(view.capacity),
      missing: shortfallNumber(offer.missing),
      charge: n(offer.gems),
      change:
        view.changed && !issue
          ? `Previously reviewed: ${quote(reviewed)}. Current quote: ${quote(offer)}.`
          : '',
      note,
      price: priced ? n(offer.gems) : label,
    },
  };
}

function packNote(view: Pack) {
  if (view.state === 'battle') return 'Return home to buy resources.';
  if (view.state === 'storage') {
    if (!view.capacity) return `Build storage for ${view.name} first.`;
    if (view.stored >= view.capacity) return 'Your storages are full.';
    if (!view.room) return 'Less than one whole unit of room remains.';
    return `This pack needs room for ${n(view.wanted)} ${view.name}. Only ${n(view.room)} fit.`;
  }
  return view.missingGems
    ? `${GEM_TEXTS.notEnoughGems} · Need ${n(view.missingGems)} more ${view.missingGems === 1 ? 'gem' : 'gems'}.`
    : '';
}

function packTerms(view: Pack) {
  const { name, quote, reviewed } = view;
  const price = ({ amount, gems }: Pick<Pack['reviewed'], 'amount' | 'gems'>) =>
    `${n(amount)} ${name} for ${n(gems)} ${gems === 1 ? 'gem' : 'gems'}`;
  return {
    action: 'treasure-buy',
    label: quote.amount ? `Buy ${price(quote)}` : 'Purchase unavailable',
    disabled: !view.canBuy,
    priced: !!quote.amount,
    values: {
      line: view.fillInstead
        ? collection.partialPurchase.replaceAll('<item>', name).replace('<num>', n(quote.amount))
        : quote.amount
          ? GEM_TEXTS.packText.replace('<count>', n(quote.amount)).replace('<resource>', name)
          : GEM_TEXTS.packLocked,
      wallet: n(view.wallet),
      'after-gems': quote.amount && view.afterGems >= 0 ? n(view.afterGems) : '—',
      stored: shortfallNumber(view.stored),
      capacity: n(view.capacity),
      room: n(view.room),
      amount: n(quote.amount),
      after: quote.amount ? shortfallNumber(view.afterStored) : '—',
      change: view.changed
        ? `Previously reviewed: ${price(reviewed)}. ${quote.amount ? `Current quote: ${price(quote)}.` : 'The pack no longer fits.'}`
        : '',
      note: packNote(view),
      price: quote.amount ? n(quote.gems) : 'Unavailable',
    },
  };
}

function packReview() {
  return button('treasure-review', 'Accept updated quote', 'game-btn blue');
}

function meter(view: Pack, after: boolean) {
  const amount = after ? view.afterStored : view.stored;
  const when = after ? 'after' : 'before';
  return `<progress data-treasure-${when}-meter max="${Math.max(1, view.capacity)}"
    value="${Math.min(amount, view.capacity)}" aria-label="Storage ${when} purchase"
    aria-valuetext="${shortfallNumber(amount)} of ${n(view.capacity)} ${html(view.name)}"
    ${!view.capacity || (after && !view.quote.amount) ? 'hidden' : ''}></progress>`;
}

const cancel = button('close', html(GEM_TEXTS.cancel), 'offer-secondary');

export function emptyOffer(pack: boolean) {
  return pack
    ? `<div class="modal-body"><h2 tabindex="-1" data-treasure-heading>No Treasure pack selected</h2><p>Return to the Treasure tab to choose a pack.</p></div><footer class="treasure-confirm-footer">${cancel}</footer>`
    : `<div class="shortfall-body shortfall-review-body" data-shortfall-state="unavailable"><p>No resource offer is available.</p>${cancel}</div>`;
}

export function gemOfferBody(view: View | Pack) {
  const pack = 'pack' in view;
  const kind = pack ? 'treasure' : 'shortfall';
  const { action, label, priced, disabled, values } = pack ? packTerms(view) : shortfallTerms(view);
  const fields: Record<string, string> = values;
  const value = (
    key:
      | keyof ReturnType<typeof packTerms>['values']
      | keyof ReturnType<typeof shortfallTerms>['values'],
  ) => `<span data-${kind}-${key}>${html(fields[key])}</span>`;
  const footer = gemFooter(
    kind,
    action,
    label,
    value('price'),
    priced,
    disabled,
    pack ? 'treasure-confirm-footer' : 'shortfall-footer',
  );
  const details = pack
    ? `
    <dt>Current ${html(view.name)}</dt><dd>${value('stored')}${meter(view, false)}</dd>
    <dt>Storage capacity</dt><dd>${value('capacity')}</dd>
    <dt>Available room</dt><dd>${value('room')}</dd>
    <dt>Pack adds</dt><dd>${value('amount')}</dd>
    <dt>After purchase</dt><dd>${value('after')}${meter(view, true)}</dd>`
    : `
    <dt>Total cost</dt><dd>${value('cost')}</dd>
    <dt>Available ${html(view.name)}</dt><dd>${value('held')}</dd>
    <dt>Storage capacity</dt><dd>${value('capacity')}</dd>
    <dt>Missing resources</dt><dd>${value('missing')}</dd>
    <dt>Gem cost</dt><dd>${value('charge')}</dd>`;
  return `<div class="offer-body shortfall-body ${pack ? 'treasure-confirm-body' : 'shortfall-review-body'}" data-${kind}-state="${view.state}">
    <div class="modal-body">
      <div class="offer-question">
        ${pack ? `<h2 tabindex="-1" data-treasure-heading>${html(view.pack.name)}</h2>` : value('subject')}
        ${value('line')}
        <div class="offer-wallet">Gems ${value('wallet')} → ${value(pack ? 'after-gems' : 'after')}</div>
        <div id="offer-status" role="status"><span data-${kind}-changed data-${kind}-change>${html(values.change)}</span>${value('note')}</div>
        ${pack ? `<div class="offer-review">${view.canReview ? packReview() : ''}</div>` : ''}
      </div>
      <dl id="offer-details" hidden>${details}</dl>
    </div>
    ${footer}
  </div>`;
}

export function gemFooter(
  kind: 'shortfall' | 'treasure' | 'speedup' | 'trader',
  action: string,
  label: string,
  content: string,
  priced: boolean,
  disabled: boolean,
  cls: string,
) {
  const buy = button(
    action,
    `${content}<span class="offer-gem" aria-hidden="true">${currencyImage('gem', 'offer-gem')}</span>`,
    'offer-buy',
    `data-${kind}-primary ${disabled ? 'disabled' : ''} ${priced ? 'data-priced' : ''} aria-label="${html(label)}" aria-describedby="offer-status"`,
  );
  const dismiss = kind === 'trader'
    ? button('trader-cancel', html(GEM_TEXTS.cancel), 'offer-secondary', 'autofocus')
    : cancel;
  return `<footer class="${cls}">${dismiss}${buy}
    ${button('gem-details', 'Details', 'offer-secondary', 'aria-expanded="false" aria-controls="offer-details"')}
  </footer>`;
}

export function toggleGemDetails(root: HTMLElement) {
  const details = root.querySelector<HTMLElement>('#offer-details');
  const toggle = root.querySelector('[aria-controls="offer-details"]');
  if (!details || !toggle) return;
  details.hidden = !details.hidden;
  toggle.setAttribute('aria-expanded', String(!details.hidden));
  setText(toggle, details.hidden ? 'Details' : 'Hide');
  const scroll = details.parentElement!;
  scroll.scrollTop = details.hidden ? 0 : scroll.scrollHeight;
}

// Keep the player's focus, scroll position and open breakdown across live updates.
export function patchGemOffer(root: HTMLElement, view: View | Pack) {
  const pack = 'pack' in view;
  const kind = pack ? 'treasure' : 'shortfall';
  const { action, label, priced, disabled, values } = pack ? packTerms(view) : shortfallTerms(view);
  const primary = root.querySelector<HTMLButtonElement>('.offer-buy')!;
  const focused = document.activeElement === primary;
  root.setAttribute(`data-${kind}-state`, view.state);
  if (!pack)
    setText(root.closest('[role="dialog"]')?.querySelector('#modal-title'), gemOfferTitle(view));
  for (const [key, value] of Object.entries(values))
    setText(root.querySelector(`[data-${kind}-${key}]`), value);
  primary.dataset.action = action;
  primary.disabled = disabled;
  primary.toggleAttribute('data-priced', priced);
  primary.setAttribute('aria-label', label);
  if (pack) {
    const review = root.querySelector<HTMLElement>('.offer-review')!;
    const reviewing = review.contains(document.activeElement);
    if (view.canReview !== review.hasChildNodes())
      review.innerHTML = view.canReview ? packReview() : '';
    for (const after of [false, true]) {
      const progress = root.querySelector<HTMLProgressElement>(
        `[data-treasure-${after ? 'after' : 'before'}-meter]`,
      )!;
      const amount = after ? view.afterStored : view.stored;
      progress.hidden = !view.capacity || (after && !view.quote.amount);
      progress.max = Math.max(1, view.capacity);
      progress.value = Math.min(view.capacity, amount);
      progress.setAttribute(
        'aria-valuetext',
        `${shortfallNumber(amount)} of ${n(view.capacity)} ${view.name}`,
      );
    }
    if (reviewing && !view.canReview && !disabled) primary.focus({ preventScroll: true });
    if (focused && disabled && view.canReview) {
      review.querySelector('button')?.focus();
      return;
    }
  }
  if (focused && disabled)
    root.querySelector<HTMLElement>('[data-action="close"]')?.focus({ preventScroll: true });
}
