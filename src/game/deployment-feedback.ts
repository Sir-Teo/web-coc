import art from '../../reference/hud/deployment-target.json' with { type: 'json' };
import ring from '../../reference/hud/deployment-ring.json' with { type: 'json' };
import type { Battle, Unit } from './model';

export type DeploymentTarget = {
  kind: 'building' | 'defender' | 'ally';
  id: number;
  at: number;
};

type Drop = { id: number; x: number; y: number; at: number };
type Targets = { pending: Set<number>; visible: DeploymentTarget[]; drops: Drop[] };
const ringKinds = new Set(ring.kinds);
const soundOnlyKinds = new Set(ring.soundOnlyKinds);
const dropLifetime = Number(ring.emitter.MaxLife) / 1000;
const noDrops: readonly Drop[] = [];
const byBattle = new WeakMap<Battle, Targets>();
const empty: readonly DeploymentTarget[] = [];
const lifetime = art.frames / art.fps;

/** Only accepted player drops enter this list. Pets, summoned units and spells spawn elsewhere. */
export function noteDeployment(
  battle: Battle,
  unitId: number,
  freshTroop?: Unit,
): 'ring' | 'sound-only' | undefined {
  let state = byBattle.get(battle);
  if (!state) {
    state = { pending: new Set(), visible: [], drops: [] };
    byBattle.set(battle, state);
  }
  state.pending.add(unitId);
  if (!freshTroop) return;
  if (soundOnlyKinds.has(freshTroop.kind)) return 'sound-only';
  if (!ringKinds.has(freshTroop.kind)) return;
  state.drops.push({ id: unitId, x: freshTroop.x, y: freshTroop.y, at: battle.elapsed });
  return 'ring';
}

/** Observe combat's assigned target once, after the attackers have taken their turn. */
export function advanceDeploymentTargets(battle: Battle) {
  const state = byBattle.get(battle);
  if (!state) return;
  for (let i = state.visible.length - 1; i >= 0; i--)
    if (battle.elapsed - state.visible[i].at >= lifetime) state.visible.splice(i, 1);
  let expired = 0;
  while (
    expired < state.drops.length &&
    battle.elapsed - state.drops[expired].at + 1e-9 >= dropLifetime
  )
    expired++;
  if (expired) state.drops.splice(0, expired);
  if (state.pending.size) {
    const waiting = new Set<number>();
    for (const unit of battle.units) {
      if (!state.pending.has(unit.id)) continue;
      const id = unit.defenderTarget ?? unit.healTarget ?? unit.target;
      if (id == null) {
        if (unit.hp > 0 && !unit.native?.recalled) waiting.add(unit.id);
        continue;
      }
      const kind =
        unit.defenderTarget !== undefined
          ? 'defender'
          : unit.healTarget !== undefined
            ? 'ally'
            : 'building';
      const current = state.visible.find((target) => target.kind === kind && target.id === id);
      if (current) current.at = battle.elapsed;
      else state.visible.push({ kind, id, at: battle.elapsed });
    }
    state.pending = waiting;
  }
  if (!state.visible.length && !state.pending.size && !state.drops.length) byBattle.delete(battle);
}

export function deploymentDrops(battle: Battle | null): readonly Drop[] {
  return battle && !battle.finished ? (byBattle.get(battle)?.drops ?? noDrops) : noDrops;
}

export function deploymentTargets(battle: Battle | null): readonly DeploymentTarget[] {
  return battle && !battle.finished ? (byBattle.get(battle)?.visible ?? empty) : empty;
}

/** Keyframes restore the short visual history without adding presentation fields to saved battles. */
export function cloneBattleForReplayFrame(battle: Battle) {
  const copy = structuredClone(battle);
  const state = byBattle.get(battle);
  if (state) byBattle.set(copy, structuredClone(state));
  return copy;
}

export function deploymentTargetFrame(age: number, reduced: boolean) {
  const frame = Math.floor(age * art.fps + 1e-8);
  if (frame < 0 || frame >= art.frames) return undefined;
  return reduced ? art.labels.AppearEnd : frame;
}
