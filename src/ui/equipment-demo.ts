import layout from '../../reference/hud/equipment-info-19.json' with { type: 'json' };
import { ORE_KEYS, ORES } from '../game/equipment';
import type { GameModel } from '../game/model';
import { itemRarity } from '../game/native-hero-data';
import { EQUIPMENT_DESCRIPTIONS } from './equipment-attributes';
import { nativeItemImage, oreImage } from './equipment-art';
import { icon } from './icons';
import { button, html, n } from './menu-controls';

const [left, top, right, bottom] = layout.frame;
const [x, y, endX, endY] = layout.window;
const horizontal = (v: number) => `${100 * v / (right - left)}%`;
const vertical = (v: number) => `${100 * v / (bottom - top)}%`;
const field = `--source-x:${horizontal(x)};--source-y:${vertical(y)};--source-w:${horizontal(endX - x)};--source-h:${vertical(endY - y)}`;

type Controls = Record<'title' | 'phase' | 'status' | 'track' | 'pause' | 'speed', string>;

/** The equipment screen owns the frame. The game canvas underneath owns the video field. */
export function equipmentDemo(model: GameModel, slug: string, controls: Controls) {
  const tier = layout.rarity[itemRarity(slug)];
  const ores = ORE_KEYS.map((kind, i) => {
    const [cx, cy] = layout.resources[ORE_KEYS.length - i - 1].center;
    const amount = n(model.ores[kind]);
    return `<span style="--cx:${horizontal(cx)};--cy:${vertical(cy)}" title="${ORES[kind].name}">
      ${oreImage(kind)}<span class="visually-hidden">${ORES[kind].name} </span>${amount}</span>`;
  }).join('');
  return `<section class="replay-controls equipment-demo" aria-label="Equipment preview"
    data-replay-origin="preview" data-replay-phase="${controls.phase}">
    <div class="gear-window" style="${field}">
      <h2 class="battle-enemy">${html(controls.title)}</h2>
      ${button('replay-exit', '', 'gear-close', 'aria-label="Back to details"')}
      <div class="gear-portrait">
        ${nativeItemImage(slug)}
        <b class="gear-tier" data-tier="${tier.asset}">${html(tier.label)}</b>
        <p>${html(EQUIPMENT_DESCRIPTIONS[slug])}</p>
      </div>
      <div data-equipment-field></div>
      <div class="gear-balances">${ores}</div>
      <div class="gear-playback">
        ${controls.status}${controls.track}
        <div class="replay-buttons">
          ${button('replay-restart', icon('RotateCcw', 24), 'gear-restart', 'aria-label="Restart"')}
          ${controls.pause}${controls.speed}
        </div>
      </div>
    </div>
  </section>`;
}
