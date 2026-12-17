import type { ArmyPreset, CastlePlan } from '../game/army';
import { armyFromLink, decodeSharedArmy, MAX_ARMY_CODE_LENGTH } from '../game/army-share';
import type { ResearchKind } from '../game/data';
import type { GameModel } from '../game/model';
import army from '../../reference/hud/army-19.json';
import { icon } from './icons';
import { lineupStacks } from './army-lineup';
import { button, html } from './menu-controls';
import { quickArmyCapacity } from './quick-armies';
import { heroTiles } from './recipe-card';
import { castlePlanView, saveSharedControls } from './recipe-castle';

export function sharedCode(input: string) {
  return armyFromLink(input) ?? input.trim();
}

export function sharedArmyHint(copy: boolean) {
  return copy
    ? 'Link ready to copy. Select the field to copy it manually.'
    : 'Paste an army link or code to preview it before replacing your current army.';
}

export function sharedArmyField(input: string, copy: boolean, preview: string) {
  return `<section class="army-import" id="quick-shared">
    <h3 id="quick-shared-heading" tabindex="-1" data-quick-heading>${icon('Download', 18)} Shared army</h3>
    <p id="shared-hint" class="quick-current-note" data-army-link-hint>${sharedArmyHint(copy)}</p>
    <div class="quick-link-field">
      <input id="army-code" aria-label="Army link" aria-describedby="shared-hint" inputmode="url" autocomplete="off" spellcheck="false" maxlength="${MAX_ARMY_CODE_LENGTH}" placeholder="Paste a Crown &amp; Clan or Clash army link" value="${html(input)}">
      ${button('army-code-clear', 'Clear link', 'game-btn stone', input ? '' : 'disabled')}
    </div>
    <div class="army-import-preview" aria-live="polite">${preview}</div>
  </section>`;
}

function counters(m: GameModel, p: ArmyPreset) {
  const values = quickArmyCapacity(m, p.army, p.spells);
  const castle = castlePlanView(m, p.castle);
  const badges = [
    ...values,
    {
      kind: 'cc',
      amount: castle.housing,
      label: 'Clan Castle troops',
      limit: castle.capacity,
      state: castle.housing > castle.capacity ? 'over-capacity' : 'available',
    } as const,
  ].map(({ kind, amount, limit, label, state }) => {
    const description =
      kind === 'cc' ? 'Clan Castle · ' + castle.description : `${label} ${amount} / ${limit}`;
    return `<span data-quick-capacity="${kind}" data-capacity-state="${state}" data-amount="${amount}" data-limit="${limit}" title="${description}" role="img" aria-label="${description}">
      <img src="/${army.assets[`shared-${kind}`].path}" alt=""><b>${amount}</b></span>`;
  });
  const [troops, spells, siege] = values;
  const spaces = (amount: number, family: string) =>
    `${amount} ${family} space${amount === 1 ? '' : 's'}`;
  const summary = `${spaces(troops.amount, 'troop')} · ${spaces(spells.amount, 'spell')}${siege.amount ? ` · ${siege.amount} siege` : ''}`;
  return { badges: badges.join(''), summary };
}

export function sharedArmyPreview(
  m: GameModel,
  input: string,
  art: (kind: ResearchKind) => string,
  heroes: (preset: ArmyPreset) => string,
  castle: (plan?: CastlePlan) => string,
) {
  const code = sharedCode(input);
  const decoded = code ? decodeSharedArmy(code) : null;
  if (!decoded)
    return `<p class="layout-import-summary${code ? ' bad' : ''}" data-army-import-state="${code ? 'invalid' : 'empty'}">${code ? 'This army link is damaged or unsupported.' : 'Preview an army link here before using it.'}</p>`;

  const { preset, notes } = decoded;
  const issue = m.armyPreparationIssue(preset.army, preset.spells);
  const { badges, summary } = counters(m, preset);
  const stacks = lineupStacks(m, preset, art);
  // Seven 50px cards fit the 366px roster inset in the phone layout.
  const cards = stacks.map(({ kind, label, count, level, family, image }) => {
    const description = html(`${count} × ${label} · Level ${level}`);
    return `<span role="listitem" data-composition-kind="${kind}" data-family="${family}" aria-label="${description}" title="${description}">
      <img src="${image}" alt="" draggable="false"><b>×${count}</b><small>${level}</small></span>`;
  });
  const copy = button(
    'army-import',
    army.shared.copy,
    'shared-copy',
    `aria-label="Copy · Use shared army" aria-describedby="shared-status"${issue ? ' disabled' : ''}`,
  );

  return `<div class="quick-shared-result" data-army-import-state="${issue ? 'blocked' : 'ready'}">
    <section class="shared-panel">
      <h4>${html(preset.name)}</h4>
      <div class="shared-strip" data-rows="${cards.length > 7 ? 2 : 1}" tabindex="0" role="list" aria-label="Shared army at your village levels">${cards.join('')}</div>
      <div class="shared-totals">${badges}${copy}</div>
    </section>
    <div class="shared-details">
      <p class="layout-import-summary">${summary}</p>
      <p id="shared-status" class="quick-status-message${issue ? ' bad' : ''}">${issue ? html(issue) : 'Ready to use. Copy replaces your current prepared army.'}</p>
      ${saveSharedControls(m)}
      <p class="shared-names">${stacks.map((s) => `${s.count} × ${html(s.label)}`).join(' · ')}</p>
      ${preset.heroes?.length ? heroTiles(preset) + heroes(preset) : ''}
      ${castle(preset.castle)}
      ${notes.length ? `<p class="preset-empty army-import-notes">${notes.map(html).join(' · ')}.</p>` : ''}
    </div>
  </div>`;
}
