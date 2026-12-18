import audit from '../../reference/troops/research-gaps-19.json' with { type: 'json' };

type Changes = Record<string, Record<number, Record<string, number[]>>>;
const changes: Changes = audit.changes;

export type TroopRules = { nativeTroopBalance19?: true; nativeMiteDamage19?: true };
export const currentTroops = (battle?: TroopRules | null) =>
  !battle || !!battle.nativeTroopBalance19;
export const revisedCharacter = (name: string) => Object.hasOwn(changes, name);

/** Apply differences after inheritance. Rows start at one, including Super Troops.
 * A removed numeric field (Knight decay) must explicitly override its old value. */
export function characterRow19<T extends Readonly<Record<string, string | number>>>(
  name: string,
  level: number,
  source: T,
): T {
  const diff = changes[name]?.[level];
  if (!diff) return source;
  const row: Record<string, string | number> = { ...source };
  for (const key in diff) row[key] = String(diff[key][1]);
  return row as T;
}
