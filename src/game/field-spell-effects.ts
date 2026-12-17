import source from '../../reference/field-spells/effects.json' with { type: 'json' };
import laboratory from '../../reference/troops/laboratory-17.json' with { type: 'json' };

// The APK declares the preceding tier's effect names on all six additional cast levels.
// Keep the new cast level for event matching, duration lookups and replay sampling.
export const FIELD_SPELL_PROFILES = { ...source.spells };
for (const [name, destination] of Object.entries(laboratory.spellRoster)) {
  const key = name as keyof typeof laboratory.spellRoster;
  const config = source.spells[key];
  const previous = config.levels.at(-1)!;
  Object.assign(FIELD_SPELL_PROFILES, {
    [key]: { ...config, levels: [...config.levels, { ...previous, level: destination.level }] },
  });
}

type SpellIdentity = { name: string; level: number };
function fieldSpellLevel(cast: SpellIdentity) {
  const levels:
    | readonly {
        level: number;
        retainSeconds?: number;
        deploy2DelaySeconds?: number;
        resolvedRevive?: boolean;
      }[]
    | undefined = FIELD_SPELL_PROFILES[cast.name as keyof typeof FIELD_SPELL_PROFILES]?.levels;
  return levels?.find((row) => row.level === cast.level);
}
/** Source-backed visual tails may survive long after the physical cast ends. */
export function fieldSpellHistoryUntil(cast: SpellIdentity & { castAt: number }) {
  return cast.castAt + (fieldSpellLevel(cast)?.retainSeconds ?? 0);
}
/** Used only by captured source presentation; earlier replay audio retains its former timing. */
export function fieldSpellDeploy2Delay(cast: SpellIdentity) {
  return fieldSpellLevel(cast)?.deploy2DelaySeconds ?? 0;
}

/** A source chain with no effects shares its parent's readiness and fallback handoff. */
export function fieldSpellPresentationName(name: string | undefined) {
  const children: Readonly<Record<string, string>> = source.silentChildren;
  return name === undefined ? undefined : (children[name] ?? name);
}

/** Revive success feedback is reconstructed from the actual restored body. */
export function fieldSpellUsesResolvedRevive(cast: SpellIdentity) {
  return fieldSpellLevel(cast)?.resolvedRevive === true;
}
