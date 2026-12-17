import { battleMapSize } from '../src/game/grid';
import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { BUILDINGS, TROOPS, TROOP_KEYS, maxTroopLevel } from '../src/game/data';
import { SWEEPER } from '../src/game/air-control-stats';
import {
  NATIVE_CAMPAIGN,
  freshNativeCampaign,
  nativeCampaignIssues,
  nativeDefendingHeroes,
} from '../src/game/native-campaign';
import { practiceLevelAt } from '../src/game/practice-mode';
import { developedSave } from './fixtures/developed-village';

const playable = NATIVE_CAMPAIGN.flatMap((s, i) =>
  nativeCampaignIssues(i).length ? [] : [{ name: s.name, index: i }],
);
/** Ten simulated minutes at the 0.05 s step with no change in destruction. */
const STALL_STEPS = 12000;
/**
 * Wall-clock budget per stage, separate from the simulation bounds above. The slowest stage
 * (Warden's Folly, which used to run the full 48,000-step cap) measured 19.6 s alone and about
 * 20.4 s beside the rest of the suite; with the stall bound it needs roughly a quarter of that.
 * The budget leaves room for a contended CI runner without hiding a genuinely stuck loop.
 */
const SWEEP_TIMEOUT_MS = 60_000;
export const armies = [
  { name: 'ground', units: { swordsman: 30, archer: 30, giant: 8, wizard: 8, wallbreaker: 4 } },
  { name: 'air', units: { balloon: 12, dragon: 4 } },
  { name: 'resources', units: { goblin: 40, giant: 8, wallbreaker: 6, healer: 2 } },
];
/**
 * Every playable native stage against one army. Each army has its own test file, so the
 * sweep (the longest job in the suite by far) runs on three workers instead of one.
 */
