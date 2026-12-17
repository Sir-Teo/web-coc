import { assets, tray } from '../../reference/hud/wallet-19.json';
import {
  TREASURY_RESOURCES,
  treasuryOutcome,
  type StarBonusDeposit,
  type Treasury,
} from '../game/leagues';
import type { GameModel } from '../game/model';
import { capacityPresentation, fillScale } from './hud-state';
import { n } from './menu-controls';
import { TREASURY_NAMES } from './treasury-view';

const { poses, fps } = tray.motion;
const [endX] = poses[poses.length - 1];
const entrance = poses.map(([x, , opacity]) => ({
  transform: `translateX(calc(var(--unit) * ${(x - endX).toFixed(2)}))`,
  opacity,
}));

/** A Star Bonus receipt is transient. Never infer deposits from loaded save
 * balances, and never award anything when presenting or dismissing it. */
export class TreasuryDeposit {
  private pending?: Treasury;
  private active?: HTMLButtonElement;
  private timeout?: number;

  constructor(
    private root: HTMLElement,
    private model: GameModel,
    signal: AbortSignal,
  ) {
    signal.addEventListener('abort', () => this.dismiss(), { once: true });
    window.addEventListener('resize', () => this.position(), { signal });
  }

  queue(deposit?: StarBonusDeposit) {
    if (!deposit) return;
    const outcome = treasuryOutcome(deposit);
    if (outcome === 'partial' || outcome === 'banked') this.pending = this.model.treasury;
  }

  sync(home: boolean) {
    if (!this.pending) return;
    // Settlement and collection replace the Treasury. A pending announcement
    // must not survive a transfer, a village switch or a second raid.
    if (
      this.pending !== this.model.state.treasury ||
      (this.model.battle && !this.model.battle.finished) ||
      (!home && this.active)
    ) {
      this.dismiss();
      return;
    }
    if (!home || this.active) return;
    const capacity = this.model.treasuryCapacity;
    const variant = capacity.dark > 0 ? 'large' : 'small';
    const {
      rows,
      bounds: [left, top, , bottom],
    } = tray[variant];
    const panel = document.createElement('button');
    panel.type = 'button';
    panel.className = 'treasury-deposit';
    panel.dataset.variant = variant;
    panel.style.setProperty('--source-width', String(-left - endX));
    panel.style.setProperty('--source-height', String(bottom - top));
    const art = assets[`tray-${variant}`];
    const balances: string[] = [];
    panel.innerHTML = `<img class="deposit-frame" alt="" src="/${art.path}" style="--width:${art.size[0]}">`;
    for (const kind of TREASURY_RESOURCES) {
      const row = kind === 'dark' ? ('dark' in rows ? rows.dark : undefined) : rows[kind];
      if (!row) continue;
      const amount = this.pending[kind];
      const fill = fillScale(capacityPresentation(amount, capacity[kind]).percent);
      balances.push(`${TREASURY_NAMES[kind]} ${n(amount)}`);
      panel.insertAdjacentHTML(
        'beforeend',
        `<span class="deposit-row ${kind}" data-balance="${kind}"
        style="--x:${row.left};--y:${row.centerY};--width:${row.width};--icon:${row.iconLeft};--inset:${row.textInset}">
        <i class="resource-fill" style="transform:${fill}"></i>
        <b>${n(amount)}</b><img alt="" src="/${assets['tray-icon'].path}">
      </span>`,
      );
    }
    panel.setAttribute('aria-label', `Treasury · ${balances.join(', ')} · Dismiss`);
    panel.onclick = () => this.dismiss();
    this.root.append(panel);
    this.active = panel;
    this.position();
    if (this.active !== panel) return;
    const motion =
      !this.model.reducedMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = motion ? (1000 * (poses.length - 1)) / fps : 0;
    if (motion) panel.animate(entrance, duration);
    this.timeout = window.setTimeout(() => this.dismiss(), duration + 2800);
  }

  private position() {
    const panel = this.active;
    if (!panel) return;
    const gems = this.root.querySelector<HTMLElement>('#hud .resources .gems');
    if (!gems?.getClientRects().length) return void this.dismiss();
    // The source extends beyond the right edge. Fit its visible portion above
    // the Gem row, reserving room for the player controls on narrow screens.
    const insets = getComputedStyle(panel);
    const gap = gems.getBoundingClientRect().top - parseFloat(insets.top);
    const height = Number(panel.style.getPropertyValue('--source-height'));
    const width = window.innerWidth - parseFloat(insets.right);
    const unit = Math.min(1, gap / height, width / 555);
    panel.style.setProperty('--unit', `${unit}px`);
  }

  dismiss() {
    if (!this.pending) return false;
    const visible = !!this.active;
    this.pending = undefined;
    this.active?.remove();
    this.active = undefined;
    window.clearTimeout(this.timeout);
    return visible;
  }
}
