import { SQUADS, SQUAD_KEYS, isSquad, hasSquads, squadSpace, type SquadKind } from '../game/squads';
import { castlePlanView } from './recipe-castle';
import army from '../../reference/hud/army-19.json';
import { isSpellKind, SPELLS, TROOPS, type ResearchKind } from '../game/data';
import { emptyArmy, emptySpells, type ArmyPreset } from '../game/army';
import type { GameModel } from '../game/model';
import { isSiege } from '../game/special-troops';
import { quickArmyCapacity } from './quick-armies';
import { button, html, setText } from './menu-controls';
import { TROOP_ORDER, SPELL_ORDER } from './army-roster';
import { presetUnitFace, recipeCapacity } from './recipe-card';

const { labels } = army.recipe;
const kinds = [...TROOP_ORDER, ...SQUAD_KEYS, ...SPELL_ORDER];
const unitKeys = new Map<string, ResearchKind | SquadKind>(kinds.map((kind) => [kind, kind]));

/** Nothing in this working copy enters a village save until the player commits. */
export class RecipeEditor {
  readonly draft: ArmyPreset;
  constructor(
    readonly slot: number,
    readonly source: ArmyPreset | null,
    readonly deleting: boolean,
    name: string,
  ) {
    this.draft = source
      ? structuredClone(source)
      : { name, army: emptyArmy(), spells: emptySpells() };
    if (!deleting) this.draft.name = name;
  }

  private count(k: ResearchKind | SquadKind) {
    return isSpellKind(k) ? this.draft.spells[k] : (this.draft.army[k] ?? 0);
  }
  adjust(key: string, delta: number) {
    const k = unitKeys.get(key);
    if (!k || this.deleting || (delta !== 1 && delta !== -1)) return;
    const next = this.count(k) + delta;
    if (next < 0 || next >= (isSpellKind(k) ? 1000 : 10000)) return;
    if (isSpellKind(k)) this.draft.spells[k] = next;
    else this.draft.army[k] = next;
  }

  /** Keep the held button mounted. Recompute the three housing totals once,
   * then patch just the quantity, meters and buttons that changed state. */
  update(root: HTMLElement, m: GameModel, key: string) {
    const k = unitKeys.get(key);
    if (!k || this.deleting) return;
    const count = this.count(k);
    const row = root.querySelector<HTMLElement>(`[data-recipe-unit="${k}"]`);
    if (!row) return;
    setText(row.querySelector('output'), String(count));
    const minus = row.querySelector<HTMLButtonElement>('[data-minus]')!;
    if (minus.disabled !== !count) minus.disabled = !count;
    const meters = quickArmyCapacity(m, this.draft.army, this.draft.spells);
    for (const v of meters) {
      const meter = root.querySelector<HTMLElement>(`[data-quick-capacity="${v.kind}"]`)!;
      if (Number(meter.dataset.amount) === v.amount && Number(meter.dataset.limit) === v.limit)
        continue;
      meter.dataset.amount = String(v.amount);
      meter.dataset.limit = String(v.limit);
      meter.dataset.capacityState = v.state;
      meter.title = `${v.label} ${v.amount} / ${v.limit}`;
      setText(meter.querySelector('b'), `${v.amount}/${v.limit}`);
      root.querySelectorAll<HTMLButtonElement>(`[data-room="${v.kind}"]`).forEach((add) => {
        const full = Number(add.dataset.space) > v.limit - v.amount;
        if (add.disabled !== full) add.disabled = full;
      });
    }
    const issue = this.issue(m);
    setText(root.querySelector('.recipe-review-actions [role="status"]'), issue ?? '');
    const commit = root.querySelector<HTMLButtonElement>('[data-action="recipe-commit"]')!;
    if (commit.disabled !== !!issue) commit.disabled = !!issue;
  }