export function nativeCombatSweep(army: (typeof armies)[number]) {
  describe.each(playable)('native combat: $name', ({ index }) => {
    it(
      `resolves a ${army.name} army on the complete native layout`,
      () => {
        const { units } = army;
        const began = performance.now();
        const m = new GameModel(developedSave());
        m.state.nativeCampaign = freshNativeCampaign();
        m.state.nativeCampaign.stars.fill(1);
        m.state.army = { ...emptyArmy(), ...units };
        m.state.spells = emptySpells();
        m.state.king = undefined;
        m.state.troopLevels = Object.fromEntries(
          TROOP_KEYS.map((k) => [k, maxTroopLevel(k)]),
        ) as typeof m.state.army;
        // A Practice level opens at its own Town Hall and fights with the army it provides.
        const drill = practiceLevelAt(index);
        if (drill) m.townhall!.level = Math.max(m.townhallLevel, drill.townHall);
        m.startCampaign(index);
        m.discardRecording();
        const b = m.battle!;
        const minX = Math.min(...b.buildings.map((v) => v.x)),
          minY = Math.min(...b.buildings.map((v) => v.y));
        const maxX = Math.max(...b.buildings.map((v) => v.x + BUILDINGS[v.kind].size)),
          maxY = Math.max(...b.buildings.map((v) => v.y + BUILDINGS[v.kind].size));
        // One drop point outside each side of the base. A layout that reaches the board edge has
        // no room on that side, so only the sides that are actually free are used.
        const mapSize = battleMapSize(b);
        const tile = (value: number) => Math.min(mapSize - 1, Math.max(1, Math.round(value)));
        const points = (
          [
            [minX - 2, (minY + maxY) / 2],
            [(minX + maxX) / 2, minY - 2],
            [maxX + 2, (minY + maxY) / 2],
            [(minX + maxX) / 2, maxY + 2],
          ] as const
        )
          .map(([x, y]) => [tile(x), tile(y)] as const)
          .filter(([x, y]) => !m.deployBlocked(x, y));
        // A village drawn to the board's edge leaves no room beside it; scan for anywhere legal.
        if (!points.length)
          for (let x = 1; x < mapSize && !points.length; x++)
            for (let y = 1; y < mapSize && !points.length; y++)
              if (!m.deployBlocked(x, y)) points.push([x, y] as const);
        expect(
          points.length,
          `${NATIVE_CAMPAIGN[index].name} has no free drop point`,
        ).toBeGreaterThan(0);
        let deployed = 0;
        // Practice supplies heroes too. Leaving them in hand keeps a Healer-only battle
        // open correctly: the player still has offensive deployments available.
        for (const hero of b.nativeHeroes ?? []) {
          const [x, y] = points[deployed++ % points.length];
          expect(m.deployNativeHero(hero.kind, x, y), `${hero.kind} at ${x},${y}`).toBe(true);
        }
        for (const k of TROOP_KEYS) {
          m.activeTroop = k;
          const count = b.remaining[k];
          for (let i = 0; i < count; i++) {
            const [x, y] = points[deployed++ % points.length];
            expect(m.deploy(x, y), `${k} at ${x},${y}`).toBe(true);
          }
        }
        // Spend the provided spells that can continue fighting after the deployed army dies.
        // Support spells can remain unused without keeping the battle open.
        if (drill)
          for (const kind of ['lightning', 'earthquake', 'skeleton', 'bat'] as const) {
            const count = b.spells[kind];
            m.activeSpell = kind;
            for (let i = 0; i < count; i++)
              expect(m.castSpell((minX + maxX) / 2, (minY + maxY) / 2), kind).toBe(true);
          }
        // Campaign raids have no timer: a lone survivor chipping through a village out of every
        // remaining defense's reach can need half an hour. The cap only guards against stalls,
        // and a battle that ends earlier leaves the loop immediately. A stalemate also ends it:
        // on Warden's Folly the last Archer's arrows are repaired by a Defending Builder as fast
        // as they land, so ten simulated minutes without any destruction mean the attack is over.
        let lastDestruction = b.destruction,
          stalledSince = 0;
        const lastPushedAt = new Map<number, number>();
        for (let step = 0; step < 48000 && !b.finished; step++) {
          m.step(0.05);
          for (const unit of b.units)
            if (unit.hp > 0 && unit.airPush) lastPushedAt.set(unit.id, b.elapsed);
          if (b.destruction !== lastDestruction) {
            lastDestruction = b.destruction;
            stalledSince = step;
          } else if (step - stalledSince >= STALL_STEPS) break;
        }
        if (performance.now() - began > 1000)
          console.log(
            JSON.stringify({
              stage: NATIVE_CAMPAIGN[index].name,
              elapsed: b.elapsed,
              finished: b.finished,
              destruction: b.destruction,
              wallMs: performance.now() - began,
              survivors: b.units
                .filter((u) => u.hp > 0)
                .map((u) => ({ kind: u.kind, x: u.x, y: u.y, target: u.target })),
            }),
          );
        // A campaign raid has no timer, so an attack that cannot finish the village is a real
        // outcome: the player ends it. What must never happen is a village that goes nowhere,
        // leaves a crowd standing, or refuses to settle when the battle is ended.
        const survivors = b.units.filter((u) => u.hp > 0).length;
        const where = `${b.elapsed}s, ${b.destruction}%, ${survivors} survivors`;
        if (!b.finished) {
          expect(b.destruction, where).toBeGreaterThan(0);
          if (survivors > 2) {
            // A surviving Sweeper can hold a flying army indefinitely. Require actual
            // recent displacement of every survivor attacking a still-firing target;
            // a stationary crowd or a ground-routing failure must still fail.
            const recent = b.elapsed - 3 * SWEEPER.rate,
              firingSweepers = new Set(
                b.buildings
                  .filter(
                    (v) =>
                      v.kind === 'airsweeper' &&
                      v.hp > 0 &&
                      (b.airSweepers?.[v.id]?.shots.at(-1)?.at ?? -Infinity) >= recent,
                  )
                  .map((v) => v.id),
              );
            // On Kettledrum Keep two Builders restore 140 HP/s against three
            // Archers' 138 DPS. Verify recent attacks AND repairs on the same
            // target, so an idle group cannot pass just because a Builder lives.
            const repaired = new Set(
              b.late?.defendingBuilder?.builders.flatMap((builder) =>
                builder.repairs
                  .filter((repair) => repair.at >= recent && repair.amount > 0)
                  .map((repair) => repair.targetId),
              ),
            );
            for (const unit of b.units.filter((u) => u.hp > 0)) {
              if (repaired.has(unit.target ?? -1)) {
                expect(unit.attacking, where).toBe(true);
                expect(unit.native?.lastAttackAt ?? -Infinity, where).toBeGreaterThanOrEqual(
                  recent,
                );
                continue;
              }
              expect(TROOPS[unit.kind].flying, where).toBe(true);
              expect(lastPushedAt.get(unit.id) ?? -Infinity, where).toBeGreaterThanOrEqual(recent);
              expect(firingSweepers.has(unit.target ?? -1), where).toBe(true);
            }
          }
          m.finishBattle();
          expect(b.finished, where).toBe(true);
        }
        expect(Number.isFinite(b.destruction)).toBe(true);
        expect(b.result?.trophies).toBe(0);
        expect(
          b.defenders?.every(
            (d) =>
              d.kind === 'skeleton' ||
              // Heroes the source posts on defence, at the level it names.
              (d.kind === 'hero' &&
                nativeDefendingHeroes(index).some(
                  (h) => h.kind === d.hero && h.level === d.level,
                )) ||
              // Ghost Traps release Royal Ghosts; secondary troops and summons have a parent defender.
              (d.kind === 'royalghost' &&
                b.buildings.some((v) => v.id === d.sourceId && v.npc === 'ghost-trap')) ||
              // Town Hall Guardians and Defending Builders belong to the building they came from.
              ((d.kind === 'guardian' || d.kind === 'repairer') &&
                b.buildings.some((v) => v.id === d.sourceId)) ||
              ('parentId' in d &&
                d.parentId !== undefined &&
                b.defenders!.some((p) => p.id === d.parentId)) ||
              b.garrisons?.some(
                (g) =>
                  g.castleId === d.sourceId &&
                  g.troops.some((t) => t.kind === d.kind && t.level === d.level),
              ),
          ) ?? true,
        ).toBe(true);
      },
      SWEEP_TIMEOUT_MS,
    );
  });
}
