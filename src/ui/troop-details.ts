import descriptions from '../../reference/hud/unit-descriptions-19.json' with { type: 'json' };
import { TROOP_SOURCE } from '../game/native-units';
import type { TroopKind } from '../game/data';
import type { GameModel } from '../game/model';
import { isSiege, superOriginal } from '../game/special-troops';

export function troopDetailDescription(kind: TroopKind) {
  return descriptions[TROOP_SOURCE[kind]];
}

/** Status and capacity refer to the live village, never a temporary battle preview. */
export function troopDetailAvailability(model: GameModel, kind: TroopKind) {
  const issue = model.troopTrainingIssue(kind);
  const room = model.troopRoom(kind);
  const siege = isSiege(kind);
  const prepared = model.state.army[kind] ?? 0;
  const noCamp = !siege && model.capacity <= 0;
  const state = issue ? 'locked' : room ? 'ready' : 'full';
  const label = issue
    ? 'Training locked'
    : room
      ? 'Ready to train'
      : siege
        ? 'Siege reserve full'
        : noCamp
          ? 'No completed Army Camp'
          : 'Not enough housing';
  const detail =
    issue?.message ??
    (room
      ? `Room for ${room} more`
      : siege
        ? 'Remove a Siege Machine or upgrade the Workshop to make room.'
        : noCamp
          ? 'Build or finish an Army Camp to prepare troops.'
          : 'Remove troops or upgrade an Army Camp to make room.');
  const boostEnd = superOriginal(kind) ? (model.state.superBoosts?.[kind] ?? 0) : 0;
  return { state, label, detail, room, prepared, boostEnd: boostEnd > model.clock ? boostEnd : 0 };
}
