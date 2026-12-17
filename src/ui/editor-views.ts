import { buildingButton, wallText } from './building-menu';
import {
  eraseOn,
  eraseOff,
  removeAll,
  collectText,
  dragTip,
  unfinished,
  slider,
  save,
  discard,
  discardText,
  confirm,
  scout,
  photo,
  gaps,
  walls,
  move,
  slots,
  assets,
} from '../../reference/hud/editor-views-19.json';
import { labels } from '../../reference/hud/layouts-19.json';
import { BUILDINGS, type BuildingKind } from '../game/data';
import type { GameModel, Building } from '../game/model';
import { button, html } from './menu-controls';

// Preserve the clip origins, including the larger spaces above Walls and
// Scout View. CSS scales one source unit and keeps touch targets usable.
const controls = [
  ['erase', 'erase', eraseOff],
  ['remove_all', 'remove-all', removeAll],
  ['move_all', 'move', move],
  ['walls_only', 'walls', walls],
  ['check_gaps', 'gaps', gaps ?? 'Check Gaps'],
  ['view_as_enemy', 'scout', scout],
  ['photo_mode', 'photo', photo],
] as const;
// The two layouts reuse the same clips. Only the full stack has a gap control.
const layout = controls.map(([key, name, label], i) => {
  const { x, y } = slots[key];
  const step = i ? y - slots[controls[i - 1][0]].y : 0;
  const offset = x - slots.move_all.x;
  return {
    name,
    label: html(label),
    style: `style="--step:${step.toFixed(2)};--offset:${offset.toFixed(2)}"`,
  };
});
const dimensions = [
  ['source-width', assets.move.size[0]],
  ['source-height', assets.move.size[1]],
  ['save-step', slots.save.y - slots.photo_mode.y],
  ['cancel-step', slots.discard.y - slots.save.y],
  ['slider-step', slider.photo_mode.y - slider.view_as_enemy.y],
  ['slider-save', slider.save.y - slider.photo_mode.y],
  ['slider-cancel', slider.discard.y - slider.save.y],
]
  .map(([key, value]) => `--${key}:${value}`)
  .join(';');

export function finishEditor(m: GameModel) {
  const blocked = m.state.editorStored && !m.canFinishLater;
  const title = blocked
    ? m.state.editorSlot === undefined
      ? unfinished
      : labels.TID_EDIT_MODE_CANNOT_SAVE
    : m.canFinishLater
      ? labels.TID_EDIT_MODE_FINISH_LATER
      : 'Save layout and exit (Esc)';
  return `<div class="editor-finish">
    ${button('edit-done', html(m.canFinishLater ? labels.TID_EDIT_MODE_FINISH_LATER : save), m.canFinishLater ? 'editor-save editor-later' : 'editor-save', `${blocked ? 'disabled' : ''} title="${html(title)}"`)}
    ${button('edit-discard', html(discard), 'editor-discard', 'title="Cancel editing"')}
  </div>`;
}

export function saveDecision(m: GameModel) {
  const slot = m.state.editorSlot;
  const layout = slot === undefined ? undefined : m.layouts[slot];
  const name = html(layout?.name ?? '');
  const count = m.editorInventory.length;
  const result = m.canFinishLater
    ? `${name} will keep ${count} building${count === 1 ? '' : 's'} in inventory. Your active village stays in place.`
    : m.editingInactiveSlot
      ? `Save ${name} and return to the active village.`
      : `Save ${name} as your active village.`;
  return {
    body: `<div class="modal-body"><div><p id="save-layout-copy">${html(labels.TID_POPUP_EDIT_MODE_SAVE)}</p>
      <strong>${result}</strong></div></div>`,
    confirm: button(
      'edit-save-confirm',
      html(m.canFinishLater ? labels.TID_EDIT_MODE_FINISH_LATER : save),
      'decision-yes',
      'aria-describedby="save-layout-copy"',
    ),
  };
}

export function discardDecision() {
  return {
    body: `<div class="modal-body"><div><p id="discard-copy">${html(discardText)}</p>
      <strong>Building positions and defense settings will revert. Resource and decoration changes stay.</strong></div></div>`,
    confirm: button(
      'edit-discard-confirm',
      html(confirm),
      'decision-yes',
      'aria-describedby="discard-copy"',
    ),
  };
}

