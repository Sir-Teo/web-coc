import { terrainUrl } from '../game/terrain-art';
import { labels, assets } from '../../reference/hud/layouts-19.json';
import { WORLD, TERRAIN_SCALE, isoInto } from '../game/village-projection';
import { BUILDINGS } from '../game/data';
import type { Building, GameModel, Layout } from '../game/model';
import { worldOrigin, worldPortrait, VILLAGE_SCALE, villageOffset } from '../game/world-portraits';
import { ownedPortrait } from './building-portrait-art';
import { button, html, n } from './menu-controls';
import { icon } from './icons';
import { layoutSlotView, sharedLayoutView } from './layout-slot-view';
import { obstacleInventory } from './village-object-menu';

export interface LayoutCopy {
  from: number;
  source: string;
  target?: number;
  destination?: string;
}

type Slot = ReturnType<typeof layoutSlotView>;

// One SVG per saved slot. Repeated buildings share a single image definition.
// Fit the occupied area so a starter base is legible at the same size as a full one.
function villagePreview(slot: number, layout: Layout, buildings: Map<number, Building>) {
  const held = new Set(layout.unplaced);
  const items = layout.slots
    .flatMap((p) => {
      const b = buildings.get(p.id);
      if (!b || held.has(p.id)) return [];
      const size = BUILDINGS[b.kind].size;
      return [isoInto({ b, p, size, x: 0, y: 0 }, p.x + size / 2, p.y + size / 2)];
    })
    .sort((a, b) => a.y - b.y);
  if (!items.length) return `<img src="/${assets.home.path}" alt="">`;
  const left = Math.min(...items.map((i) => i.x - i.size * 37));
  const right = Math.max(...items.map((i) => i.x + i.size * 37));
  const top = Math.min(...items.map((i) => i.y - i.size * 56));
  const bottom = Math.max(...items.map((i) => i.y + i.size * 22));
  const w = Math.max(1140, right - left + 144, (bottom - top + 192) * 1.5);
  const h = w / 1.5;
  const symbols = new Map<string, string>();
  let defs = '', art = '';
  for (const { b, p, x, y, size } of items) {
    const origin = worldOrigin(b.kind, b.level);
    const src = worldPortrait(b.kind, b.level) ?? ownedPortrait(b, p);
    let id = symbols.get(src);
    if (!id) {
      id = `layout-${slot}-art-${symbols.size}`;
      symbols.set(src, id);
      // Use the same crop registration as the scene for source-scale images.
      // Specialist portrait cards retain their fitted box.
      const geometry = origin
        ? `transform="translate(0 ${villageOffset(size)}) scale(${VILLAGE_SCALE})" x="${origin[0]}" y="${origin[1]}"`
        : `x="${-37 * size}" y="${-54 * size}" width="${74 * size}" height="${74 * size}" preserveAspectRatio="xMidYMax meet"`;
      defs += `<image id="${id}" href="${html(src)}" ${geometry}/>`;
    }
    art += `<use href="#${id}" x="${x}" y="${y}"/>`;
  }
  const width = WORLD.width * TERRAIN_SCALE;
  const height = WORLD.height * TERRAIN_SCALE;
  return `<svg aria-hidden="true" preserveAspectRatio="xMidYMid slice" viewBox="${(left + right - w) / 2} ${(top + bottom - h) / 2} ${w} ${h}">
    <image href="${terrainUrl}" x="${WORLD.ox - width / 2}" y="${(WORLD.height - height) / 2}" width="${width}" height="${height}" preserveAspectRatio="none"/>
    <defs>${defs}</defs>${art}</svg>`;
}

function controls(v: Slot, held: number, unfinished: boolean) {
  const { index: i, name, stored, issue } = v;
  const note = `layout-slot-note-${i}`;
  const attrs = (label: string, enabled = true) =>
    `aria-label="${html(label)}" aria-describedby="${note}" ${enabled ? '' : 'disabled'}`;
  const detail =
    held && !unfinished && !v.unplaced
      ? `${v.detail} Edit layout moves ${held} building${held === 1 ? '' : 's'} to inventory.`
      : v.detail;
  return `<div class="layout-tools">
   <p id="${note}" class="layout-slot-note">${html(detail)}</p>
   <div class="layout-primary">
     ${button(`layout-edit:${i}`, labels.TID_LAYOUTS_EDIT_BUTTON, 'layout-action', attrs(`Edit ${name}`, !!stored && !unfinished))}
     ${button(`layout-copy:${i}`, labels.TID_LAYOUTS_COPY_BUTTON, 'layout-action', attrs(`Copy ${name}`, !!stored && !v.unplaced))}
     ${button(`layout-load:${i}`, labels.TID_LAYOUTS_USE_BUTTON, 'layout-action' + (issue ? ' blocked' : ''), attrs(`Restore ${name}`, !!stored && !v.unplaced))}
     ${button(`layout-share:${i}`, `${icon('Upload', 18)} Share`, 'layout-action share', attrs(`Share ${name}`, v.canShare))}
   </div>
   <div class="layout-secondary">
     ${button(`layout-save:${i}`, stored ? 'Overwrite with current village' : 'Save current', stored ? 'game-btn stone' : 'game-btn green', attrs(stored ? `Overwrite ${name} with current village` : `Save current village to ${name}`, !unfinished))}
     ${v.undo ? button(`layout-undo:${i}`, 'Undo overwrite', 'game-btn stone', attrs(`Undo last overwrite of ${name}`)) : ''}
   </div></div>`;
}

