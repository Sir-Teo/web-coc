import { forecastWork } from '../game/work-forecast';
import { researchName } from '../game/laboratory';
import inventory from '../../reference/hud/inventory-19.json';
import { BUILDINGS, isSpellKind } from '../game/data';
import { buildingJobDetail } from '../game/builder-menu';
import { craftedName } from '../game/crafted-defenses';
import {
  MAGIC_ITEMS,
  MAGIC_ITEM_KINDS,
  type MagicItemKind,
  type MagicTarget,
} from '../game/magic-items';
import type { BookTarget, GameModel } from '../game/model';
import { HERO_KINDS, HERO_SOURCE, PET_DISPLAY } from '../game/native-hero-data';

export type InventoryBookTarget = {
  target: BookTarget;
  category: MagicTarget;
  action: string;
  key: string;
  name: string;
  detail: string;
  end: number;
};

/** All live Book destinations, with a stable identity and the actual pending level/job. */
export function magicBookTargets(m: GameModel): InventoryBookTarget[] {
  const targets: InventoryBookTarget[] = [];
  for (const b of m.state.buildings) {
    if (!b.upgradeEnd || b.upgradeEnd <= m.clock) continue;
    const module = b.moduleUpgrade;
    const moduleLevel = module ? (b.craftedModules?.[module.kind]?.[module.module] ?? 1) : '';
    targets.push({
      target: { building: b.id },
      category: 'building',
      action: `book-building:${b.id}`,
      key: `building.${b.id}.${b.level}.${b.improving ?? (b.constructing ? 'construct' : 'upgrade')}.${module?.kind ?? ''}.${module?.module ?? ''}.${moduleLevel}.${b.weaponLevel ?? ''}.${b.improving === 'guardian' ? buildingJobDetail(b) : ''}.${b.supercharge ?? ''}`,
      name: BUILDINGS[b.kind].name,
      detail: `${module ? `${craftedName(module.kind)} · ` : ''}${buildingJobDetail(b)}${b.constructing ? ` · Level ${b.level}` : ''} · Tile ${b.x}, ${b.y}`,
      end: b.upgradeEnd,
    });
  }
  const research = m.state.research;
  if (research && research.end > m.clock) {
    const spell = isSpellKind(research.kind),
      level = m.researchLevel(research.kind);
    targets.push({
      target: { research: true },
      category: spell ? 'spell' : 'troop',
      action: 'book-research',
      key: `research.${research.kind}.${level}`,
      name: researchName(research.kind),
      detail: `Research · Level ${level} → ${level + 1}`,
      end: research.end,
    });
  }
  for (const kind of HERO_KINDS) {
    const h = m.heroProgress(kind);
    if (h?.upgradeEnd && h.upgradeEnd > m.clock)
      targets.push({
        target: { hero: kind },
        category: 'hero',
        action: `book-hero:${kind}`,
        key: `hero.${kind}.${h.level}`,
        name: HERO_SOURCE[kind],
        detail: `Hero upgrade · Level ${h.level} → ${h.level + 1}`,
        end: h.upgradeEnd,
      });
  }
  const pet = m.state.pets?.research;
  if (pet && pet.end > m.clock) {
    const level = m.state.pets?.levels[pet.kind] ?? 1;
    targets.push({
      target: { pet: true },
      category: 'hero',
      action: 'book-pet',
      key: `pet.${pet.kind}.${level}`,
      name: PET_DISPLAY[pet.kind],
      detail: `Pet upgrade · Level ${level} → ${level + 1}`,
      end: pet.end,
    });
  }
  return targets.sort((a, b) => a.end - b.end);
}

// Forecast with the simulation's own completion rounding and additive helper
// rates. Advance a copy of the assigned helper and one private deadline only.
export function bookFinishAt(m: GameModel, job: InventoryBookTarget, seconds?: number) {
  const boost = 'pet' in job.target ? 'pets' : 'research' in job.target ? 'laboratory' : 'builders';
  const helperKind = boost === 'builders' ? 'builder' : 'lab';
  const helper = boost === 'pets' ? undefined : m.helper(helperKind);
  const target = helper?.job?.target;
  const assigned =
    target &&
    ('research' in target
      ? 'research' in job.target &&
        m.state.research?.kind === target.research &&
        m.researchLevel(target.research) === target.level
      : 'hero' in target
        ? 'hero' in job.target &&
          job.target.hero === target.hero &&
          m.heroProgress(target.hero)?.level === target.level
        : 'building' in job.target &&
          job.target.building === target.building &&
          m.state.buildings.find((b) => b.id === target.building)?.level === target.level);
  return forecastWork(m, boost, job.end, assigned ? helper : undefined, seconds).end;
}

export function magicInventoryView(
  m: GameModel,
  kind: MagicItemKind,
  jobs?: InventoryBookTarget[],
) {
  const definition = MAGIC_ITEMS[kind],
    effect = definition.effect;
  const held = m.magicItemCount(kind);
  const rune = m.runeFill(kind);
  const boost =
    'boost' in effect
      ? {
          kind: effect.boost,
          seconds: effect.seconds,
          multiplier: effect.multiplier,
          left: m.boostLeft(effect.boost),
          end: m.state.boosts?.[effect.boost]?.end,
          issue: m.potionUseIssue(kind),
        }
      : null;
  const matching =
    'finish' in effect
      ? (jobs ?? magicBookTargets(m)).filter((job) => effect.finish.includes(job.category))
      : [];
  const books = matching
    .filter((job) => m.booksFor(job.target)[0] === kind)
    .map((job) => ({ ...job, finishAt: bookFinishAt(m, job) }))
    .sort((a, b) => a.finishAt - b.finishAt);
  return {
    definition,
    held,
    space: Math.max(0, definition.max - held),
    surplus: Math.max(0, held - definition.max),
    rune,
    boost,
    books,
    reserved: kind === 'book-of-everything' ? matching.length - books.length : 0,
  };
}

export function inventoryStock(m: GameModel) {
  return MAGIC_ITEM_KINDS.map((kind) => {
    const effect = MAGIC_ITEMS[kind].effect;
    const running =
      'snack' in effect ? m.snackActive(kind) : 'boost' in effect && m.boostLeft(effect.boost) > 0;
    const held = m.magicItemCount(kind);
    return { kind, held, running, rank: (held ? 0 : 2) + (running ? 0 : 1) };
  });
}

export function magicInventorySummary(m: GameModel, stock = inventoryStock(m)) {
  let held = 0,
    owned = 0,
    active = 0;
  for (const item of stock) {
    held += item.held;
    if (item.held) owned++;
    if (item.running) active++;
  }
  return { held, owned, active };
}

// All static meshes share one sheet. A snack has its own consumable symbol.
export function inventoryIcon(kind: string) {
  const item = inventory.items[kind as keyof typeof inventory.items];
  const image = item
    ? `<img class="inventory-sheet" src="/${inventory.assets.items.path}" alt="" style="left:-${item.column * 100}%;top:-${item.row * 100}%">`
    : `<img src="/${MAGIC_ITEMS[kind].icon!.path}" alt="">`;
  return `<span class="inventory-icon">${image}</span>`;
}
