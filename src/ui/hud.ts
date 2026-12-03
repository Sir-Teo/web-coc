import { multiplayerMenu, matchInformation, type MatchHelp } from './multiplayer-menu';
import { magicInventory, scoutingHeroBoostDialog, useOffers, type InventoryReview } from './magic-inventory';
import inventorySource from '../../reference/hud/magic-inventory.json';
import { chiefsJourney, mountChiefsJourney } from './chiefs-journey';
import { html } from './html';
import { archerTowerDemonstration } from './archer-tower-demonstration';
import { cannonDemonstration } from './cannon-demonstration';
import { labels as buildingLabels } from '../../reference/hud/producer-info.json';
import { guardianMenu, type GuardianReview } from './guardian-menu';
import weaponSource from '../../reference/hud/town-hall-weapon.json';
import laboratoryMenu from '../../reference/hud/laboratory.json';
import hallCommands from '../../reference/hud/town-hall-commands.json';
import { HOME_SCENERIES, homeScenery } from '../game/home-scenery';
import wallCommands from '../../reference/hud/wall-commands.json';
import resourceJobs from '../../reference/hud/resource-jobs.json';
import gemDialogSource from '../../reference/hud/gem-dialog.json';
import { MAGIC_SHIELD, shieldTime, shieldOffer, type ShieldOffer } from '../game/magic-shield';
import { homeShield, shieldScreen, shieldShopCards, shieldPrompt, playShieldExit, updateShieldStatus, updateShieldOffer } from './shield-screen';
import homeNews from '../../reference/hud/home-news.json';
import paybackArt from '../../reference/hud/payback.json';
import openingDialogue from '../../reference/hud/opening.json';
import openingGameplay from '../../reference/hud/opening-gameplay.json';
import openingForms from '../../reference/hud/opening-forms.json';
import { SOURCE_NAME, sourceCount, TOWNHALL_TIERS } from '../game/townhall-catalog';
import { chiefNameIssue } from '../game/opening-builds';
import raidPlacement from '../../reference/hud/raid-placement.json' with { type: 'json' };
import darkCloudsText from '../../reference/hud/dark-clouds-setting.json';
import deploymentText from '../../reference/hud/deployment-settings.json';
import { displayKeys, deploymentSize, readDisplayPreferences, storeDisplayChoice } from './display-preferences';
import armyActions from '../../reference/hud/army-actions.json';
import battleExit from '../../reference/hud/battle-exit.json';
import raidResultText from '../../reference/hud/raid-result.json';
import attackLogText from '../../reference/hud/attack-log.json';
import { homeLeaderboard, leagueScreen, type LeagueView } from './league-screen';
import { goblinMapMarkup, goblinMapScore } from './goblin-map';
import { buildingPortrait } from './building-portrait-art';
import {
  clashStarsMarkup,
  xpStarSvg,
} from './clash-emblems';
import { BattleStarAward } from './battle-star-award';
import { CloudTransition } from './cloud-transition';
import {
  battleStarMilestones,
  campaignBiome,
  deployedArmySummary,
  leagueLabel,
  leagueTier,
  nextReplayEventTime,
  numericStatBarMarkup,
  replayTimelineMarkers,
  statBarMarkup,
} from './rea-helpers';
import { heroRosterIcon, rosterIcon } from './roster-art';
import { eternalTomeRemaining } from './eternal-tome-feedback';
import { rageVialRemaining } from './rage-vial-feedback';
import { castleCapacity, castleDonationLevel, castleRoom, castleSpace, changeCastleUnit, fitCastleRequest, castleReinforcements } from '../game/castle-request';
import { castlePurchaseMarkup, castleSelectionMarkup } from './castle-selection';
import castleLabels from '../../reference/hud/castle-selection.json';
import { siegeCargoCapacity, type SiegeCargoEntry } from '../game/siege-cargo';
import { armyFromLink, armyLink, decodeSharedArmy } from '../game/army-share';
import { flameFlingerBurstStats } from '../game/native-flame-flinger';
import { troopLauncherStats } from '../game/native-troop-launcher';
import { superDragonBurstStats } from '../game/native-super-dragon';
import { spellCombatGuide } from './spell-combat-guide';
import { isSiege, superOriginal, superMinimum, superLicence, superLevelOffset } from '../game/special-troops';
import { phoenixLifeFraction } from '../game/native-status';
import { SPELL_NAMES } from '../game/troop-progression';
import researchScreen from '../../reference/hud/research-screen.json';
import './research-screen.css';
import { nativeUnitStats, TROOP_SOURCE } from '../game/native-units';
import { SPLIT_HOG_KINDS, isSplitHog, type DeployTroopKind } from '../game/recalled-split-troops';
import { mortarAsset, mortarBodyMode } from '../game/mortar-art';
import { mortarDemonstration } from './mortar-demonstration';
import { archerTowerPortrait } from './archer-tower-portrait';
import { positionHudToast } from './hud-toast';
import { visibleInterval } from './visible-interval';
import { infernoStats } from '../game/inferno-weapon';
import { cannonIconAsset } from '../game/cannon-art';
import { darkStorageCapacity } from '../game/dark-storage-stats';
import { collectorProduction, isCollector, producerBoost, type ProducerBoostQuote } from '../game/collector-production';
import { campaignStage } from '../game/campaign-catalog';
import { campaignAmount, campaignResourceKeys, type CampaignResource } from '../game/campaign-loot';
import {
  NATIVE_CAMPAIGN,
  NATIVE_COMBAT,
  goblinMap,
  goblinField,
  nativeBuildings,
  nativeCampaignPending as campaignPending,
} from '../game/native-campaign';
import { sweeperStats } from '../game/air-control-stats';
import {
  flag as sourceFlag,
  nativeRow,
  num as sourceNumber,
  seconds as sourceSeconds,
  tiles as sourceTiles,
} from '../game/native-data';
import { XBOW, xbowRange } from '../game/xbow-stats';
import {
  EQUIPMENT_LEVELS,
  oreCapacity,
  ORES,
  ORE_KEYS,
  validEquipmentKind,
  type EquipmentKind,
  type OreKind,
} from '../game/equipment';
import { campCapacity } from '../game/camp-stats';
import { spellFactoryCapacity } from '../game/facility-progression';
import { BOMB_TOWER, bombTowerDeathDamage } from '../game/bomb-tower';
import { WIZARD_TOWER_PROJECTILES, wizardTowerProjectileTier } from '../game/wizard-tower-stats';
import {
  SKELETON_TRAP,
  skeletonCount,
  skeletonSpawnLevel,
  skeletonStats,
} from '../game/skeleton-stats';
import {
  maxSpellLevelFor,
  SPELL_LEVELS,
  HEAL_PULSES,
  freezeSeconds,
  jumpSeconds,
  cloneHousing,
  CLONE_LIFETIME,
  recallHousing,
  reviveFraction,
  HEAL_HERO_MULTIPLIER,
  SPELL_PULSE_INTERVAL,
  RAGE_LINGER,
} from '../game/spell-progression';
import { OBSTACLES } from '../game/obstacles';
import { DECORATIONS, DECORATION_KINDS, DECORATION_TEXTS } from '../game/decorations';
import { traderWeekEnds, type TraderOffer } from '../game/trader';
import { GEM_TEXTS, TREASURE_PACKS, type GemResource, type TreasurePack } from '../game/gem-costs';
import {
  BUILDER_MENU_TEXTS,
  builderMenu,
  buildingJobDetail,
  type BuilderOption,
} from '../game/builder-menu';
import Phaser from 'phaser';
import { pendingHeroRevive } from '../game/revive-targets';
import { chooseRecipeHeroPart, heroFields, type HeroField, type RecipeHeroPicker } from '../game/recipe-heroes';
import { HeroPortraitMotion, heroPortraitMarkup } from './hero-portrait-motion';
import { resourceBuildingInfo, fieldJobFooter, buildingInfoTitle } from './producer-info';
import { producerChargeReview } from './producer-supercharge';
import { infoPageButtons, recipeChoiceDetail } from './recipe-choice-detail';
import { recipeHeroPickerMarkup, recipeHeroRoster, syncRecipeHeroScroll } from './recipe-hero-picker';
import { bindRecipeReorder } from './recipe-reorder';
import { TROOP_ORDER, SPELL_ORDER, spellUnlockLabel } from './army-roster';
import {
  troopAttackTargets,
  troopCombatGuide,
  troopSummonsOnly,
  troopFavoriteTarget,
  troopMovement,
} from './troop-combat-guide';
import {
  TROOP_UNLOCK,
  SPELL_UNLOCK,
  facilityUnlocks,
  spellFactory,
  troopFacility,
} from '../game/army-unlocks';
import {
  parseReplayFile,
  replayFileText,
  MAX_REPLAY_FILE_BYTES,
  REPLAY_FILE_NAME,
} from '../game/replay-file';
import { deliverFile } from './share-file';
import { Fullscreen, safariTab } from './fullscreen';
import { typingTarget } from './keyboard';
import { compatibleReplayVersion, REPLAY_SPEEDS } from '../game/replay';
import { heroNextRequirement, heroUpgradeCost, heroUpgradeSeconds } from '../game/heroes';
import {
  HERO_KINDS,
  validHero,
  HERO_SOURCE,
  PET_DISPLAY,
  PET_KINDS,
  heroItems,
  heroLevelCap as nativeHeroLevelCap,
  heroPortraitImage,
  heroSlots as nativeHeroSlots,
  heroTownHallScale,
  heroUnlockHall,
  heroUnlockTownHall,
  heroUpgradeQuote as nativeHeroUpgradeQuote,
  itemLevelCap,
  itemMaxLevel,
  itemName as nativeItemName,
  itemRarity,
  itemStats as nativeItemStats,
  itemUpgradeCost,
  itemUnlockBlacksmith,
  petLevelCap,
  petMaxLevel,
  petUnlockHouse,
  petUpgradeQuote,
  validPet,
  validItem,
  itemHero,
  type HeroKind,
  type PetKind,
} from '../game/native-hero-data';
import {
  JOURNEY_QUEST_STARS,
  JOURNEY_TIERS,
  JOURNEY_TOWN_HALL,
  questTarget,
  type JourneyReward,
} from '../game/heroes-journey';
import { MAGIC_ITEMS, MAGIC_ITEM_KINDS } from '../game/magic-items';
import {
  HELPER_COOLDOWN_SECONDS,
  CONVERT_RESOURCES,
  HELPER_KINDS,
  alchemistCap,
  alchemistOutput,
  helperInfo,
  helperLevel,
  helperMaxLevel,
  helperName,
  helperReady,
  helperWorkEnd,
  helperWorking,
  type ConvertResource,
  type HelperKind,
  type HelperTarget,
} from '../game/helpers';
import {
  CRAFTED_KINDS,
  MODULE_MAX_LEVEL,
  craftedArt,
  craftedArtTier,
  craftedLevel,
  craftedModules,
  craftedName,
  craftedStats,
  moduleUpgrade,
  validCraftedKind,
  type CraftedKind,
  type ModuleLevels,
} from '../game/crafted-defenses';
import { LEGACY_ITEM } from '../game/native-hero-village';
import { heroAbilityHeal, heroStatsFor, type NativeBattleHero } from '../game/native-heroes';
import { BUILDING_LEVELS, requiredTownHall } from '../game/progression';
import {
  armySpace, castleTroopSpace,
  emptyArmy,
  emptySpells,
  spellSpace,
  unitsThatFit,
  type ArmyPreset,
  type ArmySection,
  type CastleRequest,
} from '../game/army';
import { ARMY_RECIPE_TEXTS, COOKBOOK_TOWN_HALL, FIRST_RECIPE_TOWN_HALL, type ArmyRecipe } from '../game/army-recipes';
import { PRACTICE_LEVELS, PRACTICE_TEXTS, practiceLevelAt, type PracticeLevel } from '../game/practice-mode';
import { builderHutWeapon } from '../game/builder-hut-stats';
import { goblinWeaponFor } from '../game/late-goblin-buildings-stats';
import { NPC_BUILDINGS } from '../game/npc-buildings';
import {
  BUILDINGS,
  BUILDING_KEYS,
  townHallCapacity,
  buildPrice,
  buildingHp,
  TROOPS,
  TROOP_KEYS,
  SPELLS,
  TROOP_HOTKEYS,
  SPELL_HOTKEYS,
  maxTroopLevel,
  researchLevelForLab,
  asset,
  defenseDamage,
  defenseDps,
  trapDamage,
  trapStats,
  isSpellKind,
  springCapacity,
  unlockTownHall,
  MAX_TOWNHALL,
  storageCapacity,
  isDefense,
  producedResource,
  hasFieldCommands,
  isStorage,
  MAP_CURSOR_KEY,
  BUILDING_LIST_KEY,
  type BuildingKind,
  type Resource,
  type TroopKind,
  type SpellKind,
  type ResearchKind,
} from '../game/data';
import {
  GameModel,
  buildingJobName,
  formatTime,
  BATTLE_SECONDS,
  PREP_SECONDS,
  DEPLOYMENT_BOUNDARY_WARNING,
  SPELL_BOUNDARY_WARNING,
  timedBattle,
  EPIC_ITEM_GEMS,
  raidHeroes,
  type RaidRecord,
  type Battle,
  type Building,
  type Save,
  type Unit,
} from '../game/model';
import {
  nativeGearedWeapon,
  usesGearedWeapon,
  isCannonMode,
  isGearMode,
  nativeWeapon,
  spellTowerModes,
  townHallWeaponUpgrade,
  type SpellTowerMode,
} from '../game/native-defense-stats';
import {
  MERGED_KINDS,
  gearUpQuote,
  isGearable,
  isMergedKind,
  mergeInputs,
  mergeQuote,
  townHallMergeInputs,
  type GearableKind,
  type MergedKind,
} from '../game/native-merges';
import { superchargeCount, superchargeQuote } from '../game/native-supercharge';
import { GUARDIAN_KINDS, type GuardianKind } from '../game/native-guardians';

const SPELL_TOWER_LABEL: Record<SpellTowerMode, string> = {
  rage: 'Rage',
  poison: 'Poison',
  invisibility: 'Invisibility',
  earthquake: 'Earthquake',
};
import { BATTLE_READY_RETRY, VillageScene } from '../game/scene';
import { AudioManager } from '../game/audio';
import {
  saveFileName,
  saveFileText,
  forgetReplacedVillage,
  keepReplacedVillage,
  replacedVillage,
  parseSaveFile,
  saveGame,
  MAX_SAVE_FILE_BYTES,
} from '../game/save';
import { STAR_BONUS_STARS, TOWN_HALL_BOOST_MULTIPLIER, TREASURY_RESOURCES } from '../game/leagues';
import { icon, resource, coin, elixir, gem } from './icons';
import { applyMotionPreference } from './motion';
import { offlineStatus, retryOfflineWarm, watchOfflineStatus } from '../offline';
import { ACHIEVEMENTS, UNAVAILABLE_ACHIEVEMENTS } from '../game/achievements';
import { musicScene, openingMusicScene, MUSIC_VOLUME } from '../game/music';
import { decodeLayout, layoutFromLink, layoutLink } from '../game/layout-share';
import {
  STARTER_END_TEXT,
  STARTER_MAX_POINTS,
  STARTER_TIERS,
  STARTER_TITLE,
  type StarterTier,
} from '../game/starter-challenges';
type BattleMenuMode = 'multiplayer' | 'single' | 'practice';

type Panel =
  | 'shield-info'
  | 'shield-remove'
  | 'shield-buy'
  | 'shield-detail'
  | 'chief-name'
  | 'opening-hall-upgrade'
  | 'scenery'
  | 'scenery-preview'
  | 'hall-upgrade'
  | 'hall-weapon-upgrade'
  | 'hall-weapon-hammer'
  | 'guardians'
  | 'cannon-upgrade'
  | 'laboratory-upgrade'
  | 'cannon-gear'
  | 'producer-charge'
  | 'producer-cancel'
  | 'field-potion'
  | 'producer-book'
  | 'producer-finish'
  | 'producer-upgrade'
  | 'producer-boost'
  | 'scout-hero-boost'
  | 'magic-items'
  | 'trader'
  | 'trader-equipment'
  | 'shortfall'
  | 'treasure'
  | 'builders'
  | 'treasury'
  | 'starter'
  | 'blacksmith'
  | 'heroes'
  | 'journey'
  | 'crafting'
  | 'helpers'
  | 'pets'
  | 'chiefs-journey'
  | 'progression'
  | 'research'
  | 'campaign'
  | 'campaign-scout'
  | 'practice-cargo'
  | 'settings'
  | 'more-settings'
  | 'deployment-bar'
  | 'import-confirm'
  | 'buildings'
  | 'leaderboards'
  | 'achievements'
  | 'star-bonus'
  | 'help'
  | 'info'
  | 'layouts'
  | 'surrender'
  | 'troop-info'
  | 'spell-info'
  | 'army-presets'
  | 'cookbook'
  | 'castle-purchase'
  | 'castle-selection'
  | 'recipe-choice-info'
  | 'recipe-confirm'
  | 'merge-confirm'
  | 'battle-log'
  | null;
/** Main screens that return directly to the village. */
type Drawer = 'shop' | 'army' | null;
const n = (v: number) => Math.floor(v).toLocaleString('en-US');
const homeAmount = (value: number) => n(value).replaceAll(',', '\u00a0');

/** The native 200-frame meter runs from full (0) to empty (199). */
function walletPosition(value: number, capacity: number) {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, capacity)));
  const frame = Math.round(199 * (1 - ratio));
  return `${(frame % 10) * 100 / 9}% ${Math.floor(frame / 10) * 100 / 19}%`;
}
function walletMeterStyle(value: number, capacity: number) {
  return `--balance:${pct(100 * value / Math.max(1, capacity))};background-position:${walletPosition(value, capacity)}`;
}

function updateWalletMeter(fill: HTMLElement | null, value: number, capacity: number) {
  const percent = pct(100 * value / Math.max(1, capacity));
  if (fill && fill.style.getPropertyValue('--balance') !== percent) {
    fill.style.setProperty('--balance', percent);
    fill.style.backgroundPosition = walletPosition(value, capacity);
  }
}
/** A guide step's words: the client's <cRRGGBB>…</c> colours as spans, everything else text. */
const guideMarkup = (text: string) =>
  html(text)
    .replace(/&lt;c([0-9a-f]{6})&gt;/gi, '<b class="guide-word" style="color:#$1">')
    .replace(/&lt;\/c&gt;/g, '</b>');
/** A Practice level's army in a few words: "26 troops, 2 spells and a hero". */
const practiceArmyLine = (drill: PracticeLevel) => {
  const troops = Object.values(drill.army).reduce((a, b) => a + b, 0),
    spells = Object.values(drill.spells).reduce((a, b) => a + b, 0),
    heroes = drill.heroes.length;
  const parts = [
    `${troops} troops`,
    ...(spells ? [`${spells} spell${spells === 1 ? '' : 's'}`] : []),
    ...(heroes ? [heroes === 1 ? 'a hero' : `${heroes} heroes`] : []),
  ];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
};
/** Siege machines in a stored army: they use the siege reserve, not troop housing. */
const presetSiege = (army: Record<string, number>) =>
  Object.entries(army).reduce((sum, [k, count]) => sum + (isSiege(k as TroopKind) ? count : 0), 0);
const damageNumber = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
/** One glyph per achievement action. */
const ACHIEVEMENT_ICONS: Record<string, string> = {
  upgrade: 'Hammer',
  unit_unlock: 'UsersRound',
  loot: 'Coins',
  clear_obstacles: 'Axe',
  victory_points: 'Trophy',
  win_pvp_attack: 'Swords',
  destroy: 'Castle',
  npc_stars: 'Star',
  slay: 'Crown',
  supercharge: 'Zap',
  seasonal_defense: 'Anvil',
  activate_super_licence: 'Sparkles',
};
const EQUIPMENT_NATIVE_SLUG: Partial<Record<EquipmentKind, string>> = {
  puppet: 'barbarian-puppet',
  vial: 'rage-vial',
  boots: 'earthquake-boots',
};
const gearImage = (kind: EquipmentKind | OreKind, cls = '') => {
  const nativeSlug = EQUIPMENT_NATIVE_SLUG[kind as EquipmentKind];
  return nativeSlug
    ? `<img class="${cls}" src="/assets/catalog-native/roster/equipment-${nativeSlug}.png" alt="">`
    : `<img class="${cls}" src="/assets/equipment/${kind}-v1.webp" alt="">`;
};
/** Native hero roster portraits in HUD panels; King retains the pinned v1 portrait contract. */
const HERO_PORTRAIT: Record<HeroKind, string> = {
  king: heroPortraitImage('king'),
  queen: heroRosterIcon('queen'),
  prince: heroRosterIcon('prince'),
  warden: heroRosterIcon('warden'),
  champion: heroRosterIcon('champion'),
  duke: heroRosterIcon('duke'),
};
const heroPortrait = (kind: HeroKind) => HERO_PORTRAIT[kind];
/** Pet House portraits; filenames follow the client record names, not the short keys. */
const PET_PORTRAIT: Record<PetKind, string> = {
  lassi: '/assets/catalog-native/roster/pet-lassi.png',
  yak: '/assets/catalog-native/roster/pet-mighty-yak.png',
  owl: '/assets/catalog-native/roster/pet-electro-owl.png',
  unicorn: '/assets/catalog-native/roster/pet-unicorn.png',
  frosty: '/assets/catalog-native/roster/pet-frosty.png',
  diggy: '/assets/catalog-native/roster/pet-diggy.png',
  lizard: '/assets/catalog-native/roster/pet-poison-lizard.png',
  phoenix: '/assets/catalog-native/roster/pet-phoenix.png',
  fox: '/assets/catalog-native/roster/pet-spirit-fox.png',
  jelly: '/assets/catalog-native/roster/pet-angry-jelly.png',
  sneezy: '/assets/catalog-native/roster/pet-sneezy.png',
  crow: '/assets/catalog-native/roster/pet-crow.png',
};
const nativeItemImage = (slug: string, cls = '') =>
  `<img class="${cls}" src="/assets/catalog-native/roster/equipment-${slug}.png" alt="">`;
const time = (seconds: number) => formatTime(seconds);
function researchCountdown(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(seconds / 86400), hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days && `${days}d`, (days || hours) && `${hours}h`, (days || hours || minutes) && `${minutes}m`,
    `${seconds % 60}s`].filter(Boolean).join(' ');
}
function raidAge(at: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}
const clock = (seconds: number) => {
  // Keep fractional combat and scouting ticks on the timeline without rounding up elapsed time.
  const s = Math.max(0, Math.floor(seconds + 1e-9));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
function raidPetBadge(pet: { kind: PetKind; level: number }) {
  return `<span class="raid-pet" title="${html(PET_DISPLAY[pet.kind])}, level ${pet.level}" aria-hidden="true"
    style="--pet-face:url('/assets/hud-native/army-pet-${pet.kind}.webp')"></span>`;
}
// Goblin Map uses End Battle even at zero destruction. Timed raids switch after the first star.
const surrenderWarning = (b: Battle) => b.started && timedBattle(b) && b.stars === 0;
const battleExitLabel = (b: Battle) => surrenderWarning(b) ? battleExit.labels.surrender : battleExit.labels.end;

function battleExitBox(box: { x: number; y: number; width: number; height: number }) {
  return `left:${100 * box.x / battleExit.width}%;top:${100 * box.y / battleExit.height}%;width:${100 * box.width / battleExit.width}%;height:${100 * box.height / battleExit.height}%`;
}
const starCountLabel = (stars: number) => `${stars} of 3 stars`;
const battleClockLabel = (battle: Battle) =>
  battle.finished
    ? 'TIME ELAPSED'
    : !timedBattle(battle)
      ? 'NO TIME LIMIT'
      : battle.started
        ? 'BATTLE ENDS IN'
        : 'SCOUTING — BATTLE BEGINS IN';
const battleSecondsLeft = (b: Battle) => Math.max(0, Math.ceil((b.started ? BATTLE_SECONDS - b.elapsed : b.prep) - 1e-9));
function minuteSeconds(seconds: number) {
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}
const raidCountdown = (b: Battle) => minuteSeconds(battleSecondsLeft(b));
const replayCountdown = (duration: number, elapsed: number) => minuteSeconds(Math.max(0, Math.ceil(duration - elapsed - 1e-9)));
const battleClockValue = (battle: Battle) =>
  battle.finished
    ? clock(battle.elapsed)
    : timedBattle(battle)
      ? clock(battleSecondsLeft(battle))
      : '∞';
/** 1.5M, 10K: an amount short enough for a stat box. */
const short = (v: number) =>
  v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1e4 ? `${+(v / 1e3).toFixed(1)}K` : n(v);
/** A helper job's id in actions: `b.<building>`, `h.<hero>` or `r.<research>`. */
const helperJobId = (t: HelperTarget) =>
  'building' in t ? `b.${t.building}` : 'hero' in t ? `h.${t.hero}` : `r.${t.research}`;
const button = (action: string, label: string, cls = 'game-btn green', extra = '') =>
  `<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
/**
 * One Army drawer action. Narrow screens show only the icon (see .modern-army-actions in the
 * stylesheet) so the troop catalog keeps the width; the label stays for tooltips and readers.
 */
const armyAction = (action: string, glyph: string, label: string, tone: string, disabled = false) =>
  button(
    action,
    `${icon(glyph, 17)}<span class="army-action-label">${label}</span>`,
    `game-btn ${tone}`,
    `title="${label}" aria-label="${label}"${disabled ? ' disabled' : ''}`,
  );
const pct = (v: number) => `${Math.max(0, Math.min(100, Number.isNaN(v) ? 0 : v))}%`;
/** The one place that says what a building level actually buys you. */
function statRows(building: Building, level = building.level): [string, string, string][] {
  const { kind, xbowMode = 'ground', infernoMode = 'single', supercharge = 0 } = building;
  const d = BUILDINGS[kind];
  const rows: [string, string, string][] = [['Heart', 'Hitpoints', n(buildingHp(kind, level))]];
  const trap = trapStats(kind, level);
  if (trap && kind !== 'skeletontrap') {
    rows.length = 0;
    rows.push(['Swords', 'Damage', n(trapDamage(kind, level))]);
    rows.push(['Radar', 'Trigger radius', `${trap.trigger} tile${trap.trigger === 1 ? '' : 's'}`]);
    if (trap.springCapacity)
      rows.push(['Users', 'Spring capacity', `${springCapacity(level)} spaces`]);
    else if (!trap.homingSpeed) rows.push(['Target', 'Blast radius', `${trap.radius} tiles`]);
    if (trap.homingSpeed)
      rows.push(
        ['Target', 'Damage type', 'Single target'],
        ['Gauge', 'Flight speed', `${trap.homingSpeed} tiles/s`],
        ['Users', 'Minimum housing', `${trap.minHousing} spaces`],
      );
    if (!trap.homingSpeed)
      rows.push(['Clock3', 'Fuse / flight', trap.delay ? `${trap.delay}s` : 'Instant']);
    rows.push(['Radar', 'Targets', trap.targets === 'air' ? 'Air only' : 'Ground only']);
  }
  if (kind === 'skeletontrap') {
    const skeleton = skeletonStats('ground', skeletonSpawnLevel(level));
    rows.length = 0;
    rows.push(
      ['Users', 'Skeletons', String(skeletonCount(level))],
      ['Heart', 'Skeleton hitpoints', String(skeleton.hp)],
      ['Swords', 'Damage per second', String(skeleton.dps)],
      ['Swords', 'Damage per hit', String(skeleton.damage)],
      ['Gauge', 'Attack speed', `${skeleton.rate}s`],
      ['Radar', 'Trigger radius', `${SKELETON_TRAP.trigger} tiles`],
      ['Clock3', 'First spawn', `${SKELETON_TRAP.firstSpawn}s`],
      ['Clock3', 'Between spawns', `${SKELETON_TRAP.spawnInterval}s`],
      ['Radar', 'Targets', 'Ground or air'],
    );
  }
  if (kind === 'airsweeper')
    rows.push(
      ['Wind', 'Push strength', `${sweeperStats(level).push.toFixed(1)} tiles`],
      ['Target', 'Range', '1–15 tiles'],
      ['Gauge', 'Attack speed', '5s'],
      ['Radar', 'Targets', 'Air only'],
      ['RotateCw', 'Rotation', '8 directions'],
    );
  if (kind === 'inferno') {
    const { weapon } = infernoStats(level);
    rows.push(['Target', 'Mode', infernoMode === 'multi' ? 'Multi-target' : 'Single-target']);
    rows.push([
      'Swords',
      infernoMode === 'multi' ? 'Damage per second per target' : 'Damage per second',
      infernoMode === 'multi' ? n(weapon.dps[0]) : weapon.dps.map(n).join(' → '),
    ]);
    if (infernoMode === 'single')
      rows.push(['Clock3', 'Heat increases after', '1.5s / 5.25s on the same target']);
    rows.push(
      [
        'Users',
        'Simultaneous targets',
        String(infernoMode === 'multi' ? weapon.alternateTargets : 1),
      ],
      ['Target', 'Range', `${infernoMode === 'multi' ? 10 : 9} tiles`],
      ['Radar', 'Targets', 'Ground & air'],
    );
  }
  const gearWeapon =
    kind === 'multigeartower'
      ? nativeWeapon(kind, level, { mode: building.gearMode, supercharge })
      : usesGearedWeapon(building) && isGearable(kind)
        ? nativeGearedWeapon(kind, level, supercharge)
        : null;
  if (gearWeapon) {
    const { air, ground, range, minRange, damage, interval, burst, burstDelay, splash } = gearWeapon;
    rows.push(
      ['Swords', 'Damage per second', damageNumber((damage * burst) / interval)],
      ['Swords', 'Damage per hit', damageNumber(damage)],
      ['Target', 'Range', `${minRange ? `${minRange}–` : ''}${range} tiles`],
      ['Gauge', 'Attack speed', burst > 1 ? `${burstDelay}s between shots` : `${interval}s`],
      ['Radar', 'Targets', air && ground ? 'Ground & air' : air ? 'Air only' : 'Ground only'],
    );
    if (burst > 1) rows.push(['Layers', 'Shots per burst', String(burst)]);
    if (splash) rows.push(['Sparkles', 'Splash radius', `${splash} tiles`]);
  } else if (d.damage && kind !== 'inferno') {
    rows.push(['Swords', 'Damage per second', damageNumber(defenseDps(kind, level))]);
    rows.push(['Swords', 'Damage per hit', damageNumber(defenseDamage(kind, level))]);
    rows.push([
      'Target',
      'Range',
      `${d.minRange ? `${d.minRange}–` : ''}${kind === 'xbow' ? xbowRange(xbowMode) : d.range} tiles`,
    ]);
    rows.push(['Gauge', 'Attack speed', `${d.rate}s`]);
    if (d.splash)
      rows.push(['Sparkles', 'Splash radius', `${d.splash} tile${d.splash === 1 ? '' : 's'}`]);
    rows.push([
      'Radar',
      'Targets',
      kind === 'xbow'
        ? xbowMode === 'both'
          ? 'Ground & air'
          : 'Ground only'
        : d.targets === 'air'
          ? 'Air only'
          : d.targets === 'ground'
            ? 'Ground only'
            : 'Ground & air',
    ]);
  }
  if (kind === 'xbow') rows.push(['Layers', 'Ammunition', `${n(XBOW.ammunition)} bolts`]);
  if (kind === 'wizardtower')
    rows.push([
      'Gauge',
      'Flight speed',
      `${WIZARD_TOWER_PROJECTILES[wizardTowerProjectileTier(level) - 1].speed} tiles/s`,
    ]);
  if (kind === 'bombtower')
    rows.push(
      ['Swords', 'Death damage', n(bombTowerDeathDamage(level))],
      ['Target', 'Death blast radius', `${BOMB_TOWER.deathRadius} tiles`],
      ['Clock3', 'Death fuse', `${BOMB_TOWER.deathDelay}s`],
    );
  if (kind === 'tesla')
    rows.push(
      ['Radar', 'Reveal radius', '6 tiles'],
      ['Eye', 'Automatic reveal', '51% destruction'],
      ['Target', 'Damage type', 'Single target'],
    );
  if (isCollector(kind)) {
    // The simulation's own rates, supercharges included.
    const production = collectorProduction(kind, level, supercharge);
    rows.push(
      ['Timer', 'Production', `${n(production.perHour)} / hour`],
      ['Layers', 'Holds', n(production.capacity)],
    );
  }
  if (kind === 'goldstorage' || kind === 'elixirstorage')
    rows.push(['Layers', 'Adds capacity', `+${n(storageCapacity(level))}`]);
  if (kind === 'darkstorage')
    rows.push(['Layers', 'Dark elixir capacity', n(darkStorageCapacity(level))]);
  if (kind === 'herohall')
    rows.push(['ShieldCheck', 'King level cap at TH7+', level === 1 ? '10' : '20']);
  if (kind === 'blacksmith') {
    // Each forge level opens its own band of equipment levels and stores more ore.
    const reach = EQUIPMENT_LEVELS.filter((row) => row.blacksmith <= level).length;
    const capacity = oreCapacity(level);
    rows.push(['Anvil', 'Equipment level cap', String(reach)]);
    for (const k of ORE_KEYS) rows.push(['Gem', `${ORES[k].name} capacity`, n(capacity[k])]);
  }
  if (kind === 'camp') rows.push(['UsersRound', 'Troop capacity', `${campCapacity(level)}`]);
  if (kind === 'spellfactory')
    rows.push(['Sparkles', 'Spell housing', String(spellFactoryCapacity(level))]);
  if (kind === 'laboratory') {
    rows.push([
      'FlaskConical',
      'Researches up to',
      `Up to level ${Math.max(...TROOP_KEYS.map((k) => researchLevelForLab(k, level)))} · varies by troop`,
    ]);
    rows.push([
      'Sparkles',
      'Spell research',
      `Up to level ${Math.max(...SPELL_ORDER.map((k) => SPELL_LEVELS[k].filter((s) => s.laboratory <= level).length))} · varies by spell`,
    ]);
  }
  if (kind === 'builder') rows.push(['Hammer', 'Builders', '+1 construction slot']);
  if (kind === 'barracks') rows.push(['Swords', 'Preparation', 'Free and instant']);
  if (kind === 'townhall') rows.push(['LayoutGrid', 'Caps buildings at', `Level ${level + 1}`]);
  return rows;
}
/**
 * First-run coaching is derived from saved progress, so reload resumes the first
 * unfinished step.
 */
const TUTORIAL: {
  title: string;
  body: string;
  target: string;
  done: (m: GameModel) => boolean;
}[] = [
  {
    title: 'Goblins are raiding!',
    body: 'Watch your defenses hold them off, then build up and strike back.',
    target: '.coach-watch',
    done: (m) => !!m.state.goblinRaidSeen || m.state.stats.raids > 0,
  },
  {
    title: 'Collect what your village made',
    body: 'Tap Collect, or any bubble floating over a mine.',
    target: '.collect-btn',
    done: (m) => m.state.stats.collected > 0,
  },
  {
    title: 'Put up a new building',
    body: 'Open the Shop and drag a building onto clear ground.',
    target: '.shop-btn',
    done: (m) => (m.state.stats.built ?? 0) > 0,
  },
  {
    title: 'Train a troop',
    body: 'Open Army and add a troop. Preparation is free and instant.',
    target: '.train-add',
    done: (m) => (m.state.stats.trained ?? 0) > 0,
  },
  {
    title: 'Raid the valley',
    body: 'Tap Attack! and earn a star in Payback, the first Goblin village.',
    target: '.attack-btn',
    done: (m) => m.goblinStars > 0 || m.state.stars.some((stars) => stars > 0),
  },
];
/**
 * A focused control, identified in a way that survives an innerHTML rebuild:
 * by id, or by its data-action plus its position among controls sharing it
 * (the Army drawer and quest list repeat the same action several times).
 */
type FocusMark = {
  id?: string;
  action?: string;
  index: number;
  selection?: [number, number, 'forward' | 'backward' | 'none'];
};
function focusMark(el: Element | null): FocusMark | null {
  if (!(el instanceof HTMLElement) || el === document.body) return null;
  let selection: FocusMark['selection'];
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    try {
      if (el.selectionStart !== null && el.selectionEnd !== null)
        selection = [el.selectionStart, el.selectionEnd, el.selectionDirection ?? 'none'];
    } catch {
      /* Range and other inputs have no caret. */
    }
  }
  if (el.id) return { id: el.id, index: 0, selection };
  const action = el.dataset.action;
  if (!action) return null;
  const same = Array.from(document.querySelectorAll<HTMLElement>('[data-action]')).filter(
    (other) => other.dataset.action === action,
  );
  return { action, index: Math.max(0, same.indexOf(el)), selection };
}
function restoreFocusMark(mark: FocusMark | null) {
  if (!mark) return;
  let el: HTMLElement | undefined;
  if (mark.id) el = document.getElementById(mark.id) ?? undefined;
  else if (mark.action) {
    const same = Array.from(document.querySelectorAll<HTMLElement>('[data-action]')).filter(
      (other) => other.dataset.action === mark.action,
    );
    el = same[mark.index] ?? same[0];
  }
  if (!el || el === document.activeElement) return;
  el.focus({ preventScroll: true });
  if (mark.selection && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement))
    try {
      el.setSelectionRange(...mark.selection);
    } catch {
      /* Not a text control. */
    }
}
/** Drawer markup split at its stable structure, so an update can replace single tiles. */
type ArmyFill = { room: number; description: string };
type DrawerParts = {
  open: string;
  head: string;
  body: string;
  items: string[];
  foot: string;
  fills?: Map<string, ArmyFill>;
};
/** Elements updateLive() patches, looked up once per rebuild instead of every 250 ms. */
type ArmyShow = 'all' | 'unlocked' | 'ready';
type ArmyFamily = 'all' | 'elixir' | 'dark' | 'super' | 'siege' | 'spells';
/** A troop's catalog family: where it is trained, or a boost for super troops. */
const troopFamily = (kind: TroopKind): Exclude<ArmyFamily, 'all' | 'spells'> =>
  superOriginal(kind)
    ? 'super'
    : troopFacility(kind) === 'workshop'
      ? 'siege'
      : troopFacility(kind) === 'darkbarracks'
        ? 'dark'
        : 'elixir';
const researchGroups: readonly ResearchKind[][] = [
  TROOP_ORDER.filter(k => troopFamily(k) === 'elixir'),
  TROOP_ORDER.filter(k => troopFamily(k) === 'dark'),
  TROOP_ORDER.filter(k => troopFamily(k) === 'siege'),
  SPELL_ORDER.filter(k => spellFactory(k) === 'spellfactory'),
  SPELL_ORDER.filter(k => spellFactory(k) === 'darkspellfactory'),
  TROOP_ORDER.filter(k => !!superOriginal(k)),
];

type ReplayStockCard = {
  node: HTMLElement; kind: string; name: string; category: string; badge: HTMLElement; level: HTMLElement;
};
type LiveRefs = {
  raidLogDates: HTMLElement[];
  shieldStatuses: HTMLElement[];
  shieldOffers: HTMLElement[];
  heroTimers: HTMLElement[];
  guardianTimers: HTMLElement[];
  guardianGems: HTMLElement[];
  helperTimers: HTMLElement[];
  helperJobTimes: HTMLElement[];
  heroGems: HTMLElement[];
  petTimers: HTMLElement[];
  petGems: HTMLElement[];
  nativeHeroCards: HTMLElement[];
  legacyHeroCard: HTMLElement | null;
  trayButtons: HTMLButtonElement[];
  deployLabel: HTMLElement | null;
  scoutingHint: HTMLElement | null;
  tacticalSummary: HTMLElement | null;
  opening: boolean;
  resources: HTMLElement[];
  obstacleTimes: HTMLElement[];
  upgrades: HTMLElement[];
  finishes: HTMLElement[];
  research: HTMLElement | null;
  researchCost: HTMLElement | null;
  researchTileTime: HTMLElement | null;
  researchConfirmCost: HTMLElement | null;
  starBonusStatus: HTMLElement | null;
  boostTimers: HTMLElement[];
  armyCounts: HTMLElement[];
  starBonusButton: HTMLButtonElement | null;
  queue: HTMLElement | null;
  replayStatus: HTMLElement | null;
  replayTime: HTMLElement | null;
  replayCountdown: HTMLElement | null;
  replayGains: HTMLElement[];
  replayStock: ReplayStockCard[];
  replayProgress: HTMLInputElement | null;
  regularSpeed: HTMLButtonElement | null;
  battleTimer: HTMLElement | null;
  battlePhase: HTMLElement | null;
  desktopExit: HTMLElement | null;
  phoneExit: HTMLElement | null;
  exitTitle: HTMLElement | null;
  exitMessage: HTMLElement | null;
  phonePhase: HTMLElement | null;
  phoneTimer: HTMLElement | null;
  battlePrepFill: HTMLElement | null;
  destructionValue: HTMLElement | null;
  destructionFill: HTMLElement | null;
  battleStars: HTMLElement | null;
  milestoneHalf: HTMLElement | null;
  milestoneTh: HTMLElement | null;
  milestoneFull: HTMLElement | null;
  surrenderDestruction: HTMLElement | null;
  surrenderStars: HTMLElement | null;
  loot: Map<string, HTMLElement>;
  lootBars: Map<string, HTMLElement>;
};
/** Sets text only when it differs, so unchanged values cost no DOM mutation. */
function setText(el: Element | null | undefined, text: string) {
  if (el && el.textContent !== text) el.textContent = text;
}
/** Horizontal fill as a compositor-only transform instead of a layout-triggering width. */
const fillScale = (percent: number) =>
  `scaleX(${(Math.max(0, Math.min(100, Number.isNaN(percent) ? 0 : percent)) / 100).toFixed(4)})`;
let campaignMapCache: string[] | null = null;
/** The minimap SVG, rendered once per stage into an image URL instead of inline DOM. */
export function campaignMapSource(index: number) {
  campaignMapCache ??= [];
  let url = campaignMapCache[index];
  if (url) return url;
  const v = NATIVE_CAMPAIGN[index];
  // Frame the village itself: early bases fill a few tiles of the 48-tile board. The square
  // view keeps at least 14 tiles so a one-building village still reads as a village.
  const shown = v.buildings.filter(([id]) => id !== 1000019);
  const size = (id: number) => NATIVE_COMBAT[id].size;
  const minX = Math.min(...shown.map(([, x]) => x + 2)),
    minY = Math.min(...shown.map(([, , y]) => y + 2)),
    maxX = Math.max(...shown.map(([id, x]) => x + 2 + size(id))),
    maxY = Math.max(...shown.map(([id, , y]) => y + 2 + size(id)));
  const side = shown.length ? Math.max(14, maxX - minX + 3, maxY - minY + 3) : 48;
  const left = shown.length ? (minX + maxX - side) / 2 : 0,
    top = shown.length ? (minY + maxY - side) / 2 : 0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${side} ${side}"><rect x="${left}" y="${top}" width="${side}" height="${side}" fill="#637d43"/>${shown
    .map(
      ([id, x, y]) =>
        `<rect x="${x + 2}" y="${y + 2}" width="${NATIVE_COMBAT[id].size - 0.18}" height="${NATIVE_COMBAT[id].size - 0.18}" rx=".25" fill="${id === 1000010 ? '#b9ada0' : id === 1000001 || id === 1000017 || id === 1000069 ? '#f3c346' : '#e0cf97'}"/>`,
    )
    .join('')}</svg>`;
  url =
    typeof URL.createObjectURL === 'function' && typeof Blob === 'function'
      ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
      : `data:image/svg+xml,${encodeURIComponent(svg)}`;
  campaignMapCache[index] = url;
  return url;
}
const RECALL_CARD_ART = {
  superhog: 'assets/recall-cards/superhog.png',
  superrider: 'assets/recall-cards/superrider.png',
} as const;
type RepeatAttack = Pick<Battle, 'index' | 'catalog'> & { ladder: boolean };
function heroRevivalPending(battle: Battle, hero: NativeBattleHero, unit?: Unit) {
  return !!hero.phoenix?.pending || (!!unit && unit.hp <= 0 && pendingHeroRevive(battle, unit.id));
}

type ResearchPrompt =
  | ({ type: 'finish' } | { type: 'replace' }) & { job: NonNullable<Save['research']>; gems: number }
  | { type: 'book'; job: NonNullable<Save['research']>; item: string }
  | { type: 'hammer'; kind: ResearchKind; level: number; item: string };

type BattleLogReturn = { scroll: number; focus: FocusMark | null; launcher: FocusMark | null };

export class HUD {
  private readonly portraitMotion = new HeroPortraitMotion();
  private recallCardImages = new Map<string, HTMLImageElement>();
  private root: HTMLElement;
  private panel: Panel = null;
  private displayPreferences = readDisplayPreferences();
  private leagueView: LeagueView = 'ranking';
  onSharedPreviewShown: (kind: 'layout' | 'army') => void = () => {};
  private drawerPanel: Drawer = null;
  private rosterExpanded = false;
  private armyReturn?:
    | {
        panel: 'campaign' | 'campaign-scout';
        focus: FocusMark | null;
        launcher: FocusMark | null;
        scoutScroll: number;
        parentDrawer: HUD['drawerBefore'];
      }
    | ({ panel: 'battle-log' } & BattleLogReturn);
  private repeatAttack?: RepeatAttack;
  private regularReview = false;
  private matchHelp?: MatchHelp;
  private matchHelpPage = 0;
  private matchDetail?: { panel: 'leaderboards' | 'battle-log'; launcher: string };
  private replayLogReturn?: BattleLogReturn;
  private replayToolsOpen = false;
  private expandedRaid: number | null = null;
  private tab = 'All';
  private shopInfo: BuildingKind | null = null;
  /** The decoration whose Stash the context card is asking to confirm. */
  private stashConfirm: number | null = null;
  private heroCancelConfirm: HeroKind | null = null;
  private chargeHelp = false;
  private cannonGear?: { kind: GearableKind; id: number; revision: number; level: number };
  private sceneryChoice = HOME_SCENERIES[0];
  private inventoryItem?: string;
  private inventoryReview?: InventoryReview;
  private inventoryFromArmy = false;
  private scoutBoostReview?: Battle;
  private exitBattle?: Battle;
  private inventoryParent?: 'trader' | 'magic-items';
  private inventoryScroll = 0;
  private unmountChiefsJourney?: () => void;
  private fieldJob?: { id: number; revision: number; book?: string };
  private producerOffer?: ProducerBoostQuote;
  private superCancelConfirm: { kind: TroopKind; end: number } | null = null;
  private researchChoice?: { kind: ResearchKind; level: number };
  private researchScroll = 0;
  private researchPrompt?: ResearchPrompt;
  private researchOfferId = 0;
  private inspectedTroop: TroopKind = 'swordsman';
  private inspectedSpell: SpellKind = 'lightning';
  private inspectedSmithHero: HeroKind = 'king';
  private inspectedNativeItem = '';
  private nativeOrePurchase: { slug: string; level: number; gems: number } | null = null;
  private choosingRecipeSlot: 'current' | { cookbookId: string } | null = null;
  private inspectedRecipeChoice?: string;
  private castleSelection?: CastleRequest;
  private castlePurchase?: CastleRequest;
  private recipeDraft?: { slot: number; original: ArmyPreset | null; recipe: ArmyPreset; scroll: number; picker?: RecipeHeroPicker; launcher?: string };
  private pendingRecipeDelete?: { slot: number; original: ArmyPreset; scroll: number };
  private presetNames = new Map<number, { name: string; preset: ArmyPreset | null }>();
  /** A shared layout link or code waiting to be copied into a slot (pasted or opened). */
  private layoutCode = '';
  private sharedArmyCode = '';
  private toastTimer?: ReturnType<typeof setTimeout>;
  private deferredResultToast?: string;
  private toastFrame = 0;
  private resultShown = false;
  private resultEnteredAt = 0;
  private practiceResultHold?: { battle: Battle; timer: number };
  private raf = false;
  private pressedActions = new Set<number>();
  private touchingRaidTray = false;
  /** Hold-to-repeat on Add and Remove: a short delay, then steady repeats until release. */
  private repeatTimer?: ReturnType<typeof setTimeout>;
  private repeatPointer: number | null = null;
  private repeatControl: HTMLElement | null = null;
  /** Releases from interrupted presses can still generate a browser click. */
  private cancelledActionPointers = new Set<number>();
  private repeatedClick = false;
  private startRepeat(control: HTMLElement, pointerId: number) {
    this.stopRepeat();
    this.repeatPointer = pointerId;
    this.repeatControl = control;
    const action = (control.dataset.action ?? control.dataset.add)!;
    const tick = () => {
      if (!control.isConnected || control.matches(':disabled')) return this.stopRepeat();
      this.repeatedClick = true;
      this.action(action);
      this.updateLive();
      this.repeatTimer = setTimeout(tick, 110);
    };
    this.repeatTimer = setTimeout(tick, 450);
  }
  private interruptHeldControl() {
    if (this.repeatPointer === null) return;
    // A release from a detached button must not activate the controls exposed underneath.
    this.repeatControl?.addEventListener('touchend', event => event.preventDefault(), {
      once: true,
      passive: false,
    });
    this.cancelledActionPointers.add(this.repeatPointer);
    this.pressedActions.delete(this.repeatPointer);
    this.stopRepeat();
  }
  private stopRepeat() {
    clearTimeout(this.repeatTimer);
    this.repeatTimer = undefined;
    this.repeatPointer = null;
    this.repeatControl = null;
    // The click that follows this release (if any) runs first; later clicks count again.
    if (this.repeatedClick) setTimeout(() => (this.repeatedClick = false), 0);
  }
  private renderPending = false;
  private drawerMarkup = '';
  private modalMarkup = '';
  private hudMarkup = '';
  private hudBattle: Battle | null = null;
  private contextMarkup = '';
  private lastPanel: Panel = null;
  private lastDrawer: Drawer = null;
  private trainingOpeningArmy = false;
  private focusBefore: FocusMark | null = null;
  /** The control that opened the current drawer, focused again when it closes. */
  private armyPage: 'overview' | 'edit' = 'edit';
  private armyPicker: ArmySection | null = null;
  private vacantArmySlot: number | null = null;
  private quickArmyOpen = false;
  private infoPage: 'stats' | 'details' = 'stats';
  private producerInfoReturn?: { id: number; page: 'stats' | 'details'; scroll: number };
  private buildingHammerReview?: string;
  private shieldShopReturn?: { launcher: FocusMark | null };
  private inspectedShield?: ShieldOffer;
  private drawerLauncher: FocusMark | null = null;
  private drawerBefore: { panel: Drawer; left: number; top: number; pickerLeft?: number } | null = null;
  private guardianReview?: GuardianReview;
  private hallWeaponReview?: NonNullable<ReturnType<GameModel['townHallWeaponOffer']>>;
  private upgradeOfferReturn?: { panel: 'info' | 'guardians' | 'hall-weapon-upgrade' | 'hall-upgrade' | 'laboratory-upgrade' | 'cannon-upgrade' | 'cannon-gear' | 'producer-upgrade' | 'producer-charge'; building: number; scroll: number; focus: FocusMark | null };
  private actionSource: HTMLElement | null = null;
  private dragging = false;
  private cancelDrawerDrag: (() => void) | null = null;
  private stopLiveTimer: (() => void) | undefined;
  private lastAnchorLeft = -1;
  private lastAnchorTop = -1;
  /** The card the last anchor position was written to; a rebuilt card must be placed again. */
  private anchorCard: HTMLElement | null = null;
  private anchorWidth = 470;
  private placementBannerBounds?: { element: Element; rect: DOMRect };
  private anchorHeight = 120;
  private anchorFloor = 150;
  private replayScrubPointer: number | null = null;
  /** When the replay slider last reported an input; the live clock leaves it alone briefly. */
  private replayInputAt = -Infinity;
  private rafId = 0;
  /** Which drawer the current #drawer markup shows, so an update does not replay its slide-in. */
  private renderedDrawer: Drawer = null;
  /** The pieces of the latest drawer markup, and those of the markup now in the DOM. */
  private drawerParts: DrawerParts | null = null;
  private renderedDrawerParts: DrawerParts | null = null;
  /** Every document/window listener is registered against this and removed by destroy(). */
  private readonly listeners = new AbortController();
  /** Element references used by updateLive(); dropped whenever a region is rebuilt. */
  private liveRefs: LiveRefs | null = null;
  private safeInsets: { top: number; right: number; bottom: number; left: number } | null = null;
  private readonly fullscreen = new Fullscreen();
  private readonly hudEl: HTMLElement;
  private readonly contextEl: HTMLElement;
  private readonly drawerEl: HTMLElement;
  private readonly modalEl: HTMLElement;
  private readonly clouds: CloudTransition;
  private readonly starAward: BattleStarAward;
  private readonly canvasPlaceEl: HTMLElement;
  private lastCountdownSec = -1;
  private campaignView: 'map' | 'list' | 'trail' = 'map';
  private battleMenuMode: BattleMenuMode = 'single';
  // The guided Goblin Map can open before the player's first regular Attack.
  private homeBattleMode: BattleMenuMode = 'multiplayer';

  private get homeAttackMode(): BattleMenuMode {
    return this.model.openingTask ? 'single' : this.homeBattleMode;
  }
  private mapSelected: number | null = null;
  private mapScroll: number | null = null;
  private hasRendered = false;
  constructor(
    private model: GameModel,
    private scene: VillageScene,
    private audio: AudioManager,
  ) {
    this.root = document.querySelector('#ui')!;
    this.applyDeploymentBar();
    this.root.addEventListener('animationend', event => {
      const field = event.target;
      if (event.animationName === 'at-replay' && field instanceof HTMLElement && field.matches('.at-field, .mo-field'))
        field.replaceWith(field.cloneNode(true));
    });
    this.root.innerHTML =
      `<div id="hud"></div><div id="star-callout" class="star-callout" aria-hidden="true" hidden></div><div id="canvas-place-actions" class="canvas-place-actions" hidden><button class="canvas-place-btn confirm" data-action="confirm-place" aria-label="Place here">${icon('Check', 20)}</button><button class="canvas-place-btn cancel" data-action="cancel" aria-label="Discard placement">${icon('X', 20)}</button></div><div id="coach-ring" aria-hidden="true" hidden></div><div id="context"></div><div id="drawer"></div><div id="modal-root"></div><div id="toast" role="status" aria-live="polite"></div><div class="raid-placement-hint" aria-hidden="true">${raidPlacement.hint}</div><div id="save-state" aria-live="polite"></div><div id="map-announcer" class="visually-hidden" aria-live="polite"></div><button class="skip-link" data-action="buildings">Building list (B) · Map cursor (M)</button><div id="safe-probe" aria-hidden="true"></div><input id="import-file" type="file" accept="application/json,.json" hidden><input id="import-replay-file" type="file" accept="application/json,.json" hidden>`;
    this.hudEl = this.root.querySelector<HTMLElement>('#hud')!;
    this.contextEl = this.root.querySelector<HTMLElement>('#context')!;
    this.drawerEl = this.root.querySelector<HTMLElement>('#drawer')!;
    this.modalEl = this.root.querySelector<HTMLElement>('#modal-root')!;
    this.starAward = new BattleStarAward(this.root.querySelector<HTMLElement>('#star-callout')!, model, audio, ordinal => {
      this.updateLive(ordinal);
      if (model.battle?.finished && !this.starAward.holdingResult) this.scheduleRender();
    });
    this.canvasPlaceEl = this.root.querySelector<HTMLElement>('#canvas-place-actions')!;
    this.scene.onGhostScreen = (point) => this.positionCanvasPlaceActions(point);
    this.clouds = new CloudTransition(this.root, () => this.scheduleRender());
    const signal = this.listeners.signal;
    this.modalEl.addEventListener('change', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.closest('.recipe-row-name') || this.choosingRecipeSlot) return;
      const slot = Number(input.id.slice('preset-name-'.length));
      const preset = this.model.state.armyPresets?.[slot];
      const name = input.value.trim() || preset?.name;
      if (preset && name && name !== preset.name) this.model.replaceArmyPreset(slot, preset, { ...preset, name });
      else if (preset) input.value = preset.name;
    }, { signal });
    this.drawerEl.addEventListener('scroll', event => {
      if (event.target instanceof HTMLElement && event.target.matches('.loadout-choices')) {
        const popup = event.target.closest<HTMLElement>('.loadout-picker');
        if (popup) syncRecipeHeroScroll(popup);
      }
    }, { capture: true, signal });
    this.modalEl.addEventListener('wheel', event => {
      const scroll = (event.target as Element).closest<HTMLElement>('.league-scroll');
      if (!scroll || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroll.clientWidth : 1;
      scroll.scrollLeft += event.deltaY * unit;
    }, { signal, passive: false });
    bindRecipeReorder(this.modalEl, signal, (from, to) => {
      if (!this.inArmyBook() || !this.model.moveArmyPreset(from, to)) return;
      this.render();
      this.modalEl.querySelector<HTMLElement>(`[data-preset-slot="${to}"] .recipe-grip`)?.focus();
    });
    // Allow the two Info pages to be turned by swiping the stat pane or using its buttons.
    let infoGesture: { pointer: number; x: number; y: number } | undefined;
    this.modalEl.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0 && (event.target as Element).closest('.ci-content')) {
        infoGesture = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
      }
    }, { signal });
    this.modalEl.addEventListener('pointercancel', () => { infoGesture = undefined; }, { signal });
    this.modalEl.addEventListener('pointerup', event => {
      const start = infoGesture;
      infoGesture = undefined;
      if (!start || start.pointer !== event.pointerId || !(event.target as Element).closest('.ci-content')) return;
      const dx = event.clientX - start.x;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > 1.5 * Math.abs(event.clientY - start.y)) {
        this.turnInfoPage(dx < 0 ? 'details' : 'stats');
      }
    }, { signal });
    this.modalEl.addEventListener('keydown', event => {
      if (!(event.target as Element).closest('.ci-pages')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.turnInfoPage(event.key === 'ArrowLeft' ? 'stats' : 'details');
      }
    }, { signal });
    this.root.addEventListener('submit', (event) => {
      if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'chief-form') return;
      event.preventDefault();
      const input = event.target.querySelector('input')!;
      const issue = chiefNameIssue(input.value);
      if (issue) {
        input.setAttribute('aria-invalid', 'true');
        setText(event.target.querySelector('#chief-error'), openingForms[issue]);
        input.focus();
      } else if (this.model.chooseChiefName(input.value)) {
        this.audio.play('click');
        this.closePanel();
      }
    }, { signal });
    this.root.addEventListener(
      'click',
      (e) => {
        if (e instanceof PointerEvent && this.cancelledActionPointers.delete(e.pointerId)) {
          e.preventDefault();
          return;
        }
        // An army portrait (data-add) adds as its tile's Add button does.
        const origin = e.target as HTMLElement;
        if (this.armyPopupOpen && !this.panel && this.drawerPanel === 'army' && !origin.closest('.army-picker')) {
          this.action('army-picker-close');
          return;
        }
        const target = origin.closest<HTMLElement>('[data-action], [data-add]');
        // A hold that already repeated its action has done the work of this click.
        if (this.repeatedClick) {
          this.repeatedClick = false;
          if (target?.hasAttribute('data-repeat')) return;
        }
        if (target && !(target as HTMLButtonElement).disabled) {
          this.audio.play('click');
          this.actionSource = target;
          try {
            this.action((target.dataset.action ?? target.dataset.add)!);
          } finally {
            this.actionSource = null;
          }
        }
      },
      { signal },
    );
    this.root.addEventListener(
      'pointerdown',
      (e) => {
        this.cancelledActionPointers.delete(e.pointerId);
        const target = e.target as HTMLElement;
        if (
          target.closest('[data-action], [data-add]') ||
          target.matches('#effects-volume, #music-volume, #deployment-size')
        )
          this.pressedActions.add(e.pointerId);
        const repeat = target.closest<HTMLElement>('[data-repeat]');
        if (repeat && !repeat.matches(':disabled') && e.isPrimary)
          this.startRepeat(repeat, e.pointerId);
        if (
          target.id === 'replay-progress' &&
          this.model.replay &&
          this.replayScrubPointer === null
        ) {
          this.replayScrubPointer = e.pointerId;
          this.model.pauseReplayForScrub();
        }
        const card = target.closest<HTMLElement>('[data-drag]');
        // The price button is a tap target; everything else on the tile is a drag handle.
        if (card && !target.closest('button') && e.isPrimary)
          this.beginDrawerDrag(card.dataset.drag as BuildingKind, e);
      },
      { signal },
    );
    let scrubChanged = false;
    const finishScrub = (event?: PointerEvent) => {
      if (this.replayScrubPointer === null || (event && event.pointerId !== this.replayScrubPointer))
        return;
      this.replayScrubPointer = null;
      const commit = scrubChanged && event?.type === 'pointerup';
      scrubChanged = false;
      if (commit) {
        const progress = this.hudEl.querySelector<HTMLInputElement>('#replay-progress');
        if (progress) this.model.seekReplay(Number(progress.value));
      }
      this.scheduleRender();
    };
    document.addEventListener('pointerup', finishScrub, { signal });
    document.addEventListener('pointercancel', finishScrub, { signal });
    const releaseAction = (e: PointerEvent) => {
      if (e.pointerId === this.repeatPointer) this.stopRepeat();
      this.pressedActions.delete(e.pointerId);
      if (e.type === 'pointercancel') this.cancelledActionPointers.delete(e.pointerId);
      // The browser dispatches click after pointerup; render on the next frame.
      if (!this.pressedActions.size && this.renderPending) this.scheduleRender();
    };
    document.addEventListener('pointerup', releaseAction, { signal });
    document.addEventListener('pointercancel', releaseAction, { signal });
    // Browsers cancel pointer events when a native horizontal pan takes over.
    // Its touch sequence still owns the scrolling DOM node until the finger lifts.
    const trackTrayTouches = (event: TouchEvent) => {
      const touching = Array.from(event.touches).some(touch =>
        touch.target instanceof Element && !!touch.target.closest('.deploy-tray .army-tray, .replay-roster'),
      );
      if (this.touchingRaidTray === touching) return;
      this.touchingRaidTray = touching;
      if (!touching && this.renderPending) this.scheduleRender();
    };
    this.root.addEventListener('touchstart', trackTrayTouches, { passive: true, signal });
    document.addEventListener('touchend', trackTrayTouches, { passive: true, signal });
    document.addEventListener('touchcancel', trackTrayTouches, { passive: true, signal });
    const cancelActions = () => {
      finishScrub();
      this.stopRepeat();
      for (const pointer of this.pressedActions) this.cancelledActionPointers.add(pointer);
      this.pressedActions.clear();
      this.touchingRaidTray = false;
      this.cancelDrawerDrag?.();
      if (this.renderPending) this.scheduleRender();
    };
    window.addEventListener('blur', cancelActions, { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) cancelActions();
      },
      { signal },
    );
    window.addEventListener(
      'resize',
      () => {
        const scrubbing = this.replayScrubPointer !== null;
        if (scrubbing) {
          const progress = this.hudEl.querySelector<HTMLInputElement>('#replay-progress');
          if (progress) {
            // Detach the old range so its native drag cannot commit after it moves.
            const focused = document.activeElement === progress;
            const replacement = progress.cloneNode(true) as HTMLInputElement;
            progress.replaceWith(replacement);
            if (focused) replacement.focus({ preventScroll: true });
            this.liveRefs = null;
          }
        }
        // A touch released after reflow can still deliver a click to its original control.
        cancelActions();
        if (scrubbing) {
          this.replayInputAt = -Infinity;
          this.updateLive();
        }
        this.safeInsets = null;
        this.placementBannerBounds = undefined;
        if (this.armyPopupOpen) this.positionArmyPicker();
        if (this.panel === 'builders') this.scheduleRender();
        this.centerOpeningShop();
        // Narrowing the viewport can leave the selected deployment card offscreen.
        // Move only the tray, keeping both the selection and the battlefield in place.
        const tray = this.hudEl.querySelector<HTMLElement>('.deploy-tray .army-tray');
        const selected = tray?.querySelector('.troop-card.selected:not(:disabled)');
        if (tray && selected) {
          const start = tray.getBoundingClientRect().left + tray.clientLeft;
          const end = start + tray.clientWidth;
          const { left, right } = selected.getBoundingClientRect();
          if (left < start) tray.scrollLeft += left - start;
          else if (right > end) tray.scrollLeft += right - end;
        }
        // The card's size and the HUD floor are measured again on the next frame.
        this.anchorCard = null;
        this.markCoachTarget();
        this.scheduleToastPosition();
      },
      { signal },
    );
    this.root.addEventListener(
      'change',
      (e) => {
        const t = e.target as HTMLInputElement;
        if (t.id === 'import-file' && t.files?.[0]) void this.import(t.files[0]);
        if (t.id === 'import-replay-file' && t.files?.[0]) void this.importReplay(t.files[0]);
        if (t.id === 'replay-progress') {
          // Mobile range controls can emit change while a finger is still down.
          if (this.replayScrubPointer !== null) scrubChanged = true;
          else this.model.seekReplay(Number(t.value));
        }
        if (t.id === 'effects-volume' || t.id === 'music-volume') this.model.changed();
      },
      { signal },
    );
    window.addEventListener('storage', event => {
      if (event.key !== null && !Object.values(displayKeys).some(key => key === event.key)) return;
      this.displayPreferences = readDisplayPreferences();
      this.applyDeploymentBar();
      if (this.panel === 'more-settings') this.render();
    }, { signal });
    this.root.addEventListener(
      'input',
      (e) => {
        const t = e.target as HTMLInputElement;
        if (t.id === 'deployment-size' && Number.isFinite(t.valueAsNumber)) {
          this.displayPreferences.size = t.valueAsNumber;
          this.applyDeploymentBar();
          storeDisplayChoice('size', this.displayPreferences.size);
        }
        if (t.id === 'chief-name') {
          t.removeAttribute('aria-invalid');
          setText(this.modalEl.querySelector('#chief-error'), '');
        }
        if (t.id === 'effects-volume' || t.id === 'music-volume') {
          const key = t.id === 'effects-volume' ? 'effectsVolume' : 'musicVolume';
          const percent = Math.max(0, Math.min(100, Number(t.value)));
          this.model.state.settings[key] = percent / 100;
          this.audio[key] = percent / 100;
          setText(this.root.querySelector(`#${t.id}-value`), `${percent}%`);
          const on =
            key === 'effectsVolume'
              ? this.model.state.settings.sound
              : this.model.state.settings.music;
          t.setAttribute('aria-valuetext', `${percent} percent${on ? '' : ', muted'}`);
          this.model.changed(true);
        }
        if (t.id === 'alchemy-amount') {
          this.alchemyAmount = Number(t.value);
          const { take, out, lost } = this.alchemyPreview();
          setText(this.root.querySelector<HTMLElement>('[data-alchemy-in]'), n(take));
          setText(this.root.querySelector<HTMLElement>('[data-alchemy-out]'), n(out));
          this.root
            .querySelector<HTMLElement>('[data-alchemy-warn]')
            ?.toggleAttribute('hidden', !lost);
        }
        if (t.id === 'replay-progress' && this.model.replay) {
          // Keep the slider mounted while the pointer or keyboard changes its value.
          this.model.replay.paused = true;
          this.replayInputAt = performance.now();
          const time = document.querySelector('#replay-time');
          if (time)
            time.textContent = `${clock(Number(t.value))} / ${clock(this.model.replay.duration)}`;
          t.setAttribute('aria-valuetext', clock(Number(t.value)));
          const status = document.querySelector('.replay-status strong');
          if (status) status.textContent = this.replayStatusText();
        }
        if (t.id.startsWith('preset-name-')) {
          const slot = Number(t.id.slice('preset-name-'.length));
          this.presetNames.set(slot, {
            name: t.value,
            preset: this.model.state.armyPresets?.[slot] ?? null,
          });
        }
        if (t.id === 'army-code') {
          this.sharedArmyCode = t.value;
          const preview = this.root.querySelector('.army-import-preview');
          if (preview) preview.innerHTML = this.sharedArmyPreview();
        }
        if (t.id === 'layout-code') {
          this.layoutCode = t.value;
          // Re-rendering would drop the caret: update the summary and buttons in place.
          const code = layoutFromLink(t.value) ?? t.value.trim(),
            shared = code ? decodeLayout(code) : null;
          const summary = document.querySelector('.layout-import-summary');
          if (summary) {
            summary.textContent = this.layoutSummary(code, shared);
            summary.classList.toggle('bad', !!code && !shared);
          }
          document
            .querySelectorAll<HTMLButtonElement>('[data-action^="layout-import:"]')
            .forEach((b) => (b.disabled = !shared));
        }
        if (t.id === 'campaign-filter') {
          this.campaignFilter = t.value as typeof this.campaignFilter;
          this.render();
          this.modalEl.querySelector('.campaign-list')?.scrollTo(0, 0);
        }
        if (t.id === 'campaign-section' && t.value) {
          this.campaignFilter = 'all';
          this.render();
          this.scrollToStage(Number(t.value), true);
        }
        if (t.id === 'army-search' || t.id === 'army-show' || t.id === 'army-family') {
          if (t.id === 'army-search') this.armyFilter.query = t.value.slice(0, 40);
          else if (t.id === 'army-show') this.armyFilter.show = t.value as ArmyShow;
          else this.armyFilter.family = t.value as ArmyFamily;
          this.render();
        }
      },
      { signal },
    );
    document.addEventListener('keydown', (e) => this.keydown(e), { signal });
    model.onChange = (passive) => {
      // A refused price the client would offer to complete with gems asks first.
      if (model.shortfall && this.panel !== 'shortfall') return this.show('shortfall');
      return passive ? this.updateLive() : this.scheduleRender();
    };
    watchOfflineStatus(() => {
      if (this.panel === 'settings') this.scheduleRender();
    });
    // The browser's own gestures (back, swipe, Escape) leave full screen too.
    this.fullscreen.watch(() => {
      if (this.panel === 'settings') this.scheduleRender();
    }, signal);
    model.onToast = (message, presentation) =>
      presentation === 'announce' ? this.announce(message) : this.toast(message);
    model.onBattlePlacement = (spell) => {
      const shown = this.root.querySelector('#toast.show');
      const warning = shown?.textContent;
      if (
        shown?.classList.contains('raid-placement-warning') ||
        warning === SPELL_BOUNDARY_WARNING ||
        warning === BATTLE_READY_RETRY
      )
        this.toast('');
      if (!spell || model.battle?.spells[spell] !== 0) return;
      const action = model.activeSpell
        ? `spell:${model.activeSpell}`
        : !model.activeHero && !model.activeHeroKind &&
          model.troopSelected && model.troopRemaining(model.activeTroop) > 0
          ? `troop:${model.activeTroop}`
          : null;
      if (!action) return;
      const tray = this.hudEl.querySelector('.deploy-tray .army-tray');
      const card = tray?.querySelector<HTMLElement>(`[data-action="${action}"]`);
      if (!tray || !card) return;
      // Revealing an offscreen selection does not move a tray that already shows it.
      const visible = tray.getBoundingClientRect();
      const next = card.getBoundingClientRect();
      if (next.right <= visible.left || next.left >= visible.right)
        card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    scene.onSelect = () => {
      this.panel = null;
      this.drawerPanel = null;
      this.render();
    };
    scene.onVillageObject = (opens) => {
      if (model.battle) return;
      if (opens === 'trader') return this.show('trader');
      // The Super Troop building lists the boosts: the army's Super troops.
      this.panel = null;
      this.armyFilter = { query: '', show: 'all', family: 'super' };
      if (this.drawerPanel === 'army') this.render();
      else this.showDrawer('army');
    };
    this.render();
    this.stopLiveTimer = visibleInterval(() => this.updateLive(), 250);
    this.trackAnchor();
  }
  destroy() {
    this.campaignMapObserver?.disconnect();
    this.stopRepeat();
    this.cancelDrawerDrag?.();
    this.stopLiveTimer?.();
    if (this.raf) cancelAnimationFrame(this.rafId);
    this.raf = false;
    this.listeners.abort();
    this.portraitMotion.destroy();
    cancelAnimationFrame(this.toastFrame);
    this.starAward.clear();
    clearTimeout(this.practiceResultHold?.timer);
    this.clouds.destroy();
    this.scene.events?.off(Phaser.Scenes.Events.POST_UPDATE, this.positionContext, this);
  }
  private positionCanvasPlaceActions(point: { x: number; y: number; valid: boolean } | null) {
    if (!point || this.model.battle) {
      if (!this.canvasPlaceEl.hidden) this.canvasPlaceEl.hidden = true;
      return;
    }
    const opening = !!this.model.openingPlacementPreview;
    this.canvasPlaceEl.classList.toggle('opening-place-actions', opening);
    const pad = opening ? Math.max(54, Math.min(innerWidth / 960, innerHeight / 720) * 73) : 54;
    const x = Math.max(pad, Math.min(window.innerWidth - pad, point.x));
    let y = opening ? Math.max(66, Math.min(innerHeight - 5, point.y))
      : Math.max(76, Math.min(window.innerHeight - 96, point.y + 18));
    const banner = this.contextEl.firstElementChild;
    if (!opening && banner?.classList.contains('placement-banner')) {
      if (this.placementBannerBounds?.element !== banner)
        this.placementBannerBounds = { element: banner, rect: banner.getBoundingClientRect() };
      const bounds = this.placementBannerBounds.rect;
      if (x + pad > bounds.left && x - pad < bounds.right && y < bounds.bottom && y + 48 > bounds.top)
        y = Math.max(0, bounds.top - 48);
    }
    this.canvasPlaceEl.style.left = `${Math.round(x)}px`;
    this.canvasPlaceEl.style.top = `${Math.round(y)}px`;
    const confirm = this.canvasPlaceEl.querySelector<HTMLButtonElement>('.confirm')!;
    const cancel = this.canvasPlaceEl.querySelector<HTMLButtonElement>('.cancel')!;
    confirm.disabled = !point.valid;
    confirm.setAttribute('aria-label', opening ? 'Confirm placement' : 'Place here');
    cancel.setAttribute('aria-label', opening ? 'Cancel placement' : 'Discard placement');
    if (this.canvasPlaceEl.hidden) this.canvasPlaceEl.hidden = false;
  }
  private scheduleRender() {
    if (this.raf) return;
    this.raf = true;
    this.rafId = requestAnimationFrame(() => {
      this.raf = false;
      this.render();
    });
  }
  /** Keeps the building card pinned to its building while the camera moves. */
  private trackAnchor() {
    // Reposition on Phaser's post-update, in the same frame after the camera
    // moved. A standalone rAF loop races Phaser's own frame and trails by one.
    // The HUD is built before Phaser boots the scene, so `events` may not exist yet.
    this.scene.whenBooted(() => {
      this.positionContext();
      this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.positionContext, this);
    });
  }
  /** env(safe-area-inset-*) in pixels, read from a probe element and refreshed on resize. */
  private insets() {
    if (!this.safeInsets) {
      const probe = this.root.querySelector<HTMLElement>('#safe-probe');
      const style = probe ? getComputedStyle(probe) : null;
      const px = (v?: string) => parseFloat(v ?? '') || 0;
      this.safeInsets = {
        top: px(style?.paddingTop),
        right: px(style?.paddingRight),
        bottom: px(style?.paddingBottom),
        left: px(style?.paddingLeft),
      };
    }
    return this.safeInsets;
  }
  positionContext() {
    const card = this.contextEl.querySelector<HTMLElement>('.building-context[data-anchor]');
    if (!card) {
      this.anchorCard = null;
      this.lastAnchorLeft = -1;
      this.lastAnchorTop = -1;
      return;
    }
    // #context is rebuilt with innerHTML: a new card has no inline position yet. Its size and
    // the HUD floor are measured once per card (and per resize): reading them every frame
    // right after the previous frame's position write forced a layout per frame while panning.
    if (card !== this.anchorCard) {
      this.anchorCard = card;
      this.lastAnchorLeft = -1;
      this.lastAnchorTop = -1;
      this.anchorWidth = card.offsetWidth || 470;
      this.anchorHeight = card.offsetHeight || 120;
      this.anchorFloor = card.classList.contains('wall-context')
        ? Math.max(
            150,
            (document.querySelector('.resources')?.getBoundingClientRect().bottom ?? 0) + 8,
          )
        : 150;
    }
    const b = this.model.state.buildings.find((v) => v.id === Number(card.dataset.anchor));
    const o = this.model.selectedObstacle;
    const decoration = this.model.selectedDecoration;
    if (!b && !o && !decoration) return;
    const target = b ?? o ?? decoration!;
    const size = b
      ? BUILDINGS[b.kind].size
      : o
        ? OBSTACLES[o.kind].size
        : DECORATIONS[decoration!.kind].size;
    const p = this.scene.screenFor(target.x + size / 2, target.y + size / 2);
    const width = this.anchorWidth,
      height = this.anchorHeight;
    const inset = this.insets();
    const edgeLeft = Math.max(12, inset.left),
      edgeRight = Math.max(12, inset.right),
      edgeBottom = Math.max(12, inset.bottom);
    const left = Math.min(
      Math.max(width / 2 + edgeLeft, p.x),
      window.innerWidth - width / 2 - edgeRight,
    );
    const hudFloor = this.anchorFloor;
    const minTop = Math.min(
      hudFloor,
      Math.max(Math.max(8, inset.top), window.innerHeight - height - edgeBottom),
    );
    const maxTop = Math.max(
      minTop,
      window.innerHeight - height - (window.innerHeight >= 650 ? 150 + inset.bottom : edgeBottom),
    );
    const top = Math.min(Math.max(minTop, p.y - height - 62), maxTop);
    const leftPx = Math.round(left);
    const topPx = Math.round(top);
    // offsetWidth/offsetHeight force layout: skip style writes when pinned position is unchanged.
    if (leftPx === this.lastAnchorLeft && topPx === this.lastAnchorTop) return;
    this.lastAnchorLeft = leftPx;
    this.lastAnchorTop = topPx;
    card.style.left = `${leftPx}px`;
    card.style.top = `${topPx}px`;
  }
  toast(message: string) {
    if (message && this.model.battle?.finished && !this.model.replay) {
      this.deferredResultToast = message;
      return;
    }
    const el = document.querySelector<HTMLElement>('#toast')!;
    clearTimeout(this.toastTimer);
    const placement = message === DEPLOYMENT_BOUNDARY_WARNING && !!this.model.battle && !this.model.replay;
    if (placement) {
      if (!el.classList.contains('raid-placement-warning')) el.replaceChildren();
      const line = document.createElement('span');
      line.textContent = message;
      el.append(line);
      if (el.childElementCount > 4) el.firstElementChild!.remove();
      // Each rejected tap ages separately. A legal deployment can clear all four at once.
      window.setTimeout(() => {
        if (line.parentElement !== el) return;
        line.remove();
        if (!el.childElementCount) el.classList.remove('show', 'raid-placement-warning');
      }, 3200);
    } else {
      el.textContent = message;
      if (message) this.toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
    }
    el.classList.toggle('raid-placement-warning', placement);
    el.classList.toggle('show', !!message);
    this.scheduleToastPosition();
  }
  private scheduleToastPosition() {
    cancelAnimationFrame(this.toastFrame);
    this.toastFrame = requestAnimationFrame(() => positionHudToast(this.root, this.insets()));
  }
  private saveOk: boolean | undefined;
  setSaveState(ok: boolean) {
    if (ok === this.saveOk) return;
    this.saveOk = ok;
    document.querySelector('#save-state')!.textContent = ok
      ? ''
      : 'Saving is unavailable. Export your village in Settings.';
  }
  /** Keeps the campaign list's position for the next time it opens. */
  private rememberCampaign() {
    if (this.panel !== 'campaign') return;
    const list = this.modalEl.querySelector<HTMLElement>('.campaign-list');
    if (list && this.battleMenuMode === 'single') this.campaignScroll = list.scrollTop;
    const map = this.modalEl.querySelector('.goblin-map-scroll');
    if (map) this.mapScroll = map.scrollTop;
  }
  /** The next village worth attacking: the first open one without a star, else short of three. */
  private nextCampaignStage() {
    const stars = this.model.state.nativeCampaign?.stars ?? [];
    const open = NATIVE_CAMPAIGN.map((_, i) => i).filter(
      (i) => this.model.campaignOpen(i) && !campaignPending(i),
    );
    return open.find((i) => !stars[i]) ?? open.find((i) => (stars[i] ?? 0) < 3) ?? null;
  }
  private revealCampaignStage(index: number) {
    if (!this.modalEl.querySelector(`#campaign-stage-${index}`)) {
      this.campaignFilter = 'all';
      this.render();
    }
    this.scrollToStage(index, true);
  }
  /** Opens the list where the player left it, or at the next village on a first visit. */
  private positionCampaign() {
    const list = this.modalEl.querySelector<HTMLElement>('.campaign-list');
    if (!list) return;
    if (this.battleMenuMode !== 'single') return;
    if (this.campaignScroll !== null) list.scrollTop = this.campaignScroll;
    else this.scrollToStage(this.nextCampaignStage(), false);
    if (this.mapScroll !== null) this.modalEl.querySelector('.goblin-map-scroll')?.scrollTo(0, this.mapScroll);
  }
  private scrollToStage(index: number | null, focus: boolean) {
    if (index === null) return;
    const card = this.modalEl.querySelector<HTMLElement>(`#campaign-stage-${index}`);
    const list = this.modalEl.querySelector<HTMLElement>('.campaign-list');
    if (!card || !list) return;
    list.scrollTop += card.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
    const map = this.modalEl.querySelector<HTMLElement>('.goblin-map-scroll');
    const pin = map?.querySelector<HTMLElement>(`[data-map-stage="${index}"]`);
    if (map && pin) {
      const rect = pin.getBoundingClientRect();
      map.scrollTop += rect.top + rect.height / 2 - map.getBoundingClientRect().top - map.clientHeight / 2;
    }
    if (!focus) return;
    const attack = card.querySelector<HTMLButtonElement>('[data-action^="attack:"]');
    if (!attack || attack.disabled) return;
    // Compact screens can show the start of a row while its action is still clipped.
    const overflow = attack.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
    if (overflow > 0) list.scrollTop += overflow;
    attack.focus({ preventScroll: true });
  }
  private show(panel: Panel) {
    this.researchPrompt = undefined;
    if (panel !== 'research' && panel !== 'shortfall') this.researchChoice = undefined;
    if (panel === 'research' && this.panel !== 'shortfall') {
      this.researchChoice = undefined;
      this.researchScroll = 0;
    }
    if (panel === 'surrender') {
      const battle = this.model.battle;
      if (!battle?.started || battle.finished || this.model.replay) return;
      this.exitBattle = battle;
      this.scene.interruptDeploymentInput();
    }
    if (panel === 'cookbook' && this.cookbookLocked) return;
    if (panel !== 'magic-items' && panel !== 'trader' && panel !== 'trader-equipment') this.inventoryParent = undefined;
    if (this.panel === 'info' && (panel === 'producer-upgrade' || panel === 'producer-charge' || panel === 'producer-finish' || panel === 'producer-book') && this.model.selected !== null) {
      this.producerInfoReturn = { id: this.model.selected, page: this.infoPage, scroll: this.modalEl.querySelector('.ci-content')?.scrollTop ?? 0 };
      this.infoPage = 'stats';
    } else if (panel !== 'shortfall' && panel !== 'producer-upgrade' && panel !== 'producer-charge') {
      this.producerInfoReturn = undefined;
    } else if (!this.panel) this.producerInfoReturn = undefined;
    this.chargeHelp = false;
    if (panel !== 'producer-finish' && panel !== 'producer-cancel' && panel !== 'producer-book' && panel !== 'field-potion') this.fieldJob = undefined;
    if (panel !== 'guardians' && panel !== 'shortfall') this.guardianReview = undefined;
    if (panel !== 'hall-weapon-upgrade' && panel !== 'hall-weapon-hammer' && panel !== 'shortfall') this.hallWeaponReview = undefined;
    if (panel !== 'cannon-gear' && panel !== 'shortfall') this.cannonGear = undefined;
    if (panel !== 'producer-boost') this.producerOffer = undefined;
    this.buildingHammerReview = undefined;
    this.superCancelConfirm = null;
    if (panel !== 'heroes') this.heroCancelConfirm = null;
    this.rememberCampaign();
    this.upgradeOfferReturn =
      panel === 'shortfall' && (this.panel === 'info' || this.panel === 'guardians' || this.panel === 'hall-weapon-upgrade' || this.panel === 'hall-upgrade' || this.panel === 'cannon-upgrade' || this.panel === 'laboratory-upgrade' || this.panel === 'cannon-gear' || this.panel === 'producer-upgrade' || this.panel === 'producer-charge') && this.model.selected !== null
        ? {
            panel: this.panel,
            building: this.model.selected,
            scroll: this.modalEl.querySelector('.info-body')?.scrollTop ?? 0,
            focus: focusMark(this.actionSource ?? document.activeElement),
          }
        : undefined;
    // Another panel replaces an unanswered gem offer.
    if (panel !== 'shortfall') this.model.shortfall = null;
    // Keep the selected building behind its Details or Hero Hall panel so the
    // same context and launcher are available when the panel closes.
    const hallPanel = (['guardians', 'hall-weapon-hammer', 'hall-weapon-upgrade', 'magic-items', 'chiefs-journey', 'scenery', 'scenery-preview'].includes(panel ?? '') ||
      (this.inventoryParent === 'magic-items' && (panel === 'trader' || panel === 'trader-equipment'))) &&
      this.model.selected !== null && this.model.selected === this.model.townhall?.id;
    const preserveSelection = hallPanel || panel === 'laboratory-upgrade' ||
      ((panel === 'research' || (panel === 'shortfall' && this.researchChoice)) && this.model.state.buildings.some(b => b.id === this.model.selected && b.kind === 'laboratory')) ||
      panel === 'field-potion' || panel === 'producer-cancel' || panel === 'producer-book' || panel === 'producer-finish' || panel === 'producer-boost' || panel === 'producer-charge' || panel === 'producer-upgrade' || panel === 'opening-hall-upgrade' || panel === 'hall-upgrade' || panel === 'cannon-gear' || panel === 'cannon-upgrade' || panel === 'info' || (panel === 'heroes' && this.actionSource?.id === 'hero-hall-heroes');
    const selected = this.model.selected;
    // Mouse/touch activation does not necessarily focus a button (notably in
    // WebKit). Remember the actual launcher before cancellation can redraw it.
    if (panel && !this.panel) {
      this.focusBefore = focusMark(this.actionSource ?? document.activeElement);
      const body = document.querySelector('.drawer-body');
      this.drawerBefore = this.drawerPanel
        ? { panel: this.drawerPanel, left: body?.scrollLeft ?? 0, top: body?.scrollTop ?? 0, pickerLeft: body?.querySelector('.picker-catalog, .loadout-choices')?.scrollLeft }
        : null;
    }
    this.panel = panel;
    if (panel) {
      // The purchase card stays visible and inert under its confirmation or description.
      if (panel !== 'shield-buy' && panel !== 'shield-detail') this.drawerPanel = null;
      if (panel !== 'scout-hero-boost' && panel !== 'surrender') this.model.cancel();
      if (preserveSelection) this.model.selected = selected;
    }
    this.render();
    if (!this.model.battle) {
      if (panel === 'layouts') this.onSharedPreviewShown('layout');
      if (panel === 'army-presets') this.onSharedPreviewShown('army');
    }
  }
  private focusShieldStatus() {
    const status = this.modalEl.querySelector<HTMLElement>('.shield-status');
    const selector = status?.dataset.active === 'true' ? '.shield-remove'
      : status?.dataset.cooling === 'true' ? '.shield-continue' : '.shield-buy';
    this.modalEl.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }
  private focusModalAction(action: string, scroll = false) {
    const control = this.modalEl.querySelector<HTMLButtonElement>(`[data-action="${action}"]:not(:disabled):not([inert] *)`);
    control?.focus({ preventScroll: true });
    if (scroll) control?.scrollIntoView({ block: 'nearest' });
  }
  private focusGuardianCard(review: GuardianReview) {
    if (review.view === 'help') return this.focusModalAction('guardian-help');
    const button = this.modalEl.querySelector<HTMLElement>(`[data-action="guardian-${review.view}:${review.kind}"]`)
      ?? this.modalEl.querySelector<HTMLElement>(`[data-action="guardian-info:${review.kind}"]`);
    button?.focus({ preventScroll: true });
    button?.closest('.gd-card')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }

  private returnFromInventoryItem() {
    const item = this.inventoryItem;
    this.inventoryItem = undefined;
    this.inventoryReview = undefined;
    if (this.inventoryFromArmy) {
      this.inventoryFromArmy = false;
      this.closePanel();
    } else {
      this.render();
      this.focusModalAction(`mi-select:${item}`, true);
    }
  }
  private closePanel(afterExit = false) {
    if (this.panel === 'castle-selection') {
      this.castleSelection = undefined;
      if (this.castlePurchase) {
        this.panel = 'castle-purchase';
        this.render();
        this.focusModalAction('castle-buy-edit', true);
        return;
      }
    } else if (this.panel === 'castle-purchase') this.castlePurchase = undefined;
    if (this.panel === 'research' && this.researchPrompt) {
      const prompt = this.researchPrompt, choice = this.researchChoice;
      this.researchPrompt = undefined;
      this.render();
      const launcher = prompt.type === 'book' ? 'book-research'
        : prompt.type === 'hammer' ? `hammer-research:${prompt.kind}`
        : choice ? `research-commit:${choice.kind},${choice.level}` : 'research-finish';
      this.focusResearchControl(launcher);
      return;
    }
    if (this.panel === 'campaign' && this.matchHelp) {
      const action = 'match-help:' + this.matchHelp;
      this.matchHelp = undefined;
      this.render();
      this.focusModalAction(action);
      return;
    }
    if (this.matchDetail && this.panel === this.matchDetail.panel) {
      const action = this.matchDetail.launcher;
      this.matchDetail = undefined;
      this.show('campaign');
      this.focusModalAction(action);
      return;
    }
    if (this.panel === 'guardians' && this.guardianReview) {
      const review = this.guardianReview;
      const help = review.view === 'help' && this.modalEl.querySelector<HTMLElement>('.gd-help');
      if (help && !afterExit && !this.model.reducedMotion) {
        if (!help.inert) {
          help.inert = true;
          help.classList.add('closing');
          void Promise.allSettled(help.getAnimations({ subtree: true }).map(animation => animation.finished)).then(() => {
            if (help.isConnected && this.guardianReview === review) this.closePanel(true);
          });
        }
        return;
      }
      this.guardianReview = undefined;
      this.render();
      this.focusGuardianCard(review);
      return;
    }
    if (this.panel === 'magic-items' && this.inventoryItem) {
      if (this.inventoryReview) {
        const action = this.inventoryReview.key === 'sell' ? 'sell' : 'use';
        this.inventoryReview = undefined;
        this.render();
        this.focusModalAction(`mi-${action}:${this.inventoryItem}`);
        if (!this.modalEl.contains(document.activeElement)) this.focusModalAction('close');
      } else this.returnFromInventoryItem();
      return;
    }
    if (this.panel === 'trader' && this.inventoryParent === 'magic-items') {
      this.action('magic-items');
      return;
    }
    if (this.panel === 'magic-items' && this.inventoryParent === 'trader') {
      this.action('trader');
      return;
    }
    this.inventoryParent = undefined;
    if (this.panel === 'scenery-preview') {
      this.show('scenery');
      this.modalEl.querySelector<HTMLButtonElement>('[data-action="scenery-preview"]')?.focus({ preventScroll: true });
      return;
    }
    if (this.panel === 'more-settings' || this.panel === 'deployment-bar') {
      const closed = this.panel;
      this.show(closed === 'deployment-bar' ? 'more-settings' : 'settings');
      this.modalEl.querySelector<HTMLElement>(`[data-action="${closed}"]`)?.focus();
      return;
    }
    if (this.panel === 'producer-charge' && this.chargeHelp) {
      this.chargeHelp = false;
      this.render();
      this.modalEl.querySelector<HTMLButtonElement>('.charge-review-hint')?.focus({ preventScroll: true });
      return;
    }
    if (this.producerInfoReturn && (this.panel === 'producer-upgrade' || this.panel === 'producer-charge' || this.panel === 'producer-finish' || this.panel === 'producer-book')) {
      const book = this.panel === 'producer-book';
      const { id, page, scroll } = this.producerInfoReturn;
      const b = this.model.buildings.find(b => b.id === id);
      this.producerInfoReturn = undefined;
      if (b && this.model.selected === id && (!b.upgradeEnd || this.panel === 'producer-finish' || book)) {
        this.infoPage = page;
        this.show('info');
        this.modalEl.querySelector('.ci-content')?.scrollTo(0, scroll);
        const launcher = book && b.upgradeEnd ? '.cannon-info-book:enabled' : '.ci-upgrade:enabled';
        (this.modalEl.querySelector<HTMLButtonElement>(launcher) ?? this.modalEl.querySelector<HTMLButtonElement>('.ci-close'))?.focus({ preventScroll: true });
        return;
      }
    }
    if (this.panel === 'shield-info' && !afterExit && !this.model.reducedMotion) {
      const view = this.modalEl.querySelector<HTMLElement>('.shield-backdrop');
      if (view) {
        if (!view.inert) {
          view.inert = true;
          void playShieldExit(view).then(() => {
            if (view.isConnected && this.panel === 'shield-info') this.closePanel(true);
          });
        }
        return;
      }
    }
    if (this.panel === 'shield-remove') {
      this.show('shield-info');
      this.focusShieldStatus();
      return;
    }
    if (this.pendingRecipeDelete) { this.finishRecipeDelete(false); return; }
    if (this.panel === 'merge-confirm' && this.pendingMerge) {
      this.cancelMergePreview();
      return;
    }
    if (this.panel === 'recipe-confirm') {
      this.returnToRecipe();
      return;
    }
    this.producerOffer = undefined;
    const fieldId = this.fieldJob?.id ?? this.cannonGear?.id;
    this.fieldJob = undefined;
    this.superCancelConfirm = null;
    this.heroCancelConfirm = null;
    this.rememberCampaign();
    const weaponReview = this.hallWeaponReview;
    if (this.panel === 'shortfall') {
      const previous = this.upgradeOfferReturn;
      this.upgradeOfferReturn = undefined;
      this.model.dismissShortfall();
      if (this.researchChoice && this.model.laboratory && !this.model.battle) {
        const {kind, level} = this.researchChoice;
        if (this.model.state.research?.kind === kind || this.model.researchLevel(kind) !== level) this.researchChoice = undefined;
        this.show('research');
        this.focusModalAction(this.researchChoice ? `research-commit:${kind},${level}` : 'research-finish');
        return;
      }
      if (
        previous &&
        !this.model.battle &&
        this.model.state.buildings.some((building) => building.id === previous.building)
      ) {
        this.model.selected = previous.building;
        const building = this.model.state.buildings.find(b => b.id === previous.building)!;
        if (previous.panel === 'guardians') {
          const old = this.guardianReview;
          if (old?.view === 'upgrade' && this.model.guardianProgress(old.kind).upgradeEnd) this.guardianReview = undefined;
          this.show('guardians');
          if (this.guardianReview) this.focusModalAction('guardian-commit');
          else if (old) this.focusGuardianCard(old);
          return;
        }
        if (previous.panel === 'info' || !building.upgradeEnd) {
          this.show(previous.panel);
          this.modalEl.querySelector('.info-body')?.scrollTo(0, previous.scroll);
          restoreFocusMark(previous.focus);
          return;
        }
      }
    }
    this.researchChoice = undefined;
    this.cannonGear = undefined;
    this.scoutBoostReview = undefined;
    this.exitBattle = undefined;
    this.hallWeaponReview = undefined;
    if (this.panel === 'army-presets') this.choosingRecipeSlot = null;
    if (this.panel === 'treasure') this.treasureConfirm = null;
    this.inspectedRecipeChoice = undefined;
    this.panel = null;
    const previous = this.drawerBefore;
    this.drawerBefore = null;
    if (previous && !this.model.battle) this.drawerPanel = previous.panel;
    this.render();
    const body = document.querySelector('.drawer-body');
    if (body && previous) {
      body.scrollLeft = previous.left;
      body.scrollTop = previous.top;
      const catalog = body.querySelector('.picker-catalog, .loadout-choices');
      if (catalog && previous.pickerLeft !== undefined) {
        catalog.scrollLeft = previous.pickerLeft;
        const popup = catalog.closest<HTMLElement>('.loadout-picker');
        if (popup) syncRecipeHeroScroll(popup);
      }
    }
    this.restoreFocus();
    if (weaponReview && this.model.selected === weaponReview.id && document.activeElement === document.body) {
      const hall = this.model.townhall!;
      const next = hall.upgradeEnd ? `finish:${hall.id}` : this.model.townHallWeaponOffer(hall.id) ? `th-weapon:${hall.id}` : 'info';
      this.contextEl.querySelector<HTMLButtonElement>(`[data-action="${next}"]`)?.focus({ preventScroll: true });
    }
    if (fieldId !== undefined && this.model.selected === fieldId && document.activeElement === document.body)
      this.contextEl.querySelector<HTMLButtonElement>('.cannon-commands button')?.focus({ preventScroll: true });
  }
  private showDrawer(drawer: Drawer, fromCampaign = false, repeatAttack?: RepeatAttack, armyPage: 'overview' | 'edit' = 'edit', regularReview = false) {
    if (this.drawerPanel === drawer) {
      this.closeDrawer();
      return;
    }
    if (fromCampaign) {
      this.rememberCampaign();
      if (drawer === 'army' && !this.model.armyReady) {
        const trainable = TROOP_ORDER.filter((kind) => this.model.troopRoom(kind) > 0);
        if (trainable.length && !trainable.some((kind) => this.armyShown(kind, false)))
          this.armyFilter = { query: '', show: 'all', family: 'all' };
      }
    }
    this.vacantArmySlot = null;
    this.quickArmyOpen = false;
    this.regularReview = regularReview;
    if (regularReview) this.clouds.prepare();
    this.armyReturn = fromCampaign
      ? {
          panel: this.panel === 'campaign-scout' ? 'campaign-scout' : 'campaign',
          focus: this.focusBefore,
          launcher: focusMark(this.actionSource ?? document.activeElement),
          scoutScroll: this.modalEl.querySelector('.campaign-scout-content')?.scrollTop ?? 0,
          parentDrawer: this.drawerBefore,
        }
      : drawer === 'army' && this.panel === 'battle-log'
        ? { panel: 'battle-log', ...this.captureBattleLogReturn() }
        : undefined;
    this.shieldShopReturn = drawer === 'shop' && this.panel === 'shield-info'
      ? { launcher: this.focusBefore } : undefined;
    this.repeatAttack = repeatAttack;
    this.armyPage = armyPage;
    this.armyPicker = null;
    // Remember the launcher (the Train or Shop button) so closing the sheet can return to it.
    if (!this.drawerPanel)
      this.drawerLauncher = focusMark(this.actionSource ?? document.activeElement);
    this.drawerPanel = drawer;
    this.trainingOpeningArmy = drawer === 'army' && this.model.openingTask === 'trainWarriors';
    this.shopInfo = null;
    this.panel = null;
    this.drawerBefore = null;
    if (this.drawerPanel) this.model.cancel();
    this.render();
  }
  private closeDrawer() {
    if (this.recipeDraft && this.drawerPanel === 'army') { this.finishRecipeEdit(false); return; }
    this.armyPicker = null;
    this.trainingOpeningArmy = false;
    this.interruptHeldControl();
    const previous = this.drawerPanel === 'army' ? this.armyReturn : undefined;
    this.armyReturn = undefined;
    this.vacantArmySlot = null;
    this.quickArmyOpen = false;
    this.regularReview = false;
    this.repeatAttack = undefined;
    const shieldReturn = this.drawerPanel === 'shop' && this.shieldShopReturn;
    this.shieldShopReturn = undefined;
    this.drawerPanel = null;
    if (shieldReturn && !this.model.battle) {
      this.show('shield-info');
      this.focusBefore = shieldReturn.launcher;
      this.focusShieldStatus();
      return;
    }
    if (!previous || this.model.battle) this.render();
    else if (previous.panel === 'battle-log') this.returnToBattleLog(previous);
    else {
      this.show(previous.panel);
      this.focusBefore = previous.focus;
      this.drawerBefore = previous.parentDrawer;
      const scout = this.modalEl.querySelector('.campaign-scout-content');
      if (scout) scout.scrollTop = previous.scoutScroll;
      restoreFocusMark(previous.launcher);
    }
  }
  private captureBattleLogReturn(
    source = this.actionSource ?? document.activeElement,
  ): BattleLogReturn {
    return {
      scroll: this.modalEl.querySelector('.battle-log-body')?.scrollTop ?? 0,
      focus: focusMark(source),
      launcher: this.focusBefore,
    };
  }
  private returnToBattleLog(previous: BattleLogReturn) {
    this.show('battle-log');
    this.focusBefore = previous.launcher;
    const log = this.modalEl.querySelector('.battle-log-body');
    if (log) log.scrollTop = previous.scroll;
    restoreFocusMark(previous.focus);
    const control = document.activeElement;
    if (previous.focus && control instanceof HTMLElement && log?.contains(control)) {
      // Rotation can put the restored control outside the old scroll window.
      const bounds = control.getBoundingClientRect();
      const viewport = log.getBoundingClientRect();
      if (bounds.top < viewport.top || bounds.bottom > viewport.bottom)
        control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  private returnFromScout() {
    const log = this.scoutLogReturn;
    const campaignFocus = this.scoutCampaignFocus;
    const fromResult = this.scoutFromResult;
    this.scoutFromResult = false;
    this.scoutLogReturn = undefined;
    this.scoutCampaignFocus = null;
    if (log) this.returnToBattleLog(log);
    else {
      this.show('campaign');
      if (fromResult) this.revealCampaignStage(this.scoutedStage);
      else restoreFocusMark(campaignFocus);
    }
  }
  private restoreFocus() {
    restoreFocusMark(this.focusBefore);
  }
  private focusHeroUpgrade(kind: HeroKind) {
    const next = this.modalEl.querySelector<HTMLElement>(`[data-action="hero-upgrade:${kind}"]:enabled`);
    (next ?? this.modalEl.querySelector<HTMLElement>('.modal [data-action="close"]'))?.focus();
  }
  /**
   * Picks a building up out of the shop drawer and follows the pointer onto the
   * map, dropping it where the pointer is released. A tap or release over the drawer
   * keeps the building armed for a later map tap instead.
   */
  private beginDrawerDrag(kind: BuildingKind, event: PointerEvent) {
    this.cancelDrawerDrag?.();
    // Pressing a tile to drag (or to scroll the sheet) never opens the gem offer.
    this.model.beginBuild(kind, false);
    if (!this.model.placement) return;
    // The moving sheet must not retarget compatibility mouse events onto the map.
    event.preventDefault();
    const showDrag = () => {
      this.dragging = true;
      this.drawerEl.classList.add('dragging');
      this.hudEl.inert = false;
      this.scene.uiBlocked = false;
    };
    // Keep the touch scroll surface in place until the gesture heads out of the strip.
    if (event.pointerType !== 'touch') showDrag();
    this.scene.trackGhost(event.clientX, event.clientY);
    const { pointerId, clientX: startX, clientY: startY } = event;
    let dragged = false;
    // Match the canvas's allowance for small pointer movements during a tap.
    const movedFromPress = (e: PointerEvent) =>
      Math.hypot(e.clientX - startX, e.clientY - startY) > 7;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      dragged ||= movedFromPress(e);
      if (!this.dragging && dragged && Math.abs(e.clientY - startY) > Math.abs(e.clientX - startX))
        showDrag();
      if (this.dragging && dragged && this.model.openingPlacementPreview && this.scene.isMapScreenPoint(e.clientX, e.clientY)) {
        const g = this.scene.gridAtScreen(e.clientX, e.clientY);
        this.scene.chooseBuildTile(Math.floor(g.x), Math.floor(g.y));
      }
      this.scene.trackGhost(e.clientX, e.clientY);
    };
    const finish = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      this.cancelDrawerDrag = null;
      this.dragging = false;
      this.scene.releaseGhost();
    };
    const cancel = (closeDrawer = true) => {
      finish();
      if (closeDrawer) this.drawerPanel = null;
      this.model.cancel();
      this.render();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (e.type === 'pointercancel') {
        // The browser cancels the tentative pickup when it takes over horizontal scrolling.
        cancel(false);
        return;
      }
      dragged ||= movedFromPress(e);
      finish();
      if (dragged && this.scene.isMapScreenPoint(e.clientX, e.clientY)) {
        const g = this.scene.gridAtScreen(e.clientX, e.clientY);
        if (this.scene.chooseBuildTile(Math.floor(g.x), Math.floor(g.y))) {
          this.drawerPanel = null;
          this.render();
          return;
        }
      }
      // Keep the building picked up after a tap or rejected drop.
      this.drawerPanel = null;
      if (e.pointerType === 'touch') {
        // Keep the press target mounted through touchend so Phaser clears the touch.
        this.cancelledActionPointers.add(pointerId);
        this.scheduleRender();
        return;
      }
      this.render();
    };
    this.cancelDrawerDrag = cancel;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    this.render();
  }
  private action(a: string) {
    const [verb, arg] = a.split(':');
    // The map button and village detail button lead to the same campaign attack.
    const cloudIntent = verb === 'map-attack' || verb === 'attack' ? `attack:${arg}` : verb;
    this.clouds.cancelCover(cloudIntent);
    const m = this.model;
    switch (verb) {
      case 'blacksmith':
        this.show('blacksmith');
        break;
      case 'equipment-view':
        // Classic King item links open the King's own gear, the record battles carry.
        if (!validEquipmentKind(arg)) break;
        this.nativeOrePurchase = null;
        this.inspectedSmithHero = 'king';
        this.inspectedNativeItem = LEGACY_ITEM[arg];
        this.show('blacksmith');
        break;
      case 'blacksmith-hero':
        this.nativeOrePurchase = null;
        this.inspectedSmithHero = (HERO_KINDS as string[]).includes(arg)
          ? (arg as HeroKind)
          : 'king';
        this.show('blacksmith');
        break;
      case 'trader-equipment-hero':
        if (HERO_KINDS.includes(arg as HeroKind) && m.heroProgress(arg as HeroKind)) {
          this.inspectedSmithHero = arg as HeroKind;
          this.show('trader-equipment');
        }
        break;
      case 'native-item':
      case 'native-slot':
        this.nativeOrePurchase = null;
        if (validItem(arg)) this.inspectedSmithHero = itemHero(arg);
        this.inspectedNativeItem = arg;
        this.show('blacksmith');
        break;
      case 'native-equip': {
        const [slug, rawSlot] = arg.split(',');
        if (Number(rawSlot) <= 1) m.equipItem(this.inspectedSmithHero, slug, Number(rawSlot));
        break;
      }
      case 'native-upgrade': {
        const [slug, rawLevel] = arg.split(','),
          level = Number(rawLevel);
        if (!m.blacksmith) break;
        if (m.gear.levels[slug] !== level) break;
        const cost = itemUpgradeCost(slug, level);
        if (!cost) break;
        const gems = ORE_KEYS.reduce(
          (sum, k) => sum + Math.max(0, cost[k] - m.ores[k]) * ORES[k].gems,
          0,
        );
        if (gems > 0) {
          this.nativeOrePurchase = { slug, level, gems };
          this.show('blacksmith');
        } else if (m.upgradeItem(slug, level)) this.audio.play('build');
        break;
      }
      case 'native-ore-buy': {
        const purchase = this.nativeOrePurchase;
        this.nativeOrePurchase = null;
        if (purchase && m.upgradeItem(purchase.slug, purchase.level, purchase.gems))
          this.audio.play('build');
        this.show('blacksmith');
        break;
      }
      case 'native-ore-cancel':
        this.nativeOrePurchase = null;
        this.show('blacksmith');
        break;
      case 'epic-buy':
        m.buyEpicItem(arg);
        break;
      case 'close':
        this.closePanel();
        break;
      case 'treasure-pack': {
        const [resource, share] = arg.split(',');
        const pack = TREASURE_PACKS.find(
          (p) => p.resource === resource && p.share === Number(share),
        );
        if (!pack || m.battle) break;
        this.treasureConfirm = { resource: pack.resource, share: pack.share };
        this.show('treasure');
        break;
      }
      case 'treasure-buy': {
        const p = this.treasureConfirm;
        if (p && m.buyResourcePack(p.resource, p.share))
          this.audio.effect(
            p.resource === 'gold'
              ? 'Collect Gold'
              : p.resource === 'dark'
                ? 'Collect Dark Elixir'
                : 'Collect Elixir',
            'collect',
          );
        this.closePanel();
        break;
      }
      case 'shortfall-buy': {
        const bought = m.buyShortfall();
        this.closePanel();
        // A bought building or decoration is in hand: the village needs to be clear to place it.
        if (bought && (m.placement || m.decorationPlacement)) {
          this.drawerPanel = null;
          this.render();
        }
        if (bought) this.audio.play('build');
        break;
      }
      case 'wall-move':
        m.beginWallMove();
        break;
      case 'sweeper-rotate':
        m.rotateSweeper();
        this.audio.playModeToggle();
        break;
      case 'skeleton-mode':
        m.toggleSkeletonMode();
        this.audio.playModeToggle();
        break;
      case 'inferno-mode':
        this.model.toggleInfernoMode();
        this.audio.playModeToggle();
        break;
      case 'spell-tower-weapon':
        this.model.cycleSpellTowerWeapon();
        this.audio.playModeToggle();
        break;
      case 'xbow-mode':
        if (arg === 'ground' || arg === 'both') {
          m.toggleXbowMode(arg);
          this.audio.playModeToggle();
        } else if (!arg) {
          m.toggleXbowMode();
          this.audio.playModeToggle();
        }
        break;
      case 'merge': {
        const [kind, id] = arg.split('.');
        if (m.battle || !isMergedKind(kind as BuildingKind)) break;
        const result = kind as MergedKind;
        const anchor = Number(id);
        const { inputs } = m.mergeCandidates(result, anchor);
        if (!inputs?.some((input) => input.id === anchor)) break;
        this.pendingMerge = { result, anchor, inputs: inputs.map((input) => input.id) };
        this.show('merge-confirm');
        break;
      }
      case 'merge-cancel':
        if (this.panel === 'merge-confirm') this.cancelMergePreview();
        break;
      case 'merge-confirm': {
        const pending = this.pendingMerge;
        if (this.panel !== 'merge-confirm' || !pending) break;
        if (m.merge(pending.result, pending.anchor, pending.inputs)) {
          this.pendingMerge = undefined;
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'guardians':
      case 'guardian-builder-job': {
        const th = m.townhall;
        if (!th || th.level < 18 || m.battle || (verb === 'guardians' && m.selected !== th.id)) break;
        if (verb === 'guardian-builder-job') m.selected = th.id;
        this.guardianReview = undefined;
        this.show('guardians');
        const kind = verb === 'guardian-builder-job' ? arg : th.guardian ?? 'longshot';
        const card = this.modalEl.querySelector<HTMLElement>(`.gd-card[data-guardian="${kind}"]`);
        card?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
        if (verb === 'guardian-builder-job') card?.querySelector<HTMLElement>('.gd-finish')?.focus();
        break;
      }
      case 'guardian-help':
      case 'guardian-info':
      case 'guardian-upgrade':
      case 'guardian-cancel':
      case 'guardian-book':
      case 'guardian-finish':
      case 'guardian-select': {
        if (this.panel !== 'guardians' || this.guardianReview) break;
        const kind = arg as GuardianKind;
        if (verb === 'guardian-help') this.guardianReview = { view: 'help' };
        else if (!GUARDIAN_KINDS.includes(kind)) break;
        else if (verb === 'guardian-select') {
          if (m.selectGuardian(kind)) this.focusModalAction(`guardian-info:${kind}`, true);
          break;
        } else if (verb === 'guardian-info') this.guardianReview = { view: 'info', kind };
        else if (verb === 'guardian-upgrade') {
          const offer = m.guardianOffer(kind);
          if (!offer) break;
          this.guardianReview = { view: 'upgrade', kind, ...offer };
        } else {
          const g = m.guardianProgress(kind);
          if (!g.upgradeEnd || !g.revision) break;
          const view = verb === 'guardian-cancel' ? 'cancel' : verb === 'guardian-finish' ? 'finish' : 'book';
          this.guardianReview = { view, kind, revision: g.revision, book: m.booksFor({ guardian: kind })[0] };
        }
        this.render();
        this.focusModalAction('close');
        break;
      }
      case 'guardian-commit': {
        const r = this.guardianReview;
        if (this.panel !== 'guardians' || !r || r.view === 'help' || r.view === 'info') break;
        const kind = r.kind;
        let done = false;
        if (r.view === 'upgrade') done = m.upgradeGuardian(kind, r.key);
        else if (r.view === 'finish') done = m.finishGuardian(kind, r.revision);
        else if (r.view === 'cancel') done = m.cancelGuardian(kind, r.revision);
        else if (r.book && m.guardianProgress(kind).revision === r.revision) done = m.useBook(r.book, { guardian: kind });
        if (done) {
          this.closePanel();
          if (r.view === 'upgrade') this.audio.play('build');
        }
        break;
      }
      case 'supercharge': {
        const b = m.state.buildings.find(b => b.id === Number(arg));
        if (!b) break;
        if (isCollector(b.kind)) {
          if (m.selected !== b.id || b.upgradeEnd || b.level !== BUILDINGS[b.kind].maxLevel) break;
          if (this.panel !== 'info') this.infoPage = 'stats';
          this.show('producer-charge');
        } else if (m.supercharge(b.id)) this.audio.play('build');
        break;
      }
      case 'charge-page':
        if (this.panel === 'producer-charge' && (arg === 'stats' || arg === 'details')) this.turnInfoPage(arg);
        break;
      case 'charge-help':
        if (this.panel === 'producer-charge') {
          this.chargeHelp = true;
          this.render();
          this.modalEl.querySelector<HTMLButtonElement>('[data-action="close"]')?.focus();
        }
        break;
      case 'charge-commit': {
        const [id, charge] = arg.split(',').map(Number);
        const b = m.state.buildings.find(b => b.id === id);
        if (this.panel !== 'producer-charge' || this.chargeHelp || id !== m.selected || !b ||
            !isCollector(b.kind) || (b.supercharge ?? 0) + 1 !== charge) break;
        if (m.supercharge(id)) {
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'gear-up': {
        const b = m.state.buildings.find(v => v.id === Number(arg));
        if (b && isGearable(b.kind) && m.selected === b.id && !this.panel) {
          this.cannonGear = { kind: b.kind, id: b.id, level: b.level, revision: b.producerJobRevision ?? 0 };
          this.show('cannon-gear');
        } else if (m.gearUp(Number(arg))) this.audio.play('build');
        break;
      }
      case 'cannon-gear-commit': {
        const q = this.cannonGear, b = m.state.buildings.find(v => v.id === m.selected);
        if (!q || this.panel !== 'cannon-gear' || !b || b.kind !== q.kind || b.id !== q.id || b.level !== q.level ||
            (b.producerJobRevision ?? 0) !== q.revision || arg !== `${q.id},${q.revision}` || m.gearUpIssue(b)) break;
        if (m.gearUp(b.id)) { this.closePanel(); this.audio.play('build'); }
        break;
      }
      case 'th-weapon':
      case 'th-weapon-hammer': {
        if (this.panel || m.selected !== Number(arg)) break;
        const offer = m.townHallWeaponOffer(Number(arg));
        const hammer = verb === 'th-weapon-hammer';
        if (!offer || (hammer && !m.magicItemCount('hammer-of-building'))) break;
        this.hallWeaponReview = offer;
        this.show(hammer ? 'hall-weapon-hammer' : 'hall-weapon-upgrade');
        break;
      }
      case 'hall-weapon-commit': {
        const offer = this.hallWeaponReview;
        const hammer = this.panel === 'hall-weapon-hammer';
        if ((!hammer && this.panel !== 'hall-weapon-upgrade') || !offer || m.selected !== offer.id || arg !== offer.key) break;
        const started = hammer ? m.useHammer('hammer-of-building', { weapon: offer.id, review: offer.key })
          : m.upgradeTownHallWeapon(offer.id, offer.key);
        if (started) {
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'spelltower-mode':
        this.model.cycleSpellTowerMode();
        this.audio.playModeToggle();
        break;
      case 'mortar-mode':
      case 'archer-tower-mode':
      case 'cannon-mode': {
        const [id, mode] = arg.split(',');
        if (this.panel) break;
        const switched = verb === 'archer-tower-mode'
          ? isGearMode(mode) && m.setArcherTowerMode(Number(id), mode)
          : isCannonMode(mode) && m.setBurstMode(Number(id), verb === 'mortar-mode' ? 'mortar' : 'cannon', mode);
        if (switched) {
          this.audio.playModeToggle();
          this.render();
          this.contextEl.querySelector<HTMLButtonElement>('.cannon-command-mode')?.focus({ preventScroll: true });
        }
        break;
      }
      case 'gear-mode':
        this.model.toggleGearMode();
        this.audio.playModeToggle();
        break;
      case 'wall-rotate':
        if (m.wallMove || m.beginWallMove()) m.rotateWallMove();
        break;
      case 'wall-place':
        if (m.confirmWallMove()) this.audio.play('build');
        break;
      case 'wall-more':
        m.openWallBatch();
        break;
      case 'wall-row':
        m.selectWallRow();
        break;
      case 'wall-single':
        m.selectSingleWall();
        break;
      case 'wall-count':
        m.adjustWallSelection(Number(arg));
        break;
      case 'wall-info-upgrade':
        m.upgradeWalls([Number(arg)], 'gold');
        break;
      case 'wall-upgrade':
        m.upgradeWalls(
          m.selectedWalls.map((b) => b.id),
          arg as 'gold' | 'elixir',
        );
        break;
      case 'obstacle-shovel':
        m.shovelObstacle(Number(arg));
        break;
      case 'obstacle-move':
        m.moveObstacle(Number(arg));
        break;
      case 'obstacle-remove':
        m.removeObstacle(Number(arg));
        break;
      case 'obstacle-cancel':
        m.cancelObstacleRemoval(Number(arg));
        break;
      case 'obstacle-finish':
        m.finishObstacleRemoval(Number(arg));
        break;
      case 'close-drawer':
        this.closeDrawer();
        break;
      case 'heroes':
      case 'pets': {
        this.show(verb);
        const kind = verb === 'heroes' ? 'hero' : 'pet';
        const section = Array.from(this.modalEl.querySelectorAll<HTMLElement>(`.hero-section[data-${kind}]`))
          .find(el => el.dataset[kind] === arg);
        const heading = section?.querySelector<HTMLElement>('h2');
        if (heading) {
          heading.tabIndex = -1;
          heading.scrollIntoView({ block: 'center' });
          heading.focus({ preventScroll: true });
        }
        break;
      }
      case 'hero-builder-job': {
        if (m.battle || !(HERO_KINDS as readonly string[]).includes(arg)) break;
        this.show('heroes');
        const finish = this.modalEl.querySelector<HTMLElement>(`[data-action="hero-finish:${arg}"]`);
        finish?.scrollIntoView({ block: 'center' });
        finish?.focus({ preventScroll: true });
        break;
      }
      case 'journey':
        this.show('journey');
        break;
      case 'scenery':
        if (m.battle || m.selected !== m.townhall?.id) break;
        this.sceneryChoice = m.activeHomeScenery;
        this.show('scenery');
        break;
      case 'scenery-choice': {
        const choice = homeScenery(arg);
        if (this.panel !== 'scenery' || !choice) break;
        this.sceneryChoice = choice;
        this.render();
        break;
      }
      case 'scenery-preview':
        if (this.panel === 'scenery') this.show('scenery-preview');
        break;
      case 'scenery-apply':
        if (this.panel === 'scenery' && arg === this.sceneryChoice.id && m.selectHomeScenery(arg))
          this.closePanel();
        break;
      case 'magic-items': {
        const returning = this.panel === 'trader' && this.inventoryParent === 'magic-items';
        this.inventoryParent = this.panel === 'trader' && !returning ? 'trader' : undefined;
        this.inventoryItem = undefined;
        this.inventoryReview = undefined;
        if (!returning) this.inventoryScroll = 0;
        this.inventoryFromArmy = false;
        this.show('magic-items');
        if (returning) this.focusModalAction('trader', true);
        break;
      }
      case 'treasury':
        this.show('treasury');
        break;
      case 'starter':
        this.show('starter');
        break;
      case 'treasury-collect':
        this.model.collectTreasury();
        break;
      case 'trader': {
        const returning = this.panel === 'magic-items' && this.inventoryParent === 'trader';
        if (this.panel === 'magic-items') {
          this.inventoryScroll = this.modalEl.querySelector('.mi-scroll')?.scrollTop ?? 0;
          this.inventoryParent = returning ? undefined : 'magic-items';
        } else if (this.panel !== 'trader-equipment') this.inventoryParent = undefined;
        this.show('trader');
        if (returning) this.focusModalAction('magic-items');
        break;
      }
      case 'trader-equipment':
        this.show('trader-equipment');
        break;
      case 'trader-buy':
        m.buyDeal(arg);
        this.render();
        break;
      case 'starter-claim':
        m.claimStarterTier(Number(arg));
        this.render();
        break;
      case 'mi-select':
      case 'army-boost': {
        if (!Object.hasOwn(MAGIC_ITEMS, arg)) break;
        const army = verb === 'army-boost';
        if (army) {
          if (this.drawerPanel !== 'army' || (arg !== 'hero-potion' && arg !== 'power-potion')) break;
          if (!m.magicItemCount(arg) && !m.boostLeft(arg === 'hero-potion' ? 'heroes' : 'army')) break;
        }
        if (!army && (this.panel !== 'magic-items' || this.inventoryItem)) break;
        this.inventoryItem = arg;
        this.inventoryReview = undefined;
        this.inventoryFromArmy = army;
        if (army) {
          this.inventoryScroll = 0;
          this.show('magic-items');
        } else this.render();
        this.focusModalAction(army && m.magicItemCount(arg) ? `mi-use:${arg}` : 'close');
        break;
      }
      case 'mi-sell':
      case 'mi-use':
      case 'mi-job': {
        const kind = this.inventoryItem;
        if (this.panel !== 'magic-items' || !kind || !m.magicItemCount(kind)) break;
        const sale = verb === 'mi-sell', job = verb === 'mi-job';
        if ((job && this.inventoryReview?.key !== 'choose') || (!job && (kind !== arg || this.inventoryReview))) break;
        const offers = useOffers(m, kind);
        if (sale && MAGIC_ITEMS[kind].gemValue) {
          this.inventoryReview = { key: 'sell', title: inventorySource.text.sale, text: '' };
        } else if (job) this.inventoryReview = offers.find(o => o.key === arg);
        else if (offers.length === 1) this.inventoryReview = offers[0];
        else if (offers.length) this.inventoryReview = { key: 'choose', title: MAGIC_ITEMS[kind].name, text: '' };
        this.render();
        this.focusModalAction(this.inventoryReview?.key === 'choose' ? `mi-job:${offers[0].key}` : 'close');
        break;
      }
      case 'mi-confirm': {
        const review = this.inventoryReview;
        if (this.panel !== 'magic-items' || this.inventoryItem !== arg || !review) break;
        const offer = useOffers(m, arg).find(o => o.key === review.key && o.researchJob === review.researchJob);
        this.inventoryReview = undefined;
        let committed = false;
        if (review.key === 'sell') committed = m.sellMagicItem(arg);
        else if (offer?.target) committed = m.useBook(arg, offer.target);
        else if (offer?.key === 'boost') committed = m.usePotion(arg);
        else if (offer?.key.startsWith('fill-')) committed = m.useRune(arg);
        if (committed) this.returnFromInventoryItem();
        else {
          this.render();
          this.focusModalAction('close');
        }
        break;
      }
      case 'book-building':
      case 'book-hero':
      case 'book-pet': {
        const target =
          verb === 'book-building'
            ? { building: Number(arg) }
            : verb === 'book-pet'
                ? { pet: true as const }
                : { hero: arg as HeroKind };
        const book = m.booksFor(target)[0];
        if (book) m.useBook(book, target);
        this.render();
        break;
      }
      case 'cannon-info-hammer':
      case 'producer-info-hammer':
      case 'producer-info-hammer-confirm':
      case 'cannon-info-hammer-confirm': {
        const producer = verb.startsWith('producer');
        const b = m.buildings.find(b => b.id === m.selected && (producer ? isCollector(b.kind) || isStorage(b.kind) : isGearable(b.kind)));
        if ((this.panel !== 'info' && !(producer && this.panel === 'producer-upgrade')) || !b || arg !== `${b.id},${b.level}` ||
            b.upgradeEnd || b.level >= m.maxLevel(b.kind) || !m.magicItemCount('hammer-of-building') || m.busy >= m.builders) break;
        if (!verb.endsWith('-confirm')) {
          this.buildingHammerReview = arg;
          this.render();
          this.modalEl.querySelector<HTMLButtonElement>('.ci-item')?.focus({ preventScroll: true });
        } else if (this.buildingHammerReview === arg) {
          this.buildingHammerReview = undefined;
          if (m.useHammer('hammer-of-building', { building: b.id }) && this.panel === 'producer-upgrade') this.closePanel();
        }
        break;
      }
      case 'hammer-building':
        m.useHammer('hammer-of-building', { building: Number(arg) });
        break;
      case 'hammer-research': {
        const choice = this.researchChoice;
        if (this.panel !== 'research' || this.researchPrompt || choice?.kind !== arg ||
            choice.level !== m.researchLevel(choice.kind) || m.researchIssue(choice.kind) ||
            m.state.research?.kind === choice.kind) break;
        const item = isSpellKind(choice.kind) ? 'hammer-of-spells' : 'hammer-of-fighting';
        if (m.magicItemCount(item)) this.reviewResearchPayment({ type: 'hammer', ...choice, item });
        break;
      }
      case 'hammer-hero':
        m.useHammer('hammer-of-heroes', { hero: arg as HeroKind });
        this.render();
        break;
      case 'hammer-pet':
        m.useHammer('hammer-of-heroes', { pet: arg as PetKind });
        this.render();
        break;
      case 'wall-ring':
        m.useWallRing(Number(arg));
        break;
      case 'wall-ring-group':
        m.useWallRings(m.selectedWalls.map((wall) => wall.id));
        break;
      case 'super-potion':
        m.useSuperPotion(arg as TroopKind);
        this.render();
        break;
      case 'crafting':
        this.craftingStation = Number(arg);
        this.show('crafting');
        break;
      case 'helpers':
        this.show('helpers');
        break;
      case 'helper-buy':
        if ((HELPER_KINDS as readonly string[]).includes(arg) && m.buyHelper(arg as HelperKind))
          this.audio.play('build');
        break;
      case 'helper-repeat':
        if ((HELPER_KINDS as readonly string[]).includes(arg)) {
          const kind = arg as HelperKind;
          this.helperRepeat[kind] = !this.helperRepeat[kind];
          this.render();
        }
        break;
      case 'alchemy-from':
      case 'alchemy-to':
        if ((CONVERT_RESOURCES as readonly string[]).includes(arg)) {
          const r = arg as ConvertResource;
          if (verb === 'alchemy-from') {
            this.alchemyFrom = r;
            this.alchemyAmount = null;
            if (this.alchemyTo === r) this.alchemyTo = CONVERT_RESOURCES.find((v) => v !== r)!;
          } else if (r !== this.alchemyFrom) this.alchemyTo = r;
          this.render();
        }
        break;
      case 'alchemy-convert':
        if (m.convertResources(this.alchemyFrom, this.alchemyTo, this.alchemyTake())) {
          this.alchemyAmount = null;
          this.audio.play('collect');
        }
        break;
      case 'helper-stop':
        if ((HELPER_KINDS as readonly string[]).includes(arg))
          m.stopHelperRepeat(arg as HelperKind);
        break;
      case 'helper-assign': {
        const [kind, id] = [arg.slice(0, arg.indexOf('.')), arg.slice(arg.indexOf('.') + 1)];
        if (!(HELPER_KINDS as readonly string[]).includes(kind)) break;
        const job = m.helperJobs(kind as HelperKind).find((j) => helperJobId(j.target) === id);
        if (
          job &&
          m.assignHelper(kind as HelperKind, job.target, this.helperRepeat[kind as HelperKind])
        )
          this.audio.play('build');
        break;
      }
      case 'craft-choose':
        if (this.craftingStation !== null && validCraftedKind(arg))
          m.chooseCrafted(this.craftingStation, arg);
        break;
      case 'craft-module': {
        const [kind, module] = arg.split('-');
        if (this.craftingStation !== null && validCraftedKind(kind))
          if (m.upgradeCraftedModule(this.craftingStation, kind, Number(module)))
            this.audio.play('build');
        break;
      }
      case 'journey-claim':
        m.claimJourney(Number(arg));
        break;
      case 'book-of-heroes':
        if ((HERO_KINDS as string[]).includes(arg)) m.useBookOfHeroes(arg as HeroKind);
        break;
      case 'progression':
        this.show(!this.drawerPanel && this.model.selected === this.model.townhall?.id ? 'chiefs-journey' : 'progression');
        break;
      case 'hero-upgrade':
        this.heroCancelConfirm = null;
        if (
          arg && (HERO_KINDS as string[]).includes(arg)
            ? m.upgradeRosterHero(arg as HeroKind)
            : m.upgradeHero()
        )
          this.audio.effect('Start Hero Upgrade', 'build');
        break;
      case 'hero-cancel-request':
        if ((HERO_KINDS as string[]).includes(arg) && m.heroUpgradeCancellation(arg as HeroKind)) {
          this.heroCancelConfirm = arg as HeroKind;
          this.render();
          this.modalEl.querySelector<HTMLElement>('[data-action="hero-cancel-keep"]')?.focus();
        }
        break;
      case 'hero-cancel-keep': {
        const kind = this.heroCancelConfirm;
        this.heroCancelConfirm = null;
        this.render();
        this.modalEl
          .querySelector<HTMLElement>(`[data-action="hero-cancel-request:${kind}"]`)
          ?.focus();
        break;
      }
      case 'hero-cancel-confirm': {
        const kind = this.heroCancelConfirm;
        this.heroCancelConfirm = null;
        if (!kind || kind !== arg || !m.cancelRosterHeroUpgrade(kind)) this.render();
        break;
      }
      case 'hero-finish':
        if (arg && (HERO_KINDS as string[]).includes(arg)) m.finishRosterHero(arg as HeroKind);
        else m.finishHero();
        break;
      case 'warden-mode':
        m.toggleWardenMode();
        break;
      case 'hero-lineup': {
        if (!(HERO_KINDS as string[]).includes(arg)) break;
        const kind = arg as HeroKind;
        if (!m.heroProgress(kind)) break;
        const current = m.heroLineup;
        if (current.includes(kind)) break;
        const replace = this.heroSwapTarget(current, kind);
        const next = replace
          ? current.map((hero) => (hero === replace ? kind : hero))
          : [...current, kind];
        if (!m.setHeroLineup(next)) m.notify('That hero cannot join the lineup right now.');
        break;
      }
      case 'pet-research':
        if (validPet(arg)) m.researchPet(arg);
        break;
      case 'pet-finish':
        m.finishPetResearch();
        break;
      case 'pet-assign': {
        const [pet, hero] = arg.split(',');
        if (!validPet(pet)) break;
        if (hero === 'none') {
          const current = Object.entries(m.petProgress.assigned).find(([, p]) => p === pet)?.[0];
          if (current) m.assignPet(current as HeroKind, null);
        } else if ((HERO_KINDS as string[]).includes(hero)) {
          // Assigning an already-assigned pet moves it; the model enforces one pet per hero.
          const current = Object.entries(m.petProgress.assigned).find(([, p]) => p === pet)?.[0];
          if (current === hero) break;
          m.assignPet(hero as HeroKind, pet as PetKind);
        }
        break;
      }
      case 'hero-select': {
        if (m.battle) this.scene.interruptDeploymentInput();
        // Native battles (v51+) carry the whole roster; legacy battles carry one King.
        if (arg && (HERO_KINDS as string[]).includes(arg)) {
          const kind = arg as HeroKind;
          const hero = m.battle?.nativeHeroes?.find((h) => h.kind === kind);
          if (!hero) break;
          if (m.activeSpell === 'revive' && m.battle?.nativeReviveTargets) {
            m.castReviveOnHero(kind);
            break;
          }
          if (hero.unitId === null) {
            m.selectNativeHero(kind);
            this.audio.playCardSelect('hero');
          } else void m.activateNativeHeroAbility(kind);
          break;
        }
        if (m.battle?.nativeHeroes?.length) {
          const heroes = m.battle.nativeHeroes;
          if (m.activeSpell === 'revive' && m.battle.nativeReviveTargets) {
            const target = heroes.find((hero) => m.canReviveHero(hero.kind));
            if (target) m.castReviveOnHero(target.kind);
            break;
          }
          const ready = heroes.filter((h) => {
            const unit = m.battle!.units.find((u) => u.id === h.unitId);
            return h.unitId === null || (!!unit && unit.hp > 0 && !h.abilityUsed);
          });
          if (!ready.length) break;
          // H cycles through ready heroes; a second press on a deployed hero fires its ability.
          const current = heroes.find((h) => h.kind === m.activeHeroKind);
          const currentUnit = m.battle.units.find((u) => u.id === current?.unitId);
          if (
            current &&
            current.unitId !== null &&
            currentUnit &&
            currentUnit.hp > 0 &&
            !current.abilityUsed
          ) {
            void m.activateNativeHeroAbility(current.kind);
            break;
          }
          const at = current ? ready.findIndex((h) => h.kind === current.kind) : -1;
          const next = ready[(at + 1) % ready.length];
          if (next.unitId === null) m.selectNativeHero(next.kind);
          else void m.activateNativeHeroAbility(next.kind);
          break;
        }
        if (!m.battle?.hero) break;
        if (m.battle.hero.unitId === null) {
          m.activeHero = true;
          m.activeHeroKind = null;
          m.activeSpell = null;
          m.changed();
        } else m.activateHeroAbility();
        break;
      }
      case 'shop':
        this.tab = m.openingShopKind ? this.openingShopCategory(m.openingShopKind) : arg === 'Army' ? 'Army' : 'All';
        this.showDrawer('shop');
        break;
      case 'shield-info':
        if (!m.battle) this.show('shield-info');
        break;
      case 'shield-shop':
        if (!m.battle && !m.openingShopKind) {
          this.tab = MAGIC_SHIELD.labels.section;
          this.showDrawer('shop');
        }
        break;
      case 'shield-buy':
      case 'shield-detail': {
        const offer = shieldOffer(Number(arg));
        if (offer && this.drawerPanel === 'shop') {
          this.inspectedShield = offer;
          this.show(verb);
        }
        break;
      }
      case 'shield-buy-confirm':
        if (this.panel === 'shield-buy' && this.inspectedShield) {
          m.buyMagicShield(this.inspectedShield.hours);
          this.closePanel();
          const card = this.drawerEl.querySelector<HTMLElement>(`[data-shield-hours="${this.inspectedShield.hours}"]`);
          if (card?.querySelector('.shield-price:disabled')) card.querySelector<HTMLElement>('.shield-shop-info')?.focus({ preventScroll: true });
        }
        break;
      case 'shield-remove':
        if (this.panel === 'shield-info' && (m.state.magicShield?.until ?? 0) > m.clock) this.show('shield-remove');
        break;
      case 'shield-remove-confirm':
        if (this.panel === 'shield-remove') {
          m.removeMagicShield();
          this.closePanel();
        }
        break;
      case 'resource-shop':
        if (m.battle) break;
        this.tab = GEM_TEXTS.treasureTab;
        if (this.drawerPanel === 'shop') this.render();
        else this.showDrawer('shop');
        break;
      case 'home-roster':
        this.rosterExpanded = !this.rosterExpanded;
        this.render();
        this.hudEl.querySelector<HTMLElement>('[data-action="home-roster"]')?.focus({ preventScroll: true });
        break;
      case 'army':
        this.showDrawer('army');
        break;
      case 'close-army-book':
        this.choosingRecipeSlot = null;
        if (this.inArmyBook()) {
          this.closePanel();
          this.closeDrawer();
        }
        break;
      case 'army-overview':
        this.choosingRecipeSlot = null;
        if (this.inArmyBook()) {
          this.closePanel();
          this.drawerEl.querySelector<HTMLElement>('.army-nav h2')?.focus();
        } else if (this.drawerPanel !== 'army') this.showDrawer('army', false, undefined, 'overview');
        else {
          this.armyPage = 'overview';
          this.render();
          this.drawerEl.querySelector<HTMLElement>('.drawer-head h2')?.focus();
        }
        break;
      case 'army-quick':
        if (this.panel || this.armyPopupOpen || this.drawerPanel !== 'army' || this.armyPage !== 'overview' || this.recipeDraft) break;
        this.quickArmyOpen = true;
        this.render();
        this.drawerEl.querySelector<HTMLElement>('#army-picker-title')?.focus({ preventScroll: true });
        break;
      case 'army-quick-use': {
        const slot = Number(arg);
        const preset = m.state.armyPresets?.[slot];
        if (!this.quickArmyOpen || this.panel || !preset || m.armyPreparationIssue(preset.army, preset.spells)) break;
        m.loadArmyPreset(slot);
        this.action('army-picker-close');
        break;
      }
      case 'castle-buy-open':
        if (m.clanCastle && !m.battle && !this.panel && this.drawerPanel === 'army' &&
            this.armyPage === 'overview' && !this.armyPopupOpen && !this.recipeDraft) {
          this.castlePurchase = fitCastleRequest(m.state.castleRequest, m.clanCastle.level);
          this.show('castle-purchase');
          this.modalEl.querySelector<HTMLElement>('.castle-purchase')?.focus({ preventScroll: true });
        }
        break;
      case 'castle-buy-edit':
        if (this.panel === 'castle-purchase' && this.castlePurchase && m.clanCastle) {
          this.castleSelection = structuredClone(this.castlePurchase);
          this.panel = 'castle-selection';
          this.render();
          this.modalEl.querySelector<HTMLElement>('.castle-selection')?.focus({ preventScroll: true });
        }
        break;
      case 'castle-buy':
        if (this.panel === 'castle-purchase' && this.castlePurchase && m.clanCastle && !m.battle) {
          const price = Number(arg);
          if (m.buyCastleReinforcements(this.castlePurchase, price)) {
            this.closePanel();
            m.notify(castleLabels.purchased);
          } else if (price > (m.state.raidMedals ?? 0)) m.notify(castleLabels.short);
          else this.render();
        }
        break;
      case 'castle-request':
        // Local villages have no clan membership or clan chat to receive a request.
        if (m.clanCastle && !m.battle && !this.panel && this.drawerPanel === 'army' &&
            this.armyPage === 'overview' && !this.armyPopupOpen && !this.recipeDraft) {
          m.notify(castleLabels.noClan);
        }
        break;
      case 'castle-select-open': {
        const castle = m.clanCastle;
        if (!castle || this.panel || this.drawerPanel !== 'army' || this.armyPage !== 'overview' || this.armyPopupOpen || m.battle) break;
        const request = this.recipeDraft ? this.recipeDraft.recipe.castle : m.state.castleRequest;
        this.castleSelection = fitCastleRequest(request, castle.level);
        this.show('castle-selection');
        this.modalEl.querySelector<HTMLElement>('.castle-selection')?.focus({ preventScroll: true });
        break;
      }
      case 'castle-select-add':
      case 'castle-select-remove':
      case 'castle-select-max': {
        const request = this.castleSelection, castle = m.clanCastle;
        if (this.panel !== 'castle-selection' || !request || !castle || m.battle) break;
        if (verb === 'castle-select-max') {
          if (request.maxLevelOnly) delete request.maxLevelOnly;
          else request.maxLevelOnly = true;
        } else {
          if (!isSpellKind(arg) && !Object.hasOwn(TROOPS, arg)) break;
          const kind = arg as TroopKind | SpellKind;
          if (verb === 'castle-select-add' && (!castleDonationLevel(kind, castle.level) ||
              !castleRoom(kind, castleSpace(request), castleCapacity(castle.level)))) break;
          changeCastleUnit(request, kind, verb === 'castle-select-add' ? 1 : -1);
        }
        const catalogScroll = this.modalEl.querySelector('.castle-catalog')?.scrollLeft ?? 0;
        const selectedScroll = this.modalEl.querySelector('.castle-selected')?.scrollLeft ?? 0;
        this.render();
        this.modalEl.querySelector('.castle-catalog')?.scrollTo(catalogScroll, 0);
        this.modalEl.querySelector('.castle-selected')?.scrollTo(selectedScroll, 0);
        const focus = this.modalEl.querySelector<HTMLElement>(`[data-action="${verb}${arg ? ':' + arg : ''}"]:not(:disabled)`)
          ?? this.modalEl.querySelector<HTMLElement>('.castle-confirm');
        focus?.focus({ preventScroll: true });
        break;
      }
      case 'castle-select-confirm': {
        const request = this.castleSelection, castle = m.clanCastle;
        if (this.panel !== 'castle-selection' || !request || !castle || m.battle) break;
        if (this.castlePurchase) this.castlePurchase = structuredClone(request);
        else if (this.recipeDraft) {
          const fit = fitCastleRequest(request, castle.level);
          if (fit.troops.length || fit.spells.length || fit.maxLevelOnly) this.recipeDraft.recipe.castle = fit;
          else delete this.recipeDraft.recipe.castle;
        } else m.setCastleRequest(request);
        this.closePanel();
        break;
      }
      case 'army-open-vacancy': {
        const slot = Number(arg);
        if (this.panel || this.armyPopupOpen || this.drawerPanel !== 'army' || this.armyPage !== 'overview' ||
            this.recipeDraft || !Number.isInteger(slot) || slot < m.heroLineup.length || slot >= m.heroSlotCount) break;
        this.vacantArmySlot = slot;
        this.render();
        this.drawerEl.querySelector<HTMLElement>('#army-picker-title')?.focus({ preventScroll: true });
        break;
      }
      case 'draft-hero-open':
      case 'draft-hero-field': {
        const edit = this.recipeDraft;
        if (this.drawerPanel !== 'army' || !edit) break;
        const [slotText, fieldText] = arg.split(',');
        const slot = verb === 'draft-hero-open' ? Number(slotText) : edit.picker?.slot;
        const field = (verb === 'draft-hero-open' ? fieldText : arg) as HeroField;
        if (slot === undefined || !Number.isInteger(slot) || slot < 0 || !heroFields.includes(field)) break;
        const hero = edit.recipe.heroes?.[slot];
        if (!hero && (field !== 'hero' || slot !== (edit.recipe.heroes?.length ?? 0) || slot >= m.heroSlotCount)) break;
        if ((field === 'pet' && !m.petHouse) || (field.startsWith('gear') && !m.blacksmith)) break;
        if (verb === 'draft-hero-open') edit.launcher = `draft-hero-open:${slot},${field}`;
        edit.picker = { slot, field };
        this.render();
        const popup = this.drawerEl.querySelector<HTMLElement>('.loadout-picker');
        if (popup) syncRecipeHeroScroll(popup, true);
        const focus = verb === 'draft-hero-open' ? '#army-picker-title' : `[data-action="draft-hero-field:${field}"]`;
        this.drawerEl.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
        break;
      }
      case 'draft-hero-info':
        if (this.drawerPanel === 'army' && (this.recipeDraft?.picker || this.vacantArmySlot !== null) && this.actionSource?.matches('.loadout-info')) {
          this.inspectedRecipeChoice = arg;
          this.infoPage = 'stats';
          this.show('recipe-choice-info');
          this.modalEl.querySelector<HTMLElement>('.ci-close')?.focus({ preventScroll: true });
        }
        break;
      case 'draft-hero-scroll': {
        const popup = this.drawerEl.querySelector<HTMLElement>('.loadout-picker');
        const strip = popup?.querySelector<HTMLElement>('.loadout-choices');
        if (popup && strip) {
          strip.scrollLeft += (arg === 'previous' ? -1 : 1) * strip.clientWidth * .85;
          syncRecipeHeroScroll(popup);
        }
        break;
      }
      case 'draft-hero-choose': {
        if (this.vacantArmySlot !== null && !this.recipeDraft) {
          const lineup = m.heroLineup;
          if (this.panel || this.drawerPanel !== 'army' || !validHero(arg) || lineup.includes(arg) ||
              lineup.length > this.vacantArmySlot || !m.setHeroLineup([...lineup, arg], true)) break;
          this.vacantArmySlot = null;
          this.render();
          this.drawerEl.querySelector<HTMLElement>(`[data-action="heroes:${arg}"]`)?.focus({ preventScroll: true });
          break;
        }
        const edit = this.recipeDraft;
        if (this.drawerPanel !== 'army' || !edit?.picker || !chooseRecipeHeroPart(m, edit.recipe, edit.picker, arg)) break;
        if (edit.picker.field === 'hero' && arg === 'none') {
          this.action('army-picker-close');
        } else {
          this.render();
          const popup = this.drawerEl.querySelector<HTMLElement>('.loadout-picker');
          if (popup) syncRecipeHeroScroll(popup, true);
          this.drawerEl.querySelector<HTMLElement>(`[data-action="draft-hero-field:${edit.picker.field}"]`)?.focus({ preventScroll: true });
        }
        break;
      }
      case 'army-pick':
        if (this.drawerPanel !== 'army' || this.armyPage !== 'overview' ||
            (arg !== 'troops' && arg !== 'spells' && arg !== 'siege')) break;
        this.armyPicker = arg;
        this.render();
        this.drawerEl.querySelector<HTMLElement>('.army-picker h3')?.focus({ preventScroll: true });
        break;
      case 'army-picker-close': {
        const edit = this.recipeDraft;
        const returnAction = this.quickArmyOpen ? 'army-quick' : this.vacantArmySlot !== null ? `army-open-vacancy:${this.vacantArmySlot}` : edit?.picker ? edit.launcher : undefined;
        this.quickArmyOpen = false;
        this.vacantArmySlot = null;
        if (edit) delete edit.picker;
        const section = this.armyPicker;
        this.interruptHeldControl();
        this.armyPicker = null;
        this.render();
        const focus = returnAction
          ? this.drawerEl.querySelector<HTMLElement>(`[data-action="${returnAction}"]`) ?? this.drawerEl.querySelector<HTMLElement>('.empty-hero-slot, .recipe-edit-title')
          : this.drawerEl.querySelector<HTMLElement>(`.group-${section}`);
        focus?.focus({ preventScroll: true });
        break;
      }
      case 'army-picker-clear':
        if (this.drawerPanel === 'army' && this.armyPicker) this.clearArmyRoster(this.armyPicker);
        break;
      case 'army-roster-clear': {
        if (this.drawerPanel !== 'army' || this.armyPage !== 'overview' || this.armyPopupOpen || this.panel || m.battle) break;
        if (arg !== 'troops' && arg !== 'spells' && arg !== 'siege' && arg !== 'castle') break;
        this.clearArmyRoster(arg);
        this.render();
        const focus = arg === 'castle' ? '[data-action="castle-select-open"]' : `[data-action="army-pick:${arg}"]`;
        this.drawerEl.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
        break;
      }
      case 'army-edit':
        this.armyPicker = null;
        if (this.drawerPanel !== 'army') break;
        if (arg !== 'troops' || this.armyFilter.family === 'spells' || this.armyFilter.family === 'siege')
          this.armyFilter = { query: '', show: 'all', family: arg === 'spells' || arg === 'siege' ? arg : 'all' };
        this.armyPage = 'edit';
        this.render();
        this.drawerEl.querySelector('.army-strip')?.scrollTo(0, 0);
        this.drawerEl.querySelector<HTMLElement>('.drawer-head h2')?.focus();
        break;
      case 'campaign-army':
        this.showDrawer('army', true);
        break;
      case 'builders':
        if (m.openingTask === 'builderAdvice') this.toast('');
        this.show('builders');
        break;
      case 'builder-option': {
        // Each tap shows the next building of the group, as the original cycles them.
        const [kind, level] = arg.split(',');
        const menu = builderMenu(m);
        const option = [...menu.suggested, ...menu.other].find(
          (o) => o.kind === kind && o.level === Number(level),
        );
        if (!option || m.battle) break;
        if (this.panel === 'builders' && menu.suggested.includes(option)) m.finishBuilderGuide();
        if (!option.ids.length) {
          // A new building: the Shop, on its own tab.
          this.panel = null;
          this.tab = BUILDINGS[option.kind].category;
          this.showDrawer('shop');
          break;
        }
        // The last building can leave the group when its upgrade starts. Keep
        // walking the village order so a shortened group still picks its successor.
        const previous = this.builderLastSelection.get(arg);
        const after = m.state.buildings.findIndex((b) => b.id === previous);
        const next =
          m.state.buildings.find((b, i) => i > after && option.ids.includes(b.id))?.id ??
          option.ids[0];
        this.builderLastSelection.set(arg, next);
        this.action(`select-building:${next}`);
        break;
      }
      case 'builder-hut':
        this.panel = null;
        this.tab = 'All';
        this.showDrawer('shop');
        break;
      case 'select-building': {
        const id = Number(arg);
        if (!m.state.buildings.some((v) => v.id === id) || m.battle) break;
        this.panel = null;
        m.cancel();
        m.selected = id;
        this.scene.focusBuilding(id);
        m.changed();
        this.render();
        this.contextEl
          .querySelector<HTMLElement>('.building-context [data-action="info"]')
          ?.focus();
        break;
      }
      case 'buildings':
        this.show('buildings');
        break;
      case 'army-battle-modes':
        if (this.drawerPanel !== 'army' || m.battle) break;
        this.battleMenuMode = 'multiplayer';
        this.homeBattleMode = 'multiplayer';
        this.show('campaign');
        this.focusModalAction('regular-review');
        break;
      case 'match-help':
        if (this.panel !== 'campaign' || this.battleMenuMode !== 'multiplayer' || (arg !== 'battle' && arg !== 'ranked' && arg !== 'bonus')) break;
        this.matchHelp = arg;
        this.matchHelpPage = 0;
        this.render();
        this.focusModalAction('close');
        break;
      case 'match-page': {
        if (this.panel !== 'campaign' || !this.matchHelp || this.matchHelp === 'bonus') break;
        const index = Number(arg);
        if (!Number.isInteger(index) || index < 0 || index >= this.modalEl.querySelectorAll('.battle-info-tab').length) break;
        this.matchHelpPage = index;
        this.render();
        this.focusModalAction(`match-page:${index}`);
        break;
      }
      case 'match-log':
      case 'match-league':
        if (this.panel !== 'campaign' || this.battleMenuMode !== 'multiplayer') break;
        this.matchDetail = { panel: verb === 'match-log' ? 'battle-log' : 'leaderboards', launcher: verb };
        this.leagueView = 'ranking';
        this.show(this.matchDetail.panel);
        break;
      case 'regular-review':
        if (m.battle || (this.panel !== 'battle-log' && (this.panel !== 'campaign' || this.battleMenuMode !== 'multiplayer'))) break;
        this.showDrawer('army', this.panel === 'campaign', undefined, 'overview', true);
        break;
      case 'regular-start': {
        if (!this.regularReview || this.drawerPanel !== 'army' || m.battle || !m.armyReady) break;
        if (m.state.gold < m.matchSearchCost) { m.findRegularMatch(); break; }
        this.clouds.cover(verb, m.reducedMotion, this.displayPreferences.darkClouds, () => {
          if (!this.regularReview || this.drawerPanel !== 'army' || m.battle || !m.findRegularMatch()) return;
          this.armyReturn = undefined;
          this.regularReview = false;
          this.matchDetail = undefined;
          this.drawerBefore = null;
          this.drawerPanel = null;
          this.panel = null;
          this.resultShown = false;
          this.render();
        });
        break;
      }
      case 'campaign-mode': {
        if (this.panel !== 'campaign' || (arg !== 'multiplayer' && arg !== 'single' && arg !== 'practice')) break;
        this.rememberCampaign();
        this.battleMenuMode = arg;
        if (!m.openingTask) this.homeBattleMode = arg;
        this.render();
        if (arg === 'single') this.positionCampaign();
        else this.modalEl.querySelector('.modal-body')?.scrollTo(0, 0);
        this.modalEl.querySelector<HTMLElement>(`[data-action="campaign-mode:${arg}"]`)?.focus({ preventScroll: true });
        break;
      }
      case 'map-select': {
        const index = Number(arg);
        if (this.panel !== 'campaign' || NATIVE_CAMPAIGN[index]?.family !== 'goblin') break;
        this.mapSelected = index;
        if (m.campaignOpen(index)) void this.scene.prepareCampaignField(index);
        this.render();
        const pin = this.modalEl.querySelector<HTMLElement>(`[data-map-stage="${index}"]`);
        pin?.focus({ preventScroll: true });
        // Keep both the village name and its action visible after tapping near a map edge.
        const viewport = pin?.closest('.goblin-map-scroll');
        const name = pin?.querySelector('.goblin-map-name');
        const action = pin?.parentElement?.querySelector('.map-pin-attack') ?? pin;
        if (viewport && name && action) {
          const bounds = viewport.getBoundingClientRect();
          const above = name.getBoundingClientRect().top - bounds.top - 2;
          const loot = viewport.closest('.goblin-map-pane')?.querySelector('.goblin-map-loot');
          const visibleBottom = loot ? Math.min(bounds.bottom, loot.getBoundingClientRect().top) : bounds.bottom;
          const below = action.getBoundingClientRect().bottom - visibleBottom + 2;
          if (above < 0 || below > 0) viewport.scrollTop += above < 0 ? above : below;
        }
        break;
      }
      case 'map-attack': {
        const index = Number(arg);
        if (this.panel !== 'campaign' || index !== this.mapSelected || !m.campaignOpen(index) || campaignPending(index)) break;
        this.rememberCampaign();
        this.action(`attack:${index}`);
        break;
      }
      case 'map-scout':
      case 'campaign-scout':
        this.scoutFromResult = false;
        this.scoutLogReturn =
          this.panel === 'battle-log' ? this.captureBattleLogReturn() : undefined;
        this.scoutCampaignFocus =
          this.panel === 'campaign' ? focusMark(this.actionSource ?? document.activeElement) : null;
        this.scoutedStage = Math.max(0, Math.min(NATIVE_CAMPAIGN.length - 1, Number(arg) || 0));
        this.show('campaign-scout');
        break;
      case 'scout-back-log':
        this.returnFromScout();
        break;
      case 'campaign-next': {
        this.battleMenuMode = 'single';
        const next = this.nextGoblinScout();
        if (next === undefined) break;
        m.returnHome();
        this.resultShown = false;
        this.scoutedStage = next;
        this.mapSelected = next;
        this.scoutLogReturn = undefined;
        this.scoutCampaignFocus = null;
        this.scoutFromResult = true;
        this.show('campaign-scout');
        this.focusBefore = focusMark(this.hudEl.querySelector('.attack-btn'));
        break;
      }
      case 'campaign-continue': {
        const next = this.nextCampaignStage();
        if (next !== null && NATIVE_CAMPAIGN[next].family === 'goblin') {
          this.mapSelected = next;
          this.render();
        }
        if (next !== null) this.revealCampaignStage(next);
        break;
      }
      case 'army-filter-clear':
        this.armyFilter = { query: '', show: 'all', family: 'all' };
        this.render();
        break;
      case 'army-jump': {
        if (arg !== 'troops' && arg !== 'spells') break;
        const body = document.querySelector<HTMLElement>('.army-strip');
        const tile = body?.querySelector<HTMLElement>(`[data-army-category="${arg}"]`);
        if (body && tile) {
          const left =
            body.scrollLeft +
            tile.getBoundingClientRect().left -
            body.getBoundingClientRect().left -
            parseFloat(getComputedStyle(body).paddingLeft);
          body.scrollTo({
            left,
            behavior: m.reducedMotion ? 'instant' : 'smooth',
          });
        }
        break;
      }
      case 'troop-info':
        this.inspectedTroop = arg as TroopKind;
        this.show('troop-info');
        break;
      case 'spell-info':
        this.inspectedSpell = arg as SpellKind;
        this.show('spell-info');
        break;
      case 'research-view':
        this.researchChoice = undefined;
        this.show('research');
        document
          .querySelector(`[data-research-kind="${arg}"]`)
          ?.scrollIntoView({ block: 'nearest' });
        break;
      case 'research':
        this.researchChoice = undefined;
        this.show('research');
        break;
      case 'research-start': {
        const kind = arg as ResearchKind;
        if (this.panel !== 'research' || this.researchChoice || this.researchPrompt || m.state.research?.kind === kind ||
            (!Object.hasOwn(TROOPS, kind) && !isSpellKind(kind)) || m.researchIssue(kind)) break;
        this.researchChoice = { kind, level: m.researchLevel(kind) };
        this.render();
        this.focusModalAction(`research-commit:${kind},${this.researchChoice.level}`);
        break;
      }
      case 'research-back': {
        const choice = this.researchChoice;
        if (this.panel !== 'research' || this.researchPrompt || !choice) break;
        this.researchChoice = undefined;
        this.render();
        this.focusModalAction(`research-start:${choice.kind}`);
        break;
      }
      case 'research-commit': {
        const choice = this.researchChoice;
        if (this.panel !== 'research' || !choice || arg !== `${choice.kind},${choice.level}` ||
            m.researchLevel(choice.kind) !== choice.level || this.researchPrompt || m.researchIssue(choice.kind)) break;
        const job = m.state.research;
        if (job) {
          if (job.kind !== choice.kind) this.reviewResearchPayment({ type: 'replace', job, gems: m.researchFinishCost });
          break;
        }
        m.research(choice.kind);
        if (m.state.research) {
          this.researchChoice = undefined;
          this.audio.effect('Troop Upgrade Start', 'build');
          this.render();
          this.focusModalAction('research-finish');
        }
        break;
      }
      case 'research-finish':
      case 'book-research': {
        const job = m.state.research;
        if (this.panel !== 'research' || this.researchChoice || this.researchPrompt || !job || job.end <= m.clock) break;
        if (verb === 'research-finish') {
          this.reviewResearchPayment({ type: 'finish', job, gems: m.researchFinishCost });
        } else {
          const item = m.booksFor({ research: true })[0];
          if (item) this.reviewResearchPayment({ type: 'book', job, item });
        }
        break;
      }
      case 'research-accept':
        if (this.panel === 'research' && arg === String(this.researchOfferId)) this.acceptResearchPayment();
        break;
      case 'train-five':
        m.train(arg as TroopKind, 5);
        break;
      case 'brew':
        // The model announces the change; its scheduled render covers the drawer.
        m.brew(arg as SpellKind);
        break;
      case 'brew-five':
        m.brew(arg as SpellKind, 5);
        break;
      case 'army-save-recipe':
        this.choosingRecipeSlot = 'current';
        this.show('army-presets');
        this.modalEl.querySelector<HTMLElement>('[data-action^="preset-save:"]')?.focus();
        break;
      case 'army-presets':
      case 'cookbook': {
        this.choosingRecipeSlot = null;
        const fromTab = this.actionSource?.matches('.preset-tabs [role="tab"]');
        this.show(verb);
        if (fromTab) this.focusPresetTab();
        break;
      }
      case 'recipe-use': {
        if (this.panel !== 'cookbook' || m.battle) break;
        const recipe = m.armyRecipes.find(({ id }) => id === arg);
        if (!recipe || m.armyPreparationIssue(recipe.army, recipe.spells)) break;
        if (!m.presetHeroPlan(recipe).changes.length) {
          m.useArmyRecipe(arg);
          break;
        }
        this.recipeConfirmation = {
          id: recipe.id,
          scroll: this.modalEl.querySelector('.modal-body, .ci-content')?.scrollTop ?? 0,
        };
        this.show('recipe-confirm');
        break;
      }
      case 'recipe-confirm-cancel':
        if (this.panel === 'recipe-confirm') this.returnToRecipe();
        break;
      case 'recipe-confirm-use':
        if (this.panel !== 'recipe-confirm' || !this.recipeConfirmation) break;
        if (m.useArmyRecipe(this.recipeConfirmation.id)) this.returnToRecipe();
        else this.render();
        break;
      case 'guide-skip':
        m.skipPracticeGuide();
        break;
      case 'attack-guided':
        m.startCampaign(Number(arg), true);
        if (m.battle) {
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
          this.audio.feedback('deploy');
        }
        this.render();
        break;
      case 'recipe-save': {
        const [id, slot] = arg.split(',');
        if (this.inArmyBook() && this.panel === 'cookbook' && slot === undefined &&
            [0, 1, 2].every(index => !!m.state.armyPresets?.[index])) {
          this.choosingRecipeSlot = { cookbookId: id };
          this.show('army-presets');
          this.modalEl.querySelector<HTMLElement>('[data-action^="preset-save:"]')?.focus();
        } else m.saveArmyRecipe(id, slot === undefined ? undefined : Number(slot));
        break;
      }
      case 'battle-log':
        this.show('battle-log');
        break;
      case 'army-share':
        void this.shareArmy(arg === 'current' ? undefined : Number(arg));
        break;
      case 'army-import': {
        const code = armyFromLink(this.sharedArmyCode) ?? this.sharedArmyCode.trim();
        if (m.useSharedArmy(code)) this.sharedArmyCode = '';
        this.render();
        break;
      }
      case 'preset-create':
      case 'preset-edit': {
        const slot = Number(arg);
        const original = m.state.armyPresets?.[slot] ?? null;
        if (!this.inArmyBook() || (verb === 'preset-edit') !== !!original) break;
        const scroll = this.modalEl.querySelector('.preset-body')?.scrollTop ?? 0;
        this.closePanel();
        const recipe = original ? structuredClone(original) : { name: `Army ${slot + 1}`, army: emptyArmy(), spells: emptySpells() };
        this.recipeDraft = { slot, original, recipe, scroll };
        this.render();
        this.drawerEl.querySelector<HTMLElement>('.recipe-edit-title')?.focus();
        break;
      }
      case 'preset-edit-save': this.finishRecipeEdit(true); break;
      case 'preset-edit-cancel': this.finishRecipeEdit(false); break;
      case 'preset-delete': {
        const slot = Number(arg);
        const original = m.state.armyPresets?.[slot];
        if (!original || !this.inArmyBook()) break;
        this.pendingRecipeDelete = { slot, original, scroll: this.modalEl.querySelector('.preset-body')?.scrollTop ?? 0 };
        this.render();
        this.modalEl.querySelector<HTMLElement>('[data-action="preset-delete-cancel"]')?.focus();
        break;
      }
      case 'preset-delete-cancel': this.finishRecipeDelete(false); break;
      case 'preset-delete-confirm': this.finishRecipeDelete(true); break;
      case 'recipe-grip': break;
      case 'draft-add':
      case 'draft-remove':
        this.adjustRecipeUnit(arg as TroopKind | SpellKind, verb === 'draft-add' ? 1 : -1);
        break;
      case 'preset-save': {
        const source = this.choosingRecipeSlot;
        this.choosingRecipeSlot = null;
        const slot = Number(arg);
        if (source && source !== 'current') {
          m.saveArmyRecipe(source.cookbookId, slot);
          break;
        }
        m.saveArmyPreset(
          slot,
          document.querySelector<HTMLInputElement>(`#preset-name-${arg}`)?.value,
        );
        break;
      }
      case 'preset-requirement':
      case 'recipe-requirement': {
        const recipe = verb === 'preset-requirement' ? m.state.armyPresets?.[Number(arg)] : m.armyRecipes.find(row => row.id === arg);
        const issue = recipe && m.armyPreparationIssue(recipe.army, recipe.spells);
        if (issue) m.notify(issue);
        break;
      }
      case 'preset-load':
        m.loadArmyPreset(Number(arg));
        break;
      case 'remove-troop':
        m.removeTroop(arg as TroopKind);
        break;
      case 'remove-spell':
        m.removeSpell(arg as SpellKind);
        break;
      case 'remove-all-troop':
        m.removeTroop(arg as TroopKind, Infinity);
        break;
      case 'remove-all-spell':
        m.removeSpell(arg as SpellKind, Infinity);
        break;
      case 'train-fill':
        m.fillTroop(arg as TroopKind);
        break;
      case 'brew-fill':
        m.fillSpell(arg as SpellKind);
        break;
      case 'clear-army':
        m.clearArmy();
        break;
      case 'replay':
        if (m.startReplay(Number(arg))) {
          this.replayLogReturn =
            this.panel === 'battle-log' ? this.captureBattleLogReturn() : undefined;
          clearTimeout(this.toastTimer);
          document.querySelector('#toast')?.classList.remove('show');
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
          this.render();
          const position = this.hudEl.querySelector<HTMLElement>('#replay-progress:enabled');
          (position ?? this.hudEl.querySelector<HTMLElement>('[data-action="replay-exit"]'))
            ?.focus({ preventScroll: true });
        }
        break;
      case 'raid-stats': {
        const id = Number(arg);
        this.expandedRaid = this.expandedRaid === id ? null : id;
        this.render();
        const target = this.expandedRaid ? `#raid-stats-${id}` : `[data-action="raid-stats:${id}"]`;
        this.modalEl.querySelector(target)?.scrollIntoView({ block: 'nearest' });
        break;
      }
      case 'replay-tools':
        this.replayToolsOpen = !this.replayToolsOpen;
        this.render();
        this.hudEl.querySelector<HTMLElement>('[data-action="replay-tools"]')?.focus({ preventScroll: true });
        break;
      case 'replay-cycle-speed':
        if (m.replay) m.setReplaySpeed(REPLAY_SPEEDS[(REPLAY_SPEEDS.indexOf(m.replay.speed) + 1) % REPLAY_SPEEDS.length]);
        break;
      case 'replay-pause':
        m.toggleReplay();
        break;
      case 'battle-speed':
        m.cycleBattleSpeed();
        break;
      case 'replay-speed':
        m.setReplaySpeed(Number(arg));
        break;
      case 'replay-restart':
        m.restartReplay();
        break;
      case 'replay-jump':
        if (m.replay) m.seekReplay(m.replay.time + Number(arg));
        break;
      case 'replay-next-event': {
        const rec = m.replayRecording();
        if (m.replay && rec) {
          const markers = replayTimelineMarkers(rec.steps, rec.actions, m.replay.duration);
          const nextTime = nextReplayEventTime(markers, m.replay.time);
          if (nextTime !== null) m.seekReplay(nextTime);
        }
        break;
      }
      case 'replay-skip':
        m.skipReplayScouting();
        break;
      case 'replay-export': {
        try {
          const data = m.replayRecording(arg ? Number(arg) : undefined);
          if (data) void deliverFile(replayFileText(data), REPLAY_FILE_NAME, 'Crown & Clan replay');
          else this.toast('This recording is no longer available.');
        } catch (error) {
          this.toast(error instanceof Error ? error.message : 'Could not export this replay.');
        }
        break;
      }
      case 'replay-import':
        document.querySelector<HTMLInputElement>('#import-replay-file')!.click();
        break;
      case 'replay-exit': {
        const raid = m.goblinRaid;
        const recordId = m.replay?.recordId;
        const previous = this.replayLogReturn;
        this.replayLogReturn = undefined;
        m.returnHome();
        this.resultShown = false;
        // The opening raid hands back to the coach; other replays return to the log.
        if (raid) {
          this.panel = null;
          this.render();
        } else if (previous) this.returnToBattleLog(previous);
        else {
          this.show('battle-log');
          if (recordId != null) {
            const watch = this.modalEl.querySelector<HTMLElement>(`[data-action="replay:${recordId}"]`);
            if (watch) {
              this.focusBefore = focusMark(this.hudEl.querySelector('[data-action="battle-log"]'));
              watch.scrollIntoView({ block: 'nearest' });
              watch.focus({ preventScroll: true });
            }
          }
        }
        break;
      }
      case 'goblin-raid':
        if (m.watchGoblinRaid()) this.toast('');
        this.panel = null;
        this.drawerPanel = null;
        this.render();
        break;
      case 'ladder':
        if (!m.armyReady && this.panel === 'battle-log') {
          this.showDrawer('army');
          break;
        }
        m.startLadder();
        if (m.battle) {
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
          this.audio.feedback('deploy');
        }
        this.render();
        break;
      case 'practice-cargo':
        if (m.battle || !m.siegeCount || !m.clanCastle) break;
        this.practiceCargo = [];
        this.show('practice-cargo');
        break;
      case 'practice-cargo-back':
        this.show('campaign');
        this.modalEl.querySelector<HTMLElement>('[data-action="practice-cargo"]')?.focus();
        break;
      case 'practice-cargo-add':
      case 'practice-cargo-remove': {
        if (this.panel !== 'practice-cargo' || m.battle) break;
        const kind = arg as TroopKind;
        if (!this.practiceCargoTroops().includes(kind)) break;
        const entry = this.practiceCargo.find((troop) => troop.kind === kind);
        if (verb === 'practice-cargo-add') {
          if (
            this.practiceCargoHousing() + TROOPS[kind].space >
            siegeCargoCapacity(m.clanCastle?.level ?? 0)
          )
            break;
          if (entry) entry.count++;
          else this.practiceCargo.push({ kind, level: m.troopLevel(kind), count: 1 });
        } else if (entry && --entry.count === 0) {
          this.practiceCargo = this.practiceCargo.filter((troop) => troop !== entry);
        }
        this.render();
        break;
      }
      case 'practice-cargo-start':
        if (this.panel !== 'practice-cargo' || !this.practiceCargo.length) break;
        // The existing practice entry point snapshots and validates the draft before battle.
        m.startBattle(
          0,
          true,
          'valley-v1',
          undefined,
          this.practiceCargo.map((entry) => ({ ...entry, level: m.troopLevel(entry.kind) })),
        );
        if (!m.battle) {
          m.notify('Check your Clan Castle, troop housing and prepared siege.');
          break;
        }
        this.practiceCargo = [];
        this.panel = null;
        this.drawerPanel = null;
        this.resultShown = false;
        this.render();
        break;
      case 'practice':
        m.startBattle(0, true);
        if (m.battle) {
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
        }
        this.render();
        break;
      case 'practice-show-result':
        if (m.battle?.finished && m.battle.offerUnguidedRetry) {
          const battle = m.battle;
          delete battle.offerUnguidedRetry;
          if (!m.reducedMotion) {
            const timer = window.setTimeout(() => {
              this.practiceResultHold = undefined;
              if (m.battle === battle) this.render();
            }, 2000);
            this.practiceResultHold = { battle, timer };
          }
          this.render();
        }
        break;
      case 'raid-again-guided':
      case 'raid-again': {
        const battle = m.battle;
        if (!battle?.finished || (verb === 'raid-again-guided' && !battle.fixedArmy)) break;
        m.returnHome();
        if (battle.regularMatch) {
          this.resultShown = false;
          this.showDrawer('army', false, undefined, 'overview', true);
          break;
        }
        // Practice levels supply their army again; the player's Last army stays at home.
        if (!battle.practice && !battle.fixedArmy && !m.retrain()) {
          this.resultShown = false;
          this.showDrawer('army', false, {
            index: battle.index,
            catalog: battle.catalog,
            ladder: !!battle.ladder,
          });
          break;
        }
        // Another ladder match meets a new opponent, not the one just fought.
        if (battle.ladder) m.startLadder();
        else if (battle.fixedArmy) m.startCampaign(battle.index, verb === 'raid-again-guided');
        else
          m.startBattle(
            battle.index,
            battle.practice,
            battle.catalog,
            undefined,
            battle.siegeCargo?.troops,
          );
        this.resultShown = false;
        this.panel = null;
        this.render();
        break;
      }
      case 'repeat-adjusted-attack': {
        const repeat = this.repeatAttack;
        if (!repeat || this.drawerPanel !== 'army' || !m.armyReady || m.battle) break;
        if (repeat.ladder) m.startLadder();
        else m.startBattle(repeat.index, false, repeat.catalog);
        if (m.battle) {
          this.repeatAttack = undefined;
          this.drawerPanel = null;
          this.panel = null;
          this.resultShown = false;
        }
        this.render();
        break;
      }
      case 'retrain':
        m.retrain();
        break;
      case 'campaign':
        if (this.panel === 'campaign-scout') this.returnFromScout();
        else {
          this.battleMenuMode = this.actionSource?.closest('.attack-btn') ? this.homeAttackMode : 'single';
          if (m.openingTask === 'goblinForest') this.mapSelected = 1;
          this.show('campaign');
        }
        break;
      case 'more-settings':
      case 'deployment-bar':
        this.show(verb);
        break;
      case 'dark-clouds':
        if (this.panel !== 'more-settings') break;
        this.displayPreferences.darkClouds = !this.displayPreferences.darkClouds;
        storeDisplayChoice('darkClouds', this.displayPreferences.darkClouds);
        this.render();
        break;
      case 'deployment-reset':
        this.displayPreferences.size = deploymentSize.default;
        storeDisplayChoice('size', deploymentSize.default);
        this.applyDeploymentBar();
        break;
      case 'deployment-rows':
        this.displayPreferences.rows = !this.displayPreferences.rows;
        this.applyDeploymentBar();
        storeDisplayChoice('rows', this.displayPreferences.rows);
        break;
      case 'settings':
        this.show('settings');
        break;
      case 'star-bonus':
        this.model.collectStarBonus();
        return;
      case 'leaderboards':
        this.leagueView = 'ranking';
        this.show('leaderboards');
        break;
      case 'league-view':
        if (this.panel === 'leaderboards' && (arg === 'ranking' || arg === 'overview')) {
          this.leagueView = arg;
          this.render();
          this.modalEl.querySelector<HTMLElement>('.league-head [aria-selected="true"]')?.focus({ preventScroll: true });
        }
        break;
      case 'achievements':
        this.show('achievements');
        break;
      case 'help':
        this.show('help');
        break;
      case 'recipe-choice-page':
      case 'producer-info-page':
      case 'cannon-info-page':
        if (arg === 'stats' || arg === 'details') this.turnInfoPage(arg);
        break;
      case 'info':
        this.infoPage = 'stats';
        this.show('info');
        break;
      case 'layouts':
        this.show('layouts');
        break;
      case 'layout-save':
        m.saveLayout(Number(arg));
        break;
      case 'layout-load':
        m.loadLayout(Number(arg));
        break;
      case 'layout-share':
        void this.shareLayout(Number(arg));
        break;
      case 'layout-import': {
        const code = layoutFromLink(this.layoutCode) ?? this.layoutCode.trim();
        if (m.importLayout(code, Number(arg)) !== false) this.layoutCode = '';
        break;
      }
      case 'edit':
        m.beginEdit();
        this.drawerPanel = null;
        this.panel = null;
        this.render();
        break;
      case 'edit-done':
        m.endEdit();
        this.panel = null;
        this.render();
        break;
      case 'edit-scout':
        m.toggleEditScoutView();
        this.audio.play('click');
        this.render();
        break;
      case 'edit-photo':
        m.toggleEditPhotoMode();
        this.audio.play('click');
        this.render();
        break;
      case 'campaign-view':
        if (arg === 'map' || arg === 'list' || arg === 'trail') {
          this.rememberCampaign();
          this.campaignView = arg;
          this.audio.play('click');
          this.render();
        }
        break;
      case 'scout-hero-boost':
        if (!this.panel && m.battle && m.canBoostScoutingHeroes) {
          this.scoutBoostReview = m.battle;
          this.show('scout-hero-boost');
        }
        break;
      case 'scout-hero-confirm':
        if (this.panel === 'scout-hero-boost' && this.scoutBoostReview === m.battle &&
            m.usePotion('hero-potion')) {
          this.closePanel();
          const card = this.hudEl.querySelector<HTMLElement>('.deploy-tray .hero-card.selected') ??
            this.hudEl.querySelector<HTMLElement>('.deploy-tray .hero-card');
          card?.focus({ preventScroll: true });
        } else this.render();
        break;
      case 'next-regular':
      case 'next-ladder': {
        const previous = m.battle, regular = verb === 'next-regular';
        if (!previous || previous.started || previous.finished || m.replay ||
            !(regular ? previous.regularMatch : previous.ladder)) break;
        if (regular && m.state.gold < m.matchSearchCost) { m.findRegularMatch(true); break; }
        this.clouds.cover(verb, m.reducedMotion, this.displayPreferences.darkClouds, () => {
          if (m.battle !== previous || !(regular ? m.findRegularMatch(true) : m.nextLadderMatch())) return;
          this.resultShown = false;
          this.lastCountdownSec = -1;
          this.render();
        });
        break;
      }
      case 'undo':
        m.undo();
        break;
      case 'redo':
        m.redo();
        break;
      case 'shop-info':
        this.shopInfo = this.shopInfo === arg ? null : arg as BuildingKind;
        this.render();
        this.drawerEl.querySelector<HTMLElement>(`[data-action="shop-info:${arg}"]`)?.focus({ preventScroll: true });
        break;
      case 'tab':
        if (m.openingShopKind && arg !== this.openingShopCategory(m.openingShopKind)) break;
        if (this.tab !== arg) this.drawerEl.querySelector('.shop-strip')?.scrollTo(0, 0);
        this.shopInfo = null;
        this.tab = arg;
        this.render();
        break;
      case 'producer-boost':
      case 'producer-boost-all': {
        if (m.selected !== Number(arg) || this.panel) break;
        const offer = m.producerBoostQuote(Number(arg), verb === 'producer-boost-all');
        if (offer) {
          this.producerOffer = offer;
          this.show('producer-boost');
        }
        break;
      }
      case 'producer-boost-commit': {
        const offer = this.producerOffer;
        if (this.panel !== 'producer-boost' || !offer || m.selected !== offer.id) break;
        const bought = m.buyProducerBoost(offer);
        this.closePanel();
        if (bought) this.contextEl.querySelector<HTMLElement>('[data-action="info"]')?.focus({ preventScroll: true });
        else this.toast('The boost offer has changed.');
        break;
      }
      case 'collect-building':
        m.collect(Number(arg));
        break;
      case 'collect':
        // Each collect effect plays its resource's own sound.
        m.collect(
          undefined,
          arg === 'gold' || arg === 'elixir' || arg === 'dark' ? arg : undefined,
        );
        break;
      case 'build':
        m.beginBuild(arg as BuildingKind);
        if (m.placement) this.drawerPanel = null;
        this.render();
        break;
      case 'decoration':
        m.beginDecoration(arg);
        if (m.decorationPlacement) this.drawerPanel = null;
        this.render();
        break;
      case 'decoration-move':
        this.stashConfirm = null;
        m.moveDecoration(Number(arg));
        break;
      case 'decoration-stash':
        this.stashConfirm = Number(arg);
        this.render();
        break;
      case 'decoration-stash-cancel':
        this.stashConfirm = null;
        this.render();
        break;
      case 'decoration-stash-confirm':
        this.stashConfirm = null;
        m.stashDecoration(Number(arg));
        break;
      case 'confirm-place':
        if (!this.scene.confirmGhostPlacement())
          this.toast('Move over a clear green tile first.');
        break;
      case 'cancel':
        m.cancel();
        break;
      case 'opening-name':
        if (m.openingTask === 'nameChief') this.show('chief-name');
        break;
      case 'opening-select-hall':
        if (m.openingTask === 'upgradeHall' && m.townhall) this.action(`select-building:${m.townhall.id}`);
        break;
      case 'opening-hall-commit': {
        const hall = m.townhall;
        if (this.panel !== 'opening-hall-upgrade' || m.openingTask !== 'upgradeHall' || !hall) break;
        m.upgrade(hall.id);
        if (hall.upgradeEnd) {
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'hall-upgrade-commit': {
        const [id, level] = arg.split(',').map(Number);
        const hall = m.townhall;
        if (this.panel !== 'hall-upgrade' || !hall || hall.id !== id || m.selected !== id || hall.level !== level || hall.upgradeEnd) break;
        m.upgrade(id);
        if (hall.upgradeEnd) {
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'upgrade':
        if (m.openingTask === 'upgradeHall' && m.townhall?.id === Number(arg)) {
          this.show('opening-hall-upgrade');
          break;
        }
        if (!this.panel && m.townhall?.id === Number(arg) && m.selected === Number(arg) && !m.townhall.upgradeEnd) {
          this.show('hall-upgrade');
          break;
        }
        if (m.selected === Number(arg) && m.laboratory?.id === Number(arg) && !m.laboratory.upgradeEnd) {
          this.show('laboratory-upgrade');
          break;
        }
        if (this.panel !== 'producer-upgrade' && m.selected === Number(arg) &&
            m.state.buildings.some(b => b.id === m.selected && (isCollector(b.kind) || isStorage(b.kind)) && !b.upgradeEnd)) {
          if (this.panel !== 'info') this.infoPage = 'stats';
          this.show('producer-upgrade');
          break;
        }
        if (!this.panel && m.selected === Number(arg) && m.state.buildings.some(b => b.id === m.selected && isGearable(b.kind) && !b.upgradeEnd)) {
          this.show('cannon-upgrade');
          break;
        }
        m.upgrade(Number(arg));
        this.audio.play('build');
        break;
      case 'laboratory-upgrade-commit': {
        const [id, level, revision] = arg.split(',').map(Number);
        const lab = m.laboratory;
        if (this.panel !== 'laboratory-upgrade' || !lab || m.selected !== id || lab.id !== id ||
            lab.level !== level || (lab.producerJobRevision ?? 0) !== revision || lab.upgradeEnd) break;
        m.upgrade(id);
        if (lab.upgradeEnd) {
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'producer-upgrade-commit':
      case 'cannon-upgrade-commit': {
        const [id, level] = arg.split(',').map(Number);
        const producer = verb === 'producer-upgrade-commit';
        const b = m.state.buildings.find(b => b.id === id && (producer ? isCollector(b.kind) || isStorage(b.kind) : isGearable(b.kind)));
        if (this.panel !== (producer ? 'producer-upgrade' : 'cannon-upgrade') || m.selected !== id || !b || b.level !== level || b.upgradeEnd) break;
        m.upgrade(id);
        if (b.upgradeEnd) {
          this.closePanel();
          this.audio.play('build');
        }
        break;
      }
      case 'field-potion':
      case 'producer-book':
      case 'producer-cancel': {
        const b = m.buildings.find(b => b.id === Number(arg) && b.id === m.selected);
        if (!b || (!hasFieldCommands(b.kind) && b.kind !== 'townhall') || !b.upgradeEnd || b.upgradeEnd <= m.clock) break;
        const book = verb === 'producer-book' ? m.booksFor({ building: b.id })[0] : undefined;
        if ((verb === 'producer-book' && !book) || (verb === 'producer-cancel' && !m.buildingCancellation(b)) ||
            (verb === 'field-potion' && !m.magicItemCount('builder-potion'))) break;
        this.fieldJob = { id: b.id, revision: b.producerJobRevision ?? 0, book };
        this.show(verb);
        break;
      }
      case 'finish': {
        const b = m.buildings.find(b => b.id === Number(arg));
        if (b && b.id === m.selected && (hasFieldCommands(b.kind) || (b.kind === 'townhall' && m.state.tutorial)) && b.upgradeEnd) {
          this.fieldJob = { id: b.id, revision: b.producerJobRevision ?? 0 };
          this.show('producer-finish');
        } else m.finish(Number(arg));
        break;
      }
      case 'producer-cancel-commit':
      case 'field-potion-commit':
      case 'producer-book-commit':
      case 'producer-finish-commit': {
        const quote = this.fieldJob;
        if (!quote || verb !== this.panel + '-commit' || m.selected !== quote.id || arg !== `${quote.id},${quote.revision}`) break;
        const b = m.buildings.find(b => b.id === quote.id);
        if (b && b.upgradeEnd && b.upgradeEnd > m.clock && (b.producerJobRevision ?? 0) === quote.revision) {
          if (verb === 'producer-cancel-commit') m.cancelBuildingUpgrade(b.id, quote.revision);
          else if (verb === 'field-potion-commit') m.usePotion('builder-potion');
          else if (verb === 'producer-book-commit' && quote.book) m.useBook(quote.book, { building: b.id });
          else if (verb === 'producer-finish-commit' && m.state.gems >= m.finishCost(b)) m.finish(b.id);
        }
        this.closePanel();
        break;
      }
      case 'rebuild-castle':
        m.rebuildCastle(Number(arg));
        break;
      case 'move':
        m.move(Number(arg));
        break;
      case 'boost-super':
        m.boostSuperTroop(arg as TroopKind);
        break;
      case 'super-cancel-request': {
        const kind = arg as TroopKind;
        const end = m.state.superBoosts?.[kind] ?? 0;
        if (superOriginal(kind) && end > m.clock) {
          this.superCancelConfirm = { kind, end };
          this.render();
        }
        break;
      }
      case 'super-cancel-keep':
        this.superCancelConfirm = null;
        this.render();
        break;
      case 'super-cancel-confirm': {
        const confirmation = this.superCancelConfirm;
        this.superCancelConfirm = null;
        if (
          !confirmation ||
          confirmation.kind !== arg ||
          !m.cancelSuperBoost(confirmation.kind, confirmation.end)
        )
          this.render();
        break;
      }
      case 'train':
        m.train(arg as TroopKind);
        break;
      case 'attack': {
        const index = Number(arg);
        if (
          (this.panel === 'campaign' || this.panel === 'campaign-scout') &&
          !m.armyReady &&
          m.campaignOpen(index) &&
          !campaignPending(index) &&
          !practiceLevelAt(index)
        ) {
          if (this.panel === 'campaign') this.action(`campaign-scout:${index}`);
          else this.showDrawer('army', true);
          break;
        }
        const panel = this.panel;
        const enter = () => {
          if (this.panel !== panel || m.battle) return;
          m.startCampaign(index);
          if (m.battle) {
            this.panel = null;
            this.drawerPanel = null;
            this.resultShown = false;
            this.audio.feedback('deploy');
          }
          this.render();
        };
        const stage = NATIVE_CAMPAIGN[index];
        if ((panel === 'campaign' || panel === 'campaign-scout') && stage && goblinMap(stage) &&
            m.armyReady && m.campaignOpen(index) && !campaignPending(index))
          this.clouds.cover(cloudIntent, m.reducedMotion, false, enter, {
            terrain: this.scene.prepareCampaignField(index),
            readyToReveal: () => this.scene.campaignScoutReady,
          });
        else enter();
        break;
      }
      case 'siege-end':
        m.endSiege();
        break;
      case 'troop':
        if (!m.battle || !m.troopRemaining(arg as DeployTroopKind)) break;
        this.scene.interruptDeploymentInput();
        m.activeHero = false;
        m.activeHeroKind = null;
        m.activeTroop = arg as DeployTroopKind;
        m.activeSpell = null;
        this.audio.playCardSelect('troop');
        // Selection only moves the highlight and hint, which updateLive patches in place.
        this.updateLive();
        document
          .querySelector(`[data-action="troop:${arg}"]`)
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        break;
      case 'spell':
        if (!m.battle || !m.battle.spells[arg as SpellKind]) break;
        this.scene.interruptDeploymentInput();
        m.activeHero = false;
        m.activeHeroKind = null;
        m.activeSpell = m.activeSpell === arg ? null : (arg as SpellKind);
        this.audio.playCardSelect('spell');
        this.updateLive();
        document
          .querySelector(`[data-action="spell:${arg}"]`)
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        break;
      case 'surrender':
        this.show('surrender');
        break;
      case 'end':
        if (this.panel !== 'surrender' || !m.battle || m.battle !== this.exitBattle ||
            m.battle.finished || m.replay) break;
        this.exitBattle = undefined;
        this.panel = null;
        m.finishBattle();
        break;
      case 'home': {
        const previous = m.battle;
        const leave = () => {
          if (m.battle !== previous) return;
          // Scouting can expire between pressing Return Home and the board change.
          if (previous?.started && !previous.finished && !m.replay) {
            this.show('surrender');
            return;
          }
          m.returnHome();
          this.panel = null;
          this.resultShown = false;
          this.render();
        };
        if (previous && (!previous.started || previous.finished || m.replay)) {
          const resultReturn = previous.finished && !m.replay &&
            (previous.regularMatch || previous.fixedArmy || previous.practice);
          const field = resultReturn ? { homeResult: true, readyToReveal: () => this.scene.homeViewReady } : undefined;
          this.clouds.cover(verb, m.reducedMotion, false, leave, field);
        } else leave();
        break;
      }
      case 'zoom-in':
        this.scene.zoomBy(1.15);
        break;
      case 'zoom-out':
        this.scene.zoomBy(1 / 1.15);
        break;
      case 'recenter':
        this.scene.resetCamera();
        break;
      case 'sound':
        m.state.settings.sound = !m.state.settings.sound;
        this.audio.enabled = m.state.settings.sound;
        m.changed();
        break;
      case 'music':
        m.state.settings.music = !m.state.settings.music;
        this.audio.music(m.state.settings.music);
        m.changed();
        break;
      case 'hero-ability-auto':
        m.state.settings.manualHeroAbilities = !m.state.settings.manualHeroAbilities;
        m.changed();
        break;
      case 'motion':
        m.toggleReducedMotion();
        applyMotionPreference(m);
        break;
      case 'camera-buttons':
      case 'village-shortcuts': {
        const setting = verb === 'camera-buttons' ? 'cameraButtons' : 'villageShortcuts';
        if (m.state.settings[setting]) {
          delete m.state.settings[setting];
          if (setting === 'villageShortcuts') this.rosterExpanded = false;
        } else m.state.settings[setting] = true;
        m.changed();
        break;
      }
      case 'battery':
        m.toggleBatterySaver();
        break;
      case 'haptics':
        m.toggleHaptics();
        break;
      case 'fullscreen':
        // Requested inside the tap: browsers grant full screen only to a user gesture.
        void this.fullscreen.toggle().then((ok) => {
          if (!ok) this.toast('Your browser did not allow full screen.');
        });
        break;
      case 'claim':
        if (m.claimAchievement(arg)) this.audio.effect('Collect Diamonds', 'collect');
        break;
      case 'offline-retry':
        retryOfflineWarm();
        this.render();
        break;
      case 'import-cancel':
        this.pendingImport = null;
        this.show('settings');
        this.modalEl.querySelector('.settings-body')?.scrollTo(0, this.backupSettingsScroll);
        this.modalEl.querySelector<HTMLButtonElement>('[data-action="import"]')?.focus();
        break;
      case 'import-confirm': {
        const data = this.pendingImport;
        this.pendingImport = null;
        if (!data || m.battle) break;
        const kept = keepReplacedVillage(m.state);
        void this.applyVillage(
          data,
          kept.then((ok) =>
            ok
              ? 'Village restored successfully. Undo it from Settings.'
              : 'Village restored successfully.',
          ),
        );
        break;
      }
      case 'import-undo': {
        const replaced = replacedVillage();
        if (!replaced || m.battle) break;
        void this.applyVillage(replaced.state, 'Your previous village is back.').then((saved) => {
          if (saved && replacedVillage()?.at === replaced.at) forgetReplacedVillage();
        });
        break;
      }
      case 'layout-undo':
        m.undoSlot('layout', Number(arg));
        break;
      case 'preset-undo':
        m.undoSlot('preset', Number(arg));
        break;
      case 'export':
      case 'export-village': {
        const recordings = verb === 'export';
        const file = saveFileText(m.state, recordings);
        // A share sheet the player closed exported nothing, so it gets no confirmation.
        void deliverFile(file.text, saveFileName(recordings), 'Crown & Clan village').then(
          (delivery) => {
            if (delivery === 'cancelled') return;
            this.toast(
              !recordings
                ? 'Your village backup has been exported without recordings.'
                : file.droppedRecordings
                  ? `Your village backup has been exported. ${file.droppedRecordings} oldest recording${file.droppedRecordings === 1 ? ' was' : 's were'} left out to fit the file limit.`
                  : 'Your village backup has been exported.',
            );
          },
        );
        break;
      }
      case 'import':
        document.querySelector<HTMLInputElement>('#import-file')!.click();
        break;
      case 'tutorial':
        this.panel = null;
        this.render();
        break;
      case 'opening-next':
        if (this.coachStep === 0 && m.state.openingLine !== undefined && m.state.openingLine < openingDialogue.length) {
          m.state.openingLine++;
          m.changed();
          this.render();
          this.hudEl.querySelector<HTMLButtonElement>(m.openingTask === 'shop' ? '.shop-btn' : '.opening-next-surface, .coach-watch')?.focus({ preventScroll: true });
        }
        break;
      case 'opening-finish': {
        const cannon = m.state.buildings.find(b => b.kind === 'cannon' && b.constructing);
        if (m.openingTask === 'finish' && cannon) m.finish(cannon.id);
        break;
      }
      case 'opening-continue':
        m.continueOpening();
        this.render();
        break;
      case 'skip-tutorial': {
        const quickStart = m.canQuickStart;
        m.skipTutorial();
        if (quickStart) this.scene.resetCamera();
        this.render();
        break;
      }
    }
  }
  private async importReplay(file: File) {
    try {
      if (file.size > MAX_REPLAY_FILE_BYTES)
        throw Error('Replay files must be smaller than 512 KB.');
      const replay = parseReplayFile(await file.text());
      // The file picker may take focus away from its launcher.
      const previous =
        this.panel === 'battle-log'
          ? this.captureBattleLogReturn(this.modalEl.querySelector('[data-action="replay-import"]'))
          : undefined;
      if (!this.model.openReplay(replay))
        throw Error('Finish your current attack before opening a replay.');
      this.replayLogReturn = previous;
      this.panel = null;
      this.drawerPanel = null;
      this.resultShown = false;
      this.render();
      this.toast('Shared replay opened. Your village is unchanged.');
    } catch (error) {
      this.toast(error instanceof Error ? error.message : 'Could not open this replay.');
    } finally {
      document.querySelector<HTMLInputElement>('#import-replay-file')!.value = '';
    }
  }
  /** A parsed backup waiting for the player to confirm it replaces this village. */
  private pendingImport: Save | null = null;
  private backupSettingsScroll = 0;
  private async import(file: File) {
    let data: Save | null = null;
    try {
      if (file.size <= MAX_SAVE_FILE_BYTES) data = parseSaveFile(await file.text());
    } catch {
      data = null;
    } finally {
      document.querySelector<HTMLInputElement>('#import-file')!.value = '';
    }
    if (!data) {
      this.toast('That backup is not a valid Crown & Clan village.');
      return;
    }
    // Review before anything is replaced.
    this.backupSettingsScroll = this.modalEl.querySelector('.settings-body')?.scrollTop ?? 0;
    this.pendingImport = data;
    this.show('import-confirm');
  }
  /** What a backup holds, beside the village it would replace. */
  private importConfirm() {
    const data = this.pendingImport;
    if (!data) return `<div class="modal-body">${button('settings', 'Back to settings')}</div>`;
    const summary = (state: Save) => {
      const th = state.buildings.find((b) => b.kind === 'townhall')?.level ?? 1;
      return `Town Hall ${th} · ${n(state.buildings.length)} buildings · ${coin} ${n(state.gold)} ${elixir} ${n(state.elixir)} ${gem} ${n(state.gems)}`;
    };
    const when = new Date(data.lastTick).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return `<div class="modal-body confirm-body import-review"><h3>Backup</h3><p>${summary(data)}</p><p><small>Last played ${html(when)} · ${data.raidLog?.length ?? 0} raids in its log</small></p><h3>Your current village</h3><p>${summary(this.model.state)}</p><p class="confirm-line">${icon('ShieldCheck', 20)} Your current village is kept, so you can undo this import from Settings.</p><div class="confirm-actions">${button('import-cancel', 'Cancel', 'game-btn stone')}${button('import-confirm', `${icon('Upload', 18)} Replace village`, 'game-btn green')}</div></div>`;
  }
  /** Makes `data` the village: resets transient state, then saves it and says whether it stuck. */
  private async applyVillage(data: Save, done: string | Promise<string>) {
    this.model.state = data;
    this.model.clearSlotHistory();
    this.presetNames.clear();
    this.recipeDraft = this.pendingRecipeDelete = undefined;
    this.choosingRecipeSlot = null;
    this.model.returnHome();
    this.model.endEdit();
    this.model.tick(Date.now());
    applyMotionPreference(this.model);
    this.audio.effectsVolume = data.settings.effectsVolume ?? 1;
    this.audio.musicVolume = data.settings.musicVolume ?? MUSIC_VOLUME;
    this.audio.enabled = data.settings.sound;
    this.audio.music(data.settings.music);
    let saved = false;
    try {
      saved = await saveGame(data);
    } catch {
      saved = false;
    }
    this.setSaveState(saved);
    // A structural change keeps the timed save retrying until a write succeeds.
    this.model.changed();
    this.panel = null;
    this.render();
    if (!saved)
      this.toast(
        'Village restored for this session only: it could not be saved in this browser. Export it from Settings to keep it.',
      );
    else if (!this.showMapUpgrade()) this.toast(await done);
    return saved;
  }
  /**
   * Keyboard map access: M toggles a tile cursor that arrows (or WASD) move and Enter or Space
   * acts on (select, place, deploy), and B opens the building list. True when the key was used.
   */
  private mapKeys(e: KeyboardEvent) {
    const key = e.key.toLowerCase();
    if (key === BUILDING_LIST_KEY && !this.model.battle) {
      e.preventDefault();
      this.show('buildings');
      return true;
    }
    if (key === MAP_CURSOR_KEY) {
      e.preventDefault();
      this.scene.toggleKeyCursor();
      if (this.scene.keyCursor) document.getElementById('game')?.focus({ preventScroll: true });
      this.announce(
        this.scene.keyCursor
          ? `Map cursor on. ${this.scene.describeKeyCursor()}. Arrows move, Enter acts, Escape leaves.`
          : 'Map cursor off',
      );
      return true;
    }
    if (!this.scene.keyCursor) return false;
    // Buttons keep their own Enter and Space.
    if (e.target instanceof HTMLButtonElement) return false;
    const moves: Record<string, [number, number]> = {
      arrowup: [0, -1],
      w: [0, -1],
      arrowdown: [0, 1],
      s: [0, 1],
      arrowleft: [-1, 0],
      a: [-1, 0],
      arrowright: [1, 0],
      d: [1, 0],
    };
    const move = moves[key];
    if (move) {
      e.preventDefault();
      this.scene.moveKeyCursor(move[0], move[1]);
      this.announce(this.scene.describeKeyCursor());
      return true;
    }
    if (key === 'enter' || key === ' ') {
      e.preventDefault();
      this.scene.activateKeyCursor();
      // A selected building's card is keyboard-reachable at once.
      requestAnimationFrame(() =>
        this.contextEl
          .querySelector<HTMLElement>('.building-context [data-action="info"]')
          ?.focus(),
      );
      return true;
    }
    return false;
  }
  /** Polite screen-reader announcement for actions on the village field. */
  private announce(text: string) {
    const region = this.root.querySelector<HTMLElement>('#map-announcer');
    if (region) region.textContent = text;
  }
  /** Every building, with its state and a way to select it: the keyboard's way into the map. */
  private buildingList() {
    const m = this.model;
    const rows = [...m.state.buildings]
      .sort(
        (a, b) =>
          BUILDINGS[a.kind].category.localeCompare(BUILDINGS[b.kind].category) ||
          BUILDINGS[a.kind].name.localeCompare(BUILDINGS[b.kind].name) ||
          b.level - a.level,
      )
      .map((b) => {
        const d = BUILDINGS[b.kind];
        const status = b.constructing
          ? 'Being built'
          : b.upgradeEnd
            ? `Upgrading · ${time((b.upgradeEnd - m.clock) / 1000)} left`
            : b.stored >= 1 && producedResource(b.kind)
              ? `${n(b.stored)} ready to collect`
              : m.upgradeIssue(b)
                ? 'Ready'
                : 'Can upgrade';
        return `<li>${button(`select-building:${b.id}`, `<b>${d.name}</b><span>Level ${b.level} · ${status}</span>`, 'building-list-item', `aria-label="${d.name}, level ${b.level}, ${status}"`)}</li>`;
      })
      .join('');
    return `<div class="modal-body building-list-body"><p class="settings-note">Choose a building to select it on the map. Press M for a map cursor (arrows move it, Enter selects, places or deploys) and B for this list.</p><ul class="building-list">${rows}</ul></div>`;
  }
  showMapUpgrade() {
    const moved = this.model.state.mapUpgrade?.moved;
    if (!moved) return false;
    delete this.model.state.mapUpgrade;
    this.model.changed(true);
    this.toast(
      `Village updated · ${moved} building${moved === 1 ? '' : 's'} moved to clear ground. Your progress is preserved.`,
    );
    return true;
  }
  private keydown(e: KeyboardEvent) {
    if (this.root.inert || this.model.openingDefense) return;
    if (this.clouds.homeObscured && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Escape') {
      if (this.modalEl.querySelector('#practice-repeat-title')) {
        e.preventDefault();
        this.action('practice-show-result');
        return;
      }
      this.clouds.cancelCover();
      const help = this.modalEl.querySelector<HTMLDetailsElement>('.cloud-help[open]');
      if (help) {
        e.preventDefault();
        help.open = false;
        help.querySelector('summary')?.focus();
        return;
      }
    }
    if (this.hudEl.querySelector('.opening-intro:not(.opening-hall-hint)')) {
      if (e.key === 'Escape' && !this.model.canQuickStart) this.action('skip-tutorial');
      return;
    }
    if ((e.key === 'Home' || e.key === 'End') && e.target instanceof HTMLElement &&
        e.target.matches('.league-scroll, .raid-result-army[tabindex], .replay-roster, .log-troops, .log-heroes [tabindex]')) {
      e.preventDefault();
      e.target.scrollLeft = e.key === 'Home' ? 0 : e.target.scrollWidth;
      return;
    }
    if (this.matchHelp && e.target instanceof HTMLElement && e.target.matches('.battle-info-tab') &&
        ['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
      e.preventDefault();
      const tabs = Array.from(this.modalEl.querySelectorAll<HTMLButtonElement>('.battle-info-tab'));
      const index = tabs.indexOf(e.target as HTMLButtonElement);
      const step = e.key === 'ArrowLeft' ? -1 : 1;
      const target = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (index + step + tabs.length) % tabs.length;
      tabs[target]?.click();
      return;
    }
    if (this.panel === 'leaderboards' && e.key === 'Escape') {
      const detail = this.modalEl.querySelector<HTMLDetailsElement>('.league-modifier[open]');
      if (detail) {
        e.preventDefault();
        detail.open = false;
        detail.querySelector('summary')?.focus({ preventScroll: true });
        return;
      }
    }
    if (this.panel === 'leaderboards' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey &&
        e.target instanceof HTMLElement && e.target.matches('.league-head [role="tab"]') &&
        ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const ranking = e.key === 'Home' || (e.key !== 'End' && this.leagueView === 'overview');
      this.action(ranking ? 'league-view:ranking' : 'league-view:overview');
      return;
    }
    if (
      !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey &&
      e.target instanceof HTMLElement && e.target.matches('.preset-tabs [role="tab"]') &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
    ) {
      e.preventDefault();
      const quickArmies = e.key === 'Home' || (e.key !== 'End' && this.panel === 'cookbook');
      this.show(quickArmies ? 'army-presets' : 'cookbook');
      this.focusPresetTab();
      return;
    }
    // Results are modal even though they do not set this.panel.
    const result = !!this.model.battle?.finished && !this.model.replay;
    if (e.key === 'Escape' && !this.panel && !this.drawerPanel && !result && this.scene.keyCursor) {
      this.scene.toggleKeyCursor(false);
      this.announce('Map cursor off');
      return;
    }
    if (e.key === 'Escape' && !result) {
      if (this.panel === 'research' && this.researchPrompt) {
        this.closePanel();
      } else if (this.panel === 'research' && this.researchChoice) {
        this.action('research-back');
      } else if (this.panel === 'campaign-scout') {
        this.returnFromScout();
      } else if (this.panel) {
        this.closePanel();
      } else if (this.drawerPanel === 'shop' && this.shopInfo) {
        this.action(`shop-info:${this.shopInfo}`);
        return;
      } else if (this.drawerPanel === 'army' && this.armyPopupOpen) {
        this.action('army-picker-close');
      } else if (this.drawerPanel) {
        this.closeDrawer();
      } else if (this.model.wallMove) this.model.cancel();
      else if (this.model.editing) this.action('edit-done');
      else this.model.cancel();
    }
    const drawerOpen = !!this.drawerPanel;
    if ((this.panel || result || drawerOpen) && e.key === 'Tab') {
      const dialog = drawerOpen && !this.panel
        ? this.drawerEl.querySelector<HTMLElement>(this.armyPopupOpen ? '.army-picker' : '[role="dialog"]')
        : this.modalEl.querySelector<HTMLElement>('[role="dialog"]');
      const items = Array.from(
        dialog?.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex]') ??
          [],
      ).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.matches(':disabled') &&
          !el.closest('[inert]') &&
          el.getClientRects().length > 0 &&
          getComputedStyle(el).visibility === 'visible',
      );
      const first = items[0],
        last = items.at(-1);
      const outside = !!dialog && !dialog.contains(document.activeElement);
      const startingHeading = document.activeElement?.matches('#result-title, #army-picker-title, .drawer-sheet h2[tabindex="-1"]');
      if (e.shiftKey && (outside || startingHeading || document.activeElement === first)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && (outside || document.activeElement === last)) {
        e.preventDefault();
        first?.focus();
      }
    }
    if (this.panel || result || drawerOpen || typingTarget(e.target instanceof Element ? e.target : null)) return;
    if (!e.metaKey && !e.ctrlKey && !e.altKey && this.mapKeys(e)) return;
    if (this.model.editing && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      this.action(e.shiftKey ? 'redo' : 'undo');
      return;
    }
    // Browser chords (Cmd/Ctrl+R reload, Cmd+1..9 tabs, Cmd+plus zoom) are never game keys.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (this.model.wallMove) {
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        this.model.rotateWallMove();
      }
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        this.action('wall-place');
      }
      return;
    }
    if (!this.model.battle && e.key.toLowerCase() === 'r' && this.model.rotateSweeper()) {
      e.preventDefault();
      return;
    }
    // Space activates a focused control (Restart, Back, speed); otherwise it pauses the replay.
    if (this.model.replay && e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      this.model.toggleReplay();
      return;
    }
    if (this.model.battle && !this.model.replay) {
      if (e.key.toLowerCase() === 'h') {
        if (!e.repeat) this.action('hero-select');
        return;
      }
      const troopIndex = TROOP_HOTKEYS.indexOf(e.key.toLowerCase());
      if (troopIndex >= 0) this.action(`troop:${TROOP_ORDER[troopIndex]}`);
      const spellIndex = SPELL_HOTKEYS.indexOf(e.key.toLowerCase());
      if (spellIndex >= 0 && !e.repeat) this.action(`spell:${SPELL_ORDER[spellIndex]}`);
    }
    if (e.key === '+' || e.key === '=') this.scene.zoomBy(1.15);
    if (e.key === '-') this.scene.zoomBy(1 / 1.15);
  }
  render() {
    // Rendering now satisfies any render already queued for the next frame.
    if (this.raf) {
      cancelAnimationFrame(this.rafId);
      this.raf = false;
    }
    // A structural update must not remove a control between press and release.
    if (this.pressedActions.size || this.touchingRaidTray) {
      this.renderPending = true;
      if (this.drawerPanel === 'army' && this.armyPicker) this.updateArmyPicker();
      this.updateLive();
      return;
    }
    this.renderPending = false;
    const m = this.model,
      b = m.battle;
    this.starAward.sync();
    if (this.panel === 'surrender' && (!b || b.finished || m.replay || b !== this.exitBattle)) {
      this.panel = null;
      this.exitBattle = undefined;
    }
    const expiredScoutReview = this.panel === 'scout-hero-boost' &&
      (this.scoutBoostReview !== b || !m.canBoostScoutingHeroes);
    if (expiredScoutReview) {
      this.panel = null;
      this.scoutBoostReview = undefined;
    }
    if (this.trainingOpeningArmy && this.drawerPanel === 'army' && m.openingTask === 'goblinForest') {
      this.closeDrawer();
      return;
    }
    if (this.replayScrubPointer !== null && m.replay) {
      this.updateLive();
      return;
    }
    const drawerBody = this.drawerEl.querySelector('.drawer-body');
    const modalScroll = this.modalEl.querySelector('.modal-body, .ci-content')?.scrollTop ?? 0;
    const openMap = this.modalEl.querySelector('.goblin-map-scroll');
    if (openMap) this.mapScroll = openMap.scrollTop;
    const armyDrawer = this.drawerPanel === 'army';
    let drawerScroll = armyDrawer ? 0 : drawerBody?.scrollLeft ?? 0;
    let drawerScrollY = armyDrawer ? 0 : drawerBody?.scrollTop ?? 0;
    let drawerRebuilt = false;
    const categoryScroll = this.drawerEl.querySelector('.shop-tabs')?.scrollLeft ?? 0;
    // Preserve the position across HUD rebuilds within a raid. A rematch can
    // replace the battle before the village HUD has had a chance to render.
    const armyScroll =
      b === this.hudBattle ? (this.hudEl.querySelector('.army-tray')?.scrollLeft ?? 0) : 0;
    const active = document.activeElement;
    const focused = focusMark(active);
    const expiredHeroCancel =
      this.heroCancelConfirm && !m.heroUpgradeCancellation(this.heroCancelConfirm)
        ? this.heroCancelConfirm
        : null;
    if (expiredHeroCancel) this.heroCancelConfirm = null;
    let rebuilt = false;
    if (!m.replay) this.replayToolsOpen = false;
    else if (m.replay.complete && !m.replay.seeking) this.replayToolsOpen = true;
    const replayRosterScroll = this.hudEl.querySelector('.replay-roster')?.scrollLeft ?? 0;
    const hudMarkup = b ? this.battleHUD() : this.homeHUD();
    if (hudMarkup !== this.hudMarkup) {
      this.hudEl.innerHTML = hudMarkup;
      if (replayRosterScroll) this.hudEl.querySelector('.replay-roster')?.scrollTo(replayRosterScroll, 0);
      this.hudMarkup = hudMarkup;
      rebuilt = true;
      this.syncLoops(this.hudEl);
    }
    if (this.hasRendered && b !== this.hudBattle) {
      this.clouds.reveal(m.reducedMotion, this.displayPreferences.darkClouds && !m.replay && !!(b?.regularMatch || b?.ladder));
      this.audio.playCloudSweep();
    }
    this.hasRendered = true;
    if (this.practiceResultHold && this.practiceResultHold.battle !== b) {
      clearTimeout(this.practiceResultHold.timer);
      this.practiceResultHold = undefined;
    }
    if (b !== this.hudBattle) this.resultShown = false;
    this.hudBattle = b;
    const contextMarkup = this.context();
    if (contextMarkup !== this.contextMarkup) {
      this.contextEl.innerHTML = contextMarkup;
      this.contextMarkup = contextMarkup;
      rebuilt = true;
    }
    const drawerMarkup = this.drawer();
    const drawerChanged = drawerMarkup !== this.drawerMarkup;
    if (drawerChanged) {
      // Updating an open sheet (+ Add, Remove, a shop tab) must not slide it in again.
      const updatingOpenDrawer =
        !!this.drawerMarkup && !!this.drawerPanel && this.drawerPanel === this.renderedDrawer;
      const next = drawerMarkup ? this.drawerParts : null;
      if (!updatingOpenDrawer || !next || !this.patchDrawer(this.renderedDrawerParts, next)) {
        if (armyDrawer && drawerBody) {
          drawerScroll = drawerBody.scrollLeft;
          drawerScrollY = drawerBody.scrollTop;
        }
        this.drawerEl.innerHTML = drawerMarkup;
        drawerRebuilt = true;
        if (updatingOpenDrawer)
          this.drawerEl
            .querySelector<HTMLElement>('.drawer-sheet')
            ?.style.setProperty('animation', 'none');
      }
      this.renderedDrawerParts = next;
      this.drawerMarkup = drawerMarkup;
      this.renderedDrawer = drawerMarkup ? this.drawerPanel : null;
      rebuilt = true;
    }
    if (this.drawerPanel === 'army' && this.armyPage === 'overview') this.updateArmyPicker();
    if (drawerMarkup && this.drawerParts?.fills) this.updateArmyFill(this.drawerParts.fills);
    this.drawerEl.classList.toggle('dragging', this.dragging);
    // An open sheet owns the bottom of the screen, so the bars beneath it step aside.
    this.root.classList.toggle('drawer-open', !!this.drawerPanel && !b);
    const finished = b?.finished && !m.replay && !this.starAward.holdingResult;
    const practicePrompt = finished && b.offerUnguidedRetry && b.result?.stars === 3;
    const result = finished && !practicePrompt && !this.practiceResultHold;
    // A vertical Shop drag exposes the village and hands its release to the placement code.
    this.scene.previewHomeScenery = this.panel === 'scenery-preview' && !b ? this.sceneryChoice : undefined;
    this.root.classList.toggle('scenery-previewing', !!this.scene.previewHomeScenery);
    const dialogOpen = !!this.panel || !!finished || this.starAward.holdingResult;
    const homeObscured = this.clouds.homeObscured;
    const blockingOverlay = dialogOpen || homeObscured || !!this.hudEl.querySelector('.opening-intro:not(.opening-hall-hint)');
    const fullScreenDrawer = !!this.drawerPanel && !this.dragging;
    this.scene.uiBlocked = blockingOverlay || fullScreenDrawer;
    this.hudEl.inert = dialogOpen || homeObscured || fullScreenDrawer || !!m.openingPlacementPreview;
    this.contextEl.inert = this.scene.uiBlocked;
    if (this.contextEl.inert) this.contextEl.setAttribute('aria-hidden', 'true');
    else this.contextEl.removeAttribute('aria-hidden');
    this.drawerEl.inert = blockingOverlay;
    if (blockingOverlay && this.drawerPanel) this.drawerEl.setAttribute('aria-hidden', 'true');
    else this.drawerEl.removeAttribute('aria-hidden');
    const modalMarkup = practicePrompt ? this.practiceRepeatQuestion() : result ? this.result() : this.panel && !this.practiceResultHold ? this.modal() : '';
    const modalChanged = modalMarkup !== this.modalMarkup;
    if (modalChanged) {
      this.unmountChiefsJourney?.();
      this.unmountChiefsJourney = undefined;
      const guardianScroll = this.panel === 'guardians' ? this.modalEl.querySelector('.gd-cards')?.scrollLeft ?? 0 : 0;
      const root = this.modalEl;
      if (this.panel === 'research' && this.lastPanel === 'research') {
        const tray = root.querySelector('.research-tray');
        if (tray) this.researchScroll = tray.scrollLeft;
      }
      if (this.panel === 'magic-items' && this.lastPanel === 'magic-items') {
        this.inventoryScroll = root.querySelector('.mi-scroll')?.scrollTop ?? this.inventoryScroll;
      }
      const updatingOpenDialog =
        !!this.modalMarkup &&
        (result ? this.resultShown : this.panel !== null && this.panel === this.lastPanel);
      if (
        !updatingOpenDialog ||
        result ||
        this.panel !== 'campaign' ||
        !this.patchCampaign(modalMarkup)
      )
        root.innerHTML = modalMarkup;
      if (this.panel === 'research') root.querySelector('.research-tray')?.scrollTo(this.researchScroll, 0);
      if (this.panel === 'guardians') root.querySelector('.gd-cards')?.scrollTo(guardianScroll, 0);
      if (this.panel === 'magic-items') root.querySelector('.mi-scroll')?.scrollTo(0, this.inventoryScroll);
      if (this.panel === 'chiefs-journey') this.unmountChiefsJourney = mountChiefsJourney(root, m.townhallLevel);
      if (this.panel === 'deployment-bar') this.applyDeploymentBar();
      this.observeCampaignMaps();
      // Updating research, settings or results must not fade/shrink an already open dialog.
      if (updatingOpenDialog)
        root.querySelectorAll<HTMLElement>('.modal, .modal-backdrop').forEach((el) => {
          el.style.animation = 'none';
        });
      this.modalMarkup = modalMarkup;
      // A newly opened Scout or Starter Pass starts at the top of its own content.
      const scroll =
        !updatingOpenDialog && (this.panel === 'starter' || this.panel === 'campaign-scout')
          ? 0
          : modalScroll;
      root.querySelector('.modal-body, .ci-content')?.scrollTo(0, scroll);
      if (this.mapScroll !== null) root.querySelector('.goblin-map-scroll')?.scrollTo(0, this.mapScroll);
      rebuilt = true;
    }
    if (this.panel === 'builders') {
      const counter = this.hudEl.querySelector('[data-action="builders"]')?.getBoundingClientRect();
      if (counter) {
        this.modalEl.style.setProperty('--builder-x', `${counter.left + counter.width / 2}px`);
        this.modalEl.style.setProperty('--builder-y', `${counter.bottom}px`);
        this.modalEl.style.setProperty('--builder-hit-width', `${counter.width}px`);
        this.modalEl.style.setProperty('--builder-hit-height', `${counter.height}px`);
      }
    }
    if (drawerChanged || modalChanged) this.portraitMotion.sync(this.root);
    if (rebuilt) this.liveRefs = null;
    const armyTray = this.hudEl.querySelector('.army-tray');
    if (armyTray && armyTray.scrollLeft !== armyScroll) armyTray.scrollLeft = armyScroll;
    const body = this.drawerEl.querySelector('.drawer-body');
    // A patched Army drawer keeps its scroll container. Reading and writing its offsets
    // forces layout on every troop edit, even while its position stays the same.
    if (body && drawerChanged && (!armyDrawer || drawerRebuilt)) {
      body.scrollLeft = drawerScroll;
      body.scrollTop = drawerScrollY;
      if (this.lastDrawer !== 'shop') this.centerOpeningShop();
    }
    const categories = this.drawerEl.querySelector<HTMLElement>('.shop-tabs');
    const activeCategory = categories?.querySelector<HTMLElement>('.active');
    if (categories && activeCategory && drawerChanged) {
      categories.scrollLeft = categoryScroll;
      const bounds = categories.getBoundingClientRect();
      const tab = activeCategory.getBoundingClientRect();
      if (tab.right > bounds.right) categories.scrollLeft += tab.right - bounds.right;
      if (tab.left < bounds.left) categories.scrollLeft -= bounds.left - tab.left;
    }
    this.positionContext();
    this.markCoachTarget();
    this.scheduleToastPosition();
    // Every step satisfied: retire the coaching for good.
    if (!m.state.tutorial && !m.state.openingMission && !b && TUTORIAL.every((step) => step.done(m))) {
      m.state.tutorial = true;
      this.toast('That is the whole loop, Chief. The valley is yours from here.');
    }
    if (!b && this.deferredResultToast) {
      this.toast(this.deferredResultToast);
      this.deferredResultToast = undefined;
    }
    const drawerSwitched = this.drawerPanel !== this.lastDrawer;
    this.lastDrawer = this.drawerPanel;
    if (this.panel === 'campaign' && this.lastPanel !== 'campaign') this.positionCampaign();
    if (this.panel !== this.lastPanel) {
      this.modalEl.querySelector<HTMLElement>('.battle-exit-dialog [data-action="close"], .gd-backdrop [role="dialog"] [data-action="close"], .job-book-dialog .gem-dialog-close, .mi-backdrop [role="dialog"] .mi-close, .research-close, .league-head [aria-selected="true"], #chief-name, .builder-popover-close, .opening-hall-close, .modal [data-action="close"], .army-book .close-btn')?.focus();
      this.lastPanel = this.panel;
    } else if (drawerSwitched) {
      // Opening moves focus into the sheet; closing returns it to the launcher if it was lost
      // (the launcher itself may have been rebuilt meanwhile).
      if (this.drawerPanel && !b)
        this.drawerEl.querySelector<HTMLElement>('.drawer-head h2')?.focus({ preventScroll: true });
      else if (!document.activeElement?.isConnected || document.activeElement === document.body)
        restoreFocusMark(this.drawerLauncher);
    } else if (
      expiredHeroCancel &&
      active?.matches('[data-action="hero-cancel-keep"], [data-action^="hero-cancel-confirm:"]')
    ) {
      this.focusHeroUpgrade(expiredHeroCancel);
    } else if (focused && active && !active.isConnected && (this.panel || this.drawerPanel || !this.scene.uiBlocked)) {
      // The focused control (or text field, with its caret) was rebuilt: focus its replacement.
      restoreFocusMark(focused);
    }
    if (practicePrompt && modalChanged) this.modalEl.querySelector<HTMLElement>('#practice-repeat-title')?.focus({ preventScroll: true });
    if (expiredScoutReview && b && !finished && !m.replay) this.hudEl.querySelector<HTMLElement>('#battle-exit')?.focus({ preventScroll: true });
    if (result && !this.resultShown) {
      this.resultShown = true;
      // Keep home notifications out of the outcome and show the latest one on return.
      this.deferredResultToast ??= this.root.querySelector('#toast.show')?.textContent || undefined;
      this.toast('');
      this.resultEnteredAt = performance.now();
      // The result has its own music sting. Keep the victory vibration independent of the village upgrade jingle.
      if ((b.result?.stars ?? 0) > 0) this.audio.feedback('victory');
      // A short viewport must open on the outcome, even when the actions are below the fold.
      this.modalEl.querySelector<HTMLElement>('#result-title')?.focus({ preventScroll: true });
    }
    if (result && modalChanged) {
      // Keep the same reveal time if a wallet or shortcut changes while the receipt is open.
      this.modalEl.style.setProperty('--result-age', `${performance.now() - this.resultEnteredAt}ms`);
      this.countUp();
    }
    this.updateLive();
  }
  /** Keep native campaign pickers mounted while their input events refresh the list. */
  private patchCampaign(markup: string) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const nav = this.modalEl.querySelector('.campaign-nav');
    const nextNav = template.content.querySelector('.campaign-nav');
    const filter = nav?.querySelector<HTMLSelectElement>('#campaign-filter');
    const nextFilter = nextNav?.querySelector<HTMLSelectElement>('#campaign-filter');
    const map = this.modalEl.querySelector('.goblin-map-scroll');
    const nextMap = template.content.querySelector('.goblin-map-scroll');
    if (!!map !== !!nextMap) return false;
    if (map && nextMap) {
      // Keep the terrain and untouched markers mounted across selections and reward updates.
      const pins = map.querySelectorAll('.goblin-map-marker');
      const updates = nextMap.querySelectorAll('.goblin-map-marker');
      if (pins.length !== updates.length) return false;
      updates.forEach((pin, i) => {
        if (!pins[i].isEqualNode(pin)) pins[i].replaceWith(pin);
      });
    }
    const selectors = ['.modal-header', '.campaign-summary', '.campaign-rules', '.campaign-list', '.campaign-view-toggle'];
    if (map) selectors.push('.goblin-map-header', '.goblin-map-loot');
    const parts = selectors.map(
      (selector) => [
        this.modalEl.querySelector(selector),
        template.content.querySelector(selector),
      ],
    );
    if (!nav || !nextNav || !filter || !nextFilter || parts.some(([old, next]) => !old || !next))
      return false;
    for (const [old, next] of parts)
      if (old && next && old.outerHTML !== next.outerHTML) old.replaceWith(next);
    const currentContinue = nav.querySelector('[data-action="campaign-continue"]');
    const nextContinue = nextNav.querySelector('[data-action="campaign-continue"]');
    if (!currentContinue && nextContinue) nav.prepend(nextContinue);
    else if (currentContinue && !nextContinue) currentContinue.remove();
    else if (
      currentContinue &&
      nextContinue &&
      currentContinue.outerHTML !== nextContinue.outerHTML
    )
      currentContinue.replaceWith(nextContinue);
    if (filter.value !== nextFilter.value) filter.value = nextFilter.value;
    return true;
  }
  /**
   * Replaces only changed drawer tiles, keeping the Army filters mounted while
   * their input events run. Returns false when the sheet or body structure differs
   * and the caller must rebuild the whole sheet.
   */
  private patchDrawer(prev: DrawerParts | null, next: DrawerParts) {
    const sheet = this.drawerEl.firstElementChild;
    if (
      !prev ||
      !sheet ||
      prev.open !== next.open ||
      prev.body !== next.body ||
      sheet.children.length !== 3
    )
      return false;
    const [head, body, foot] = Array.from(sheet.children);
    if (body.children.length !== prev.items.length) return false;
    const tiles = Array.from(body.children);
    if (prev.head !== next.head) {
      if (this.drawerPanel === 'army') {
        // Replacing a select during its input event can stall WebKit's native picker.
        // Only the counters and filter values change in this header.
        const template = document.createElement('template');
        template.innerHTML = next.head;
        const categories = head.querySelector('.army-categories');
        const nextCategories = template.content.querySelector('.army-categories');
        if (categories && nextCategories && categories.outerHTML !== nextCategories.outerHTML)
          categories.replaceWith(nextCategories);
        const overview = head.querySelector('.army-overview-bar');
        const nextOverview = template.content.querySelector('.army-overview-bar');
        if (overview && nextOverview && overview.outerHTML !== nextOverview.outerHTML)
          overview.replaceWith(nextOverview);
        for (const [id, value] of [
          ['army-search', this.armyFilter.query],
          ['army-show', this.armyFilter.show],
          ['army-family', this.armyFilter.family],
        ]) {
          const field = head.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`);
          if (field && field.value !== value) field.value = value;
        }
      } else head.outerHTML = next.head;
    }
    if (prev.items.length !== next.items.length) body.innerHTML = next.items.join('');
    else
      next.items.forEach((markup, i) => {
        if (markup !== prev.items[i]) tiles[i].outerHTML = markup;
      });
    if (prev.foot !== next.foot) foot.outerHTML = next.foot;
    return true;
  }
  /** Fill availability changes on almost every Army edit. Keep the cards and buttons mounted. */
  private updateArmyFill(fills: ReadonlyMap<string, ArmyFill>) {
    this.drawerEl.querySelectorAll<HTMLButtonElement>('[data-army-fill]').forEach((control) => {
      const action = control.dataset.action;
      const fill = action && fills.get(action);
      if (!fill) return;
      const label = fill.room ? `Fill +${fill.room}` : 'Fill';
      if (control.textContent !== label) control.textContent = label;
      if (control.disabled !== !fill.room) control.disabled = !fill.room;
      if (control.getAttribute('aria-label') !== fill.description)
        control.setAttribute('aria-label', fill.description);
    });
  }
  /**
   * Looping decorations (full storage glow) are restarted whenever #hud is rebuilt.
   * Pin them to the document timeline so a rebuild continues the same phase.
   */
  private syncLoops(scope: HTMLElement) {
    if (typeof scope.getAnimations !== 'function') return;
    for (const animation of scope.getAnimations({ subtree: true }))
      if ((animation as CSSAnimation).animationName === 'store-full') animation.startTime = 0;
  }
  /** The first unfinished coaching step, or -1 once there is nothing left to teach. */
  private get coachStep() {
    if (this.model.state.tutorial || this.model.battle || this.model.editing) return -1;
    return TUTORIAL.findIndex((step) => !step.done(this.model));
  }
  private openingSpeech(cue: typeof openingDialogue[number], action: string | null, label?: string, transparent = false) {
    const { text, character, right } = cue;
    const speech = action === 'opening-next'
      ? `<button class="opening-next-surface" data-action="opening-next" aria-label="Continue: ${html(text)}"><span class="opening-speech" aria-live="polite">${html(text)}</span></button>`
      : label && action
      ? `<div class="opening-speech"><span aria-live="polite">${html(text)}</span>${button(action, html(label), 'opening-command')}</div>`
      : action ? `<button class="opening-speech" data-action="${action}" aria-label="Continue: ${html(text)}"><span aria-live="polite">${html(text)}</span><span aria-hidden="true">▸</span></button>`
      : `<div class="opening-speech" role="status">${html(text)}</div>`;
    const openingClass = action === 'opening-next' ? ' opening-dialogue' :
      !action && this.model.openingTask === 'shop' ? ' opening-cannon-shop' : '';
    return `<section class="opening-intro${openingClass}${transparent ? ' opening-hall-hint' : ''}${right ? ' enemy' : ''}${action ? '' : ' opening-shop'}${label ? ' opening-challenge' : ''}" aria-label="Village introduction">
      <img src="/assets/hud-native/${character}.webp" alt="" draggable="false">
      ${speech}${button('skip-tutorial', this.model.canQuickStart ? 'Skip to Town Hall 2' : 'Skip', 'opening-skip')}</section>`;
  }
  private openingConstruction(cannon: Building) {
    const { prompts, finishLabel, cancelLabel } = openingGameplay;
    const cost = this.model.finishCost(cannon);
    return `<section class="opening-intro opening-construction" aria-label="Cannon construction">
      <img src="/assets/hud-native/${prompts.finish.character}.webp" alt="" draggable="false">
      <div class="opening-speech" role="status">${html(prompts.finish.text)}</div>
      <div class="opening-build-actions" role="group" aria-label="Cannon (Level 1)">
        <strong>Cannon (Level 1)</strong><div>
        <button class="opening-build-cancel" disabled>${html(cancelLabel)}</button>
        <button class="opening-build-finish" data-action="opening-finish" aria-label="${html(finishLabel)}, ${cost} ${cost === 1 ? 'gem' : 'gems'}"${this.model.state.gems < cost ? ' disabled' : ''}>
          <b aria-hidden="true" data-finish="${cannon.id}">${cost}</b>${html(finishLabel)}</button></div>
      </div>${button('skip-tutorial', 'Skip', 'opening-skip')}</section>`;
  }
  private coach() {
    const index = this.coachStep;
    const line = this.model.state.openingLine;
    if (index === 0 && line !== undefined && openingDialogue[line] && !this.panel && !this.drawerPanel) {
      return this.openingSpeech(openingDialogue[line], 'opening-next');
    }
    if (this.model.state.openingMission) {
      const task = this.model.openingTask;
      if (!task || this.model.openingPlacementPreview || this.model.editing || this.panel || this.drawerPanel) return '';
      const cue = openingGameplay.prompts[task];
      if (task === 'builderAdvice') return '';
      if (task === 'nameChief') return this.openingSpeech(cue, 'opening-name');
      if (task === 'upgradeHall') return this.model.selected === this.model.townhall?.id
        ? '' : this.openingSpeech(cue, 'opening-select-hall', undefined, true);
      if (this.model.openingShopKind) return this.openingSpeech(cue, null);
      if (task === 'trainWarriors' || task === 'goblinForest') {
        return this.openingSpeech(cue, task === 'trainWarriors' ? 'army' : 'campaign');
      }
      if (task === 'goldGoblin') return this.openingSpeech(cue, 'opening-continue');
      if (task === 'finish') {
        const cannon = this.model.state.buildings.find(b => b.kind === 'cannon')!;
        return this.openingConstruction(cannon);
      }
      if (task === 'defend') return this.openingSpeech(cue, 'goblin-raid', openingGameplay.prompts.defend.button);
      return this.openingSpeech(cue, 'opening-continue', task === 'payback' ? openingGameplay.prompts.payback.button : undefined);
    }
    if (index < 0) return '';
    const step = TUTORIAL[index];
    const needsArmy = step.target === '.attack-btn' && !this.model.armyReady;
    const target = needsArmy ? '.train-add' : step.target;
    const body = needsArmy
      ? 'Open Army to restore your last army or train more troops, then try Payback again.'
      : step.body;
    return `<div class="coach-banner" data-coach="${target}"><span class="coach-step">${index + 1}<i>/${TUTORIAL.length}</i></span><div><b>${step.title}</b><small>${body}</small></div>${step.target === '.coach-watch' ? button('goblin-raid', `${icon('Play', 16)} Watch`, 'game-btn orange coach-watch') : ''}${button('skip-tutorial', 'Skip', 'coach-skip')}</div>`;
  }
  /** Rings the control the current step is about, without touching its layout. */
  private markCoachTarget() {
    for (const el of Array.from(this.root.querySelectorAll('.coach-target')))
      el.classList.remove('coach-target');
    const banner = this.hudEl.querySelector<HTMLElement>('[data-coach]');
    const target = banner ? this.hudEl.querySelector<HTMLElement>(banner.dataset.coach!) : null;
    target?.classList.add('coach-target');
    // The pulse lives on its own element outside #hud: it animates only transform and
    // opacity (no per-frame repaint of box-shadow) and survives #hud rebuilds unrestarted.
    const ring = this.root.querySelector<HTMLElement>('#coach-ring');
    if (!ring) return;
    const rect = target && !this.scene.uiBlocked ? target.getBoundingClientRect() : null;
    if (!rect || !rect.width || !rect.height) {
      ring.hidden = true;
      return;
    }
    const radius = getComputedStyle(target!).borderRadius;
    const next = `${Math.round(rect.left)}px,${Math.round(rect.top)}px,${Math.round(rect.width)}px,${Math.round(rect.height)}px,${radius}`;
    if (ring.hidden) ring.hidden = false;
    if (ring.dataset.box === next) return;
    ring.dataset.box = next;
    ring.style.left = `${Math.round(rect.left)}px`;
    ring.style.top = `${Math.round(rect.top)}px`;
    ring.style.width = `${Math.round(rect.width)}px`;
    ring.style.height = `${Math.round(rect.height)}px`;
    ring.style.borderRadius = radius;
  }
  /** The current level is a dynamic label on the Classic profile button. */
  private levelShield() {
    const { level, into, needed } = this.model.chiefProgress;
    const xp = needed ? `${n(into)} of ${n(needed)} XP to level ${level + 1}` : 'Maximum level';
    const ready = this.awardsReady;
    return `<button class="level-shield clash-xp-shield" data-action="achievements" aria-label="Chief level ${level}, ${xp}" aria-description="Achievements${ready ? `, ${ready} ready to claim` : ''}" title="${xp}" style="--xp:${needed ? ((into / needed) * 100).toFixed(1) : 100}%">${xpStarSvg(50)}<span class="xp-level-num">${level}</span></button>`;
  }
  private chiefXpLine() {
    const { level, into, needed } = this.model.chiefProgress;
    return `<div class="chief-xp"><div class="journey-bar"><i style="transform:${fillScale(needed ? (into / needed) * 100 : 100)}"></i></div><small>${needed ? `${n(into)} / ${n(needed)} XP to level ${level + 1}` : 'Maximum chief level'}</small></div>`;
  }
  private villageShortcuts() {
    const s = this.model.state;
    if (!s.settings.villageShortcuts) return '';
    return `<button class="square-btn" data-action="campaign" aria-label="Campaign map">${icon('Map', 29)}<span class="tool-label">Map</span>${NATIVE_CAMPAIGN.some((_, i) => !s.nativeCampaign?.stars[i] && this.model.campaignOpen(i) && !campaignPending(i)) ? '<span class="notification">!</span>' : ''}</button><button class="square-btn" data-action="achievements" aria-label="Achievements${this.awardsReady ? `, ${this.awardsReady} ready to claim` : ''}">${icon('Trophy', 27)}<span class="tool-label">Awards</span>${this.awardsReady ? `<span class="notification">${this.awardsReady}</span>` : ''}</button>`;
  }
  private cameraButtons() {
    return `<div class="camera-tools" role="group" aria-label="Village camera"><button data-action="zoom-in" aria-label="Zoom in">${icon('Plus', 20)}</button><button data-action="recenter" aria-label="Center village">${icon('LocateFixed', 18)}</button><button data-action="zoom-out" aria-label="Zoom out">${icon('Minus', 20)}</button></div>`;
  }
  private homeHUD() {
    const m = this.model,
      s = m.state;
    if (m.editing) return this.editHUD();
    const free = m.builders - m.busy;
    const news = s.tutorial || s.openingMission === 'free'
      ? `<a class="home-news" href="${homeNews.url}" target="_blank" rel="noopener noreferrer" aria-label="News (opens in a new tab)"><img src="/assets/hud-native/news.webp" alt="" width="63" height="65" draggable="false"></a>`
      : '';
    const collectShortcut = s.settings.villageShortcuts || (!s.openingMission && TUTORIAL[this.coachStep]?.target === '.collect-btn')
      ? button('collect', `${coin}<span>Collect</span>`, 'collect-btn')
      : '';
    const openRoster = s.settings.villageShortcuts && this.rosterExpanded;
    const rosterToggle = s.settings.villageShortcuts
      ? button('home-roster', `${m.armySize}/${m.capacity} ${icon('ChevronRight', 13)}`, 'roster-toggle',
          `aria-label="Current army roster" aria-expanded="${this.rosterExpanded}"`)
      : '';
    const { into: xpInto, needed: xpNeeded } = m.chiefProgress;
    const xpWidth = xpNeeded ? ((xpInto / xpNeeded) * 100).toFixed(1) : '100';
    return `
 <header class="player-hud">${this.levelShield()}<div class="player-info"><div class="player-name">${html(s.chiefName ?? (s.openingMission && !s.tutorial ? '' : 'Oakheart'))}</div><span class="player-xp-track" style="--chief-xp:${xpWidth}%" aria-hidden="true"><i></i></span></div>${homeLeaderboard(m.townhallLevel)}</header>
 <div class="village-status"><div class="status-chips"><button data-action="builders"${m.openingTask === 'builderAdvice' && m.townhallLevel < 3 && !this.panel && !this.drawerPanel ? ' class="opening-builder-target"' : ''} aria-label="Builders: ${free} of ${m.builders} free"><img class="builder-counter-info" src="/assets/hud-native/builder-counter-info.webp" alt=""><b>${free}/${m.builders}</b></button>${homeShield()}</div></div>
 <div class="resources classic-wallet" role="group" aria-label="Village resources">${(
   [
     'gold',
     'elixir',
     ...(m.townhallLevel >= 7 || s.dark > 0 ? ['dark' as const] : []),
     'gems',
   ] as const
 )
   .map(k => {
     const cap = k === 'gems' ? null : m.resourceCap(k);
     const full = cap !== null && cap > 0 && s[k] >= cap;
     const meter = cap === null ? '' : ` style="${walletMeterStyle(s[k], cap)}"`;
     const label = cap === null ? 'Gems' : `Max: ${n(cap)}`;
     return `<div class="resource-bar ${k}${full ? ' full' : ''}"><div class="resource-fill" aria-hidden="true"${meter}></div><div class="resource-topline">${label}</div><span class="resource-amount" data-resource="${k}">${homeAmount(s[k])}</span>${resource(k)}${k === 'gems'
       ? `<button class="resource-plus gems-earn" data-action="achievements" aria-label="Earn gems from achievements" title="Earn gems from achievements">${icon('Trophy', 15)}<img class="wallet-plus-art" src="/assets/hud-native/wallet-plus.webp" alt="" draggable="false"></button>`
       : `<button class="resource-plus" data-action="resource-shop:${k}" aria-label="Open Treasure for ${GEM_TEXTS[k]}" title="${GEM_TEXTS[k]} · ${label}">+</button>`}</div>`;
   })
   .join('')}</div>
 <nav class="left-tools" aria-label="Village activities"><button class="square-btn" data-action="battle-log" aria-label="Battle log"><img src="/assets/hud-native/battle-log.webp" alt="" draggable="false"></button>${this.villageShortcuts()}</nav>
 <div class="right-tools home-tools"><button class="square-btn small native-edit-btn" data-action="edit" aria-label="Edit village layout"><img src="/assets/hud-native/edit.webp" alt="" draggable="false"></button><button class="square-btn small native-settings-btn" data-action="settings" aria-label="Settings"><img class="native-settings-art" src="/assets/hud-native/settings.png" width="67" height="69" alt="" draggable="false"></button>${s.settings.cameraButtons ? this.cameraButtons() : ''}</div>
 <div class="bottom-left"><button class="attack-btn" data-action="campaign" aria-label="${this.homeAttackMode === 'single' ? 'Attack! SINGLE PLAYER' : 'Attack!'}"><img class="campaign-map-icon" src="/assets/hud-native/campaign.png" width="90" height="74" alt="" draggable="false"><span>Attack!</span></button></div>
 <div class="bottom-center home-army ${openRoster ? 'expanded' : 'folded'}">${
   !m.selected && !m.placement && !this.drawerPanel
     ? `<div class="home-army-controls"><div class="army-label"><button class="train-add" data-action="${s.tutorial || s.openingMission === 'free' ? 'army-overview' : 'army'}" aria-label="Train troops"><img src="/assets/hud-native/train.webp" alt="" draggable="false"></button></div>${rosterToggle}</div>
       ${openRoster ? `<div class="army-tray">${button('army-overview', 'Army', 'game-btn stone home-overview')}${this.heroCard()}${TROOP_ORDER.filter(k => s.army[k] > 0).map(k => this.troopCard(k, s.army[k], 'army')).join('')}${SPELL_ORDER.filter(k => s.spells[k]).map(k => this.spellCard(k, s.spells[k], 'army')).join('')}</div>` : ''}`
     : ''
 }</div>
 <div class="bottom-right">${collectShortcut}${news}<button class="shop-btn ${this.drawerPanel === 'shop' ? 'open' : ''}" data-action="shop"><img class="native-shop-icon" src="/assets/hud-native/shop.png" width="104" height="83" alt="" draggable="false"><span>Shop</span></button></div>
 ${this.coach()}
 `;
  }
  private editHUD() {
    const m = this.model;
    if (m.wallMove) return '';
    if (m.editPhotoMode)
      return `<div class="photo-mode-bar">${button('edit-photo', `${icon('Camera', 18)}<span>Exit Photo Mode</span>`, 'game-btn stone photo-exit-btn', 'aria-label="Exit Photo Mode"')}</div>`;
    return `
 <div class="village-caption edit-caption"><span class="caption-line"></span> EDIT MODE${m.editScoutView ? ' · SCOUT VIEW' : ''} <span class="caption-line"></span><small>Drag onto a clear tile or swap with another building · Ctrl/⌘+Z to undo · Esc to finish</small></div>
 <div class="right-tools">${this.cameraButtons()}</div>
 <div class="edit-toolbar">
   ${button('undo', `${icon('Undo2', 20)}<span>Undo</span>`, 'game-btn stone edit-tool', m.canUndo ? '' : 'disabled')}
   ${button('redo', `${icon('Redo2', 20)}<span>Redo</span>`, 'game-btn stone edit-tool', m.canRedo ? '' : 'disabled')}
   ${button('edit-scout', `${icon('Eye', 20)}<span>Scout</span>`, `game-btn ${m.editScoutView ? 'orange' : 'stone'} edit-tool`, `aria-pressed="${m.editScoutView}" aria-label="Scout View: hide traps and show deploy boundary"`)}
   ${button('edit-photo', `${icon('Camera', 20)}<span>Photo</span>`, 'game-btn stone edit-tool', 'aria-label="Photo Mode: hide all HUD chrome"')}
   ${button('layouts', `${icon('LayoutGrid', 20)}<span>Layouts</span>`, 'game-btn blue edit-tool')}
   ${button('edit-done', `${icon('Check', 20)}<span>Done</span>`, 'game-btn green edit-tool')}
 </div>`;
  }
  private siegeUnavailable(kind: DeployTroopKind) {
    return !!this.model.battle?.siegeDeployed && isSiege(kind);
  }
  private troopCardLabel(kind: DeployTroopKind, count: number, siegeBlocked: boolean) {
    if (isSplitHog(kind))
      return `${TROOPS[kind].name}, level ${this.model.troopDisplayLevel(kind)}, ${count} recalled for this attack`;
    return `${TROOPS[kind].name}, ${siegeBlocked && count > 0 ? `${count} in reserve, siege machine already deployed` : `${count} available`}`;
  }
  private troopCard(
    k: DeployTroopKind,
    count: number,
    action: string,
    selected = false,
    readyNext = false,
  ) {
    const siege = action.startsWith('troop:') ? this.model.deployedSiege : undefined;
    if (siege?.kind === k) return this.siegeReleaseCard(siege);
    const flying = TROOPS[k].flying ? '<span class="air-tag">AIR</span>' : '';
    const siegeBlocked = action.startsWith('troop:') && this.siegeUnavailable(k);
    const unavailable = count === 0 || siegeBlocked;
    const hotkey = isSplitHog(k) ? undefined : TROOP_HOTKEYS[TROOP_ORDER.indexOf(k)];
    const image = isSplitHog(k) ? RECALL_CARD_ART[k] : hudAsset(k);
    const bonus = !this.model.battle && !isSplitHog(k)
      ? this.model.armyLevel(k) - this.model.troopLevel(k)
      : 0;
    const level = this.model.troopDisplayLevel(k) + bonus;
    const isMax = !isSplitHog(k) && level >= maxTroopLevel(k);
    const levelCls = bonus > 0 ? ' boosted' : isMax ? ' maxed' : '';
    const levelHint = bonus > 0 ? `aria-description="Level ${level} with Power Potion"` : '';
    const face = isSiege(k) ? 'siege-card' : !isSplitHog(k) && superOriginal(k) ? 'super-card' : '';
    return `<button class="troop-card ${face} ${isSplitHog(k) ? 'recalled-card' : ''} ${selected ? 'selected' : ''} ${readyNext ? 'ready-next' : ''} ${unavailable ? 'empty' : ''}" data-action="${action}" aria-label="${this.troopCardLabel(k, count, siegeBlocked)}" ${levelHint} ${isSplitHog(k) ? 'title="Recalled unit · this attack"' : ''} ${action.startsWith('troop') && unavailable ? 'disabled' : ''}><span class="troop-count">${siegeBlocked && count > 0 ? 'Locked' : `x${count}`}</span>${action.startsWith('troop:') && hotkey ? `<kbd class="troop-key">${hotkey.toUpperCase()}</kbd>` : ''}<img src="${image}" alt="" draggable="false">${flying}<span class="troop-level${levelCls}"${bonus > 0 ? ' title="Power Potion"' : ''}><span class="level-star">★ </span>${level}</span><span class="troop-name">${TROOPS[k].name}</span></button>`;
  }
  private spellCard(k: SpellKind, count: number, action: string, selected = false) {
    const recordedLevel = this.model.spellLevel(k);
    const level = this.model.battle ? recordedLevel : this.model.armySpellLevel(k);
    const boosted = level > recordedLevel;
    const isMax = level >= SPELL_LEVELS[k].length;
    const levelCls = boosted ? ' boosted' : isMax ? ' maxed' : '';
    const levelHint = boosted ? `aria-description="Level ${level} with Power Potion"` : '';
    return `<button class="troop-card spell-card ${selected ? 'selected' : ''} ${count === 0 ? 'empty' : ''}" data-action="${action}" aria-label="${SPELLS[k].name}, ${count} available" ${levelHint} ${action.startsWith('spell') && count === 0 ? 'disabled' : ''}><span class="troop-count">x${count}</span>${action.startsWith('spell:') && SPELL_HOTKEYS[SPELL_ORDER.indexOf(k)] ? `<kbd class="troop-key">${SPELL_HOTKEYS[SPELL_ORDER.indexOf(k)]}</kbd>` : ''}<img src="${hudAsset(k)}" alt="" draggable="false"><span class="troop-level${levelCls}"${boosted ? ' title="Power Potion"' : ''}><span class="level-star">★ </span>${level}</span><span class="troop-name">${SPELLS[k].name.replace(' Spell', '')}</span></button>`;
  }

  private siegeHasCargo(id: number) {
    const cargo = this.model.battle?.siegeCargo;
    return cargo?.carrierId === id && !cargo.released;
  }
  private siegeReleaseCard(unit: NonNullable<GameModel['deployedSiege']>) {
    const name = TROOPS[unit.kind].name,
      level = unit.level ?? this.model.troopLevel(unit.kind as TroopKind);
    const loaded = this.siegeHasCargo(unit.id);
    const label = loaded ? 'Release cargo' : 'End siege';
    const title = loaded
      ? `Destroy ${name} now and deploy its cargo.`
      : `Destroy ${name} now. Already released troops and shots remain active.`;
    return `<button class="troop-card siege-release-card" data-action="siege-end" data-siege-kind="${unit.kind}" aria-label="End ${name}${loaded ? ' and release cargo' : ''}" title="${title}"><span class="troop-count">${icon('Bomb', 14)}</span><img src="${hudAsset(unit.kind)}" alt="" draggable="false"><span class="troop-level"><span class="level-star">★ </span>${level}</span><span class="hero-health"><i style="width:${pct((unit.hp / unit.maxHp) * 100)}"></i></span><span class="troop-name">${label}</span></button>`;
  }
  /** Town Hall 18: Guardian choice and upgrades. */
  /** The Crafting Station card opens its panel. */
  private craftingButton(b: Building) {
    if (b.kind !== 'craftingstation') return '';
    return button(
      `crafting:${b.id}`,
      `<span>${icon('Hammer', 19)} ${b.crafted ? craftedName(b.crafted) : 'Choose a defense'}</span><small>Crafting</small>`,
      'game-btn orange',
    );
  }
  /** Crafting Station id the open panel belongs to. */
  private craftingStation: number | null = null;
  /** Each Crafted Defense with its three modules, the one on the platform first. */
  private crafting() {
    const m = this.model;
    const b = m.state.buildings.find((v) => v.id === this.craftingStation);
    if (!b || b.kind !== 'craftingstation')
      return '<div class="modal-body"><p>This Crafting Station is gone.</p></div>';
    const busy = !!b.upgradeEnd;
    const job = b.moduleUpgrade;
    const cards = CRAFTED_KINDS.map((kind) => {
      const levels = b.craftedModules?.[kind] ?? [1, 1, 1];
      const on = b.crafted === kind;
      const modules = craftedModules(kind)
        .map((mod, i) => {
          const next = moduleUpgrade(kind, i, levels[i]);
          const running = job?.kind === kind && job.module === i;
          const action = running
            ? `<span class="crafted-state">${icon('Clock3', 15)} <span data-crafting-timer>${time((b.upgradeEnd! - m.clock) / 1000)}</span></span>`
            : !next
              ? '<span class="crafted-state">Max</span>'
              : next.townHall > m.townhallLevel
                ? `<span class="crafted-state">Town Hall ${next.townHall}</span>`
                : button(
                    `craft-module:${kind}-${i}`,
                    `<span>${resource(next.resource)} ${n(next.cost)}</span><small>${time(next.seconds)}</small>`,
                    'game-btn green',
                    `aria-label="Upgrade ${craftedName(kind)} ${mod.name} to level ${next.level}" ${busy || m.busy >= m.builders || m.state[next.resource] < next.cost ? 'disabled' : ''}`,
                  );
          return `<li class="crafted-module"><span><b>${mod.name}</b><small>Level ${levels[i]} / ${MODULE_MAX_LEVEL} · ${this.craftedValue(kind, i, levels[i])}</small></span>${action}</li>`;
        })
        .join('');
      return `<article class="crafted-card ${on ? 'on' : ''}"><header><img src="${craftedArt(kind, craftedArtTier(kind, levels))}" alt="" width="72" height="72"><div><h3>${craftedName(kind)}</h3><small>Level ${craftedLevel(levels)} / 30</small></div>${on ? `<span class="crafted-state on">${icon('Check', 16)} On the platform</span>` : button(`craft-choose:${kind}`, 'Place', 'game-btn blue')}</header><ul>${modules}</ul></article>`;
    });
    return `<div class="modal-body crafting-body"><p class="crafting-note">Switching is free and instant; each defense keeps its modules. One module upgrades at a time and needs a free builder.</p>${cards.join('')}</div>`;
  }
  /** "Keep assigned until upgrade is complete" for the next assignment of each helper. */
  private helperRepeat: Record<HelperKind, boolean> = {
    builder: false,
    lab: false,
    alchemist: false,
  };
  /** The Alchemist's chosen conversion; a null amount means as much as she can take. */
  private alchemyFrom: ConvertResource = 'gold';
  private alchemyTo: ConvertResource = 'elixir';
  private alchemyAmount: number | null = null;
  /** The most the Alchemist can take of the chosen resource now. */
  private alchemyMax() {
    const h = this.model.helper('alchemist');
    if (!h) return 0;
    return Math.max(
      0,
      Math.min(
        alchemistCap(h.level, this.alchemyFrom),
        Math.floor(this.model.state[this.alchemyFrom]),
      ),
    );
  }
  private alchemyTake() {
    const max = this.alchemyMax();
    return Math.min(max, this.alchemyAmount ?? max);
  }
  /** Conversion preview text: what goes in, what comes out, and whether storage overflows. */
  private alchemyPreview() {
    const m = this.model;
    const h = m.helper('alchemist')!;
    const take = this.alchemyTake();
    const out = alchemistOutput(h.level, this.alchemyFrom, this.alchemyTo, take);
    const room = Math.max(0, Math.floor(m.resourceCap(this.alchemyTo) - m.state[this.alchemyTo]));
    return { take, out, lost: out > room };
  }
  /** The Alchemist's controls: source, target, amount and the client's warnings. */
  private alchemy() {
    const name = (r: ConvertResource) =>
      r === 'dark' ? 'Dark Elixir' : r === 'gold' ? 'Gold' : 'Elixir';
    const choice = (verb: string, r: ConvertResource, on: boolean, disabled = false) =>
      button(
        `${verb}:${r}`,
        `${resource(r)} ${name(r)}`,
        `alchemy-choice ${on ? 'on' : ''}`,
        `aria-pressed="${on}" ${disabled ? 'disabled title="Cannot convert to the same resource"' : ''}`,
      );
    const max = this.alchemyMax();
    const { take, out, lost } = this.alchemyPreview();
    return `<small class="helper-heading">Choose a resource to convert:</small><div class="alchemy-row">${CONVERT_RESOURCES.map((r) => choice('alchemy-from', r, r === this.alchemyFrom)).join('')}</div><small class="helper-heading">Convert ${name(this.alchemyFrom)} to:</small><div class="alchemy-row">${CONVERT_RESOURCES.map((r) => choice('alchemy-to', r, r === this.alchemyTo, r === this.alchemyFrom)).join('')}</div><input id="alchemy-amount" class="alchemy-amount" type="range" min="0" max="${max}" step="1" value="${take}" aria-label="Amount of ${name(this.alchemyFrom)} to convert" ${max ? '' : 'disabled'}><p class="alchemy-preview">${resource(this.alchemyFrom)} <b data-alchemy-in>${n(take)}</b> ${icon('ArrowRight', 15)} ${resource(this.alchemyTo)} <b data-alchemy-out>${n(out)}</b></p><p class="alchemy-warn" data-alchemy-warn ${lost ? '' : 'hidden'}>Your storage is almost full and some of the resources will be lost.</p>${button('alchemy-convert', 'Convert', 'game-btn green alchemy-convert', take > 0 ? '' : 'disabled')}`;
  }
  /** Each helper with the client's status line, its stats and the jobs it can take. */
  private helpers() {
    const m = this.model;
    if (!m.helperHut) return '<div class="modal-body"><p>Build the Helper Hut first.</p></div>';
    const cards = HELPER_KINDS.map((kind) => {
      const h = m.helper(kind);
      const row = h ? helperLevel(kind, h.level)! : helperLevel(kind, 1)!;
      const next = m.helperNext(kind);
      const working = helperWorking(kind, h);
      const ready = helperReady(h, m.clock);
      const jobs = m.helperJobs(kind);
      const status = !h
        ? `${icon('LockKeyhole', 15)} Locked`
        : working
          ? `${icon('Hammer', 15)} Time left: <b data-helper-timer="${kind}">${time((helperWorkEnd(kind, h)! - m.clock) / 1000)}</b>`
          : ready
            ? `${icon('Check', 15)} Ready to work!`
            : `${icon('Clock3', 15)} Available in: <b data-helper-timer="${kind}">${time((h.readyAt! - m.clock) / 1000)}</b>`;
      const current =
        h?.job && jobs.find((j) => helperJobId(j.target) === helperJobId(h.job!.target));
      const job = h?.job
        ? `<p class="helper-job">${working ? 'Working on' : 'Returns to'} <b>${current?.name ?? 'an upgrade'}</b>${h.job.repeat ? ' every day until it completes.' : '.'}</p>${h.job.repeat ? button(`helper-stop:${kind}`, 'Stop recurrence', 'game-btn stone') : ''}`
        : '';
      const list =
        h && ready && !h.job
          ? jobs.length
            ? `<small class="helper-heading">${kind === 'lab' ? 'Ongoing research:' : 'Ongoing upgrades:'}</small><ul class="helper-jobs">${jobs
                .map(
                  (j) =>
                    `<li><span><b>${j.name}</b><small><span data-helper-job="${kind}.${helperJobId(j.target)}">${time((j.end - m.clock) / 1000)}</span> left · saves ${time(Math.min(row.multiplier * row.seconds, ((j.end - m.clock) / 1000) * (row.multiplier / (1 + row.multiplier))))}</small></span>${button(`helper-assign:${kind}.${helperJobId(j.target)}`, 'Assign', 'game-btn green', `aria-label="Assign the ${helperName(kind)} to ${j.name}"`)}</li>`,
                )
                .join(
                  '',
                )}</ul>${button(`helper-repeat:${kind}`, `${icon(this.helperRepeat[kind] ? 'Check' : 'Circle', 16)} Keep assigned until upgrade is complete`, `helper-repeat ${this.helperRepeat[kind] ? 'on' : ''}`, `aria-pressed="${this.helperRepeat[kind]}"`)}`
            : `<p class="helper-job">${kind === 'lab' ? 'Start a Laboratory research upgrade to assign the Lab Assistant.' : 'Start a Builder upgrade to assign the Builder’s Apprentice.'}</p>`
          : '';
      const blocker = next ? m.helperBlocker(kind) : undefined;
      const buy = next
        ? button(
            `helper-buy:${kind}`,
            `<span>${h ? `Upgrade to level ${next.level}` : 'Unlock'}</span><small>${next.cost ? `${gem} ${n(next.cost)}` : 'Free'}</small>`,
            'game-btn green helper-buy',
            `${blocker ? 'disabled' : ''}`,
          ) + (blocker ? `<small class="helper-gate">${blocker}</small>` : '')
        : '<small class="helper-gate">Maximum level</small>';
      const stats =
        kind === 'alchemist'
          ? `<div><dt>Resource Conversion Max</dt><dd>${resource('gold')} ${short(alchemistCap(row.level, 'gold'))} ${resource('dark')} ${short(alchemistCap(row.level, 'dark'))}</dd></div><div><dt>Conversion bonus</dt><dd>+${row.ratePercent! - 100}%</dd></div><div><dt>Cooldown</dt><dd>${time(HELPER_COOLDOWN_SECONDS)}</dd></div>`
          : `<div><dt>Working time</dt><dd>${time(row.seconds)}</dd></div><div><dt>Cooldown</dt><dd>${time(HELPER_COOLDOWN_SECONDS)}</dd></div><div><dt>Working speed</dt><dd>×${row.multiplier}</dd></div>${h?.saved ? `<div><dt>Total saved time</dt><dd>${time(h.saved)}</dd></div>` : ''}`;
      const body = kind === 'alchemist' ? (h && ready ? this.alchemy() : '') : `${job}${list}`;
      return `<article class="helper-card ${!h ? 'locked' : working ? 'working' : ready ? 'ready' : 'resting'}"><header><span class="helper-glyph">${icon(kind === 'lab' ? 'FlaskConical' : kind === 'alchemist' ? 'Sparkles' : 'Hammer', 30)}</span><div><h3>${helperName(kind)}</h3><small>${h ? `Level ${h.level} / ${helperMaxLevel(kind)}` : `Town Hall ${row.townHall}`}</small></div><span class="helper-status">${status}</span></header><p class="helper-info">${helperInfo(kind)}</p><dl class="helper-stats">${stats}</dl>${body}<footer>${buy}</footer></article>`;
    });
    return `<div class="modal-body helpers-body">${cards.join('')}<p class="crafting-note">Helpers work once a day, then rest. Levels, speeds, conversion rates and gem costs are the pinned client’s.</p></div>`;
  }
  private craftedValue(kind: CraftedKind, module: number, level: number) {
    const levels: ModuleLevels = [1, 1, 1];
    levels[module] = level;
    const s = craftedStats(kind, levels);
    if (module === 0) return `${n(s.hp)} hitpoints`;
    if (module === 1)
      return `${n(s.damage)} per ${kind === 'candle' ? 'flame' : kind === 'hunter' ? 'card' : 'cake'}`;
    if (kind === 'candle') return `melts at ${s.stageStarts![0]} s and ${s.stageStarts![1]} s`;
    if (kind === 'hunter') return `Poison level ${s.poisonLevel}`;
    return `${n(s.bombDamage!)} bomb damage`;
  }
  private guardianButtons(b: Building) {
    return b.kind === 'townhall' && b.level >= 18
      ? button('guardians', '<span>Guardians</span>', 'cannon-command hall-guardians') : '';
  }
  private pendingMerge?: { result: MergedKind; anchor: number; inputs: number[] };
  private cancelMergePreview() {
    const pending = this.pendingMerge;
    this.pendingMerge = undefined;
    this.closePanel();
    if (!pending) return;
    const anchor = this.model.state.buildings.find(({ id }) => id === pending.anchor);
    if (!anchor) return;
    this.model.selected = anchor.id;
    this.render();
    this.contextEl
      .querySelector<HTMLElement>(`[data-action="merge:${pending.result}.${anchor.id}"]`)
      ?.focus({ preventScroll: true });
  }
  private mergePreview() {
    const pending = this.pendingMerge;
    if (!pending) return '';
    const m = this.model;
    const name = BUILDINGS[pending.result].name;
    const { inputs, issue } = m.mergeCandidates(pending.result, pending.anchor, pending.inputs);
    const quote = mergeQuote(pending.result);
    const unavailable = issue ?? (m.busy >= m.builders ? 'All builders are busy.' : '');
    const site = inputs?.[0];
    return `<div class="modal-body confirm-body"><h2>${name}</h2><p>Starting this merge permanently consumes both defenses.${site ? ` The new defense will be built at tile ${site.x}, ${site.y}.` : ''}</p><ul class="merge-components">${(inputs ?? []).map((b) => `<li>${b.id === pending.anchor ? 'Selected' : 'Partner'} · Level ${b.level} ${BUILDINGS[b.kind].name} · Tile ${b.x}, ${b.y}</li>`).join('')}</ul><p class="merge-quote">${resource(quote.resource)} ${n(quote.cost)} · ${time(quote.seconds)} · One builder</p>${unavailable ? `<p role="status">${html(unavailable)}</p>` : ''}<div class="confirm-actions">${button('merge-cancel', 'Cancel', 'game-btn stone')}${button('merge-confirm', 'Start merge', 'game-btn green', unavailable ? 'disabled' : '')}</div></div>`;
  }
  /** Merge and gear-up actions for maxed Cannons, Archer Towers, Mortars and Wizard Towers. */
  private mergeButtons(b: Building) {
    const m = this.model;
    if (b.upgradeEnd || b.constructing) return '';
    let html = '';
    for (const result of MERGED_KINDS) {
      if (!mergeInputs(result).some((input) => input.kind === b.kind)) continue;
      if (m.maxCount(result) === 0) continue;
      const candidate = m.mergeCandidates(result, b.id);
      if (!candidate.inputs?.includes(b)) continue;
      const quote = mergeQuote(result);
      html += button(
        `merge:${result}.${b.id}`,
        `<span>${icon('Layers', 19)} ${BUILDINGS[result].name}</span><small>${resource(quote.resource)} ${n(quote.cost)}</small>`,
        'game-btn blue',
        `aria-label="Merge into ${BUILDINGS[result].name}"`,
      );
    }
    const charge = superchargeQuote(b.kind, b.supercharge ?? 0);
    if (charge && b.level >= BUILDINGS[b.kind].maxLevel && m.townhallLevel >= charge.townhall)
      html += isCollector(b.kind) ? this.buildingCostCommand(b, 'supercharge', 'Upgrade', charge.resource, charge.cost) : button(
        `supercharge:${b.id}`,
        `<span>${icon('Zap', 19)} Supercharge ${charge.charge}</span><small>${resource(charge.resource)} ${n(charge.cost)}</small>`,
        'game-btn blue',
      );
    if (isGearable(b.kind) && !b.geared) {
      const quote = gearUpQuote(b.kind);
      const geared = m.state.buildings.filter(
        (v) => v.kind === b.kind && (v.geared || v.improving === 'gearup'),
      ).length;
      if (quote && b.level >= quote.level && geared < quote.limit)
        html += this.buildingCostCommand(b, 'gear-up', 'Gear Up', quote.resource, quote.cost);
    }
    return html;
  }

  // ------------------------------------------------------- anchored context
  /** A selected decoration: Move, or the client's Stash with its own confirmation. */
  private decorationContext(id: number, kind: string) {
    const d = DECORATIONS[kind];
    if (this.stashConfirm !== id) this.stashConfirm = null;
    const info = this.stashConfirm
      ? `<small>DECORATION</small><h2>${DECORATION_TEXTS.stashTitle}</h2><span>${html(DECORATION_TEXTS.stashText.replace('<item>', d.name))}</span>`
      : `<small>DECORATION</small><h2>${d.name}</h2><span>${d.size}×${d.size} tiles · Purely ornamental</span>`;
    const actions = this.stashConfirm
      ? button('decoration-stash-cancel', 'Cancel', 'game-btn stone') +
        button(
          `decoration-stash-confirm:${id}`,
          `${icon('ShoppingBasket', 18)} ${DECORATION_TEXTS.stash}`,
          'game-btn orange',
        )
      : button(`decoration-move:${id}`, `${icon('Move', 18)} Move`, 'game-btn blue') +
        button(
          `decoration-stash:${id}`,
          `${icon('ShoppingBasket', 18)} ${DECORATION_TEXTS.stash}`,
          'game-btn stone',
        );
    return `<div class="building-context obstacle-context decoration-context" data-anchor="decoration-${id}"><img class="context-art" src="/${d.art.path}" alt=""><div class="context-info">${info}</div><div class="context-actions">${actions}</div><button class="context-close" data-action="cancel" aria-label="Close decoration">${icon('X', 18)}</button></div>`;
  }
  private context() {
    const m = this.model;
    // The card can appear over the finger before the first move on compact screens.
    if (m.battle || m.holdingBuildingForEdit) return '';
    if (m.wallMove) return this.wallMoveContext();
    if (m.placement) {
      if (m.openingPlacementPreview) {
        const cue = openingGameplay.prompts[m.openingTask!];
        return `<div class="placement-banner opening-placement"><img class="placement-guide" src="/assets/hud-native/${cue.character}.webp" alt="" draggable="false"><div class="placement-speech" role="status">${html(cue.text)}</div></div>`;
      }
      const instruction = 'Drop it on a clear green tile';
      return `<div class="placement-banner">${icon('Move', 23)}<div><b>${m.moving ? 'Move' : 'Place'} ${BUILDINGS[m.placement].name}</b><small>${html(instruction)}</small></div><div class="placement-controls">${button('confirm-place', icon('Check', 20), 'square-btn small placement-confirm', 'aria-label="Confirm placement"')}${button('cancel', icon('X', 20), 'square-btn small placement-cancel', 'aria-label="Cancel placement"')}</div></div>`;
    }
    const moving = m.obstacles.find((o) => o.id === m.movingObstacle);
    if (moving)
      return `<div class="placement-banner">${icon('Move', 23)}<div><b>Move ${OBSTACLES[moving.kind].name}</b><small>Drop it on clear ground, the edge included</small></div><div class="placement-controls">${button('confirm-place', icon('Check', 20), 'square-btn small placement-confirm', 'aria-label="Confirm placement"')}${button('cancel', icon('X', 20), 'square-btn small placement-cancel', 'aria-label="Cancel moving"')}</div></div>`;
    if (m.decorationPlacement) {
      const d = DECORATIONS[m.decorationPlacement];
      const note = m.movingDecoration
        ? 'Drop it on clear ground, the edge included'
        : m.stashedDecorations[m.decorationPlacement]
          ? 'From the Shop at no cost · the edge is allowed'
          : `${n(d.cost)} ${d.resource === 'gems' ? 'gems' : d.resource} · the edge is allowed`;
      return `<div class="placement-banner">${icon('Move', 23)}<div><b>${m.movingDecoration ? 'Move' : 'Place'} ${d.name}</b><small>${note}</small></div><div class="placement-controls">${button('confirm-place', icon('Check', 20), 'square-btn small placement-confirm', 'aria-label="Confirm placement"')}${button('cancel', icon('X', 20), 'square-btn small placement-cancel', 'aria-label="Cancel placement"')}</div></div>`;
    }
    const decoration = m.selectedDecoration;
    if (decoration) return this.decorationContext(decoration.id, decoration.kind);
    const b = m.state.buildings.find((v) => v.id === m.selected);
    if (!b) {
      const o = m.selectedObstacle;
      if (!o) return '';
      const d = OBSTACLES[o.kind];
      return `<div class="building-context obstacle-context" data-anchor="${-o.id}"><img class="context-art" src="/${d.art.path}" alt=""><div class="context-info"><small>OBSTACLE</small><h2>${d.name}</h2><span>${d.size}×${d.size} tiles</span></div><div class="context-actions">${o.removeEnd ? button(`obstacle-finish:${o.id}`, `<small data-obstacle-time="${o.id}">${time((o.removeEnd - m.clock) / 1000)}</small><span>Finish ${gem} ${m.finishCost({ upgradeEnd: o.removeEnd } as Building)}</span>`) + button(`obstacle-cancel:${o.id}`, `${icon('X', 18)} Cancel`, 'game-btn stone') : button(`obstacle-remove:${o.id}`, `<span>${icon('Axe', 18)} Remove</span><small>${resource(d.resource)} ${n(d.cost)} · ${d.seconds}s</small>`, `game-btn ${m.state[d.resource] < d.cost ? 'stone' : 'green'}`)}${o.removeEnd ? '' : o.movable ? button(`obstacle-move:${o.id}`, `${icon('Move', 18)} Move`, 'game-btn blue') : m.magicItemCount('shovel-of-obstacles') ? button(`obstacle-shovel:${o.id}`, `${icon('Move', 18)} Shovel`, 'game-btn blue', 'aria-label="Make movable with a Shovel of Obstacles"') : ''}</div><button class="context-close" data-action="cancel" aria-label="Close obstacle">${icon('X', 18)}</button></div>`;
    }
    if (b.locked) {
      const price = buildPrice('clancastle', 0);
      const hall = unlockTownHall('clancastle');
      const gated = m.townhallLevel < hall;
      return `<div class="building-context" data-anchor="${b.id}"><div class="context-info"><h2>Clan Castle</h2><span>Ruined</span></div><div class="context-actions">${button(`rebuild-castle:${b.id}`, `Rebuild <small>${gated ? `Town Hall ${hall}` : resource(price.resource) + ' ' + n(price.cost)}</small>`, `game-btn ${gated ? 'stone' : 'green'}`, gated ? 'disabled' : '')}</div><button class="context-close" data-action="cancel" aria-label="Close">${icon('X', 18)}</button></div>`;
    }
    const rotate =
      b.kind === 'inferno' && !b.constructing
        ? button(
            'inferno-mode',
            `${icon('Target', 21)}<span>${b.infernoMode === 'multi' ? 'Multi-target' : 'Single-target'}</span>`,
            'game-btn blue',
            `aria-label="Switch Inferno Tower to ${b.infernoMode === 'multi' ? 'single' : 'multi'}-target mode"`,
          )
        : b.kind === 'airsweeper' && !b.constructing
          ? button(
              'sweeper-rotate',
              `${icon('RotateCw', 21)}<span>Rotate</span>`,
              'game-btn blue',
              'aria-label="Rotate Air Sweeper 45 degrees" title="Rotate clockwise · R"',
            )
          : b.kind === 'skeletontrap'
            ? button(
                'skeleton-mode',
                `${icon(b.skeletonMode === 'air' ? 'Wind' : 'Swords', 21)}<span>${b.skeletonMode === 'air' ? 'Air' : 'Ground'}</span>`,
                'game-btn blue',
                `aria-label="Switch Skeleton Trap to ${b.skeletonMode === 'air' ? 'ground' : 'air'} mode"`,
              )
            : b.kind === 'xbow' && !b.constructing
              ? button(
                  'xbow-mode',
                  `${icon(b.xbowMode === 'both' ? 'Wind' : 'Swords', 21)}<span>${b.xbowMode === 'both' ? 'Ground & air' : 'Ground'}</span>`,
                  'game-btn blue',
                  `aria-label="Switch X-Bow to ${b.xbowMode === 'both' ? 'ground' : 'ground and air'} mode"`,
                )
              : b.kind === 'spelltower' && !b.constructing
                ? button(
                    'spelltower-mode',
                    `${icon('Sparkles', 21)}<span>${SPELL_TOWER_LABEL[b.spellMode ?? 'rage']}</span>`,
                    'game-btn blue',
                    `aria-label="Change the Spell Tower spell" ${spellTowerModes(b.level).length < 2 ? 'disabled' : ''}`,
                  )
                : b.kind === 'multigeartower' && !b.constructing
                  ? button(
                      'gear-mode',
                      `${icon(b.gearMode === 'fast' ? 'Zap' : 'Target', 21)}<span>${b.gearMode === 'fast' ? 'Fast Attack' : 'Long Range'}</span>`,
                      'game-btn blue',
                      `aria-label="Switch Multi-Gear Tower to ${b.gearMode === 'fast' ? 'Long Range' : 'Fast Attack'} mode"`,
                    )
                  : b.kind === 'firespitter' && !b.constructing
                    ? button(
                        'sweeper-rotate',
                        `${icon('RotateCw', 21)}<span>Rotate</span>`,
                        'game-btn blue',
                        'aria-label="Rotate Firespitter 90 degrees" title="Rotate clockwise · R"',
                      )
                    : '';
    if (m.editing && b.kind !== 'wall')
      return `<div class="building-context compact" data-anchor="${b.id}"><div class="context-info"><h2>${BUILDINGS[b.kind].name}</h2><span>Level ${b.level} <i>·</i> drag to reposition</span></div>${rotate}</div>`;
    if (b.kind === 'wall' && !b.upgradeEnd) return this.wallContext(b);
    const d = BUILDINGS[b.kind];
    const production = producedResource(b.kind);
    const capped = b.level >= d.maxLevel;
    const gated = !capped && b.level >= m.maxLevel(b.kind);
    if (b.kind === 'townhall' && m.state.tutorial) return this.townHallCommands(b, capped);
    if (hasFieldCommands(b.kind)) return this.selectedBuildingCommands(b, capped, gated);
    return `<div class="building-context" data-anchor="${b.id}"><img class="context-art" src="${hudAsset(b.kind, b.level, b.skeletonMode, b.xbowMode, b.infernoMode, b.spellMode ?? b.spellTowerWeapon, b.gearMode)}" alt=""><div class="context-info"><small>${d.category.toUpperCase()}</small><h2>${d.name}</h2><span>Level ${b.level} <i>·</i> ${d.trap ? `${icon('ShieldCheck', 13)} ${b.upgradeEnd ? 'Inactive' : 'Armed'}` : `${icon('Heart', 13)} ${n(b.maxHp)} HP`}</span></div><div class="context-actions">${button('info', `${icon('Info', 21)}<span>Info</span>`, 'game-btn stone')}${button(`move:${b.id}`, `${icon('Move', 21)}<span>Move</span>`, 'game-btn stone')}${rotate}${
      b.upgradeEnd
        ? button(
            `finish:${b.id}`,
            `<small data-upgrade="${b.id}">${time((b.upgradeEnd - m.clock) / 1000)}</small><span>Finish ${gem} <i data-finish="${b.id}">${m.finishCost(b)}</i></span>`,
          )
        : capped
          ? '<span class="max-level">★ Max level</span>'
          : gated
            ? `<span class="max-level locked">${icon('LockKeyhole', 14)} ${requiredTownHall(b.kind, b.level + 1) ? `Town Hall ${requiredTownHall(b.kind, b.level + 1)}` : 'Village tier maximum'}</span>`
            : this.upgradeControl(b)
    }${this.itemButtons(b, capped || gated)}${b.kind === 'blacksmith' ? button('blacksmith', `${icon('Anvil', 20)} Equipment`, 'game-btn blue') : ''}${b.kind === 'clancastle' && !b.constructing && !b.npc ? button('treasury', `${icon('Landmark', 20)} Treasury${TREASURY_RESOURCES.some((k) => m.treasury[k] > 0 && m.treasury[k] >= m.treasuryCapacity[k]) ? '<span class="notification">!</span>' : ''}`, 'game-btn blue') : ''}${b.kind === 'herohall' ? button('heroes', `${icon('ShieldCheck', 20)} Heroes`, 'game-btn blue', 'id="hero-hall-heroes"') : ''}${b.kind === 'herohall' && m.journeyOpen ? button('journey', `${icon('Map', 20)} Journey${m.journeyClaimable.length ? '<span class="notification">!</span>' : ''}`, 'game-btn orange') : ''}${b.kind === 'pethouse' ? button('pets', `${icon('PawPrint', 20)} Pets`, 'game-btn blue') : ''}${b.kind === 'helperhut' ? button('helpers', `${icon('Users', 20)} Helpers${m.helpersIdle ? '<span class="notification">!</span>' : ''}`, 'game-btn blue') : ''}${b.kind === 'townhall' ? button('progression', `${icon('Layers', 20)} Progression`, 'game-btn blue') : ''}${this.mergeButtons(b)}${this.guardianButtons(b)}${this.craftingButton(b)}${b.kind === 'townhall' && !b.upgradeEnd && townHallWeaponUpgrade(b.level, b.weaponLevel ?? 1) ? button(`th-weapon:${b.id}`, `<span>${icon('Zap', 19)} Weapon ${(b.weaponLevel ?? 1) + 1}</span><small>${resource(townHallWeaponUpgrade(b.level, b.weaponLevel ?? 1)!.resource)} ${n(townHallWeaponUpgrade(b.level, b.weaponLevel ?? 1)!.cost)}</small>`, 'game-btn green') : ''}${b.kind === 'barracks' || b.kind === 'camp' || b.kind === 'spellfactory' ? button('army', `${icon('Swords', 20)} Train`, 'game-btn blue') : ''}${production ? button(`collect-building:${b.id}`, `${resource(production)} Collect`, 'game-btn gold') : ''}</div><button class="context-close" data-action="cancel" aria-label="Close building">${icon('X', 18)}</button></div>`;
  }

  private buildingCostCommand(b: Building, action: 'upgrade' | 'gear-up' | 'supercharge' | 'th-weapon', label: string, currency: Resource, cost: number) {
    const short = this.model.state[currency] < cost;
    return button(`${action}:${b.id}`,
      `<small class="cannon-price${short ? ' short' : ''}">${homeAmount(cost)}<img src="/assets/hud-native/shop-${currency}.webp" alt=""></small><span>${label}</span>`,
      `cannon-command cannon-command-${action}`, `aria-label="${action === 'supercharge' ? 'Supercharge' : label} ${BUILDINGS[b.kind].name}, ${n(cost)} ${currency}"`);
  }
  private weaponModeCommand(b: Building) {
    if (!b.geared || b.upgradeEnd || b.constructing || !isGearable(b.kind) ||
        b.level < gearUpQuote(b.kind)!.level) return '';
    const archer = b.kind === 'archertower';
    const alternate = usesGearedWeapon(b);
    const active = archer ? (alternate ? 'fast' : 'long') : (alternate ? 'burst' : 'normal');
    const next = archer ? (alternate ? 'long' : 'fast') : (alternate ? 'normal' : 'burst');
    const labels = { long: 'Long Range', fast: 'Fast Attack', normal: 'Normal', burst: 'Burst' };
    return button(`${archer ? 'archer-tower' : b.kind}-mode:${b.id},${next}`, '', `cannon-command cannon-command-mode mode-${active}`,
      `aria-label="${labels[active]} mode. Switch to ${labels[next]}"`);
  }
  private townHallCommands(b: Building, capped: boolean) {
    const m = this.model, labels = hallCommands.labels;
    const weapon = !b.upgradeEnd && townHallWeaponUpgrade(b.level, b.weaponLevel ?? 1);
    const upgrade = !capped ? this.buildingCostCommand(b, 'upgrade', 'Upgrade', 'gold', m.upgradeCost(b)) : '';
    const extra = weapon ? this.buildingCostCommand(b, 'th-weapon', labels.weapon, weapon.resource, weapon.cost) : '';
    const hammers = m.magicItemCount('hammer-of-building');
    const hammer = weapon && hammers ? button(`th-weapon-hammer:${b.id}`,
      `<small class="job-price">${hammers}</small><img class="job-item" src="/${MAGIC_ITEMS['hammer-of-building'].icon!.path}" alt=""><span>${html(labels.weapon)}</span>`,
      'cannon-command hall-weapon-hammer', 'aria-label="Upgrade Inferno Artillery with a Hammer of Building"') : '';
    const commands = [
      button('info', '<span>Info</span>', 'cannon-command cannon-command-info'),
      b.upgradeEnd ? this.fieldJobCommands(b) : upgrade + extra + hammer,
      this.guardianButtons(b),
      button('magic-items', `<span>${html(labels.items)}</span>`, 'cannon-command hall-items'),
      button('scenery', `<span>${html(labels.scenery)}</span>`, 'cannon-command hall-scenery'),
      button('progression', `<span>${html(labels.journey)}</span>`, 'cannon-command hall-journey'),
    ];
    return `<section class="building-context command-menu hall-context" aria-label="Selected Town Hall">
      <div class="cannon-title"><h2>Town Hall</h2> <span>(Level ${b.level})</span></div>
      <div class="cannon-commands">${commands.join('')}</div>
      <details class="cannon-utilities"><summary aria-label="More Town Hall actions">•••</summary><div>
        ${capped ? '<small class="max-level">Max level</small>' : ''}
        ${!b.upgradeEnd ? this.itemButtons(b, capped, false) : ''}
        ${button(`move:${b.id}`, 'Move', 'game-btn stone')}${button('cancel', 'Close', 'game-btn stone', 'aria-label="Close building"')}
      </div></details></section>`;
  }
  private selectedBuildingCommands(b: Building, capped: boolean, gated: boolean) {
    const m = this.model, d = BUILDINGS[b.kind];
    const switchMode = this.weaponModeCommand(b);
    const gate = requiredTownHall(b.kind, b.level + 1);
    const laboratory = b.kind === 'laboratory';
    const research = laboratory ? button('research', `<span>${laboratoryMenu.research}</span>`, 'cannon-command laboratory-research') : '';
    const upgrade = capped || (gated && !laboratory) ? '' : this.buildingCostCommand(b, 'upgrade', 'Upgrade', d.resource, m.upgradeCost(b));
    const currency = producedResource(b.kind);
    let boosts = '', collect = '';
    if (currency && isCollector(b.kind) && !b.upgradeEnd) {
      const labels = producerBoost.labels;
      const end = m.producerBoostEnd(b);
      if (end > m.clock)
        boosts += `<div class="cannon-command producer-time-left"><small>${html(labels.left)}</small><b data-boost-end="${end}"></b></div>`;
      for (const all of [false, true]) {
        const offer = m.producerBoostQuote(b.id, all);
        if (!offer || (all && offer.targets.length < 2)) continue;
        const label = all ? labels.all : labels.single;
        const action = all ? 'producer-boost-all' : 'producer-boost';
        boosts += button(`${action}:${b.id}`, `<small class="producer-boost-price${m.state.gems < offer.cost ? ' short' : ''}">${offer.cost}</small><b class="producer-duration">${producerBoost.minutes / 1440}d</b><span>${html(label)}</span>`,
          `cannon-command ${action}`, `aria-label="${label}, ${offer.cost} gems"`);
      }
      collect = button(`collect-building:${b.id}`, `<span>${html(labels.collect)}</span>`, `cannon-command producer-collect-${currency}`);
    }
    const marks = b.supercharge && currency ? `<div class="producer-charge-marks" aria-label="Supercharge ${b.supercharge} of ${superchargeCount(b.kind)}">${Array.from({ length: superchargeCount(b.kind) }, (_, i) =>
      `<img src="/assets/hud-native/producer-charge-${i < b.supercharge! ? 'on' : 'off'}.webp" alt="">`).join('')}</div>` : '';
    return `<section class="building-context ${laboratory ? 'laboratory-context' : currency ? 'producer-context' : 'cannon-context'}${b.upgradeEnd ? ' field-job-context' : ''}${b.improving === 'gearup' ? ' gear-job-context' : ''} command-menu" aria-label="Selected ${d.name}">
      <div class="cannon-title"><h2>${d.name}</h2> <span>(Level ${b.level})</span></div>${marks}
      <div class="cannon-commands">${b.improving === 'gearup' ? '' : button('info', '<span>Info</span>', 'cannon-command cannon-command-info')}${b.upgradeEnd ? this.fieldJobCommands(b) : boosts + upgrade + this.itemButtons(b, capped || gated) + this.mergeButtons(b) + switchMode + collect}${research}</div>
      <details class="cannon-utilities"><summary aria-label="More ${d.name} actions">•••</summary><div>
        <img class="context-art" src="${fieldPortrait(b)}" alt="">
        ${capped || gated ? `<small class="max-level">${capped ? 'Max level' : gate ? 'Requires Town Hall ' + gate : 'Village tier maximum'}</small>` : ''}
        ${button(`move:${b.id}`, 'Move', 'game-btn stone')}${button('cancel', 'Close', 'game-btn stone', 'aria-label="Close building"')}
      </div></details></section>`;
  }
  private fieldJobCommands(b: Building) {
    const m = this.model, name = buildingJobName(b), labels = resourceJobs.labels;
    const cancel = m.buildingCancellation(b) ? button(`producer-cancel:${b.id}`, `<span>${labels.cancel}</span>`, 'cannon-command producer-command-cancel', `aria-label="Cancel ${name} upgrade"`) : '';
    const cost = m.finishCost(b);
    const finish = button(`finish:${b.id}`,
      `<small class="job-price" data-finish="${b.id}">${cost}</small><span>${labels.finish}</span>`,
      'cannon-command producer-command-finish', `aria-label="Finish ${name} now with gems"`);
    const book = m.booksFor({ building: b.id })[0];
    const item = book ? button(`producer-book:${b.id}`,
      `<small class="job-price">1</small><img class="job-item" src="/${MAGIC_ITEMS[book].icon!.path}" alt=""><span>${labels.finish}</span>`,
      'cannon-command producer-command-book', `aria-label="Finish with the ${html(MAGIC_ITEMS[book].name)}"`) : '';
    const potion = m.magicItemCount('builder-potion') ? button(`field-potion:${b.id}`,
      `<small class="job-price">1</small><img class="job-item" src="/${MAGIC_ITEMS['builder-potion'].icon!.path}" alt=""><span>${labels.boostBuilders}</span>`,
      'cannon-command producer-command-book builder-potion-command', 'aria-label="Boost Builders with one Builder Potion"') : '';
    return cancel + finish + item + potion;
  }
  /**
   * A building's magic items: a Book for its running upgrade, the Hammer of Building for its next
   * level, and on the Town Hall the inventory itself.
   */
  private itemButtons(b: Building, blocked: boolean, inventory = true) {
    const m = this.model;
    const book = b.upgradeEnd ? m.booksFor({ building: b.id })[0] : undefined;
    const hammer =
      !b.upgradeEnd && !b.constructing && !blocked && m.magicItemCount('hammer-of-building') > 0;
    return `${book ? button(`book-building:${b.id}`, `${icon('BookOpen', 20)}<span>${MAGIC_ITEMS[book].name.replace('Book of ', 'Book: ')}</span>`, 'game-btn blue', `aria-label="Finish with the ${MAGIC_ITEMS[book].name}"`) : ''}${hammer ? button(`hammer-building:${b.id}`, `${icon('Hammer', 20)}<span>Hammer</span>`, 'game-btn blue', `aria-label="Upgrade instantly with the Hammer of Building" ${m.busy >= m.builders ? 'disabled' : ''}`) : ''}${inventory && b.kind === 'townhall' ? button('magic-items', `${icon('Sparkles', 20)}<span>Items</span>`, 'game-btn stone', 'aria-label="Magic items"') : ''}`;
  }
  /**
   * Upgrade with everything that decides it in view: cost, duration and free builders, and the
   * exact blocker when there is one (with a way to the building a Town Hall merge needs).
   */
  private upgradeControl(b: Building) {
    const m = this.model,
      d = BUILDINGS[b.kind];
    const issue = m.upgradeIssue(b);
    const free = m.builders - m.busy;
    const cost = m.upgradeCost(b);
    const short = m.state[d.resource] < cost;
    const facts = `<small class="upgrade-facts"><span class="upgrade-price${short ? ' short' : ''}">${resource(d.resource)} ${n(cost)}</span> <i>·</i> ${icon('Clock3', 12)} ${time(m.upgradeSeconds(b))} <i>·</i> ${icon('Hammer', 12)} ${free}/${m.builders}</small>`;
    const target = issue?.requiredBuilding
      ? m.state.buildings.find((v) => v.kind === issue.requiredBuilding)
      : undefined;
    return `<span class="upgrade-control">${button(
      `upgrade:${b.id}`,
      `<span>${icon('ArrowBigUp', 19)} Upgrade</span>${facts}`,
      `game-btn ${issue ? 'stone' : 'green'}`,
      issue ? `aria-describedby="upgrade-blocker-${b.id}"` : '',
    )}${issue ? `<small class="upgrade-blocker" id="upgrade-blocker-${b.id}" role="note">${icon('Info', 12)} ${html(issue.reason)}${target ? ` ${button(`select-building:${target.id}`, `Show ${BUILDINGS[target.kind].name}`, 'replay-link')}` : ''}</small>` : ''}</span>`;
  }
  private wallMoveContext() {
    const m = this.model,
      move = m.wallMove!;
    const issue = m.wallPlacementIssue;
    return `<section class="wall-move-toolbar" aria-label="Move wall row">
      <div class="wall-move-heading"><b>Move ${move.source.length} walls</b><span>Tap ground or drag the row · R to rotate</span></div>
      <p class="wall-move-status ${issue ? 'blocked' : ''}" role="status">${issue ?? 'Clear ground · Ready to place'}</p>
      <div class="wall-move-actions">${button('cancel', `${icon('X', 18)} Cancel`, 'game-btn stone')}${button('wall-rotate', `${icon('RotateCw', 18)} Rotate`, 'game-btn blue', 'aria-label="Rotate wall row 90 degrees"')}${button('wall-place', `${icon('Check', 18)} Place`, 'game-btn green', issue ? 'disabled' : '')}</div>
    </section>`;
  }
  /** The selected walls' Wall Ring upgrade, when rings are held. */
  private ringButton(walls: readonly Building[]) {
    const m = this.model,
      held = m.magicItemCount('wall-ring');
    if (m.editing || !held) return '';
    const quote = m.wallRingQuote(walls.map((wall) => wall.id));
    if (!quote) return '';
    const { rings } = quote;
    return button(
      walls.length === 1 ? `wall-ring:${walls[0].id}` : 'wall-ring-group',
      `<small class="wall-ring-price">${rings}</small><img class="wall-ring-icon" src="/${MAGIC_ITEMS['wall-ring'].icon!.path}" alt=""><span>Upgrade</span>`,
      'cannon-command wall-ring-command',
      `${held < rings ? 'disabled' : ''} aria-label="Upgrade with ${rings} Wall ${rings === 1 ? 'Ring' : 'Rings'}"`,
    );
  }
  private wallContext(anchor: Building) {
    const m = this.model;
    const walls = m.selectedWalls,
      ids = walls.map((b) => b.id);
    const gold = m.wallUpgradeQuote(ids, 'gold'),
      pink = m.wallUpgradeQuote(ids, 'elixir');
    const low = Math.min(...walls.map((b) => b.level)),
      high = Math.max(...walls.map((b) => b.level));
    const rowAvailable = m.wallAxis
      ? m.selectedWallRow(m.wallAxis === 'x' ? 'y' : 'x').length > 1
      : Math.max(m.selectedWallRow('x').length, m.selectedWallRow('y').length) > 1;
    const labels = wallCommands.labels;
    const wallIcon = `<img class="wall-command-icon" src="${hudAsset('wall', anchor.level)}" alt="">`;
    const adjust = (delta: number) => {
      const add = delta > 0, count = Math.abs(delta);
      return button(`wall-count:${delta}`,
        `${wallIcon}<b class="wall-delta ${add ? 'add' : 'remove'}">${add ? '+' : '-'}${count}</b><span>${add ? labels.add : labels.remove}</span>`,
        'cannon-command wall-quantity-command',
        `${m.canAdjustWallSelection(delta) ? '' : 'disabled'} aria-label="${add ? 'Add' : 'Remove'} ${count} ${count === 1 ? 'wall' : 'walls'}"`);
    };
    const group = walls.length > 1;
    const purchase = (kind: 'gold' | 'elixir', quote: typeof gold) =>
      button(`wall-upgrade:${kind}`,
        `<small class="cannon-price${m.state[kind] < quote.cost ? ' short' : ''}">${homeAmount(quote.cost)}<img src="/assets/hud-native/shop-${kind}.webp" alt=""></small><span>Upgrade</span>`,
        `cannon-command ${group ? 'wall-group-upgrade' : 'cannon-command-upgrade'}`,
        `${quote.issue && !quote.short ? 'disabled' : ''} aria-label="Upgrade ${quote.walls.length} ${quote.walls.length === 1 ? 'wall' : 'walls'} with ${kind}"${quote.issue ? ` title="${html(quote.issue)}"` : ''}`);
    const levelText = low === high ? `Level ${low}` : `Levels ${low}–${high}`;
    const title = `Wall (${levelText})`;
    let actions = '';
    if (m.wallBatch) {
      actions = adjust(-1) + adjust(10) + adjust(1);
    } else if (m.wallAxis) {
      actions = button('wall-rotate', `<span>${labels.rotate}</span>`, 'cannon-command wall-rotate-command', 'aria-label="Rotate selected row"');
    } else {
      actions = button('info', '<span>Info</span>', 'cannon-command cannon-command-info') +
        button('wall-row', `<span>${labels.row}</span>`, 'cannon-command wall-select-command', rowAvailable ? '' : 'disabled');
      if (!m.editing && gold.walls.length)
        actions += button('wall-more', `${wallIcon}<span>${labels.more}</span>`, 'cannon-command wall-more-command');
    }
    if (!m.editing && gold.walls.length)
      actions += purchase('gold', gold) + (low >= 4 ? purchase('elixir', pink) : '') + this.ringButton(walls);
    const note = !gold.walls.length
      ? requiredTownHall('wall', low + 1)
        ? `Requires Town Hall ${requiredTownHall('wall', low + 1)} for the next level.`
        : 'Maximum wall level reached.'
      : m.busy >= m.builders ? 'Gold and Elixir upgrades need a free builder.'
        : gold.skipped ? `${gold.walls.length} of ${walls.length} walls can upgrade.` : '';
    const utilities = m.wallAxis
      ? button('wall-move', 'Move row', 'game-btn blue') +
        (rowAvailable ? button('wall-row', 'Other row', 'game-btn stone') : '')
      : m.wallBatch ? (m.canAdjustWallSelection(-10) ? button('wall-count:-10', 'Remove 10 walls', 'game-btn stone') : '')
        : button(`move:${anchor.id}`, 'Move', 'game-btn stone');
    return `<section class="building-context wall-context command-menu" aria-label="Selected walls">
      <div class="cannon-title"><h2>${group ? labels.title.replace('<building>', title + ' ').replace('<number>', String(walls.length)) : title}</h2></div>
      <div class="cannon-commands">${actions}</div>
      <details class="cannon-utilities"><summary aria-label="More wall actions">•••</summary><div>
        ${note ? `<small class="wall-note">${note}</small>` : ''}${utilities}
        ${m.wallBatch || m.wallAxis ? button('info', 'Info', 'game-btn stone') + button('wall-single', 'Single wall', 'game-btn stone') : ''}
        ${button('cancel', 'Close', 'game-btn stone', 'aria-label="Close wall selection"')}
      </div></details></section>`;
  }

  /** Hero's Journey: progress, the running quest, magic items and the reward track. */
  private journey() {
    const m = this.model,
      j = m.journey,
      points = m.journeyPoints;
    if (!m.journeyOpen)
      return `<div class="modal-body journey-body"><p class="journey-locked">${icon('LockKeyhole', 22)} Hero’s Journey opens at Town Hall ${JOURNEY_TOWN_HALL} with a Hero Hall.</p></div>`;
    const next = JOURNEY_TIERS.find((t) => t.level > points);
    const claimable = new Set(m.journeyClaimable);
    const quest = j.quest;
    const questCard = quest
      ? `<article class="journey-quest"><span class="eyebrow">HERO QUEST</span><h3>${quest.item ? `${nativeItemImage(quest.item, 'journey-icon')} ${nativeItemName(quest.item)}` : `<img class="journey-icon" src="${heroPortrait(quest.hero)}" alt=""> ${HERO_SOURCE[quest.hero]}`}</h3><p>Win <b>${quest.stars} / ${JOURNEY_QUEST_STARS}</b> stars in ladder matches with ${quest.item ? `${HERO_SOURCE[quest.hero]} carrying it` : 'this hero deployed'} · <span data-journey-quest>${time((quest.ends - m.clock) / 1000)}</span> left</p><div class="journey-bar"><i style="transform:${fillScale((quest.stars / JOURNEY_QUEST_STARS) * 100)}"></i></div></article>`
      : '';
    const items = MAGIC_ITEM_KINDS.filter((k) => (m.state.magicItems?.[k] ?? 0) > 0);
    const upgrading = HERO_KINDS.filter((k) => m.heroProgress(k)?.upgradeEnd);
    const inventory = items.length
      ? `<section class="journey-items"><h3>Magic items</h3>${items
          .map(
            (k) =>
              `<div class="journey-item"><b>${n(m.state.magicItems![k]!)}×</b><span><strong>${MAGIC_ITEMS[k].name}</strong><small>${MAGIC_ITEMS[k].description}</small></span>${
                k === 'book-of-heroes'
                  ? upgrading.length
                    ? upgrading
                        .map((h) =>
                          button(
                            `book-of-heroes:${h}`,
                            `Finish ${HERO_SOURCE[h]}`,
                            'game-btn green',
                          ),
                        )
                        .join('')
                    : '<small class="journey-hint">Use it while a hero upgrades.</small>'
                  : ''
              }</div>`,
          )
          .join('')}</section>`
      : '';
    const rows = JOURNEY_TIERS.map((tier, i) => {
      const taken = j.claimed.includes(i),
        reached = tier.level <= points;
      const done = j.completed?.includes(i);
      const state = taken
        ? `<span class="journey-state">${icon('Check', 16)} ${tier.reward.type === 'quest' ? (done ? 'Quest done' : quest?.tier === i ? 'In progress' : 'Quest ended') : 'Claimed'}</span>`
        : claimable.has(i)
          ? button(
              `journey-claim:${i}`,
              tier.reward.type === 'quest' ? 'Start' : 'Claim',
              'game-btn green',
            )
          : reached
            ? '<span class="journey-state">Finish your quest first</span>'
            : `<span class="journey-state locked">${n(tier.level - points)} more</span>`;
      return `<li class="journey-tier ${taken ? 'taken' : reached ? 'reached' : ''}" id="journey-tier-${i}"><b class="journey-level">${tier.level}</b><span class="journey-reward">${this.journeyReward(tier.reward)}</span>${state}</li>`;
    }).join('');
    return `<div class="modal-body journey-body"><header class="journey-progress"><div><b>${n(points)}</b><small>Hero levels</small></div><div class="journey-bar"><i style="transform:${fillScale(next ? (points / next.level) * 100 : 100)}"></i></div><small>${next ? `Next reward at ${n(next.level)}` : 'Track complete'}</small></header>${questCard}${inventory}<ol class="journey-track">${rows}</ol><p class="journey-note">From the Hero’s Journey wiki track. Ladder matches stand in for multiplayer stars.</p></div>`;
  }
  private journeyReward(r: JourneyReward) {
    switch (r.type) {
      case 'elixir':
      case 'dark':
        return `${resource(r.type)} ${n(r.amount)} ${r.type === 'dark' ? 'Dark Elixir' : 'Elixir'}`;
      case 'ore':
        return `${gearImage(r.ore)} ${n(r.amount)} ${ORES[r.ore].name}`;
      case 'item':
        return `${icon('Sparkles', 18)} ${r.count}× ${r.item}`;
      case 'quest': {
        const target = questTarget(JOURNEY_TIERS.findIndex((t) => t.reward === r));
        return `${icon('Swords', 18)} Quest · ${target?.item ? nativeItemName(target.item) : target ? HERO_SOURCE[target.hero] : r.equipment}`;
      }
      case 'equipment':
        return `${icon('Anvil', 18)} ${HERO_SOURCE[r.hero]} Epic item · level ${r.level}`;
      case 'skin':
        return `${icon('Crown', 18)} Majestic ${HERO_SOURCE[r.hero]} skin`;
    }
  }
  // ----------------------------------------------------------------- battle
  private damageStars(earned: number, previous = earned) {
    return paybackArt.score.anchors.map(([x, y], index) => {
      const active = index < earned;
      const awarded = active && index >= previous && !this.model.reducedMotion;
      return `<i class="damage-star${this.model.openingPayback ? ' payback-star' : ''}${active ? ' earned' : ''}${awarded ? ' reveal' : ''}" style="--slot-x:${x}%;--slot-y:${y}%" aria-hidden="true"></i>`;
    }).join('');
  }
  private damageMeter(b: Battle, tag: 'div' | 'span' = 'div') {
    const { width, height, frames, fps } = paybackArt.score;
    const painted = this.starAward.paintedStars;
    return `<${tag} id="battle-stars" class="battle-stars" role="img" aria-label="${starCountLabel(b.stars)}"
      data-stars="${b.stars}" data-painted="${painted}" style="--star-width:${width}%;--star-height:${height}%;--award-time:${(frames - 2) / fps}s">${this.damageStars(painted)}</${tag}>`;
  }
  private raidWallet(keys: readonly CampaignResource[], mode: 'opening' | 'phone' | 'result' = 'opening') {
    const m = this.model, b = m.battle!;
    return keys.map(key => {
      const earned = !b.finished && !b.practice ? campaignAmount(b.loot, key) : 0;
      const value = m.state[key] + earned;
      return `<div class="payback-bank ${key}" aria-label="${key}">${mode === 'result' ? `<small>Max: ${homeAmount(m.resourceCap(key))}</small>` : ''}<i aria-hidden="true" style="${walletMeterStyle(value, m.resourceCap(key))}"></i><b data-resource="${key}" data-raid-balance="${mode}">${mode === 'opening' ? n(value) : homeAmount(value)}</b><img src="/assets/hud-native/${key}.webp" alt=""></div>`;
    }).join('');
  }
  private paybackHUD() {
    const m = this.model, b = m.battle!;
    const slots = Array.from({ length: 10 }, () => '<i class="payback-slot" aria-hidden="true"></i>').join('');
    return `<section class="payback-hud" aria-label="Payback">
      <div class="payback-wallet">${this.raidWallet(['gold', 'elixir'])}</div>
      ${b.started ? '' : `<p class="payback-hint" role="status">${html(paybackArt.hint)}</p>`}
      <details class="payback-score"><summary aria-label="Overall Damage and battle options"><span>${html(paybackArt.damageLabel)}</span>
        ${this.damageMeter(b, 'span')}
        <b id="destruction-value">${b.destruction}%</b></summary>
        <div>${button(b.started ? 'surrender' : 'home', b.started ? battleExitLabel(b) : 'Return home', 'game-btn red raid-exit-label')}</div></details>
      <div class="payback-tray deploy-tray"><div class="army-tray">
        <button class="troop-card payback-wizard ${b.remaining.wizard ? 'selected' : 'empty'}" data-action="troop:wizard" aria-label="${this.troopCardLabel('wizard', b.remaining.wizard, false)}"${b.remaining.wizard ? '' : ' disabled'}>
        <img src="/assets/payback/wizard.webp" alt="" draggable="false"><span class="troop-count">x${b.remaining.wizard}</span><span class="payback-level">${m.troopDisplayLevel('wizard')}</span></button>${slots}
      </div></div></section>`;
  }
  private practiceSides() {
    const side = (role: string, name: string, sideClass: string) =>
      `<section class="practice-side ${sideClass}" aria-label="${html(role)}"><span>${html(role)}</span><h2>${html(name)}</h2></section>`;
    return side(raidResultText.defender, 'Your village', 'practice-defender') +
      side(raidResultText.attacker, this.model.state.chiefName || 'Your army', 'practice-attacker');
  }
  private battleHUD() {
    if (this.model.openingPayback) return this.paybackHUD();
    if (this.model.openingDefense)
      return '<section class="native-opening-defense" aria-label="Goblin raid" role="region"><span>Goblins attacking…</span></section>';
    if (this.model.replay?.complete && !this.model.replay.seeking && !this.model.goblinRaid && this.model.battle?.result)
      return `<div class="completed-replay">${this.completedReplayScore()}${this.replayControls()}</div>`;
    if (this.model.replay && !this.model.goblinRaid) return this.activeReplayHUD();
    const m = this.model,
      b = m.battle!,
      v = b.practice
        ? {
            name: 'Your village',
            gold: 0,
            elixir: 0,
          }
        : { ...campaignStage(b.index, b.catalog), ...b.availableLoot };
    const lootKeys = campaignResourceKeys(v);
    if (b.nativeSplitRecall && typeof Image !== 'undefined')
      for (const asset of Object.values(RECALL_CARD_ART)) {
        if (this.recallCardImages.has(asset)) continue;
        const image = new Image();
        this.recallCardImages.set(asset, image);
        image.onerror = () => this.recallCardImages.delete(asset);
        image.decoding = 'async';
        image.src = asset;
      }
    const lootLeft = (k: CampaignResource) =>
      Math.max(0, campaignAmount(v, k) - (b.lootTaken?.[k] ?? 0));
    const limitedStorage =
      !b.practice &&
      !m.replay &&
      lootKeys.some((k) => (b.lootRoom?.[k] ?? campaignAmount(v, k)) < campaignAmount(v, k));
    const goblin = this.showGoblinFieldHud();
    const campaignField = goblin || b.fixedArmy;
    const lootBar = (k: CampaignResource) => {
      const emblem = campaignField ? `<img class="goblin-loot-icon" src="/assets/hud-native/${k}.webp" alt="">` : resource(k);
      return `<div class="loot-row ${k}" aria-label="${k === 'dark' ? 'Dark Elixir' : k} remaining">${emblem}<div class="loot-track"><i data-lootbar="${k}" style="transform:${fillScale((lootLeft(k) / Math.max(1, campaignAmount(v, k))) * 100)}"></i></div><b data-loot="${k}">${n(lootLeft(k))}</b></div>`;
    };
    const milestones = battleStarMilestones(b);
    const prepPct = !b.started && timedBattle(b) ? (b.prep / PREP_SECONDS) * 100 : 0;
    const bank: CampaignResource[] = ['gold', 'elixir'];
    if (m.townhallLevel >= 7 || m.state.dark > 0) bank.push('dark');
    const opponent = `${m.replay ? '' : `<div class="raid-wallet" aria-label="Village resources">${this.raidWallet(bank, 'phone')}</div>`}<div class="battle-enemy${campaignField ? ' campaign-field' : ''}${goblin ? ' goblin-field' : b.fixedArmy ? ' training-field' : ''}"><span class="eyebrow">${m.goblinRaid ? 'GOBLIN RAID' : b.ladder ? 'LADDER MATCH' : b.regularMatch ? 'BATTLE' : 'ENEMY VILLAGE'}</span><h2>${v.name}</h2>${m.goblinRaid ? '<small class="practice-note">Goblins are raiding your village!<br>Watch your defenses fight back.</small>' : b.ladder ? `<small class="ladder-stake">${icon('Trophy', 15)} ${n(b.ladder.opponent)} · Win <b>+${b.ladder.win}</b> · Defeat <b>−${b.ladder.loss}</b></small><small class="practice-note">No loot at stake.</small>` : `<small>${b.regularMatch || campaignField ? 'Available Loot:' : 'AVAILABLE LOOT'}</small><div class="loot-bars">${lootKeys.map(lootBar).join('')}</div>${limitedStorage ? '<small class="loot-capacity-note">Loot beyond your storage capacity will be lost.</small>' : ''}`}</div>`;
    const friendly = b.practice && !m.goblinRaid && !m.replay;
    return `${friendly ? this.practiceSides() : opponent}
 <div class="battle-clock ${b.started ? '' : 'prep'}"><span>${battleClockLabel(b)}</span><b id="battle-timer">${battleClockValue(b)}</b>${!m.replay && timedBattle(b) ? `<small class="raid-clock"><span>${b.started ? 'Battle ends in:' : 'Battle starts in:'}</span><b>${raidCountdown(b)}</b></small>` : ''}${!b.started && timedBattle(b) ? `<div id="battle-prep-bar" class="battle-prep-bar" aria-hidden="true"><i id="battle-prep-fill" style="transform:${fillScale(prepPct)}"></i></div>` : ''}</div>
 <div class="destruction"><span>Overall Damage</span>${this.damageMeter(b)}<b id="destruction-value">${b.destruction}%</b><div class="destruction-bar"><i id="destruction-fill" style="transform:${fillScale(b.destruction)}"></i><span class="notch half" style="left:50%"></span><span class="notch full" style="left:100%"></span></div><small class="destruction-milestones"><span class="milestone-chip${milestones.half ? ' earned' : ''}" data-milestone="half">★ 50%</span> <i>·</i> <span class="milestone-chip${milestones.townHall ? ' earned' : ''}" data-milestone="th">★ Town Hall</span> <i>·</i> <span class="milestone-chip${milestones.full ? ' earned' : ''}" data-milestone="full">★ 100%</span></small></div>
 ${b.regularMatch && !m.replay ? '<span class="tactical-summary visually-hidden" role="status" aria-atomic="true"></span>' : ''}
 ${
   m.practiceGuide && !m.replay
     ? this.practiceGuideBanner()
     : !b.started && !m.replay
       ? (() => {
           const target =
             !b.regularMatch && m.selected !== null
               ? m.buildings.find(
                   (sb) => sb.id === m.selected && sb.hp > 0 && m.visibleBuilding(sb),
                 )
               : undefined;
           const heading = target
             ? `${html(target.npc ? NPC_BUILDINGS[target.npc].name : BUILDINGS[target.kind].name)} · Level ${target.level}`
             : 'Scout the base';
           return `<div class="prep-banner${target ? ' scouting-target' : ''}">${icon(target ? 'Target' : 'Timer', 20)}<div><b>${heading}</b><small role="status"></small></div></div>`;
         })()
       : ''
 }
  ${
    m.replay
      ? this.replayControls()
      : (() => {
          const activeDepleted =
            m.troopSelected &&
            !m.activeHero &&
            !m.activeHeroKind &&
            !m.activeSpell &&
            m.troopRemaining(m.activeTroop) <= 0;
          const nextReadyTroop = activeDepleted
            ? TROOP_ORDER.find(
                (k) => b.carriedArmy[k] > 0 && b.remaining[k] > 0 && !this.siegeUnavailable(k),
              )
            : undefined;
          const carried = TROOP_ORDER.filter(k => b.carriedArmy[k] > 0);
          const armedTroop = (k: DeployTroopKind) =>
            m.troopSelected && !m.activeHero && !m.activeHeroKind && !m.activeSpell && m.activeTroop === k;
          const carriedCard = (k: TroopKind) =>
            this.troopCard(k, b.remaining[k], `troop:${k}`, armedTroop(k), nextReadyTroop === k);
          const splitCards = SPLIT_HOG_KINDS.filter(k => b.recalledSplits?.[k] !== undefined)
            .map(k => this.troopCard(k, m.troopRemaining(k), `troop:${k}`, armedTroop(k)));
          const nextLadderBtn =
            !b.started && (b.ladder || b.regularMatch)
              ? button(
                  b.regularMatch ? 'next-regular' : 'next-ladder',
                  `<span>Next</span> <small class="raid-search-price">${b.regularMatch ? m.matchSearchCost : 0}</small>${icon('NextIcon', 18)}`,
                  'game-btn orange next-match-btn',
                  b.regularMatch ? `aria-label="Next opponent for ${m.matchSearchCost} gold"` : 'aria-label="Next ladder opponent"',
                )
              : '';
          const heroBoost = m.canBoostScoutingHeroes
            ? button('scout-hero-boost', `<span class="raid-boost-face"><b>Boost<br>Heroes</b><img src="/${MAGIC_ITEMS['hero-potion'].icon!.path}" alt=""></span>`,
                'scout-hero-boost', 'aria-label="Boost Heroes" aria-haspopup="dialog"')
            : '';
          const speed = button('battle-speed', b.regularMatch ? `<b>${m.battleSpeed}x</b>` : `${icon('FastForward', 20)} <b>${m.battleSpeed}×</b>`,
            `game-btn ${m.battleSpeed > 1 ? 'green' : 'stone'} battle-speed`,
            b.regularMatch
              ? `aria-label="Fast Forward" aria-pressed="${m.battleSpeed === 4}"${m.canFastForwardRegularBattle ? '' : ' hidden'}`
              : `aria-label="Battle speed ${m.battleSpeed}×, tap to change"`);
          const guidedFinish = b.finished && (b.offerUnguidedRetry || this.practiceResultHold?.battle === b);
          const tutorialPlate = guidedFinish ? `<span class="finished-tutorial" aria-hidden="true">${html(PRACTICE_TEXTS.exitTutorial)}</span>` : '';
          return `<div class="battle-bottom${b.fixedArmy && b.finished ? ' training-finished' : ''}${b.regularMatch ? ' regular-battle' : ''}"><button id="battle-exit" class="game-btn red end-battle" data-action="${b.started ? 'surrender' : 'home'}">${tutorialPlate}${icon('Flag', 23)}<span class="raid-exit-label">${b.started ? battleExitLabel(b) : 'Return home'}</span><span class="raid-exit-phone">${battleExitLabel(b)}</span></button>${heroBoost}${nextLadderBtn}${speed}<div class="deploy-tray"><div class="deploy-label${this.showScoutingPlacement() ? ' scouting-placement' : ''}${m.deploymentSelected ? '' : ' waiting'}${m.activeSpell ? ' spell-armed' : ''}">${this.deployHint()}</div><div class="army-tray"><div class="raid-card-group" data-deploy-group="troop">${carried.filter(k => !isSiege(k)).map(carriedCard).join('')}${splitCards.join('')}</div><div class="raid-card-group" data-deploy-group="siege">${carried.filter(isSiege).map(carriedCard).join('')}</div><div class="raid-card-group" data-deploy-group="hero">${this.battleHeroCards()}</div>${
            SPELL_ORDER.some(k => b.carried[k])
              ? `<span class="tray-divider"></span><div class="raid-card-group" data-deploy-group="spell">${SPELL_ORDER.filter(k => b.carried[k])
                  .map(k => this.spellCard(k, b.spells[k], `spell:${k}`, m.activeSpell === k))
                  .join('')}</div>`
              : ''
          }<span class="raid-open-slots" aria-hidden="true">${'<i></i>'.repeat(11)}</span></div></div><div class="battle-tip">${icon('MousePointer2', 19)}<span>Troops <b>1–7, Q, E, Z</b> · Spells <b>8, 9, 0</b> · Heroes <b>H</b><br>Drag the base to move the camera</span></div></div>`;
        })()
  }`;
  }

  /** Local recordings retain the attacker name at settlement. Shared files omit personal names. */
  private replayParticipants() {
    const m = this.model, b = m.battle!, replay = m.replay!;
    const local = replay.recordId !== null;
    const record = local ? m.state.raidLog?.find(row => row.id === replay.recordId) : undefined;
    const village = campaignStage(b.index, b.catalog);
    const defender = b.practice ? (local ? 'Your village' : 'Shared village') : village.name;
    const attacker = local ? (record?.attackerName ?? 'Your army') : 'Shared army';
    const available = b.availableLoot ?? village;
    const keys = b.practice || b.ladder ? [] : campaignResourceKeys(available);
    return { record, defender, attacker, available, keys };
  }

  private replayArmy() {
    const m = this.model, b = m.battle!;
    const card = (category: 'troop' | 'spell' | 'hero', kind: string, name: string, image: string, level: number, boosted = false, pet?: {kind: PetKind; level: number}) =>
      `<span class="replay-stock" role="img" data-replay-stock="${category}" data-kind="${kind}" data-name="${html(name)}"${pet ? ` aria-description="${html(PET_DISPLAY[pet.kind])}, level ${pet.level}"` : ''}>
        <img src="${image}" alt="" draggable="false">${pet ? raidPetBadge(pet) : ''}<b></b><small${category === 'hero' ? ` class="hero-level-badge${boosted ? ' hero-level-boost' : ''}"` : ''}>${level}</small></span>`;
    const troops = TROOP_ORDER.filter(k => b.carriedArmy[k] > 0)
      .map(k => card('troop', k, TROOPS[k].name, hudAsset(k), m.troopDisplayLevel(k)));
    if (b.carriedArmy.superhogrider)
      for (const k of SPLIT_HOG_KINDS)
        troops.push(card('troop', k, TROOPS[k].name, RECALL_CARD_ART[k], m.troopDisplayLevel(k)));
    const heroes = b.nativeHeroes?.length ? b.nativeHeroes : b.hero ? [{ kind: 'king' as const, level: b.hero.level, levelBoosted: undefined, pet: undefined }] : [];
    const roster = heroes.map(h => card('hero', h.kind, HERO_SOURCE[h.kind], heroRosterIcon(h.kind), h.level, h.levelBoosted, h.pet));
    const spells = SPELL_ORDER.filter(k => b.carried[k] > 0)
      .map(k => card('spell', k, SPELLS[k].name, hudAsset(k), m.spellLevel(k)));
    const line = (cards: string[]) => cards.length ? `<div class="replay-stock-line">${cards.join('')}</div>` : '';
    return `<div class="replay-army"><span>${html(raidResultText.troopsAvailable)}</span>
      <div class="replay-roster" id="replay-roster" role="group" aria-label="Remaining army" tabindex="0">${line([...troops, ...roster]) + line(spells) || '<small>No troops</small>'}</div></div>`;
  }

  private updateReplayStock(cards: ReplayStockCard[]) {
    const m = this.model, b = m.battle!;
    for (const { node, kind, name, category, badge: value, level } of cards) {
      let badge: string, state: string, spent: boolean;
      if (category === 'hero') {
        const h = b.nativeHeroes?.find(hero => hero.kind === kind) ?? (kind === 'king' ? b.hero : undefined);
        if (!h) continue;
        const unit = h.unitId === null ? undefined : b.units.find(u => u.id === h.unitId);
        const fallen = h.unitId !== null && (!unit || unit.hp <= 0);
        const reviving = fallen && 'kind' in h && heroRevivalPending(b, h as NativeBattleHero, unit);
        spent = fallen || !!h.abilityUsed;
        state = reviving ? 'Reviving' : fallen ? 'Knocked out' : h.recalledHp !== undefined ? 'Recalled'
          : h.unitId === null ? 'Ready to deploy' : h.abilityUsed ? 'Ability used' : 'Deployed';
        badge = '';
      } else {
        const troop = kind as DeployTroopKind;
        if (isSplitHog(troop)) {
          node.hidden = b.recalledSplits?.[troop] === undefined;
          if (node.hidden) continue;
          setText(level, String(m.troopDisplayLevel(troop)));
        }
        const count = category === 'spell' ? b.spells[kind as SpellKind] : m.troopRemaining(troop);
        spent = count === 0;
        badge = `x${count}`;
        state = `${count} remaining`;
      }
      const label = `${name}, level ${level.textContent}, ${state}`;
      if (node.getAttribute('aria-label') === label && node.classList.contains('spent') === spent) continue;
      setText(value, badge);
      node.setAttribute('aria-label', label);
      node.title = label;
      node.classList.toggle('spent', spent);
    }
  }

  private replayRange() {
    const r = this.model.replay!;
    return `<input id="replay-progress" data-action="replay-position" type="range" aria-label="Replay position" title="Seek replay" aria-valuetext="${clock(r.time)}" min="0" max="${r.duration || 1}" step="any" value="${r.seeking ? r.seekTarget : r.time}" ${!r.duration ? 'disabled' : ''}>`;
  }

  private compactReplayControls() {
    const r = this.model.replay!;
    const play = this.model.replayPlaybackPaused ? 'Play' : 'Pause';
    const speed = r.speed === 0.5 ? '½' : String(r.speed);
    return `<section class="replay-controls replay-transport replay-native-bar" aria-label="Replay playback">
      <div class="replay-status replay-native-status"><strong aria-live="polite">${this.replayStatusText()}</strong><span id="replay-time">${clock(r.time)} / ${clock(r.duration)}</span></div>
      ${button('replay-exit', '<img src="/assets/hud-native/battle-log.webp" alt=""><span>Back to log</span>', 'replay-return', 'aria-label="Back to log"')}
      ${this.replayArmy()}<div class="replay-native-buttons">
        ${button('replay-pause', `<img src="/assets/hud-native/replay-${play.toLowerCase()}.webp" alt="">`, 'replay-native-button', `aria-label="${play}" title="${play}"`)}
        ${button('replay-cycle-speed', `<span>${speed}x</span>`, 'replay-native-button replay-cycle', `aria-label="Replay speed ${speed}×, tap to change" title="Change replay speed"`)}
      </div></section>`;
  }

  private activeReplayHUD() {
    const m = this.model, b = m.battle!, r = m.replay!;
    const { defender, attacker, available, keys } = this.replayParticipants();
    const side = (attacking: boolean) => {
      const role = attacking ? raidResultText.attacker : raidResultText.defender;
      const name = attacking ? attacker : defender;
      const resources = keys.map(key => {
        const amount = attacking ? campaignAmount(b.loot, key)
          : Math.max(0, campaignAmount(available, key) - campaignAmount(b.lootTaken ?? b.loot, key));
        const currency = key === 'dark' ? 'Dark Elixir' : key === 'gold' ? 'Gold' : 'Elixir';
        return `<div class="live-loot"><img src="/assets/hud-native/replay-${key}.webp" alt="${currency}"><b data-${attacking ? 'replay-gain' : 'loot'}="${key}">${n(amount)}</b></div>`;
      }).join('');
      return `<section class="live-side live-${attacking ? 'attacker' : 'defender'}" aria-label="${html(role)}">
        <span>${html(role)}</span><h2>${html(name)}</h2>${resources ? `<h3>${html(attacking ? raidResultText.gained : raidResultText.available)}</h3>${resources}` : ''}</section>`;
    };
    return `<div class="live-replay${this.replayToolsOpen ? ' tools-open' : ' compact'}"><section class="live-replay-field" aria-label="${r.recordId === null ? 'Shared replay' : 'Attack replay'}">
      ${side(false)}${side(true)}
      <div class="replay-countdown"><span>${html(raidResultText.replayTime)}</span><b>${replayCountdown(r.duration, r.time)}</b>${this.replayToolsOpen ? '' : this.replayRange()}</div>
      <div class="live-score"><div class="live-damage"><span>${html(paybackArt.damageLabel)}</span><b id="destruction-value">${b.destruction}%</b>
        ${this.damageMeter(b)}</div>
        ${button('replay-tools', `${html(raidResultText.replay)} <i aria-hidden="true"></i>`, 'replay-tools-toggle', `aria-label="${this.replayToolsOpen ? 'Hide replay tools' : 'Replay tools'}" aria-expanded="${this.replayToolsOpen}" title="Replay tools"`)}</div>
      </section>${this.replayToolsOpen ? this.replayControls() : this.compactReplayControls()}</div>`;
  }

  /** Playback uses the recorded village. Shared files have no owner name or settled trophy ledger. */
  private completedReplayScore() {
    const m = this.model, b = m.battle!, result = b.result!;
    const { record, defender, attacker, available, keys } = this.replayParticipants();
    const credited = record?.result ?? result;
    const receiptRow = (key: CampaignResource, amount: number) => {
      const label = key === 'dark' ? 'Dark Elixir' : key === 'elixir' ? 'Elixir' : 'Gold';
      return `<div class="replay-loot-row" role="group" aria-label="${label}: ${n(amount)}"><img src="/assets/hud-native/replay-${key}.webp" alt=""><b>${n(amount)}</b></div>`;
    };
    const remaining = keys.map(key => receiptRow(key,
      Math.max(0, campaignAmount(available, key) - campaignAmount(b.lootTaken ?? b.loot, key)))).join('');
    const gained = keys.map(key => receiptRow(key, campaignAmount(credited, key))).join('');
    const trophy = (label: string, value: number, signed = false) =>
      `<div class="replay-trophy"><small>${label}</small><div><img src="/assets/hud-native/result-trophy.webp" alt=""><b>${signed && value > 0 ? '+' : ''}${n(value)}</b></div></div>`;
    const side = (isAttacker: boolean, name: string, loot: string, trophies: string) => {
      const role = isAttacker ? raidResultText.attacker : raidResultText.defender;
      return `<section class="replay-side replay-${isAttacker ? 'attacker' : 'defender'}" aria-label="${html(role)}">
        <header><span>${html(role)}</span><h2 title="${html(name)}">${html(name)}</h2></header>
        ${loot ? `<div class="replay-side-loot"><h3>${html(isAttacker ? raidResultText.gained : raidResultText.available)}</h3>${loot}</div>` : ''}${trophies}</section>`;
    };
    const stars = Array.from({ length: 3 }, (_, index) =>
      `<i class="replay-score-star${index < result.stars ? ' earned' : ''}" aria-hidden="true"></i>`).join('');
    return `<section class="replay-result" aria-label="Replay results"><div class="replay-score-stage">
      ${side(false, defender, remaining, b.ladder ? trophy('Opponent trophies', b.ladder.opponent) : '')}
      ${side(true, attacker, gained, b.ladder ? trophy(record ? 'Trophy change' : 'Trophy stake', credited.trophies, true) : '')}
      <div class="replay-score-total"><span>${html(raidResultText.total)}</span><b id="destruction-value">${result.destruction}%</b></div>
      <div class="replay-score-stars${m.reducedMotion ? '' : ' reveal'}" role="img" aria-label="${starCountLabel(result.stars)}">${stars}</div>
      <div class="replay-expended"><h3>${html(raidResultText.used)}</h3>${this.resultArmyStrip('replay')}</div>
    </div></section>`;
  }

  private replayStatusText() {
    const r = this.model.replay!;
    if (this.scene.replayNeedsConnection()) return 'Reconnect to load replay art';
    if (r.seeking) return this.model.replayPlaybackPaused ? 'Seeking…' : 'Seeking… then playing';
    if (r.complete) return 'Replay complete';
    return r.paused ? 'Replay paused' : 'Watching replay';
  }

  private replayControls() {
    const r = this.model.replay!;
    // The opening raid is something to watch, not study: status, speed and the way home.
    if (this.model.goblinRaid)
      return `<section class="replay-controls goblin-raid-controls" aria-label="Goblin raid">
      <div class="replay-status"><strong>${r.complete ? 'The raid is over' : 'Goblins attacking…'}</strong><span id="replay-time">${clock(r.time)} / ${clock(r.duration)}</span></div>
      <div class="replay-buttons"><div class="replay-speeds" role="group" aria-label="Playback speed">${[1, 2, 4].map((speed) => button(`replay-speed:${speed}`, `${speed}×`, `game-btn ${r.speed === speed ? 'green' : 'stone'}`, `aria-pressed="${r.speed === speed}"`)).join('')}</div>${button('replay-exit', `${icon('House', 17)} Back to village`, `game-btn ${r.complete ? 'green' : 'stone'}`)}</div>
    </section>`;
    const playbackAction = this.model.replayPlaybackPaused ? 'Play' : 'Pause';
    const rec = this.model.replayRecording();
    const markers = rec ? replayTimelineMarkers(rec.steps, rec.actions, r.duration) : [];
    const markerMarkup = markers.length
      ? `<div class="replay-markers" aria-hidden="true">${markers.map((mk) => `<i class="replay-marker ${mk.kind}" style="left:${mk.pct.toFixed(1)}%" title="${mk.label} · ${clock(mk.time)}"></i>`).join('')}</div>`
      : '';
    const nextEventBtn = markers.length
      ? button(
          'replay-next-event',
          `${icon('ChevronRight', 17)}<span class="replay-control-label">Next event</span>`,
          'replay-link',
          `${r.seeking ? 'disabled ' : ''}aria-label="Next event" title="Jump to next deployment, spell or ability"`,
        )
      : '';
    return `<section class="replay-controls replay-transport" aria-label="Replay playback">
      <div class="replay-status"><strong aria-live="polite">${this.replayStatusText()}</strong>${r.complete && this.model.battle?.finished ? `<small class="visually-hidden"><span class="battle-clock">${battleClockLabel(this.model.battle)} <b id="battle-timer">${battleClockValue(this.model.battle)}</b></span></small>` : ''}<span id="replay-time">${clock(r.time)} / ${clock(r.duration)}</span></div>
      <div class="replay-track-wrap">${markerMarkup}${this.replayRange()}</div><div class="replay-shortcuts">${button('replay-jump:-10', '−10s', 'replay-link', r.seeking ? 'disabled' : '')}${button('replay-jump:10', '+10s', 'replay-link', r.seeking ? 'disabled' : '')}${nextEventBtn}${button('replay-skip', `${icon('SkipForward', 17)}<span class="replay-control-label">First deployment</span>`, 'replay-link', `${r.seeking ? 'disabled ' : ''}aria-label="First deployment" title="Jump to first deployment"`)}${button('replay-export', `${icon('Download', 17)}<span class="replay-control-label">Export replay</span>`, 'replay-link', 'aria-label="Export replay" title="Export replay"')}</div>
      <div class="replay-buttons">${button('replay-pause', `${icon(playbackAction, 17)}<span class="replay-control-label">${playbackAction}</span>`, 'game-btn blue', `${r.complete ? 'disabled ' : ''}aria-label="${playbackAction}" title="${playbackAction}"`)}${button('replay-restart', `${icon('RotateCcw', 17)}<span class="replay-control-label">Restart</span>`, 'game-btn stone', 'aria-label="Restart" title="Restart replay"')}<div class="replay-speeds" role="group" aria-label="Playback speed">${REPLAY_SPEEDS.map((speed) => button(`replay-speed:${speed}`, `${speed === 0.5 ? '½' : speed}×`, `game-btn ${r.speed === speed ? 'green' : 'stone'}`, `aria-pressed="${r.speed === speed}"`)).join('')}</div>${button('replay-exit', `${icon('ArrowLeft', 17)}<span class="replay-control-label">Back to log</span>`, 'game-btn stone', 'aria-label="Back to log" title="Back to log"')}</div>
    </section>`;
  }
  private showGoblinFieldHud() {
    const m = this.model;
    return !m.goblinRaid && !m.replay && !m.battle?.fixedArmy && !!goblinField(m.battle);
  }
  private showScoutingPlacement() {
    const m = this.model, b = m.battle;
    if (!b || b.started || m.replay || m.practiceGuide || m.openingCampaignRaid ||
      m.activeHero || m.activeHeroKind || m.activeSpell) return false;
    return (this.showGoblinFieldHud() || (!!b.fixedHomeDeployment && m.troopSelected)) &&
      m.troopRemaining(m.activeTroop) > 0 && !this.siegeUnavailable(m.activeTroop);
  }
  private deployHint() {
    const m = this.model,
      b = m.battle!;
    if (m.activeHeroKind) return this.nativeDeploymentHint(m.activeHeroKind);
    if (m.activeHero) return this.kingDeploymentHint();
    if (m.activeSpell === 'revive' && b.nativeReviveTargets)
      return 'Revive · Tap a knocked-out Hero card or the battlefield';
    if (m.activeSpell) return `Tap the battlefield to cast ${SPELLS[m.activeSpell].name}`;
    if (!m.troopSelected) return 'Select a troop, hero or spell';
    if (isSplitHog(m.activeTroop))
      return `${TROOPS[m.activeTroop].name} · ${m.troopRemaining(m.activeTroop) ? 'Recalled · Tap, hold or drag to redeploy' : 'All redeployed'}`;
    const siege = m.deployedSiege;
    if (siege?.kind === m.activeTroop)
      return this.siegeHasCargo(siege.id)
        ? `${TROOPS[siege.kind].name} · Release cargo destroys the machine and deploys its troops`
        : `${TROOPS[siege.kind].name} · End siege destroys this machine`;
    if (this.siegeUnavailable(m.activeTroop))
      return `${TROOPS[m.activeTroop].name} · Only one siege machine per attack`;
    if (b.remaining[m.activeTroop] <= 0)
      return b.carriedArmy[m.activeTroop] > 0
        ? `${TROOPS[m.activeTroop].name} · All deployed`
        : 'Select a troop, hero or spell';
    return `${TROOPS[m.activeTroop].name} · ${TROOPS[m.activeTroop].prefersResources ? 'Resources ×2' : TROOPS[m.activeTroop].wallBreaker ? 'Walls ×40' : TROOPS[m.activeTroop].prefersDefenses ? 'Targets defenses' : TROOPS[m.activeTroop].role.toLowerCase()} · Tap, hold or drag to deploy`;
  }
  private nativeDeploymentHint(kind: HeroKind) {
    const battle = this.model.battle,
      hero = battle?.nativeHeroes?.find((h) => h.kind === kind),
      unit = battle?.units.find((u) => u.id === hero?.unitId);
    const tome = battle && hero ? eternalTomeRemaining(battle, hero, unit) : 0;
    const vial = battle ? rageVialRemaining(battle, unit) : 0;
    const name = HERO_SOURCE[kind];
    const status =
      !battle || !hero || hero.unitId === null
        ? 'Tap outside the red boundary to deploy'
        : heroRevivalPending(battle, hero, unit)
          ? 'Reviving'
          : unit && unit.hp <= 0
            ? 'Defeated · Returns next attack'
            : tome
              ? `Eternal Tome active · ${tome}s`
              : unit && phoenixLifeFraction(unit, battle.elapsed) !== undefined
                ? `Phoenix revival · ${hero.abilityUsed ? 'Ability used' : 'Ability available'}`
                : vial
                  ? 'Rage Vial active'
                  : hero.abilityUsed
                    ? 'Ability used · Fighting'
                    : `Tap ${kind === 'king' ? 'his' : 'its'} card or press H to activate`;
    return `${name} · ${status}`;
  }
  private kingDeploymentHint() {
    const battle = this.model.battle,
      hero = battle?.hero,
      unit = battle?.units.find((u) => u.id === hero?.unitId);
    const status =
      !hero || hero.unitId === null
        ? 'Tap outside the red boundary to deploy'
        : unit && unit.hp <= 0
          ? 'Defeated · Returns next attack'
          : hero.abilityUsed
            ? 'Ability used · Fighting'
            : 'Tap his card or press H to activate';
    return `Barbarian King · ${status}`;
  }
  /** Battle cards: the native roster when present, otherwise the legacy King. */
  private battleHeroCards() {
    const m = this.model;
    if (m.battle?.nativeHeroes?.length) return this.nativeHeroCards();
    return this.heroCard();
  }
  private nativeHeroCards() {
    const m = this.model,
      battle = m.battle!;
    return battle
      .nativeHeroes!.map((hero) => this.nativeHeroCard(hero.kind, this.nativeHeroHotkey(hero.kind)))
      .join('');
  }
  private nativeHeroHotkey(kind: HeroKind) {
    const m = this.model,
      heroes = m.battle?.nativeHeroes ?? [],
      first =
        m.activeSpell === 'revive' && m.battle?.nativeReviveTargets
          ? heroes.find((h) => m.canReviveHero(h.kind))
          : heroes[0];
    return first?.kind === kind;
  }
  private reviveTrayState(kind: HeroKind) {
    const m = this.model;
    if (m.activeSpell !== 'revive' || !m.battle?.nativeReviveTargets) return 'off';
    return m.canReviveHero(kind) ? 'eligible' : 'ineligible';
  }
  private nativeHeroCard(kind: HeroKind, hotkey = false) {
    const m = this.model,
      battle = m.battle!,
      hero = battle.nativeHeroes!.find((h) => h.kind === kind)!;
    const unit = battle.units.find((u) => u.id === hero.unitId);
    const pending = heroRevivalPending(battle, hero, unit);
    const phoenixLife = unit
      ? phoenixLifeFraction(unit, battle.elapsed)
      : hero.phoenix?.pausedRevive
        ? hero.phoenix.pausedRevive / hero.phoenix.reviveDuration!
        : undefined;
    const defeated = !!unit && unit.hp <= 0 && !pending;
    const ready = hero.unitId === null;
    const recalledHp = ready ? hero.recalledHp : undefined;
    const health = unit
      ? unit.hp / unit.maxHp
      : recalledHp !== undefined
        ? recalledHp / heroStatsFor(hero, battle.townhall ?? m.townhallLevel).hp
        : 1;
    const revive = this.reviveTrayState(kind);
    const disabled =
      revive === 'ineligible' ||
      (revive === 'off' && (defeated || (!ready && !!hero.abilityUsed))) ||
      pending ||
      !!m.replay;
    const tome = eternalTomeRemaining(battle, hero, unit);
    const vial = rageVialRemaining(battle, unit);
    const name = HERO_SOURCE[hero.kind];
    const short = name
      .replace('Barbarian ', '')
      .replace('Archer ', '')
      .replace('Grand ', '')
      .replace('Royal ', '')
      .replace('Minion ', '')
      .replace('Dragon ', '');
    const label = revive === 'eligible'
      ? `Revive ${short}`
      : pending
        ? 'Reviving'
        : revive === 'ineligible'
          ? 'Cannot revive'
          : ready
            ? `${recalledHp === undefined ? 'Deploy' : 'Redeploy'} ${short}`
            : defeated
              ? 'Defeated'
              : hero.abilityUsed
                ? phoenixLife !== undefined
                  ? 'Phoenix revival'
                  : tome
                    ? `Tome ${tome}s`
                    : vial
                      ? `Vial ${vial}s`
                      : 'Ability used'
                : 'Activate ability';
    const selected = m.activeHeroKind === hero.kind;
    const vialActive = !!vial && revive === 'off' && phoenixLife === undefined;
    const abilityReady = !ready && !defeated && !pending && !hero.abilityUsed && revive === 'off' && !m.replay;
    const accessibleLabel = tome && revive === 'off'
      ? `Eternal Tome active, ${tome} seconds remaining`
      : vialActive
        ? `Rage Vial active, ${vial} seconds remaining`
        : label;
    const abilityBadge = tome || vialActive
      ? '<span class="hero-ability-pill active" aria-hidden="true">ACTIVE</span>'
      : abilityReady
        ? '<span class="hero-ability-pill ready" aria-hidden="true">⚡ READY</span>'
        : !ready && !defeated && hero.abilityUsed
          ? '<span class="hero-ability-pill spent" aria-hidden="true">USED</span>'
          : '';
    return `<button class="troop-card hero-card${tome ? ' tome-active' : vialActive ? ' vial-active' : ''}${abilityReady ? ' ability-ready' : ''}${defeated ? ' hero-defeated' : ''} ${selected ? 'selected' : ''}" data-hero-state="${hero.kind}:${ready}:${defeated}:${!!hero.abilityUsed}:${selected}${pending ? '|reviving' : ''}${phoenixLife === undefined ? '' : '|phoenix'}|tome:${!!tome}|vial:${!!vial}|revive:${revive}|key:${hotkey}" data-action="hero-select:${hero.kind}" aria-label="${name}, ${accessibleLabel}" aria-description="Level ${hero.level}${hero.levelBoosted ? ' with Hero Potion' : ''}${hero.pet ? `. ${html(PET_DISPLAY[hero.pet.kind])}, level ${hero.pet.level}` : ''}" ${disabled ? 'disabled' : ''}>${hotkey ? '<kbd class="troop-key">H</kbd>' : ''}${abilityBadge}<img src="${heroRosterIcon(hero.kind)}" alt="">${hero.pet ? raidPetBadge(hero.pet) : ''}<span class="troop-level hero-level-badge${hero.levelBoosted ? ' hero-level-boost' : ''}"><span class="level-star">★ </span>${hero.level}</span><span class="hero-health"${ready && recalledHp === undefined ? ' hidden' : ''}><i style="width:${pct((phoenixLife ?? health) * 100)}${phoenixLife === undefined ? '' : ';background:#fff2bf'}"></i></span><span class="troop-name">${label}</span></button>`;
  }
  /** Home village tray: the saved lineup with levels; opens the Hero Hall. */
  private rosterCards() {
    const m = this.model;
    if (!m.heroHall) return '';
    const lineup = m.heroLineup;
    if (!lineup.length) return '';
    return lineup
      .map((kind) => {
        const progress = m.heroProgress(kind);
        if (!progress) return '';
        const upgrading = !!progress.upgradeEnd;
        return `<button class="troop-card hero-card" data-action="heroes" aria-label="${HERO_SOURCE[kind]}, level ${progress.level}${upgrading ? ', upgrading' : ''}"><img src="${heroRosterIcon(kind)}" alt=""><span class="troop-level">★ ${progress.level}</span><span class="troop-name">${HERO_SOURCE[kind].replace('Barbarian ', '').replace('Archer ', '').replace('Grand ', '').replace('Royal ', '').replace('Minion ', '').replace('Dragon ', '')}</span></button>`;
      })
      .join('');
  }
  private heroCard() {
    const m = this.model,
      h = m.battle?.hero;
    if (m.battle) {
      if (!h) return '';
    } else {
      // Home village uses the roster preview instead of a single King card.
      return this.rosterCards();
    }
    const u = m.battle!.units.find((u) => u.id === h!.unitId);
    const defeated = !!u && u.hp <= 0;
    const ready = h!.unitId === null;
    const disabled = defeated || (!ready && h!.abilityUsed);
    const abilityReady = !ready && !defeated && !h!.abilityUsed && !m.replay;
    const label = ready
      ? 'Deploy King'
      : defeated
        ? 'Defeated'
        : h!.abilityUsed
          ? 'Ability used'
          : 'Activate ability';
    const legacyBadge = abilityReady
      ? '<span class="hero-ability-pill ready" aria-hidden="true">⚡ READY</span>'
      : !ready && !defeated && h!.abilityUsed
        ? '<span class="hero-ability-pill spent" aria-hidden="true">USED</span>'
        : '';
    return `<button class="troop-card hero-card${abilityReady ? ' ability-ready' : ''}${defeated ? ' hero-defeated' : ''} ${m.activeHero ? 'selected' : ''}" data-hero-state="${ready}:${defeated}:${h!.abilityUsed}:${m.activeHero}" data-action="hero-select" aria-label="Barbarian King, ${label}" ${disabled ? 'disabled' : ''}><kbd class="troop-key">H</kbd>${legacyBadge}<img src="${heroRosterIcon('king')}" alt=""><span class="troop-level"><span class="level-star">★ </span>${h!.level}</span><span class="hero-health"><i style="width:${u ? pct((u.hp / u.maxHp) * 100) : '100%'}"></i></span><span class="troop-name">${label}</span></button>`;
  }
  /** The client's builder menu: work under way, then suggested and other upgrades. */
  private builderMenu() {
    const m = this.model,
      menu = builderMenu(m);
    const option = (o: BuilderOption) => {
      const d = BUILDINGS[o.kind],
        price = `${o.resource === 'gems' ? gem : resource(o.resource as 'gold')} ${n(o.cost)}`;
      return `<li>${button(
        `builder-option:${o.kind},${o.level}`,
        `<span><b>${html(d.name)}${o.ids.length > 1 ? ` <i>×${o.ids.length}</i>` : ''}</b><small>${o.level ? `Level ${o.level} → ${o.level + 1}` : 'New'}</small></span><em class="${o.affordable ? '' : 'short'}">${price}</em>`,
        'builder-option',
        `aria-label="${html(d.name)}${o.ids.length > 1 ? `, ${o.ids.length} of them` : ''}: ${o.level ? `level ${o.level} to ${o.level + 1}` : 'new'}, ${n(o.cost)} ${o.resource}${o.affordable ? '' : ', not enough'}"`,
      )}</li>`;
    };
    // Read active job deadlines from the model as potions and helpers move them.
    const jobs = menu.jobs.length
      ? `<ul class="builder-list">${menu.jobs
          .map(
            (j) =>
              `<li>${button(
                'guardian' in j ? `guardian-builder-job:${j.guardian}` : 'hero' in j ? `hero-builder-job:${j.hero}` : `select-building:${j.id}`,
                `${icon('Hammer', 18)}<span><b>${html(j.name)}</b><small>${html(j.detail)}</small></span><em ${'guardian' in j ? `data-guardian-timer="${j.guardian}"` : 'hero' in j ? `data-hero-timer="${j.hero}"` : `data-upgrade="${j.id}"`}>${time((j.end - m.clock) / 1000)}</em>`,
                'builder-option working',
              )}</li>`,
          )
          .join('')}</ul>`
      : `<p class="builder-idle">${html(openingForms.idle)}</p>`;
    return `<div class="modal-body builder-menu"><h3>${html(BUILDER_MENU_TEXTS.inProgress)}</h3>${jobs}${menu.suggested.length ? `<h3>${html(BUILDER_MENU_TEXTS.suggested)}</h3><ul class="builder-list">${menu.suggested.map(option).join('')}</ul>` : ''}${menu.other.length ? `<h3>${html(BUILDER_MENU_TEXTS.other)}</h3><ul class="builder-list">${menu.other.map(option).join('')}</ul>` : ''}<footer class="builder-foot">${button('builder-hut', `${icon('Plus', 18)} More builders`, 'game-btn green', 'aria-label="Builder huts in the Shop"')}</footer></div>`;
  }
  private treasureTitle() {
    const p = this.treasureConfirm;
    return p ? GEM_TEXTS.packHeader.replace('<resource>', GEM_TEXTS[p.resource]) : '';
  }
  /** Confirms a Treasure pack, as the client asks before spending the gems. */
  private treasureBody() {
    const m = this.model,
      p = this.treasureConfirm;
    if (!p) return '';
    const pack = m.resourcePack(p.resource, p.share),
      name = GEM_TEXTS[p.resource];
    return `<div class="modal-body confirm-body shortfall-body"><p class="confirm-line">${resource(p.resource)} ${pack.amount ? html(GEM_TEXTS.packText.replace('<count>', n(pack.amount)).replace('<resource>', name)) : html(GEM_TEXTS.packLocked)}</p><p class="gem-balance">You have ${gem} <b>${n(m.state.gems)}</b> gems</p>${pack.issue ? `<p class="ore-insufficient">${html(pack.issue)}</p>` : ''}<div class="confirm-actions">${button('close', html(GEM_TEXTS.cancel), 'game-btn stone')}${button('treasure-buy', `${gem} ${n(pack.gems)}`, 'game-btn green', `${pack.issue ? 'disabled' : ''} aria-label="Buy ${n(pack.amount)} ${name} for ${n(pack.gems)} gems"`)}</div></div>`;
  }
  private shortfallQuote() {
    const offer = this.model.shortfallOffer;
    if (!offer) return null;
    const name = GEM_TEXTS[offer.resource];
    const title = GEM_TEXTS.header.replace('<resource>', name);
    const total = offer.gems + (offer.finishGems ?? 0);
    const question = GEM_TEXTS.text.replace('<count>', n(offer.missing)).replace('<resource>', name);
    if (offer.finishGems === undefined) {
      return { title, text: question, total, label: `Buy ${n(offer.missing)} ${name} for ${n(total)} gems`, expired: false };
    }
    const issue = this.model.shortfall?.recheck?.();
    return { title, total, expired: Boolean(issue),
      text: issue ?? `${question} ${n(offer.gems)} gems for ${name} and ${n(offer.finishGems)} to finish research.`,
      label: `Buy missing ${name} and finish research for ${n(total)} gems` };
  }
  private gemDialog(title: string, text: string, cost: number, action: string, label: string, timerId?: number | 'research', ended = false) {
    const short = this.model.state.gems < cost;
    return `<div class="modal-backdrop opening-form-backdrop"><section class="native-gem-dialog${action === 'shortfall-buy' ? ' shortfall-body' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">${html(title)}</h2><button class="gem-dialog-close" data-action="close" aria-label="Cancel"></button>
      <p class="gem-dialog-text">${html(text)}</p>
      <small class="gem-dialog-status" role="status"${short ? '' : ' hidden'}>${html(GEM_TEXTS.notEnoughGems)}</small>
      <button class="gem-dialog-buy" data-action="${action}" aria-label="${html(label)}"${short || ended ? ' disabled' : ''}>
        <span${timerId === 'research' ? ' data-research-confirm-cost' : timerId === undefined ? '' : ` data-finish="${timerId}"`}>${n(cost)}</span></button></section></div>`;
  }
  /** The Trader's Weekly Deals: the free one, then this week's Gem offers. */
  /** The Clan Castle's Treasury: what it holds against its Town Hall size, and collection. */
  private treasury() {
    const m = this.model,
      held = m.treasury,
      capacity = m.treasuryCapacity;
    const names = { gold: 'Gold', elixir: 'Elixir', dark: 'Dark Elixir' } as const;
    const rows = TREASURY_RESOURCES.filter((k) => capacity[k] > 0)
      .map((k) => {
        const share = Math.min(100, (held[k] / capacity[k]) * 100);
        return `<div class="treasury-row${held[k] >= capacity[k] ? ' full' : ''}" data-treasury="${k}">${resource(k)}<div><b>${names[k]}</b><span class="journey-bar" role="progressbar" aria-label="${names[k]} in the Treasury" aria-valuemin="0" aria-valuemax="${capacity[k]}" aria-valuenow="${held[k]}"><i style="width:${share}%"></i></span></div><small>${n(held[k])} / ${n(capacity[k])}</small></div>`;
      })
      .join('');
    const any = TREASURY_RESOURCES.some((k) => held[k] > 0);
    return `<div class="modal-body treasury-body">${rows}<p class="treasury-note">The Star Bonus is banked here. Collecting moves everything at once; whatever your storages cannot hold stays in the Treasury. Without a clan, its size follows your Town Hall.</p></div><footer class="modal-footer">${button('treasury-collect', `${icon('Download', 16)} Collect`, 'game-btn green', any ? '' : 'disabled')}<span>Town Hall ${m.townhall?.level ?? 1} Treasury</span></footer>`;
  }
  private trader() {
    if (this.panel === 'trader-equipment') return this.traderEquipment();
    const m = this.model;
    const art = (deal: TraderOffer) =>
      'item' in deal.good
        ? `<img src="/${MAGIC_ITEMS[deal.good.item].icon!.path}" alt="" width="54" height="${Math.round((54 * MAGIC_ITEMS[deal.good.item].icon!.height) / MAGIC_ITEMS[deal.good.item].icon!.width)}" loading="lazy">`
        : gearImage(deal.good.ore);
    const name = (deal: TraderOffer) =>
      'item' in deal.good ? MAGIC_ITEMS[deal.good.item].name : ORES[deal.good.ore].name;
    return `<div class="modal-body magic-items-body"><div class="magic-item-grid">${m.traderDeals
      .map((deal) => {
        const issue = m.traderIssue(deal),
          left = deal.quantity - m.traderBought(deal.id);
        return `<article class="magic-item trader-deal" data-deal="${deal.id}">${art(deal)}<div><h3>${deal.amount}× ${name(deal)} <b>${left}/${deal.quantity} left</b></h3><p>${'item' in deal.good ? html(MAGIC_ITEMS[deal.good.item].description) : `Ore for Hero Equipment, kept at the Blacksmith (${n(m.ores[deal.good.ore])} / ${n(m.oreCapacity[deal.good.ore])}).`}</p><div class="magic-item-actions">${button(`trader-buy:${deal.id}`, deal.gems ? `${gem} ${n(deal.gems)}` : 'Free', `game-btn ${issue ? 'stone' : 'green'}`, issue ? 'disabled' : '')}${issue && issue !== 'Not enough gems' ? `<small class="item-note">${issue}</small>` : ''}</div></div></article>`;
      })
      .join(
        '',
      )}</div></div><footer class="modal-footer trader-footer"><div class="trader-wallet">${gem} ${n(m.state.gems)} gems</div>${button('trader-equipment', `${icon('Anvil', 16)} Epic Equipment`, 'game-btn orange')}${button('magic-items', `${icon('Sparkles', 16)} Magic items`, 'game-btn stone')}<span>Raid Medal deals need the Clan Capital</span></footer>`;
  }
  /** Permanent Epic purchases share the Blacksmith command and do not consume weekly deals. */
  private traderEquipment() {
    const m = this.model,
      gear = m.gear,
      heroes = HERO_KINDS.filter((hero) => m.heroProgress(hero));
    if (heroes.length && !heroes.includes(this.inspectedSmithHero))
      this.inspectedSmithHero = heroes[0];
    const hero = this.inspectedSmithHero,
      catalog = heroes.length ? heroItems(hero).filter((slug) => itemRarity(slug) === 'EPIC') : [];
    const cards = catalog.map((slug) => {
      const level = gear.levels[slug],
        owned = level !== undefined,
        issue = owned
          ? 'Owned'
          : !m.blacksmith
            ? 'Build a Blacksmith'
            : m.battle
              ? 'Finish your battle first'
              : m.state.gems < EPIC_ITEM_GEMS
                ? 'Not enough gems'
                : null;
      return `<article class="magic-item trader-epic" data-epic="${slug}">${nativeItemImage(slug)}<div><h3>${nativeItemName(slug)} <b>${owned ? `Level ${level}` : 'Epic'}</b></h3><p>For ${HERO_SOURCE[hero]} · ${owned ? 'Available at your Blacksmith' : 'Permanent level 1 unlock'}</p><div class="magic-item-actions">${button(`epic-buy:${slug}`, owned ? 'Owned' : `${gem} ${n(EPIC_ITEM_GEMS)}`, `game-btn ${issue ? 'stone' : 'green'}`, issue ? 'disabled' : '')}${button(`native-item:${slug}`, 'Details', 'game-btn stone')}${issue && !owned ? `<small class="item-note">${issue}</small>` : ''}</div></div></article>`;
    });
    return `${heroes.length ? this.smithTabs('trader-equipment-hero') : ''}<div class="modal-body trader-equipment-body">${cards.length ? `<div class="magic-item-grid">${cards.join('')}</div>` : `<p class="army-empty">${heroes.length ? 'This hero has no Epic equipment.' : 'Recruit a hero at the Hero Hall to see its Epic equipment.'}</p>`}</div><footer class="modal-footer trader-footer"><div class="trader-wallet">${gem} ${n(m.state.gems)} gems</div>${button('trader', `${icon('ShoppingBasket', 16)} Weekly Deals`, 'game-btn stone')}<span>Buy once. Equip at the Blacksmith.</span></footer>`;
  }
  private heroes() {
    const m = this.model,
      king = m.state.king,
      hall = m.heroHall;
    if (!king || !hall)
      return `<div class="modal-body hero-body"><div class="hero-portrait"><img src="${hudAsset('king')}" alt="Barbarian King"></div><h2>Meet the Barbarian King</h2><p>Build a Hero Hall at Town Hall 4 to unlock your first hero. He fights without army housing and returns at full health for every attack.</p>${button('shop', 'Open the shop', 'game-btn green')}</div>`;
    const slots = nativeHeroSlots(hall.level);
    const lineup = m.heroLineup;
    const ready = new Map(m.heroSetups().map(({ kind, level }) => [kind, level]));
    return `<div class="modal-body hero-body">
      <p class="hero-stats-note">Hero Hall ${hall.level} · ${slots} battle slot${slots === 1 ? '' : 's'} · ${lineup.length} selected · ${ready.size} ready to deploy. Heroes use no army space and return at full health for every attack.</p>
      ${m.boostLeft('heroes') ? `<p class="hero-stats-note potion-level">${icon('Sparkles', 14)} Hero Potion · <b data-boost-end="${m.state.boosts!.heroes!.end}">${time(m.boostLeft('heroes'))}</b> left · heroes and pets fight at their Town Hall maximum.</p>` : ''}
      ${HERO_KINDS.map((kind) => this.heroRosterCard(kind, ready.get(kind))).join('')}
      ${button('practice', 'Practice with this army', 'game-btn blue', m.armyReady ? '' : 'disabled')}
    </div>`;
  }
  private heroSwapTarget(lineup: HeroKind[], incoming: HeroKind) {
    const m = this.model;
    if (lineup.length < m.heroSlotCount) return undefined;
    const unavailable = m.heroProgress(incoming)?.upgradeEnd
      ? undefined
      : lineup.find((hero) => m.heroProgress(hero)?.upgradeEnd);
    return unavailable ?? lineup.at(-1);
  }
  /** One roster entry: unlock gate, native stats, equipment, pet, upgrade and lineup. */
  private heroRosterCard(kind: HeroKind, battleLevel: number | undefined) {
    const m = this.model,
      hall = m.heroHall!,
      name = HERO_SOURCE[kind],
      progress = m.heroProgress(kind);
    if (!m.heroUnlocked(kind)) {
      const th = heroUnlockTownHall(kind),
        hh = heroUnlockHall(kind);
      return `<section class="hero-section" data-hero="${kind}"><article class="hero-overview"><div class="hero-portrait"><img src="${heroPortrait(kind)}" alt="${name}"></div><div><span class="eyebrow">HERO HALL ${hall.level}</span><h2>${name}</h2><p>Locked · Requires Town Hall ${th} and Hero Hall ${hh}</p></div></article></section>`;
    }
    if (!progress)
      return `<section class="hero-section" data-hero="${kind}"><article class="hero-overview"><div class="hero-portrait"><img src="${heroPortrait(kind)}" alt="${name}"></div><div><span class="eyebrow">HERO HALL ${hall.level}</span><h2>${name}</h2><p>Unlocked · Joining your village…</p></div></article></section>`;
    const lineup = m.heroLineup;
    const inLineup = lineup.includes(kind);
    const replace = inLineup ? undefined : this.heroSwapTarget(lineup, kind);
    const gear = m.gear,
      loadout = (gear.loadouts[kind] ?? []).filter((slug) => gear.levels[slug] !== undefined),
      setup = {
        kind,
        level: progress.level,
        items: loadout.slice(0, 2).map((slug) => ({ slug, level: gear.levels[slug] })),
        ...(kind === 'warden' && m.wardenMode === 'air' ? { wardenAir: true as const } : {}),
      };
    const native = heroStatsFor(setup, m.townhallLevel),
      heal = heroAbilityHeal(setup, m.townhallLevel);
    const pets = m.petProgress;
    const pet = pets.assigned[kind];
    const petStatus = pet
      ? `${PET_DISPLAY[pet]}${pets.research?.kind === pet ? ' (unavailable while upgrading)' : ''}`
      : '';
    // The King keeps its original upgrade record; the other five use the native quote.
    const isKing = kind === 'king';
    const max = isKing ? m.heroMaxLevel : m.heroLevelMax(kind);
    const capped = progress.level >= max;
    const quote = isKing ? null : nativeHeroUpgradeQuote(kind, progress.level);
    const required = isKing
      ? heroNextRequirement(progress.level)
      : quote
        ? null
        : (() => {
            const cap = nativeHeroLevelCap(kind, 18, 12);
            return progress.level >= cap ? null : { townhall: 0, hall: 0 };
          })();
    const missing = !required
      ? []
      : [
          ...(required.townhall > m.townhallLevel ? [`Town Hall ${required.townhall}`] : []),
          ...(required.hall > hall.level ? [`Hero Hall ${required.hall}`] : []),
        ];
    // The next level's stats, when there is one, so an upgrade shows what it buys.
    const upcoming = capped
      ? null
      : heroStatsFor({ ...setup, level: progress.level + 1 }, m.townhallLevel);
    const maxCapLevel = Math.max(progress.level, max, nativeHeroLevelCap(kind, 18, 12));
    const maxStats = heroStatsFor({ ...setup, level: maxCapLevel }, m.townhallLevel);
    const stat = (label: string, value: number, next?: number, suffix = '', maxVal?: number) =>
      `<div>${label}<b>${damageNumber(value)}${suffix}${next === undefined || damageNumber(next) === damageNumber(value) ? '' : ` <em class="stat-delta">→ ${damageNumber(next)}${suffix}</em>`}</b>${maxVal ? numericStatBarMarkup(value, next, maxVal) : ''}</div>`;
    const scale = heroTownHallScale(kind, m.townhallLevel);
    const upgradeCostText = isKing
      ? `${resource('dark')} ${n(heroUpgradeCost(progress.level))} · Upgrade to ${progress.level + 1}`
      : quote
        ? `${resource(quote.resource as 'dark' | 'elixir' | 'gold')} ${n(quote.cost)} · Upgrade to ${quote.level}`
        : '';
    const upgradeDisabled = isKing
      ? m.busy >= m.builders || m.state.dark < heroUpgradeCost(progress.level)
      : !quote ||
        m.busy >= m.builders ||
        m.state[quote.resource as 'dark' | 'elixir' | 'gold'] < quote.cost;
    const upgradeSecondsText = isKing
      ? time(heroUpgradeSeconds(progress.level))
      : quote
        ? time(quote.seconds)
        : '';
    const cancellation = m.heroUpgradeCancellation(kind);
    const cancelUpgrade = !cancellation
      ? ''
      : this.heroCancelConfirm === kind
        ? `<p>Cancel this upgrade and recover ${n(cancellation.refund)} ${cancellation.resource === 'dark' ? 'dark elixir' : cancellation.resource}?</p><div class="confirm-actions">${button('hero-cancel-keep', 'Keep upgrading', 'game-btn stone')}${button(`hero-cancel-confirm:${kind}`, 'Confirm cancellation', 'game-btn red')}</div>`
        : button(`hero-cancel-request:${kind}`, 'Cancel upgrade', 'game-btn stone');
    return `<section class="hero-section" data-hero="${kind}"><article class="hero-overview"><div class="hero-portrait"><img src="${isKing ? hudAsset('king') : heroPortrait(kind)}" alt="${name}"></div><div><span class="eyebrow">HERO HALL ${hall.level}${inLineup ? ` · SLOT ${lineup.indexOf(kind) + 1} OF ${nativeHeroSlots(hall.level)}` : ' · BENCHED'}</span><h2>${name}</h2><p>Level ${progress.level} / ${max} · ${progress.upgradeEnd ? 'Upgrading' : inLineup ? 'In battle lineup' : 'Benched'}${petStatus ? ` · ${petStatus}` : ''}</p>${battleLevel !== undefined && battleLevel > progress.level ? `<p class="hero-battle-level">Deploys at level ${battleLevel} with Hero Potion</p>` : ''}</div></article>
      ${kind === 'warden' ? button('warden-mode', m.wardenMode === 'air' ? 'Air mode' : 'Ground mode', 'game-btn stone', `aria-label="Grand Warden mode: ${m.wardenMode}"`) : ''}
      ${`<div class="hero-stat-grid">${stat('Hitpoints', native.hp, upcoming?.hp, '', maxStats.hp)}${stat('Damage per second', native.dps, upcoming?.dps, '', maxStats.dps)}${stat('Damage per hit', native.damage, upcoming?.damage, '', maxStats.damage)}${stat('Attack interval', native.rate, undefined, 's')}${stat('Attack range', native.range, undefined, native.range === 1 ? ' tile' : ' tiles')}${stat('Movement', native.speed, undefined, ' tiles/s')}</div>
      ${scale < 1 ? `<p class="hero-scaling">Town Hall ${m.townhallLevel} strength: ${scale * 100}% health, damage and recovery. Full strength at Town Hall 6.</p>` : ''}
      <p class="hero-stats-note">Stats include the equipped items below.</p>
      <p class="hero-activation"><b>Recover ${damageNumber(heal)} hitpoints on activation.</b> Tap the deployed hero's card or press H to use both items once per attack.</p>
      ${
        loadout.length
          ? `<div class="hero-equipment">${loadout
              .slice(0, 2)
              .map(
                (slug) =>
                  `<article class="hero-ability">${nativeItemImage(slug, 'hero-gear-icon')}<span class="eyebrow">EQUIPPED · LEVEL ${gear.levels[slug]}</span><h3>${nativeItemName(slug)}</h3>${button(`native-slot:${slug}`, 'View equipment', 'replay-link')}</article>`,
              )
              .join('')}</div>`
          : ''
      }`}
      <p class="hero-stats-note">Pet: ${petStatus || 'none'} · ${button('pets', 'Manage pets', 'replay-link')}</p>
      <div class="hero-upgrade"><p>${resource('dark')} <b data-resource="dark">${n(m.state.dark)}</b> dark elixir · ${resource('elixir')} <b data-resource="elixir">${n(m.state.elixir)}</b> elixir</p>${progress.upgradeEnd ? `<p>${name} upgrade completes in <b data-hero-timer="${kind}">${time((progress.upgradeEnd - m.clock) / 1000)}</b></p>${button(`hero-finish:${kind}`, `Finish ${gem} <span data-hero-gems="${kind}">${m.finishCost({ upgradeEnd: progress.upgradeEnd } as Building)}</span>`, 'game-btn green')}${m.booksFor({ hero: kind }).length ? button(`book-hero:${kind}`, `${icon('BookOpen', 17)} ${MAGIC_ITEMS[m.booksFor({ hero: kind })[0]].name}`, 'game-btn blue') : ''}${cancelUpgrade}` : capped ? `<p class="max-level">${isKing && m.townhallLevel < 7 ? 'Hero upgrades unlock at Town Hall 7' : missing.length ? `Upgrade to ${missing.join(' and ')}` : 'Maximum hero level'}</p>` : `${button(`hero-upgrade:${kind}`, upgradeCostText, 'game-btn green', upgradeDisabled ? 'disabled' : '')}${m.magicItemCount('hammer-of-heroes') ? button(`hammer-hero:${kind}`, `${icon('Hammer', 17)} Hammer of Heroes`, 'game-btn blue', m.busy >= m.builders ? 'disabled' : '') : ''}<p>${upgradeSecondsText} · Requires one free builder</p>`}</div>
      ${inLineup ? '' : `<div class="hero-upgrade">${replace ? button(`hero-lineup:${kind}`, `Swap in for ${HERO_SOURCE[replace]}`, 'game-btn blue') : button(`hero-lineup:${kind}`, 'Add to lineup', 'game-btn blue')}</div>`}</section>`;
  }
  /** Pet House: research one pet at a time and assign one pet to each hero. */
  private pets() {
    const m = this.model,
      house = m.petHouse;
    if (!house)
      return `<div class="modal-body hero-body"><div class="hero-portrait"><img src="${PET_PORTRAIT.lassi}" alt="L.A.S.S.I"></div><h2>Meet your future companions</h2><p>Build a Pet House to research pets and assign one to each hero. A pet deploys with its hero and stays by its side in battle.</p>${button('shop', 'Open the shop', 'game-btn green')}</div>`;
    const pets = m.petProgress,
      research = pets.research;
    const heroButtons = (pet: PetKind, assigned?: string) =>
      HERO_KINDS.filter((hero) => m.heroProgress(hero))
        .map((hero) =>
          button(
            `pet-assign:${pet},${hero}`,
            HERO_SOURCE[hero]
              .replace('Barbarian ', '')
              .replace('Archer ', '')
              .replace('Grand ', '')
              .replace('Royal ', '')
              .replace('Minion ', '')
              .replace('Dragon ', ''),
            `game-btn ${assigned === hero ? 'green' : 'stone'}`,
            assigned === hero
              ? 'disabled'
              : `aria-label="Assign ${PET_DISPLAY[pet]} to ${HERO_SOURCE[hero]}"`,
          ),
        )
        .join('') +
      (assigned ? button(`pet-assign:${pet},none`, 'Unassign', 'game-btn stone') : '');
    return `<div class="modal-body hero-body">
      <p class="hero-stats-note">Pet House ${house.level} · ${research ? `Researching ${PET_DISPLAY[research.kind]} to level ${(pets.levels[research.kind] ?? 0) + 1}` : 'No research in progress'} · One pet per hero.</p>
      ${PET_KINDS.map((kind) => {
        const level = pets.levels[kind];
        if (level === undefined)
          return `<section class="hero-section" data-pet="${kind}"><article class="hero-overview"><div class="hero-portrait"><img src="${PET_PORTRAIT[kind]}" alt="${PET_DISPLAY[kind]}"></div><div><span class="eyebrow">PET HOUSE ${house.level}</span><h2>${PET_DISPLAY[kind]}</h2><p>Locked · Requires Pet House ${petUnlockHouse(kind)}</p></div></article></section>`;
        const cap = petLevelCap(kind, house.level),
          max = petMaxLevel(kind),
          capped = level >= cap,
          quote = !capped && !research ? petUpgradeQuote(kind, level) : null;
        const assigned = Object.entries(pets.assigned).find(([, p]) => p === kind)?.[0];
        return `<section class="hero-section" data-pet="${kind}"><article class="hero-overview"><div class="hero-portrait"><img src="${PET_PORTRAIT[kind]}" alt="${PET_DISPLAY[kind]}"></div><div><span class="eyebrow">PET HOUSE ${house.level}</span><h2>${PET_DISPLAY[kind]}</h2><p>Level ${level} / ${max}${level >= max ? ' · Max' : capped ? ` · Pet House cap ${cap}` : ''} · ${assigned ? HERO_SOURCE[assigned as HeroKind] : 'Unassigned'}</p></div></article>
        <div class="hero-upgrade">${research?.kind === kind ? `<p>Unavailable for attacks. Upgrade completes in <b data-pet-timer>${time((research.end - m.clock) / 1000)}</b></p>${button('pet-finish', `Finish ${gem} <span data-pet-gems>${m.finishCost({ upgradeEnd: research.end } as Building)}</span>`, 'game-btn green')}${m.booksFor({ pet: true }).length ? button('book-pet', `${icon('BookOpen', 17)} ${MAGIC_ITEMS[m.booksFor({ pet: true })[0]].name}`, 'game-btn blue') : ''}` : capped ? `<p class="max-level">${level >= max ? 'Maximum pet level' : `Upgrade the Pet House for higher levels`}</p>` : quote ? `${button(`pet-research:${kind}`, `${resource(quote.resource)} ${n(quote.cost)} · Research to ${quote.level}`, 'game-btn green', `aria-label="Research to level ${quote.level} for ${n(quote.cost)} ${html(GEM_TEXTS[quote.resource])}" ${m.state[quote.resource] < quote.cost || m.battle ? 'disabled' : ''}`)}${m.magicItemCount('hammer-of-heroes') ? button(`hammer-pet:${kind}`, `${icon('Hammer', 17)} Hammer of Heroes`, 'game-btn blue', m.battle ? 'disabled' : '') : ''}<p>${time(quote.seconds)} · One research at a time</p>` : ''}</div>
        <div class="hero-upgrade"><p>Assigned to</p><div>${heroButtons(kind, assigned)}</div></div></section>`;
      }).join('')}
    </div>`;
  }
  /** Hero tabs above the forge: one loadout per hero the village has. */
  private smithTabs(action = 'blacksmith-hero') {
    const m = this.model;
    const tab = (value: HeroKind, label: string) =>
      button(
        `${action}:${value}`,
        label,
        `tab ${this.inspectedSmithHero === value ? 'active' : ''}`,
        `role="tab" aria-selected="${this.inspectedSmithHero === value}"`,
      );
    return `<div class="shop-tabs" role="tablist" aria-label="Hero equipment">${HERO_KINDS.filter(
      (hero) => m.heroProgress(hero),
    )
      .map((hero) => tab(hero, HERO_SOURCE[hero].replace('Barbarian ', '')))
      .join('')}</div>`;
  }
  /** Native equipment for one hero: two loadout slots, the full catalog, upgrades and Epic offers. */
  private nativeBlacksmith(hero: HeroKind) {
    const m = this.model,
      gear = m.gear,
      catalog = heroItems(hero),
      loadout = (gear.loadouts[hero] ?? []).filter((slug) => gear.levels[slug] !== undefined),
      unlocked = !!m.blacksmith;
    let slug = this.inspectedNativeItem;
    if (!catalog.includes(slug)) slug = loadout[0] ?? catalog[0] ?? '';
    const level = gear.levels[slug],
      owned = level !== undefined,
      rarity = slug ? itemRarity(slug) : null,
      cap = slug ? itemLevelCap(slug, m.blacksmithLevel) : 0,
      max = slug ? itemMaxLevel(slug) : 0,
      cost = owned && slug ? itemUpgradeCost(slug, level) : null;
    const unlockLevel = !owned && rarity === 'COMMON' ? itemUnlockBlacksmith(slug) : 0;
    const purchase = this.nativeOrePurchase;
    const stats = slug ? nativeItemStats(slug, owned ? level : 1) : null;
    const nextStats = slug && owned && level < max ? nativeItemStats(slug, level + 1) : null;
    const maxStats = slug && max > 0 ? nativeItemStats(slug, max) : null;
    const equipBar = (cur: number | undefined, next: number | undefined, top: number | undefined) => {
      if (!cur && !next) return '';
      const ceiling = Math.max(1, top ?? Math.max(cur ?? 0, next ?? 0));
      return numericStatBarMarkup(cur ?? 0, next ?? cur ?? 0, ceiling);
    };
    const abilityRow = (name: string) => {
      const ability = stats?.abilities.find((entry) => entry.name === name);
      return ability && nativeRow('abilities', ability.name, ability.level);
    };
    const puppetRow = abilityRow('BarbarianKingSpawnBarbarians');
    const vialRow = abilityRow('BarbarianKingRage');
    const arrowRow = abilityRow('ArcherQueenPierceProjectile');
    const arrowDamage = sourceNumber(arrowRow, 'Damage');
    const arrowRadius = sourceTiles(arrowRow, 'PenetratingRadius');
    const abilityRows = arrowRow
      ? [
          ['Arrow damage', damageNumber(arrowDamage)],
          [
            'Damage to Air Defenses',
            damageNumber(
              arrowDamage * (1 + sourceNumber(arrowRow, 'ExtraDamagePercentageAgainstTarget') / 100),
            ),
          ],
          ['Piercing radius', `${arrowRadius} ${arrowRadius === 1 ? 'tile' : 'tiles'}`],
        ]
      : puppetRow
        ? [
            ['Barbarians summoned', n(sourceNumber(puppetRow, 'TroopCount'))],
            [
              'Summoned Barbarian level',
              sourceFlag(puppetRow, 'CopySpawnnedTroopLevelFromAvatar')
                ? 'Matches your Barbarian level'
                : n(sourceNumber(puppetRow, 'TroopLevel', 1)),
            ],
          ]
        : vialRow
          ? [
              ['Damage boost', `+${n(sourceNumber(vialRow, 'BoostDamagePercentage'))}%`],
              ['Movement speed boost', `+${damageNumber(sourceTiles(vialRow, 'SpeedBoost'))} tiles/s`],
              ['Duration', time(sourceSeconds(vialRow, 'DeactivateAfterTime'))],
            ]
          : [['Abilities', stats?.abilities.map((ability) => ability.name).join(', ') || '—']];
    return `<div class="modal-body blacksmith-body">
      <div class="ore-wallet" aria-label="Ore storage">${ORE_KEYS.map((k) => `<div class="ore-balance ${k}">${gearImage(k)}<span>${ORES[k].name}<b>${n(m.ores[k])}<small> / ${n(m.oreCapacity[k])}</small></b></span></div>`).join('')}</div>
      ${this.smithTabs()}
      ${unlocked ? '' : `<div class="equipment-locked">${icon('LockKeyhole', 20)}<span>Build a Blacksmith at Town Hall 8 to equip and upgrade items. Your default equipment is ready for battle.</span>${button('shop', 'Shop', 'game-btn green')}</div>`}
      <div class="king-loadout"><img class="loadout-portrait" src="${heroPortrait(hero)}" alt="${HERO_SOURCE[hero]}"><div class="loadout-label"><span class="eyebrow">${HERO_SOURCE[hero].toUpperCase()}</span><h2>Equipped abilities</h2><p>Active items trigger together when the hero uses their ability. Passive effects work while deployed.</p></div><div class="equipment-slots">${[
        0, 1,
      ]
        .map((slot) => {
          const equipped = loadout[slot];
          return equipped
            ? button(
                `native-slot:${equipped}`,
                `${nativeItemImage(equipped)}<span>Slot ${slot + 1}<b>${nativeItemName(equipped)}</b></span><em>${gear.levels[equipped]}</em>`,
                'equipment-slot',
                `aria-label="Slot ${slot + 1}: ${nativeItemName(equipped)}, level ${gear.levels[equipped]}"`,
              )
            : `<span class="equipment-slot" aria-label="Slot ${slot + 1}: empty">Slot ${slot + 1}<b>Empty</b></span>`;
        })
        .join('')}</div></div>
      <div class="equipment-catalog" role="group" aria-label="${HERO_SOURCE[hero]} equipment">${catalog
        .map((s) => {
          const own = gear.levels[s] !== undefined;
          const cardRarity = itemRarity(s).toLowerCase();
          return button(
            `native-item:${s}`,
            `<span class="equipment-badge">${loadout.includes(s) ? 'Equipped' : own ? 'Available' : itemRarity(s) === 'EPIC' ? 'Epic' : 'Locked'}</span>${nativeItemImage(s)}<strong>${nativeItemName(s)}</strong><span class="equipment-level">${own ? `Level ${gear.levels[s]} / ${itemMaxLevel(s)}` : itemRarity(s)}</span>`,
            `equipment-card rarity-${cardRarity}${loadout.includes(s) ? ' equipped' : ''}${own ? '' : ' locked'} ${s === slug ? 'selected' : ''}`,
            `aria-pressed="${s === slug}"`,
          );
        })
        .join('')}</div>
      ${
        slug
          ? `<section class="equipment-detail" aria-label="${nativeItemName(slug)} details"><div class="equipment-detail-heading">${nativeItemImage(slug)}<div><span class="eyebrow">${rarity} · ${stats!.passive ? 'PASSIVE' : 'ACTIVE ABILITY'}</span><h2>${nativeItemName(slug)}</h2><p>${owned ? `Level ${level} / ${max}` : `${rarity} item · ${unlockLevel ? `Requires Blacksmith level ${unlockLevel}` : 'Not owned'}`}</p></div></div>
      ${
        stats
          ? `<table class="equipment-stats"><thead><tr><th>Attribute</th><th>${owned ? `Level ${level}` : 'Level 1'}${nextStats ? ` → ${level + 1}` : ''}</th></tr></thead><tbody>${[
              [
                'Hitpoint increase',
                stats.hp
                  ? `+${n(stats.hp)}${nextStats && nextStats.hp > stats.hp ? ` <em class="stat-delta">+${n(nextStats.hp - stats.hp)}</em>` : ''}`
                  : '—',
                equipBar(stats.hp, nextStats?.hp, maxStats?.hp),
              ],
              [
                'Damage per second',
                stats.dps
                  ? `+${n(stats.dps)}${nextStats && nextStats.dps > stats.dps ? ` <em class="stat-delta">+${n(nextStats.dps - stats.dps)}</em>` : ''}`
                  : '—',
                equipBar(stats.dps, nextStats?.dps, maxStats?.dps),
              ],
              [
                'Hitpoint recovery',
                stats.heal
                  ? `${n(stats.heal)}${nextStats && nextStats.heal > stats.heal ? ` <em class="stat-delta">+${n(nextStats.heal - stats.heal)}</em>` : ''}`
                  : '—',
                equipBar(stats.heal, nextStats?.heal, maxStats?.heal),
              ],
              [
                'Attack speed',
                stats.attackSpeed
                  ? `+${Math.round(stats.attackSpeed * 100)}%${nextStats && nextStats.attackSpeed > stats.attackSpeed ? ` <em class="stat-delta">+${Math.round((nextStats.attackSpeed - stats.attackSpeed) * 100)}%</em>` : ''}`
                  : '—',
                equipBar(
                  Math.round((stats.attackSpeed ?? 0) * 100),
                  Math.round((nextStats?.attackSpeed ?? stats.attackSpeed ?? 0) * 100),
                  Math.round((maxStats?.attackSpeed ?? 0) * 100),
                ),
              ],
              ...abilityRows.map(([label, value]) => [label, value, '']),
            ]
              .map(
                ([label, value, bar]) =>
                  `<tr><td>${label}</td><td><div class="equip-stat-val">${value}</div>${bar}</td></tr>`,
              )
              .join('')}</tbody></table>`
          : ''
      }
      ${arrowRow ? '<p class="hero-stats-note">Fires one piercing arrow through buildings and defending ground and air units in its path.</p>' : ''}
      ${owned ? `<div class="equipment-equip">${loadout.includes(slug) ? `<span class="equipped-label">${icon('Check', 18)} Equipped in slot ${loadout.indexOf(slug) + 1}</span>` : [0, 1].map((slot) => button(`native-equip:${slug},${slot}`, `Equip in slot ${slot + 1}`, 'game-btn blue', unlocked && !m.battle ? '' : 'disabled')).join('')}</div>` : ''}
      ${!owned && rarity === 'EPIC' ? `<div class="equipment-upgrade"><div><b>Buy for ${gem} ${n(EPIC_ITEM_GEMS)}</b><p>Instant · Epic items are sold, not forged</p></div>${button(`epic-buy:${slug}`, `${icon('ArrowBigUp', 20)} Buy`, 'game-btn green', unlocked && m.state.gems >= EPIC_ITEM_GEMS && !m.battle ? '' : 'disabled')}</div>` : ''}
      ${
        owned && cost
          ? `<div class="equipment-upgrade"><div><b>Upgrade to level ${level + 1}</b><p>Instant · No builder needed</p><div class="equipment-cost">${ORE_KEYS.filter(
              (k) => cost[k],
            )
              .map(
                (k) =>
                  `<span class="${m.ores[k] < cost[k] ? 'short' : ''}">${gearImage(k)}${n(cost[k])}<small>${ORES[k].name}</small></span>`,
              )
              .join(
                '',
              )}</div></div>${button(`native-upgrade:${slug},${level}`, `${icon('ArrowBigUp', 20)} Upgrade`, 'game-btn green', unlocked && !m.battle ? '' : 'disabled')}</div>`
          : ''
      }
      ${owned && !cost ? `<p class="max-level">${level >= max ? 'Maximum item level' : `Upgrade the Blacksmith to raise this item further (cap ${cap}).`}</p>` : ''}
      ${
        purchase && purchase.slug === slug
          ? `<div class="ore-confirm-body"><p>Use your stored ore and buy the missing amount below.</p><div class="missing-ores">${ORE_KEYS.filter(
              (k) => cost && cost[k] > m.ores[k],
            )
              .map((k) => {
                const missing = cost![k] - m.ores[k];
                return `<div>${gearImage(k)}<span><b>${n(missing)}</b> ${ORES[k].name}</span><strong>${gem}${n(missing * ORES[k].gems)}</strong></div>`;
              })
              .join(
                '',
              )}</div><p class="gem-balance">You have ${gem} <b>${n(m.state.gems)}</b> gems</p>${purchase.gems > m.state.gems ? '<p class="ore-insufficient">Not enough gems. Earn more by clearing obstacles and completing achievements.</p>' : ''}<div class="confirm-actions">${button('native-ore-cancel', 'Cancel', 'game-btn stone')}${button('native-ore-buy', `Buy & upgrade ${gem} ${n(purchase.gems)}`, 'game-btn green', purchase.gems > m.state.gems || m.gear.levels[slug] !== purchase.level ? 'disabled' : '')}</div></div>`
          : ''
      }
      </section>`
          : '<p class="hero-stats-note">Select an item to inspect it.</p>'
      }
      <p class="ore-source-note">Ore comes from the Star Bonus (collect it under Your legacy), and missing ore can be purchased with gems during an upgrade. Hero’s Journey quests (Hero Hall, Town Hall 7+) open Ore Chests. Clan War rewards are not available in this village.</p>
    </div>`;
  }
  /**
   * Every hero's equipment, King included, is the native `gear` record the battles carry. With
   * no hero yet, the King's items preview what the forge will work on.
   */
  private blacksmith() {
    const m = this.model;
    const hero = m.heroProgress(this.inspectedSmithHero)
      ? this.inspectedSmithHero
      : (HERO_KINDS.find((kind) => m.heroProgress(kind)) ?? 'king');
    return this.nativeBlacksmith(hero);
  }
  private progression() {
    const m = this.model;
    return `<div class="modal-body progression-body"><p>Current Town Hall: <b>${m.townhallLevel}</b>. Upgrade your Town Hall to unlock buildings and raise their level limits.</p>${Array.from(
      { length: MAX_TOWNHALL },
      (_, i) => {
        const th = i + 1;
        const changed = (Object.keys(BUILDINGS) as BuildingKind[]).filter(
          (k) => k !== 'townhall' && BUILDING_LEVELS[k][i] > (BUILDING_LEVELS[k][i - 1] ?? 0),
        );
        const armyUnlocks = [
          ...TROOP_ORDER.filter(
            (k) => requiredTownHall(troopFacility(k), TROOP_UNLOCK[k]) === th,
          ).map(
            (k) =>
              `<span class="progression-unlock"><img src="${hudAsset(k)}" alt=""><span>${TROOPS[k].name}<small>${BUILDINGS[troopFacility(k)].name} ${TROOP_UNLOCK[k]}</small></span></span>`,
          ),
          ...SPELL_ORDER.filter(
            (k) => requiredTownHall(spellFactory(k), SPELL_UNLOCK[k]) === th,
          ).map(
            (k) =>
              `<span class="progression-unlock"><img src="${hudAsset(k)}" alt=""><span>${SPELLS[k].name}<small>${spellUnlockLabel(k)}</small></span></span>`,
          ),
        ].join('');
        return `<article class="progression-tier ${th === m.townhallLevel ? 'current' : ''}"><h2>Town Hall ${th}${th === m.townhallLevel ? ' · Current' : ''}</h2><div>${changed.map((k) => `<span class="progression-unlock"><img src="${hudAsset(k, BUILDING_LEVELS[k][i])}" alt=""><span>${BUILDINGS[k].name}<small>${(BUILDING_LEVELS[k][i - 1] ?? 0) === 0 ? 'Unlock · ' : ''}Level ${BUILDING_LEVELS[k][i]}</small></span></span>`).join('')}${armyUnlocks}</div></article>`;
      },
    ).join('')}</div>`;
  }
  /** Army catalog search and filters; kept while the drawer is closed and reopened. */
  /** Last selected building in each Builder menu group, keyed by kind and level. */
  private builderLastSelection = new Map<string, number>();
  /** The Treasure pack waiting for its confirmation. */
  private treasureConfirm: { resource: GemResource; share: TreasurePack['share'] } | null = null;
  private armyFilter = { query: '', show: 'all' as ArmyShow, family: 'all' as ArmyFamily };
  private armyFilters() {
    const f = this.armyFilter;
    const option = (value: string, label: string, current: string) =>
      `<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`;
    return `<div class="army-filters" role="search"><input id="army-search" type="search" placeholder="Search army" aria-label="Search troops and spells" autocomplete="off" value="${html(f.query)}"><select id="army-show" aria-label="Show">${option('all', 'All', f.show)}${option('unlocked', 'Unlocked', f.show)}${option('ready', 'Ready', f.show)}</select><select id="army-family" aria-label="Family">${option('all', 'Every family', f.family)}${option('elixir', 'Elixir troops', f.family)}${option('dark', 'Dark troops', f.family)}${option('super', 'Super troops', f.family)}${option('siege', 'Siege machines', f.family)}${option('spells', 'Spells', f.family)}</select></div>`;
  }
  /** Whether a catalog tile passes the Army drawer's search and filters. */
  private armyShown(kind: TroopKind | SpellKind, spell: boolean) {
    const m = this.model,
      f = this.armyFilter;
    const name = (spell ? SPELLS[kind as SpellKind] : TROOPS[kind as TroopKind]).name;
    const query = f.query.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (
      query &&
      !name
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '')
        .includes(query)
    )
      return false;
    const unlocked = spell
      ? m.spellUnlocked(kind as SpellKind)
      : m.troopUnlocked(kind as TroopKind);
    const ready = spell
      ? m.state.spells[kind as SpellKind] > 0
      : m.state.army[kind as TroopKind] > 0;
    if ((f.show === 'unlocked' && !unlocked) || (f.show === 'ready' && !ready)) return false;
    if (f.family === 'all') return true;
    if (spell) return f.family === 'spells';
    return troopFamily(kind as TroopKind) === f.family;
  }
  private drawer() {
    if (!this.drawerPanel || this.model.battle) return '';
    const shop = this.drawerPanel === 'shop';
    const overview = !shop && this.armyPage === 'overview';
    const body: Pick<DrawerParts, 'body' | 'items' | 'foot' | 'fills'> =
      shop ? this.shop() : overview ? this.armyOverview() : this.army();
    const edit = this.recipeDraft;
    const title = shop ? 'Shop' : edit ? `Editing recipe ${html(edit.recipe.name)}` : overview ? 'Army' : 'Edit Army';
    const close = button('close-drawer', '', 'square-btn small close-btn', 'aria-label="Close"');
    const head = shop
      ? this.shopHeader(close)
      : overview
        ? edit ? `<header class="drawer-head recipe-edit-head">${button('preset-edit-cancel', '', 'army-back', 'aria-label="Back to Saved Recipes"')}<h2 class="recipe-edit-title" tabindex="-1">${title}</h2>${close}</header>` : this.armyNavigation('army-overview', close)
        : `<header class="drawer-head army-head">${button('army-overview', '', 'army-back', 'aria-label="Back to Army overview" title="Army overview"')}<h2 tabindex="-1">${title}</h2>${this.armyCategories()}${this.armyFilters()}${this.armyOverviewStrip()}${close}</header>`;
    const open = shop ? `<section class="drawer-sheet shop-sheet${this.model.openingShopKind ? ' opening-shop' : ''}" role="dialog" aria-modal="true" aria-label="Shop">` :
      `<section class="drawer-sheet army-sheet ${overview ? 'army-overview' : 'army-editor'}${edit ? ' editing-recipe' : this.regularReview && overview ? ' regular-review' : ''}" role="dialog" aria-modal="true" aria-label="${title}">`;
    this.drawerParts = {
      open,
      head,
      body: body.body,
      items: body.items,
      foot: body.foot,
      fills: body.fills,
    };
    return `${open}${head}${body.body}${body.items.join('')}</div>${body.foot}</section>`;
  }
  /** Preserve the tutorial's selected card on entry and when the phone rotates. */
  private openingShopCategory(kind: BuildingKind) {
    return kind === 'builder' ? 'Resources' : BUILDINGS[kind].category;
  }
  private centerOpeningShop() {
    if (this.drawerPanel !== 'shop' || !this.model.openingShopKind) return;
    const strip = this.drawerEl.querySelector('.shop-strip');
    const card = strip?.querySelector(`[data-kind="${this.model.openingShopKind}"]`);
    if (!strip || !card) return;
    const bounds = card.getBoundingClientRect();
    strip.scrollLeft += bounds.left + bounds.width / 2 - strip.getBoundingClientRect().left - strip.clientWidth / 2;
  }
  private shopHeader(close: string) {
    const opening = this.model.openingShopKind;
    const groups = [
      ['All', 'Buildings &amp; Traps', 'buildings'],
      [DECORATION_TEXTS.shopTab, DECORATION_TEXTS.shopTab, 'deco'],
      [GEM_TEXTS.treasureTab, GEM_TEXTS.treasureTab, 'treasure'],
      [MAGIC_SHIELD.labels.section, MAGIC_SHIELD.labels.section, 'shield'],
    ];
    const group = groups.find(([key]) => key === this.tab) ?? groups[0];
    const primary = (opening ? groups.slice(0, 1) : groups).map(([key, name, art]) =>
      button(`tab:${key}`, `<img src="${art === 'shield' ? '/assets/shields/shop-tab.webp' : `/assets/hud-native/shop-${art}.webp`}" alt="">`, 'shop-group',
        `role="tab" aria-label="${name}" title="${name}" aria-selected="${key === group[0]}" ${opening ? 'aria-disabled="true"' : ''}`)).join('');
    const categories = group[0] === 'All' ? ['Army', 'Resources', 'Defenses', 'Traps'].map(label =>
      button(`tab:${label}`, label, `tab ${label === this.tab ? 'active' : ''}`,
        `role="tab" aria-selected="${label === this.tab}" ${opening && label !== this.openingShopCategory(opening) ? 'disabled' : ''}`)).join('') : '';
    return `<header class="drawer-head shop-head"><div class="shop-groups" role="tablist" aria-label="Shop sections">${primary}</div>${close}<div class="shop-ribbon" data-section="${group[2]}"><h2 tabindex="-1">${group[1]}</h2></div><div class="shop-tabs" role="tablist" aria-label="Building category">${categories}</div></header>`;
  }
  private shopBalances() {
    const m = this.model;
    const currencies = ['gold', 'elixir', ...(m.resourceCap('dark') > 0 || m.state.dark > 0 ? ['dark'] as const : []), 'gems'] as const;
    const balances = currencies.map(key => `<span aria-label="${n(m.state[key])} ${key === 'dark' ? 'dark elixir' : key}"><b>${n(m.state[key])}</b><img src="/assets/hud-native/shop-${key}.webp" alt=""></span>`).join('');
    return `<footer class="drawer-foot shop-balances" aria-label="Resource balances">${balances}</footer>`;
  }
  /** The Decorations tab: the client's Shop rows, with stashed ones placed again for free. */
  private decorationShop() {
    const m = this.model;
    const cards = DECORATION_KINDS.map((k) => {
      const d = DECORATIONS[k],
        owned = m.decorationCount(k),
        stashed = m.stashedDecorations[k] ?? 0;
      const locked = !stashed && m.chiefLevel < d.chiefLevel;
      const full = !stashed && owned >= d.max;
      const afford = stashed > 0 || m.state[d.resource] >= d.cost;
      const label = stashed
        ? `${icon('Move', 13)} Place · free`
        : locked
          ? `${icon('LockKeyhole', 13)} Level ${d.chiefLevel}`
          : full
            ? 'At limit'
            : `${resource(d.resource)} ${n(d.cost)}`;
      return `<article class="shop-tile decoration-tile ${locked || full ? 'unavailable' : ''}" data-decoration="${k}"><div class="shop-tile-art"><img src="/${d.art.path}" alt="" draggable="false"></div><h3>${d.name}</h3><small class="shop-count">${owned}/${d.max}${stashed ? ` · ${stashed} in Shop` : ''}</small>${button(`decoration:${k}`, label, `game-btn ${locked || full || !afford ? 'stone' : 'green'} shop-buy`, locked || full ? 'disabled' : '')}</article>`;
    });
    return {
      body: '<div class="drawer-body shop-strip">',
      items: cards,
      foot: this.shopBalances(),
    };
  }
  /** The client's Treasure: each resource the village stores in three packs, bought with gems. */
  private treasureShop() {
    const m = this.model;
    const cards = TREASURE_PACKS.filter((p) => m.resourceCap(p.resource) > 0).map((p) => {
      const pack = m.resourcePack(p.resource, p.share),
        blocked = !!pack.issue && pack.issue !== GEM_TEXTS.notEnoughGems;
      return `<article class="shop-tile treasure-tile ${blocked ? 'unavailable' : ''}" data-pack="${p.resource}-${p.share}"><div class="shop-tile-art"><img src="/${p.art.path}" alt="" draggable="false" width="${p.art.width}" height="${p.art.height}"></div><h3>${html(p.name)}</h3><small class="shop-count">${resource(p.resource)} ${pack.amount ? `+${n(pack.amount)}` : '—'}</small>${button(`treasure-pack:${p.resource},${p.share}`, blocked ? html(GEM_TEXTS.packLocked) : `${gem} ${n(pack.gems)}`, `game-btn ${pack.issue ? 'stone' : 'green'} shop-buy`, `${blocked ? 'disabled' : ''} aria-label="${html(p.name)}: ${pack.amount ? `${n(pack.amount)} ${GEM_TEXTS[p.resource]} for ${n(pack.gems)} gems` : html(GEM_TEXTS.packLocked)}"`)}</article>`;
    });
    return {
      body: '<div class="drawer-body shop-strip">',
      items: cards,
      foot: this.shopBalances(),
    };
  }
  private shop() {
    const m = this.model;
    if (this.tab === MAGIC_SHIELD.labels.section)
      return { body: '<div class="drawer-body shop-strip shield-shop-strip">', items: shieldShopCards(), foot: this.shopBalances() };
    if (this.tab === DECORATION_TEXTS.shopTab) return this.decorationShop();
    if (this.tab === GEM_TEXTS.treasureTab) return this.treasureShop();
    const opening = m.openingShopKind;
    const kinds: BuildingKind[] = opening === 'cannon'
      ? ['darkdrill', 'darkstorage', 'cannon', 'archertower', 'wall']
      : (Object.keys(BUILDINGS) as BuildingKind[])
        .filter(k => k !== 'townhall' && (this.tab === 'All' || (opening ? this.openingShopCategory(k) : BUILDINGS[k].category) === this.tab))
        .filter(k => m.maxCount(k) > 0 || m.townhallLevel < unlockTownHall(k) || m.countOf(k) > 0)
        .sort((a, b) => Number(m.maxCount(a) === 0) - Number(m.maxCount(b) === 0) ||
          (m.maxCount(a) === 0 ? unlockTownHall(a) - unlockTownHall(b) : 0));
    const cards = kinds.map(k => {
      const d = BUILDINGS[k], count = m.countOf(k), limit = m.maxCount(k);
      const locked = !limit || (opening === 'cannon' && k !== opening);
      const full = !locked && count >= limit;
      const merged = isMergedKind(k);
      const unavailable = locked || full || merged || (opening && k !== opening);
      const price = buildPrice(k, count);
      const currency = `<img class="shop-currency" src="/assets/hud-native/shop-${price.resource}.webp" alt="${price.resource}">`;
      const cost = price.cost ? n(price.cost).replaceAll(',', ' ') : 'Free';
      const th = unlockTownHall(k);
      const requirement = locked ? `Level ${th} Town Hall Required` : full ? 'At limit' : '';
      const merge = merged ? `Merge ${mergeInputs(k).map(input =>
        `${input.geared ? 'geared ' : ''}${BUILDINGS[input.kind].name} ${input.level}`).join(' + ')}` : '';
      const detail = this.shopInfo === k;
      const info = button(`shop-info:${k}`, '', 'shop-item-info',
        `aria-label="${detail ? 'Back to' : 'About'} ${d.name}" aria-expanded="${detail}"`);
      const buy = button(`build:${k}`, merge ? html(merge) : full ? 'At limit' : cost + (price.cost ? currency : ''),
        `game-btn shop-buy${m.state[price.resource] < price.cost ? ' unaffordable' : ''}`,
        `aria-label="${d.name}, ${merge || cost + ' ' + price.resource}${requirement ? ', ' + requirement : ''}" ${unavailable ? 'disabled' : ''}`);
      const status = locked ? `<small class="shop-count shop-requirement" aria-label="${requirement}">Level ${th} Town Hall<br>Required</small>` :
        `<div class="shop-card-facts"><span class="shop-time"><img src="/assets/hud-native/shop-clock.webp" alt="Build time"> ${time(d.build)}</span><span class="shop-built">Built:<b class="shop-count">${count}/${limit}</b></span></div>`;
      const badge = !opening && !locked && count === 0 ? '<span class="shop-new-badge">NEW</span>' : '';
      const pointer = opening && k === opening && !detail ? '<img class="shop-pointer" src="/assets/hud-native/shop-pointer.webp" alt="">' : '';
      return `<article class="shop-tile building-card ${unavailable ? 'unavailable' : ''}" data-kind="${k}" ${unavailable || detail ? '' : `data-drag="${k}"`}><h3>${html(d.name)}</h3>${info}${detail ? `<div class="shop-item-description" tabindex="0">${html(d.description)}</div>` : `<div class="shop-tile-art"><img src="${k === 'darkstorage' ? '/assets/catalog-native/dark-elixir-storage/level-1.png' : hudAsset(k)}" alt="" draggable="false"></div>${status}${badge}`}${buy}${pointer}</article>`;
    });
    return {
      body: '<div class="drawer-body shop-strip">',
      items: cards,
      foot: this.shopBalances(),
    };
  }
  private armyCategories() {
    const m = this.model;
    const category = (kind: 'troops' | 'spells', label: string, used: number, capacity: number) =>
      button(`army-jump:${kind}`, `${icon(kind === 'troops' ? 'Tent' : 'Sparkles', 17)}<span>${label}<b>${used}/${capacity}</b></span>`,
        `army-category${capacity && used > capacity ? ' over' : ''}`,
        `style="--fill:${capacity ? Math.min(100, Math.round(100 * used / capacity)) : 0}%" aria-label="Show ${kind}, ${used} of ${capacity} housing spaces"`);
    return `<nav class="army-categories" aria-label="Army catalog">${category('troops', 'Troops', m.armySize + m.queuedSize, m.capacity)}${category('spells', 'Spells', m.spellHousing, m.spellCapacity)}</nav>`;
  }
  private inArmyBook() {
    return this.drawerBefore?.panel === 'army' && this.armyPage === 'overview' &&
      (this.panel === 'army-presets' || this.panel === 'cookbook');
  }
  private get cookbookLocked() {
    return this.model.townhallLevel < COOKBOOK_TOWN_HALL;
  }
  private cookbookTab(label: string, cls: string, attributes = '') {
    if (!this.cookbookLocked) return button('cookbook', label, cls, attributes);
    const hint = `Unlocks at Town Hall ${COOKBOOK_TOWN_HALL}`;
    return button('cookbook', `${icon('LockKeyhole', 13)} ${label}`, `${cls} cookbook-locked`,
      `${attributes} disabled title="${hint}" aria-description="${hint}"`);
  }
  private armyNavigation(current: 'army-overview' | 'army-presets' | 'cookbook', close: string) {
    const destinations = [['army-overview', 'My Army'], ['army-presets', 'Saved Recipes'], ['cookbook', 'Cookbook']] as const;
    const links = destinations.map(([page, label]) => page === current
      ? `<h2 tabindex="-1" id="preset-tab-${page}" aria-current="page">${label}</h2>`
      : page === 'cookbook' ? this.cookbookTab(label, 'army-nav-link') : button(page, label, 'army-nav-link'));
    const save = current === 'army-overview'
      ? button('army-save-recipe', '', 'army-save', 'aria-label="Save current army to a recipe slot"') : '';
    const quick = current === 'army-overview'
      ? button('army-quick', '', 'army-quick', `aria-label="Quick load a saved army" aria-haspopup="dialog" aria-expanded="${this.quickArmyOpen}"`) : '';
    return `<nav class="drawer-head army-nav" aria-label="Army screens">${links.join('')}${save}${quick}${close}</nav>`;
  }
  private quickArmyMenu() {
    const m = this.model;
    const rows = [0, 1, 2].map(slot => {
      const preset = m.state.armyPresets?.[slot];
      const issue = preset && m.armyPreparationIssue(preset.army, preset.spells);
      return button(`army-quick-use:${slot}`, html(preset?.name ?? 'Empty slot'), 'quick-army-row',
        `aria-label="${preset ? 'Use ' + html(preset.name) : 'Empty slot ' + (slot + 1)}"${!preset || issue ? ' disabled' : ''}${issue ? ` title="${html(issue)}"` : ''}`);
    });
    return `<div class="army-picker-cover"><section class="army-picker quick-army-menu" role="dialog" aria-modal="true" aria-labelledby="army-picker-title">
      <h3 id="army-picker-title" tabindex="-1">${html(armyActions.load)}</h3>
      ${button('army-picker-close', '', 'quick-army-close', 'aria-label="Close quick army menu"')}
      <div class="quick-army-slots">${rows.join('')}</div></section></div>`;
  }
  private finishRecipeDelete(confirm: boolean) {
    const pending = this.pendingRecipeDelete;
    if (!pending) return;
    this.pendingRecipeDelete = undefined;
    const removed = confirm && this.model.replaceArmyPreset(pending.slot, pending.original, null);
    this.render();
    this.modalEl.querySelector('.preset-body')?.scrollTo(0, pending.scroll);
    this.modalEl.querySelector<HTMLElement>(`[data-action="${removed ? 'preset-create' : 'preset-delete'}:${pending.slot}"]`)?.focus({ preventScroll: true });
  }
  private finishRecipeEdit(save: boolean) {
    const edit = this.recipeDraft;
    if (!edit) return;
    if (save && !this.model.replaceArmyPreset(edit.slot, edit.original, edit.recipe)) {
      this.model.notify('This saved slot changed. Reopen the recipe to edit it.');
    }
    this.interruptHeldControl();
    this.recipeDraft = undefined;
    this.armyPicker = null;
    this.choosingRecipeSlot = null;
    this.show('army-presets');
    this.modalEl.querySelector('.preset-body')?.scrollTo(0, edit.scroll);
    const action = this.model.state.armyPresets?.[edit.slot] ? 'preset-edit' : 'preset-create';
    this.modalEl.querySelector<HTMLElement>(`[data-action="${action}:${edit.slot}"]`)?.focus({ preventScroll: true });
  }
  private adjustRecipeUnit(kind: TroopKind | SpellKind, delta: 1 | -1) {
    const draft = this.recipeDraft?.recipe;
    if (!draft || this.drawerPanel !== 'army' || !this.armyPicker) return;
    const m = this.model;
    if (isSpellKind(kind)) {
      if (this.armyPicker !== 'spells') return;
      if (delta > 0 && (!m.spellUnlocked(kind) || spellSpace(draft.spells) + SPELLS[kind].space > m.spellCapacity)) return;
      draft.spells[kind] = Math.max(0, (draft.spells[kind] ?? 0) + delta);
    } else {
      const siege = isSiege(kind);
      if (this.armyPicker !== (siege ? 'siege' : 'troops')) return;
      if (delta > 0 && (!m.troopUnlocked(kind) || (siege ? presetSiege(draft.army) >= m.siegeCapacity :
          armySpace(draft.army) + TROOPS[kind].space > m.capacity))) return;
      draft.army[kind] = Math.max(0, (draft.army[kind] ?? 0) + delta);
    }
    this.render();
  }
  private armyPickerMarkup(section: ArmySection) {
    const label = { troops: 'Troops', spells: 'Spells', siege: 'Siege Machines' }[section];
    const kinds = section === 'spells' ? SPELL_ORDER : TROOP_ORDER.filter(k => isSiege(k) === (section === 'siege'));
    const cards = kinds.map(kind => {
      const spell = isSpellKind(kind);
      const entry = spell ? SPELLS[kind] : TROOPS[kind];
      const name = html(entry.name);
      return `<div class="picker-card" data-picker-unit="${kind}">
        ${button(`${this.recipeDraft ? 'draft-add' : spell ? 'brew' : 'train'}:${kind}`, `<img src="${hudAsset(kind)}" alt="" draggable="false"><b class="picker-level"></b><span class="picker-band"><strong class="picker-count"></strong><small>${entry.space}<img src="/assets/hud-native/army-capacity-${section}.webp" alt=""></small></span>`, 'picker-add', `data-repeat aria-label="Add one ${name}"`)}
        ${button(`${spell ? 'spell-info' : 'troop-info'}:${kind}`, '', 'picker-info', `aria-label="About ${name}"`)}
        ${button(`${this.recipeDraft ? 'draft-remove' : spell ? 'remove-spell' : 'remove-troop'}:${kind}`, '', 'picker-remove', `data-repeat aria-label="Remove one ${name}"`)}
      </div>`;
    });
    return `<div class="army-picker-cover"><section class="army-picker" role="dialog" aria-modal="true" aria-labelledby="army-picker-title">
      <div class="picker-head"><h3 id="army-picker-title" tabindex="-1">${label}</h3>
        ${this.recipeDraft ? '' : button(`army-edit:${section}`, 'Catalog', 'picker-more', 'aria-label="Open full army catalog"')}
        <span class="picker-capacity"><img src="/assets/hud-native/army-capacity-${section}.webp" alt=""><b></b></span>
        ${button('army-picker-clear', '', 'picker-trash', `aria-label="Clear ${label.toLowerCase()}"`)}
        ${button('army-picker-close', '', 'picker-close', 'aria-label="Close picker"')}</div>
      <div class="picker-catalog" aria-label="${label} to add">${cards.join('')}</div>
      </section></div>`;
  }
  private get armyPopupOpen() {
    return !!(this.quickArmyOpen || this.armyPicker || this.recipeDraft?.picker || this.vacantArmySlot !== null);
  }
  private positionArmyPicker() {
    const cover = this.drawerEl.querySelector<HTMLElement>('.army-picker-cover');
    const popup = cover?.querySelector<HTMLElement>('.army-picker');
    const hero = this.recipeDraft?.picker;
    const anchor = this.quickArmyOpen ? this.drawerEl.querySelector('.army-quick') : this.vacantArmySlot !== null ? this.drawerEl.querySelector(`[data-action="army-open-vacancy:${this.vacantArmySlot}"]`) : hero
      ? this.drawerEl.querySelector(`[data-action="draft-hero-open:${hero.slot},${hero.field}"]`)
      : this.drawerEl.querySelector(`.group-${this.armyPicker} .army-group-roster`);
    if (!cover || !popup || !anchor) return;
    const bounds = cover.getBoundingClientRect();
    if (hero || this.vacantArmySlot !== null) syncRecipeHeroScroll(popup);
    const target = anchor.getBoundingClientRect();
    const scale = bounds.width / cover.clientWidth || 1;
    const x = (target.left + target.width / 2 - bounds.left) / scale;
    if (this.quickArmyOpen) {
      // The menu's up arrow replaces the tab's down arrow while the list is open.
      popup.style.left = `${Math.max(0, Math.min(x - popup.offsetWidth * .90, cover.clientWidth - popup.offsetWidth))}px`;
      popup.style.top = `${Math.max(0, Math.min((target.top + target.height / 2 - bounds.top) / scale - popup.offsetHeight * .073, cover.clientHeight - popup.offsetHeight))}px`;
      return;
    }
    const above = (target.top - bounds.top) / scale;
    const below = (target.bottom - bounds.top) / scale;
    const gap = 7;
    const roomBelow = cover.clientHeight - below;
    const opensBelow = roomBelow >= popup.offsetHeight + gap || roomBelow >= above;
    const left = Math.max(2, Math.min(x - popup.offsetWidth / 2, cover.clientWidth - popup.offsetWidth - 2));
    const top = opensBelow ? below + gap : above - popup.offsetHeight - gap;
    popup.style.left = `${left}px`;
    popup.style.top = `${Math.max(2, Math.min(top, cover.clientHeight - popup.offsetHeight - 2))}px`;
    popup.style.setProperty('--picker-arrow', `${Math.max(18, Math.min(x - left, popup.offsetWidth - 18))}px`);
    popup.classList.toggle('opens-below', opensBelow);
  }
  /** Patch live values in place so holding a portrait or scrolling its catalog keeps the original touch target. */
  private updateArmyPicker() {
    const sheet = this.drawerEl.querySelector<HTMLElement>('.army-overview');
    if (!sheet) return;
    const section = this.armyPicker;
    sheet.querySelectorAll<HTMLElement>('.drawer-head,.drawer-foot,.army-group,.army-boosts,.army-roster-clear').forEach(el => { el.inert = this.armyPopupOpen; });
    if (this.quickArmyOpen || this.recipeDraft?.picker || this.vacantArmySlot !== null) { this.positionArmyPicker(); return; }
    if (!section) return;
    const popup = sheet.querySelector<HTMLElement>('.army-picker');
    if (!popup) return;
    const m = this.model;
    const draft = this.recipeDraft?.recipe;
    const [used, max] = section === 'spells' ? [draft ? spellSpace(draft.spells) : m.spellHousing + m.queuedSpellHousing, m.spellCapacity] :
      section === 'siege' ? [draft ? presetSiege(draft.army) : m.siegeCount, m.siegeCapacity] : [draft ? armySpace(draft.army) : m.armySize + m.queuedSize, m.capacity];
    setText(popup.querySelector('.picker-capacity b'), `${used}/${max}`);
    popup.querySelector<HTMLButtonElement>('.picker-trash')!.disabled = used === 0;
    popup.querySelectorAll<HTMLElement>('[data-picker-unit]').forEach(tile => {
      const kind = tile.dataset.pickerUnit as TroopKind | SpellKind;
      const spell = isSpellKind(kind);
      const entry = spell ? SPELLS[kind] : TROOPS[kind];
      const count = spell ? (draft ?? m.state).spells[kind] : (draft ?? m.state).army[kind];
      const level = spell ? m.armySpellLevel(kind) : m.troopDisplayLevel(kind) + m.armyLevel(kind) - m.troopLevel(kind);
      const issue = spell ? m.spellTrainingIssue(kind) : m.troopTrainingIssue(kind);
      const full = max - used < (section === 'siege' ? 1 : entry.space);
      tile.classList.toggle('picker-locked', !!issue);
      const add = tile.querySelector<HTMLButtonElement>('.picker-add')!;
      add.disabled = !!issue || full;
      add.title = issue?.message ?? (full ? 'Not enough housing space' : `Add ${entry.name} · Hold to repeat`);
      const remove = tile.querySelector<HTMLButtonElement>('.picker-remove')!;
      remove.hidden = remove.disabled = !count;
      setText(tile.querySelector('.picker-level'), String(level));
      setText(tile.querySelector('.picker-count'), count ? `×${count}` : '');
    });
    this.positionArmyPicker();
  }
  private clearArmyRoster(section: ArmySection | 'castle') {
    const draft = this.recipeDraft?.recipe;
    if (!draft) {
      if (section === 'castle') this.model.setCastleRequest(undefined);
      else this.model.clearArmy(section);
      return;
    }
    if (section === 'castle') delete draft.castle;
    else if (section === 'spells') draft.spells = emptySpells();
    else for (const kind of TROOP_ORDER) if (isSiege(kind) === (section === 'siege')) draft.army[kind] = 0;
    this.render();
  }
  private liveHeroChoices(): ArmyPreset {
    const m = this.model;
    return { name: 'My Army', army: m.state.army, spells: m.state.spells,
      heroes: m.heroLineup.map(kind => m.currentPresetHero(kind)) };
  }
  private armyOverview() {
    const m = this.model;
    const draft = this.recipeDraft?.recipe;
    const { army, spells: spellBook } = draft ?? m.state;
    const card = (kind: TroopKind | SpellKind, count: number, requested = false, receivedLevel?: number) => {
      const spell = isSpellKind(kind);
      const name = spell ? SPELLS[kind].name : TROOPS[kind].name;
      const trained = spell ? m.spellLevel(kind) : m.troopLevel(kind);
      const prepared = spell ? m.armySpellLevel(kind) : m.armyLevel(kind);
      const level = receivedLevel ?? (spell ? prepared : m.troopDisplayLevel(kind) + prepared - trained);
      const max = spell ? SPELL_LEVELS[kind].length : maxTroopLevel(kind) + (receivedLevel === undefined ? 0 : superLevelOffset(kind));
      const badge = receivedLevel === undefined && prepared > trained ? 'boost' : level >= max ? 'max' : 'regular';
      const detail = requested ? `${count} requested` : `level ${level}, ${count} ${receivedLevel === undefined ? 'ready' : 'received'}`;
      return `<span class="army-slot${spell ? ' army-spell-slot' : ''}${requested && !draft ? ' castle-missing' : ''}" role="img" aria-label="${html(name)}, ${detail}"><img src="${hudAsset(kind)}" alt="${html(name)}" draggable="false">${requested ? '' : `<b class="unit-level-${badge}">${level}</b>`}<strong>${requested && !draft ? 'x' : '×'}${count}</strong></span>`;
    };
    const troops = (siege: boolean) => TROOP_ORDER.filter(k => !!army[k] && isSiege(k) === siege)
      .map(k => card(k, army[k])).join('');
    const spells = SPELL_ORDER.filter(k => spellBook[k]).map(k => card(k, spellBook[k])).join('');
    const gear = m.gear;
    const lineup = draft ? draft.heroes?.map(hero => hero.kind) ?? [] : m.heroLineup;
    const heroes = draft ? recipeHeroRoster(m, draft) : lineup.map(kind => {
      const level = m.battleHeroLevel(kind);
      const upgrading = (m.heroProgress(kind)?.upgradeEnd ?? 0) > m.clock;
      const pet = m.petProgress.assigned[kind];
      const loadout = (gear.loadouts[kind] ?? []).filter(slug => gear.levels[slug] !== undefined);
      const items = loadout.map(slug => button(`native-slot:${slug}`, nativeItemImage(slug),
        `army-equipped rarity-${itemRarity(slug).toLowerCase()}`, `aria-label="Edit ${html(nativeItemName(slug))}, level ${gear.levels[slug]}"`)).join('');
      const portrait = button(`heroes:${kind}`,
        `${heroPortraitMarkup('army', kind, m.reducedMotion, true)}<b class="army-hero-level hero-level-badge${level > (m.heroProgress(kind)?.level ?? level) ? ' hero-level-boost' : ''}">${level}</b>`,
        'army-hero-inspect', `aria-label="Edit ${HERO_SOURCE[kind]}, level ${level}${upgrading ? ', upgrading' : ''}"`);
      const mode = kind === 'warden' ? `<img class="army-warden-mode" src="/assets/hud-native/army-warden-${m.wardenMode}.webp" alt="Grand Warden in ${m.wardenMode} mode">` : '';
      const companion = pet ? button(`pets:${pet}`, `<img class="army-hero-pet" src="/assets/hud-native/army-pet-${pet}.webp" alt="${PET_DISPLAY[pet]}">`,
        'army-pet-open', `aria-label="Edit ${PET_DISPLAY[pet]}, level ${m.battlePetLevel(pet)}"`) : '';
      return `<span class="army-hero${upgrading ? ' hero-upgrading' : ''}" role="group" aria-label="${HERO_SOURCE[kind]}">${portrait}${upgrading ? '<img class="army-upgrade-badge" src="/assets/hud-native/army-hero-upgrading.webp" alt="Upgrading">' : ''}${mode}${companion}<span class="army-equipment">${items}</span></span>`;
    }).join('');
    const vacancies = draft ? '' : Array.from({ length: Math.max(0, m.heroSlotCount - lineup.length) }, (_, offset) => {
      const slot = lineup.length + offset;
      return button(`army-open-vacancy:${slot}`, '', 'army-hero army-vacant-hero', `aria-label="Add hero to army slot ${slot + 1}"`);
    }).join('');
    const availableHeroes = draft ? lineup.length : lineup.filter(k => (m.heroProgress(k)?.upgradeEnd ?? 0) <= m.clock).length;
    const boost = (item: 'power-potion' | 'hero-potion', label: string) => {
      const def = MAGIC_ITEMS[item];
      const kind = item === 'power-potion' ? 'army' : 'heroes';
      const left = m.boostLeft(kind);
      const timer = left ? `<small data-boost-end="${m.state.boosts![kind]!.end}">${time(left)}</small>` : '';
      return button(`army-boost:${item}`, `<span>${label}${timer}</span>${def.icon ? `<img src="/${def.icon.path}" alt="">` : ''}`, 'army-boost', `aria-label="${label}" ${m.magicItemCount(item) || left ? '' : 'disabled'}`);
    };
    const castle = m.clanCastle;
    const request = draft ? draft.castle : m.state.castleRequest;
    const stock = draft ? [] : m.state.castleStock ?? [];
    const offer = castleReinforcements(castle?.level ?? 0, request, stock);
    const requestedCards = draft && request
      ? [...request.troops, ...request.spells].map(([kind, count]) => card(kind, count, true))
      : offer.missing.map(({ kind, count }) => card(kind, count, true));
    const castleCardCount = stock.length + requestedCards.length;
    const requestCards = [...stock.map(entry => card(entry.kind, entry.count, false, entry.level)), ...requestedCards].join('');
    const requestedSpaces = draft && request ? castleSpace(request) : offer.used;
    const limits = castleCapacity(castle?.level ?? 0);
    const castleCapacityText = (['troops', 'spells', 'siege'] as const).filter(kind => limits[kind] > 0)
      .map(kind => `<span class="army-castle-capacity"><img src="/assets/hud-native/castle-select-summary-${kind}.webp" alt="${kind}">${requestedSpaces[kind]}/${limits[kind]}</span>`).join('');
    const troopCount = draft ? armySpace(army) : m.armySize;
    const spellCount = draft ? spellSpace(spellBook) : m.spellHousing;
    const siegeCount = draft ? presetSiege(army) : m.siegeCount;
    const group = (kind: string, title: string, amount: string, content: string, action?: string) => {
      const hasSpace = (kind === 'troops' && troopCount < m.capacity) ||
        (kind === 'spells' && spellCount < m.spellCapacity) || (kind === 'siege' && siegeCount < m.siegeCapacity) ||
        (kind === 'castle' && castle && ((!draft && offer.missing.length > 0) || requestedSpaces.troops < limits.troops ||
          requestedSpaces.spells < limits.spells || requestedSpaces.siege < limits.siege));
      const warning = kind === 'heroes' && availableHeroes < m.heroSlotCount ? armyActions.heroes : hasSpace ? armyActions.space : '';
      const marker = warning ? `<img class="army-capacity-warning" src="/assets/hud-native/army-capacity-warning.webp" alt="${html(warning)}" title="${html(warning)}">` : '';
      const roster = kind === 'castle' && castleCardCount > 1
        ? `<span class="castle-cards" style="--castle-prior-cards:${castleCardCount - 1}">${content}</span>` : content;
      const body = `<span class="army-group-title"><img src="/assets/hud-native/army-capacity-${kind}.webp" alt=""><span class="army-group-name">${title}</span><b id="army-amount-${kind}">${amount}${marker}</b></span><span class="army-group-roster" id="army-roster-${kind}">${roster}</span>`;
      return action ? button(action, body, `army-group group-${kind}`, `aria-label="Edit ${title}" aria-describedby="army-amount-${kind} army-roster-${kind}"`)
        : `<section class="army-group group-${kind}" aria-label="${title}">${body}</section>`;
    };
    const clear = (section: ArmySection | 'castle', populated: boolean) => {
      const label = { troops: 'troops', spells: 'spells', siege: 'siege machines', castle: 'requested reinforcements' }[section];
      return button(`army-roster-clear:${section}`, '', `army-roster-clear clear-${section}`,
        `aria-label="Clear ${label} from ${draft ? 'recipe' : 'My Army'}"${populated ? '' : ' disabled'}`);
    };
    const hint = (text: string) => `<small>${text}</small>`;
    const facilityHint = (kind: 'spellfactory' | 'workshop' | 'herohall') =>
      hint(m.townhallLevel < unlockTownHall(kind)
        ? `Unlocks at Town Hall ${unlockTownHall(kind)}` : `Build the ${BUILDINGS[kind].name}`);
    const attack = this.regularReview ? 'regular-start' : this.repeatAttack ? 'repeat-adjusted-attack' :
      this.armyReturn && this.armyReturn.panel !== 'battle-log' ? 'close-drawer' : 'army-battle-modes';
    const canAttack = m.armyReady && m.armySize + m.queuedSize <= m.capacity && m.spellHousing + m.queuedSpellHousing <= m.spellCapacity;
    return {
      body: '<div class="drawer-body army-overview-body">',
      items: [
        ...(draft ? [] : [`<div class="army-boosts">${boost('power-potion', 'Boost Army')}${boost('hero-potion', 'Boost Heroes')}</div>`]),
        group('heroes', 'Heroes', m.heroHall ? `${availableHeroes}/${m.heroSlotCount}` : '', (heroes + vacancies) || (m.heroHall ? hint(draft ? 'No heroes in this recipe' : 'Tap to edit') : facilityHint('herohall'))),
        group('troops', 'Troops', `${troopCount}/${m.capacity}`, troops(false) || hint('Tap to edit'), 'army-pick:troops'),
        group('spells', 'Spells', m.spellCapacity ? `${spellCount}/${m.spellCapacity}` : '', spells || (m.spellCapacity ? hint('Tap to edit') : facilityHint('spellfactory')), m.spellCapacity || spells ? 'army-pick:spells' : undefined),
        group('siege', 'Siege Machines', m.siegeCapacity ? `${siegeCount}/${m.siegeCapacity}` : '', troops(true) || (m.siegeCapacity ? hint('Tap to edit') : facilityHint('workshop')), m.siegeCapacity || m.siegeCount ? 'army-pick:siege' : undefined),
        group('castle', 'Clan Castle', castleCapacityText, requestCards || hint(castle ? 'Tap to edit' : 'Rebuild the Clan Castle'), castle ? 'castle-select-open' : undefined),
        clear('troops', troopCount > 0 || (!draft && m.state.queue.some(item => !isSiege(item.kind)))),
        ...(m.spellCapacity || spellCount ? [clear('spells', spellCount > 0 || (!draft && m.queuedSpellCount > 0))] : []),
        ...(m.siegeCapacity || siegeCount ? [clear('siege', siegeCount > 0 || (!draft && m.state.queue.some(item => isSiege(item.kind))))] : []),
        ...(castle || request ? [clear('castle', !!(request?.troops.length || request?.spells.length))] : []),
        ...(castle && !draft ? [button('castle-buy-open', `<span>${offer.price || castleLabels.add}</span>`, 'army-castle-add',
          `aria-label="Add Clan Castle reinforcements${offer.price ? ' for ' + offer.price + ' Raid Medals' : ''}"`),
          button('castle-request', '', 'army-castle-request', 'aria-label="Request Clan Castle reinforcements"')] : []),
        ...(this.armyPicker ? [this.armyPickerMarkup(this.armyPicker)] : []),
        ...(this.quickArmyOpen ? [this.quickArmyMenu()] : []),
        ...(this.vacantArmySlot !== null ? [recipeHeroPickerMarkup(m, this.liveHeroChoices(), { slot: lineup.length, field: 'hero' })] : []),
        ...(draft && this.recipeDraft?.picker ? [recipeHeroPickerMarkup(m, draft, this.recipeDraft.picker)] : []),
      ],
      foot: draft ? `<footer class="drawer-foot army-overview-foot">${button('preset-edit-save', 'Save', 'army-attack')}</footer>` : `<footer class="drawer-foot army-overview-foot">${button(attack,
        attack === 'army-battle-modes' ? 'Battle' : html(armyActions.attack),
        `army-attack army-field-action ${attack === 'army-battle-modes' ? 'army-battle-map' : 'army-start-battle'}${!m.reducedMotion && canAttack ? ' animated' : ''}`,
        canAttack ? '' : 'disabled title="Prepare an army to attack"')}</footer>`,
    };
  }
  /** Sticky live summary strip of prepared troops and spells with 1-tap removal. */
  private armyOverviewStrip() {
    const m = this.model;
    const preparedTroops = TROOP_ORDER.filter((k) => m.state.army[k] > 0);
    const preparedSpells = SPELL_ORDER.filter((k) => m.state.spells[k] > 0);
    const overviewChips = [
      ...preparedTroops.map(
        (k) =>
          `<button class="army-chip" data-action="remove-troop:${k}" aria-label="Remove one ${TROOPS[k].name} (${m.state.army[k]} ready)" title="Tap to remove 1 ${TROOPS[k].name}"><img src="${hudAsset(k)}" alt="" draggable="false"><b>×${m.state.army[k]}</b><span class="army-chip-minus" aria-hidden="true">−</span></button>`,
      ),
      ...preparedSpells.map(
        (k) =>
          `<button class="army-chip spell" data-action="remove-spell:${k}" aria-label="Remove one ${SPELLS[k].name} (${m.state.spells[k]} ready)" title="Tap to remove 1 ${SPELLS[k].name}"><img src="${hudAsset(k)}" alt="" draggable="false"><b>×${m.state.spells[k]}</b><span class="army-chip-minus" aria-hidden="true">−</span></button>`,
      ),
    ];
    const spellCapacity = m.spellCapacity;
    const siegeCapacity = m.siegeCapacity;
    return `<div class="army-overview-bar" aria-label="Prepared army summary"><div class="army-overview-meta"><span class="army-overview-title">CURRENT ARMY</span><small>${m.armySize}/${m.capacity} troops${spellCapacity ? ` · ${m.spellHousing}/${spellCapacity} spells` : ''}${siegeCapacity ? ` · ${m.siegeCount}/${siegeCapacity} siege` : ''}</small></div><div class="army-overview-chips">${overviewChips.length ? overviewChips.join('') : '<span class="army-overview-empty">No troops or spells prepared yet — tap + Add below</span>'}</div></div>`;
  }
  private army() {
    const m = this.model;
    const fills = new Map<string, ArmyFill>();
    const fill = (action: string, room: number, description: string) => {
      fills.set(action, { room, description });
      return button(action, 'Fill', 'game-btn stone shop-buy tiny', 'data-army-fill');
    };
    const upgradingFacilities = (['barracks', 'spellfactory'] as const)
      .filter((kind) =>
        m.state.buildings.some((b) => b.kind === kind && !b.constructing && !!b.upgradeEnd),
      )
      .map((kind) => BUILDINGS[kind].name);
    const preparationLabel = upgradingFacilities.length
      ? 'Free &amp; instant during upgrades'
      : 'Free &amp; instant preparation';
    const troopSpace = m.capacity - m.armySize - m.queuedSize;
    const spellCapacity = m.spellCapacity;
    const spellSpaceLeft = spellCapacity - m.spellHousing;
    const spellRoomSpace = spellSpaceLeft - m.queuedSpellHousing;
    const siegeCount = m.siegeCount;
    const siegeCapacity = m.siegeCapacity;
    const overTroops = troopSpace < 0;
    const overSpells = spellRoomSpace < 0;
    const overCapacity = overTroops || overSpells;
    const repeat = this.repeatAttack;
    const attack = repeat
      ? button(
          'repeat-adjusted-attack',
          repeat.ladder ? 'Find next match' : `Attack ${html(campaignStage(repeat.index, repeat.catalog).name)}`,
          'game-btn green',
          m.armyReady && !overCapacity ? '' : 'disabled',
        )
      : '';
    const power = m.boostLeft('army');
    const preparationNote = power
      ? `Power Potion · <b data-boost-end="${m.state.boosts!.army!.end}">${time(power)}</b> left · troops and spells fight at their Town Hall maximum`
      : overCapacity
        ? overTroops && overSpells
          ? 'Your army is kept. Deploy or remove troops and spells to make room.'
          : overSpells
            ? 'Your army is kept. Deploy or remove spells to make room.'
            : 'Your troops are kept. Deploy or remove troops to make room.'
        : upgradingFacilities.length
          ? `${upgradingFacilities.join(' and ')} upgrading`
          : 'Rage and Healing use 2 spell spaces · Lightning uses 1';
    const troopTile = (k: TroopKind) => {
      const level = m.armyLevel(k);
      const researchLevel = m.troopLevel(k);
      const d = m.troopStats(k, level),
        direct = !troopSummonsOnly(nativeUnitStats(k, level)),
        launcher =
          k === 'trooplauncher' && (!m.battle || m.battle.nativeTroopLauncherFriendly)
            ? troopLauncherStats(level)
            : undefined,
        hit =
          k === 'superdragon' && (!m.battle || m.battle.nativeSuperDragonBurst)
            ? damageNumber(superDragonBurstStats(level).damage)
            : k === 'flameflinger' && (!m.battle || m.battle.nativeFlameFlingerBursts)
              ? damageNumber(flameFlingerBurstStats(level).damage)
              : d.damage;
      const boostEnd = m.state.superBoosts?.[k] ?? 0;
      const boostStatus =
        boostEnd > m.clock && superOriginal(k)
          ? `<small class="boost-left">${icon('Clock3', 11)} Boosted · <b data-boost-end="${boostEnd}">${time((boostEnd - m.clock) / 1000)}</b> left</small>${
              this.superCancelConfirm?.kind === k && this.superCancelConfirm.end === boostEnd
                ? `<small>Remove all prepared ${d.name} troops and end the boost without a refund?</small>${button('super-cancel-keep', 'Keep boost', 'game-btn stone shop-buy')}${button(`super-cancel-confirm:${k}`, 'Confirm cancellation', 'game-btn red shop-buy')}`
                : button(`super-cancel-request:${k}`, 'Cancel boost', 'game-btn stone shop-buy')
            }`
          : '';
      const issue = m.troopTrainingIssue(k);
      const unlocked = !issue;
      const superBase = superOriginal(k);
      const boostTownHall = m.superMinimumTownHall(k);
      const boostRequirementsMet =
        superBase && m.townhallLevel >= boostTownHall && m.troopLevel(superBase) >= superMinimum(k);
      const boostCapacity =
        boostRequirementsMet && boostEnd <= m.clock ? m.superBoostCapacityIssue(k) : null;
      const siege = isSiege(k);
      const room =
        m.battle || !unlocked
          ? 0
          : siege
            ? Math.max(0, siegeCapacity - siegeCount)
            : unitsThatFit(troopSpace, TROOPS[k].space);
      const blocked = !unlocked || (siege ? siegeCount >= siegeCapacity : d.space > troopSpace);
      const missingSpace = d.space - troopSpace;
      const capacityLabel = siege
        ? siegeCount >= siegeCapacity ? 'Reserve full' : null
        : missingSpace > 0
          ? `${missingSpace} more space${missingSpace === 1 ? '' : 's'}`
          : null;
      const addHint =
        issue?.message ??
        (capacityLabel
          ? siege
            ? 'Remove a Siege Machine or upgrade the Workshop to make room.'
            : 'Remove troops or upgrade an Army Camp to make room.'
          : 'Hold to keep adding');
      return `<article class="shop-tile army-tile ${unlocked ? '' : 'army-locked'}" data-army-category="troops" data-army-tier="${superBase ? 'super' : siege ? 'siege' : troopFacility(k) === 'darkbarracks' ? 'dark' : 'elixir'}"><div class="shop-tile-art"${blocked ? '' : ` data-add="train:${k}" data-repeat`}><img src="${hudAsset(k)}" alt="" draggable="false">${d.flying ? '<span class="air-tag">AIR</span>' : ''}</div><h3>${d.name} ${level > researchLevel ? `<small class="potion-level" title="Power Potion">★${m.troopDisplayLevel(k) + level - researchLevel}</small>` : `<small>★${m.troopDisplayLevel(k)}</small>`}</h3>${button(`troop-info:${k}`, `${icon('Info', 13)} ${direct ? d.role : 'SUMMONER'}`, 'troop-info-button', `aria-label="About ${d.name}"`)}<small class="shop-count">${icon('Heart', 11)} ${d.hp} ${launcher ? `${icon('Sparkles', 11)} ${launcher.count} barrels` : direct ? `${icon('Swords', 11)} ${hit}` : `${icon('Sparkles', 11)} Summons`} ${icon('Users', 11)} ${d.space}</small>${boostStatus}${superOriginal(k) && !unlocked && m.magicItemCount('super-potion') ? button(`super-potion:${k}`, `Boost · Super Potion (${m.magicItemCount('super-potion')})`, 'game-btn blue shop-buy', boostCapacity || !boostRequirementsMet ? 'disabled' : '') : ''}${superOriginal(k) && !unlocked ? button(`boost-super:${k}`, `Boost · ${Number(superLicence(k)?.ResourceCost).toLocaleString()} dark · 3 days`, 'game-btn purple shop-buy', boostCapacity || !boostRequirementsMet ? 'disabled' : '') + `<small>TH${boostTownHall} · ${TROOPS[superOriginal(k)!].name} level ${superMinimum(k)}</small>` : ''}${boostCapacity ? `<small>${html(boostCapacity)}</small>` : ''}${button(`train:${k}`, issue ? `${icon('LockKeyhole', 13)} ${html(issue.label)}` : capacityLabel ?? '+ Add', `game-btn ${blocked ? 'stone' : 'green'} shop-buy`, `${blocked ? 'disabled' : ''} data-repeat title="${html(addHint)}"`)}<span class="army-bulk">${button(`train-five:${k}`, `×5`, 'game-btn stone shop-buy tiny', blocked || siege || d.space * 5 > troopSpace ? 'disabled' : '')}${fill(`train-fill:${k}`, room, `Fill: add ${room} ${d.name}${siege ? '' : `, ${room * d.space} housing space${room * d.space === 1 ? '' : 's'}`}`)}</span><span class="army-bulk">${button(`remove-troop:${k}`, `${icon('Minus', 12)} Remove`, 'army-remove', `aria-label="Remove one ${d.name}" data-repeat ${m.state.army[k] ? '' : 'disabled'}`)}${button(`remove-all-troop:${k}`, 'All', 'army-remove', `aria-label="Remove every ${d.name}" ${m.state.army[k] > 1 ? '' : 'disabled'}`)}</span><small class="shop-note"><b data-army-count="troop:${k}">${m.state.army[k]}</b> ready · ${siege ? `Siege reserve ${siegeCount}/${siegeCapacity} · one per battle` : `${d.space} space${d.space === 1 ? '' : 's'}`}</small></article>`;
    };
    const spellTile = (k: SpellKind) => {
      const level = m.armySpellLevel(k),
        d = m.spellStats(k, level);
      const issue = m.spellTrainingIssue(k);
      const unlocked = !issue;
      const room = m.battle || !unlocked ? 0 : unitsThatFit(spellRoomSpace, SPELLS[k].space);
      const blocked = !unlocked || d.space > spellSpaceLeft;
      return `<article class="shop-tile army-tile ${unlocked ? '' : 'army-locked'}" data-army-category="spells"><div class="shop-tile-art"${blocked || !spellCapacity ? '' : ` data-add="brew:${k}" data-repeat`}><img src="${hudAsset(k)}" alt="" draggable="false"></div><h3>${d.name.replace(' Spell', '')} ${level > m.spellLevel(k) ? `<small class="potion-level" title="Power Potion">★${level}</small>` : `<small>★${level}</small>`}</h3>${button(`spell-info:${k}`, `${icon('Info', 13)} ${d.role}`, 'troop-info-button', `aria-label="About ${d.name}"`)}<small class="shop-count">${d.effect}</small>${button(`brew:${k}`, issue ? `${icon('LockKeyhole', 13)} ${html(issue.label)}` : '+ Add', `game-btn ${blocked || !spellCapacity ? 'stone' : 'green'} shop-buy`, `${blocked || !spellCapacity ? 'disabled' : ''} data-repeat title="${html(issue?.message ?? 'Hold to keep adding')}"`)}${fill(`brew-fill:${k}`, room, `Fill: add ${room} ${d.name}, ${room * d.space} spell space${room * d.space === 1 ? '' : 's'}`)}<span class="army-bulk">${button(`remove-spell:${k}`, `${icon('Minus', 12)} Remove`, 'army-remove', `aria-label="Remove one ${d.name}" data-repeat ${m.state.spells[k] ? '' : 'disabled'}`)}${button(`remove-all-spell:${k}`, 'All', 'army-remove', `aria-label="Remove every ${d.name}" ${m.state.spells[k] > 1 ? '' : 'disabled'}`)}</span><small class="shop-note"><b data-army-count="spell:${k}">${m.state.spells[k]}</b> ready · ${d.space} spell space${d.space === 1 ? '' : 's'}</small></article>`;
    };
    const troopTiles = TROOP_ORDER.filter((k) => this.armyShown(k, false)).map(troopTile);
    const spellTiles = SPELL_ORDER.filter((k) => this.armyShown(k, true)).map(spellTile);
    return {
      body: '<div class="drawer-body army-strip">',
      fills,
      items: [
        `<div class="army-actions modern-army-actions" role="toolbar" aria-label="Army actions">${armyAction('heroes', 'ShieldCheck', 'Heroes', 'blue')}${armyAction('progression', 'Layers', 'Progression', 'stone')}${armyAction('army-presets', 'Save', 'Quick armies', 'green')}${armyAction('retrain', 'RotateCcw', 'Last army', 'stone', !m.state.lastArmy)}${armyAction('research', 'FlaskConical', 'Research', 'blue')}${armyAction('practice', 'Swords', 'Practice', 'blue', !m.armyReady)}${armyAction('clear-army', 'X', 'Clear army', 'stone', !(m.armySize || m.siegeCount || m.spellCount))}</div>`,
        ...troopTiles,
        ...(troopTiles.length && spellTiles.length
          ? ['<span class="tray-divider tall"></span>']
          : []),
        ...spellTiles,
        ...(troopTiles.length || spellTiles.length
          ? []
          : [
              `<p class="army-empty">No troops or spells match. ${button('army-filter-clear', 'Clear filters', 'replay-link')}</p>`,
            ]),
      ],
      foot: `<footer class="drawer-foot ${overCapacity ? 'army-over-capacity' : ''}">${icon(overCapacity ? 'UsersRound' : 'Check', 17)} ${overCapacity ? 'Over capacity' : preparationLabel} <span>${preparationNote}</span>${attack}</footer>`,
    };
  }

  private hallWeaponUpgrade() {
    const m = this.model, offer = this.hallWeaponReview;
    if (!offer) return '';
    const { current, level, hallLevel, cost, resource: currency } = offer;
    const { labels, portraits } = weaponSource;
    if (this.panel === 'hall-weapon-hammer') {
      const item = MAGIC_ITEMS['hammer-of-building'];
      const available = m.townHallWeaponOffer(offer.id)?.key === offer.key && m.magicItemCount('hammer-of-building') > 0;
      const busy = m.busy >= m.builders;
      const text = labels.hammerText.replace('<booster>', item.name).replace('<item>', `${labels.name} (Level ${level})`);
      const prompt = !available ? 'This weapon upgrade is no longer available.' : busy ? 'All builders are busy.' : text;
      return `<div class="modal-backdrop opening-form-backdrop"><section class="native-gem-dialog job-book-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title">${html(labels.hammerTitle)}</h2><p class="gem-dialog-text">${html(prompt)}</p>
        <button class="gem-dialog-close" data-action="close" aria-label="Close"></button>
        <button class="gem-dialog-buy" data-action="hall-weapon-commit:${offer.key}" aria-label="Use one Hammer of Building for Inferno Artillery level ${level}"${available && !busy ? '' : ' disabled'}><span>1</span><img src="/${item.icon!.path}" alt=""></button>
        </section></div>`;
    }
    const dps = (tier: number) => {
      const w = nativeWeapon('townhall', hallLevel, { weaponLevel: tier })!;
      return w.damage * w.burst / w.interval;
    };
    const before = dps(current), after = dps(level);
    const missing = m.state[currency] < cost;
    const capacity = missing && cost > m.resourceCap(currency);
    const storage = capacity && m.buildings.find(b => b.kind === 'goldstorage' && !b.constructing);
    const reason = m.townHallWeaponOffer(offer.id)?.key !== offer.key ? 'This weapon upgrade is no longer available.'
      : m.busy >= m.builders ? 'All builders are busy.'
      : capacity ? 'Increase your Gold Storage capacity first.' : '';
    return `<div class="modal-backdrop opening-form-backdrop"><section class="opening-hall-window cannon-upgrade-window hall-weapon-review" role="dialog" aria-modal="true" aria-labelledby="weapon-upgrade-title">
      <h2 id="weapon-upgrade-title">${html(openingForms.upgrade.replace('<number>', String(level)))}</h2>
      <button class="opening-hall-close" data-action="close" aria-label="Close"></button>
      <div class="hall-preview"><strong>${html(labels.name)}</strong><img src="/${portraits[level - 1]}" alt="${html(labels.name)} level ${level}"></div>
      <div class="hall-stats"><img src="/assets/hud-native/info-damage.webp" alt=""><div class="hall-stat"><i style="width:${100 * before / after}%"></i>
        <b>${html(labels.upgradeDps.replace('<old>', String(before)).replace('<num>', String(after - before)))}</b></div></div>
      <p class="hall-timer">${html(openingForms.time)}<b>${shieldTime(offer.seconds * 1000)}</b></p>
      <p class="weapon-description">${html(labels.description)}</p>
      ${reason ? `<p class="weapon-requirement" id="weapon-requirement" role="status">${html(reason)} ${storage ? button(`select-building:${storage.id}`, 'Show Gold Storage', 'replay-link') : ''}</p>` : ''}
      <button class="opening-cost-button${missing ? ' short' : ''}" data-action="hall-weapon-commit:${offer.key}" aria-label="Upgrade ${html(labels.name)} to level ${level} for ${n(cost)} ${currency}"${reason ? ' disabled aria-describedby="weapon-requirement"' : ''}>${homeAmount(cost)}<img src="/assets/hud-native/shop-${currency}.webp" alt=""></button>
      </section></div>`;
  }
  private hallUpgrade(guided: boolean) {
    const m = this.model, hall = m.townhall!;
    const level = hall.level + 1;
    if (hall.upgradeEnd || !TOWNHALL_TIERS[level - 1]) return '';
    const cost = m.upgradeCost(hall);
    const issue = guided ? null : m.upgradeIssue(hall);
    const required = issue?.requiredBuilding && m.state.buildings.find(b => b.kind === issue.requiredBuilding);
    const canBuyMissing = m.state.gold < cost && cost <= m.resourceCap('gold') && m.busy < m.builders && !issue?.requiredBuilding && !m.townHallMergeIssue();
    const stats = [
      ['Hitpoints', buildingHp('townhall', hall.level), buildingHp('townhall', level)],
      ['Gold storage capacity', townHallCapacity(hall.level, 'gold'), townHallCapacity(level, 'gold')],
      ['Elixir storage capacity', townHallCapacity(hall.level, 'elixir'), townHallCapacity(level, 'elixir')],
    ] as const;
    const rows = stats.map(([label, before, after]) => `<div><span>${label}</span><div class="hall-stat"><i style="width:${100 * before / after}%"></i><b>${n(before)} + ${n(after - before)}</b></div></div>`).join('');
    const unlocks = Object.entries(TOWNHALL_TIERS[level - 1].counts).flatMap(([name, total]) => {
      const added = total - sourceCount(name, hall.level);
      if (added <= 0) return [];
      const kind = BUILDING_KEYS.find(key => SOURCE_NAME[key] === name);
      return kind ? [`<li title="${html(BUILDINGS[kind].name)}"><img src="${hudAsset(kind, 1)}" alt="${html(BUILDINGS[kind].name)}"><b>×${added}</b></li>`] : [];
    }).join('');
    return `<div class="modal-backdrop opening-form-backdrop"><section class="opening-hall-window" role="dialog" aria-modal="true" aria-labelledby="hall-upgrade-title">
      <h2 id="hall-upgrade-title">${html(openingForms.upgrade.replace('<number>', String(level)))}</h2>
      <button class="opening-hall-close" data-action="close" aria-label="Close"></button>
      <div class="hall-preview"><strong>Town Hall</strong><img src="${hudAsset('townhall', level)}" alt=""></div>
      <div class="hall-stats">${rows}</div><p class="hall-timer">${html(openingForms.time)}<b>${time(m.upgradeSeconds(hall))}</b></p>
      <div class="hall-unlocks"><strong>${html(openingForms.unlocks)}</strong><ul tabindex="0" aria-label="Upgrade unlocks">${unlocks}</ul></div>
      ${issue ? `<p class="hall-requirement" id="hall-requirement">${html(issue.reason)} ${required ? button(`select-building:${required.id}`, `Show ${BUILDINGS[required.kind].name}`, 'replay-link') : ''}</p>` : ''}
      <button class="opening-cost-button" data-action="${guided ? 'opening-hall-commit' : `hall-upgrade-commit:${hall.id},${hall.level}`}" aria-label="Upgrade Town Hall for ${n(cost)} gold"${issue ? ' aria-describedby="hall-requirement"' : ''}${issue && !canBuyMissing ? ' disabled' : ''}>${guided ? n(cost) : homeAmount(cost)}<img src="/assets/hud-native/shop-gold.webp" alt=""></button>
    </section></div>`;
  }
  // ----------------------------------------------------------------- modals
  private sceneryWindow() {
    const labels = hallCommands.labels, m = this.model, choice = this.sceneryChoice;
    if (this.panel === 'scenery-preview') return `<section class="scenery-field-preview" role="dialog" aria-modal="true" aria-label="${html(choice.name)} preview">
      ${button('close', 'Back', 'game-btn stone', 'aria-label="Back to Sceneries"')}<h2>${html(choice.name)}</h2></section>`;
    const active = m.activeHomeScenery, owned = choice.townHall <= m.townhallLevel;
    const cards = HOME_SCENERIES.map(row => `<button class="scenery-card" data-action="scenery-choice:${row.id}" aria-pressed="${choice === row}" aria-label="${html(row.name)}${row === active ? ', ' + labels.active : row.townHall > m.townhallLevel ? ', Town Hall ' + row.townHall : ''}">
      <img src="${row.thumbnail}" alt=""><strong>${html(row.name)}</strong>
      <small>${row === active ? html(labels.active) : row.townHall > m.townhallLevel ? 'Town Hall ' + row.townHall : ''}</small></button>`).join('');
    return `<div class="modal-backdrop opening-form-backdrop"><section class="home-scenery-window" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">${html(labels.title)}</h2><button class="scenery-close" data-action="close" aria-label="Close"></button>
      <h3>${html(labels.home)}</h3><div class="scenery-catalog" role="group" aria-label="${html(labels.home)}">${cards}</div>
      ${button(`scenery-apply:${choice.id}`, active === choice ? labels.done : labels.select, 'scenery-apply', owned ? '' : `disabled aria-label="Requires Town Hall ${choice.townHall}"`)}
      ${button('scenery-preview', '', 'scenery-eye', `aria-label="Preview ${html(choice.name)}"`)}
    </section></div>`;
  }
  private modal() {
    if (this.panel === 'castle-purchase' && this.castlePurchase)
      return castlePurchaseMarkup(this.castlePurchase, this.model.clanCastle?.level ?? 0, this.model.state.castleStock ?? [], this.model.state.raidMedals ?? 0);
    if (this.panel === 'castle-selection' && this.castleSelection)
      return castleSelectionMarkup(this.castleSelection, this.model.clanCastle?.level ?? 0);
    if (this.panel === 'research' && (this.model.laboratory || this.model.state.research)) {
      const base = this.researchWindow();
      return this.researchPrompt
        ? `<div class="research-underlay" inert aria-hidden="true">${base}</div>${this.researchPaymentDialog(this.researchPrompt)}`
        : base;
    }
    if (this.panel === 'surrender') return this.surrender();
    if (this.panel === 'guardians') return guardianMenu(this.model, this.guardianReview);
    if (this.panel === 'hall-weapon-upgrade' || this.panel === 'hall-weapon-hammer') return this.hallWeaponUpgrade();
    if (this.panel === 'scout-hero-boost') return scoutingHeroBoostDialog(this.model);
    if (this.panel === 'magic-items') return magicInventory(this.model, this.inventoryItem, this.inventoryReview);
    if (this.panel === 'chiefs-journey') return chiefsJourney(this.model.townhallLevel);
    if (this.panel === 'scenery' || this.panel === 'scenery-preview') return this.sceneryWindow();
    if (this.panel === 'more-settings' || this.panel === 'deployment-bar') return this.deploymentSettings();
    if (this.panel === 'shortfall') {
      const quote = this.shortfallQuote();
      return quote ? this.gemDialog(quote.title, quote.text, quote.total, 'shortfall-buy', quote.label, undefined, quote.expired) : '';
    }
    if (this.fieldJob && (this.panel === 'producer-finish' || this.panel === 'producer-cancel' || this.panel === 'producer-book' || this.panel === 'field-potion')) {
      const { id, revision, book } = this.fieldJob;
      const b = this.model.buildings.find(b => b.id === id);
      const current = b && b.id === this.model.selected && b.upgradeEnd && b.upgradeEnd > this.model.clock && (b.producerJobRevision ?? 0) === revision;
      const name = b ? buildingJobName(b) : '';
      const copy = resourceJobs.labels;
      const action = `${this.panel}-commit:${id},${revision}`;
      const ended = 'This building job has ended.';
      if (this.panel === 'producer-cancel') {
        const quote = current && this.model.buildingCancellation(b);
        const prompt = quote ? (b.improving === 'supercharge' ? copy.charge : copy.upgrade).replace('<item>', name).replace('<number>', String(quote.percent)) : ended;
        const space = quote && quote.credit < quote.refund ? `<small class="gem-dialog-status">Room in storage for ${n(quote.credit)} ${html(GEM_TEXTS[quote.resource])}.</small>` : '';
        return `<div class="modal-backdrop opening-form-backdrop"><section class="native-gem-dialog job-stop-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h2 id="modal-title">${html(copy.title)}</h2><p class="gem-dialog-text">${html(prompt)}</p>${space}
          <button class="job-keep" data-action="close">${copy.cancel}</button><button class="job-stop" data-action="${action}"${quote ? '' : ' disabled'}>${copy.okay}</button></section></div>`;
      }
      if ((this.panel === 'producer-book' && book) || this.panel === 'field-potion') {
        const potion = this.panel === 'field-potion', item = MAGIC_ITEMS[potion ? 'builder-potion' : book!];
        const available = current && (potion ? this.model.magicItemCount('builder-potion') : this.model.booksFor({ building: id }).includes(book!));
        const boost = item.effect;
        const text = potion && 'boost' in boost ? copy.potionText.replace('<multiplier>', String(boost.multiplier)).replace('<time>', shieldTime(boost.seconds * 1000))
          : (b?.constructing ? copy.bookConstruct : copy.bookUpgrade).replace('<item>', name).replace('<booster>', item.name);
        const prompt = current ? text : ended;
        return `<div class="modal-backdrop opening-form-backdrop"><section class="native-gem-dialog job-book-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h2 id="modal-title">${html(potion ? copy.potionTitle : gemDialogSource.finish.title)}</h2><button class="gem-dialog-close" data-action="close" aria-label="Cancel"></button>
          <p class="gem-dialog-text">${html(prompt)}</p>${current && !available ? `<small class="gem-dialog-status">This ${potion ? 'potion' : 'book'} is no longer available.</small>` : ''}
          <button class="gem-dialog-buy" data-action="${action}" aria-label="Use one ${html(item.name)}"${available ? '' : ' disabled'}><span>1</span><img src="/${item.icon!.path}" alt=""></button></section></div>`;
      }
      const gemCopy = gemDialogSource.finish;
      return this.gemDialog(gemCopy.title, current ? (b.constructing ? gemCopy.construct : gemCopy.upgrade).replace('<item>', name) : ended,
        current ? this.model.finishCost(b) : 0, action, `Confirm Finish Now for ${name}`, current ? id : undefined, !current);
    }
    if (this.panel === 'shield-info') return shieldScreen();
    if (this.panel === 'shield-remove') return shieldPrompt('remove');
    if ((this.panel === 'shield-buy' || this.panel === 'shield-detail') && this.inspectedShield)
      return shieldPrompt(this.panel === 'shield-buy' ? 'buy' : 'detail', this.inspectedShield);
    if (this.panel === 'leaderboards') return leagueScreen(this.model.townhallLevel, this.leagueView);
    if (this.panel === 'recipe-choice-info' && this.vacantArmySlot !== null && this.inspectedRecipeChoice)
      return recipeChoiceDetail(this.model, this.liveHeroChoices(), 'hero', this.inspectedRecipeChoice, this.infoPage);
    if (this.panel === 'recipe-choice-info' && this.recipeDraft?.picker && this.inspectedRecipeChoice)
      return recipeChoiceDetail(this.model, this.recipeDraft.recipe, this.recipeDraft.picker.field, this.inspectedRecipeChoice, this.infoPage);
    if (this.panel === 'army-presets' && this.pendingRecipeDelete) {
      return `<div class="modal-backdrop"><section class="modal small-modal recipe-delete-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-recipe-title"><header class="modal-header"><h2 id="delete-recipe-title">Delete recipe?</h2></header><div class="modal-body"><p>Are you sure you want to delete this recipe?</p><strong>${html(this.pendingRecipeDelete.original.name)}</strong><div class="confirm-actions">${button('preset-delete-cancel', 'Cancel', 'game-btn stone')}${button('preset-delete-confirm', 'Delete', 'game-btn red')}</div></div></section></div>`;
    }
    if (this.panel === 'info') {
      const selected = this.model.state.buildings.find(b => b.id === this.model.selected);
      if (selected && isGearable(selected.kind)) return this.defenseInfo(selected, selected.kind);
    }
    if (this.panel === 'producer-upgrade' || this.panel === 'info') {
      const b = this.model.buildings.find(b => b.id === this.model.selected);
      if (b && (isStorage(b.kind) || isCollector(b.kind))) {
        const review = this.panel === 'producer-upgrade';
        return resourceBuildingInfo(this.model, b, hudAsset, this.infoPage, review, () => this.buildingInfoPurchase(b, review));
      }
    }
    if (this.panel === 'producer-charge') {
      const b = this.model.state.buildings.find(b => b.id === this.model.selected);
      return b ? producerChargeReview(this.model, b, hudAsset(b.kind, b.level), this.infoPage, this.chargeHelp) : '';
    }
    if (this.panel === 'producer-boost' && this.producerOffer) {
      const offer = this.producerOffer;
      const b = this.model.state.buildings.find(b => b.id === offer.id);
      if (!b || !isCollector(b.kind)) return '';
      const labels = producerBoost.labels, label = offer.all ? labels.all : labels.single;
      const text = (offer.all ? labels.bulk : labels[b.kind]).replace('<number>', String(offer.targets.length))
        .replace('<time>', `${producerBoost.minutes / 1440}d`);
      const short = this.model.state.gems < offer.cost;
      return `<div class="modal-backdrop opening-form-backdrop"><section class="producer-purchase" role="dialog" aria-modal="true" aria-labelledby="producer-title">
        <h2 id="producer-title">${html(labels.title)}</h2><button class="producer-close" data-action="close" aria-label="Close"></button>
        <p>${html(text)}</p>${short ? '<small role="status">Not enough gems.</small>' : ''}
        <button class="producer-buy" data-action="producer-boost-commit" aria-label="${label} for ${offer.cost} gems"${short ? ' disabled' : ''}>${offer.cost}</button>
      </section></div>`;
    }
    if (this.panel === 'cannon-gear' && this.cannonGear) {
      const q = this.cannonGear, m = this.model, b = m.state.buildings.find(v => v.id === q.id);
      const quote = gearUpQuote(q.kind)!, labels = resourceJobs.labels;
      const issue = b && m.selected === q.id && b.kind === q.kind && b.level === q.level && (b.producerJobRevision ?? 0) === q.revision
        ? m.gearUpIssue(b) : 'This Gear Up is no longer available.';
      const slot = q.level + 14;
      return `<div class="modal-backdrop opening-form-backdrop"><section class="cannon-gear-review" role="dialog" aria-modal="true" aria-labelledby="gear-title">
        <h2 id="gear-title">${labels.gearTitle}</h2><button class="gear-review-close" data-action="close" aria-label="Close dialog"></button>
        ${q.kind !== 'cannon' ? `<img class="gear-review-archer" src="${q.kind === 'mortar' ? mortarAsset(q.level, 'burst') : archerTowerPortrait(q.level, true)}" alt="Geared level ${q.level} ${BUILDINGS[q.kind].name}">` :
          `<div class="gear-review-cannon" role="img" aria-label="Geared level ${q.level} Cannon" style="background-position:${slot % 7 / 6 * 100}% ${Math.floor(slot / 7) / 5 * 100}%"></div>`}
        <h3>${labels.gearSubtitle}</h3><p class="gear-review-copy">${q.kind === 'archertower' ? labels.gearArcherTower : q.kind === 'mortar' ? labels.gearMortar : labels.gearCannon}</p>
        <p class="gear-review-builder">Master Builder</p><div class="gear-review-time">${labels.gearTime}<strong>${shieldTime(quote.seconds * 1000)}</strong></div>
        ${issue ? `<p class="gear-review-status" role="status">${html(issue)}</p>` : ''}
        <button class="gear-review-pay" data-action="cannon-gear-commit:${q.id},${q.revision}" aria-label="Gear Up ${BUILDINGS[q.kind].name} for ${n(quote.cost)} ${quote.resource}"${issue ? ' disabled' : ''}>
          <span class="${m.state[quote.resource] < quote.cost ? 'short' : ''}">${homeAmount(quote.cost)}</span><img src="/assets/hud-native/shop-${quote.resource}.webp" alt=""></button>
        </section></div>`;
    }
    if (this.panel === 'laboratory-upgrade') {
      const m = this.model, lab = m.laboratory;
      if (!lab || lab.id !== m.selected || lab.level >= BUILDINGS.laboratory.maxLevel || lab.upgradeEnd) return '';
      const next = lab.level + 1, cost = m.upgradeCost(lab);
      const hp = buildingHp('laboratory', lab.level), gain = buildingHp('laboratory', next) - hp;
      const maximum = buildingHp('laboratory', BUILDINGS.laboratory.maxLevel);
      const required = requiredTownHall('laboratory', next), gated = next > m.maxLevel('laboratory');
      return `<div class="modal-backdrop opening-form-backdrop"><section class="opening-hall-window laboratory-upgrade-window" role="dialog" aria-modal="true" aria-labelledby="laboratory-upgrade-title">
        <h2 id="laboratory-upgrade-title">${html(openingForms.upgrade.replace('<number>', String(next)))}</h2>
        <button class="opening-hall-close" data-action="close" aria-label="Close"></button>
        <div class="hall-preview"><strong>Laboratory</strong><img src="${fieldPortrait(lab, next)}" alt=""></div>
        <p class="hall-timer">${html(openingForms.time)}<b>${shieldTime(m.upgradeSeconds(lab) * 1000)}</b></p>
        <div class="laboratory-hp"><img src="/assets/hud-native/info-hp.webp" alt=""><div><i style="width:${100 * hp / maximum}%"></i><i style="width:${100 * gain / maximum}%"></i><b>${html(buildingLabels.hp.replace('<number>', n(hp) + '+' + n(gain)))}</b></div></div>
        ${gated ? `<p class="laboratory-requirement">Requires Town Hall ${required}</p>` : ''}
        <button class="opening-cost-button" data-action="laboratory-upgrade-commit:${lab.id},${lab.level},${lab.producerJobRevision ?? 0}" aria-label="Upgrade Laboratory for ${n(cost)} elixir"${gated ? ' disabled' : ''}>${homeAmount(cost)}<img src="/assets/hud-native/shop-elixir.webp" alt=""></button>
      </section></div>`;
    }
    if (this.panel === 'cannon-upgrade') {
      const m = this.model;
      const b = m.state.buildings.find(b => b.id === m.selected && isGearable(b.kind));
      if (!b || !isGearable(b.kind)) return '';
      const next = b.level + 1;
      const def = BUILDINGS[b.kind];
      const geared = usesGearedWeapon(b);
      const kind = b.kind;
      const dps = (level: number) => {
        if (!geared) return defenseDps(b.kind, level);
        const w = nativeGearedWeapon(kind, level, b.supercharge);
        return w.damage * w.burst / w.interval;
      };
      const stats: [string, number, number][] = [
        ['Hitpoints', buildingHp(b.kind, b.level), buildingHp(b.kind, next)],
        ['Damage per second', dps(b.level), dps(next)],
      ];
      const rows = stats.map(([label, before, after]) => `<div><span>${label}</span><div class="hall-stat"><i style="width:${100 * before / after}%"></i><b>${damageNumber(before)} + ${damageNumber(after - before)}</b></div></div>`).join('');
      const cost = m.upgradeCost(b);
      const busy = m.busy >= m.builders;
      return `<div class="modal-backdrop opening-form-backdrop"><section class="opening-hall-window cannon-upgrade-window" role="dialog" aria-modal="true" aria-labelledby="cannon-upgrade-title">
        <h2 id="cannon-upgrade-title">${html(openingForms.upgrade.replace('<number>', String(next)))}</h2>
        <button class="opening-hall-close" data-action="close" aria-label="Close"></button>
        <div class="hall-preview"><strong>${def.name}</strong><img src="${fieldPortrait(b, next)}" alt=""></div>
        <div class="hall-stats">${rows}</div><p class="hall-timer">${html(openingForms.time)}<b>${time(m.upgradeSeconds(b))}</b></p>
        <p class="cannon-upgrade-description">${html(def.description)}</p>
        ${busy ? '<p class="cannon-builder-note" role="status">All builders are busy.</p>' : ''}
        <button class="opening-cost-button" data-action="cannon-upgrade-commit:${b.id},${b.level}" aria-label="Upgrade ${def.name} for ${n(cost)} ${def.resource}"${busy ? ' disabled' : ''}>${homeAmount(cost)}<img src="/assets/hud-native/shop-${def.resource}.webp" alt=""></button>
      </section></div>`;
    }
    if (this.panel === 'chief-name') {
      const hint = openingForms.hint.split('. ')[0] + '.';
      return `<div class="modal-backdrop opening-form-backdrop"><form id="chief-form" role="dialog" aria-modal="true" aria-labelledby="chief-title">
        <h2 id="chief-title">${html(openingForms.title)}</h2><p id="chief-error" role="alert"></p>
        <input id="chief-name" type="text" aria-label="Chief name" aria-describedby="chief-hint chief-error" autocomplete="off" autocapitalize="words" enterkeyhint="done" spellcheck="false">
        <button type="submit" class="opening-cost-button">${html(openingForms.done)}</button><p id="chief-hint">${html(hint)}</p>
      </form></div>`;
    }
    if (this.panel === 'hall-upgrade' || this.panel === 'opening-hall-upgrade') return this.hallUpgrade(this.panel === 'opening-hall-upgrade');
    if (this.panel === 'builders') {
      const cue = openingGameplay.prompts.builderAdvice;
      const guide = this.model.openingTask === 'builderAdvice'
        ? `<aside class="builder-speech" role="status"><img src="/assets/hud-native/${cue.character}.webp" alt=""><p>${html(cue.text)}</p></aside>` : '';
      return `<div class="modal-backdrop builder-backdrop${guide ? ' guided' : ''}"><div class="builder-dismiss-area" aria-hidden="true" data-action="close"></div>
        <section class="builder-popover" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h1 id="modal-title" class="visually-hidden">Builders</h1>
        <button class="builder-popover-close" data-action="close" aria-label="Close dialog"></button>
        ${this.builderMenu()}${guide}</section></div>`;
    }
    const titles: Record<string, string> = {
      'troop-info': TROOPS[this.inspectedTroop].name,
      'spell-info': SPELLS[this.inspectedSpell].name,
      'army-presets': 'Quick armies',
      cookbook: ARMY_RECIPE_TEXTS.tab,
      'recipe-confirm': 'Confirm recipe changes',
      'merge-confirm': 'Review defense merge',
      'battle-log': 'Battle log',
      blacksmith: 'Hero Equipment',
      heroes: 'Hero Hall',
      trader: 'Weekly Deals',
      'trader-equipment': 'Epic Equipment',
      treasure: this.treasureTitle(),
      treasury: 'Treasury',
      starter: STARTER_TITLE,
      journey: 'Hero’s Journey',
      crafting: 'Crafting Station',
      helpers: 'Helper Hut',
      pets: 'Pet House',
      progression: 'Town Hall progression',
      research: 'The laboratory',
      campaign: 'Single Player',
      'campaign-scout': 'Scout village',
      'practice-cargo': 'Practice siege cargo',
      settings: 'Settings',
      'import-confirm': 'Replace this village?',
      buildings: 'Buildings',
      achievements: 'Your legacy',
      help: 'Welcome, Chief',
      info: 'Building details',
      layouts: 'Saved layouts',
    };
    const subtitles: Record<string, string> = {
      'troop-info': 'Know your troops. Plan your attack.',
      'spell-info': 'Place each spell where it makes the difference.',
      'army-presets': 'Save a composition. Be ready in one tap.',
      cookbook: ARMY_RECIPE_TEXTS.info,
      'recipe-confirm': ARMY_RECIPE_TEXTS.autofix,
      'merge-confirm': 'Check the two defenses and the cost before starting.',
      'battle-log': 'Your last twenty attacks, kept with your village.',
      blacksmith: 'Equip your heroes and upgrade their abilities.',
      heroes: 'A champion for every attack.',
      journey: 'Every hero level moves you along the track.',
      trader: `New deals in ${time((traderWeekEnds(this.model.clock) - this.model.clock) / 1000)}!`,
      'trader-equipment': `Permanent level 1 unlocks · ${n(EPIC_ITEM_GEMS)} gems each`,
      treasury: 'Star Bonus loot, kept safe in your Clan Castle.',
      treasure: 'Straight into your storages.',
      starter: STARTER_END_TEXT,
      crafting: 'One platform, three defenses. Switch any time.',
      helpers: 'Assign Helpers to jobs around the village.',
      pets: 'A companion for every hero.',
      progression: 'See what each Town Hall unlocks.',
      research: 'A little elixir. A stronger army.',
      campaign: 'Beyond the forest, a whole valley is waiting.',
      'campaign-scout': 'Study the layout before you attack.',
      'practice-cargo': 'Local loadout for one practice battle. Your village army is kept.',
      settings: 'Make yourself at home.',
      'import-confirm': 'Check the backup before it replaces your village.',
      buildings: 'Every building in your village, for keyboard and screen reader play.',
      achievements: 'Small victories. A growing legend.',
      help: 'Your village. Your army. Your adventure.',
      info: 'What this level gives you, and what the next one adds.',
      layouts: 'Three slots. Rearrange freely, restore instantly.',
    };
    const content =
      this.panel === 'treasure'
            ? this.treasureBody()
            : this.panel === 'trader' || this.panel === 'trader-equipment'
                ? this.trader()
                : this.panel === 'treasury'
                  ? this.treasury()
                  : this.panel === 'starter'
                    ? this.starterPass()
                    : this.panel === 'blacksmith'
                      ? this.blacksmith()
                      : this.panel === 'heroes'
                        ? this.heroes()
                        : this.panel === 'journey'
                          ? this.journey()
                          : this.panel === 'crafting'
                            ? this.crafting()
                            : this.panel === 'helpers'
                              ? this.helpers()
                              : this.panel === 'pets'
                                ? this.pets()
                                : this.panel === 'progression'
                                  ? this.progression()
                                  : this.panel === 'army-presets'
                                    ? this.armyPresets()
                                    : this.panel === 'cookbook'
                                      ? this.cookbook()
                                      : this.panel === 'battle-log'
                                        ? this.battleLog()
                                        : this.panel === 'spell-info'
                                          ? this.spellInfo()
                                          : this.panel === 'troop-info'
                                            ? this.troopInfo()
                                            : this.panel === 'campaign'
                                              ? this.campaign()
                                              : this.panel === 'campaign-scout'
                                                ? this.campaignScout()
                                                : this.panel === 'settings'
                                                  ? this.settings()
                                                  : this.panel === 'import-confirm'
                                                    ? this.importConfirm()
                                                    : this.panel === 'buildings'
                                                      ? this.buildingList()
                                                      : this.panel === 'achievements'
                                                        ? this.achievements()
                                                        : this.panel === 'research'
                                                          ? this.researchLocked()
                                                          : this.panel === 'info'
                                                            ? this.info()
                                                            : this.panel === 'layouts'
                                                              ? this.layoutPanel()
                                                              : this.panel === 'practice-cargo'
                                                                  ? this.practiceCargoPanel()
                                                                  : this.panel === 'recipe-confirm'
                                                                    ? this.confirmRecipe()
                                                                    : this.panel === 'merge-confirm'
                                                                      ? this.mergePreview()
                                                                      : this.help();
    if (this.inArmyBook() && (this.panel === 'army-presets' || this.panel === 'cookbook')) {
      const close = button('close-army-book', '', 'square-btn small close-btn', 'aria-label="Close dialog"');
      return `<div class="modal-backdrop army-book-backdrop"><section class="modal army-sheet army-book" role="dialog" aria-modal="true" aria-labelledby="preset-tab-${this.panel}">${this.armyNavigation(this.panel, close)}${content}</section></div>`;
    }
    if (this.panel === 'campaign') {
      if (this.matchHelp) return matchInformation(this.matchHelp, this.matchHelpPage, this.matchHelp === 'bonus' ? this.starBonusCard() : '');
      const modes = [['multiplayer', 'Multiplayer'], ['single', 'Single Player'], ['practice', 'Practice']] as const;
      const practiceComplete = PRACTICE_LEVELS.filter(level =>
        level.stage !== null && this.model.state.nativeCampaign?.stars[level.stage - 1] === 3,
      ).length;
      const practiceCount = `<small class="practice-tab-count" aria-hidden="true">${practiceComplete}/${PRACTICE_LEVELS.length}</small>`;
      const tabs = modes.map(([mode, label]) => button(`campaign-mode:${mode}`,
        `<span class="battle-mode-icon"><img src="/assets/hud-native/map-tab-${mode}.webp" alt="" draggable="false">${mode === 'practice' ? practiceCount : ''}</span><span>${label}</span>`,
        'battle-mode-button', `aria-pressed="${mode === this.battleMenuMode}"${mode === 'practice' ? ` aria-description="${practiceComplete} of ${PRACTICE_LEVELS.length} lessons completed"` : ''}`)).join('');
      const title = modes.find(([mode]) => mode === this.battleMenuMode)![1];
      return `<div class="modal-backdrop battle-menu-backdrop"><section class="modal campaign-modal battle-menu mode-${this.battleMenuMode}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header battle-menu-head"><h1 id="modal-title" class="battle-mode-title">${title}</h1><nav aria-label="Battle mode">${tabs}</nav>${button('close', '', 'square-btn small close-btn', 'aria-label="Close dialog"')}</header>${content}</section></div>`;
    }
    if (this.panel === 'battle-log')
      return `<div class="modal-backdrop log-backdrop"><section class="modal log-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header class="modal-header log-header"><h1 id="modal-title">${titles['battle-log']}</h1>
          ${button('replay-import', `${icon('Upload', 18)}<span>Open shared replay</span>`, 'log-import', 'aria-label="Open shared replay" title="Open shared replay"')}
          ${button('close', '', 'square-btn small close-btn', 'aria-label="Close dialog"')}</header>${content}</section></div>`;
    return `<div class="modal-backdrop"><section class="modal ${this.panel === 'blacksmith' ? 'blacksmith-modal' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><div><small>CROWN & CLAN</small><h1 id="modal-title">${titles[this.panel!]}</h1><p>${subtitles[this.panel!]}</p></div><button class="square-btn small close-btn" data-action="close" aria-label="Close dialog">${icon('X', 25)}</button></header>${content}</section></div>`;
  }
  private composition(
    army: import('../game/model').Army,
    spells: import('../game/model').SpellBook,
    levels?: Partial<Pick<PracticeLevel, 'troopLevels' | 'spellLevels'>>,
    recorded = false,
  ) {
    const stack = (kind: TroopKind | SpellKind, name: string, count: number, level?: number) => {
      const label = level ? `${name} · Level ${level}` : name;
      return `<span title="${label}" aria-label="${count} ${label}"><img src="${hudAsset(kind)}" alt=""><b>×${count}</b>${level ? `<small class="composition-level">Lvl ${level}</small>` : ''}</span>`;
    };
    return `<div class="composition">${TROOP_ORDER.filter((k) => army[k])
      .map(k => {
        const level = levels?.troopLevels?.[k];
        return stack(k, TROOPS[k].name, army[k], level && recorded && superOriginal(k) ? level + superLevelOffset(k) : level);
      })
      .join('')}${SPELL_ORDER.filter((k) => spells[k])
      .map((k) => stack(k, SPELLS[k].name, spells[k], levels?.spellLevels?.[k]))
      .join('')}</div>`;
  }
  private castleStrip(castle: ArmyRecipe['castle']) {
    const army = emptyArmy(), spells = emptySpells();
    for (const [kind, count] of castle.troops) army[kind] += count;
    for (const [kind, count] of castle.spells) spells[kind] += count;
    return this.composition(army, spells);
  }
  private castleComposition(castle?: ArmyRecipe['castle']) {
    if (!castle || (!castle.troops.length && !castle.spells.length)) return '';
    return `<details class="recipe-castle"><summary>${icon('ChevronRight', 15)} ${icon('Castle', 15)} Requested Clan Castle reinforcements</summary>${this.castleStrip(castle)}</details>`;
  }
  /** A Quick army's heroes, items and pets, and what loading it here would change. */
  private presetHeroes(preset: ArmyPreset, note = 'When used here:') {
    const plan = this.model.presetHeroPlan(preset);
    const heroes = preset
      .heroes!.map((hero) => {
        const extras = [
          ...(hero.wardenMode ? [hero.wardenMode === 'air' ? 'Air mode' : 'Ground mode'] : []),
          ...hero.items.map((slug) => nativeItemName(slug)),
          ...(hero.pet ? [PET_DISPLAY[hero.pet as keyof typeof PET_DISPLAY] ?? hero.pet] : []),
        ];
        return `<b>${HERO_SOURCE[hero.kind]}</b>${extras.length ? ` (${extras.map(html).join(', ')})` : ''}`;
      })
      .join(' · ');
    return `<p class="preset-heroes">${icon('ShieldCheck', 14)} ${heroes}</p>${plan.changes.length ? `<p class="preset-empty">${note} ${plan.changes.map(html).join(' · ')}.</p>` : ''}`;
  }
  /** The original compact hero strip places gear beside the portrait, with an assigned pet below both items. */
  private recipeHeroStrip(preset: ArmyPreset) {
    return preset.heroes?.map(hero => {
      const gear = hero.items.map(slug => `<span class="recipe-item rarity-${itemRarity(slug).toLowerCase()}" title="${html(nativeItemName(slug))}">${nativeItemImage(slug)}</span>`).join('');
      const pet = hero.pet ? `<img class="recipe-pet" src="/assets/hud-native/army-pet-${hero.pet}.webp" alt="${PET_DISPLAY[hero.pet]}">` : '';
      return `<span class="recipe-hero${pet ? ' with-pet' : ''}" title="${HERO_SOURCE[hero.kind]}"><img class="recipe-hero-face" src="${heroPortrait(hero.kind)}" alt="${HERO_SOURCE[hero.kind]}"><span class="recipe-gear">${gear}</span>${pet}</span>`;
    }).join('');
  }
  private recipeCapacityIcon(kind: string, count: number, maximum?: number) {
    return `<span><img src="/assets/hud-native/army-capacity-${kind}.webp" alt="${kind}"><b>${count}${maximum === undefined ? '' : `/${maximum}`}</b></span>`;
  }
  private savedRecipeRow(slot: number, preset: ArmyPreset | null, issue: string | null) {
    const m = this.model;
    const undo = m.canUndoSlot('preset', slot) ? button(`preset-undo:${slot}`, 'Undo', 'recipe-row-undo') : '';
    if (!preset) {
      const save = this.choosingRecipeSlot;
      const action = save ? 'preset-save' : 'preset-create';
      const image = save ? 'empty-save' : 'pencil';
      const label = save ? 'Save Army' : 'Create New';
      return `<article class="preset-card native-recipe-row empty-recipe-row" data-preset-slot="${slot}" aria-label="Empty recipe slot ${slot + 1}">
        ${undo}<div class="recipe-row-actions saving">${button(`${action}:${slot}`, `<img src="/assets/hud-native/army-recipe-${image}.webp" alt="">${label}`, 'recipe-row-save', save === 'current' && !m.canSaveArmyPreset ? 'disabled' : '')}</div></article>`;
    }
    const name = this.presetNames.get(slot)?.name ?? preset.name;
    const grip = button('recipe-grip', '', 'recipe-grip', `aria-label="Reorder ${html(preset.name)}" aria-description="Hold and drag, or use the up and down arrow keys" title="Tap and hold to reorder Army Recipes"`);
    const trash = button(`preset-delete:${slot}`, '', 'recipe-trash', `aria-label="Delete ${html(preset.name)}"`);
    const editName = `<label class="recipe-row-name"><img src="/assets/hud-native/army-recipe-pencil.webp" alt=""><input id="preset-name-${slot}" aria-label="Army name" maxlength="32" value="${html(name)}"></label>`;
    const save = this.choosingRecipeSlot;
    const actions = save ? button(`preset-save:${slot}`, `<img src="/assets/hud-native/army-recipe-save.webp" alt="">Save Army`, 'recipe-row-save', save === 'current' && !m.canSaveArmyPreset ? 'disabled' : '') :
      button(`preset-load:${slot}`, 'Use', 'recipe-row-button', issue ? `disabled title="${html(issue)}" aria-description="${html(issue)}"` : '') +
      button(`preset-edit:${slot}`, 'Edit', 'recipe-row-button') + button(`army-share:${slot}`, 'Share', 'recipe-row-button');
    const heroes = this.recipeHeroStrip(preset);
    return `<article class="preset-card native-recipe-row" data-preset-slot="${slot}" aria-label="${html(name)}">
      ${grip}${editName}${undo}${trash}
      <div class="recipe-counts">${this.recipeCapacityIcon('troops', armySpace(preset.army))}${this.recipeCapacityIcon('spells', spellSpace(preset.spells))}${this.recipeCapacityIcon('siege', presetSiege(preset.army))}${this.recipeCapacityIcon('castle', preset.castle ? castleTroopSpace(preset.castle) : 0)}</div>
      <div class="recipe-row-army" aria-label="Army">${this.composition(preset.army, preset.spells)}</div>
      <div class="recipe-row-heroes" aria-label="Heroes">${heroes || '<small>Heroes</small>'}</div>
      <div class="recipe-row-castle" aria-label="Clan Castle">${preset.castle && (preset.castle.troops.length || preset.castle.spells.length) ? this.castleStrip(preset.castle) : '<small>Clan Castle</small>'}</div>
      <div class="recipe-row-actions${save ? ' saving' : ''}">${actions}</div>
      ${issue ? button(`preset-requirement:${slot}`, '!', 'recipe-fit-warning', `aria-label="Why this army is unavailable" title="${html(issue)}"`) : ''}
    </article>`;
  }
  private armyPresets() {
    const m = this.model;
    const book = this.inArmyBook();
    const source = this.choosingRecipeSlot;
    const replacement = book && source && source !== 'current' && m.armyRecipes.find(recipe => recipe.id === source.cookbookId);
    const intent = replacement ? `<p class="recipe-save-intent" role="status">Choose a slot for ${html(replacement.name)}</p>` : '';
    const shareActions = book ? '' : `<div class="preset-actions">${button('army-share:current', `${icon('Upload', 16)} Share current army`, 'game-btn stone', m.canSaveArmyPreset ? '' : 'disabled')}${button('army', `${icon('Swords', 17)} Edit current army`, 'game-btn blue')}</div>`;
    const importForm = !book || this.sharedArmyCode ? `<section class="layout-import army-import"><h3>${icon('Download', 18)} Shared army</h3><label for="army-code">Army link</label><input id="army-code" inputmode="url" autocomplete="off" spellcheck="false" maxlength="8192" placeholder="Paste a Crown &amp; Clan or Clash army link" value="${html(this.sharedArmyCode)}"><div class="army-import-preview" aria-live="polite">${this.sharedArmyPreview()}</div></section>` : '';
    return `<div class="modal-body preset-body ${book ? 'native-preset-list' : ''}">${this.presetTabs()}<div id="preset-panel-${this.panel}" role="tabpanel" aria-labelledby="preset-tab-${this.panel}">${intent}<p class="preset-current">Current army: <b>${m.armySize}/${m.capacity}</b> troop spaces · <b>${m.spellHousing}/${m.spellCapacity}</b> spell spaces</p>${[
      0, 1, 2,
    ]
      .map((slot) => {
        const p = m.state.armyPresets?.[slot] ?? null;
        // A draft belongs to these contents; an overwrite or Undo restores the saved name.
        if (this.presetNames.get(slot)?.preset !== p) this.presetNames.delete(slot);
        const issue = p ? m.armyPreparationIssue(p.army, p.spells) : null;
        if (book) return this.savedRecipeRow(slot, p, issue);
        return `<article class="preset-card"><div class="preset-title"><span class="preset-number">${slot + 1}</span><label for="preset-name-${slot}">Army name<input id="preset-name-${slot}" maxlength="32" value="${html(this.presetNames.get(slot)?.name ?? p?.name ?? `Army ${slot + 1}`)}"></label><small>${p ? `${armySpace(p.army)} troop · ${spellSpace(p.spells)} spell spaces${presetSiege(p.army) ? ` · ${presetSiege(p.army)} siege` : ''}` : 'Empty slot'}</small></div>${p ? this.composition(p.army, p.spells) : '<p class="preset-empty">Build an army in the Army drawer, then save it here.</p>'}${p?.heroes?.length ? this.presetHeroes(p) : ''}<div class="preset-actions">${button(`preset-save:${slot}`, `${icon('Save', 16)} ${p ? 'Save current army' : 'Save army'}`, 'game-btn stone', m.canSaveArmyPreset ? '' : 'disabled')}${m.canUndoSlot('preset', slot) ? button(`preset-undo:${slot}`, `${icon('RotateCcw', 16)} Undo save`, 'game-btn stone') : ''}${button(`army-share:${slot}`, `${icon('Upload', 16)} Share`, 'game-btn stone', p ? '' : 'disabled')}${button(`preset-load:${slot}`, `${icon('Check', 16)} ${issue ? 'Cannot use army' : 'Use army'}`, 'game-btn green', p && !issue ? '' : 'disabled')}</div>${issue ? `<p class="preset-empty">${issue}</p>` : ''}</article>`;
      })
      .join('')}${shareActions}${importForm}</div></div>`;
  }
  private sharedArmyPreview() {
    const code = armyFromLink(this.sharedArmyCode) ?? this.sharedArmyCode.trim(),
      decoded = code ? decodeSharedArmy(code) : null,
      preset = decoded?.preset;
    if (!preset)
      return `<p class="layout-import-summary${code ? ' bad' : ''}">${code ? 'This army link is damaged or unsupported.' : 'Preview an army link here before using it.'}</p>`;
    const issue = this.model.armyPreparationIssue(preset.army, preset.spells);
    return `<h4>${html(preset.name)}</h4><p class="layout-import-summary">${armySpace(preset.army)} troop spaces · ${spellSpace(preset.spells)} spell spaces${presetSiege(preset.army) ? ` · ${presetSiege(preset.army)} siege` : ''}</p>${this.composition(preset.army, preset.spells)}${preset.heroes?.length ? this.presetHeroes(preset) : ''}${this.castleComposition(decoded?.castle)}${decoded!.notes.length ? `<p class="preset-empty army-import-notes">${decoded!.notes.map(html).join(' · ')}.</p>` : ''}${issue ? `<p class="layout-import-summary bad">${html(issue)}</p>` : ''}${button('army-import', `${icon('Check', 16)} Use shared army`, 'game-btn green', issue ? 'disabled' : '')}`;
  }
  private async shareArmy(slot?: number) {
    const code = this.model.armyShareCode(slot);
    if (!code) return;
    const link = armyLink(location.href, code);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Crown & Clan army', url: link });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      this.model.notify('Army link copied.');
      return;
    } catch {
      // A browser may refuse both APIs; retain the selectable manual-copy fallback.
    }
    this.sharedArmyCode = link;
    this.render();
    const field = this.root.querySelector<HTMLInputElement>('#army-code');
    field?.focus();
    field?.select();
    this.model.notify('Copy the army link from the field below.');
  }
  receiveArmy(code: string) {
    this.sharedArmyCode = code;
    if (this.model.battle) {
      this.model.notify('Shared army ready. Return home and open Quick armies to use it.');
      return;
    }
    this.show('army-presets');
  }
  private focusPresetTab() {
    this.modalEl.querySelector<HTMLElement>('.preset-tabs [aria-selected="true"]')?.focus();
  }
  /** Quick armies and the Cookbook, as the original's army screen tabs them. */
  private presetTabs() {
    if (this.inArmyBook()) return '';
    const tab = (panel: 'army-presets' | 'cookbook', label: string) => {
      const selected = this.panel === panel;
      const cls = `tab ${selected ? 'active' : ''}`;
      const attrs = `id="preset-tab-${panel}" role="tab" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" aria-controls="preset-panel-${panel}"`;
      return panel === 'cookbook' ? this.cookbookTab(label, cls, attrs) : button(panel, label, cls, attrs);
    };
    return `<div class="shop-tabs preset-tabs" role="tablist" aria-label="Army recipes">${tab('army-presets', 'Quick armies')}${tab('cookbook', ARMY_RECIPE_TEXTS.tab)}</div>`;
  }
  /** The Cookbook: the client's Featured and Creator recipes for this Town Hall. */
  private cookbook() {
    const m = this.model,
      recipes = m.armyRecipes;
    const nativeRows = this.inArmyBook() && recipes.length > 0;
    const empty =
      m.townhallLevel < FIRST_RECIPE_TOWN_HALL
        ? `Featured and Creator recipes start appearing at Town Hall ${FIRST_RECIPE_TOWN_HALL}.`
        : `No recipes for Town Hall ${m.townhallLevel} yet.`;
    return `<div class="modal-body preset-body cookbook-body${nativeRows ? ' native-preset-list' : ''}">${this.presetTabs()}<div id="preset-panel-${this.panel}" role="tabpanel" aria-labelledby="preset-tab-${this.panel}"><p class="preset-current">Current army: <b>${m.armySize}/${m.capacity}</b> troop spaces · <b>${m.spellHousing}/${m.spellCapacity}</b> spell spaces</p>${
      recipes.length
        ? recipes.map((recipe) => nativeRows ? this.cookbookRow(recipe) : this.recipeCard(recipe)).join('')
        : `<p class="preset-empty">${empty} Save your own armies under ${this.inArmyBook() ? 'Saved Recipes' : 'Quick armies'}.</p>`
    }</div></div>`;
  }
  private recipeConfirmation?: { id: string; scroll: number };
  private returnToRecipe() {
    const pending = this.recipeConfirmation;
    this.recipeConfirmation = undefined;
    // Reset the confirmation body's scroll before restoring the Cookbook position.
    this.show('cookbook');
    if (!pending) return;
    this.modalEl.querySelector('.modal-body')?.scrollTo(0, pending.scroll);
    this.modalEl
      .querySelector<HTMLElement>(`[data-action="recipe-use:${pending.id}"]`)
      ?.focus({ preventScroll: true });
  }
  private confirmRecipe() {
    const m = this.model;
    const recipe = m.armyRecipes.find(({ id }) => id === this.recipeConfirmation?.id);
    const issue = recipe
      ? m.armyPreparationIssue(recipe.army, recipe.spells)
      : 'This recipe is no longer available.';
    const changes = recipe ? m.presetHeroPlan(recipe).changes : [];
    return `<div class="modal-body confirm-body">${recipe ? `<h2>${html(recipe.name)}</h2><p>Using this recipe replaces your current army.</p>` : ''}${changes.length ? `<ul>${changes.map((change) => `<li>${html(change)}</li>`).join('')}</ul>` : ''}${issue ? `<p role="status">${html(issue)}</p>` : ''}<div class="confirm-actions">${button('recipe-confirm-cancel', 'Cancel', 'game-btn stone')}${button('recipe-confirm-use', 'Use army', 'game-btn green', issue ? 'disabled' : '')}</div></div>`;
  }
  private cookbookRow(recipe: ArmyRecipe) {
    const m = this.model;
    const issue = m.armyPreparationIssue(recipe.army, recipe.spells);
    const castleUnits = castleTroopSpace(recipe.castle);
    const castle = m.clanCastle;
    const counts = this.recipeCapacityIcon('troops', armySpace(recipe.army), m.capacity) +
      this.recipeCapacityIcon('spells', spellSpace(recipe.spells), m.spellCapacity) +
      this.recipeCapacityIcon('siege', presetSiege(recipe.army), m.siegeCapacity) +
      this.recipeCapacityIcon('castle', castleUnits, castleCapacity(castle?.level ?? 0).troops);
    const by = recipe.creator ? `<small>${html(ARMY_RECIPE_TEXTS.creator.replace('<creator>', recipe.creator))}</small>` : '';
    const problem = issue ? button(`recipe-requirement:${recipe.id}`, '!', 'recipe-fit-warning',
      `aria-label="Why this army is unavailable" title="${html(issue)}"`) : '';
    const use = button(`recipe-use:${recipe.id}`, 'Use', 'recipe-row-button', issue ? `disabled title="${html(issue)}"` : '');
    const guide = recipe.guide ? `<a class="recipe-row-button" href="${html(recipe.guide)}" target="_blank" rel="noopener noreferrer">Guide</a>` : '';
    return `<article class="preset-card native-recipe-row recipe-card community-recipe" data-recipe="${recipe.id}" aria-label="${html(recipe.name)}">
      <header class="community-header"><img src="/assets/hud-native/army-cookbook-event-icon.webp" alt=""><h3>${html(recipe.name)}</h3>${by}</header>
      <div class="recipe-counts">${counts}</div><div class="recipe-row-army" aria-label="Army">${this.composition(recipe.army, recipe.spells)}</div>
      <div class="recipe-row-heroes" aria-label="Heroes">${this.recipeHeroStrip(recipe) || '<small>Heroes</small>'}</div>
      <div class="recipe-row-castle" aria-label="Requested Clan Castle units">${recipe.castle.troops.length || recipe.castle.spells.length ? this.castleStrip(recipe.castle) : '<small>Clan Castle</small>'}</div>
      <div class="recipe-row-actions">${use}${button(`recipe-save:${recipe.id}`, ARMY_RECIPE_TEXTS.save, 'recipe-row-button')}${guide}</div>${problem}
    </article>`;
  }
  private recipeCard(recipe: ArmyRecipe) {
    const m = this.model,
      issue = m.armyPreparationIssue(recipe.army, recipe.spells);
    const siege = presetSiege(recipe.army);
    const creator = recipe.creator
      ? ARMY_RECIPE_TEXTS.creator.replace('<creator>', recipe.creator)
      : 'Featured';
    // Save keeps the recipe as a Quick army: in the first empty slot, or over a chosen one.
    const presets = m.state.armyPresets ?? [null, null, null];
    const save = presets.some((p) => !p)
      ? button(
          `recipe-save:${recipe.id}`,
          `${icon('Save', 16)} ${ARMY_RECIPE_TEXTS.save}`,
          'game-btn stone',
        )
      : `<span class="recipe-slots">${ARMY_RECIPE_TEXTS.save} over ${[0, 1, 2]
          .map((slot) =>
            button(
              `recipe-save:${recipe.id},${slot}`,
              `${slot + 1}`,
              'game-btn stone',
              `aria-label="${ARMY_RECIPE_TEXTS.save} over ${html(presets[slot]!.name)}"`,
            ),
          )
          .join('')}</span>`;
    return `<article class="preset-card recipe-card" data-recipe="${recipe.id}"><div class="recipe-head"><h3>${html(recipe.name)}</h3><small>${html(creator)} · ${armySpace(recipe.army)} troop · ${spellSpace(recipe.spells)} spell spaces${siege ? ` · ${siege} siege` : ''}</small></div>${this.composition(recipe.army, recipe.spells)}${recipe.heroes.length ? this.presetHeroes(recipe, ARMY_RECIPE_TEXTS.autofix) : ''}${this.castleComposition(recipe.castle)}<div class="preset-actions">${button(`recipe-use:${recipe.id}`, `${icon('Check', 16)} ${issue ? ARMY_RECIPE_TEXTS.cannotTrain : 'Use army'}`, 'game-btn green', issue ? 'disabled' : '')}${save}${recipe.guide ? `<a class="game-btn stone" href="${html(recipe.guide)}" target="_blank" rel="noopener noreferrer">${icon('Play', 16)} Watch guide</a>` : ''}</div>${issue ? `<p class="preset-empty">${html(issue)}</p>` : ''}</article>`;
  }
  private battleLog() {
    const log = this.model.state.raidLog ?? [];
    return `<div class="modal-body battle-log-body" role="region" aria-label="${html(attackLogText.attack)}">${log.length
      ? log.map(r => this.battleLogRow(r)).join('')
      : `<div class="empty-log"><img src="/assets/hud-native/battle-log.webp" alt=""><h2>No attacks yet</h2><p>Completed attacks appear here.</p>${button('practice', 'Practice your defense', 'game-btn green', this.model.armyReady ? '' : 'disabled')}</div>`}</div>`;
  }

  private battleLogRow(r: RaidRecord) {
    const campaign = r.catalog === 'goblin-v1' && !r.ladder && !r.regularMatch && !r.practice;
    const lesson = campaign && !!practiceLevelAt(r.index);
    const open = campaign && this.model.campaignOpen(r.index) && !campaignPending(r.index);
    const prepare = open && !lesson && !this.model.armyReady;
    const retry = r.regularMatch ? 'regular-review' : r.ladder ? 'ladder' : r.practice ? 'practice' : `${prepare || lesson ? 'campaign-scout' : 'attack'}:${r.index}`;
    const retryLabel = r.regularMatch ? 'Find a Match' : r.ladder ? (this.model.armyReady ? 'Next ladder match' : 'Prepare army for Ladder')
      : r.practice ? 'Practice again' : lesson ? 'Scout lesson' : prepare ? 'Prepare army' : 'Attack village';
    const ready = r.regularMatch || r.ladder || (lesson ? open : this.model.armyReady || prepare);
    const rematch = r.regularMatch || r.practice || r.ladder || campaign ? button(retry, retryLabel, 'log-retry', ready ? '' : 'disabled') : '';
    const opponent = r.practice ? 'Your village' : campaignStage(r.index, r.catalog).name;
    const mode = r.practice || lesson ? 'PRACTICE' : r.ladder ? 'LADDER' : r.regularMatch ? 'BATTLE' : 'CAMPAIGN';
    const attacker = r.attackerName || 'Your army';
    const outcome = r.result.stars > 0 ? raidResultText.victory : raidResultText.defeat;
    const date = new Date(r.at);
    const watchable = compatibleReplayVersion(r.replay?.version);
    const unavailable = r.replay ? 'Replay unavailable · Recorded before a combat update.' : r.replayUnavailable === 'limit'
      ? 'Replay unavailable · This attack exceeded the recording limit.' : 'Replay unavailable · Recordings kept for the latest five attacks.';
    const watch = watchable ? button(`replay:${r.id}`, html(attackLogText.replay), 'log-face replay-watch', 'aria-label="Watch replay"')
      : `<button type="button" class="log-face" disabled aria-label="Replay unavailable" title="${html(unavailable)}">${html(attackLogText.replay)}</button>`;
    const share = watchable ? button(`replay-export:${r.id}`, '<img src="/assets/hud-native/log-share.webp" alt="">', 'log-share', 'aria-label="Export replay" title="Export replay"') : '';
    const expanded = this.expandedRaid === r.id;
    const stars = Array.from({ length: 3 }, (_, i) => `<i${i < r.result.stars ? ' class="earned"' : ''}></i>`).join('');
    const heroes = raidHeroes(r);
    const setups = r.replay?.initial;
    const army = this.composition(r.deployed, r.spells, setups, true);
    const hasArmy = Object.values(r.deployed).some(Boolean) || Object.values(r.spells).some(Boolean);
    const heroCards = heroes.map(h => {
      const label = `${HERO_SOURCE[h.kind]} · Level ${h.level} · ${h.abilityUsed ? 'Ability used' : 'Ability unused'}`;
      return `<span role="img" aria-label="${html(label)}" title="${html(label)}"><img src="${heroRosterIcon(h.kind)}" alt=""><small>${h.level}</small></span>`;
    }).join('');
    const resources = (r.ladder ? [] : campaignResourceKeys(r.result)).map(key => {
      const name = key === 'dark' ? 'Dark Elixir' : key === 'gold' ? 'Gold' : 'Elixir';
      return `<span><img src="/assets/hud-native/replay-${key}.webp" alt="${name}"><b>${n(campaignAmount(r.result, key))}</b></span>`;
    }).join('');
    const trophies = r.ladder || r.result.trophies
      ? `<span><img src="/assets/hud-native/result-trophy.webp" alt="Trophies"><b>${r.result.trophies > 0 ? '+' : ''}${n(r.result.trophies)}</b></span>` : '';
    const details = expanded ? `<section id="raid-stats-${r.id}" class="log-detail" aria-label="Attack stats">
      <b>${html(outcome)} · ${r.result.destruction}%</b><span>${mode} · ${html(date.toLocaleString())} · ${time(r.duration)}</span>
      ${r.practice ? '<span>Practice · no army losses or rewards</span>' : ''}
      ${r.result.lostLoot ? `<span>Storage overflow · ${campaignResourceKeys(r.result.lostLoot).filter(k => campaignAmount(r.result.lostLoot!, k) > 0).map(k => `${n(campaignAmount(r.result.lostLoot!, k))} ${k === 'dark' ? 'Dark Elixir' : k}`).join(', ')}</span>` : ''}
      ${heroes.map(h => `<span>${html(HERO_SOURCE[h.kind])} · Level ${h.level} · ${h.abilityUsed ? 'Ability used' : 'Ability unused'}</span>`).join('')}
    </section>` : '';
    return `<article class="raid-record" data-raid-id="${r.id}"><div class="log-entry ${r.result.stars ? 'won' : 'lost'}">
      <div class="log-outcome-face" aria-hidden="true"></div>
      <header class="log-players"><b title="${html(attacker)}">${html(attacker)}</b><span>vs</span><h3 title="${html(opponent)}">${html(opponent)}</h3></header>
      <section class="log-army" aria-label="Deployed army"><small>${mode}</small><div class="log-troops" tabindex="0" role="group" aria-label="Troops and spells deployed">${hasArmy ? army : '<span>None deployed</span>'}</div></section>
      ${heroes.length ? `<section class="log-heroes" aria-label="Deployed heroes"><small>Heroes</small><div tabindex="0" role="group" aria-label="Hero levels and abilities">${heroCards}</div></section>` : '<div class="log-heroes empty" aria-hidden="true"><small>&nbsp;</small><div></div></div>'}
      <div class="raid-loot" aria-label="Recorded rewards">${r.practice ? '<small>Practice · no army losses or rewards</small>' : trophies + resources}</div>
      <div class="raid-score"><b>${r.result.destruction}%</b><span class="log-stars" role="img" aria-label="${starCountLabel(r.result.stars)}">${stars}</span><strong>${html(outcome)}</strong></div>
      <div class="log-actions">${watch}${button(`raid-stats:${r.id}`, html(attackLogText.stats), 'log-face', `aria-expanded="${expanded}"${expanded ? ` aria-controls="raid-stats-${r.id}"` : ''}`)}${share}${rematch}</div>
      <time class="log-date" data-raid-at="${r.at}" title="${html(date.toLocaleString())}"></time>
    </div>${watchable ? '' : `<p class="replay-unavailable">${unavailable}</p>`}${details}</article>`;
  }
  private troopInfo() {
    const kind = this.inspectedTroop,
      level = this.model.battle ? this.model.troopLevel(kind) : this.model.armyLevel(kind),
      displayLevel = this.model.troopDisplayLevel(kind) + level - this.model.troopLevel(kind),
      d = this.model.troopStats(kind, level),
      native = nativeUnitStats(kind, level),
      direct = !troopSummonsOnly(native),
      burst =
        kind === 'superdragon' && (!this.model.battle || this.model.battle.nativeSuperDragonBurst)
          ? superDragonBurstStats(native.level)
          : undefined,
      flameBurst =
        kind === 'flameflinger' &&
        (!this.model.battle || this.model.battle.nativeFlameFlingerBursts)
          ? flameFlingerBurstStats(native.level)
          : undefined,
      stoneSlammer =
        kind === 'stoneslammer' &&
        (!this.model.battle || !!this.model.battle.nativeStoneSlammerAttacks),
      rollingLog =
        kind === 'loglauncher' &&
        (!this.model.battle || !!this.model.battle.nativeLogLauncherPiercing),
      launcher =
        kind === 'trooplauncher' &&
        (!this.model.battle || !!this.model.battle.nativeTroopLauncherFriendly),
      guide = troopCombatGuide(kind, native, {
        superDragonBurst: !this.model.battle || !!this.model.battle.nativeSuperDragonBurst,
        stoneSlammerAttacks: !this.model.battle || !!this.model.battle.nativeStoneSlammerAttacks,
        troopLauncherFriendly:
          !this.model.battle || !!this.model.battle.nativeTroopLauncherFriendly,
        logLauncherPiercing: !this.model.battle || !!this.model.battle.nativeLogLauncherPiercing,
        drillSurfaceWalls: !this.model.battle || !!this.model.battle.nativeDrillSurfaceWalls,
        flameFlingerWallPulse:
          !this.model.battle || !!this.model.battle.nativeFlameFlingerWallPulse,
        flameFlingerBurnOverlap:
          !this.model.battle || !!this.model.battle.nativeFlameFlingerBurnOverlap,
        flameFlingerBursts: !this.model.battle || !!this.model.battle.nativeFlameFlingerBursts,
        siegeBarracksTroops: !this.model.battle || !!this.model.battle.nativeSiegeBarracksTroops,
        wallWreckerWindup: !this.model.battle || !!this.model.battle.nativeWallWreckerWindup,
        battleDrillWindup: !this.model.battle || !!this.model.battle.nativeBattleDrillWindup,
      }),
      original = superOriginal(kind),
      boostNote =
        level > this.model.troopLevel(kind)
          ? `<p class="hero-stats-note potion-level">Power Potion · Researched ${original ? `${TROOPS[original].name} ` : ''}level ${this.model.troopLevel(original ?? kind)} · <b data-boost-end="${this.model.state.boosts!.army!.end}">${time(this.model.boostLeft('army'))}</b> left</p>`
          : '',
      description = original
        ? `Activate a Super Troop boost to train this enhanced ${TROOPS[original].name}.`
        : d.description;
    const healingStats = d.healer ? native : undefined;
    const heroHealingScale =
      kind === 'healer' && this.model.battle && !this.model.battle.nativeHealerHeroScaling
        ? 0.55
        : (healingStats?.heroMultiplier ?? 1);
    const target = d.healer
      ? healingStats?.airTargets
        ? 'Friendly ground and air troops'
        : 'Friendly ground troops'
      : troopFavoriteTarget(native);
    const tactic =
      guide.tactic ??
      (d.healer
        ? kind === 'druid'
          ? `Heals friendly ground and air troops with bouncing pulses, then stops healing and transforms into a Bear that targets defenses. The Bear keeps the Druid's health percentage. Heroes receive ${Math.round(heroHealingScale * 100)}% healing.`
          : `Deploy behind a ground army. Healing pulses land where the ally was when cast, restoring nearby ground troops. Heroes receive ${Math.round(heroHealingScale * 100)}% healing. Additional Healers have diminishing effectiveness; eight or more add no further healing to the same group.`
        : kind === 'dragon'
          ? 'Fly over walls and burn clustered buildings. Dragons have no favorite target, so clear outer buildings to guide them toward Air Defenses.'
          : kind === 'pekka'
            ? 'Open the walls and funnel this heavy attacker into the base. Support with Healers or spells; P.E.K.K.A has no preferred target or bonus against walls.'
            : d.wallBreaker
              ? 'Let Giants draw defensive fire first. Reaching a wall deals both attack and death damage; being defeated on the way deals only death damage. Both deal 40× damage to walls.'
              : d.prefersResources
                ? 'Clear a route through the walls, then send Goblins toward storages. Loot is released with each hit, so a quick raid can pay even without a star.'
                : kind === 'balloon'
                  ? 'Bombs damage nearby buildings when they land. Remove Air Defenses before sending Balloons over the walls.'
                  : d.flying
                    ? 'Fly over Walls to reach exposed buildings. Support against air defenses and spread out to avoid area damage.'
                    : d.prefersDefenses || native.preferredClass === 'Defense'
                      ? 'Deploy first to draw defensive fire, then send your more fragile troops behind.'
                      : 'Spread your deployment to avoid mortar splash. Support your frontline with ranged damage and spells.');
    const rows: [string, string][] = [
      original
        ? ['Boost requirement', `TH${this.model.superMinimumTownHall(kind)} · ${TROOPS[original].name} level ${superMinimum(kind)}`]
        : ['Unlock requirement', `${BUILDINGS[troopFacility(kind)].name} ${TROOP_UNLOCK[kind]}`],
      ['Favorite target', target],
      ...(direct
        ? ([
            [
              d.healer
                ? 'Healing per second'
                : flameBurst
                  ? 'Direct damage per second'
                  : stoneSlammer
                    ? 'Primary damage per second'
                    : rollingLog
                      ? 'Log damage per second'
                      : 'Damage per second',
              damageNumber((d.heal ?? d.damage) / d.rate),
            ],
            [
              d.healer
                ? launcher
                  ? 'Healing per barrel'
                  : 'Healing per pulse'
                : burst
                  ? 'Damage per flame'
                  : flameBurst
                    ? 'Damage per projectile'
                    : stoneSlammer
                      ? 'Primary damage per hit'
                      : rollingLog
                        ? 'Log damage per hit'
                        : 'Damage per hit',
              damageNumber(d.heal ?? burst?.damage ?? flameBurst?.damage ?? d.damage),
            ],
          ] as [string, string][])
        : []),
      ['Hitpoints', n(d.hp)],
      ['Housing space', `${d.space}`],
      ['Movement', troopMovement(native)],
      ['Movement speed', `${d.speed} tiles/s`],
      ...(direct
        ? ([
            [
              d.healer ? (launcher ? 'Reinforcement range' : 'Healing range') : 'Attack range',
              `${d.range} tile${d.range === 1 ? '' : 's'}`,
            ],
            [
              d.healer
                ? launcher
                  ? 'Barrel interval'
                  : 'Healing interval'
                : burst || flameBurst
                  ? 'Burst interval'
                  : 'Attack interval',
              `${burst?.period ?? flameBurst?.period ?? d.rate}s`,
            ],
          ] as [string, string][])
        : []),
    ];
    rows.splice(2, 0, ...guide.facts);
    if (!d.healer) rows.splice(2, 0, ['Attack targets', troopAttackTargets(native)]);
    if (d.splash) rows.push([d.healer ? 'Healing radius' : 'Attack splash', `${d.splash} tiles`]);
    if (d.healer)
      rows.push(['Hero healing per second', damageNumber((d.heal! / d.rate) * heroHealingScale)]);
    if (d.deathDamage) {
      rows.push(['Damage on destruction', damageNumber(d.deathDamage)]);
      rows.push(['Death blast radius', `${d.deathRadius} tiles`]);
    }
    if (kind === 'wallbreaker' || kind === 'superwallbreaker') {
      const battle = this.model.battle;
      const separateBlasts =
        !battle || (kind === 'wallbreaker' ? battle.nativeWallBreakerWindup : battle.nativeSuperWallBreakerDeath);
      const attackDamage = d.damage * native.preferredMultiplier;
      const deathDamage = (d.deathDamage ?? 0) * native.preferredMultiplier;
      if (separateBlasts) {
        rows.push(
          ['Attack damage vs walls', damageNumber(attackDamage)],
          ['Death damage vs walls', damageNumber(deathDamage)],
        );
      } else {
        rows.push(['Combined blast damage vs walls', damageNumber(attackDamage + deathDamage)]);
      }
    }
    const maxLevel = Math.max(level, maxTroopLevel(kind));
    const maxStats = this.model.troopStats(kind, maxLevel);
    const nextStats = level < maxLevel ? this.model.troopStats(kind, level + 1) : undefined;
    const troopBar = (label: string) => {
      if (label === 'Hitpoints') return numericStatBarMarkup(d.hp, nextStats?.hp, maxStats.hp);
      if (label.endsWith('per second')) {
        const cur = (d.heal ?? d.damage) / d.rate;
        const nxt = nextStats ? (nextStats.heal ?? nextStats.damage) / nextStats.rate : undefined;
        const mx = (maxStats.heal ?? maxStats.damage) / maxStats.rate;
        return numericStatBarMarkup(cur, nxt, mx);
      }
      if (
        label === 'Damage per hit' ||
        label === 'Primary damage per hit' ||
        label === 'Log damage per hit' ||
        label === 'Healing per pulse' ||
        label === 'Healing per barrel'
      ) {
        const cur = d.heal ?? d.damage;
        const nxt = nextStats ? (nextStats.heal ?? nextStats.damage) : undefined;
        const mx = maxStats.heal ?? maxStats.damage;
        return numericStatBarMarkup(cur, nxt, mx);
      }
      if (label === 'Damage on destruction' && d.deathDamage && maxStats.deathDamage)
        return numericStatBarMarkup(d.deathDamage, nextStats?.deathDamage, maxStats.deathDamage);
      return '';
    };
    return `<div class="modal-body troop-info-body"><div class="troop-info-hero"><img src="${hudAsset(kind)}" alt="${d.name}"><div><span class="eyebrow">${direct ? d.role : 'SUMMONER'} · LEVEL ${displayLevel}</span><h2>${d.name}</h2><p>${description}</p></div></div>${boostNote}<dl class="troop-stats">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}${troopBar(label)}</dd></div>`).join('')}</dl><p class="troop-tactic">${icon('Info', 20)}<span>${tactic}</span></p>${button('army', `${icon('Swords', 18)} Train troops`, 'game-btn green')}</div>`;
  }
  private spellInfo() {
    const kind = this.inspectedSpell,
      level = this.model.battle ? this.model.spellLevel(kind) : this.model.armySpellLevel(kind),
      d = this.model.spellStats(kind, level),
      guide = spellCombatGuide(kind, level),
      boostNote =
        level > this.model.spellLevel(kind)
          ? `<p class="hero-stats-note potion-level">Power Potion · Researched level ${this.model.spellLevel(kind)} · <b data-boost-end="${this.model.state.boosts!.army!.end}">${time(this.model.boostLeft('army'))}</b> left</p>`
          : '';
    const rows: [string, string][] = [
      ['Unlock requirement', spellUnlockLabel(kind)],
      ['Housing space', `${d.space}`],
      ['Effect radius', `${d.radius} tiles`],
      [
        'Targets',
        guide?.targets ??
          (kind === 'freeze'
            ? 'Defences and defending troops'
            : kind === 'clone' || kind === 'recall'
              ? 'Your own troops'
              : kind === 'jump'
                ? 'Walls beneath the ring'
                : kind === 'revive'
                  ? 'Your fallen hero'
                  : 'Ground and air troops'),
      ],
    ];
    if (guide) rows.push(...guide.facts);
    else if (kind === 'jump')
      rows.push(['Damage', 'None'], ['Breach holds for', `${jumpSeconds(level)}s`]);
    else if (kind === 'clone')
      rows.push(
        ['Damage', 'None'],
        ['Housing copied', `${cloneHousing(level)}`],
        ['Each copy lives', `${CLONE_LIFETIME}s`],
      );
    else if (kind === 'recall')
      rows.push(['Damage', 'None'], ['Housing recalled', `${recallHousing(level)}`]);
    else if (kind === 'revive')
      rows.push(
        ['Damage', 'None'],
        ['Hero returns with', `${Math.round(reviveFraction(level) * 100)}%`],
      );
    else if (kind === 'freeze')
      rows.push(['Damage', 'None'], ['Freeze duration', `${freezeSeconds(level)}s`]);
    else if (kind === 'heal')
      rows.push(
        ['Total troop healing', n(d.heal * HEAL_PULSES)],
        ['Total hero healing', damageNumber(d.heal * HEAL_PULSES * HEAL_HERO_MULTIPLIER)],
        ['Healing per pulse', `${d.heal}`],
        ['Pulses', `${HEAL_PULSES} · every ${SPELL_PULSE_INTERVAL}s`],
        ['Spell duration', `${damageNumber(d.duration)}s`],
      );
    else
      rows.push(
        ['Damage increase', `+${d.damageBoost}%`],
        ['Movement increase', `+${d.speedBoost / 8} tiles/s`],
        ['Spell duration', `${d.duration}s`],
        ['Effect lingers', `${RAGE_LINGER}s after the last pulse`],
        ['Hero effectiveness', '50% of each boost'],
      );
    const tactic =
      guide?.tactic ??
      (kind === 'jump'
        ? 'Lay it over the wall you want opened, not over your troops. Ground troops walk straight across while the ring holds, and the wall is still standing when it closes.'
        : kind === 'clone'
          ? 'Copy what is already winning, not what is about to die. Copies are made at full health and fade after half a minute whatever happens to them.'
          : kind === 'recall'
            ? 'Take troops back out of a corner they cannot win and send them somewhere better. Recalled troops return to your hand at full count; Clone copies have nowhere to go and are lost.'
            : kind === 'revive'
              ? 'Cast it where your hero fell. The hero stands back up part way healed, keeping whatever ability charge it had left.'
              : kind === 'freeze'
                ? 'Cast it over the defences that are firing, not the ones ahead. Frozen defences stop mid-reload and pick a target again when they thaw, and frozen defenders stop where they stand. It deals no damage, so it buys time rather than destruction.'
                : kind === 'heal'
                  ? 'Place Healing where damaged troops will stay. Each spell heals independently, so overlapping rings stack. Heroes receive 55% of the healing; defeated troops cannot be revived.'
                  : 'Lead your troops with the ring. Damage and movement increase without changing attack speed. Overlapping Rage spells do not add their boosts, and the stronger spell or hero ability boost takes effect.');
    const maxLevel = Math.max(level, maxSpellLevelFor(kind));
    const maxSpell = this.model.spellStats(kind, maxLevel);
    const nextSpell = level < maxLevel ? this.model.spellStats(kind, level + 1) : undefined;
    const maxGuide = maxLevel > level ? spellCombatGuide(kind, maxLevel) : guide;
    const nextGuide = level < maxLevel ? spellCombatGuide(kind, level + 1) : undefined;
    const maxFactMap = new Map(maxGuide?.facts ?? []);
    const nextFactMap = new Map(nextGuide?.facts ?? []);
    const spellBar = (label: string, value: string) => {
      if (label === 'Total troop healing')
        return numericStatBarMarkup(
          d.heal * HEAL_PULSES,
          nextSpell ? nextSpell.heal * HEAL_PULSES : undefined,
          maxSpell.heal * HEAL_PULSES,
        );
      if (label === 'Healing per pulse')
        return numericStatBarMarkup(d.heal, nextSpell?.heal, maxSpell.heal);
      if (label === 'Damage increase')
        return numericStatBarMarkup(d.damageBoost, nextSpell?.damageBoost, maxSpell.damageBoost);
      if (label === 'Housing copied')
        return numericStatBarMarkup(
          cloneHousing(level),
          level < maxLevel ? cloneHousing(level + 1) : undefined,
          cloneHousing(maxLevel),
        );
      if (label === 'Housing recalled')
        return numericStatBarMarkup(
          recallHousing(level),
          level < maxLevel ? recallHousing(level + 1) : undefined,
          recallHousing(maxLevel),
        );
      if (label === 'Hero returns with')
        return numericStatBarMarkup(
          reviveFraction(level),
          level < maxLevel ? reviveFraction(level + 1) : undefined,
          reviveFraction(maxLevel),
        );
      if (label === 'Freeze duration')
        return numericStatBarMarkup(
          freezeSeconds(level),
          level < maxLevel ? freezeSeconds(level + 1) : undefined,
          freezeSeconds(maxLevel),
        );
      if (label === 'Breach holds for')
        return numericStatBarMarkup(
          jumpSeconds(level),
          level < maxLevel ? jumpSeconds(level + 1) : undefined,
          jumpSeconds(maxLevel),
        );
      const maxVal = maxFactMap.get(label);
      if (maxVal) return statBarMarkup(value, nextFactMap.get(label), maxVal);
      return '';
    };
    return `<div class="modal-body troop-info-body spell-info-body"><div class="troop-info-hero"><img src="${hudAsset(kind)}" alt="${d.name}"><div><span class="eyebrow">${d.role} · LEVEL ${level}</span><h2>${d.name}</h2><p>${d.description}</p></div></div>${boostNote}<dl class="troop-stats">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}${spellBar(label, value)}</dd></div>`).join('')}</dl><p class="troop-tactic">${icon('Info', 20)}<span>${tactic}</span></p>${button(`research-view:${kind}`, `${icon('FlaskConical', 18)} Research spell`, 'game-btn green')}</div>`;
  }
  private practiceRepeatQuestion() {
    const { fields, buttons, labels } = battleExit;
    return `<div class="modal-backdrop battle-exit-backdrop">
      <section class="battle-exit-dialog" role="dialog" aria-modal="true" aria-labelledby="practice-repeat-title" aria-describedby="practice-repeat-copy">
        <h1 id="practice-repeat-title" tabindex="-1" style="${battleExitBox(fields.title)}">${html(PRACTICE_TEXTS.repeatTitle)}</h1>
        <p id="practice-repeat-copy" style="${battleExitBox(fields.text)}">${html(PRACTICE_TEXTS.repeatQuestion)}</p>
        <button type="button" class="battle-exit-cancel" data-action="practice-show-result" style="${battleExitBox(buttons.cancel)}">${labels.cancel}</button>
        <button type="button" class="battle-exit-okay" data-action="raid-again" style="${battleExitBox(buttons.okay)}">${labels.okay}</button>
      </section></div>`;
  }

  private surrender() {
    const { fields, buttons, labels } = battleExit;
    return `<div class="modal-backdrop battle-exit-backdrop">
      <section class="battle-exit-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="battle-exit-copy battle-exit-progress">
        <h1 id="modal-title" style="${battleExitBox(fields.title)}"></h1>
        <p id="battle-exit-copy" style="${battleExitBox(fields.text)}"></p>
        <span id="battle-exit-progress" class="visually-hidden"><span data-surrender-destruction></span>, <span data-surrender-stars></span>.</span>
        <button type="button" class="battle-exit-cancel" data-action="close" style="${battleExitBox(buttons.cancel)}">${labels.cancel}</button>
        <button type="button" class="battle-exit-okay" data-action="end" style="${battleExitBox(buttons.okay)}">${labels.okay}</button>
      </section></div>`;
  }
  private xbowModeOptions(b: Building) {
    return `<div class="xbow-mode-options" role="group" aria-label="X-Bow targeting">${(
      [
        ['ground', 'Ground only'],
        ['both', 'Ground & air'],
      ] as const
    ).map(([mode, label]) => {
      const active = mode === (b.xbowMode ?? 'ground');
      return button(
        `xbow-mode:${mode}`,
        `<span>${label}</span><small>${xbowRange(mode)} tiles</small>`,
        `game-btn ${active ? 'green' : 'stone'}`,
        `aria-pressed="${active}"`,
      );
    }).join('')}</div>`;
  }
  private turnInfoPage(page: 'stats' | 'details') {
    if (this.infoPage === page) return;
    this.infoPage = page;
    this.buildingHammerReview = undefined;
    this.render();
    this.modalEl.querySelector('.ci-content')?.scrollTo(0, 0);
    this.modalEl.querySelector<HTMLButtonElement>('.ci-pages [aria-pressed="true"]')?.focus({ preventScroll: true });
  }

  private buildingInfoPurchase(b: Building, review: boolean) {
    const m = this.model, def = BUILDINGS[b.kind];
    const cost = m.upgradeCost(b), unavailable = m.busy >= m.builders;
    const target = `${b.id},${b.level}`, hammer = m.magicItemCount('hammer-of-building');
    const confirming = this.buildingHammerReview === target && hammer > 0 && !unavailable;
    const prefix = isGearable(b.kind) ? 'cannon' : 'producer';
    return `<button class="ci-item" data-action="${prefix}-info-hammer${confirming ? '-confirm' : ''}:${target}" aria-label="${confirming ? 'Confirm Hammer of Building' : 'Upgrade instantly with the Hammer of Building'}"${!hammer || unavailable ? ' disabled' : ''}><b>${confirming ? 'Confirm' : 'Upgrade'}</b><span>Hammer of Building</span><img src="/assets/magic-items-native/hammer-of-building.png" alt=""></button>
      <button class="ci-upgrade" data-action="${review ? 'producer-upgrade-commit:' + target : 'upgrade:' + b.id}" aria-label="${review ? 'Confirm upgrade of' : 'Upgrade'} ${def.name} for ${n(cost)} ${def.resource}"${unavailable ? ' disabled title="All builders are busy"' : ''}><b>${review ? 'Confirm' : 'Upgrade'}</b><span class="${m.state[def.resource] < cost ? 'short' : ''}">${homeAmount(cost)} <img src="/assets/hud-native/shop-${def.resource}.webp" alt=""></span></button>
      <div class="ci-time">${unavailable ? 'All builders are busy.' : 'Upgrade time'}<strong>${prefix === 'producer' ? shieldTime(m.upgradeSeconds(b) * 1000) : time(m.upgradeSeconds(b))}</strong></div>`;
  }

  private defenseInfo(b: Building, kind: GearableKind) {
    const m = this.model;
    const def = BUILDINGS[kind], max = def.maxLevel;
    const archer = kind === 'archertower';
    const current = statRows(b);
    const stats = new Map(current.map(([, label, value]) => [label, value]));
    const maxStats = new Map(statRows(b, max).map(([, label, value]) => [label, value]));
    const capped = b.level >= max;
    const gated = !capped && b.level >= m.maxLevel(kind);
    const nextStats = capped ? [] : statRows(b, b.level + 1);
    const upcoming = new Map(nextStats.map(([, label, value]) => [label, value]));
    const upgrading = !!b.upgradeEnd && !b.constructing && !b.improving && !capped;
    const weapon = usesGearedWeapon(b) ? nativeGearedWeapon(kind, b.level, b.supercharge ?? 0) : undefined;
    const tile = (label: string, value: string) =>
      `<div class="ci-tile"><dt>${label}:</dt><dd>${html(value)}</dd></div>`;
    const stat = (key: string, emblem: string, caption = key, meter = true) => {
      const value = stats.get(key)!;
      const number = (s: string) => Number(s.replaceAll(',', ''));
      const before = number(value), after = upgrading ? number(upcoming.get(key)!) : before;
      const gain = after - before;
      return `<div class="ci-tile ci-meter-tile cannon-stat${gain ? ' improved' : ''}"><img src="/assets/hud-native/info-${emblem}.webp" alt=""><dt>${caption}:</dt>
        <dd>${html(value)}${gain ? ` <strong>+ ${damageNumber(gain)}</strong>` : ''}</dd>
        ${meter ? `<i class="ci-meter"><i style="width:${pct(after / number(maxStats.get(key)!) * 100)}"></i></i>` : ''}</div>`;
    };
    const tiles = stat('Hitpoints', 'hp') + stat('Damage per second', 'damage') +
      (weapon && !archer ? stat('Damage per hit', 'damage') + stat('Shots per burst', 'burst', 'Burst fire shots', false) : '') +
      tile('Range', stats.get('Range')!.replace('tiles', 'Tiles')) +
      tile('Damage type', kind === 'mortar' ? 'Area Splash' : 'Single Target') + tile('Targets', stats.get('Targets')!.replace(' only', ''));
    const details = this.infoPage === 'details';
    const rows = details ? current.map(([, label, value], i) =>
      `<tr><th scope="row">${label}</th><td>${value}</td>${capped ? '' : `<td>${nextStats[i][2]}</td>`}</tr>`).join('') : '';
    const pages = infoPageButtons(def.name, this.infoPage, 'cannon-info-page');
    const level = upgrading ? b.level + 1 : b.level;
    const title = buildingInfoTitle(upgrading ? buildingLabels.upgrading : buildingLabels.info, def.name, level);
    const preview = archer
      ? archerTowerDemonstration(level, !!weapon)
      : kind === 'mortar' ? mortarDemonstration(level, mortarBodyMode(b)) : cannonDemonstration(level, weapon, upgrading);
    const book = b.upgradeEnd ? m.booksFor({ building: b.id })[0] : undefined;
    const item = MAGIC_ITEMS[book ?? 'book-of-building'];
    const finishBook = `<button class="ci-item cannon-info-book" data-action="producer-book:${b.id}" aria-label="Finish with the ${html(item.name)}"${book ? '' : ' disabled'}><b>${buildingLabels.finish}</b><span>${html(item.name)}</span><img src="/${item.icon!.path}" alt=""></button>`;
    const actions = b.upgradeEnd ? finishBook + fieldJobFooter(m, b) : capped || gated || b.constructing
      ? this.buildingDetailsAction(b, capped, gated, null)
      : this.buildingInfoPurchase(b, false);
    return `<div class="modal-backdrop ci-backdrop"><section class="native-info-window cannon-info${archer ? ' archer-tower-info' : kind === 'mortar' ? ' mortar-info' : ''}${weapon && !archer ? ' cannon-burst-info' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="ci-head"><h2 id="modal-title">${title}</h2>
        <div class="ci-progress" role="progressbar" aria-label="${def.name} level" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${b.level}"${upgrading ? ` aria-valuetext="Level ${b.level}, upgrading to level ${level}"` : ''}><i style="width:${pct(b.level / max * 100)}"></i>${upgrading ? `<i class="ci-next-level" style="width:${pct(100 / max)}"></i>` : ''}</div>
        <button class="ci-close" data-action="close" aria-label="Close dialog"></button></header>
      ${preview}
      <div class="ci-well"><div class="ci-content info-body">${details ?
        `<p>${html(def.description)}</p>${b.geared ? `<p>${archer ? (weapon ? 'Fast Attack' : 'Long Range') : (weapon ? 'Burst' : 'Normal')} mode</p>` : ''}<table><thead><tr><th>Stat</th><th>Level ${b.level}</th>${capped ? '' : `<th>Level ${b.level + 1}</th>`}</tr></thead><tbody>${rows}</tbody></table>` :
        `<dl class="ci-tiles">${tiles}</dl>`}</div><div class="ci-pages" role="group" aria-label="Information pages">${pages}</div></div>
      <footer class="ci-footer info-upgrade">${actions}</footer></section></div>`;
  }

  private info() {
    const m = this.model;
    const b = m.state.buildings.find((v) => v.id === m.selected);
    if (!b) return '<div class="modal-body"><p>Select a building first.</p></div>';
    const d = BUILDINGS[b.kind];
    const capped = b.level >= d.maxLevel;
    const gated = !capped && b.level >= m.maxLevel(b.kind);
    const now = statRows(b);
    const next = capped ? [] : statRows(b, b.level + 1);
    const maxRows = d.maxLevel > 1 ? statRows(b, d.maxLevel) : [];
    const townHallUpgrade = b.kind === 'townhall' && !capped && !b.upgradeEnd;
    const mergeBlocker = townHallUpgrade ? m.townHallMergeIssue(b.level) : null;
    const issue = townHallUpgrade ? m.upgradeIssue(b) : null;
    const heroHallBlocker = issue?.requiredBuilding === 'herohall' ? issue.reason : null;
    const blockedBy = heroHallBlocker
      ? 'townhall-hero-hall-blocker'
      : mergeBlocker
        ? 'townhall-merge-blocker'
        : null;
    const merges = townHallUpgrade ? townHallMergeInputs(b.level + 1) : [];
    const nextUnlocks =
      b.kind === 'barracks' || b.kind === 'darkbarracks' || b.kind === 'workshop'
        ? TROOP_ORDER.filter((k) => facilityUnlocks(b.kind, b.level + 1).includes(k)).map(
            (k) => TROOPS[k].name,
          )
        : b.kind === 'spellfactory' || b.kind === 'darkspellfactory'
          ? SPELL_ORDER.filter(
              (k) => spellFactory(k) === b.kind && SPELL_UNLOCK[k] === b.level + 1,
            ).map((k) => SPELLS[k].name)
          : [];
    return `<div class="modal-body info-body"><div class="info-hero"><img src="${hudAsset(b.kind, b.level, b.skeletonMode, b.xbowMode, b.infernoMode, b.spellMode ?? b.spellTowerWeapon, b.gearMode)}" alt=""><div><span class="eyebrow">${d.category.toUpperCase()} · LEVEL ${b.level} OF ${d.maxLevel}</span><h2>${d.name}</h2><p>${d.description}</p>${b.kind === 'skeletontrap' ? `<p class="trap-note"><b>${b.skeletonMode === 'air' ? 'Air mode' : 'Ground mode'}</b> · Skeletons pursue ${b.skeletonMode === 'air' ? 'flying' : 'ground'} troops.</p>` : ''}${d.trap ? '<p class="trap-note">Hidden from attackers until triggered. One use per attack; automatically armed for the next practice. Traps do not count toward destruction.</p>' : ''}<div class="info-levels">${Array.from({ length: d.maxLevel }, (_, i) => `<i class="${i < b.level ? 'on' : ''}"></i>`).join('')}</div></div></div>
 ${b.kind === 'xbow' && !b.constructing ? this.xbowModeOptions(b) : ''}
 ${b.kind === 'multigeartower' ? `<p><b>${b.gearMode === 'fast' ? 'Fast Attack' : 'Long Range'} mode</b></p>` : b.geared && isGearable(b.kind) ? `<p><b>${b.kind === 'archertower' ? 'Fast Attack' : 'Burst'} mode</b></p>` : ''}
 <table class="info-table"><thead><tr><th>Stat</th><th>Level ${b.level}</th><th>${capped ? 'Max' : `Level ${b.level + 1}`}</th></tr></thead><tbody>${now
   .map(([ic, label, value], i) => {
     const after = next[i]?.[2];
     const changed = after !== undefined && after !== value;
     const bar = maxRows[i] && maxRows[i][1] === label ? statBarMarkup(value, after, maxRows[i][2]) : '';
     return `<tr><td><span class="info-stat-label">${icon(ic, 15)} ${label}</span>${bar}</td><td>${value}</td><td class="${changed ? 'better' : 'same'}">${capped ? '—' : changed ? `${after} ${icon('ArrowBigUp', 13)}` : after}</td></tr>`;
   })
   .join('')}</tbody></table>
 ${nextUnlocks.length ? `<p class="upgrade-unlocks">Unlocks at level ${b.level + 1}: <b>${nextUnlocks.join(', ')}</b></p>` : ''}
 ${merges.length ? `<p class="upgrade-unlocks townhall-merge-consequence">Starting this upgrade permanently merges ${merges.map(({ kind, level }) => `level ${level} ${BUILDINGS[kind].name}`).join(', ')} into the Town Hall${b.level === 16 ? '. Inferno Artillery becomes available when Town Hall 17 completes' : ''}.</p>` : ''}
 ${mergeBlocker ? `<p id="townhall-merge-blocker" class="upgrade-unlocks townhall-merge-blocker" role="note">${icon('LockKeyhole', 15)} ${html(mergeBlocker)}</p>` : ''}
 <div class="info-upgrade">${heroHallBlocker ? `<p id="townhall-hero-hall-blocker" class="upgrade-unlocks" role="note">${icon('LockKeyhole', 15)} ${html(heroHallBlocker)}</p>` : ''}${this.buildingDetailsAction(b, capped, gated, blockedBy)}</div></div>`;
  }
  private buildingDetailsAction(
    b: Building,
    capped: boolean,
    gated: boolean,
    blockedBy: string | null,
  ) {
    const m = this.model;
    if (b.upgradeEnd) {
      const status = b.constructing
        ? 'Construction in progress'
        : b.improving
          ? buildingJobDetail(b)
          : `Upgrading to level ${b.level + 1}`;
      return `<div class="info-cost"><b>${html(status)}</b><span>${icon('Clock3', 15)} <b data-upgrade="${b.id}">${time((b.upgradeEnd - m.clock) / 1000)}</b></span></div>${button(`finish:${b.id}`, `Finish ${gem} <span data-finish="${b.id}">${m.finishCost(b)}</span>`, 'game-btn green')}`;
    }
    if (capped) return '<span class="max-level">★ Fully upgraded</span>';
    if (gated) {
      const hall = requiredTownHall(b.kind, b.level + 1);
      return `<span class="max-level locked">${icon('LockKeyhole', 15)} ${hall ? `Requires Town Hall ${hall}` : 'Maximum level for the available Town Hall tiers'}</span>`;
    }
    const cost = m.upgradeCost(b);
    const short = m.state[BUILDINGS[b.kind].resource] < cost;
    return `<div class="info-cost"><span${short ? ' class="short"' : ''}>${resource(BUILDINGS[b.kind].resource)} <b>${n(cost)}</b></span><span>${icon('Clock3', 15)} <b>${b.kind === 'wall' ? 'Instant' : time(m.upgradeSeconds(b))}</b></span><span>${icon('Hammer', 15)} <b>${m.builders - m.busy} free</b></span></div>${button(b.kind === 'wall' ? `wall-info-upgrade:${b.id}` : `upgrade:${b.id}`, `${icon('ArrowBigUp', 19)} Upgrade to level ${b.level + 1}`, `game-btn ${short || m.busy >= m.builders || blockedBy ? 'stone' : 'green'}`, m.busy >= m.builders || blockedBy ? `disabled${blockedBy ? ` aria-describedby="${blockedBy}"` : ''}` : '')}`;
  }
  private layoutPanel() {
    const m = this.model;
    const code = layoutFromLink(this.layoutCode) ?? this.layoutCode.trim();
    const shared = code ? decodeLayout(code) : null;
    const summary = this.layoutSummary(code, shared);
    return `<div class="modal-body layouts-body"><p class="layouts-note">Save the arrangement you are happy with, then experiment freely. Restoring a layout can be undone.</p>${[
      0, 1, 2,
    ]
      .map((i) => {
        const layout = m.layouts[i];
        const filled = !!layout?.slots.length;
        return `<article class="layout-row"><div class="layout-icon">${icon('LayoutGrid', 24)}</div><div><h3>${html(layout?.name ?? `Layout ${i + 1}`)}</h3><p>${filled ? `${layout!.slots.length} buildings stored` : 'Empty slot'}</p></div><div class="layout-actions">${button(`layout-save:${i}`, `${icon('Save', 16)} Save`, 'game-btn stone')}${m.canUndoSlot('layout', i) ? button(`layout-undo:${i}`, `${icon('RotateCcw', 16)} Undo save`, 'game-btn stone') : ''}${button(`layout-share:${i}`, `${icon('Upload', 16)} Share`, 'game-btn stone', filled ? '' : 'disabled')}${button(`layout-load:${i}`, `${icon('RotateCcw', 16)} Restore`, 'game-btn green', filled ? '' : 'disabled')}</div></article>`;
      })
      .join(
        '',
      )}<section class="layout-import"><h3>${icon('Download', 18)} Shared layout</h3><label for="layout-code">Layout link</label><input id="layout-code" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Paste a layout link" value="${html(this.layoutCode)}"><p class="layout-import-summary${code && !shared ? ' bad' : ''}">${html(summary)}</p><div class="layout-actions">${[
      0, 1, 2,
    ]
      .map((i) =>
        button(
          `layout-import:${i}`,
          `Copy to ${html(m.layouts[i]?.name ?? `Layout ${i + 1}`)}`,
          'game-btn blue',
          shared ? '' : 'disabled',
        ),
      )
      .join('')}</div></section></div>`;
  }
  private layoutSummary(code: string, shared: ReturnType<typeof decodeLayout>) {
    if (!code) return 'Paste a layout link someone shared, then copy it into a slot.';
    if (!shared) return 'This layout link is damaged.';
    const count = Object.values(shared.positions).reduce((t, list) => t + (list?.length ?? 0), 0);
    return `Town Hall ${shared.townhall} layout · ${n(count)} buildings`;
  }
  /** A saved layout as a link: the share sheet on phones, else the clipboard, else the field. */
  private async shareLayout(slot: number) {
    const code = this.model.layoutShareCode(slot);
    if (!code) return;
    const link = layoutLink(location.origin, code);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Crown & Clan layout', url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      this.model.notify('Layout link copied.');
      return;
    } catch (error) {
      // A dismissed share sheet needs nothing more.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    // Neither works (an insecure page, a denied permission): show it to copy by hand.
    this.layoutCode = link;
    this.render();
    const field = document.querySelector<HTMLInputElement>('#layout-code');
    field?.focus();
    field?.select();
    this.model.notify('Copy the layout link from the field below.');
  }
  /** A layout link the page was opened with: offer it in the layouts panel. */
  receiveLayout(code: string) {
    this.layoutCode = code;
    if (this.model.battle) {
      this.model.notify('Shared layout ready. Return home and open Layouts to use it.');
      return;
    }
    this.show('layouts');
  }
  private focusResearchControl(action: string) {
    const enabled = this.modalEl.querySelector<HTMLButtonElement>(`[data-action="${action}"]:not(:disabled):not([inert] *)`);
    if (enabled) enabled.focus({ preventScroll: true });
    else this.focusModalAction('close');
  }
  private reviewResearchPayment(prompt: ResearchPrompt) {
    this.researchPrompt = prompt;
    this.researchOfferId++;
    this.render();
    this.focusModalAction('close');
  }
  private researchPaymentAvailable(prompt: ResearchPrompt) {
    const m = this.model;
    if (m.battle) return false;
    if (prompt.type === 'hammer') {
      return m.researchLevel(prompt.kind) === prompt.level && !m.researchIssue(prompt.kind) &&
        m.state.research?.kind !== prompt.kind && m.magicItemCount(prompt.item) > 0;
    }
    if (m.state.research !== prompt.job || prompt.job.end <= m.clock) return false;
    if (prompt.type === 'book') return m.booksFor({ research: true }).includes(prompt.item);
    if (m.researchFinishCost > prompt.gems) return false;
    const choice = this.researchChoice;
    return prompt.type === 'finish' || !!choice && choice.kind !== prompt.job.kind &&
      m.researchLevel(choice.kind) === choice.level && !m.researchIssue(choice.kind);
  }
  private acceptResearchPayment() {
    const m = this.model, prompt = this.researchPrompt;
    if (!prompt || !this.researchPaymentAvailable(prompt)) return;
    if ((prompt.type === 'replace' || prompt.type === 'finish') && m.state.gems < m.researchFinishCost) return;
    this.researchPrompt = undefined;
    const kind = prompt.type === 'hammer' ? prompt.kind : prompt.job.kind;
    if (prompt.type === 'replace') {
      const choice = this.researchChoice!;
      m.research(choice.kind, prompt);
      if (m.state.research?.kind === choice.kind) {
        this.researchChoice = undefined;
        this.audio.effect('Troop Upgrade Start', 'build');
      }
    } else if (prompt.type === 'finish') m.finishResearch();
    else if (prompt.type === 'book') m.useBook(prompt.item, { research: true });
    else if (prompt.type === 'hammer' && m.useHammer(prompt.item, { research: kind })) this.researchChoice = undefined;
    if (this.panel !== 'research') return;
    this.render();
    const choice = this.researchChoice;
    this.focusResearchControl(choice ? `research-commit:${choice.kind},${choice.level}`
      : m.state.research?.kind === kind || prompt.type === 'replace' ? 'research-finish' : `research-start:${kind}`);
  }
  private researchPaymentDialog(prompt: ResearchPrompt) {
    const m = this.model, available = this.researchPaymentAvailable(prompt);
    const kind = prompt.type === 'hammer' ? prompt.kind : prompt.job.kind;
    const name = isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name;
    const action = `research-accept:${this.researchOfferId}`, copy = researchScreen.labels;
    const ended = 'This research offer is no longer available.';
    if (prompt.type === 'finish' || prompt.type === 'replace') {
      const busy = prompt.type === 'replace';
      const text = busy ? copy.replace : gemDialogSource.finish.upgrade.replace('<item>', name);
      const label = busy ? 'Finish current research and start the selected upgrade' : `Confirm Finish Now for ${name}`;
      return this.gemDialog(busy ? copy.busy : gemDialogSource.finish.title, available ? text : ended,
        available ? m.researchFinishCost : 0, action, label, 'research', !available);
    }
    const item = MAGIC_ITEMS[prompt.item], hammer = prompt.type === 'hammer';
    const text = (hammer ? copy.hammerText : gemDialogSource.finish.upgrade)
      .replace('<item>', name).replace('<booster>', item.name);
    return `<div class="modal-backdrop opening-form-backdrop"><section class="native-gem-dialog job-book-dialog${hammer ? '' : ' research-book-dialog'}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">${html(hammer ? copy.hammerTitle : gemDialogSource.finish.title)}</h2>
      <button class="gem-dialog-close" data-action="close" aria-label="Cancel"></button>
      <p class="gem-dialog-text">${html(available ? text : ended)}</p>
      <button class="gem-dialog-buy" data-action="${action}" aria-label="Use one ${html(item.name)}"${available ? '' : ' disabled'}><span>1</span><img src="/${item.icon!.path}" alt=""></button></section></div>`;
  }
  private researchStats(kind: ResearchKind, level: number, nextLevel: number, review = false) {
    const m = this.model;
    let rows: [string, string, string, string][];
    if (isSpellKind(kind)) {
      const d = m.spellStats(kind, level),
        next = m.spellStats(kind, nextLevel);
      rows =
        kind === 'lightning'
          ? [
              ['Zap', 'Damage', damageNumber(d.damage), damageNumber(next.damage)],
              ['Scan', 'Radius', `${d.radius}`, `${next.radius}`],
            ]
          : kind === 'heal'
            ? [
                ['Heart', 'Healing', n(d.heal * HEAL_PULSES), n(next.heal * HEAL_PULSES)],
                ['Scan', 'Radius', `${d.radius}`, `${next.radius}`],
              ]
            : kind === 'rage'
              ? [
                  ['Swords', 'Damage', `+${d.damageBoost}%`, `+${next.damageBoost}%`],
                  ['Wind', 'Speed', `+${d.speedBoost / 8}`, `+${next.speedBoost / 8}`],
                ]
              : [['Sparkles', 'Effect', d.effect, next.effect]];
    } else {
      const d = m.troopStats(kind, level),
        next = m.troopStats(kind, nextLevel);
      // Damage scaled by a rate can carry float noise (209.00000000000003): print it rounded,
      // or a narrow phone card overflows.
      rows = [
        ['Heart', 'Health', `${d.hp}`, `${next.hp}`],
        d.healer
          ? [
              'HeartPulse',
              'Healing/s',
              damageNumber(d.heal! / d.rate),
              damageNumber(next.heal! / next.rate),
            ]
          : ['Swords', 'Damage', damageNumber(d.damage), damageNumber(next.damage)],
      ];
      if (review && !d.healer) {
        const now = nativeUnitStats(kind, level).dps, after = nativeUnitStats(kind, nextLevel).dps;
        if (now || after) {
          const perSecond: [string, string, string, string] = ['Swords', 'Damage per second', damageNumber(now), damageNumber(after)];
          if (now === d.damage && after === next.damage) rows.pop();
          else rows[1][1] = 'Damage per hit';
          rows.unshift(perSecond);
        }
      }
    }
    return rows.map(([glyph, label, value, next]) => `<span>${icon(glyph, 16)} ${html(label)} <b>${html(value)}${value === next ? '' : ` <em>→ ${html(next)}</em>`}</b></span>`).join(' ');
  }
  private researchCurrency(currency: 'elixir' | 'dark' | 'gems') {
    return `<img class="research-currency" src="/assets/hud-native/shop-${currency}.webp" alt="">`;
  }
  private researchCard(kind: ResearchKind) {
    const m = this.model, spell = isSpellKind(kind);
    const name = spell ? SPELLS[kind].name : TROOPS[kind].name;
    const original = spell ? undefined : superOriginal(kind);
    const level = m.researchLevel(kind);
    const maximum = spell ? maxSpellLevelFor(kind) : maxTroopLevel(kind);
    const max = level >= maximum;
    const issue = spell ? m.spellTrainingIssue(kind) : m.troopTrainingIssue(kind);
    const required = m.researchLaboratory(kind);
    const gated = !!issue || !m.laboratory || m.laboratory.level < required;
    const currency = m.researchResource(kind), cost = m.researchCost(kind);
    const currencyName = currency === 'dark' ? 'Dark elixir' : 'Elixir';
    const shortage = m.state[currency] < cost;
    const active = m.state.research?.kind === kind;
    const disabled = !!original || max || gated || active;
    const status = original ? `Research ${TROOPS[original].name} to upgrade this Super Troop.`
      : max ? researchScreen.labels.max : issue ? `Requires ${issue.label}`
      : gated ? `Requires laboratory ${required}` : '';
    const label = active ? researchScreen.labels.active : status || `${n(cost)} ${currencyName}`;
    const tile = `<img class="research-portrait" src="${hudAsset(kind)}" alt="" draggable="false">
      <span class="research-level" aria-hidden="true">${level}</span>
      <span class="research-price${shortage && !active && !status ? ' short' : ''}">${active ? `<span data-research-tile-time>${shieldTime(m.state.research!.end - m.clock)}</span>` : status ? html(status) : `${homeAmount(cost)} ${this.researchCurrency(currency)}`}</span>`;
    return `<article class="research-tile" data-research-kind="${kind}">
      ${original ? `<div class="research-pick locked" role="img" aria-label="${html(status)}">${tile}</div>` : button(`research-start:${kind}`, tile, `research-pick${max ? ' maxed' : gated ? ' locked' : ''}${active ? ' current' : ''}`,
        `aria-label="${html(name)}, level ${level}, ${html(label)}" aria-describedby="research-desc-${kind}" ${disabled ? 'disabled' : ''}`)}
      <div class="visually-hidden" id="research-desc-${kind}"><span class="role-tag">LEVEL ${level} OF ${maximum}${max ? ' · MAX' : ` → ${level+1}`}</span> ${max || original ? '' : time(m.researchSeconds(kind)) + ' research'} <span class="research-stats">${original ? html(status) : this.researchStats(kind, level, Math.min(maximum,level+1))}</span></div>
    </article>`;
  }
  private researchWindow() {
    const m = this.model, job = m.state.research, lab = m.laboratory;
    const choice = this.researchChoice;
    const review = choice && job?.kind !== choice.kind && m.researchLevel(choice.kind) === choice.level ? choice : undefined;
    const kind = review?.kind ?? job?.kind;
    const name = kind ? (isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name) : '';
    if (choice && !review) this.researchChoice = undefined;
    const labels = researchScreen.labels;
    const title = review ? `${name} (Level ${review.level + 1})` : job ? labels.active : labels.choose;
    const portrait = kind && !isSpellKind(kind) ? (researchScreen.portraits as Record<string,string>)[TROOP_SOURCE[kind]] : undefined;
    const image = portrait ? `/assets/hud-native/research/${portrait}.webp` : kind ? hudAsset(kind) : '';
    const facility = lab?.upgradeEnd ? `<p class="facility-research-note">Upgrading to level ${lab.level+1}. Research remains available at level ${lab.level}.</p>` : '';
    let body;
    if (review) {
      const k = review.kind, currency = m.researchResource(k), cost = m.researchCost(k);
      const sourceName = isSpellKind(k) ? SPELL_NAMES[k] : TROOP_SOURCE[k];
      const description = (researchScreen.descriptions as Record<string,string>)[sourceName] ?? (isSpellKind(k) ? SPELLS[k].description : TROOPS[k].description);
      const next = review.level + 1;
      const short = m.state[currency] < cost;
      const storage = short && m.resourceCap(currency) < cost;
      const disabled = storage || !!m.researchIssue(k);
      const capacity = storage ? `<strong class="research-storage-note" id="research-storage-note">Requires ${n(cost)} ${currency === 'dark' ? 'Dark Elixir' : 'Elixir'} storage capacity.</strong>` : '';
      const hammer = isSpellKind(k) ? 'hammer-of-spells' : 'hammer-of-fighting';
      body = `<img class="research-big" src="${image}" alt="${html(name)}">
        <h3 class="research-benefits">${html(labels.benefits)}</h3>
        <div class="research-benefit-card"><b>${html(name)}</b><div class="research-review-stats research-stats">${this.researchStats(k, review.level, next, true)}</div></div>
        <p class="research-description">${capacity}${html(description.replaceAll('\\n', '\n'))}</p>
        <div class="research-duration${m.magicItemCount(hammer) ? ' with-hammer' : ''}">Upgrade time<b>${shieldTime(m.researchSeconds(k)*1000)}</b></div>
        ${m.magicItemCount(hammer) ? button(`hammer-research:${k}`,
          `<img src="/${MAGIC_ITEMS[hammer].icon!.path}" alt=""><span>${m.magicItemCount(hammer)}</span>`,
          'research-hammer', `aria-label="Upgrade ${html(name)} with ${MAGIC_ITEMS[hammer].name}"`) : ''}
        ${button(`research-commit:${k},${review.level}`, `${homeAmount(cost)} ${this.researchCurrency(currency)}`, `research-pay${short ? ' short' : ''}`,`${storage ? 'aria-describedby="research-storage-note" ' : ''}aria-label="Upgrade ${html(name)} to level ${next} for ${n(cost)} ${currency === 'dark' ? 'Dark elixir' : 'Elixir'}" ${disabled ? 'disabled' : ''}`)}`;
    } else {
      const book = job && m.booksFor({ research: true })[0];
      const banner = job ? `<img class="research-working-portrait" src="${image}" alt="">
        <div class="research-working-copy"><small>${html(labels.upgrading)}</small><b>${html(name)} (Level ${m.researchLevel(job.kind)+1})</b>
        <small>Total time:</small><strong data-research>${researchCountdown(job.end - m.clock)}</strong></div>
        <div class="research-working-finish"><small>${html(labels.finish)}</small>${button('research-finish', `<span class="research-gem-amount" id="research-gem-amount"><span data-research-cost>${m.researchFinishCost}</span><span class="visually-hidden"> gems</span></span>`, 'research-pay', 'aria-label="Finish research now" aria-describedby="research-gem-amount"')}
        ${book ? button('book-research', `<span>1</span><img src="/${MAGIC_ITEMS[book].icon!.path}" alt="">`, 'research-book', `aria-label="Finish with ${MAGIC_ITEMS[book].name}"`) : ''}</div>`
        : `<h2 class="research-hint">${html(labels.hint)}</h2>`;
      body = `<div class="research-banner">${banner}${facility}</div>
        <div class="research-tray" tabindex="0" role="region" aria-label="Troops and spells"><div class="research-grid">${researchGroups.map(group => `<div class="research-group">${group.map(k => this.researchCard(k)).join('')}</div>`).join('')}</div></div>`;
    }
    return `<div class="modal-backdrop research-backdrop"><section class="research-window research-body ${review ? 'review' : job ? 'working' : 'idle'}" role="dialog" aria-modal="true" aria-labelledby="research-title">
      <h2 id="research-title">${html(title)}</h2>
      ${review ? button('research-back', '', 'research-back', 'aria-label="Back to research choices"') : ''}
      ${button('close', '', 'research-close', 'aria-label="Close dialog"')}${body}</section></div>`;
  }
  private researchLocked() {
    const m = this.model;
    const building = m.state.buildings.find((b) => b.kind === 'laboratory' && b.constructing);
    const required = unlockTownHall('laboratory');
    const locked = m.townhallLevel < required;
    const title = building
      ? 'Laboratory under construction'
      : locked
        ? `Research unlocks at Town Hall ${required}`
        : 'Build a Laboratory';
    const detail = building?.upgradeEnd
      ? `Research opens when construction finishes in <b data-upgrade="${building.id}">${time((building.upgradeEnd - m.clock) / 1000)}</b>.`
      : locked
        ? 'Upgrade your Town Hall, then build a Laboratory to research troop upgrades.'
        : 'Find the Laboratory in the Army section of the Shop.';
    const action = building
      ? ''
      : locked
        ? button('progression', 'View Town Hall progression', 'game-btn blue')
        : button('shop:Army', 'Open Army Shop', 'game-btn green');
    return `<div class="modal-body confirm-body"><h2>${title}</h2><p>${detail}</p>${action}</div>`;
  }
  private campaignMap(index: number) {
    return `<button class="campaign-map-button" data-action="campaign-scout:${index}" aria-label="Scout ${html(NATIVE_CAMPAIGN[index].name)}"><img class="campaign-map" data-campaign-map="${index}" alt="${html(NATIVE_CAMPAIGN[index].name)} base layout" width="94" height="94" decoding="async" draggable="false"></button>`;
  }
  private campaignMapObserver?: IntersectionObserver;
  private observeCampaignMaps() {
    this.campaignMapObserver?.disconnect();
    const list = this.modalEl.querySelector('.campaign-list');
    if (!list) return;
    const images = list.querySelectorAll<HTMLImageElement>('img[data-campaign-map]:not([src])');
    const load = (image: HTMLImageElement) =>
      (image.src = campaignMapSource(Number(image.dataset.campaignMap)));
    if (typeof IntersectionObserver !== 'function') {
      images.forEach(load);
      return;
    }
    // Native lazy loading postpones decoding, but building every blob still blocks Attack.
    const observer = new IntersectionObserver(
      (entries, observer) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting || !list.contains(target) || !list.isConnected) continue;
          observer.unobserve(target);
          load(target as HTMLImageElement);
        }
      },
      { root: list, rootMargin: '160px 0px' },
    );
    this.campaignMapObserver = observer;
    images.forEach((image) => observer.observe(image));
  }
  /** The stage a scouting preview shows. */
  private scoutedStage = 0;
  private scoutLogReturn?: BattleLogReturn;
  private scoutCampaignFocus: FocusMark | null = null;
  private scoutFromResult = false;
  /**
   * An enlarged look at a campaign village before attacking: its layout, the defenses on show
   * (hidden Teslas and traps stay hidden, as in battle), the loot left and the suggested tier.
   */
  /** The Practice guide's words, in the client's colours, and its Skip. */
  private practiceGuideBanner() {
    const text = this.model.guideText;
    return `<div class="practice-guide" role="status" aria-live="polite">${icon('Info', 22)}<p>${text ? guideMarkup(text) : 'Follow the guide.'}</p>${button('guide-skip', 'Skip guide', 'game-btn stone')}</div>`;
  }
  /** A Practice level's own army, as its scout page shows it. */
  private practiceArmy(drill: PracticeLevel, firstAttempt: boolean) {
    const heroes = drill.heroes
      .map((hero) => `<b>${HERO_SOURCE[hero.kind]}</b> level ${hero.level}`)
      .join(' · ');
    const cargo = drill.siegeCargo
      ?.map(({ kind, count, level }) => `${count} × ${TROOPS[kind].name} · Level ${level}`)
      .join(' · ');
    return `<h3>Army provided</h3><p class="campaign-scout-note">${PRACTICE_TEXTS.title} brings its own army at these levels; yours stays home.${drill.steps.length ? (firstAttempt ? ' Your first attack is guided step by step.' : '') : ''}</p>${this.composition(drill.army, drill.spells, drill)}${cargo ? `<p><b>Battle Blimp cargo</b> · ${cargo}</p>` : ''}${heroes ? `<p class="preset-heroes">${icon('ShieldCheck', 14)} ${heroes}</p>` : ''}`;
  }
  private campaignLockReason(index: number) {
    if (campaignPending(index)) return 'This village is coming soon.';
    if (this.model.campaignOpen(index)) return '';
    const drill = practiceLevelAt(index);
    if (drill) return `Opens at Town Hall ${drill.townHall}.`;
    const names = NATIVE_CAMPAIGN[index].dependencies.map((stage) => NATIVE_CAMPAIGN[stage - 1].name);
    return `Earn a star in ${names.join(' or ')} to unlock.`;
  }
  private campaignScout() {
    const m = this.model,
      i = this.scoutedStage,
      v = NATIVE_CAMPAIGN[i];
    const lockReason = this.campaignLockReason(i);
    const locked = !!lockReason;
    const loot = m.campaignLoot(i, 'goblin-v1');
    const drill = practiceLevelAt(i);
    const counts = new Map<string, number>();
    for (const b of nativeBuildings(i)) {
      if (b.kind === 'tesla') continue;
      const armedHut = b.kind === 'builder' && !b.npc && builderHutWeapon(b.level);
      if (!isDefense(b.kind) && !armedHut && !goblinWeaponFor(b)) continue;
      const name = b.npc ? NPC_BUILDINGS[b.npc].name : BUILDINGS[b.kind].name;
      const mode = drill && b.geared ? (b.kind === 'archertower' ? ' · Fast Attack' : ' · Burst mode') : '';
      const label = name + mode;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const defenses = [...counts].sort((a, b) => b[1] - a[1]);
    const attackLabel = locked
      ? 'Locked'
      : !drill && !m.armyReady
        ? 'Prepare army'
        : `Attack ${icon('ArrowRight', 17)}`;
    const back = this.scoutLogReturn
      ? button('scout-back-log', 'Back to battle log', 'game-btn stone')
      : button('campaign', 'Back to campaign', 'game-btn stone');
    return `<div class="campaign-scout"><div class="modal-body campaign-scout-content"><img class="campaign-scout-map" src="${campaignMapSource(i)}" alt="${html(v.name)} base layout" width="320" height="320"><div class="campaign-scout-info"><span class="eyebrow">STAGE ${v.stage}${v.family === 'forged' ? ' · FAN-MADE' : ''}${v.recommendedTownHall ? ` · SUGGESTED TOWN HALL ${v.recommendedTownHall}` : ''}</span><h2>${html(v.name)}</h2><p class="campaign-loot" aria-label="Remaining loot">${coin} ${n(loot.gold)} ${elixir} ${n(loot.elixir)}${loot.dark !== undefined ? ` ${resource('dark')} ${n(loot.dark)}` : ''}</p>${lockReason ? `<p class="campaign-scout-note">${html(lockReason)}</p>` : ''}${drill ? this.practiceArmy(drill, !(m.state.nativeCampaign?.stars[i] ?? 0)) : ''}<h3>Defenses on show</h3>${defenses.length ? `<ul class="campaign-scout-defenses">${defenses.map(([name, count]) => `<li><b>${count}×</b> ${html(name)}</li>`).join('')}</ul>` : '<p>No defenses in sight.</p>'}<p class="campaign-scout-note">Traps and hidden defenses are not shown until they trigger.</p></div></div><div class="modal-footer confirm-actions campaign-scout-actions">${back}${drill?.steps.length && !locked && (m.state.nativeCampaign?.stars[i] ?? 0) ? button(`attack-guided:${i}`, `${icon('Info', 17)} Guided attack`, 'game-btn blue') : ''}${button(`attack:${i}`, attackLabel, 'game-btn orange', locked ? 'disabled' : '')}</div></div>`;
  }
  private practiceCargo: SiegeCargoEntry[] = [];
  private practiceCargoTroops() {
    return TROOP_ORDER.filter(
      (kind) => !isSiege(kind) && !superOriginal(kind) && this.model.troopUnlocked(kind),
    );
  }
  private practiceCargoHousing() {
    return this.practiceCargo.reduce((sum, { kind, count }) => sum + TROOPS[kind].space * count, 0);
  }
  private practiceCargoPanel() {
    const capacity = siegeCargoCapacity(this.model.clanCastle?.level ?? 0);
    const housing = this.practiceCargoHousing();
    const rows = this.practiceCargoTroops().map((kind) => {
      const { name, space } = TROOPS[kind];
      const count = this.practiceCargo.find((entry) => entry.kind === kind)?.count ?? 0;
      return `<li><img src="${hudAsset(kind)}" alt=""><span><b>${name}</b><small>Level ${this.model.troopLevel(kind)} · ${space} housing</small></span>${button(`practice-cargo-remove:${kind}`, '−', 'game-btn stone', `aria-label="Remove ${name}" ${count ? '' : 'disabled'}`)}<output aria-label="${name} in cargo">${count}</output>${button(`practice-cargo-add:${kind}`, '+', 'game-btn green', `aria-label="Add ${name}" ${housing + space <= capacity ? '' : 'disabled'}`)}</li>`;
    });
    return `<div class="modal-body practice-cargo-body"><p>Deploy a siege to carry these troops. End the siege to release them, or wait for it to fall.</p><p role="status" class="practice-cargo-capacity">${housing} / ${capacity} troop housing</p><ul class="practice-cargo-rows">${rows.join('')}</ul></div><footer class="modal-footer practice-cargo-footer">${button('practice-cargo-back', 'Back', 'game-btn stone')}${button('practice-cargo-start', 'Start practice', 'game-btn green', housing && housing <= capacity && this.model.siegeCount ? '' : 'disabled')}</footer>`;
  }
  /** Campaign list filter and position; kept between visits. */
  private campaignFilter: 'all' | 'open' | 'stars' | 'done' = 'all';
  private campaignScroll: number | null = null;
  /** Card markup by stage; rebuilt only when that stage's stars, lock or loot change. */
  private campaignCards = new Map<number, { key: string; markup: string }>();
  private singlePlayerMap(stars: readonly number[]) {
    const m = this.model;
    const score = goblinMapScore(stars);
    const i = this.mapSelected;
    const stage = i === null ? null : NATIVE_CAMPAIGN[i];
    const loot = i === null ? null : m.campaignLoot(i, 'goblin-v1');
    const reason = i === null ? '' : this.campaignLockReason(i);
    const amounts = loot ? `<b aria-label="${n(loot.gold)} gold">${n(loot.gold)} ${coin}</b><b aria-label="${n(loot.elixir)} elixir">${n(loot.elixir)} ${elixir}</b>${loot.dark !== undefined ? `<b aria-label="${n(loot.dark)} dark elixir">${n(loot.dark)} ${resource('dark')}</b>` : ''}` : '';
    const description = reason || (loot ? `${n(loot.gold)} gold, ${n(loot.elixir)} elixir${loot.dark !== undefined ? `, ${n(loot.dark)} dark elixir` : ''}` : '');
    const footer = stage ? button(`map-scout:${i}`,
      `<strong>${reason ? html(stage.name) : 'Available loot:'}</strong><span>${reason ? html(reason) : amounts}</span>`,
      'map-loot-readout', `aria-label="Scout ${html(stage.name)} from map" aria-description="${html(description)}" title="Scout ${html(stage.name)}"`)
      : '<span class="map-select-hint">Select a village</span>';
    return `<section class="goblin-map-pane" aria-label="Goblin campaign"><header class="goblin-map-header"><h2>Single Player</h2><span aria-label="Stars Total ${score.earned} of ${score.maximum}"><b>${score.earned}/${score.maximum}</b><img src="/assets/hud-native/map-star-earned.webp" alt=""></span></header><div class="goblin-map-window">${goblinMapMarkup(stars, index => m.campaignOpen(index), i, html)}<footer class="goblin-map-loot" aria-live="polite">${footer}</footer></div></section>`;
  }
  private campaign() {
    const stars = this.model.state.nativeCampaign?.stars ?? [];
    const next = this.nextCampaignStage();
    const filter = this.campaignFilter;
    const option = (value: string, label: string) =>
      `<option value="${value}"${value === filter ? ' selected' : ''}>${label}</option>`;
    // Where each part of the map begins, for the section jump.
    const sections = (['goblin', 'challenge', 'forged'] as const)
      .map(
        (family) =>
          [family, NATIVE_CAMPAIGN.findIndex((v) => (v.family ?? 'goblin') === family)] as const,
      )
      .filter(([, i]) => i >= 0);
    const sectionName = {
      goblin: 'Goblin map',
      challenge: PRACTICE_TEXTS.title,
      forged: 'Fan-made villages',
    };
    // Distinguish the community villages from the Goblin campaign and Practice lessons.
    const forged = NATIVE_CAMPAIGN.filter((v) => v.family === 'forged').length;
    const shown = (i: number) => {
      const score = stars[i] ?? 0;
      const open = this.model.campaignOpen(i) && !campaignPending(i);
      if (this.battleMenuMode === 'practice') return !!practiceLevelAt(i);
      if (filter === 'open') return open && !score;
      if (filter === 'stars') return open && score < 3;
      if (filter === 'done') return score === 3;
      return true;
    };
    const ladder = this.model.ladderPreview.match;
    const armyReady = this.model.armyReady;
    const prepare = armyReady
      ? ''
      : button('campaign-army', `${icon('Tent', 17)} Prepare army`, 'game-btn green');
    const practice = button('practice', `${icon('ShieldCheck', 17)} Practice your defense`, 'game-btn blue', armyReady ? '' : 'disabled');
    const cargo = this.model.siegeCount && this.model.clanCastle ? button('practice-cargo', 'Practice siege cargo', 'game-btn blue') : '';
    const match = button('ladder', `${icon('Trophy', 17)} Ladder match <small>+${ladder.win} / −${ladder.loss}</small>`, 'game-btn orange', `${armyReady ? '' : 'disabled'} aria-label="Ladder match: win up to ${ladder.win} trophies, lose ${ladder.loss}"`);
    if (this.battleMenuMode === 'multiplayer') return multiplayerMenu(this.model);
    const viewToggle = `<div class="campaign-view-toggle" role="group" aria-label="Campaign layout">${button('campaign-view:map', 'Map', `view-pill${this.campaignView === 'map' ? ' active' : ''}`, `aria-pressed="${this.campaignView === 'map'}"`)}${button('campaign-view:list', `${icon('List', 15)} List`, `view-pill${this.campaignView === 'list' ? ' active' : ''}`, `aria-pressed="${this.campaignView === 'list'}"`)}${button('campaign-view:trail', `${icon('Map', 15)} Trail map`, `view-pill${this.campaignView === 'trail' ? ' active' : ''}`, `aria-pressed="${this.campaignView === 'trail'}"`)}</div>`;
    const body =
      this.battleMenuMode === 'single' && this.campaignView === 'trail'
        ? this.campaignTrailMap(stars, shown, armyReady, next)
        : `<div class="modal-body campaign-list">${NATIVE_CAMPAIGN.map(
            (v, i) => {
              if (!shown(i)) return '';
              const loot = this.model.campaignLoot(i, 'goblin-v1');
              const pending = campaignPending(i);
              const locked = !this.model.campaignOpen(i),
                score = stars[i] ?? 0;
              // A Practice level brings its own army and opens at its Town Hall.
              const drill = practiceLevelAt(i);
              const needsArmy = !locked && !pending && !drill && !armyReady;
              const lockReason = this.campaignLockReason(i);
              const key = `${locked}|${needsArmy}|${score}|${loot.gold}|${loot.elixir}|${loot.dark}`;
              const cached = this.campaignCards.get(i);
              if (cached?.key === key) return cached.markup;
              const markup = `<article class="campaign-card ${locked || pending ? 'locked' : ''}" id="campaign-stage-${i}" data-stage="${v.stage}"><div class="campaign-number">${locked ? icon('LockKeyhole', 22) : v.stage}</div>${this.campaignMap(i)}<div class="campaign-info"><span>${drill ? PRACTICE_TEXTS.title.toUpperCase() : 'SINGLE PLAYER'}</span><h3>${v.name}</h3><p>${lockReason ? html(lockReason) : drill ? `Fought with its own army: ${practiceArmyLine(drill)}. Yours stays home.` : v.dependencies.length ? 'Win a star to open the next path.' : 'Your campaign begins here.'}</p>${v.family === 'forged' ? '<small class="campaign-fan-made">Fan-made · not a client village</small>' : ''}${v.recommendedTownHall ? `<small class="campaign-recommendation">Suggested Town Hall: ${v.recommendedTownHall}</small>` : ''}<div class="campaign-loot" aria-label="Remaining loot">${coin} ${n(loot.gold)} ${elixir} ${n(loot.elixir)}${loot.dark !== undefined ? ` ${resource('dark')} ${n(loot.dark)}` : ''}</div>${loot.gold || loot.elixir || loot.dark ? '' : `<small class="campaign-depleted">Loot depleted${score < 3 ? ' · Replay for stars' : ' · Village cleared'}</small>`}</div><div class="campaign-action"><div class="campaign-stars" role="img" aria-label="${starCountLabel(score)}">${clashStarsMarkup(score, 3, 18)}</div>${button(`attack:${i}`, pending ? 'Coming soon' : locked ? 'Locked' : needsArmy ? 'Scout' : `Attack ${icon('ArrowRight', 17)}`, 'game-btn ' + (locked || pending ? 'stone' : 'orange'), locked || pending ? 'disabled' : '')}</div></article>`;
              this.campaignCards.set(i, { key, markup });
              return markup;
            },
          ).join('')}</div>`;
    if (this.battleMenuMode === 'practice') {
      return `<div class="practice-mode-toolbar"><h2>Practice</h2>${practice}${cargo}</div>${body}`;
    }
    return `<div class="campaign-summary">${prepare}${practice}${cargo}${match}${icon('Map', 23)} <span>${NATIVE_CAMPAIGN.length} villages · ${forged} fan-made</span><b>${stars.reduce((a, b) => a + b, 0)} / ${NATIVE_CAMPAIGN.length * 3} ${icon('Star', 17)}</b></div><div class="campaign-nav">${next === null ? '' : button('campaign-continue', `${icon('ArrowRight', 17)} Continue · ${html(NATIVE_CAMPAIGN[next].name)}`, 'game-btn orange')}${viewToggle}<select id="campaign-filter" aria-label="Show villages">${option('all', 'All villages')}${option('open', 'Not yet won')}${option('stars', 'Missing stars')}${option('done', 'Three stars')}</select><select id="campaign-section" aria-label="Jump to">${'<option value="">Jump to…</option>'}${sections.map(([family, i]) => `<option value="${i}">${sectionName[family]} · ${NATIVE_CAMPAIGN[i].stage}+</option>`).join('')}</select></div><p class="campaign-rules">Campaign villages: no time limit · no trophy changes · loot does not replenish</p>${body}${this.campaignView === 'map' ? this.singlePlayerMap(stars) : ''}`;
  }
  private campaignTrailMap(
    stars: number[],
    shown: (i: number) => boolean,
    armyReady: boolean,
    next: number | null,
  ) {
    const biomeStars = new Map<string, { earned: number; total: number }>();
    NATIVE_CAMPAIGN.forEach((v, i) => {
      if (!shown(i)) return;
      const biome = campaignBiome(v.stage, v.family);
      const entry = biomeStars.get(biome.id) ?? { earned: 0, total: 0 };
      entry.earned += stars[i] ?? 0;
      entry.total += 3;
      biomeStars.set(biome.id, entry);
    });
    let lastBiome = '';
    const nodes = NATIVE_CAMPAIGN.map((v, i) => {
      if (!shown(i)) return '';
      const biome = campaignBiome(v.stage, v.family);
      const header =
        biome.id !== lastBiome
          ? (() => {
              lastBiome = biome.id;
              const tally = biomeStars.get(biome.id)!;
              return `<div class="trail-biome-banner" data-biome="${biome.id}"><span>${html(biome.name)}</span><b>${tally.earned} / ${tally.total} ★</b></div>`;
            })()
          : '';
      const loot = this.model.campaignLoot(i, 'goblin-v1');
      const pending = campaignPending(i);
      const locked = !this.model.campaignOpen(i);
      const score = stars[i] ?? 0;
      const drill = practiceLevelAt(i);
      const needsArmy = !locked && !pending && !drill && !armyReady;
      const side = i % 2 === 0 ? 'left' : 'right';
      const stateCls = locked || pending ? 'locked' : i === next ? 'current' : score === 3 ? 'cleared' : 'open';
      const beacon = i === next ? '<span class="trail-frontier-pill">NEXT FRONTIER</span>' : '';
      return `${header}<article class="trail-node ${side} ${stateCls}" data-biome="${biome.id}" id="campaign-stage-${i}" data-stage="${v.stage}"><div class="trail-pin" aria-hidden="true">${locked ? icon('LockKeyhole', 18) : `<span>${v.stage}</span>`}</div><div class="trail-card">${beacon}<header><strong>${html(v.name)}</strong><div class="campaign-stars" role="img" aria-label="${starCountLabel(score)}">${clashStarsMarkup(score, 3, 16)}</div></header><div class="trail-loot">${coin} ${n(loot.gold)} ${elixir} ${n(loot.elixir)}${loot.dark !== undefined ? ` ${resource('dark')} ${n(loot.dark)}` : ''}</div>${button(`attack:${i}`, pending ? 'Soon' : locked ? 'Locked' : needsArmy ? 'Scout' : `Attack ${icon('ArrowRight', 15)}`, `game-btn ${locked || pending ? 'stone' : 'orange'} trail-btn`, locked || pending ? 'disabled' : '')}</div></article>`;
    }).join('');
    return `<div class="modal-body campaign-trail-map" aria-label="Goblin Trail Map"><div class="trail-road" aria-hidden="true"></div>${nodes}</div>`;
  }

  private applyDeploymentBar() {
    const { size, rows } = this.displayPreferences;
    this.root.style.setProperty('--deployment-scale', String(size / 100));
    this.root.classList.toggle('deploy-two-rows', rows);
    const range = this.root.querySelector<HTMLInputElement>('#deployment-size');
    if (range) {
      const progress = (size - deploymentSize.min) / (deploymentSize.max - deploymentSize.min);
      range.parentElement?.style.setProperty('--slider-fill', `${100 * progress}%`);
      range.value = String(size);
      range.setAttribute('aria-valuetext', `${size}%`);
    }
    const toggle = this.root.querySelector<HTMLButtonElement>('[data-action="deployment-rows"]');
    if (toggle) {
      toggle.setAttribute('aria-checked', String(rows));
      toggle.textContent = rows ? deploymentText.on : deploymentText.off;
    }
  }

  private deploymentCards() {
    const s = this.model.state;
    const army = TROOP_ORDER.filter(k => s.army[k] > 0);
    const spells = SPELL_ORDER.filter(k => s.spells[k] > 0);
    const sample = !army.length && !spells.length;
    if (sample) {
      army.push('swordsman', 'archer', 'giant', 'goblin', 'wallbreaker', 'wizard');
      spells.push('lightning', 'heal');
    }
    const troops = army.map(k => ({
      category: isSiege(k) ? 'siege' : 'troop', name: TROOPS[k].name, image: hudAsset(k),
      count: sample ? 1 : s.army[k], level: this.model.troopDisplayLevel(k),
    }));
    const heroes = this.model.heroLineup.flatMap(k => {
      const level = this.model.heroProgress(k)?.level;
      return level ? [{ category: 'hero', name: HERO_SOURCE[k], image: heroRosterIcon(k), count: 1, level }] : [];
    });
    const magic = spells.map(k => ({
      category: 'spell', name: SPELLS[k].name, image: hudAsset(k),
      count: sample ? 1 : s.spells[k], level: this.model.spellLevel(k),
    }));
    return { units: [...troops, ...heroes], spells: magic };
  }

  /** Warm just the portraits this village will show on its first offline deployment. */
  deploymentPortraits() {
    const cards = this.deploymentCards();
    return [...cards.units, ...cards.spells].map(card => card.image);
  }

  private deploymentSettings() {
    const adjusting = this.panel === 'deployment-bar';
    const title = adjusting ? deploymentText.size : deploymentText.more;
    let content: string;
    if (adjusting) {
      const { units, spells } = this.deploymentCards();
      const card = ({ category, name, image, count, level }: (typeof units)[number]) =>
        `<span class="deploy-preview-card ${category}" role="img" aria-label="${html(name)}, level ${level}, ${count} available"><img src="${image}" alt=""><b>x${count}</b><small>${level}</small></span>`;
      return `<div class="modal-backdrop deploy-adjust-backdrop"><section class="deployment-adjust" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        ${this.deploymentHeader(title)}
        <div class="deployment-preview" role="group" aria-label="Deployment preview" tabindex="0">${['troop', 'siege', 'hero', 'spell'].map(kind => {
          const group = kind === 'spell' ? spells : units.filter(unit => unit.category === kind);
          return `<div class="raid-card-group" data-deploy-group="${kind}">${group.map(card).join('')}</div>`;
        }).join('')}</div>
        <div class="deployment-slider"><span class="deployment-slider-fill"></span><span class="deployment-slider-knob"></span>
          <input type="range" id="deployment-size" aria-label="${deploymentText.size}" min="${deploymentSize.min}" max="${deploymentSize.max}" value="${deploymentSize.default}" step="1"></div>
        ${button('deployment-reset', '', 'deployment-reset', `aria-label="${deploymentText.reset}"`)}
        <div class="deploy-rows-choice"><span id="deployment-rows-label">${deploymentText.rows}</span>
          <button data-action="deployment-rows" role="switch" aria-labelledby="deployment-rows-label" aria-description="${html(deploymentText.rowsInfo)}" title="${html(deploymentText.rowsInfo)}" aria-checked="false">${deploymentText.off}</button></div>
        </section></div>`;
    }
    const dark = this.displayPreferences.darkClouds;
    content = `<div class="deploy-setting-row"><strong>${deploymentText.size}</strong>${button('deployment-bar', deploymentText.adjust, 'deploy-setting-action')}</div>
      <div class="deploy-setting-row"><strong id="dark-clouds-label">${html(darkCloudsText.title)}</strong>
      <details class="cloud-help"><summary aria-label="About dark clouds"></summary><p>${html(darkCloudsText.info)}</p></details>
      <button class="deploy-setting-action cloud-setting" data-action="dark-clouds" role="switch" aria-labelledby="dark-clouds-label" aria-description="${html(darkCloudsText.info)}" title="${html(darkCloudsText.info)}" aria-checked="${dark}">${dark ? deploymentText.on : deploymentText.off}</button></div>`;
    return `<div class="modal-backdrop"><section class="deploy-setting-window" role="dialog" aria-modal="true" aria-labelledby="modal-title">${this.deploymentHeader(title)}${content}</section></div>`;
  }

  private deploymentHeader(title: string) {
    return `<header class="deploy-setting-header"><h1 id="modal-title">${title}</h1>${button('close','','deploy-setting-close','aria-label="Close dialog"')}</header>`;
  }

  private settings() {
    const s = this.model.state.settings;
    const volume = (kind: 'sound' | 'music', on: boolean) => {
      const id = kind === 'sound' ? 'effects-volume' : 'music-volume';
      const value = Math.round(
        (kind === 'sound' ? (s.effectsVolume ?? 1) : (s.musicVolume ?? MUSIC_VOLUME)) * 100,
      );
      const name = kind === 'sound' ? 'Sound effects volume' : 'Music volume';
      return `<label class="audio-volume${on ? '' : ' muted'}" for="${id}"><span>Volume${on ? '' : ' · Muted'}</span><output id="${id}-value" for="${id}">${value}%</output><input id="${id}" type="range" min="0" max="100" step="1" value="${value}" aria-label="${name}" aria-valuetext="${value} percent${on ? '' : ', muted'}"></label>`;
    };
    return `<div class="modal-body settings-body">${(
      [
        ['sound', 'Sound effects', 'Little sounds for big moments.', s.sound],
        ['music', 'Music', 'The original Home theme and battle music.', s.music],
        [
          'motion',
          'Reduced motion',
          this.model.systemReducedMotion
            ? `Less camera shake and decorative movement. Your device asks for reduced motion${s.fullMotion ? '; full motion is on by your choice' : ''}.`
            : 'Less camera shake and decorative movement.',
          this.model.reducedMotion,
        ],
        [
          'battery',
          'Battery saver',
          'Draws 30 frames a second at no more than 2× sharpness, so phones run cooler and last longer.',
          !!s.batterySaver,
        ],
        ['village-shortcuts', 'Village shortcuts', 'Show Map, Awards, the army roster and Collect on Home.', !!s.villageShortcuts],
        ['camera-buttons', 'Village camera buttons', 'Show zoom and center buttons on Home.', !!s.cameraButtons],
        [
          'hero-ability-auto',
          'Automatic Hero abilities',
          'Use an unspent Hero ability when the Hero takes lethal damage.',
          !s.manualHeroAbilities,
        ],
        // Only where the browser can vibrate (not iOS Safari).
        ...(typeof navigator.vibrate === 'function'
          ? ([
              [
                'haptics',
                'Vibration',
                'A light tap when your troops land, buildings fall and stars are won.',
                s.haptics !== false,
              ],
            ] as const)
          : []),
        ...(this.fullscreen.available
          ? ([
              [
                'fullscreen',
                'Full screen',
                "Hides the browser's address bar and tabs. Your browser's back, swipe or Esc leaves.",
                this.fullscreen.active,
              ],
            ] as const)
          : []),
      ] as const
    )
      .map(
        ([k, title, desc, on]) =>
          `<div class="setting-row${k === 'sound' || k === 'music' ? ' audio-setting' : ''}"><div class="setting-copy"><h3>${title}</h3><p>${desc}</p></div><button class="toggle ${on ? 'on' : ''}" data-action="${k}" role="switch" aria-checked="${on}" aria-label="${title}"><span></span></button>${k === 'sound' || k === 'music' ? volume(k, on) : ''}</div>`,
      )
      .join('')}${
      // iPhone Safari has no full screen for pages; an installed copy runs without its bars.
      !this.fullscreen.available && safariTab()
        ? `<div class="setting-row setting-tip"><div><h3>Full screen</h3><p>Tap Share, then Add to Home Screen, to play without the browser's bars. The installed game keeps its own save: export your village below and import it there.</p></div></div>`
        : ''
    }<div class="setting-row"><button class="deploy-setting-action" data-action="more-settings">${deploymentText.more}</button></div><div class="save-section"><h3>${icon('Save', 20)} Your village, saved</h3><p>Progress is saved automatically in this browser. Export a backup to keep it safe or move to another device. Importing replaces this village.</p><div>${button('export', `${icon('Download', 18)} Export village`, 'game-btn blue')}${button('export-village', `${icon('Download', 18)} Export without recordings`, 'game-btn stone')}${button('import', `${icon('Upload', 18)} Import backup`, 'game-btn stone')}${(() => {
      const replaced = replacedVillage();
      return replaced
        ? button(
            'import-undo',
            `${icon('RotateCcw', 18)} Undo import (${new Date(replaced.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })})`,
            'game-btn stone',
          )
        : '';
    })()}</div></div>${button('help', 'Game guide', 'game-btn stone')}<div class="settings-note">${this.offlineNote()}<br>Version 0.2 · Independent fan project · Clash of Clans assets and trademarks belong to Supercell</div></div>`;
  }
  /** What offline play covers right now, from the service worker's own report. */
  private offlineNote() {
    const status = offlineStatus();
    if (status === 'unsupported')
      return 'Frontend-only · Offline play is not available in this browser session';
    if (status === 'preparing') return 'Frontend-only · Preparing offline play…';
    const scope =
      'your village and the art you have already seen are saved; campaign villages you have not visited yet need a connection';
    if (status === 'ready') return `Frontend-only · Ready offline: ${scope}`;
    return `Frontend-only · Some art could not be saved for offline play (${scope}). ${button('offline-retry', 'Retry', 'replay-link')}`;
  }
  /** The league's own daily bonus, which is where ore comes from. */
  /** The Star Bonus line: stars still needed, the cooldown, or ready. */
  private starBonusStatus() {
    const m = this.model,
      bonus = m.starBonus,
      waiting = Math.max(0, bonus.readyAt - m.clock);
    const short = Math.max(0, STAR_BONUS_STARS - bonus.stars);
    const status = short
      ? `${short} more ${short === 1 ? 'star' : 'stars'}`
      : waiting
        ? `Ready in ${time(waiting / 1000)}`
        : 'Ready to collect';
    return m.starBonusStacked ? `${status} · Next bonus stacked` : status;
  }
  private starBonusCard() {
    const m = this.model,
      bonus = m.starBonus,
      reward = m.starBonusPayout;
    const parts = (['gold', 'elixir', 'dark'] as const)
      .filter((k) => reward[k] > 0)
      .map((k) => `<span>${resource(k)} ${n(reward[k])}</span>`)
      .concat(
        ORE_KEYS.filter((k) => reward[k] > 0).map(
          (k) => `<span>${gearImage(k)} ${n(reward[k])}</span>`,
        ),
      )
      .join('');
    const status = this.starBonusStatus();
    // A Town Hall upgrade's boost multiplies the reward shown; resources go to the Treasury.
    const boost = m.starBonusBoosted
      ? `<p class="star-bonus-note boosted">${icon('Zap', 14)} ${TOWN_HALL_BOOST_MULTIPLIER}× Town Hall boost · ${time(((bonus.boostUntil ?? 0) - m.clock) / 1000)} left</p>`
      : '';
    const where = m.clanCastle
      ? `<p class="star-bonus-note">Gold, Elixir and Dark Elixir are banked in the Clan Castle’s Treasury.</p>`
      : '';
    return `<div class="star-bonus${m.starBonusBoosted ? ' boosted' : ''}"><div class="star-bonus-head">${icon('Star', 20)}<b>Star Bonus</b><small data-star-bonus-status>${Math.min(bonus.stars, STAR_BONUS_STARS)}/${STAR_BONUS_STARS} stars · ${status}</small></div><div class="star-bonus-reward">${parts}</div>${boost}${where}${button('star-bonus', 'Collect', 'game-btn green', m.starBonusReady ? '' : 'disabled')}</div>`;
  }
  /** Achievement tiers and Starter Pass rewards waiting to be claimed. */
  private get awardsReady() {
    const m = this.model;
    return m.achievementsReady + (m.starterActive ? m.starterClaimable : 0);
  }
  /** The Starter Pass summary in the profile, while it runs (Town Halls below 7). */
  private starterCard() {
    const m = this.model;
    if (!m.starterActive) return '';
    const points = m.starterPoints,
      ready = m.starterClaimable;
    return `<div class="starter-card"><div class="star-bonus-head">${icon('Flag', 20)}<b>${STARTER_TITLE}</b><small>${n(Math.min(points, STARTER_MAX_POINTS))} / ${n(STARTER_MAX_POINTS)} points</small></div><span class="journey-bar" role="progressbar" aria-label="Starter Pass points" aria-valuemin="0" aria-valuemax="${STARTER_MAX_POINTS}" aria-valuenow="${Math.min(points, STARTER_MAX_POINTS)}"><i style="width:${Math.min(100, (points / STARTER_MAX_POINTS) * 100)}%"></i></span>${button('starter', `${icon('ListChecks', 16)} Challenges${ready ? `<span class="notification">${ready}</span>` : ''}`, 'game-btn blue')}</div>`;
  }
  private starterReward(tier: StarterTier) {
    const { kind, amount, item } = tier.reward;
    if (kind !== 'item') return `${resource(kind === 'gems' ? 'gem' : kind)} ${n(amount)}`;
    const magic = MAGIC_ITEM_KINDS.find((k) => MAGIC_ITEMS[k].name === item);
    const art = magic && MAGIC_ITEMS[magic].icon;
    return `${art ? `<img src="/${art.path}" alt="" width="28" height="28" loading="lazy">` : icon('Sparkles', 18)} ${amount}× ${html(item ?? '')}`;
  }
  /** Points, the reward track (scrolling sideways on phones) and the revealed challenges. */
  private starterPass() {
    const m = this.model,
      points = m.starterPoints;
    const tiers = STARTER_TIERS.map((tier, i) => {
      const issue = m.starterTierIssue(i);
      const state = issue === 'Claimed' ? 'claimed' : issue === null ? 'ready' : 'locked';
      return `<li class="starter-tier ${state}" data-tier="${i}"><small>${n(tier.score)}</small><span>${this.starterReward(tier)}</span>${issue === null ? button(`starter-claim:${i}`, 'Claim', 'game-btn green') : `<em>${issue === 'Claimed' ? icon('Check', 14) : ''}${html(issue === 'Claimed' ? 'Claimed' : issue)}</em>`}</li>`;
    }).join('');
    const groups = new Map<number, typeof m.starterChallenges>();
    for (const c of m.starterChallenges)
      groups.set(c.def.townhall, [...(groups.get(c.def.townhall) ?? []), c]);
    const challenges = [...groups.entries()]
      .sort(([a], [b]) => b - a)
      .map(
        ([th, list]) =>
          `<h3 class="starter-group">Town Hall ${th}</h3>${list
            .sort(
              (a, b) =>
                Number(a.done) - Number(b.done) ||
                Number(!!a.unavailable) - Number(!!b.unavailable),
            )
            .map(
              ({ def, progress, done, unavailable }) =>
                `<article class="starter-challenge${done ? ' done' : ''}${unavailable ? ' unavailable' : ''}" data-challenge="${def.id}"><div><h4>${html(def.title)}</h4><p>${html(def.info)}</p>${unavailable ? `<small class="item-note">${html(unavailable)}</small>` : `<span class="journey-bar" role="progressbar" aria-label="${html(def.title)}" aria-valuemin="0" aria-valuemax="${def.quantity}" aria-valuenow="${progress}"><i style="width:${(progress / def.quantity) * 100}%"></i></span><small>${n(progress)} / ${n(def.quantity)}</small>`}</div><b class="starter-points">${done ? icon('Check', 14) : ''}${def.score}</b></article>`,
            )
            .join('')}`,
      )
      .join('');
    return `<div class="modal-body starter-body"><div class="starter-summary"><b>${n(Math.min(points, STARTER_MAX_POINTS))}</b><small>/ ${n(STARTER_MAX_POINTS)} points</small><span class="journey-bar" role="progressbar" aria-label="Starter Pass points" aria-valuemin="0" aria-valuemax="${STARTER_MAX_POINTS}" aria-valuenow="${Math.min(points, STARTER_MAX_POINTS)}"><i style="width:${Math.min(100, (points / STARTER_MAX_POINTS) * 100)}%"></i></span></div><ol class="starter-track" aria-label="Rewards">${tiers}</ol><p class="treasury-note">Every reward not yet claimed is granted when your Town Hall reaches 7.</p>${challenges}</div>`;
  }
  private achievements() {
    const s = this.model.state;
    return `<div class="modal-body"><div class="league-banner" data-league-tier="${leagueTier(this.model.league.name)}">${icon('Trophy', 49)}<div><h2>${leagueLabel(this.model.league.name)}</h2><p>${n(s.trophies)} trophies · Chief level ${this.model.chiefLevel}</p>${this.chiefXpLine()}</div></div>${this.starterCard()}${this.starBonusCard()}<div class="profile-stats">${(
      [
        ['Swords', 'Raids won', n(s.stats.wins ?? 0)],
        ['Flag', 'Raids completed', n(s.stats.raids)],
        ['Castle', 'Buildings destroyed', n(s.stats.destroyed)],
        ['Coins', 'Resources collected', n(s.stats.collected)],
        [
          'Star',
          'Campaign stars',
          `${(s.nativeCampaign?.stars ?? []).reduce((a, b) => a + b, 0)} / ${NATIVE_CAMPAIGN.length * 3}`,
        ],
        ['LayoutGrid', 'Town Hall', `Level ${this.model.townhallLevel}`],
        ['Hammer', 'Builders', String(this.model.builders)],
      ] as const
    )
      .map(
        ([ic, label, value]) =>
          `<div class="profile-stat">${icon(ic, 18)}<b>${value}</b><small>${label}</small></div>`,
      )
      .join('')}</div>${this.achievementList()}</div>`;
  }
  private achievementList() {
    const list = [...this.model.achievements].sort(
      (a, b) =>
        Number(b.ready) - Number(a.ready) ||
        Number(!a.next) - Number(!b.next) ||
        ACHIEVEMENTS.indexOf(a.def) - ACHIEVEMENTS.indexOf(b.def),
    );
    const cards = list.map(({ def, claimed, next, value, ready }) => {
      const stars = def.tiers
        .map((_, i) => `<i class="${i < claimed ? 'won' : ''}">★</i>`)
        .join('');
      const shown = Math.min(value, next?.count ?? value);
      return `<article class="quest achievement" data-achievement="${def.id}"><div class="quest-icon">${icon(ACHIEVEMENT_ICONS[def.action] ?? 'Star', 28)}</div><div><h3>${def.title} <span class="achievement-stars" aria-label="${claimed} of ${def.tiers.length} stars">${stars}</span></h3><p>${next ? next.info : (def.completed ?? 'Complete')}</p>${next ? `<div class="quest-progress"><i style="width:${pct((shown / next.count) * 100)}"></i></div><small class="quest-count">${n(shown)} / ${n(next.count)} · +${n(next.xp)} XP</small>` : ''}</div>${next ? button(`claim:${def.id}`, `${gem} ${n(next.gems)}`, 'game-btn green quest-claim', ready ? '' : 'disabled') : `<b class="claimed-check">${icon('ShieldCheck', 23)}</b>`}</article>`;
    });
    const ready = this.model.achievementsReady;
    return `<h3 class="achievement-heading">Achievements${ready ? ` <small>${ready} ready</small>` : ''}</h3><div class="quest-list">${cards.join('')}</div><p class="achievement-note">${UNAVAILABLE_ACHIEVEMENTS.length} more of the original's achievements need clans, wars, Clan Games, Season Challenges, ranked leagues, defenses or a Supercell ID, which this offline village does not have.</p>`;
  }
  private help() {
    return `<div class="modal-body help-body"><div class="guide-hero"><img src="${hudAsset('swordsman')}" alt="Your Barbarian guide"><div><h2>Good to see you, Chief!</h2><p>The builders are ready, the gold is flowing, and your troops are itching for an adventure. Let's make this village a kingdom.</p></div></div><div class="help-steps"><article><b>1</b><div><h3>Build and rearrange</h3><p>Open the Shop and drag a building straight onto the village. Use Edit mode to drag anything already built — with undo, redo and three saved layouts.</p></div></article><article><b>2</b><div><h3>Grow past the Town Hall</h3><p>Buildings have distinct Town Hall requirements. Open Progression from the Army drawer to see the level caps and unlocks for each tier. Collectors keep working while you're away, up to 8 hours.</p></div></article><article><b>3</b><div><h3>Raise an army. Raid the valley.</h3><p>Prepare troops and spells instantly for free, save Quick armies, then attack. Practice against your own village from Army or the campaign map, and review your attacks in the Battle log. Campaign attacks have no time limit or trophy changes. Ladder matches, this game's own stand-in for multiplayer, pit you against a native layout for trophies: 30 seconds to scout, three minutes to attack, no loot. Each village has a finite supply of loot; any loot beyond your storage capacity is lost. Practice gives you 30 seconds to scout and three minutes to attack. Balloons fly over walls; Archer Towers and Air Defenses can hit them. Send Giants first, Wall Breakers to open a breach, then Goblins to steal resources. Mortars cannot fire within 4 tiles; moving troops can dodge their shells. Wizard Towers splash one troop layer at a time. Buy hidden traps from the Shop, place them in likely approaches, and test them in Practice. Traps are armed again for each new attack.</p></div></article></div><div class="help-controls"><span>Drag <b>Move camera</b></span><span>Hold <b>Stream troops</b></span><span>Hold &amp; drag <b>Spread troops</b></span><span>Tap once <b>Deploy one troop</b></span><span>Esc <b>Close / cancel</b></span><span>M <b>Map cursor · Enter acts</b></span><span>B <b>Building list</b></span></div>${button('tutorial', `Let's build ${icon('ArrowRight', 19)}`, 'game-btn green start-btn')}</div>`;
  }
  private nextGoblinScout() {
    const b = this.model.battle;
    if (!b?.finished || !b.result?.stars || b.practice || b.ladder || b.regularMatch || b.catalog !== 'goblin-v1')
      return;
    if (!NATIVE_CAMPAIGN[b.index] || !goblinMap(NATIVE_CAMPAIGN[b.index])) return;
    const stars = this.model.state.nativeCampaign?.stars ?? [];
    const next = NATIVE_CAMPAIGN.findIndex(
      (stage, index) =>
        goblinMap(stage) &&
        !stage.alwaysUnlocked &&
        stage.dependencies.includes(b.index + 1) &&
        !stars[index] &&
        this.model.campaignOpen(index) &&
        !campaignPending(index),
    );
    return next < 0 ? undefined : next;
  }
  private expendedArmy(troopOrder: readonly TroopKind[] = TROOP_ORDER) {
    const b = this.model.battle!;
    return deployedArmySummary({
      heroes: b.nativeHeroes?.length
        ? b.nativeHeroes.map((h) => ({ kind: h.kind, level: h.level, deployed: Boolean(h.deployed) }))
        : b.hero
          ? [{ kind: 'king', level: b.hero.level, deployed: b.hero.unitId !== null }]
          : [],
      troops: troopOrder.map((k) => ({
        kind: k,
        carried: b.carriedArmy[k] ?? 0,
        remaining: b.remaining[k] ?? 0,
      })),
      spells: SPELL_ORDER.map((k) => ({
        kind: k,
        carried: b.carried[k] ?? 0,
        remaining: b.spells[k] ?? 0,
      })),
    }).map(entry => {
      if (entry.category === 'hero') {
        const kind = entry.kind as HeroKind;
        return { ...entry, name: HERO_SOURCE[kind], image: heroRosterIcon(kind) };
      }
      if (entry.category === 'spell') {
        const kind = entry.kind as SpellKind;
        return { ...entry, name: SPELLS[kind].name, image: hudAsset(kind), level: this.model.spellLevel(kind) };
      }
      const kind = entry.kind as TroopKind;
      return { ...entry, name: TROOPS[kind].name, image: hudAsset(kind), level: this.model.troopDisplayLevel(kind) };
    });
  }

  private overflowNote() {
    const lost = this.model.battle!.result!.lostLoot;
    if (!lost) return '';
    const amounts = campaignResourceKeys(lost)
      .filter(key => campaignAmount(lost, key) > 0)
      .map(key => `${n(campaignAmount(lost, key))} ${key === 'dark' ? 'Dark Elixir' : key}`);
    return `<p class="loot-overflow-note">Storages full: ${amounts.join(', ')} could not be stored.</p>`;
  }

  private resultShortcuts() {
    const m = this.model, b = m.battle!, next = this.nextGoblinScout();
    const replay = m.state.raidLog?.[0];
    const action = (id: string, glyph: Parameters<typeof icon>[0], label: string, face: string) =>
      button(id, `${icon(glyph, 18)}<span>${html(label)}</span>`, `game-btn ${face}`,
        `aria-label="${html(label)}" title="${html(label)}"`);
    return [
      replay?.replay ? action(`replay:${replay.id}`, 'Play', 'Watch replay', 'stone') : '',
      b.fixedArmy ? '' : action('raid-again', 'RotateCcw', b.practice ? 'Practice again' : b.ladder ? 'Next ladder match' : 'Prepare & attack again', 'blue'),
      b.fixedArmy ? action('raid-again-guided', 'Info', 'Guided attack', 'stone') : '',
      next === undefined ? '' : action('campaign-next', 'Map', `Scout ${NATIVE_CAMPAIGN[next].name}`, 'blue'),
    ].join('');
  }

  private resultArmyStrip(layout: 'opening' | 'ordinary' | 'replay' | 'training' | 'no-loot' | 'regular') {
    const opening = layout === 'opening';
    const firstDeployed = layout === 'no-loot' ? this.model.practiceTroopOrder : undefined;
    const entries = this.expendedArmy(firstDeployed ? [...new Set([...firstDeployed, ...TROOP_ORDER])] : TROOP_ORDER);
    const used = entries.map(entry => {
      const { name, level } = entry;
      const image = opening && entry.kind === 'wizard' ? '/assets/payback/wizard.webp' : entry.image;
      const showLevel = layout !== 'regular' || level !== 1;
      const label = opening ? `${entry.count} ${name}${entry.count === 1 ? '' : 's'} expended` : `${name}, level ${level}, ${entry.count} deployed`;
      return `<div class="raid-result-unit${opening ? '' : ' result-unit'} ${entry.category} raid-result-${entry.kind}" role="img" aria-label="${html(label)}" title="${html(label)}"><img src="${image}" alt="">${(layout === 'training' || layout === 'no-loot') && entry.category === 'hero' ? '' : `<b>x${entry.count}</b>`}${showLevel ? `<small>${level}</small>` : ''}</div>`;
    }).join('');
    const blanks = layout !== 'ordinary' ? '' : '<i class="raid-result-slot" aria-hidden="true"></i>'.repeat(Math.max(0, 15 - entries.length));
    const extra = layout === 'replay' ? ' replay-used-strip' : opening ? '' : ' result-army';
    const empty = layout === 'replay' && !entries.length ? '<span class="replay-army-empty">None</span>' : '';
    return `<div class="raid-result-army${extra}" role="group" aria-label="Troops expended"${entries.length > 10 ? ' tabindex="0"' : ''}>${used}${blanks}${empty}</div>`;
  }

  private result() {
    const m = this.model, b = m.battle!, r = b.result!, opening = m.openingCampaignRaid;
    const training = !!b.fixedArmy;
    const noLoot = b.practice;
    const compact = training || noLoot;
    const fieldWallet = training || b.regularMatch;
    const stars = Array.from({ length: 3 }, (_, index) =>
      `<i class="raid-result-star star-${index + 1}${index < r.stars ? ' earned' : ''}${index < r.stars && !this.model.reducedMotion ? ' reveal' : ''}"><img src="/assets/hud-native/${index < r.stars ? 'victory-star' : 'empty-star'}.webp" alt=""></i>`).join('');
    const rows = campaignResourceKeys(r).map(key => {
      const amount = campaignAmount(r, key);
      const label = key === 'dark' ? 'Dark Elixir' : key === 'gold' ? 'Gold' : 'Elixir';
      return `<div class="raid-result-loot ${key}" role="group" aria-label="${label} received: ${n(amount)}"><b data-count="${amount}">0</b><img src="/assets/hud-native/result-${key}.webp" alt=""><small class="visually-hidden">${label} received</small></div>`;
    }).join('');
    const trophy = `<div class="raid-result-loot trophies"><b data-count="${r.trophies}" data-signed>0</b><span class="visually-hidden"> trophies</span><img src="/assets/hud-native/result-trophy.webp" alt=""></div>`;
    const bank: CampaignResource[] = ['gold', 'elixir'];
    if (m.townhallLevel >= 7 || m.state.dark > 0 || r.dark !== undefined) bank.push('dark');
    const gems = `<div class="payback-bank gems"><i></i><b data-resource="gems">${n(m.state.gems)}</b><img src="/assets/hud-native/gems.webp" alt="Gems"></div>`;
    const wallet = opening || noLoot ? '' : `<div class="result-wallet" role="group" aria-label="Village resources">${this.raidWallet(bank, fieldWallet ? 'phone' : 'result')}${fieldWallet ? '' : gems}</div>`;
    const chief = opening || compact || b.regularMatch ? '' : `<div class="result-chief"><span aria-label="Chief level ${m.chiefLevel}">${xpStarSvg(47)}${m.chiefLevel}</span>${html(m.state.chiefName ?? 'Oakheart')}</div>`;
    const stage = noLoot ? 'Your village' : campaignStage(b.index, b.catalog).name;
    const milestones = battleStarMilestones(b);
    const conditions = `${stage} · 50%: ${milestones.half ? 'earned' : 'unearned'} · Town Hall: ${milestones.townHall ? 'earned' : 'unearned'} · 100%: ${milestones.full ? 'earned' : 'unearned'}`;
    const layout = opening ? 'opening' : training ? 'training' : noLoot ? 'no-loot' : b.regularMatch ? 'regular' : 'ordinary';
    let credits = rows;
    if (noLoot) {
      credits = '<span id="practice-settlement" class="visually-hidden">Your village, army and resources are unchanged.</span>';
    } else if (training) {
      const amounts = campaignResourceKeys(r).map(key => `${n(campaignAmount(r, key))} ${key === 'dark' ? 'Dark Elixir' : key}`);
      credits = `<span class="visually-hidden">Credited to village: ${amounts.join(', ')}.</span>`;
    } else if (!opening) {
      credits = b.ladder
        ? `<div class="raid-result-rows ladder-result">${trophy} <small>now ${n(m.state.trophies)} · ${leagueLabel(m.league.name)}</small></div>`
        : `<div class="raid-result-rows result-loot">${rows}</div>`;
    }
    return `<div class="modal-backdrop result-backdrop payback-end${opening ? '' : ' ordinary-end'}"><section class="result-modal payback-result${opening ? '' : ' ordinary-result'}${compact ? ' compact-raid-result' : ''}${training ? ' training-result' : noLoot ? ' no-loot-result' : b.regularMatch ? ' regular-result' : ''}" role="dialog" aria-modal="true" aria-labelledby="result-title"${noLoot ? ' aria-describedby="practice-settlement"' : ''}>
      ${chief}${wallet}${noLoot ? this.practiceSides() : ''}${fieldWallet ? `<div class="result-opponent-name">${b.regularMatch ? '<img src="/assets/hud-native/multiplayer/unranked.webp" alt="Unranked">' : ''}${html(stage)}</div>` : ''}
      <div class="raid-result-content${m.reducedMotion ? '' : ' entering'}">
        <div class="raid-result-ribbon"></div><div class="raid-result-stars${opening ? '' : ' result-stars'}" data-stars="${r.stars}" role="img" aria-label="${starCountLabel(r.stars)}" aria-description="${html(conditions)}" title="${html(conditions)}">${stars}</div>
        <div class="raid-result-damage" title="${html(conditions)}"><span>${html(raidResultText.total)}</span><b data-count="${r.destruction}" data-percent>0%</b></div>
        <h1 id="result-title" class="${r.stars ? 'win' : 'loss'}" tabindex="-1">${html(r.stars ? raidResultText.victory : raidResultText.defeat)}</h1>
        ${compact ? '' : `<p class="raid-result-got">${html(raidResultText.loot)}</p>`}${credits}
        <p class="raid-result-used">${html(raidResultText.used)}</p>
        ${this.resultArmyStrip(layout)}
        ${training ? `<button class="raid-result-home training-play-again" data-action="raid-again">${html(PRACTICE_TEXTS.playAgain)}</button>` : ''}
        <button class="raid-result-home" data-action="home"><span>${html(raidResultText.home)}</span></button>
      </div>
      ${opening ? '' : `${this.overflowNote()}<div class="raid-result-shortcuts" role="group" aria-label="Battle options">${this.resultShortcuts()}</div>`}
    </section></div>`;
  }

  /** Damage and credited rewards share one count as the three star faces reveal in order. */
  private countUp() {
    const counters = Array.from(this.modalEl.querySelectorAll<HTMLElement>('[data-count]'), el => ({
      el, value: Number(el.dataset.count), percent: el.hasAttribute('data-percent'), signed: el.hasAttribute('data-signed'),
    }));
    if (!counters.length) return;
    const started = this.resultEnteredAt;
    const step = () => {
      if (!counters[0].el.isConnected) return;
      const t = this.model.reducedMotion ? 1 : Math.max(0, Math.min(1, (performance.now() - started - 300) / 1000));
      const fraction = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
      for (const { el, value, percent, signed } of counters) {
        const amount = Math.trunc(value * fraction) || 0;
        setText(el, (signed && amount > 0 ? '+' : '') + n(amount) + (percent ? '%' : ''));
      }
      if (t < 1) requestAnimationFrame(step);
    };
    step();
  }
  /** Looks up every element updateLive() patches, once per rebuilt region. */
  private collectLiveRefs(): LiveRefs {
    const all = <T extends HTMLElement = HTMLElement>(selector: string) =>
      Array.from(this.root.querySelectorAll<T>(selector));
    const one = <T extends HTMLElement = HTMLElement>(selector: string) =>
      this.root.querySelector<T>(selector);
    const loot = new Map<string, HTMLElement>(),
      lootBars = new Map<string, HTMLElement>();
    for (const el of all('[data-loot]')) loot.set(el.dataset.loot!, el);
    for (const el of all('[data-lootbar]')) lootBars.set(el.dataset.lootbar!, el);
    const tray = this.hudEl.querySelector('.deploy-tray .army-tray');
    return {
      raidLogDates: all('[data-raid-at]'),
      shieldStatuses: all('[data-shield-status]'),
      shieldOffers: all('[data-shield-hours]'),
      heroTimers: all('[data-hero-timer]'),
      guardianTimers: all('[data-guardian-timer]'),
      guardianGems: all('[data-guardian-gems]'),
      helperTimers: all('[data-helper-timer]'),
      helperJobTimes: all('[data-helper-job]'),
      heroGems: all('[data-hero-gems]'),
      petTimers: all('[data-pet-timer]'),
      petGems: all('[data-pet-gems]'),
      nativeHeroCards: all('.deploy-tray .hero-card[data-action^="hero-select:"]'),
      legacyHeroCard: one('.hero-card'),
      trayButtons: tray
        ? Array.from(
            tray.querySelectorAll<HTMLButtonElement>(
              '[data-action^="troop:"],[data-action^="spell:"],[data-action="siege-end"]',
            ),
          )
        : [],
      deployLabel: this.hudEl.querySelector<HTMLElement>('.deploy-label'),
      tacticalSummary: this.hudEl.querySelector('.tactical-summary'),
      scoutingHint: this.hudEl.querySelector<HTMLElement>('.prep-banner [role="status"]'),
      opening: !!this.hudEl.querySelector('.opening-intro'),
      resources: all('[data-resource]'),
      obstacleTimes: all('[data-obstacle-time]'),
      upgrades: all('[data-upgrade]'),
      finishes: all('[data-finish]'),
      research: one('[data-research]'),
      researchCost: one('[data-research-cost]'),
      researchTileTime: one('[data-research-tile-time]'),
      researchConfirmCost: one('[data-research-confirm-cost]'),
      starBonusStatus: one('[data-star-bonus-status]'),
      boostTimers: all('[data-boost-end]'),
      armyCounts: all('[data-army-count]'),
      starBonusButton: one<HTMLButtonElement>('.star-bonus [data-action="star-bonus"]'),
      queue: one('[data-queue]'),
      replayStatus: one('.replay-transport .replay-status strong'),
      replayTime: one('#replay-time'),
      replayCountdown: one('.replay-countdown b'),
      replayGains: all('[data-replay-gain]'),
      replayStock: all('[data-replay-stock]').map(node => ({
        node, kind: node.dataset.kind!, name: node.dataset.name!, category: node.dataset.replayStock!,
        badge: node.querySelector('b')!, level: node.querySelector('small')!,
      })),
      replayProgress: one<HTMLInputElement>('#replay-progress'),
      regularSpeed: one<HTMLButtonElement>('.regular-battle > .battle-speed'),
      battleTimer: one('#battle-timer'),
      battlePhase: one('.battle-clock > span'),
      desktopExit: one('.raid-exit-label'),
      phoneExit: one('.raid-exit-phone'),
      exitTitle: one('.battle-exit-dialog #modal-title'),
      exitMessage: one('#battle-exit-copy'),
      phonePhase: one('.raid-clock > span'),
      phoneTimer: one('.raid-clock > b'),
      battlePrepFill: one('#battle-prep-fill'),
      destructionValue: one('#destruction-value'),
      destructionFill: one('#destruction-fill'),
      battleStars: one('#battle-stars'),
      milestoneHalf: one('[data-milestone="half"]'),
      milestoneTh: one('[data-milestone="th"]'),
      milestoneFull: one('[data-milestone="full"]'),
      surrenderDestruction: one('[data-surrender-destruction]'),
      surrenderStars: one('[data-surrender-stars]'),
      loot,
      lootBars,
    };
  }
  /** Cached resource amounts to detect increases across both live patches and full HUD rebuilds. */
  private prevResources: Partial<Record<'gold' | 'elixir' | 'dark' | 'gems', number>> = {};
  private updateLive(landedStar?: number) {
    const m = this.model;
    this.starAward.sync();
    let refs = (this.liveRefs ??= this.collectLiveRefs());
    for (const el of refs.raidLogDates) setText(el, raidAge(Number(el.dataset.raidAt), m.clock));
    for (const el of refs.shieldStatuses) updateShieldStatus(el, m.state.magicShield, m.clock);
    for (const el of refs.shieldOffers) updateShieldOffer(el, m.state.magicShield, m.clock);
    const task = m.openingTask;
    const dialogue = this.panel === 'builders' && task === 'builderAdvice' ? openingGameplay.prompts.builderAdvice
      : !this.panel && !this.drawerPanel && m.openingPlacementPreview && task
      ? openingGameplay.prompts[task]
      : refs.opening ? (task ? openingGameplay.prompts[task] : openingDialogue[m.state.openingLine ?? -1]) : undefined;
    const cueMusic = m.openingDefense ? openingGameplay.prompts.defend.music : dialogue?.music;
    // The guided finish question and the field after Cancel still carry the combat loop.
    const holdingLesson = m.battle?.fixedArmy && m.battle.finished && !m.replay && !this.resultShown;
    // The recorded village theme starts under full cloud cover, ahead of the visible Home field.
    if (!this.clouds.holdingResultCover) {
      this.audio.musicScene(cueMusic ? openingMusicScene(cueMusic) : holdingLesson ? 'combat'
        : musicScene(m.battle, (this.scene.previewHomeScenery ?? m.activeHomeScenery).id));
    }
    this.audio.syncOpeningVoice(dialogue?.sound, dialogue?.text);
    setText(refs.tacticalSummary, m.tacticalAnnouncement);
    if (refs.scoutingHint) {
      const notice = this.scene.scoutingArtNotice();
      setText(refs.scoutingHint, notice ?? (m.tacticalScouting ? 'Tap a building to inspect matching buildings' : 'Tap a defense to see its range · Deploy to start'));
      refs.scoutingHint.closest('.prep-banner')?.classList.toggle('loading-art', !!notice);
    }
    // Legacy King and per-hero upgrade timers in the roster panel.
    for (const el of refs.guardianTimers) {
      const end = m.state.guardians?.[el.dataset.guardianTimer as GuardianKind]?.upgradeEnd;
      if (end) setText(el, shieldTime(end - m.clock));
    }
    for (const el of refs.guardianGems) {
      const g = m.state.guardians?.[el.dataset.guardianGems as GuardianKind];
      if (g?.upgradeEnd) setText(el, String(m.finishCost(g)));
    }
    for (const el of refs.heroTimers) {
      const kind = el.dataset.heroTimer;
      const end =
        kind && (HERO_KINDS as string[]).includes(kind)
          ? m.heroProgress(kind as HeroKind)?.upgradeEnd
          : m.state.king?.upgradeEnd;
      if (end) setText(el, time((end - m.clock) / 1000));
    }
    for (const el of refs.heroGems) {
      const kind = el.dataset.heroGems;
      const end =
        kind && (HERO_KINDS as string[]).includes(kind)
          ? m.heroProgress(kind as HeroKind)?.upgradeEnd
          : m.state.king?.upgradeEnd;
      if (end) setText(el, String(m.finishCost({ upgradeEnd: end } as Building)));
    }
    // Helper Hut: a working helper's hour, a resting one's rest, and each job's time left.
    for (const el of refs.helperTimers) {
      const kind = el.dataset.helperTimer as HelperKind;
      const h = m.helper(kind);
      const end = h && (helperWorking(kind, h) ? helperWorkEnd(kind, h) : h.readyAt);
      if (end) setText(el, time((end - m.clock) / 1000));
    }
    if (refs.helperJobTimes.length) {
      const ends = new Map<string, number>(
        HELPER_KINDS.flatMap((kind) =>
          m.helperJobs(kind).map((j) => [`${kind}.${helperJobId(j.target)}`, j.end] as const),
        ),
      );
      for (const el of refs.helperJobTimes) {
        const end = ends.get(el.dataset.helperJob!);
        if (end) setText(el, time((end - m.clock) / 1000));
      }
    }
    const petResearch = m.state.pets?.research;
    if (petResearch) {
      for (const el of refs.petTimers) setText(el, time((petResearch.end - m.clock) / 1000));
      for (const el of refs.petGems)
        setText(el, String(m.finishCost({ upgradeEnd: petResearch.end } as Building)));
    }
    // Native battle cards: refresh state transitions, otherwise just the health bars.
    if (m.battle?.nativeHeroes?.length) {
      let replaced = false;
      for (const card of refs.nativeHeroCards) {
        if (!card.isConnected) continue;
        const kind = card.dataset.action!.slice('hero-select:'.length) as HeroKind;
        const hero = m.battle.nativeHeroes.find((h) => h.kind === kind);
        if (!hero) continue;
        const unit = m.battle.units.find((u) => u.id === hero.unitId);
        const pending = heroRevivalPending(m.battle, hero, unit);
        const phoenixLife = unit
          ? phoenixLifeFraction(unit, m.battle.elapsed)
          : hero.phoenix?.pausedRevive
            ? hero.phoenix.pausedRevive / hero.phoenix.reviveDuration!
            : undefined;
        const tome = eternalTomeRemaining(m.battle, hero, unit);
        const vial = rageVialRemaining(m.battle, unit);
        const revive = this.reviveTrayState(kind);
        const state = `${hero.kind}:${hero.unitId === null}:${!!unit && unit.hp <= 0 && !pending}:${!!hero.abilityUsed}:${m.activeHeroKind === hero.kind}${pending ? '|reviving' : ''}${phoenixLife === undefined ? '' : '|phoenix'}|tome:${!!tome}|vial:${!!vial}|revive:${revive}|key:${this.nativeHeroHotkey(kind)}`;
        if (card.dataset.heroState !== state) {
          const focused = document.activeElement === card;
          card.outerHTML = this.nativeHeroCard(kind, this.nativeHeroHotkey(kind));
          replaced = true;
          if (focused)
            this.hudEl
              .querySelector<HTMLElement>(`[data-action="hero-select:${kind}"]`)
              ?.focus({ preventScroll: true });
          setText(refs.deployLabel, this.deployHint());
        } else {
          if (tome && revive === 'off') {
            setText(card.querySelector('.troop-name'), `Tome ${tome}s`);
            const label = `${HERO_SOURCE[kind]}, Eternal Tome active, ${tome} seconds remaining`;
            if (card.getAttribute('aria-label') !== label) card.setAttribute('aria-label', label);
          }
          if (vial && revive === 'off' && phoenixLife === undefined) {
            setText(card.querySelector('.troop-name'), `Vial ${vial}s`);
            const label = `${HERO_SOURCE[kind]}, Rage Vial active, ${vial} seconds remaining`;
            if (card.getAttribute('aria-label') !== label) card.setAttribute('aria-label', label);
          }
          const health = card.querySelector<HTMLElement>('.hero-health i');
          if (health && unit) {
            const width = pct((phoenixLife ?? unit.hp / unit.maxHp) * 100);
            if (health.style.width !== width) health.style.width = width;
          }
        }
      }
      if (replaced) refs = this.liveRefs = this.collectLiveRefs();
    }
    const heroCard = refs.legacyHeroCard;
    if (heroCard?.isConnected && m.battle?.hero && !m.battle.nativeHeroes?.length) {
      const h = m.battle.hero;
      const u = m.battle.units.find((u) => u.id === h.unitId);
      const state = `${h.unitId === null}:${!!u && u.hp <= 0}:${h.abilityUsed}:${m.activeHero}`;
      if (heroCard.dataset.heroState !== state) {
        const focused = document.activeElement === heroCard;
        heroCard.outerHTML = this.heroCard();
        refs = this.liveRefs = this.collectLiveRefs();
        if (m.activeHero) setText(refs.deployLabel, this.kingDeploymentHint());
        if (focused) refs.legacyHeroCard?.focus({ preventScroll: true });
      } else {
        const health = heroCard.querySelector<HTMLElement>('.hero-health i');
        if (health && u) {
          const width = pct((u.hp / u.maxHp) * 100);
          if (health.style.width !== width) health.style.width = width;
        }
      }
    }
    // Deploy tray counts: patched live so each deploy doesn't rebuild the whole
    // HUD. Mirrors troopCard/spellCard state (count, empty, disabled, selected).
    if (m.battle && !m.replay && refs.trayButtons.length) {
      const b = m.battle;
      const tray = refs.deployLabel?.closest('.deploy-tray')?.querySelector('.army-tray');
      let added = false;
      if (tray)
        for (const kind of SPLIT_HOG_KINDS) {
          if (
            b.recalledSplits?.[kind] === undefined ||
            tray.querySelector(`[data-action="troop:${kind}"]`)
          )
            continue;
          const group = tray.querySelector('[data-deploy-group="troop"]');
          if (!group) continue;
          group.insertAdjacentHTML('beforeend', this.troopCard(kind, m.troopRemaining(kind), `troop:${kind}`));
          added = true;
        }
      if (added) refs = this.liveRefs = this.collectLiveRefs();
      let siegeCardsChanged = false;
      const siege = m.deployedSiege;
      for (const el of refs.trayButtons) {
        const action = el.dataset.action!;
        if (action === 'siege-end') {
          if (!siege || siege.kind !== el.dataset.siegeKind) {
            const kind = el.dataset.siegeKind as TroopKind;
            el.outerHTML = this.troopCard(kind, m.troopRemaining(kind), `troop:${kind}`);
            siegeCardsChanged = true;
          } else {
            const health = el.querySelector<HTMLElement>('.hero-health i');
            if (health) health.style.width = pct((siege.hp / siege.maxHp) * 100);
          }
          continue;
        }
        const troop = action.startsWith('troop:')
          ? (action.slice('troop:'.length) as DeployTroopKind)
          : null;
        if (troop && siege?.kind === troop) {
          el.outerHTML = this.siegeReleaseCard(siege);
          siegeCardsChanged = true;
          continue;
        }
        const spell = troop ? null : (action.slice('spell:'.length) as SpellKind);
        const count = troop ? m.troopRemaining(troop) : (b.spells[spell!] ?? 0);
        const name = troop ? TROOPS[troop].name : SPELLS[spell!].name;
        const siegeBlocked = !!troop && this.siegeUnavailable(troop);
        const unavailable = count === 0 || siegeBlocked;
        const selected = troop
          ? m.troopSelected && !m.activeHero && !m.activeHeroKind && !m.activeSpell && m.activeTroop === troop
          : m.activeSpell === spell;
        setText(el.querySelector('.troop-count'), siegeBlocked && count > 0 ? 'Locked' : `x${count}`);
        if (el.classList.contains('empty') !== unavailable) el.classList.toggle('empty');
        if (el.classList.contains('selected') !== selected) el.classList.toggle('selected');
        if (el.disabled !== unavailable) el.disabled = unavailable;
        const label = troop
          ? this.troopCardLabel(troop, count, siegeBlocked)
          : `${name}, ${count} available`;
        if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
      }
      if (siegeCardsChanged) refs = this.liveRefs = this.collectLiveRefs();
      const activeDepleted =
        m.troopSelected &&
        !m.activeHero &&
        !m.activeHeroKind &&
        !m.activeSpell &&
        m.troopRemaining(m.activeTroop) <= 0;
      const nextReadyTroop = activeDepleted
        ? TROOP_ORDER.find(
            (k) => b.carriedArmy[k] > 0 && b.remaining[k] > 0 && !this.siegeUnavailable(k),
          )
        : undefined;
      for (const el of refs.trayButtons) {
        const isNext = !!nextReadyTroop && el.dataset.action === `troop:${nextReadyTroop}`;
        if (el.classList.contains('ready-next') !== isNext) el.classList.toggle('ready-next', isNext);
      }
      setText(refs.deployLabel, this.deployHint());
    }
    for (const el of refs.resources) {
      const key = el.dataset.resource as 'gold' | 'elixir' | 'dark' | 'gems';
      const raidMeter = el.hasAttribute('data-raid-balance') && key !== 'gems';
      const raidBalance = raidMeter && m.battle && !m.battle.finished && !m.battle.practice
        ? campaignAmount(m.battle.loot, key) : 0;
      const val = Math.floor(m.state[key] + raidBalance);
      if (raidMeter) {
        updateWalletMeter(el.previousElementSibling as HTMLElement | null, val, m.resourceCap(key));
      }
      const prev = this.prevResources[key] ?? val;
      this.prevResources[key] = val;
      const bar = el.closest<HTMLElement>('.resource-bar');
      setText(el, bar || el.dataset.raidBalance === 'phone' || el.dataset.raidBalance === 'result' ? homeAmount(val) : n(val));
      if (bar) {
        if (key !== 'gems') {
          const cap = m.resourceCap(key);
          const full = cap > 0 && val >= cap;
          if (bar.classList.contains('full') !== full) bar.classList.toggle('full', full);
          updateWalletMeter(bar.querySelector<HTMLElement>('.resource-fill'), val, cap);
        }
        if (val > prev && !m.reducedMotion) {
          bar.classList.remove('resource-bump');
          void bar.offsetWidth;
          bar.classList.add('resource-bump');
        }
      }
    }
    const collectBtn = this.hudEl.querySelector<HTMLElement>('.collect-btn');
    if (collectBtn) {
      const hasLoot = m.state.buildings.some((b) => isCollector(b.kind) && !b.upgradeEnd && b.stored >= 1);
      if (collectBtn.classList.contains('has-loot') !== hasLoot) collectBtn.classList.toggle('has-loot', hasLoot);
    }
    // Army tile counts, patched while a held Add or Remove defers the drawer's redraw.
    for (const el of refs.armyCounts) {
      const [type, kind] = el.dataset.armyCount!.split(':');
      setText(
        el,
        String(
          type === 'troop'
            ? (m.state.army[kind as TroopKind] ?? 0)
            : (m.state.spells[kind as SpellKind] ?? 0),
        ),
      );
    }
    for (const el of refs.boostTimers)
      setText(el, time(Math.max(0, Number(el.dataset.boostEnd) - m.clock) / 1000));
    // The Star Bonus cooldown ends without a structural change: count down and enable here.
    if (refs.starBonusStatus?.isConnected) {
      const bonus = m.starBonus;
      setText(
        refs.starBonusStatus,
        `${Math.min(bonus.stars, STAR_BONUS_STARS)}/${STAR_BONUS_STARS} stars · ${this.starBonusStatus()}`,
      );
      const button = refs.starBonusButton;
      if (button && button.disabled === m.starBonusReady) button.disabled = !m.starBonusReady;
    }
    if (refs.obstacleTimes.length) {
      const byId = new Map(m.obstacles.map((o) => [o.id, o]));
      for (const el of refs.obstacleTimes) {
        const o = byId.get(Number(el.dataset.obstacleTime));
        if (o?.removeEnd) setText(el, time((o.removeEnd - m.clock) / 1000));
      }
    }
    if (refs.upgrades.length || refs.finishes.length) {
      const byId = new Map(m.state.buildings.map((v) => [v.id, v]));
      for (const el of refs.upgrades) {
        const b = byId.get(Number(el.dataset.upgrade));
        if (b?.upgradeEnd) setText(el, el.hasAttribute('data-long-units') ? shieldTime(b.upgradeEnd - m.clock) : time((b.upgradeEnd - m.clock) / 1000));
      }
      for (const el of refs.finishes) {
        const b = byId.get(Number(el.dataset.finish));
        if (b?.upgradeEnd) {
          const cost = m.finishCost(b);
          setText(el, String(cost));
          if (this.panel === 'producer-finish' && el.parentElement instanceof HTMLButtonElement && el.parentElement.classList.contains('gem-dialog-buy')) {
            el.parentElement.disabled = m.state.gems < cost;
            const status = this.modalEl.querySelector<HTMLElement>('.gem-dialog-status');
            if (status) status.hidden = m.state.gems >= cost;
          }
        }
      }
    }
    if (this.panel === 'shortfall' && m.shortfall?.researchFinish) {
      const quote = this.shortfallQuote();
      const buy = this.modalEl.querySelector<HTMLButtonElement>('.gem-dialog-buy');
      if (quote && buy) {
        setText(this.modalEl.querySelector('.gem-dialog-text'), quote.text);
        setText(buy.firstElementChild, n(quote.total));
        if (buy.getAttribute('aria-label') !== quote.label) buy.setAttribute('aria-label', quote.label);
        const short = m.state.gems < quote.total;
        buy.disabled = short || quote.expired;
        const status = this.modalEl.querySelector<HTMLElement>('.gem-dialog-status');
        if (status) status.hidden = !short || quote.expired;
      }
    }
    if (m.state.research) {
      const remaining = m.state.research.end - m.clock;
      setText(refs.research, researchCountdown(remaining));
      setText(refs.researchTileTime, shieldTime(remaining));
      setText(refs.researchCost, String(m.researchFinishCost));
      const amount = refs.researchConfirmCost, prompt = this.researchPrompt;
      if (amount && prompt && (prompt.type === 'finish' || prompt.type === 'replace') && this.researchPaymentAvailable(prompt)) {
        const cost = m.researchFinishCost;
        setText(amount, String(cost));
        const button = amount.closest('button')!;
        button.disabled = m.state.gems < cost;
        const status = button.parentElement?.querySelector<HTMLElement>('.gem-dialog-status');
        if (status) status.hidden = !button.disabled;
      }
    }
    if (refs.queue) {
      let nextEnd = Infinity;
      for (const q of m.state.queue) if (q.end < nextEnd) nextEnd = q.end;
      for (const q of m.state.spellQueue) if (q.end < nextEnd) nextEnd = q.end;
      if (nextEnd !== Infinity) setText(refs.queue, time((nextEnd - m.clock) / 1000));
    }
    const replay = m.replay;
    if (replay && refs.replayStock.length) this.updateReplayStock(refs.replayStock);
    if (replay && refs.replayCountdown) {
      setText(refs.replayCountdown, replayCountdown(replay.duration, replay.time));
      if (m.battle) for (const el of refs.replayGains)
        setText(el, n(campaignAmount(m.battle.loot, el.dataset.replayGain as CampaignResource)));
    }
    if (replay && refs.replayStatus) {
      const status = this.replayStatusText();
      setText(refs.replayStatus, status);
      refs.replayStatus.parentElement?.classList.toggle('replay-notice', replay.seeking || this.scene.replayNeedsConnection());
    }
    // Leave the slider to the pointer while scrubbing (and briefly after a value
    // change); focus alone must not freeze the clock once playback resumes.
    if (
      replay &&
      this.replayScrubPointer === null &&
      performance.now() - this.replayInputAt > 300
    ) {
      const value = replay.seeking ? replay.seekTarget : replay.time;
      setText(refs.replayTime, `${clock(value)} / ${clock(replay.duration)}`);
      const progress = refs.replayProgress;
      if (progress && progress.value !== String(value)) {
        progress.value = String(value);
        progress.setAttribute('aria-valuetext', clock(value));
      }
    }
    const b = m.battle;
    if (b) {
      if (refs.regularSpeed) refs.regularSpeed.hidden = !m.canFastForwardRegularBattle;
      const finalClock = this.starAward.holdingResult && timedBattle(b);
      setText(refs.battlePhase, finalClock ? 'BATTLE ENDS IN' : battleClockLabel(b));
      setText(refs.desktopExit, b.started ? battleExitLabel(b) : 'Return home');
      setText(refs.phoneExit, battleExitLabel(b));
      if (refs.phoneTimer) {
        setText(refs.phonePhase, b.finished && !finalClock ? 'Time elapsed' : b.started ? 'Battle ends in:' : 'Battle starts in:');
        setText(refs.phoneTimer, finalClock ? '0s' : b.finished ? clock(b.elapsed) : raidCountdown(b));
      }
      const clockBox = refs.battlePhase?.parentElement;
      clockBox?.classList.toggle('prep', !b.started);
      const urgent =
        !b.finished &&
        timedBattle(b) &&
        (b.started ? BATTLE_SECONDS - b.elapsed <= 30 : b.prep <= 10);
      clockBox?.classList.toggle('urgent', urgent);
      if (!b.finished && !m.replay && timedBattle(b)) {
        const leftSec = Math.ceil(b.started ? BATTLE_SECONDS - b.elapsed : b.prep);
        if (leftSec > 0 && leftSec <= 10 && leftSec !== this.lastCountdownSec) {
          this.lastCountdownSec = leftSec;
          this.audio.playCountdownTick(leftSec <= 3);
        } else if (leftSec > 10) {
          this.lastCountdownSec = -1;
        }
      } else {
        this.lastCountdownSec = -1;
      }
      setText(refs.battleTimer, finalClock ? '0:00' : battleClockValue(b));
      if (refs.battlePrepFill && !b.started && timedBattle(b)) {
        const nextPrep = fillScale((b.prep / PREP_SECONDS) * 100);
        if (refs.battlePrepFill.style.transform !== nextPrep)
          refs.battlePrepFill.style.transform = nextPrep;
      }
      refs.deployLabel?.classList.toggle('spell-armed', Boolean(m.activeSpell));
      refs.deployLabel?.classList.toggle('waiting', !m.deploymentSelected);
      if (refs.deployLabel) {
        const show = this.showScoutingPlacement();
        if (show !== refs.deployLabel.classList.contains('scouting-placement')) {
          refs.deployLabel.classList.toggle('scouting-placement', show);
          this.scheduleToastPosition();
        }
      }
      setText(refs.destructionValue, `${b.destruction}%`);
      if (refs.milestoneHalf || refs.milestoneTh || refs.milestoneFull) {
        const milestones = battleStarMilestones(b);
        refs.milestoneHalf?.classList.toggle('earned', milestones.half);
        refs.milestoneTh?.classList.toggle('earned', milestones.townHall);
        refs.milestoneFull?.classList.toggle('earned', milestones.full);
      }
      if (refs.exitTitle) {
        const labels = battleExit.labels;
        const warning = surrenderWarning(b);
        setText(refs.exitTitle, warning ? labels.surrenderTitle : labels.endTitle);
        setText(refs.exitMessage, warning ? labels.surrenderBody : labels.endBody);
        setText(refs.surrenderDestruction, `${b.destruction}% destruction`);
        setText(refs.surrenderStars, `${b.stars} ${b.stars === 1 ? 'star' : 'stars'}`);
      }
      const fill = refs.destructionFill;
      if (fill) {
        const next = fillScale(b.destruction);
        if (fill.style.transform !== next) fill.style.transform = next;
      }
      const stars = refs.battleStars;
      if (stars) {
        if (stars.dataset.stars !== String(b.stars)) {
          stars.dataset.stars = String(b.stars);
          stars.setAttribute('aria-label', starCountLabel(b.stars));
        }
        const painted = this.starAward.paintedStars;
        if (stars.dataset.painted !== String(painted)) {
          const previous = landedStar === painted ? painted - 1 : painted;
          stars.dataset.painted = String(painted);
          stars.innerHTML = this.damageStars(painted, previous);
        }
      }
      if (refs.loot.size || refs.lootBars.size)
        for (const k of campaignResourceKeys(b.availableLoot ?? { gold: 0, elixir: 0 })) {
          const available = b.availableLoot?.[k] ?? 0;
          const left = Math.max(0, available - campaignAmount(b.lootTaken ?? b.loot, k));
          setText(refs.loot.get(k), n(left));
          const bar = refs.lootBars.get(k);
          const next = fillScale((left / Math.max(1, available)) * 100);
          if (bar && bar.style.transform !== next) bar.style.transform = next;
        }
    }
  }
}

/** UI framing is independent of world registration; Cannon crops retain original pixels. */
function fieldPortrait(b: Building, level = b.level) {
  if (b.kind === 'mortar') return mortarAsset(level, mortarBodyMode(b));
  if (b.kind === 'archertower') return archerTowerPortrait(level, usesGearedWeapon(b));
  return hudAsset(b.kind, level);
}

function hudAsset(...args: Parameters<typeof asset>) {
  if (args[0] === 'archertower') return archerTowerPortrait(args[1] ?? 1);
  if (args[0] === 'cannon') return cannonIconAsset(args[1] ?? 1);
  return buildingPortrait(args[0], args[1] ?? 1) ?? rosterIcon(args[0]) ?? asset(...args);
}
