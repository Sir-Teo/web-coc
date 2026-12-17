import { equipmentAbilityRow, type EquipmentVersion } from '../game/equipment-profile';
import { flag, num, seconds, type NativeRow } from '../game/native-data';
import { itemName, itemRow, itemStats } from '../game/native-hero-data';
import type { HeroSetup } from '../game/native-heroes';

type RepeatItem = { slug: string; level: number; uses: number; cooldown: number; duration: number };
// Deployment cards refresh throughout combat. Resolve each immutable item tier only once.
const profiles = new WeakMap<NativeRow, RepeatItem | null>();

export function repeatItem(hero: HeroSetup, version?: EquipmentVersion) {
  for (const { slug, level } of hero.items) {
    const tier = itemRow(slug, level, version);
    if (!profiles.has(tier)) {
      const row = itemStats(slug, level, version)
        .abilities.map((a) => equipmentAbilityRow(a.name, a.level, version))
        .find((a) => flag(a, 'ActiveAfterPlayerInput') && num(a, 'MaxActivations') > 1);
      profiles.set(
        tier,
        row
          ? {
              slug,
              level,
              uses: num(row, 'MaxActivations'),
              cooldown: seconds(row, 'ActivationCooldown'),
              duration: seconds(row, 'DeactivateAfterTime'),
            }
          : null,
      );
    }
    const item = profiles.get(tier);
    if (item) return item;
  }
}

export function activationInstructions(hero: HeroSetup) {
  const item = repeatItem(hero);
  if (!item)
    return 'Tap a deployed hero’s card to use their active ability once per attack. Passive equipment works automatically.';
  return `Tap the hero’s card to use ${itemName(item.slug)} up to ${item.uses} times. Each use lasts ${item.duration}s, followed by a ${item.cooldown}s cooldown. Only the first tap triggers other active equipment.`;
}
