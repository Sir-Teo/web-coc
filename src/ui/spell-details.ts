import descriptions from '../../reference/hud/unit-descriptions-19.json' with { type: 'json' };
import { SPELL_NAMES } from '../game/troop-progression';
import { SPELLS, type SpellKind } from '../game/data';
import type { GameModel } from '../game/model';

const spellText: Readonly<Record<string, string>> = descriptions;

export function spellDetailDescription(kind: SpellKind, fallback: string, currentRules = true) {
  return currentRules ? (spellText[SPELL_NAMES[kind]] ?? fallback) : fallback;
}

/** Availability uses the very same completed-factory and capacity checks as Brew. */
export function spellDetailAvailability(model: GameModel, kind: SpellKind) {
  const issue = model.spellTrainingIssue(kind);
  const room = model.spellRoom(kind);
  const prepared = model.state.spells[kind] ?? 0;
  const missing = Math.max(
    0,
    SPELLS[kind].space - (model.spellCapacity - model.spellHousing - model.queuedSpellHousing),
  );
  const state = issue ? 'locked' : room ? 'ready' : 'full';
  const label = issue ? 'Preparation locked' : room ? 'Ready to brew' : 'Not enough spell housing';
  const detail =
    issue?.message ??
    (room
      ? `Room for ${room} more`
      : `Need ${missing} more spell space${missing === 1 ? '' : 's'}. Remove spells or upgrade a Spell Factory.`);
  return { state, label, detail, room, prepared };
}
