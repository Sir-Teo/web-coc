export const button = (action: string, label: string, cls = 'game-btn green', extra = '') =>
  `<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;

export const html = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

// Real targets, shared by both drawers and every dialog. The face is
// decorative so the accessible name never depends on the SVG.
export function closeButton(surface: 'dialog' | 'drawer', extra = '') {
  return button(
    surface === 'drawer' ? 'close-drawer' : 'close',
    `<svg aria-hidden="true" viewBox="0 0 32 32">
      <path d="M7 3 16 12 25 3 30 8 21 16 30 25 25 30 16 21 7 30 2 25 11 16 2 8Z"/>
    </svg>`,
    'frame-button close-btn',
    `aria-label="${surface === 'drawer' ? 'Close' : 'Close dialog'}"${extra}`,
  );
}

const damageFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const damageNumber = (value: number) => damageFormat.format(value);
const wholeFormat = new Intl.NumberFormat('en-US');
export const n = (v: number) => wholeFormat.format(Math.floor(v));
export const starCountLabel = (stars: number) => `${stars} of 3 stars`;

/** Sets text only when it differs, so unchanged values cost no DOM mutation. */
export function setText(el: Element | null | undefined, text: string) {
  if (el && el.textContent !== text) el.textContent = text;
}
