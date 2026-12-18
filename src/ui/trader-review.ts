import { traderWeek } from '../game/trader';
import type { GameModel } from '../game/model';
import { gemFooter } from './gem-offer';
import { closeButton, html, n } from './menu-controls';
import type { paidDealReview } from './weekly-deals';

type Quote = NonNullable<ReturnType<typeof paidDealReview>>;

/** Keep the catalogue mounted. The browser's top layer isolates the active
 * review from pointer and keyboard input to all the offers behind it. */
export function openTraderReview(root: HTMLElement, quote: Quote, art: string, cancel: () => void) {
  const { name, deal, left, held, afterHeld, capacity, gems, afterGems } = quote;
  const dialog = document.createElement('dialog');
  dialog.className = 'modal weekly-review';
  dialog.dataset.panel = 'trader-review';
  dialog.dataset.frame = 'painted';
  dialog.setAttribute('aria-labelledby', 'deal-title');
  dialog.setAttribute('aria-describedby', 'deal-question deal-wallet offer-status');
  dialog.innerHTML = `
    <header class="deal-heading">
      <h2 id="deal-title">Buy Deal?</h2>
      ${closeButton('dialog')}
    </header>
    <div class="offer-body">
      <div class="modal-body">
        <div class="offer-question">
          <div id="deal-question">${art}<span>Buy ${n(deal.amount)}x ${html(name)}?</span></div>
          <div class="offer-wallet" id="deal-wallet">Gems ${n(gems)} → ${n(afterGems)}</div>
          <div id="offer-status" role="status"><span></span></div>
        </div>
        <dl id="offer-details" hidden>
          <dt>${quote.item ? 'Inventory' : 'Ore storage'}</dt>
          <dd>${n(held)} → ${n(afterHeld)} / ${n(capacity)}</dd>
          <dt>Weekly stock</dt><dd>${left} → ${left - 1}</dd>
        </dl>
      </div>
      ${gemFooter('trader', 'trader-confirm', `Buy for ${n(deal.gems)} gems`, n(deal.gems), true, false, 'deal-actions')}
    </div>`;
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    cancel();
  });
  root.append(dialog);
  dialog.showModal();
  return dialog;
}

/** The quote never changes under a finger. A stale review stays invalid,
 * even if the balance subsequently returns to the original number. */
export function checkTraderReview(m: GameModel, quote: Quote, dialog: HTMLDialogElement) {
  if (dialog.hasAttribute('data-expired')) return;
  const { deal, item, ore } = quote;
  if (
    traderWeek(m.clock) === quote.week &&
    !m.battle &&
    quote.gems === m.state.gems &&
    m.traderBought(deal.id) === quote.bought &&
    (item
      ? m.magicItemCount(item) === quote.held
      : ore && m.ores[ore] === quote.held && m.oreCapacity[ore] === quote.capacity) &&
    !m.traderIssue(deal)
  )
    return;
  dialog.dataset.expired = '';
  const buy = dialog.querySelector<HTMLButtonElement>('[data-trader-primary]')!;
  buy.removeAttribute('data-priced');
  buy.textContent = 'Back to deals';
  buy.setAttribute('aria-label', 'Back to deals');
  dialog.querySelector('#offer-status span')!.textContent =
    'Offer or balance changed. No gems spent.';
  dialog.querySelector('.modal-body')!.scrollTop = 0;
}
