import source from '../../reference/hud/attack-footer-19.json' with { type: 'json' };
import type { GameModel } from '../game/model';
import { pct, slot } from './map-layout';

const { tips, assets } = source;
const plate = assets.panel.source.bounds;
const size = assets.glow.size[0];
const bounds = [-size / 2, -size / 2, size / 2, size / 2];
const layer = (art: typeof assets.tip | typeof assets.pack2, name = '') =>
  `<img alt="" class="${name}" src="/${art.path}" style="${slot(bounds, art.source.bounds)}">`;

function markers(claimed: boolean) {
  return tips.points
    .map(({ x, y }, i) => {
      const content =
        claimed && !i
          ? layer(assets.claimed)
          : layer(assets.tip) +
            layer(assets.glow, 'pack-glow') +
            layer(i ? assets.pack5 : assets.pack2);
      return `<span class="pack-anchor" style="--tip-scale:${size / (plate[3] - plate[1])};left:${pct(x - plate[0], plate[2] - plate[0])};top:${pct(y - plate[1], plate[3] - plate[1])};width:${pct(size, plate[2] - plate[0])}">
      <span data-pack-stars="${tips.milestones[i]}">${content}</span></span>`;
    })
    .join('');
}

const frames = tips.frames.map(([x, y, sx, sy, opacity]) => ({
  transform: `translate(${pct(x, size)}, ${pct(y, size)}) scale(${sx}, ${sy})`,
  opacity,
}));
const appear = frames.slice(tips.labels.appear_start, tips.labels.appear_end + 1);
const disappear = frames.slice(tips.labels.disappear_start, tips.labels.disappear_end + 1);

// map.sc records the timeline but leaves the trigger to the application.
// Mount the art only for a pointer over the strip, a touch hold or keyboard focus.
export function bindRewardTips(button: HTMLButtonElement, m: GameModel) {
  let visible = false;
  const show = (next: boolean) => {
    if (next === visible || (next && !m.starBonusUnlocked)) return;
    visible = next;
    const host = button.querySelector<HTMLElement>('.attack-rewards')!;
    const motion = !m.reducedMotion && !m.state.settings.batterySaver;
    const sequence = next ? appear : disappear;
    if (next) host.innerHTML = markers(!!m.starBonus.smallClaimed);
    const items = host.querySelectorAll<HTMLElement>('[data-pack-stars]');
    items.forEach((item) => {
      for (const animation of item.getAnimations()) animation.cancel();
      item.style.transform = appear.at(-1)!.transform;
      if (!motion) return;
      const animation = item.animate(sequence, {
        duration: (sequence.length * 1000) / tips.fps,
        easing: 'linear',
        fill: 'both',
      });
      if (!next)
        animation.onfinish = () => {
          if (!visible) host.replaceChildren();
        };
    });
    if (!next && !motion) host.replaceChildren();
    if (next && motion)
      host
        .querySelectorAll('.pack-glow')
        .forEach((glow) =>
          glow.animate(
            [{ transform: 'rotate(0)' }, { transform: 'rotate(180deg)' }],
            tips.glowSeconds * 1000,
          ),
        );
  };
  button.onpointerenter = () => show(true);
  button.onpointerleave = button.onpointercancel = () => show(false);
  button.onfocus = () => {
    if (button.matches(':focus-visible')) show(true);
  };
  button.onblur = () => show(false);
}