  private issue(m: GameModel) {
    if ((m.state.armyPresets?.[this.slot] ?? null) !== this.source)
      return 'This slot changed. Reopen it to review the new recipe.';
    if (this.deleting) return null;
    if (!hasSquads(this.draft.army) && !TROOP_ORDER.some((k) => this.draft.army[k]))
      return 'Add troops or a Siege Machine first.';
    return m.armyPreparationIssue(this.draft.army, this.draft.spells);
  }
  commit(m: GameModel) {
    if (this.issue(m)) return false;
    if (this.deleting) return !!this.source && m.deleteArmyPreset(this.slot, this.source);
    const { name, army, spells } = this.draft;
    return m.saveEditedArmyPreset(this.slot, this.source, name, army, spells);
  }

  markup(m: GameModel, image: (k: ResearchKind) => string) {
    const issue = this.issue(m);
    const title = this.deleting
      ? labels.remove
      : this.source
        ? labels.editing.replace('<army>', this.source.name)
        : labels.create;
    const meters = quickArmyCapacity(m, this.draft.army, this.draft.spells);
    const units = () =>
      kinds
        .flatMap((k) => {
          const count = this.count(k);
          const available = isSquad(k)
            ? !m.squadTrainingIssue(k)
            : isSpellKind(k)
              ? m.spellUnlocked(k)
              : m.troopUnlocked(k);
          if (!count && !available) return [];
          const name = html(
            isSquad(k) ? SQUADS[k].name : isSpellKind(k) ? SPELLS[k].name : TROOPS[k].name,
          );
          const meter = meters[isSpellKind(k) ? 1 : isSiege(k) ? 2 : 0];
          const space = isSquad(k)
            ? squadSpace(k, m.squadLevel(k))
            : isSpellKind(k)
              ? SPELLS[k].space
              : isSiege(k)
                ? 1
                : TROOPS[k].space;
          const room = available ? `data-room="${meter.kind}" data-space="${space}"` : '';
          const face = presetUnitFace(
            m,
            k,
            isSquad(k) ? '/' + SQUADS[k].icon : image(k),
            count,
            true,
          );
          const add = button(
            `recipe-adjust:${k},1`,
            face,
            'recipe-add',
            `data-repeat ${room} aria-label="Add one ${name}" aria-describedby="recipe-info-${k} recipe-count-${k} recipe-level-${k}" ${available && meter.amount + space <= meter.limit ? '' : 'disabled'}`,
          );
          const remove = button(
            `recipe-adjust:${k},-1`,
            '',
            'recipe-remove',
            `data-minus data-repeat aria-label="Remove one ${name}" aria-describedby="recipe-count-${k}" ${count ? '' : 'disabled'}`,
          );
          return `<div class="recipe-unit" data-recipe-unit="${k}">
            ${add}<strong>${name}</strong>
            <span id="recipe-info-${k}">${space} ${meter.kind === 'siege' ? 'slot' : 'space' + (space === 1 ? '' : 's')}</span>
            ${remove}
          </div>`;
        })
        .join('');
    return `<div class="modal-body recipe-workspace" id="preset-panel-army-presets" role="tabpanel" aria-labelledby="preset-tab-army-presets">
      <h2 tabindex="-1" id="recipe-editor-title">${html(title)}</h2>
      ${
        this.deleting
          ? `<p>${labels.confirm}</p><strong>Slot ${this.slot + 1} · ${html(this.draft.name)}</strong>`
          : `<label>${labels.rename}<input id="recipe-title" maxlength="32" autocomplete="off" value="${html(this.draft.name)}"></label>
        <p>Tap to add. Hold to repeat. Use applies the army.</p>`
      }
      ${recipeCapacity(meters, this.draft.castle ? castlePlanView(m, this.draft.castle).badge : '')}
      ${this.draft.castle && !this.deleting ? '<p>Editing keeps the saved Clan Castle plan.</p>' : ''}
      ${this.deleting ? '' : `<div class="recipe-units">${units()}</div>`}
      </div>
      <footer class="recipe-review-actions">
       <span role="status">${html(issue ?? '')}</span>
       ${button('recipe-dismiss', labels.cancel, 'game-btn stone')}
       ${button('recipe-commit', this.deleting ? 'Delete' : labels.save, this.deleting ? 'game-btn red' : 'recipe-action', issue ? 'disabled' : '')}
      </footer>`;
  }
}
