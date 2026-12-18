import type { TroopKind } from '../game/data';
import { TROOPS } from '../game/data';
import type { GameModel } from '../game/model';
import { practiceDefense } from '../game/practice-defense';
import { actionCaption, buildingButton, castleText } from './building-menu';
import { button, html } from './menu-controls';

export function castleModeButton(m: GameModel) {
  const next = m.state.practiceDefense?.mode === 'sleep' ? 'guard' : 'sleep';
  return buildingButton(`castle_${next}`, `castle-mode:${next}`, actionCaption(`castle_${next}`, castleText[next]));
}

export function castleDefense(m: GameModel, image: (kind: TroopKind) => string) {
  const defense = practiceDefense(m.state);
  if (!defense || m.editing || m.battle || !m.clanCastle?.hp) return '';
  const { rows, used, capacity, setup } = defense;
  const cards = rows.map(({ kind, count, space, level }) => {
    const name = html(TROOPS[kind].name);
    return `<li>
      <img src="${image(kind)}" alt="">
      <div><strong>${name}</strong><small>Level ${level} · ${space} space</small></div>
      ${button(`castle-remove:${kind}`, '−', 'game-btn red', `aria-label="Remove ${name}" ${count ? '' : 'disabled'}`)}
      <b>${count}</b>
      ${button(`castle-add:${kind}`, '+', 'game-btn green', `aria-label="Add ${name}" ${used + space > capacity ? 'disabled' : ''}`)}
    </li>`;
  });
  const note = rows.length
    ? 'Practice uses the highest supported level you’ve researched.'
    : 'Research a supported defender to get started, such as a level 5 Balloon.';
  return `<section class="castle-defense" aria-label="Practice defense">
    <header><h3>Practice defense</h3><b aria-live="polite">${castleText[setup.mode]} · ${used}/${capacity}</b></header>
    <p>${setup.mode === 'sleep' ? 'Select Guard to activate defenders. ' : ''}${note}</p>
    ${cards.length ? `<ul>${cards.join('')}</ul>` : ''}
  </section>`;
}