function copyControls(slots: Slot[], copy: LayoutCopy) {
  const target = copy.target === undefined ? null : slots[copy.target];
  return `<div class="layout-copy-actions" role="group" aria-label="Copy layout">
  <p role="status">${target ? `<b>${labels.TID_POPUP_REPLACE_LAYOUT}</b> Replace ${html(target.name)} with ${html(slots[copy.from].name)}?` : labels.TID_LAYOUTS_COPY_EXPLANATION_V2}</p>
  ${button(`layout-cancel:${copy.from}`, 'Cancel', 'game-btn stone')}
  ${target ? button(`layout-replace:${target.index}`, 'Replace layout', 'game-btn green') : ''}
  </div>`;
}

export function savedLayouts(
  m: GameModel,
  code: string,
  selected: number,
  active: number,
  copy?: LayoutCopy,
) {
  const slots = [0, 1, 2].map((i) => layoutSlotView(m, i));
  const buildings = new Map(m.state.buildings.map((b) => [b.id, b]));
  const cards = slots
    .map((v) => {
      const i = v.index;
      const plan = v.stored && v.issue ? m.layoutEditPlan(i) : undefined;
      const held = v.stored ? (plan?.stored.length ?? v.added) : 0;
      const status = i === active ? labels.TID_LAYOUTS_ACTIVE_LAYOUT : v.status;
      const destination = copy && copy.from !== i && i !== active;
      const action = destination ? 'layout-target' : 'layout-select';
      const desc =
        copy && i === active && copy.from !== i
          ? labels.TID_LAYOUTS_CANT_REPLACE_ACTIVE
          : destination
            ? `Copy to ${v.name}`
            : `Select ${v.name}, ${status}`;
      const outline = destination
        ? 'copy'
        : i === active
          ? 'active'
          : selected === i
            ? 'selected'
            : '';
      const warnings = `${plan?.obstacle ? `<img src="/${assets.obstacle.path}" alt="Obstacle">` : ''}${held && (!plan?.obstacle || plan.missing) ? `<img src="/${assets.buildings.path}" alt="Unplaced buildings">` : ''}`;
      return `<article class="layout-row" data-layout-slot="${i}" data-layout-state="${v.status.toLowerCase().replaceAll(' ', '-')}" data-selected="${i === selected}" data-active="${i === active}" style="--slot:${i + 1}">
    <div class="layout-card">
     <h3>${html(v.name)}</h3>
     ${button(`${action}:${i}`, `<span class="layout-map">${v.stored ? villagePreview(i, m.layouts[i], buildings) : `<img src="/${assets.home.path}" alt="">`}</span><strong>${destination ? 'Copy here' : html(status)}</strong><span class="layout-alerts">${warnings}</span>`, `layout-thumbnail ${outline}`, `aria-label="${html(desc)}" ${copy ? (destination && copy.target === undefined ? '' : 'disabled') : `aria-pressed="${i === selected}"`}`)}
     <span>${v.unplaced ? `${n(held)} in inventory` : v.stored ? `${n(v.stored)} buildings stored` : 'Empty slot'}</span>
    </div>
    ${copy ? '' : controls(v, held, !!m.state.editorStored)}
   </article>`;
    })
    .join('');
  return `<div class="modal-body layouts-body"><section class="layout-overview"><h2>Home Village</h2><strong>${slots.filter((s) => s.stored).length} / 3 saved</strong></section>
 <div class="layout-slots">${cards}${copy ? copyControls(slots, copy) : ''}</div>
 ${copy ? '' : obstacleInventory(m) + layoutImport(m, slots, code)}</div>`;
}

function layoutImport(m: GameModel, slots: Slot[], code: string) {
  const preview = sharedLayoutView(m, code);
  const bad = preview.state === 'invalid' || preview.state === 'blocked';
  const destinations = slots.map((v) => {
    const name = html(v.name);
    const label = `Copy to ${name}${v.stored ? ' (overwrite saved slot)' : ''}`;
    return button(
      `layout-import:${v.index}`,
      `Copy to ${name}`,
      'game-btn blue',
      `aria-label="${label}" aria-describedby="layout-import-detail" ${preview.canCopy ? '' : 'disabled'}`,
    );
  });
  return `<section class="layout-import" data-layout-import-state="${preview.state}">
    <h2>${icon('Download', 18)} Shared layout</h2>
    <label for="layout-code">Layout link or code</label>
    <input id="layout-code" inputmode="url" autocomplete="off" spellcheck="false"
      autocapitalize="none" placeholder="Paste a layout link or code" value="${html(code)}"
      aria-describedby="layout-import-summary layout-import-detail" aria-invalid="${preview.state === 'invalid'}">
    <div class="layout-preview" role="status">
      <p id="layout-import-summary" class="layout-import-summary${bad ? ' bad' : ''}">${html(preview.summary)}</p>
      <p id="layout-import-detail">${html(preview.detail)}</p>
    </div>
    <div class="layout-actions">${destinations.join('')}</div>
    <p class="layout-import-foot">Copying keeps your village in place. Select a slot to undo an overwrite.</p>
  </section>`;
}
