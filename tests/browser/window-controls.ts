/** Exercise mounted window controls without spending resources or committing changes.
 * Only scroll real scrollports. scrollIntoView would also move overflow:hidden
 * ancestors and make clipped targets look reachable. Runs inside locator.evaluate.
 */
export function windowControls(root: HTMLElement | SVGElement) {
  const buttons = [
    ...root.querySelectorAll<HTMLElement>(
      'button, a[href], input:not([type="hidden"],[type="file"]), select, summary, [data-drag]',
    ),
  ].filter(
    (el) =>
      !el.closest('[inert]') &&
      el.checkVisibility({
        checkOpacity: true,
        checkVisibilityCSS: true,
      }),
  );
  const scroll = new Map<HTMLElement, [number, number]>();
  const issues: string[] = [];
  const labels: string[] = [];
  const small: string[] = [];
  const header = root.querySelector<HTMLElement>(
    '.modal-header, .drawer-head, .guide-sheet > header',
  );
  const title = header?.querySelector<HTMLElement>('#modal-title, h2');
  const titleBox = title?.getBoundingClientRect();
  const headerBox = header?.getBoundingClientRect();
  const close = root.querySelector<HTMLElement>('.close-btn')?.getBoundingClientRect();
  const offset =
    titleBox?.width && headerBox
      ? Math.round(titleBox.x + titleBox.width / 2 - headerBox.x - headerBox.width / 2)
      : null;
  if (
    (root.matches('[data-frame="template"], [data-frame="guide"], [data-frame="profile"], .guide-window') ||
      (titleBox && titleBox.width > 1 && root.matches('.modal:not([data-panel="layouts"], [data-panel="battle-log"])') &&
        !header?.querySelector('.charge-progress, .hall-tabs'))) &&
    (offset === null || Math.abs(offset) > 1)
  )
    issues.push(`header title offset ${offset}px`);
  if (
    root.matches('[data-panel="research"]:has(.research-grid)') &&
    title &&
    titleBox &&
    titleBox.height > parseFloat(getComputedStyle(title).lineHeight) + 1
  )
    issues.push('Laboratory title wraps');
  const topics = root.querySelector('.guide-nav')?.getBoundingClientRect();
  const help = root.querySelector('.help-body')?.getBoundingClientRect();
  if (topics && help && topics.bottom > help.bottom + 1)
    issues.push('Help topics extend under the footer');
  const warning = root.querySelector('.surrender-body > small')?.getBoundingClientRect();
  const battle = root.querySelector('.surrender-body')?.getBoundingClientRect();
  if (warning && battle && warning.bottom > battle.bottom + 1)
    issues.push('Combat warning extends under the actions');
  const center = (el: HTMLElement) => {
    const b = el.getBoundingClientRect();
    return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  };
  const reveal = (el: HTMLElement) => {
    for (let p = el.parentElement; p && root.contains(p); p = p.parentElement) {
      const style = getComputedStyle(p);
      const x = p.scrollWidth > p.clientWidth && /auto|scroll/.test(style.overflowX);
      const y = p.scrollHeight > p.clientHeight && /auto|scroll/.test(style.overflowY);
      if (!x && !y) continue;
      if (!scroll.has(p)) scroll.set(p, [p.scrollLeft, p.scrollTop]);
      const r = el.getBoundingClientRect();
      const v = p.getBoundingClientRect();
      // An inner equipment strip can expose the target without changing
      // the outer inventory page. Allow for the rounding of clientWidth and
      // clientHeight at fractional edges, e.g. the last visible Pet House tile.
      const cx = r.left + r.width / 2 - v.left - p.clientLeft;
      const cy = r.top + r.height / 2 - v.top - p.clientTop;
      p.scrollBy({
        left: x && (cx < 1 || cx >= p.clientWidth - 1) ? cx - p.clientWidth / 2 : 0,
        top: y && (cy < 1 || cy >= p.clientHeight - 1) ? cy - p.clientHeight / 2 : 0,
        behavior: 'instant',
      });
    }
  };
  let enabled = 0;
  try {
    for (const el of buttons) {
      const action =
        el.dataset.action ?? el.dataset.drag ?? el.getAttribute('aria-label') ?? el.tagName;
      const b = el.getBoundingClientRect();
      // Ignore overhanging badges and expanded pseudo-element tap areas.
      if (el.matches('button') && el.clientWidth && el.scrollWidth > el.clientWidth + 2) {
        const range = document.createRange();
        for (const node of el.childNodes) {
          if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
          range.selectNode(node);
          const text = range.getBoundingClientRect();
          if (text.right > b.right + 1 || text.left < b.left - 1) labels.push(action);
        }
      }
      if (b.width < 43.5 || b.height < 43.5) {
        small.push(`${action} ${Math.round(b.width)}×${Math.round(b.height)}`);
        if (el.matches('.army-tile .shop-buy') && matchMedia('(pointer: coarse)').matches)
          issues.push(`undersized Army offer ${action}`);
      }
      if (el.matches(':disabled')) continue;
      enabled++;
      if (el.contains(center(el))) continue;
      reveal(el);
      const hit = center(el);
      if (!el.contains(hit))
        issues.push(
          `${action} behind ${hit?.closest('[data-action]')?.getAttribute('data-action') ?? hit?.className ?? 'viewport'}`,
        );
    }
  } finally {
    for (const [el, [left, top]] of scroll) el.scrollTo({ left, top, behavior: 'instant' });
  }
  return {
    enabled,
    scrollports: scroll.size,
    issues,
    labels,
    small,
    offset,
    closeSize: close && [Math.round(close.width), Math.round(close.height)],
    titleHeight: titleBox && Math.round(titleBox.height),
    headHeight: headerBox && Math.round(headerBox.height),
  };
}