export function collectDecision() {
  return {
    body: `<div class="modal-body"><p id="collect-copy">${html(collectText)}</p></div>`,
    confirm: button(
      'edit-collect-confirm',
      html(confirm),
      'decision-yes',
      'aria-describedby="collect-copy"',
    ),
  };
}
export function removeBuilding(b: Building) {
  return buildingButton(
    'edit_remove',
    `edit-remove:${b.id}`,
    html(wallText.remove),
    'game-btn editor-remove',
    `aria-label="Remove ${html(BUILDINGS[b.kind].name)} to inventory"`,
  );
}

export function editorTray(m: GameModel, portrait: (kind: BuildingKind, level: number) => string) {
  const groups = new Map<string, { first: Building; count: number }>();
  for (const b of m.editorInventory) {
    const key = `${b.kind}-${b.level}-${b.constructing ? b.id : ''}`;
    const entry = groups.get(key);
    if (entry) entry.count++;
    else groups.set(key, { first: b, count: 1 });
  }
  const cards = Array.from(groups.values(), ({ first: b, count }) => {
    const name = html(BUILDINGS[b.kind].name);
    const label = `${name}, level ${b.level}, ${count} in inventory`;
    return button(
      `edit-pick:${b.id}`,
      `<img src="${portrait(b.kind, b.level)}" draggable="false" alt=""><b>×${count}</b><span>Lv. ${b.level}</span>`,
      'editor-card',
      `aria-label="${label}" title="${label}" data-stored="${b.id}"`,
    );
  });
  return `<section class="editor-tray" aria-label="Building inventory" title="${html(dragTip)}">
    ${button('edit-scroll:left', '', 'editor-prev', 'aria-label="Previous buildings"')}
    <div class="editor-cards">${cards.join('')}</div>
    ${button('edit-scroll:right', '', 'editor-next', 'aria-label="Next buildings"')}
  </section>`;
}

export function editorViews(m: GameModel, collapsed: boolean) {
  const pressed = {
    erase: m.editErase,
    walls: m.editWallsOnly,
    gaps: m.editCheckGaps,
    scout: m.editScoutView && !m.editCheckGaps,
  };
  const buttons = layout.map(({ name, label, style }) => {
    const state =
      name === 'move' || name === 'remove-all'
        ? m.buildings.length
          ? ''
          : ' disabled'
        : name === 'photo'
          ? ''
          : ` aria-pressed="${pressed[name]}"`;
    return button(
      name === 'move' ? 'edit-move-all' : 'edit-' + name,
      name === 'erase' && m.editErase ? html(eraseOn) : label,
      'editor-' + name,
      style + state,
    );
  });
  return `<aside class="editor-rail" aria-label="Layout tools" style="${dimensions}">
    ${button('editor-toggle', '', 'editor-handle', `aria-controls="editor-options" aria-label="${collapsed ? 'Show' : 'Hide'} layout tools" aria-expanded="${!collapsed}"`)}
    <div id="editor-options" ${collapsed ? 'hidden' : ''}>
      <div class="editor-views" role="group" aria-label="Village views">${buttons.join('')}</div>
      ${finishEditor(m)}
    </div>
  </aside>`;
}

export function villageShiftControls(preview: NonNullable<GameModel['moveAll']>) {
  const { dx, dy, issue } = preview;
  const step = (key: string, label: string) =>
    button('shift-village:' + key, '', 'shift-' + key, `aria-label="Move village ${label}"`);
  const moves = [
    dx ? `${Math.abs(dx)} ${dx > 0 ? 'southeast' : 'northwest'}` : '',
    dy ? `${Math.abs(dy)} ${dy > 0 ? 'southwest' : 'northeast'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return `<div class="village-shift" role="group" aria-label="${html(move)}">
      <div role="status" class="shift-note" data-blocked="${!!issue}">${html(issue || moves || move)}</div>
      <div class="shift-arrows">
        ${step('nw', 'northwest')}${step('ne', 'northeast')}
        ${step('sw', 'southwest')}${step('se', 'southeast')}
      </div>
      <div class="shift-actions">
        ${button('shift-cancel', '', 'shift-cancel', 'aria-label="Cancel village move"')}
        ${button('shift-confirm', '', 'shift-confirm', `aria-label="Confirm village move" ${issue || !moves ? 'disabled' : ''}`)}
      </div>
    </div>`;
}
