/** Navigate the horizontal roster without activating a card. Scroll offsets belong
 * to the current battle and remain under the same rules as a manual swipe. */
export class DeploymentPager {
  private tray?: HTMLElement;
  private observer?: ResizeObserver;

  mount(hud: HTMLElement, startingBattle: boolean) {
    // A first deployment can spend the entire stack before the scouting HUD
    // is replaced. Carry only that transition across the rebuild.
    const raised = startingBattle
      ? this.tray?.querySelector<HTMLElement>(
          '.troop-card.selected:enabled, .troop-card[data-selection-changed="deselect"][data-card-state="depleted"]',
        )?.dataset.action
      : undefined;
    this.disconnect();
    const tray = hud.querySelector<HTMLElement>('#deployment-cards');
    if (!tray) return;
    if (raised) {
      const spent = tray.querySelector<HTMLElement>(
        `.troop-card:disabled[data-card-state="depleted"][data-action="${raised}"]`,
      );
      if (spent) spent.dataset.selectionChanged = 'deselect';
    }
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
    else this.refresh();
  }

  // The APK arrow extends 32 units into a 123-unit strip. Its CSS paint
  // is capped at 40px wide and its button is at least 24px wide. Leave
  // another 6px for the raised portrait and focus ring on either side.
  private cardArea(tray: HTMLElement) {
    const start = tray.getBoundingClientRect().left + tray.clientLeft;
    const inset =
      Math.ceil(Math.max(24, Math.min((tray.clientHeight * 32) / 123, (40 * 32) / 37))) + 6;
    return { start: start + inset, end: start + tray.clientWidth - inset };
  }

  private ensureVisible(card: HTMLElement) {
    const tray = this.tray!;
    const { start, end } = this.cardArea(tray);
    const { left, right } = card.getBoundingClientRect();
    // At either limit the browser clamps the offset and the arrow disappears.
    if (left < start) tray.scrollLeft += Math.floor(left - start);
    else if (right > end) tray.scrollLeft += Math.ceil(right - end);
    // Keyboard repeat and another tap can arrive before the scroll event.
    this.refresh();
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
    // Align the first obscured column with the opposite edge. Both rows
    // can have different widths, especially beside hero equipment.
    const { start, end } = this.cardArea(tray);
    const forward = direction === 'right';
    const cards = tray.querySelectorAll<HTMLElement>('.troop-card');
    const rows = tray.dataset.rows === '2' ? 2 : 1;
    // Search by column so even a long roster needs only a few layout reads.
    let lo = 0;
    let hi = Math.ceil(cards.length / rows);
    let delta = forward ? tray.clientWidth : -tray.clientWidth;
    while (lo < hi) {
      const col = Math.floor((lo + hi) / 2);
      const row = cards[col * rows].getBoundingClientRect();
      const other = rows === 2 ? cards[col * rows + 1]?.getBoundingClientRect() : undefined;
      const left = Math.min(row.left, other?.left ?? row.left);
      const right = Math.max(row.right, other?.right ?? row.right);
      if (forward ? right > end : left < start) {
        delta = forward ? Math.floor(left - start) : Math.ceil(right - end);
        if (forward) hi = col;
        else lo = col + 1;
      } else if (forward) lo = col + 1;
      else hi = col;
    }
    // A column wider than the clear area must still allow paging.
    if (forward ? delta <= 0 : delta >= 0) delta = ((forward ? 1 : -1) * tray.clientWidth) / 2;
    tray.scrollLeft += delta;
    this.refresh();
  }
}
