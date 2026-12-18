type Insets = { top: number; right: number; bottom: number; left: number };
type Box = { left: number; top: number; right: number; bottom: number };
type Point = { x: number; y: number };
const GAP = 8;
const overlaps = (a: Box, b: Box) =>
  a.left < b.right + GAP &&
  a.right > b.left - GAP &&
  a.top < b.bottom + GAP &&
  a.bottom > b.top - GAP;

/** Find space for a transient message without covering the active HUD labels or controls. */
export function positionHudToast(
  root: HTMLElement,
  insets: Insets,
  target?: { center: Point; extent: Point },
) {
  const toast = root.querySelector<HTMLElement>('#toast');
  if (!toast) return;
  toast.removeAttribute('data-toast-anchor');
  if (!toast.classList.contains('show')) return;
  const battle = root.querySelector('.battle-clock');
  const objectCard = root.querySelector('.obstacle-context');
  const placement = root.querySelector('.placement-banner');
  const editor = root.querySelector('.editor-header');
  const coach = root.querySelector('.coach-banner:not([inert])');
  const coaching = !!coach && !coach.closest('[inert]');
  // The host has the drawer's final bounds even while the sheet animates in.
  const drawer = '#drawer:not(.dragging):not([inert]):has(.drawer-sheet)';
  const drawerOpen = !!root.querySelector(drawer);
  // A landscape Shop notice has a reserved position in the wallet row.
  if (drawerOpen && getComputedStyle(toast).getPropertyValue('--notice')) return;
  const inventory = '#modal-root .modal[data-panel="magic-items"]';
  const inInventory = !!root.querySelector(inventory);
  const award = root.querySelector('#achievement-notice:not(:empty)');
  const army = root.querySelector('.bottom-center .train-add');
  if (!battle && !objectCard && !placement && !editor && !coaching && !drawerOpen && !award && !army && !inInventory) return;
  const protectedHud = battle
    ? '.battle-enemy,.replay-attacker,.battle-clock,.attack-wallet,.destruction,.prep-banner,.practice-guide,.practice-arrow,.battle-live-top > .tutorial-toggle,' +
      '.battle-bottom > button,.deployment-message,.deploy-tray,.replay-controls'
    : '.obstacle-context,.placement-banner,.player-hud,.village-status,.resources,.left-tools button,.right-tools button,' +
      '.bottom-left,.bottom-right,.bottom-center,.starter-launch,.collect-btn,.train-add,.roster-toggle' +
      (award ? ',#achievement-notice' : '') +
      (editor
        ? ',.editor-heading,.editor-camera,.editor-rail,.editor-tray,.village-shift,.edit-toolbar,.wall-move-toolbar,.building-context'
        : '') +
      (coaching ? ',.coach-banner,.coach-target' : '') +
      (drawerOpen ? `,${drawer}` : '');
  const bounds = root.getBoundingClientRect();
  const area: Box = {
    left: insets.left + GAP,
    top: insets.top + GAP,
    right: bounds.width - insets.right - GAP,
    bottom: bounds.height - insets.bottom - GAP,
  };
  const boxes = (selector: string) =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).flatMap((element): Box[] => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return !rect.width ||
        !rect.height ||
        style.visibility === 'hidden' ||
        style.display === 'none'
        ? []
        : [
            {
              left: rect.left - bounds.left,
              right: rect.right - bounds.left,
              top: rect.top - bounds.top,
              bottom: rect.bottom - bounds.top,
            },
          ];
    });
  const blockers = boxes(inInventory ? inventory : protectedHud);
  if (target) {
    const { center, extent } = target;
    const x = center.x - bounds.left;
    const y = center.y - bounds.top;
    blockers.push({ left: x - extent.x, right: x + extent.x, top: y - extent.y, bottom: y + extent.y });
  }
  // On a very short phone, the drawer or camera row can leave no large open
  // rectangle. A second pass still protects the instruction and its action.
  // The village is dimmed behind this window. Prefer the margins, then
  // keep the tabs, selected item, action row and confirmation unobstructed.
  const priorities = inInventory
    ? [blockers, boxes('.modal-header,.treasury-tabs,.inventory-tile[aria-pressed="true"],.inventory-actions,.inventory-summary,.inventory-review')]
    : coaching
    ? [blockers, boxes('.coach-banner,.coach-target,.drawer-head,.placement-banner')]
    : editor
      ? [
          blockers,
          boxes(
            '.editor-heading,.editor-camera,.editor-rail,.editor-tray,.village-shift,.edit-toolbar,.wall-move-toolbar,.building-context button,.placement-banner',
          ),
        ]
      : placement
        ? [blockers, boxes('.placement-banner')]
        : drawerOpen
          ? [blockers, boxes(drawer)]
          : [blockers];
  const preferredTop = parseFloat(getComputedStyle(toast).top) || area.top;
  const natural = toast.getBoundingClientRect();
  const fits = (rect: Box, occupied: Box[]) =>
    rect.left >= area.left && rect.top >= area.top &&
    rect.right <= area.right && rect.bottom <= area.bottom &&
    !occupied.some((b) => overlaps(rect, b));
  // A default village message usually fits without a manual anchor.
  // Use the settled CSS position, independent of the entrance transition.
  const left = (bounds.width - natural.width) / 2;
  if (fits({ left, top: preferredTop, right: left + natural.width,
             bottom: preferredTop + natural.height }, blockers)) return;
  const originalWidth = Math.min(natural.width, area.right - area.left);
  toast.dataset.toastAnchor = '';
  for (const blockers of priorities)
    for (const width of new Set([
      originalWidth,
      ...[320, 260, 200, 180, 160, 140, 128, 120, 112].map((n) => Math.min(n, originalWidth)),
      ...(award ? [84] : []),
    ])) {
      toast.style.setProperty('--toast-width', `${width}px`);
      const height = toast.getBoundingClientRect().height;
      const preferredLeft = (bounds.width - width) / 2;
      const xs = [
        preferredLeft,
        area.left,
        area.right - width,
        ...blockers.flatMap((b) => [b.right + GAP, b.left - width - GAP]),
      ];
      const ys = [
        preferredTop,
        area.top,
        area.bottom - height,
        ...blockers.flatMap((b) => [b.bottom + GAP, b.top - height - GAP]),
      ];
      let best: { left: number; top: number; distance: number } | undefined;
      for (const left of xs)
        for (const top of ys) {
          const rect = { left, top, right: left + width, bottom: top + height };
          if (!fits(rect, blockers)) continue;
          const distance = Math.hypot(left - preferredLeft, top - preferredTop);
          if (!best || distance < best.distance) best = { left, top, distance };
        }
      if (best) {
        toast.style.setProperty('--toast-left', `${best.left}px`);
        toast.style.setProperty('--toast-top', `${best.top}px`);
        return;
      }
    }
  // An unusually tall guide can leave no free box; retain the normal notification layout.
  toast.removeAttribute('data-toast-anchor');
}
