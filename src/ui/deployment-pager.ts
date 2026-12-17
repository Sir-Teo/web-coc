/** Navigate the horizontal roster without activating a card. Scroll offsets belong
 * to the current battle and remain under the same rules as a manual swipe. */
export class DeploymentPager {
  private tray?: HTMLElement;
  private observer?: ResizeObserver;

  mount(hud: HTMLElement) {
    this.disconnect();
    const tray = hud.querySelector<HTMLElement>('#deployment-cards');
    if (!tray) return;
    this.tray = tray;
    tray.addEventListener('scroll', this.refresh, { passive: true });
    this.observer = new ResizeObserver(this.refresh);
    this.observer.observe(tray);
    this.refresh();
  }

  disconnect() {
    this.observer?.disconnect();
    this.tray?.removeEventListener('scroll', this.refresh);
    this.tray = undefined;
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

  // The edge indicators depend on scroll position alone. Never scan or
  // reclassify the army during a swipe.
  refresh = () => {
    const tray = this.tray;
    if (!tray) return;
    const strip = tray.parentElement!;
    const max = tray.scrollWidth - tray.clientWidth;
    strip.toggleAttribute('data-overflow-left', max > 1 && tray.scrollLeft > 1);
    strip.toggleAttribute('data-overflow-right', tray.scrollLeft < max - 1);
  };

  page(direction: 'left' | 'right') {
    const tray = this.tray;
    if (!tray) return;
    // Overlap one column so a card split at the edge becomes fully visible.
    const column = tray.querySelector('.troop-card')?.getBoundingClientRect().width ?? 0;
    const distance = Math.max(tray.clientWidth / 2, tray.clientWidth - column - 12);
    tray.scrollLeft += direction === 'left' ? -distance : distance;
    this.refresh();
  }
}
