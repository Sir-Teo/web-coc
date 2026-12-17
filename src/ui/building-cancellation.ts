import rules from '../../reference/hud/building-cancellation-19.json';
import { currentCancellation, type UpgradeCancellation } from '../game/building-job';
import { GEM_TEXTS } from '../game/gem-costs';
import type { GameModel } from '../game/model';
import { button, html, n } from './menu-controls';

const { texts } = rules;

// Fetch the shared 13 KB dialog art once, when a selection can first open it.
let requested = false;
export function prepareDecisionArt(selection: HTMLElement) {
  if (
    requested ||
    !selection.querySelector(
      '[data-action^="stop-upgrade:"], .building-menu:has([data-collector-boost="active"]) [data-action^="hammer-building:"], [data-action^="decoration-stash:"], [data-action^="obstacle-shovel:"], [data-action^="obstacle-move:"]',
    )
  )
    return;
  requested = true;
  for (const { path } of Object.values(rules.assets)) {
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = '/' + path;
  }
}

export function stopUpgradeActions() {
  const keep = button(
    'close',
    html(texts.cancel),
    'decision-no',
    'aria-description="Keep upgrading"',
  );
  const stop = button(
    'confirm-stop-upgrade',
    html(texts.okay),
    'decision-yes',
    'aria-description="Stop this upgrade and receive the displayed refund" disabled',
  );
  return `<footer>${keep}${stop}</footer>`;
}

export function stopUpgradeBody(review?: UpgradeCancellation) {
  if (!review) return '<div class="modal-body">No active upgrade.</div>';
  const { improving, name, job, resource, refund } = review;
  const subject = improving && improving !== 'supercharge' ? `${name} · ${job}` : name;
  const prompt = (improving === 'supercharge' ? texts.supercharge : texts.prompt)
    .replace('<item>', subject)
    .replace('<number>', String(rules.refundPercent));
  const currency = resource === 'dark' ? 'dark_elixir' : resource;
  return `<div class="modal-body" role="status">
    <div data-stop-terms>
      <p>${html(prompt)}</p>
      <strong>Refund <span class="refund-icon" style="background-image:url('/assets/hud-native/v19/upgrade-${currency}.png')" aria-hidden="true"></span> ${n(refund)} ${html(GEM_TEXTS[resource])}</strong>
    </div>
    <p data-stop-unavailable hidden>This upgrade has finished or changed. No refund was issued.</p>
  </div>`;
}

export function updateStopUpgrade(
  root: HTMLElement,
  model: GameModel,
  review: UpgradeCancellation,
) {
  const stop = root.querySelector<HTMLButtonElement>('[data-action="confirm-stop-upgrade"]');
  if (!stop) return;
  const enabled = review.building.id === model.selected && currentCancellation(model, review);
  const terms = root.querySelector<HTMLElement>('[data-stop-terms]');
  if (!terms || (stop.disabled === !enabled && terms.hidden === !enabled)) return;
  const focused = document.activeElement === stop;
  stop.disabled = !enabled;
  terms.hidden = !enabled;
  root.querySelector('[data-stop-unavailable]')?.toggleAttribute('hidden', enabled);
  if (focused && !enabled) root.querySelector<HTMLElement>('[data-action="close"]')?.focus();
}
