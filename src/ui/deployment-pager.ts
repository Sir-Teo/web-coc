import { icon } from './icons';

export function deploymentShortcut() {
  return `<div class="deployment-shortcut"><button type="button" class="game-btn" data-action="deployment-page" aria-controls="deployment-cards" hidden><img alt="" draggable="false"><span></span>${icon('ChevronRight', 15)}</button></div>`;
}

/** Navigate the horizontal roster without activating a card. Scroll offsets belong
 * to the current battle and remain under the same rules as a manual swipe. */
export class DeploymentPager {
  private tray?: HTMLElement;
  private button?: HTMLButtonElement;
  private observer?: ResizeObserver;

  mount(hud: HTMLElement) {
    this.disconnect();
    const tray = hud.querySelector<HTMLElement>('#deployment-cards');
    const button = hud.querySelector<HTMLButtonElement>('[data-action="deployment-page"]');
    if (!tray || !button) return;
    this.tray = tray;
    this.button = button;
    tray.addEventListener('scroll', this.refresh, { passive: true });
    this.observer = new ResizeObserver(this.refresh);
    this.observer.observe(tray);
    this.refresh();
  }

  disconnect() {
    this.observer?.disconnect();
    this.tray?.removeEventListener('scroll', this.refresh);
    this.tray = this.button = undefined;
  }

  // Move only this scroll container. In particular, revealing a partially clipped
  // selection must not move the whole document on a phone.
  reveal(action: string) {
    const card = this.tray?.querySelector<HTMLElement>(`[data-action="${action}"]`);
    if (card) this.ensureVisible(card);
  }

  revealSelected() {
    const card = this.tray?.querySelector<HTMLElement>('.selected:not(:disabled)');
    if (card) this.ensureVisible(card);
    this.refresh();
  }

  private ensureVisible(card: HTMLElement) {
    const tray = this.tray!;
    const start = tray.getBoundingClientRect().left + tray.clientLeft;
    const end = start + tray.clientWidth;
    const { left, right } = card.getBoundingClientRect();
    if (left < start) tray.scrollLeft += left - start - 6;
    else if (right > end) tray.scrollLeft += right - end + 6;
  }

  /** Move focus between enabled buttons without selecting, arming or deploying.
   * Ordered columns use the same stride as the CSS grid. */
  navigate(event: KeyboardEvent) {
    const tray = this.tray;
    if (
      !tray ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !(event.target instanceof HTMLButtonElement) ||
      !tray.contains(event.target)
    )
      return false;
    const rows = tray.dataset.rows === '2' ? 2 : 1;
    const key = event.key;
    if (!['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key))
      return false;
    const cards = Array.from(tray.querySelectorAll<HTMLButtonElement>('.troop-card'));
    const current = cards.indexOf(event.target);
    if (current < 0) return false;
    let next: HTMLButtonElement | undefined;
    if (key === 'Home' || key === 'End') {
      next = (key === 'End' ? cards.reverse() : cards).find((card) => !card.disabled);
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      if (rows === 1) return false;
      if (current % rows === (key === 'ArrowUp' ? 1 : 0))
        next = cards[current + (key === 'ArrowUp' ? -1 : 1)];
    } else {
      const step = key === 'ArrowRight' ? rows : -rows;
      for (let index = current + step; index >= 0 && index < cards.length; index += step) {
        if (!cards[index].disabled) {
          next = cards[index];
          break;
        }
      }
    }
    event.preventDefault();
    if (next && !next.disabled) {
      next.focus({ preventScroll: true });
      this.ensureVisible(next);
    }
    return true;
  }

  private destination(tray: HTMLElement) {
    if (!tray.clientWidth || tray.scrollWidth <= tray.clientWidth + 1) return;
    const start = tray.getBoundingClientRect().left + tray.clientLeft;
    const end = start + tray.clientWidth;
    const first = tray.querySelector<HTMLElement>('.troop-card');
    const last = tray.querySelector<HTMLElement>('.troop-card:last-child');
    if (!first || !last) return;
    // WebKit includes trailing padding in scrollWidth even when the cards fit.
    if (last.getBoundingClientRect().right - first.getBoundingClientRect().left <= tray.clientWidth)
      return;
    // At the end, a single tap always returns to the first cards, including heroes.
    if (tray.scrollLeft + tray.clientWidth >= tray.scrollWidth - 1)
      return { card: first, label: 'First', description: 'Show first army cards', offset: 0 };
    const spells = tray.querySelector<HTMLElement>('.spell-card');
    const jump = spells && spells.getBoundingClientRect().right > end + 1;
    const card = jump
      ? spells
      : Array.from(tray.querySelectorAll<HTMLElement>('.troop-card')).find(
          (c) => c.getBoundingClientRect().right > end + 1,
        );
    if (!card)
      return { card: first, label: 'First', description: 'Show first army cards', offset: 0 };
    const offset = tray.scrollLeft + card.getBoundingClientRect().left - start - 6;
    return {
      card,
      label: jump ? 'Spells' : 'More',
      description: jump ? 'Show spell cards' : 'Show next army cards',
      offset,
    };
  }

  refresh = () => {
    const { tray, button } = this;
    if (!tray || !button) return;
    const next = this.destination(tray);
    const strip = tray.parentElement!;
    const left = !!next && tray.scrollLeft > 1;
    const right = !!next && next.label !== 'First';
    strip.toggleAttribute('data-overflow-left', left);
    strip.toggleAttribute('data-overflow-right', right);
    if (button.hidden === !!next) button.hidden = !next;
    if (!next) return;
    const img = button.querySelector('img')!;
    const src = next.card.querySelector('img')?.src;
    if (src && img.src !== src) img.src = src;
    if (img.hidden === !!src) img.hidden = !src;
    if (button.dataset.page !== next.label) {
      button.dataset.page = next.label;
      button.setAttribute('aria-label', next.description);
      button.querySelector('span')!.textContent = next.label;
    }
  };

  advance() {
    if (!this.tray) return;
    const next = this.destination(this.tray);
    if (next) this.tray.scrollLeft = next.offset;
    this.refresh();
  }
}
