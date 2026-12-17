import army from '../../reference/hud/army-19.json' with { type: 'json' };
import { button, html } from './menu-controls';

const destinations = ['training-army', 'army-presets', 'cookbook'] as const;
type ArmyPage = (typeof destinations)[number];

export const savedRecipesTitle = army.navigation.tabs[1].label;

/** All three views use the same tabs. Keep Save a separate keyboard target
 * beside the first tab, outside the tablist, even though it shares its face. */
export function armyNavigation(page: ArmyPage, canSave = false) {
  const editing = page === 'training-army';
  const tabs = destinations.map((key, index) => {
    const active = key === page;
    const label = html(army.navigation.tabs[index].label);
    return button(
      key,
      label,
      'training-tab',
      `id="preset-tab-${key}" role="tab" aria-selected="${active}" tabindex="${active ? 0 : -1}" aria-controls="preset-panel-${key}"`,
    );
  });
  const save = editing
    ? button(
        'choose-army-slot',
        '',
        'training-save',
        `aria-label="Save army to a slot" title="${canSave ? 'Choose a slot for this army' : 'Add troops or a Siege Machine first'}"${canSave ? '' : ' disabled'}`,
      )
    : '';
  const close = button(
    editing ? 'close-drawer' : 'close',
    `<img src="/${army.navigation.closePath}" alt="" draggable="false">`,
    'close-btn training-close',
    `aria-label="${editing ? 'Close' : 'Close dialog'}"`,
  );
  return `<div class="training-header">
    <div class="preset-tabs" role="tablist" aria-label="Army recipes">${tabs.join('')}</div>
    ${save}${close}
  </div>`;
}
