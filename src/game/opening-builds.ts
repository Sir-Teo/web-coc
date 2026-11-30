import type { BuildingKind } from './data';
import opening from '../../reference/hud/opening-gameplay.json' with { type: 'json' };

type Prompt = keyof typeof opening.prompts;
type BuildPrompt = Exclude<Prompt, 'shop' | 'place' | 'finish' | 'defend'>;
type Project = {
  instruction: BuildPrompt;
  welcome?: BuildPrompt;
  kind: BuildingKind;
  count: number;
  next: BuildPrompt;
  reward?: { resource: 'gold' | 'elixir'; amount: number };
};

/** The five construction goals between Payback and training, in mission order. */
export const openingBuilds: readonly Project[] = [
  { welcome: 'builderWelcome', instruction: 'builderShop', kind: 'builder', count: 2, next: 'collectorWelcome' },
  { welcome: 'collectorWelcome', instruction: 'collectorShop', kind: 'collector', count: 1, next: 'elixirWelcome' },
  { welcome: 'elixirWelcome', instruction: 'elixirShop', kind: 'elixirstorage', count: 1,
    next: 'goldWelcome', reward: { resource: 'elixir', amount: opening.storageRewards.elixir } },
  { welcome: 'goldWelcome', instruction: 'goldShop', kind: 'goldstorage', count: 1,
    next: 'goldGoblin', reward: { resource: 'gold', amount: opening.storageRewards.gold } },
  { instruction: 'barracksShop', kind: 'barracks', count: 1, next: 'trainWarriors' },
];

export type OpeningMission = Exclude<Prompt, 'shop' | 'place' | 'finish' | 'defend'> | 'cannon' | 'free';

export const openingMissionNames: readonly string[] = [
  'cannon', 'thanks', 'repair', 'payback', 'free', 'goldGoblin', 'trainWarriors', 'goblinForest',
  'nameChief', 'upgradeHall', 'hallComplete', 'builderAdvice',
  ...openingBuilds.flatMap(p => p.welcome ? [p.welcome, p.instruction] : [p.instruction]),
];

/** First-time village name. Keep the same canonical spelling in the HUD and exported saves. */
export function chiefNameIssue(name: string): 'short' | 'invalid' | null {
  if (/[\p{Cc}\p{Zl}\p{Zp}]/u.test(name)) return 'invalid';
  const letters = [...name.normalize('NFC').trim()];
  if (letters.length < 2) return 'short';
  if (letters.length > 15 || letters.every(letter => /[\p{Cf}\p{Zs}\p{M}]/u.test(letter))) return 'invalid';
  return null;
}
