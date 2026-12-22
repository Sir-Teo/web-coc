import { townHallWeapon } from '../game/construction';
import { hallBoostTiles, toggleHallBoost } from './townhall-boosts';
import { levelBoost } from './level-boost';
import { castleModeButton, castleDefense } from './castle-defense';
import { castleCapacityRows, statIcon } from './building-stats';
import { loadPanels, panels } from './lazy-panels';
import { sharedArmyField, sharedArmyHint, sharedArmyPreview, sharedCode } from './shared-army';
import { heroTiles, presetUnitFace, recipeCapacity, recipeCard, recipeHeroTile } from './recipe-card';
import { castlePlanView } from './recipe-castle';
import { cookbook } from '../../reference/hud/army-19.json';
import type { RecipeEditor } from './recipe-editor';
import { bindRecipeOrder, toggleRecipeDestinations } from './recipe-order';
import { armyNavigation } from './army-navigation';
import { collectDecision, editorTray, removeBuilding, saveDecision, discardDecision, editorViews, finishEditor, villageShiftControls } from './editor-views';
import { SHIFT_DIRECTIONS, type ShiftDirection } from '../game/editor-layout';
import { replayHUD, patchReplayHUD, mountReplayHints } from './replay-hud';
import { snackReceipt } from './snacks';
import { battleResultWindow, presentResult } from './battle-result-window';
import { BattleFeedback, battleScore } from './battle-score';
import { deploymentCard, deploymentLabel, deploymentLevel, deploymentMeter, patchDeploymentMeter, patchDeploymentSelection, patchRecallFace, RECALL_CARD_ART, villageCard } from './deployment-card';
import { heroCard, heroDeck, heroDeploymentHint, patchHeroCard } from './hero-deployment';
import { DeploymentPager } from './deployment-pager';
import { armyGlyph, armyCapacityButton, lineupBar, updateArmyCapacity, updateLineup } from './army-lineup';
import { projectTime, remainingTime } from './project-time';
import { priceResource, shopCards } from './shop-cards';
import {
  bannerInfo,
  selectedBanner,
  updateBannerInfo,
  decorationMenu,
  obstacleMenu,
  updateObstacleTimer,
} from './village-object-menu';
import {
  currentObject,
  objectDecision,
  reviewObject,
  type ObjectDecision,
} from './object-decision';
import { effectPicker, effectReview, effectConfirm } from './charge-effects';
import { SPARKY } from '../game/sparky-stones';
import {
  buildCatalog,
  defaultBuildFilter,
  isBuildFiltered,
  type BuildFilter,
} from './build-catalog';
import {
  BUILD_LINKS,
  buildHeader,
  buildTools,
  filterPanel,
  villageActivities,
  villageArt,
  villageFace,
  villageProfile,
  villageRoster,
} from './village-controls';
import {
  completedTutorial,
  openingButtons,
  stepCount as stepTotal,
  villageCoach,
  visibleCoachTarget,
} from './village-coach';
import { focusMark, restoreFocusMark, type FocusMark } from './hud-focus';
import type { PanelId, PanelText } from './panel-catalog';
import { panelFrame } from './panel-frame';
import {
  buildingInfoPurchase,
  buildingUpgradeQuote,
  checkedUpgrade,
  reviewSupercharge,
  reviewUpgrade,
  upgradeBody,
  upgradeFooter,
  upgradeTitle,
  type UpgradeReview,
} from './upgrade-window';
import { buildingItemActions, selectedItemBuilding } from './building-items';
import { inventoryIcon } from './magic-inventory';
import {
  actionCaption,
  wallText,
  helperShortcuts,
  buildingButton,
  buildingTitle,
  chargeAction,
  chargeMarkers,
  type BuildingFace,
} from './building-menu';
import { damageNumber, button, html, n, setText } from './menu-controls';
import { MenuPath, type Drawer, type Panel, type PanelReturn } from './menu-path';
import type { BuildingListCategory } from './building-list';
import { fillScale, shopPurchasePresentation } from './hud-state';
import {
  villageWallet,
  ResourceDetails,
  patchStorageMeter,
  storageMeter,
  walletAmountClass,
} from './village-wallet';
import {
  localBoostEnd,
  purchaseCollectorBoost,
  reviewCollectorBoost,
  type CollectorBoostReview,
} from '../game/collector-boost';
import {
  collectorBoostActions,
  collectorBoostDialog,
  collectorDetails,
  updateCollectorBoost,
  updateCollectorDetails,
} from './collector-boost';
import { collectShortcut, contextCollectButton, patchCollection } from './village-collection';
import { portraitMode } from '../game/home-expansion';
import { largePortrait, listPortrait } from './large-portrait';
import { buildingPortrait, ownedPortrait } from './building-portrait-art';
import {
  potionControl,
  potionCurrent,
  potionDialog,
  reviewPotion,
  updatePotionDialog,
  type PotionReview,
  type WorkBoost,
} from './work-potions';
import {
  prepareResearchReview,
  researchQueue,
  researchQuote,
  researchLimits,
} from './research-queue';
import {
  builderJobProgress,
  builderQueue,
  builderTime,
  watchBuilderQueue,
  workerCounter,
} from './builder-queue';
import { CloudTransition } from './cloud-transition';
import { heroRosterIcon, petRosterIcon, rosterIcon, siegeIcon } from './roster-art';
import type { SiegeCargoEntry } from '../game/siege-cargo';
import { canOpenPracticeCargo, practiceCargoView, changePracticeCargo, recipeCargo } from './practice-cargo-view';
import { armyLink } from '../game/army-share';
import type { unitPreview } from '../game/unit-preview';
import { guardianGuide, guardianLabels, guardianMenu, guardianOffer, guardianView, remainingTraining } from './guardian-menu';
import type { RosterKind } from './roster-info';
import { quickArmyCapacity, quickArmyNameNote } from './quick-armies';
import type { CookbookFilter, cookbookRecipeView } from './cookbook';
import { mergeDetailsView, mergeFundingView } from './merge-details';
import { createMergeReview, mergeReviewView, type PendingMergeReview } from './merge-review';
import type { PresetHero } from '../game/army';
import { SQUAD_KEYS, SQUADS, isSquad, type SquadKind } from '../game/squads';
import { squadInfo, squadCard } from './squad-cards';
import { patchFill, trainingCards, type ArmyFill } from './training-card';
import { boostOptions, boostDialog, sameBoost, stopReview, stopDialog, type BoostReview, type StopReview } from './super-boost';
import { isSiege } from '../game/special-troops';
import { SPLIT_HOG_KINDS, isSplitHog, type DeployTroopKind } from '../game/recalled-split-troops';
import { guideRingExtent } from '../game/practice-framing';
import { bindPracticeArrow } from './practice-arrow';
import { positionHudToast } from './hud-toast';
import { floatingPlacementPosition, type PlacementBox } from './floating-placement';
import { visibleInterval } from './visible-interval';
import { infernoStats } from '../game/inferno-weapon';
import { darkStorageCapacity } from '../game/dark-storage-stats';
import { collectorProduction, isCollector } from '../game/collector-production';
import { campaignStage } from '../game/campaign-catalog';
import { battleReadout, patchBattleReadout } from './battle-loot';
import {
  NATIVE_CAMPAIGN,
  nativeCampaignPending as campaignPending,
} from '../game/native-campaign';
import { CAMPAIGN_FILTERS, type CampaignFilter } from './campaign-view';
import { leagueGuide } from './battle-modes';
import { battleGuide, validGuidePage } from './battle-guide';
import { attackPage, campaignStars } from './attack-menu';
import { patchAttackFooter } from './attack-footer';
import { CampaignPanel, centerRoutePin } from './campaign-panel';
import { scoutView } from './scout-view';
import { campaignMapSource, scoutMap, highlightScoutGroup, scoutDefenders } from './scout-map';
export { campaignMapSource };
import { battleScoutView } from './battle-scout-view';
import {
  battleLiveView,
  battleSquadView,
  battleTroopView,
  battleSpellView,
  recallDeployment,
  battleHeroView,
  allForcesSpent,
  battleHeroHotkey,
  battleLegacyHeroView,
} from './battle-live-view';
import { battleSpeedControl, battleControls, practiceGuideBanner, practiceRestartAvailable, practiceRestartWindow, type PracticeRestart, playTutorialButton, exitCopy, allForcesDeployed, placementHint, surrenderWindow, patchSurrender } from './battle-controls';
import { battleClock, battleClockLabel, battleClockValue, battleCountdown, clock } from './battle-clock';
import { battleResultView, nextResultScout } from './battle-result-view';
import { battleLogRow, recordedCargoDraft } from './battle-log-view';
import { nextReplayMarker, replayOriginFor, replayTransportView, type ReplayArtState } from './replay-transport-view';
import { sweeperStats } from '../game/air-control-stats';
import {
  nativeRow,
  num as sourceNumber,
  tiles as sourceTiles,
  text as sourceText,
} from '../game/native-data';
import { XBOW, xbowRange } from '../game/xbow-stats';
import {
  oreCapacity,
  ORES,
  ORE_KEYS,
  validEquipmentKind,
} from '../game/equipment';
import { campCapacity } from '../game/camp-stats';
import { FACILITY_LEVELS, spellFactoryCapacity } from '../game/facility-progression';
import { buildingDetailDestination, compareBuildingStats } from './building-details';
import { treasuryCapacity } from '../game/leagues';
import { nativeTrapValues } from '../game/native-traps';
import {
  defendingBuilderStats,
  hutBuilderLevel,
  DEFENDING_BUILDER_REPAIR_RADIUS,
} from '../game/defending-builder';
import { weaponFor } from '../game/native-defenses';
import { BOMB_TOWER, bombTowerDeathDamage } from '../game/bomb-tower';
import { WIZARD_TOWER_PROJECTILES, wizardTowerProjectileTier } from '../game/wizard-tower-stats';
import {
  SKELETON_TRAP,
  skeletonCount,
  skeletonSpawnLevel,
  skeletonStats,
} from '../game/skeleton-stats';
import { SPELL_LEVELS } from '../game/spell-progression';
import { OBSTACLES } from '../game/obstacles';
import { bannerKey, bannerRadius, PLACED_OBJECTS, DECORATION_TEXTS } from '../game/decorations';
import { TRADER_GEM_TOWN_HALL, TRADER_TOWN_HALL, traderWeek } from '../game/trader';
import type { paidDealReview, traderDealView, weeklyDealsView } from './weekly-deals';
import { GEM_TEXTS, TREASURE_PACKS, type GemResource } from '../game/gem-costs';
import { reviewTreasure, treasureReviewView, type TreasureReview } from './treasure-review';
import {
  emptyOffer,
  gemOfferTitle,
  gemOfferBody,
  patchGemOffer,
  toggleGemDetails,
} from './gem-offer';
import {
  finishFace,
  finishOffer,
  patchFinishOffer,
  patchSpeedup,
  reviewObstacleSpeedup,
  reviewHeroSpeedup,
  reviewPetSpeedup,
  reviewResearchSpeedup,
  reviewSpeedup,
  speedupBody,
  speedupQuote,
  type SpeedupQuote,
  type SpeedupReview,
} from './building-speedup';
import { upgradeCancellation, type UpgradeCancellation } from '../game/building-job';
import { prepareDecisionArt, stopUpgradeBody, updateStopUpgrade } from './building-cancellation';
import { constructionTime } from '../game/building-timer';
import { reviewShortfall, shortfallReviewView } from './shortfall-review';
import { builderOptionKey, builderMenu, buildingJobDetail } from '../game/builder-menu';
import Phaser from 'phaser';
import { TROOP_ORDER, SPELL_ORDER, troopFamily, type ArmyFamily } from './army-roster';
import {
  SPELL_UNLOCK,
  facilityUnlocks,
  spellFactory,
} from '../game/army-unlocks';
import {
  parseReplayFile,
  replayFileText,
  MAX_REPLAY_FILE_BYTES,
  REPLAY_FILE_NAME,
} from '../game/replay-file';
import { deliverFile } from './share-file';
import { Fullscreen, safariTab } from './fullscreen';
import { trapDialogTab, typingTarget } from './keyboard';
import { activationInstructions } from './hero-activation';
import { buildingFinishAt, heroFinishAt, laboratoryFinishAt } from '../game/work-forecast';
import { heroDisplaySetup, heroHallState, heroHallUpgradeView } from './hero-hall';
import { journeyView, journeyRewardPreview, journeySnapshot } from './journey-view';
import petHouseData from '../../reference/hud/pet-house-19.json' with { type: 'json' };
import { petHouseState, petHouseView, petAssignmentView, petAttributes, PET_DESCRIPTIONS } from './pet-house';
import { blacksmithView, type OreReview } from './blacksmith-view';
import { bindEquipmentDrag } from './equipment-drag';
import { oreImage, heroPortrait, nativeItemImage } from './equipment-art';
import type { epicShopItemView, epicShopRoster } from './epic-shop';
import {
  HERO_KINDS,
  HERO_SOURCE,
  PET_DISPLAY,
  PET_KINDS,
  heroItems,
  heroLevelCap as nativeHeroLevelCap,
  heroSlots as nativeHeroSlots,
  heroTownHallScale,
  heroUnlockHall,
  heroUnlockTownHall,
  itemLevelCap,
  itemName as nativeItemName,
  itemRarity,
  petLevelCap,
  petUnlockHouse,
  validHero,
  validPet,
  validItem,
  itemHero,
  type HeroKind,
  type PetKind,
} from '../game/native-hero-data';
import { JOURNEY_QUEST_STARS, JOURNEY_TIERS, JOURNEY_TOWN_HALL } from '../game/heroes-journey';
import type { HelperReview } from './helper-review';
import { ProspectorView } from './prospector';
import { morselControls, reviewMorsel, updateMorsel } from './morsel';
import {
  boostItem,
  MORSEL,
  MAGIC_ITEMS,
  MAGIC_ITEM_KINDS,
  validMagicItem,
} from '../game/magic-items';
import { inventoryWindow, patchInventory, revealInventoryTile, selectInventoryTile } from './inventory-window';
import type { InventoryReview } from './inventory-review';
import {
  conversionQuote,
  conversionResourceName,
  helperHutRefs,
  helperSessionPreview,
  helperTargetDetail,
} from './helper-hut';
import {
  HELPER_COOLDOWN_SECONDS,
  CONVERT_RESOURCES,
  HELPER_KINDS,
  alchemistCap,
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
import type { craftingModuleView } from './crafting-station';
import {
  CRAFTING_STATION,
  CRAFTED_KINDS,
  MODULE_MAX_LEVEL,
  craftedArt,
  craftedArtTier,
  craftedLevel,
  craftedModules,
  craftedName,
  validCraftedKind,
  type CraftedKind,
} from '../game/crafted-defenses';
import { LEGACY_ITEM } from '../game/native-hero-village';
import { heroAbilityHeal, heroStatsFor } from '../game/native-heroes';
import { requiredTownHall } from '../game/progression';
import {
  townHallLadder,
  townHallOverview,
  type TierBuildingChange,
  type TownHallTier,
} from './townhall-progression';
import {
  emptyArmy,
  emptySpells,
  moveSlotEntries,
  type ArmyPreset,
} from '../game/army';
import { ARMY_RECIPE_TEXTS, FIRST_RECIPE_TOWN_HALL, type ArmyRecipe } from '../game/army-recipes';
import { practiceLevelAt, type PracticeLevel, type PracticeStep } from '../game/practice-mode';
import {
  BUILDINGS,
  buildPrice,
  needsBuilder,
  townHallCapacity,
  TROOPS,
  TROOP_KEYS,
  SPELLS,
  TROOP_HOTKEYS,
  SPELL_HOTKEYS,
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
  producedResource,
  MAP_CURSOR_KEY,
  BUILDING_LIST_KEY,
  type BuildingKind,
  type TroopKind,
  type SpellKind,
  type ResearchKind,
  type LabKind,
} from '../game/data';
import {
  GameModel,
  type RaidRecord,
  makeBuilding,
  formatTime,
  nextBattleSpeed,
  PREP_SECONDS,
  DEPLOYMENT_BOUNDARY_WARNING,
  SPELL_BOUNDARY_WARNING,
  timedBattle,
  EPIC_ITEM_GEMS,
  type Army,
  type SpellBook,
  type Battle,
  type Building,
  type Save,
} from '../game/model';
import {
  fragmentProfile,
  spikeStats,
  spellTowerModes,
  revengeTiers,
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
  type MergedKind,
} from '../game/native-merges';
import { buildingMaxHp, superchargeBonus, superchargeQuote } from '../game/native-supercharge';
import {
  GUARDIAN_KINDS,
  GUARDIAN_NAMES,
  guardianStats,
  trainingGuardian,
  isGuardianKind,
} from '../game/native-guardians';

const SPELL_TOWER_LABEL: Record<SpellTowerMode, string> = {
  rage: 'Rage',
  poison: 'Poison',
  invisibility: 'Invisibility',
  earthquake: 'Earthquake',
};
import { BATTLE_READY_RETRY, type GhostScreenPoint, VillageScene } from '../game/scene';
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
import { STAR_BONUS_STARS, TOWN_HALL_BOOST_MULTIPLIER, TREASURY_RESOURCES, type Treasury } from '../game/leagues';
import { bonusLocked, castleRepair, lockedStarBonus } from './castle-repair';
import { bonusStars, updateBonusStars, starBonusInfo, bonusOverviewButton, showCurrentBonus, starBonusOverview } from './star-bonus-overview';
import { TreasuryDeposit } from './treasury-deposit';
import { bonusReceiptSummary, TREASURY_NAMES } from './treasury-view';
import type { TreasuryReceipt } from './treasury-window';
import { icon, resource, gem, currencyFallback } from './icons';
import { applyMotionPreference } from './motion';
import { offlineStatus, retryOfflineWarm, watchOfflineStatus } from '../offline';
import { AchievementNotice } from './achievement-notice';
import type { AchievementReceipt } from './achievement-list';
import { starBonusProgress, starBonusView } from './achievements-view';
import type { StarBonusReview } from '../game/leagues';
import { musicScene, MUSIC_VOLUME } from '../game/music';
import { layoutLink } from '../game/layout-share';
import type { LayoutCopy } from './saved-layouts';
import { layoutSlotView, sharedLayoutView } from './layout-slot-view';
import { nameText } from '../game/chief-name';
import type { NameDialog } from './chief-name';
import { settingsRows, settingsSaveStatus } from './settings-view';
import { deploymentAttributes, deploymentSizeWindow, resizeDeployment, settingsWindow, updateDeploymentSize } from './settings-window';
import { backupReviewView } from './backup-review-view';
import { STARTER_TIERS, type StarterGrant } from '../game/starter-challenges';
import { starterPassView, watchStarterPass } from './starter-pass-view';
import {
  type StarterTab,
  selectStarterTab,
  starterLauncher,
  starterProfileCard,
  starterPassBody,
  patchStarterPass,
  updateStarterArrows,
  focusStarterReward,
} from './starter-pass';
// A facility gate and its destination share the same catalog key.
const FACILITIES: Partial<Record<NonNullable<Panel>, BuildingKind>> = {
  research: 'laboratory',
  heroes: 'herohall',
  journey: 'herohall',
  blacksmith: 'blacksmith',
  pets: 'pethouse',
  helpers: 'helperhut',
  crafting: 'craftingstation',
  treasury: 'clancastle',
};

// Unanswered or failed resource offers can return to the originating review.
// A completed merge bypasses this return so the newly built defense stays selected.
const SHORTFALL_RETURN_PANELS = new Set<NonNullable<Panel>>([
  'castle-repair',
  'info',
  'building-upgrade',
  'roster-info',
  'research',
  'research-review',
  'heroes',
  'pets',
  'crafting',
  'merge-confirm',
]);
/** Siege machines in a stored army: they use the siege reserve, not troop housing. */
const presetSiege = (army: Record<string, number>) =>
  Object.entries(army).reduce((sum, [k, count]) => sum + (isSiege(k as TroopKind) ? count : 0), 0);
const time = (seconds: number) => formatTime(seconds);
/** 1.5M, 10K: an amount short enough for a stat box. */
/** A helper job's id in actions: `b.<building>`, `h.<hero>` or `r.<research>`. */
const helperJobId = (t: HelperTarget) =>
  'building' in t ? `b.${t.building}` : 'hero' in t ? `h.${t.hero}` : `r.${t.research}`;
/**
 * Compact labels remain visible on tall phones; the shortest views keep icon-only
 * controls to protect the catalog. The full name stays available to assistive tech.
 */
const ARMY_ACTION_SHORT_LABEL: Record<string, string> = {
  heroes: 'Heroes',
  progression: 'Levels',
  retrain: 'Last',
  research: 'Lab',
  practice: 'Practice',
  'clear-army': 'Clear',
};
const armyAction = (action: string, art: string, label: string, tone: string, disabled = false) =>
  button(
    action,
    `${art}<span class="army-action-label">${label}</span><span class="army-action-compact" aria-hidden="true">${ARMY_ACTION_SHORT_LABEL[action] ?? label}</span>`,
    `game-btn ${tone}`,
    `title="${label}" aria-label="${label}"${disabled ? ' disabled' : ''}`,
  );
/** The one place that says what a building level actually buys you. */
export function statRows(
  building: Building,
  level = building.level,
  townHall = 18,
): [string, string, string][] {
  const { kind, xbowMode = 'ground', infernoMode = 'single', supercharge = 0 } = building;
  const d = BUILDINGS[kind];
  const bonus = superchargeBonus(kind, supercharge);
  const rows: [string, string, string][] = [
    ['Heart', 'Hitpoints', n(buildingMaxHp({ ...building, level }))],
  ];
  const trap = trapStats(kind, level);
  if (kind === 'tornadotrap' || kind === 'gigabomb') {
    const values = nativeTrapValues(kind, level);
    rows.length = 0;
    rows.push(
      ['Radar', 'Trigger radius', `${values.trigger} tiles`],
      ['Radar', 'Targets', 'Ground & air'],
    );
    if (kind === 'tornadotrap') {
      const spell = nativeRow('spells', values.spell, level);
      rows.push(
        ['Wind', 'Vortex radius', `${sourceTiles(spell, 'Radius')} tiles`],
        ['Clock3', 'Duration', `${values.duration}s`],
        ['Swords', 'Damage per pulse', n(sourceNumber(spell, 'Damage'))],
        ['Layers', 'Pulses', n(sourceNumber(spell, 'NumberOfHits'))],
      );
    } else {
      rows.push(
        ['Swords', 'Damage', n(values.damage)],
        ['Target', 'Blast radius', `${values.radius} tiles`],
        ['Users', 'Trigger housing', `${values.minHousing} spaces`],
        ['Wind', 'Throw distance', `${values.throwDistance} tiles`],
      );
      if (trap) rows.push(['Clock3', 'Fuse / flight', `${damageNumber(trap.delay)}s`]);
    }
  } else if (trap && kind !== 'skeletontrap') {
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
    const skeleton = skeletonStats(building.skeletonMode ?? 'ground', skeletonSpawnLevel(level));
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
      infernoMode === 'multi'
        ? n(weapon.dps[0] + bonus.dps)
        : weapon.dps.map((v, i) => n(v + [bonus.dps, bonus.dpsLv2, bonus.dpsLv3][i])).join(' → '),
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
  if (kind === 'spikytower') {
    const stats = spikeStats(level);
    rows.push(
      ['Swords', 'Damage from attacker max HP', `${stats.permil / 10}%`],
      ['Gauge', 'Counter cooldown', `${stats.cooldown}s`],
      ['Radar', 'Targets', 'Ground & air'],
    );
  }
  const preview = { ...building, level };
  if (kind === 'townhall' && building.improving !== 'weapon')
    preview.weaponLevel = townHallWeapon(level)?.combatLevel;
  const weapon = weaponFor(preview);
  if (weapon && kind === 'spelltower') {
    rows.push(
      ['Sparkles', 'Active spell', SPELL_TOWER_LABEL[building.spellMode ?? 'rage']],
      ['Radar', 'Activation range', `${weapon.range} tiles`],
      ['Clock3', 'Activation delay', `${damageNumber(weapon.windup)}s`],
      [
        'Radar',
        'Activation',
        building.spellMode === 'invisibility'
          ? 'Damage to a nearby building'
          : 'Attacker stays in range',
      ],
      ['Clock3', 'Reload', `${weapon.interval}s`],
      [
        'Layers',
        'Available spells',
        spellTowerModes(level)
          .map((mode) => SPELL_TOWER_LABEL[mode])
          .join(', '),
      ],
    );
  } else if (weapon) {
    const { air, ground, range, minRange, damage, interval, burst, burstDelay, splash } = weapon;
    if (kind === 'eagleartillery') {
      const projectile = nativeRow('projectiles', weapon.projectile);
      const hit = nativeRow(
        'spells',
        sourceText(projectile, 'HitSpell'),
        sourceNumber(projectile, 'HitSpellLevel', 1),
      );
      const direct = sourceNumber(hit, 'Damage');
      rows.push(
        ['Swords', 'Damage per second', damageNumber((direct * burst) / interval)],
        ['Swords', 'Damage per hit', n(direct)],
        ['Target', 'Direct blast radius', `${sourceTiles(hit, 'Radius')} tiles`],
        ['Swords', 'Shockwave damage', n(damage)],
      );
    } else if (damage && interval && kind !== 'revengetower')
      rows.push(
        [
          'Swords',
          weapon.targets > 1 ? 'Damage per second per target' : 'Damage per second',
          damageNumber((damage * burst) / interval),
        ],
        ['Swords', 'Damage per hit', damageNumber(damage)],
      );
    rows.push(
      ['Target', 'Range', `${minRange ? `${minRange}–` : ''}${range} tiles`],
      ['Radar', 'Targets', air && ground ? 'Ground & air' : air ? 'Air only' : 'Ground only'],
    );
    if (kind === 'revengetower') {
      const stages = revengeTiers(level, supercharge).filter((stage) => !stage.disabled);
      rows.push(['Radar', 'Awakens after buildings destroyed', String(stages[0]?.after ?? 0)]);
      for (const stage of stages)
        rows.push(
          [
            'Swords',
            `Damage per hit after ${stage.after} buildings fall`,
            damageNumber(stage.damage),
          ],
          [
            'Gauge',
            `Attack interval after ${stage.after} buildings fall`,
            `${damageNumber(stage.interval)}s`,
          ],
          ['Target', `Bounces after ${stage.after} buildings fall`, String(stage.bounces)],
        );
    } else
      rows.push([
        'Gauge',
        'Attack speed',
        burst > 1 ? `${burstDelay}s between shots` : `${interval}s`,
      ]);
    if (burst > 1)
      rows.push(
        ['Layers', 'Shots per burst', String(burst)],
        ['Clock3', 'Burst interval', `${damageNumber(interval)}s`],
      );
    if (kind === 'firecrackertower' || kind === 'scattershot') {
      const hit = fragmentProfile(weapon.projectile, level);
      rows.push(
        ['Target', 'Fragment cone', `${hit.angle}° · ${hit.outer} tiles`],
        ['Swords', 'Fragment damage', `${hit.near} → ${hit.far}`],
      );
    } else if (splash) rows.push(['Sparkles', 'Splash radius', `${splash} tiles`]);
    if (weapon.targets > 1) rows.push(['Users', 'Simultaneous targets', String(weapon.targets)]);
    if (weapon.hpPermil)
      rows.push(['Heart', 'Extra damage from target max HP', `${weapon.hpPermil / 10}%`]);
    if (weapon.bounces && kind !== 'revengetower')
      rows.push(['Target', 'Bounces', String(weapon.bounces)]);
    if (weapon.cone) rows.push(['Compass', 'Attack arc', `${weapon.cone}°`]);
    if (weapon.pierce) rows.push(['Target', 'Hits per projectile', String(weapon.pierce.hits)]);
    if (weapon.chain) rows.push(['Target', 'Chain targets', String(weapon.chain.targets)]);
    if (weapon.wakeSpace)
      rows.push(['Radar', 'Awakens after deployment', `${weapon.wakeSpace} housing`]);
    if (weapon.ammo)
      rows.push([
        'Layers',
        'Ammunition',
        `${n(weapon.ammo)} ${kind === 'eagleartillery' ? 'volleys' : 'shots'}`,
      ]);
    if (weapon.death?.damage)
      rows.push(
        ['Swords', 'Death damage', n(weapon.death.damage)],
        ['Target', 'Death blast radius', `${weapon.death.radius} tiles`],
      );
  } else if (d.damage && kind !== 'inferno') {
    rows.push(['Swords', 'Damage per second', damageNumber(defenseDps(kind, level) + bonus.dps)]);
    rows.push([
      'Swords',
      'Damage per hit',
      damageNumber(defenseDamage(kind, level) + bonus.dps * (d.rate ?? 0)),
    ]);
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
  if (kind === 'herohall') {
    rows.push(['UsersRound', 'Hero slots', String(nativeHeroSlots(level))]);
    for (const hero of HERO_KINDS) {
      const cap = nativeHeroLevelCap(hero, townHall, level);
      rows.push(['ShieldCheck', `${HERO_SOURCE[hero]} level cap`, cap ? String(cap) : 'Locked']);
    }
  }
  if (kind === 'blacksmith') {
    // Each forge level opens its own band of equipment levels and stores more ore.
    const items = HERO_KINDS.flatMap(heroItems);
    const capacity = oreCapacity(level);
    const rarities = { COMMON: 'Common', EPIC: 'Epic', LEGENDARY: 'Legendary' } as const;
    for (const [rarity, label] of Object.entries(rarities)) {
      const reach = Math.max(
        0,
        ...items
          .filter((slug) => itemRarity(slug) === rarity)
          .map((slug) => itemLevelCap(slug, level)),
      );
      rows.push(['Anvil', `${label} equipment level cap`, String(reach)]);
    }
    for (const k of ORE_KEYS) rows.push(['Gem', `${ORES[k].name} capacity`, n(capacity[k])]);
  }
  if (kind === 'clancastle') {
    rows.push(...castleCapacityRows(level));
    const capacity = treasuryCapacity(townHall);
    for (const k of TREASURY_RESOURCES)
      rows.push(['Layers', `Treasury ${GEM_TEXTS[k]} capacity`, n(capacity[k])]);
  }
  if (kind === 'camp') rows.push(['UsersRound', 'Troop capacity', `${campCapacity(level)}`]);
  if (kind === 'spellfactory')
    rows.push(['Sparkles', 'Spell housing', String(spellFactoryCapacity(level))]);
  if (kind === 'darkspellfactory')
    rows.push([
      'Sparkles',
      'Spell housing',
      String(FACILITY_LEVELS.darkspellfactory[level - 1]?.capacity ?? 0),
    ]);
  if (kind === 'workshop')
    rows.push([
      'UsersRound',
      'Siege capacity',
      String(sourceNumber(nativeRow('buildings', 'Siege Workshop', level), 'HousingSpaceSiege')),
    ]);
  if (kind === 'pethouse') {
    const available = PET_KINDS.filter((pet) => petUnlockHouse(pet) <= level);
    rows.push(['UsersRound', 'Pets unlocked', String(available.length)]);
    for (const pet of available)
      rows.push(['Heart', `${PET_DISPLAY[pet]} level cap`, String(petLevelCap(pet, level))]);
  }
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
  if (kind === 'builder') {
    rows.push(['Hammer', 'Builders', '+1 construction slot']);
    const worker = hutBuilderLevel(level);
    if (worker !== undefined)
      rows.push(
        ['Heart', 'Repair per second', damageNumber(defendingBuilderStats(worker).repairPerSecond)],
        ['Target', 'Repair range', `${DEFENDING_BUILDER_REPAIR_RADIUS} tiles`],
      );
  }
  if (kind === 'craftingstation' && building.crafted) {
    const levels = building.craftedModules?.[building.crafted] ?? [1, 1, 1];
    rows.push(
      ['ShieldCheck', 'Crafted defense', craftedName(building.crafted)],
      ['Layers', 'Crafted defense level', String(craftedLevel(levels))],
    );
    for (const [i, module] of craftedModules(building.crafted).entries())
      rows.push(['Hammer', `${module.name} level`, String(levels[i])]);
  }
  if (kind === 'squadbarracks') {
    rows.push(['UsersRound', 'Squads unlocked', String(level)]);
    rows.push(['Swords', 'New squad', SQUADS[SQUAD_KEYS[level - 1]].name]);
  }
  if (kind === 'barracks' || kind === 'darkbarracks' || kind === 'workshop' || kind === 'squadbarracks')
    rows.push(['Swords', 'Preparation', 'Free and instant']);
  if (kind === 'townhall') {
    rows.push(
      ['Layers', 'Gold capacity', n(townHallCapacity(level, 'gold'))],
      ['Layers', 'Elixir capacity', n(townHallCapacity(level, 'elixir'))],
      ['Layers', 'Dark elixir capacity', n(townHallCapacity(level, 'dark'))],
    );
  }
  if (kind === 'townhall' && level === 19)
    rows.push(['ShieldCheck', 'Guardian', BUILDINGS.guardianshrine.name]);
  if ((kind === 'townhall' && level === 18) || kind === 'guardianshrine') {
    const selected = building.guardian ?? 'longshot';
    const guardian = guardianStats(selected, building.guardianLevel ?? 1);
    rows.push(
      ['ShieldCheck', 'Guardian', GUARDIAN_NAMES[selected]],
      ['Layers', 'Guardian level', String(guardian.level)],
      ['Heart', 'Guardian hitpoints', n(guardian.hp)],
      ['Swords', 'Guardian damage per hit', damageNumber(guardian.damage)],
      ['Radar', 'Guardian alert range', `${guardian.alert} tiles`],
    );
  }
  return rows;
}
/** Drawer markup split at its stable structure, so an update can replace single tiles. */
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
type BuildingRow = { button: HTMLButtonElement; status: HTMLElement };
type LiveRefs = {
  helperHut?: ReturnType<typeof helperHutRefs>;
  hutTimers?: { el: HTMLElement; end: number; seconds: number }[];
  journey?: { timer: HTMLElement | null; notes: HTMLElement[]; balances?: string };
  buildingListRows: BuildingRow[];
  buildingListWatch?: { revision: number; timers: (BuildingRow & { building: Building })[] };
  heroTimers: HTMLElement[];
  heroGems: HTMLElement[];
  petGems: HTMLElement[];
  heroCards: HTMLButtonElement[];
  tray: HTMLElement | null;
  trayButtons: {
    el: HTMLButtonElement;
    action: string;
    previous?: ReturnType<typeof battleTroopView | typeof battleSpellView | typeof battleSquadView>;
  }[];
  deployLabel: HTMLElement | null;
  resources: HTMLElement[];
  collectButton: HTMLElement | null;
  storageMeters: ReturnType<typeof storageMeter>[];
  bonusCounter: HTMLElement | null;
  obstacleTimes: HTMLElement[];
  upgrades: HTMLElement[];
  finishes: HTMLElement[];
  researchTimers: HTMLElement[];
  researchCost: HTMLElement | null;
  boostTimers: HTMLElement[];
  armyCounts: { el: HTMLElement; tile: HTMLElement; type: string; kind: string; fill: HTMLButtonElement }[];
  armyCapacityButtons: HTMLElement[];
  siegeReserve: HTMLElement | null;
  contextJob: HTMLProgressElement | null;
  contextCollect: HTMLButtonElement | null;
  attackFooter: HTMLElement | null;
  battleTimer: HTMLElement | null;
  battlePhase: HTMLElement | null;
  battlePrepFill: HTMLElement | null;
  destructionValue: HTMLElement | null;
  destructionFill: HTMLElement | null;
  battleExit: HTMLElement | null;
  battleStars: HTMLElement | null;
};
type RepeatAttack = Pick<Battle, 'index' | 'catalog'> & { match?: 'ladder' | 'casual' };

type BattleLogReturn = { scroll: number; focus: FocusMark | null; path: MenuPath; recordId?: number; viewport: [number, number] };

export class HUD {
  private recallCardImages = new Map<string, HTMLImageElement>();
  private root: HTMLElement;
  private panel: Panel = null;
  private surrenderBattle?: Battle;
  private practiceReview?: { battle: Battle; mode: PracticeRestart };
  private buildingListFilter = { query: '', category: 'All' as BuildingListCategory };
  private reviewedResearch: LabKind = 'swordsman';
  private researchFilter = { open: false, query: '', family: 'all' as ArmyFamily };
  private researchWalletKey = '';
  onSharedPreviewShown: (kind: 'layout' | 'army') => void = () => {};
  private drawerPanel: Drawer = null;
  private armyOverviewReturn?: { left: number; top: number };
  private armyReturn?:
    | { panel: 'building'; selected: number }
    | {
        panel: 'campaign' | 'campaign-scout';
        path: MenuPath;
        launcher: FocusMark | null;
        scoutScroll: number;
        scoutPrimary: boolean;
        preparing: boolean;
      }
    | ({ panel: 'battle-log' } & BattleLogReturn)
    | {
        panel: 'magic-items';
        previous: PanelReturn;
      };
  private repeatAttack?: RepeatAttack;
  private replayLogReturn?: BattleLogReturn;
  private previewReturn?: PanelReturn;
  private tab = 'All';
  private buildFilter: BuildFilter = defaultBuildFilter;
  private draftFilter: BuildFilter = defaultBuildFilter;
  private filteredPickup: BuildingKind | null = null;
  private shopTabScroll = new Map<string, number>();
  private rosterExpanded = false;
  private cameraExpanded = false;
  private editorCollapsed = false;
  private inventoryScroll = 0;
  onLayoutFinished = () => {};
  private readonly compactDeployment = window.matchMedia('(max-width: 700px), (hover: none) and (pointer: coarse)');
  private readonly landscape = window.matchMedia('(min-width: 568px) and (min-aspect-ratio: 4/3)');
  private renderedShopTab: string | null = null;
  /** The decoration whose Stash the context card is asking to confirm. */
  private objectReview?: ObjectDecision;
  private heroCancelConfirm: HeroKind | null = null;
  private heroHallJump: HeroKind = 'king';
  private petHouseJump: PetKind = 'lassi';
  private journeyJump = -1;
  private boostReview?: BoostReview;
  private stopBoostReview?: StopReview;
  private inspectedRoster: RosterKind = 'king';
  private showSquadMembers = false;
  private inspectedSquad: SquadKind = 'barchersquad';
  private inspectedTroop: TroopKind = 'swordsman';
  private inspectedSpell: SpellKind = 'lightning';
  private inspectedSmithHero: HeroKind = 'king';
  private inspectedNativeItem = '';
  private nativeOrePurchase: OreReview | null = null;
  private recipeEditor?: RecipeEditor;
  private presetNames = new Map<number, { name: string; preset: ArmyPreset | null }>();
  /** A shared layout link or code waiting to be copied into a slot (pasted or opened). */
  private layoutCode = '';
  private layoutSelected = 0;
  private layoutCopy?: LayoutCopy;
  private layoutReviewState?: Save;
  private layoutReviewSlots: string[] = [];
  private layoutShareTicket = 0;
  private sharedArmyCode = '';
  private sharedArmyCopy = false;
  private pendingArmyPreview = false;
  private quickArmyOpenCurrent = false;
  private cookbookFilter: CookbookFilter = 'all';
  private cookbookCastleOpen = new Set<string>();
  private cookbookStripScroll = new Map<string, number>();
  // A HUD rebuild (rotation, recall, settings) must not restart the notice.
  private readonly deploymentNoticeEnd = new WeakMap<Battle, number>();
  private toastTimer?: ReturnType<typeof setTimeout>;
  private toastScope?: { battle: Battle | null; editing: boolean; step?: PracticeStep };
  private deferredResultToast?: string;
  private toastFrame = 0;
  private resultShown = false;
  private resultBattle?: Battle;
  private raf = false;
  private pressedActions = new Set<number>();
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
    const action = control.dataset.action!;
    const [command, kind] = action.split(':');
    const tick = () => {
      if (!control.isConnected || control.matches(':disabled')) return this.stopRepeat();
      this.repeatedClick = true;
      const m = this.model;
      if (
        (command === 'train' && !m.troopRoom(kind as TroopKind | SquadKind)) ||
        (command === 'brew' && !m.spellRoom(kind as SpellKind)) ||
        ((command === 'remove-troop' || command === 'remove-squad') &&
          !m.state.army[kind as TroopKind | SquadKind]) ||
        (command === 'remove-spell' && !m.state.spells[kind as SpellKind])
      ) {
        this.repeatTimer = undefined;
        this.updateLive();
        return;
      }
      this.action(action);
      // Recipe adjustments patch only the draft until Save.
      if (command !== 'recipe-adjust') {
        if (this.drawerPanel === 'army') updateLineup(this.drawerEl, m, hudAsset, heroRosterIcon);
        this.updateLive();
      }
      this.repeatTimer = setTimeout(tick, 110);
    };
    this.repeatTimer = setTimeout(tick, 450);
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
  private hudMarkup: string | string[] = '';
  private hudBattle: Battle | null = null;
  private shownGuideStep: PracticeStep | null = null;
  private readonly deploymentPager = new DeploymentPager();
  private hudReplay: GameModel['replay'] = null;
  private hudReplayDuration?: number;
  private contextMarkup = '';
  private lastPanel: Panel = null;
  private lastDrawer: Drawer = null;
  private menuPath = new MenuPath();
  /** The control that opened the current drawer, focused again when it closes. */
  private drawerLauncher: FocusMark | null = null;
  private shortfallReturn?: PanelReturn;
  private shortfallReview: ReturnType<typeof reviewShortfall> = null;
  private displayedOffer: ReturnType<typeof shortfallReviewView> = null;
  private actionSource: HTMLElement | null = null;
  private dragging = false;
  private cancelDrawerDrag: (() => void) | null = null;
  private stopLiveTimer: (() => void) | undefined;
  private lastAnchorLeft = -1;
  private lastAnchorTop = -1;
  /** The card the last anchor position was written to; a rebuilt card must be placed again. */
  private anchorCard: HTMLElement | null = null;
  private contextCard: HTMLElement | null = null;
  private observedAnchor: HTMLElement | null = null;
  private anchorResize?: ResizeObserver;
  private anchorWidth = 470;
  private anchorHeight = 120;
  private anchorFloor = 150;
  private anchorBottom = 0;
  private replayScrubPointer: number | null = null;
  private replayScrubSession: GameModel['replay'] = null;
  private replayRangeCancelled = false;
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
  private pendingUpgrade?: UpgradeReview;
  private collectorBoost?: CollectorBoostReview;
  private helperPrompt?: { review: HelperReview; origin: PanelReturn };
  private potion?: { review: PotionReview; origin?: PanelReturn };
  private pendingStop?: UpgradeCancellation;
  private speedup?: { review: SpeedupReview; displayed: SpeedupQuote; origin?: PanelReturn };
  private upgradeFooterMarkup = '';
  private infoActionMarkup = '';
  private builderMenuKey = '';
  private builderWatch?: ReturnType<typeof watchBuilderQueue>;
  private researchQueueKey = '';
  private progressionJump = 0;
  private progressionOverviewKey = '';
  private progressionLadder: TownHallTier[] | null = null;
  private safeInsets: { top: number; right: number; bottom: number; left: number } | null = null;
  private readonly fullscreen = new Fullscreen();
  private fullscreenPending = false;
  private settingsRenderedState?: Save;
  private nameDialog?: NameDialog;
  private settingsRollbackAt?: number;
  private readonly resourceDetails: ResourceDetails;
  private readonly treasuryDeposit: TreasuryDeposit;
  private readonly hudEl: HTMLElement;
  private readonly contextEl: HTMLElement;
  private readonly drawerEl: HTMLElement;
  private readonly modalEl: HTMLElement;
  private readonly clouds: CloudTransition;
  private readonly battleFeedback: BattleFeedback;
  private readonly achievementNotice: AchievementNotice;
  private readonly canvasPlaceEl: HTMLElement;
  private readonly placementCancel: HTMLButtonElement;
  private canvasPlacementBoxes: PlacementBox[] | null = null;
  private placementViewportWidth = 0;
  private placementViewportHeight = 0;
  private lastCountdownSec = -1;
  private hasRendered = false;
  constructor(
    private model: GameModel,
    private scene: VillageScene,
    private audio: AudioManager,
  ) {
    this.root = document.querySelector('#ui')!;
    this.root.innerHTML = `<div id="hud"></div><div id="achievement-notice" role="status" aria-atomic="true"></div><div id="star-callout" class="star-callout" aria-hidden="true" hidden></div><div id="canvas-place-actions" class="canvas-place-actions" hidden>
      <button class="canvas-place-btn cancel" data-action="cancel" aria-label="Cancel placement" title="Cancel · Escape"></button>
      <button class="canvas-place-btn confirm" data-action="confirm-place" aria-label="Place here"></button>
    </div><div id="coach-ring" aria-hidden="true" hidden></div><div id="coach-announcer" class="visually-hidden" aria-live="polite" aria-atomic="true"></div><div id="context"></div><div id="drawer"></div><div id="modal-root"></div><div id="toast" role="status" aria-live="polite"></div><div id="save-state" role="status" aria-live="polite" aria-atomic="true"></div><div id="map-announcer" class="visually-hidden" aria-live="polite"></div><button class="skip-link" data-action="buildings" aria-label="Open Buildings list (B)" aria-description="Press M separately to enter map cursor mode">Building list (B) · Map cursor: M</button><div id="safe-probe" aria-hidden="true"></div><input id="import-file" type="file" accept="application/json,.json" hidden><input id="import-replay-file" type="file" accept="application/json,.json" hidden>`;
    this.hudEl = this.root.querySelector<HTMLElement>('#hud')!;
    this.contextEl = this.root.querySelector<HTMLElement>('#context')!;
    this.drawerEl = this.root.querySelector<HTMLElement>('#drawer')!;
    this.modalEl = this.root.querySelector<HTMLElement>('#modal-root')!;
    this.achievementNotice = new AchievementNotice(this.root.querySelector<HTMLElement>('#achievement-notice')!);
    this.battleFeedback = new BattleFeedback(this.root.querySelector<HTMLElement>('#star-callout')!);
    this.canvasPlaceEl = this.root.querySelector<HTMLElement>('#canvas-place-actions')!;
    this.placementCancel = this.canvasPlaceEl.querySelector<HTMLButtonElement>('.cancel')!;
    bindPracticeArrow(this.root, model, scene);
    this.scene.onGhostScreen = (point) => this.positionCanvasPlaceActions(point);
    this.clouds = new CloudTransition(this.root);
    const signal = this.listeners.signal;
    this.root.addEventListener('error', currencyFallback, { capture: true, signal });
    this.resourceDetails = new ResourceDetails(this.root, this.model, signal);
    this.treasuryDeposit = new TreasuryDeposit(this.root, this.model, signal);
    bindRecipeOrder(this.modalEl, signal, (from, to) => this.moveRecipe(from, to));
    bindEquipmentDrag(this.modalEl, signal, (slug, slot) => {
      if (!this.assignEquipment(slug, slot)) return;
      this.audio.play('click');
      this.modalEl
        .querySelector<HTMLElement>(`[data-action="native-slot:${slug}"]`)
        ?.focus({ preventScroll: true });
    });
    this.root.addEventListener(
      'wheel',
      (e) => {
        // A vertical mouse wheel should browse the strip without zooming the map.
        if (e.ctrlKey || e.shiftKey || e.deltaX || !e.deltaY) return;
        const target = e.target as HTMLElement;
        const strip = target.closest<HTMLElement>('.shop-strip,.editor-cards,#deployment-cards,.research-grid');
        if (!strip || strip.scrollWidth <= strip.clientWidth || target.closest('.shop-info[open]')) return;
        const step = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? strip.clientWidth : 1;
        e.preventDefault();
        strip.scrollLeft += e.deltaY * step;
      },
      { signal, passive: false },
    );
    this.drawerEl.addEventListener(
      'toggle',
      (event) => {
        const info = event.target;
        if (info instanceof HTMLDetailsElement && info.open && info.classList.contains('shop-info'))
          this.revealShopInfo(info);
      },
      { capture: true, signal },
    );
    // Keep the coach ring on the visible target when scrolling without a render.
    this.drawerEl.addEventListener('animationend', (e) => {
      if (e.animationName === 'drawer-in') this.markCoachTarget();
    }, { signal });
    this.root.addEventListener('scroll', (event) => {
      if (this.panel === 'starter' && event.target instanceof HTMLElement && event.target.matches('.starter-track'))
        updateStarterArrows(this.modalEl);
      if (this.panel === 'research' && event.target instanceof HTMLElement && event.target.id === 'lab-units')
        panels.updateLabPages(this.modalEl);
      if (!this.model.state.tutorial && !this.model.battle) this.markCoachTarget();
    }, { capture: true, passive: true, signal });
    this.root.addEventListener(
      'click',
      (e) => {
        if (e instanceof PointerEvent && this.cancelledActionPointers.delete(e.pointerId)) {
          e.preventDefault();
          return;
        }
        const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
        // A hold that already repeated its action has done the work of this click.
        if (this.repeatedClick) {
          this.repeatedClick = false;
          if (target?.hasAttribute('data-repeat')) return;
        }
        if (target && !(target as HTMLButtonElement).disabled) {
          this.audio.play('click');
          this.actionSource = target;
          try {
            this.action(target.dataset.action!);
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
          target.closest('[data-action]') ||
          target.matches('#effects-volume, #music-volume, #deployment-size')
        )
          this.pressedActions.add(e.pointerId);
        const repeat = target.closest<HTMLElement>('[data-repeat]');
        if (repeat && !repeat.matches(':disabled') && e.isPrimary)
          this.startRepeat(repeat, e.pointerId);
        if (
          target.id === 'replay-progress' &&
          !target.matches(':disabled') &&
          this.model.replay &&
          this.replayScrubPointer === null
        ) {
          this.replayScrubPointer = e.pointerId;
          this.replayScrubSession = this.model.replay;
          this.replayRangeCancelled = false;
          this.model.pauseReplayForScrub();
        }
        const stored=target.closest<HTMLElement>('[data-stored]');
        if(stored && e.isPrimary && e.button===0) {
          const b=this.model.editorInventory.find(v=>v.id===Number(stored.dataset.stored));
          if(b) this.beginDrawerDrag(b.kind,e,b.id);
          return;
        }
        const card = target.closest<HTMLElement>('[data-drag]');
        // Keep both inspection and purchase independent from the drag handle.
        if (
          card &&
          !target.closest('button, details') &&
          !card.querySelector('details[open]') &&
          e.isPrimary
        )
          this.beginDrawerDrag(card.dataset.drag as BuildingKind, e);
      },
      { signal },
    );
    let scrubChanged = false;
    const finishScrub = (event?: PointerEvent) => {
      if (this.replayScrubPointer === null || (event && event.pointerId !== this.replayScrubPointer))
        return;
      const commit = scrubChanged && event?.type === 'pointerup' &&
        this.replayScrubSession === this.model.replay;
      const progress = this.hudEl.querySelector<HTMLInputElement>('#replay-progress');
      if (!commit && event?.type !== 'pointerup') {
        this.replayRangeCancelled = true;
        if (progress) {
          // Detach while the old pointer identity is still active. Native change
          // events fired during or after detachment cannot commit the cancelled drag.
          const focused = document.activeElement === progress;
          const replacement = progress.cloneNode(true) as HTMLInputElement;
          progress.replaceWith(replacement);
          if (focused) replacement.focus({ preventScroll: true });
          this.liveRefs = null;
        }
      }
      this.replayScrubPointer = null;
      this.replayScrubSession = null;
      scrubChanged = false;
      if (commit && progress) {
        this.model.pauseReplayForScrub();
        this.model.seekReplay(Number(progress.value));
      } else this.replayInputAt = -Infinity;
      this.scheduleRender();
    };
    document.addEventListener('pointerup', finishScrub, { signal });
    document.addEventListener('pointercancel', finishScrub, { signal });
    const releaseAction = (e: PointerEvent) => {
      if (e.pointerId === this.repeatPointer) this.stopRepeat();
      this.pressedActions.delete(e.pointerId);
      // A release outside the HUD cannot click the original action. WebKit
      // can reuse that mouse ID for the synthetic click of a later touch.
      if (e.type === 'pointercancel' || !this.root.contains(e.target as Node))
        this.cancelledActionPointers.delete(e.pointerId);
      // The browser dispatches click after pointerup; render on the next frame.
      if (!this.pressedActions.size && this.renderPending) this.scheduleRender();
    };
    document.addEventListener('pointerup', releaseAction, { signal });
    document.addEventListener('pointercancel', releaseAction, { signal });
    const cancelActions = () => {
      finishScrub();
      this.stopRepeat();
      for (const pointer of this.pressedActions) this.cancelledActionPointers.add(pointer);
      this.pressedActions.clear();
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
    this.landscape.addEventListener(
      'change',
      () => {
        this.cameraExpanded = false;
        if (!this.model.battle) this.render();
      },
      { signal },
    );
    window.addEventListener(
      'resize',
      () => {
        const scrubbing = this.replayScrubPointer !== null;
        // A touch released after reflow can still deliver a click to its original control.
        cancelActions();
        if (scrubbing) {
          this.replayInputAt = -Infinity;
          this.updateLive();
        }
        this.safeInsets = null;
        if (this.isWorkQueue()) this.positionWorkQueue();
        this.canvasPlacementBoxes = null;
        this.positionCanvasPlaceActions(this.scene.ghostScreenPoint());
        if (this.panel === 'deployment-size' || model.battle)
          resizeDeployment(this.root, model.state.settings);
        // Narrowing the viewport can leave the selected deployment card offscreen.
        // Move only the tray, keeping both the selection and the battlefield in place.
        this.deploymentPager.revealSelected();
        if (this.panel === 'achievements' && document.activeElement?.closest('.star-bonus')) {
          // A rotation reflows the profile rows above the focused reward.
          requestAnimationFrame(() => {
            const target = document.activeElement;
            if (this.panel === 'achievements' && target?.closest('.star-bonus'))
              target.scrollIntoView({ block: target.matches('.star-bonus-head') ? 'start' : 'nearest' });
          });
        }
        if (this.panel === 'research') panels.updateLabPages(this.modalEl);
        if (this.panel === 'starter') updateStarterArrows(this.modalEl);
        if (this.drawerPanel === 'shop') {
          this.revealShopCategory();
          this.revealShopInfo();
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
        if (this.panel === 'buildings' && t.id === 'building-category')
          this.setBuildingListFilter(t);
        if (this.panel === 'research' && t.id === 'research-family') {
          this.researchFilter.family = t.value as ArmyFamily;
          this.patchResearchFilter(true);
        }
        if (this.panel === 'cookbook' && t.id === 'cookbook-filter') {
          this.cookbookFilter = t.value as CookbookFilter;
          this.patchCookbookFilter(true);
        }
        if (
          this.panel === 'heroes' &&
          t.id === 'hero-hall-jump' &&
          HERO_KINDS.includes(t.value as HeroKind)
        )
          this.heroHallJump = t.value as HeroKind;
        if (this.panel === 'pets' && t.id === 'pet-house-jump' && validPet(t.value)) this.petHouseJump = t.value;
        if (this.panel === 'journey' && t.id === 'journey-jump') this.journeyJump = Number(t.value);
        if (this.panel === 'progression' && t.id === 'progression-jump')
          this.jumpToProgressionTier(Number(t.value));
        if (this.panel === 'starter' && t.id === 'starter-reward-jump')
          this.focusStarterTier(Number(t.value));
        if (this.panel === 'starter' && t.id === 'starter-group-jump')
          this.focusStarterGroup(Number(t.value));
        if (t.id === 'import-file' && t.files?.[0]) void this.import(t.files[0]);
        if (t.id === 'import-replay-file' && t.files?.[0]) void this.importReplay(t.files[0]);
        if (t.id === 'replay-progress') {
          if (!this.model.replay || this.hudReplay !== this.model.replay ||
              t !== this.hudEl.querySelector('#replay-progress') || this.replayRangeCancelled) {
            this.replayInputAt = -Infinity;
            this.patchReplayUI();
            return;
          }
          // Mobile range controls can emit change while a finger is still down.
          if (this.replayScrubPointer !== null) scrubChanged = true;
          else {
            this.model.pauseReplayForScrub();
            this.model.seekReplay(Number(t.value));
          }
        }
      },
      { signal },
    );
    this.root.addEventListener('toggle', (e) => {
      const target = e.target;
      if (target instanceof HTMLDetailsElement && target.id === 'quick-current-composition')
        this.quickArmyOpenCurrent = target.open;
      if (target instanceof HTMLDetailsElement && target.dataset.cookbookCastle) {
        if (target.open) this.cookbookCastleOpen.add(target.dataset.cookbookCastle);
        else this.cookbookCastleOpen.delete(target.dataset.cookbookCastle);
      }
    }, { capture: true, signal });
    this.root.addEventListener(
      'input',
      (e) => {
        const t = e.target as HTMLInputElement;
        if (
          this.panel === 'buildings' &&
          (t.id === 'building-search' || t.id === 'building-category')
        ) {
          this.setBuildingListFilter(t);
          return;
        }
        if (this.panel === 'research' && t.id === 'research-search') {
          this.researchFilter.query = t.value.slice(0, 64);
          this.patchResearchFilter(true);
          return;
        }
        if (t.id === 'deployment-size' && this.settingsInputCurrent(t)) {
          updateDeploymentSize(t, this.model.state.settings);
          this.model.settingAdjusted();
          return;
        }
        if (t.id === 'effects-volume' || t.id === 'music-volume') {
          if (!this.settingsInputCurrent(t)) return;
          const key = t.id === 'effects-volume' ? 'effectsVolume' : 'musicVolume';
          const percent = Math.max(0, Math.min(100, Number(t.value)));
          this.model.state.settings[key] = percent / 100;
          this.audio[key] = percent / 100;
          t.style.setProperty('--volume', `${percent}%`);
          setText(this.root.querySelector(`#${t.id}-value`), `${percent}%`);
          const on =
            key === 'effectsVolume'
              ? this.model.state.settings.sound
              : this.model.state.settings.music;
          t.setAttribute('aria-valuetext', `${percent} percent${on ? '' : ', muted'}`);
          this.model.settingAdjusted();
        }
        if (t.id === 'alchemy-amount') {
          this.alchemyAmount = Number(t.value);
          this.patchAlchemy();
        }
        if (t.id === 'replay-progress' && this.model.replay) {
          if (this.hudReplay !== this.model.replay ||
              t !== this.hudEl.querySelector('#replay-progress') || this.replayRangeCancelled) {
            this.replayInputAt = -Infinity;
            this.patchReplayUI();
            return;
          }
          // Keep the slider mounted while the pointer or keyboard changes its value.
          this.model.pauseReplayForScrub();
          if (this.replayScrubPointer !== null) scrubChanged = true;
          this.replayInputAt = performance.now();
          const time = document.querySelector('#replay-time');
          if (time)
            time.textContent = `${clock(Number(t.value))} / ${clock(this.model.replay.duration)}`;
          t.setAttribute('aria-valuetext', `${clock(Number(t.value))} of ${clock(this.model.replay.duration)}`);
          const status = document.querySelector('.replay-status strong');
          if (status) status.textContent = this.replayView()?.status ?? '';
        }
        if (t.id === 'recipe-title' && this.recipeEditor) this.recipeEditor.draft.name = t.value;
        if (t.id.startsWith('preset-name-')) {
          const slot = Number(t.id.slice('preset-name-'.length));
          const preset = this.model.state.armyPresets?.[slot] ?? null;
          this.presetNames.set(slot, { name: t.value, preset });
          setText(this.root.querySelector(`#preset-name-note-${slot}`), quickArmyNameNote(slot, preset, t.value));
        }
        if (t.id === 'army-code') {
          this.sharedArmyCode = t.value;
          this.sharedArmyCopy = false;
          this.patchSharedArmyPreview();
          if (e instanceof InputEvent && e.inputType === 'insertFromPaste')
            this.modalEl.querySelector('.shared-panel')?.scrollIntoView({ block: 'nearest' });
        }
        if (t.id === 'layout-code') {
          this.layoutCode = t.value;
          this.layoutShareTicket++;
          this.patchLayoutImport();
        }
        if (t.id === 'campaign-filter' && CAMPAIGN_FILTERS.includes(t.value as CampaignFilter)) {
          this.campaignFilter = t.value as CampaignFilter;
          this.render();
          if (this.campaignPanel.onMap && this.campaignFilter === 'all') this.scrollToStage(0, false);
          else this.modalEl.querySelector('.campaign-list')?.scrollTo(0, 0);
        }
        if (t.id === 'campaign-section' && t.value) {
          const index = Number(t.value);
          if (Number.isInteger(index) && index >= 0 && index < NATIVE_CAMPAIGN.length)
            this.revealCampaignStage(index);
          const picker = this.modalEl.querySelector<HTMLSelectElement>('#campaign-section');
          if (picker) picker.value = '';
        }
        if (t.id === 'army-search' || t.id === 'army-show' || t.id === 'army-family') {
          if (t.id === 'army-search') this.armyFilter.query = t.value.slice(0, 40);
          else if (t.id === 'army-show') this.armyFilter.show = t.value as ArmyShow;
          else this.armyFilter.family = t.value as ArmyFamily;
          this.render();
          this.resetArmyScroll();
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
    model.onToast = (m, step) => this.toast(m, step);
    model.onBattlePlacement = (spell) => {
      const warning = this.root.querySelector('#toast.show')?.textContent;
      if (
        warning === DEPLOYMENT_BOUNDARY_WARNING ||
        warning === SPELL_BOUNDARY_WARNING ||
        warning === BATTLE_READY_RETRY
      )
        this.toast('');
      if (!spell || model.battle?.spells[spell] !== 0) return;
      // The model changes selection before the HUD patches its button states.
      if (model.activeSpell) this.deploymentPager.reveal(`spell:${model.activeSpell}`);
      else if (!model.activeHero && !model.activeHeroKind) {
        if (model.activeSquad && model.battle.remaining[model.activeSquad])
          this.deploymentPager.reveal(`squad:${model.activeSquad}`);
        else if (model.troopSelected && model.troopRemaining(model.activeTroop) > 0)
          this.deploymentPager.reveal(`troop:${model.activeTroop}`);
      }
    };
    scene.equipmentViewport = () => {
      const field = this.hudEl.querySelector('[data-equipment-field]')?.getBoundingClientRect();
      if (!field?.width || !field.height) return;
      const canvas = scene.game.canvas.getBoundingClientRect();
      return { x: field.left - canvas.left, y: field.top - canvas.top, width: field.width, height: field.height };
    };
    scene.scoutViewport = () => {
      if (this.hudBattle !== model.battle) return;
      const header = this.hudEl.querySelector('.scouting-hud-top');
      const controls = this.hudEl.querySelector('.battle-bottom');
      if (!header || !controls) return;
      const origin = this.root.getBoundingClientRect().top;
      // The middle of the diamond extends above the outer corners. On wide
      // screens the two side panels need not push the whole village down.
      const top = Math.max(
        header.querySelector('.battle-clock')!.getBoundingClientRect().bottom,
        header.querySelector('.prep-banner')?.getBoundingClientRect().bottom ?? 0,
      ) - origin;
      const bottom = controls.getBoundingClientRect().top - origin;
      return bottom > top ? { top, bottom } : undefined;
    };
    scene.onSelect = () => {
      if (model.chargeSelection && model.chargeSelection !== 'pick')
        return this.show('charge-effect');
      this.panel = null;
      this.drawerPanel = null;
      this.render();
    };
    scene.onVillageObject = (opens) => {
      if (model.battle) return;
      if (opens === 'trader') return this.show('trader');
      // The Super Troop building lists the boosts: the army's Super troops.
      this.panel = null;
      this.armyOverviewReturn = undefined;
      this.armyFilter = { query: '', show: 'all', family: 'super' };
      if (this.drawerPanel === 'army') {
        this.render();
        this.resetArmyScroll();
      } else this.showDrawer('army');
    };
    this.render();
    this.stopLiveTimer = visibleInterval(() => this.updateLive(), 250);
    this.trackAnchor();
  }
  destroy() {
    this.deploymentPager.disconnect();
    this.campaignMapObserver?.disconnect();
    this.anchorResize?.disconnect();
    this.scene.buildingMenuBounds = null;
    this.stopRepeat();
    this.cancelDrawerDrag?.();
    this.stopLiveTimer?.();
    if (this.raf) cancelAnimationFrame(this.rafId);
    this.raf = false;
    this.scene.equipmentViewport = undefined;
    this.scene.scoutViewport = undefined;
    this.listeners.abort();
    cancelAnimationFrame(this.toastFrame);
    this.battleFeedback.reset();
    this.achievementNotice.clear();
    this.clouds.destroy();
    this.scene.events?.off(Phaser.Scenes.Events.POST_UPDATE, this.positionContext, this);
  }
  // Keep a single tap target as the first ghost appears or leaves the viewport.
  private showPlacementPair(show: boolean) {
    const pair = this.canvasPlaceEl;
    const cancel = this.placementCancel;
    const banner = show ? null : this.contextEl.querySelector('.placement-banner[data-placement-kind]');
    const parent = banner ?? pair;
    const focused = document.activeElement === cancel;
    if (pair.hidden === show) pair.hidden = !show;
    if (cancel.parentElement !== parent) {
      parent.insertBefore(cancel, banner ? banner.querySelector('.placement-status') : pair.firstChild);
      if (focused) cancel.focus({ preventScroll: true });
    }
  }
  private positionCanvasPlaceActions(point: GhostScreenPoint | null) {
    if (!point || this.model.battle || this.panel || this.drawerPanel || this.dragging) {
      this.showPlacementPair(false);
      return;
    }
    this.patchPlacementStatus();
    // A pointer or keyboard move can arrive after layout but before the
    // browser dispatches resize. Never mix new bounds with the old HUD.
    if (innerWidth !== this.placementViewportWidth || innerHeight !== this.placementViewportHeight) {
      this.placementViewportWidth = innerWidth;
      this.placementViewportHeight = innerHeight;
      this.safeInsets = null;
      this.canvasPlacementBoxes = null;
    }
    const safe = this.insets();
    // Measure fixed chrome on structural/size changes, not on every ghost frame.
    this.canvasPlacementBoxes ??= Array.from(this.root.querySelectorAll<HTMLElement>(
      '#hud button,.player-hud,.village-status,.resources,.left-tools,.right-tools,.bottom-left,.bottom-right,.bottom-center,.editor-heading,.editor-camera,.edit-toolbar,.placement-banner,.coach-banner',
    )).flatMap((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width && rect.height && getComputedStyle(element).visibility === 'visible'
        ? [{ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }]
        : [];
    });
    const next = floatingPlacementPosition({
      left: safe.left + 8, top: safe.top + 8,
      right: innerWidth - safe.right - 8, bottom: innerHeight - safe.bottom - 8,
    }, [...this.canvasPlacementBoxes, point.footprint], point);
    if (!next) {
      // Tap/drop, keyboard placement and the main Cancel action remain usable.
      this.showPlacementPair(false);
      return;
    }
    this.canvasPlaceEl.style.width = `${next.width}px`;
    this.canvasPlaceEl.style.left = `${Math.round(next.x)}px`;
    this.canvasPlaceEl.style.top = `${Math.round(next.y)}px`;
    const confirmBtn = this.canvasPlaceEl.querySelector<HTMLButtonElement>('.confirm');
    if (confirmBtn) confirmBtn.disabled = !point.valid || !!this.placementBlocker();
    this.showPlacementPair(true);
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
    // Context replacement already found the card. Avoid querying the DOM on every frame.
    const card = this.contextCard;
    if (card !== this.observedAnchor) {
      this.anchorResize?.disconnect();
      this.observedAnchor = card;
      this.scene.buildingMenuBounds = null;
      if (card && typeof ResizeObserver !== 'undefined') {
        this.anchorResize ??= new ResizeObserver(() => {
          this.anchorCard = null;
          this.positionContext();
        });
        this.anchorResize.observe(card);
      }
    }
    if (!card) {
      this.anchorCard = null;
      this.lastAnchorLeft = -1;
      this.lastAnchorTop = -1;
      return;
    }
    if (this.scene.buildingMenuBounds && this.anchorCard === card) return;
    if (card.classList.contains('building-menu')) {
      this.anchorCard = card;
      this.scene.buildingMenuBounds = card.getBoundingClientRect();
      return;
    }
    // #context is rebuilt with innerHTML: a new card has no inline position yet. Its size and
    // the HUD floor are measured once per card (and per resize): reading them every frame
    // right after the previous frame's position write forced a layout per frame while panning.
    const boundedByEditor = this.model.editing || card.dataset.wallRow === 'true';
    if (card !== this.anchorCard) {
      this.anchorCard = card;
      this.lastAnchorLeft = -1;
      this.lastAnchorTop = -1;
      if (boundedByEditor) {
        const header = this.hudEl.querySelector('.editor-header')?.getBoundingClientRect();
        const toolbar = this.hudEl.querySelector('.edit-toolbar')?.getBoundingClientRect();
        this.anchorFloor = (header?.bottom ?? Math.max(12, this.insets().top)) + 8;
        this.anchorBottom = (toolbar?.top ?? innerHeight - Math.max(12, this.insets().bottom)) - 8;
        card.style.maxHeight = `${Math.max(44, this.anchorBottom - this.anchorFloor)}px`;
      } else {
        card.style.removeProperty('max-height');
        this.anchorFloor =
          card.classList.contains('wall-context') ||
          card.classList.contains('selected-building') ||
          card.classList.contains('world-object-context')
            ? Math.max(
                window.innerHeight > 550 ? 125 : 64,
                (document.querySelector('.resources')?.getBoundingClientRect().bottom ?? 0) + 8,
                (document.querySelector('.player-hud')?.getBoundingClientRect().bottom ?? 0) + 8,
              )
            : 150;
      }
      this.anchorWidth = card.offsetWidth || 470;
      this.anchorHeight = card.offsetHeight || 120;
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
        : PLACED_OBJECTS[decoration!.kind].size;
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
    const minTop = boundedByEditor
      ? hudFloor
      : Math.min(
          hudFloor,
          Math.max(Math.max(8, inset.top), window.innerHeight - height - edgeBottom),
        );
    const maxTop = Math.max(
      minTop,
      boundedByEditor
        ? this.anchorBottom - height
        : window.innerHeight -
            height -
            (window.innerHeight >= 650 ? 150 + inset.bottom : edgeBottom),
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
  toast(message: string, step?: PracticeStep) {
    if (message && this.model.battle?.finished && !this.model.replay) {
      this.deferredResultToast = message;
      return;
    }
    const el = document.querySelector<HTMLElement>('#toast')!;
    this.toastScope = message ? { battle: this.model.battle, editing: this.model.editing, step } : undefined;
    el.textContent = message;
    el.classList.toggle('show', !!message);
    clearTimeout(this.toastTimer);
    if (message) this.toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
    this.scheduleToastPosition();
  }
  private scheduleToastPosition() {
    cancelAnimationFrame(this.toastFrame);
    this.toastFrame = requestAnimationFrame(() => {
      const { guideStep, practiceGuide } = this.model;
      const spot = practiceGuide?.spot;
      const target = spot && guideStep?.unit && !guideStep.ability && this.toastScope
        ? { center: this.scene.screenFor(spot.x, spot.y), extent: guideRingExtent(guideStep.radius, this.scene.viewZoom) }
        : undefined;
      positionHudToast(this.root, this.insets(), target);
    });
  }
  private saveOk: boolean | undefined;
  setSaveState(ok: boolean) {
    if (ok === this.saveOk) return;
    this.saveOk = ok;
    document.querySelector('#save-state')!.textContent = ok
      ? ''
      : 'Saving is unavailable. Export in Settings.';
    const current = this.modalEl.querySelector<HTMLElement>('[data-settings-save-state]');
    if (current) {
      const view = settingsSaveStatus(ok);
      current.dataset.settingsSaveState = view.state;
      setText(current.querySelector('strong'), view.title);
      setText(current.querySelector('p'), view.detail);
    }
  }
  /** Keeps the campaign list's position for the next time it opens. */
  private rememberCampaign() {
    if (this.panel !== 'campaign') return;
    this.campaignPanel.rememberScroll(this.modalEl);
  }
  private revealCampaignStage(index: number) {
    if (!this.modalEl.querySelector(`#campaign-stage-${index}`)) {
      this.campaignFilter = 'all';
      const family = NATIVE_CAMPAIGN[index]?.family ?? 'goblin';
      if (this.campaignPanel.inBattleModes || this.campaignPanel.inPractice || (this.campaignPanel.onMap && family !== 'goblin')) {
        this.campaignPanel.switchView(
          this.modalEl, practiceLevelAt(index) ? 'practice' : 'list', () => this.render(),
        );
      } else this.render();
    }
    this.scrollToStage(index, true);
  }
  private scrollToStage(index: number | null, focus: boolean) {
    if (index === null) return;
    const card = this.modalEl.querySelector<HTMLElement>(`#campaign-stage-${index}`);
    const list = this.modalEl.querySelector<HTMLElement>('.campaign-list');
    if (!card || !list) return;
    const pin = list.classList.contains('goblin-route') && card.dataset.campaignFamily === 'goblin';
    if (focus && list.classList.contains('goblin-route'))
      this.campaignPanel.selectPin(this.modalEl, this.model, index, false);
    if (pin) centerRoutePin(list, card);
    else list.scrollTop += card.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
    if (!focus) return;
    const attack =
      (!pin ? card.querySelector<HTMLButtonElement>('[data-action^="attack:"]:enabled') : null) ??
      card.querySelector<HTMLButtonElement>('[data-action^="campaign-scout:"]');
    if (!attack) return;
    // Even a locked destination can be inspected; reveal the exact enabled control.
    const viewport = list.getBoundingClientRect(),
      bounds = attack.getBoundingClientRect();
    if (bounds.bottom > viewport.bottom) list.scrollTop += bounds.bottom - viewport.bottom;
    else if (bounds.top < viewport.top) list.scrollTop += bounds.top - viewport.top;
    attack.focus({ preventScroll: true });
  }
  private modalScrollBody() {
    return (
      this.modalEl.querySelector('.research-grid') ?? this.modalEl.querySelector('.troop-info-scroll') ?? this.modalEl.querySelector('.result-summary') ?? this.modalEl.querySelector('.modal-body')
    );
  }
  private capturePanel(panel: NonNullable<Panel>): PanelReturn {
    const body = this.modalScrollBody();
    return {
      panel,
      path: this.menuPath,
      scroll: [body?.scrollLeft ?? 0, body?.scrollTop ?? 0],
      focus: focusMark(this.actionSource ?? document.activeElement),
      selected: this.model.selected,
      smithHero: panel === 'trader-equipment' ? this.inspectedSmithHero : undefined,
    };
  }
  private restorePanel(previous: PanelReturn) {
    if (previous.smithHero) this.inspectedSmithHero = previous.smithHero;
    this.model.selected =
      previous.selected !== null &&
      this.model.state.buildings.some((building) => building.id === previous.selected)
        ? previous.selected
        : null;
    this.show(previous.panel, previous.path);
    this.modalScrollBody()?.scrollTo(...previous.scroll);
    if (previous.panel === 'blacksmith' && previous.focus?.action?.startsWith('unit-preview:'))
      panels.revealEquipment(this.modalEl, 'detail');
    restoreFocusMark(previous.focus);
    if (previous.panel === 'research') {
      // Rotation can change the number of rows and the scroll axis during review.
      const card = document.activeElement?.closest('.training-card');
      const grid = card?.closest('.research-grid');
      if (card && grid && this.modalEl.contains(grid)) {
        const box = card.getBoundingClientRect();
        const viewport = grid.getBoundingClientRect();
        if (box.left < viewport.left - 1 || box.right > viewport.right + 1 ||
            box.top < viewport.top - 1 || box.bottom > viewport.bottom + 1)
          card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      panels.updateLabPages(this.modalEl);
    }
    if (previous.panel === 'campaign' && previous.focus?.action === 'campaign-snack' &&
        !this.modalEl.querySelector('.attack-snack:not([hidden])'))
      this.modalEl.querySelector<HTMLButtonElement>('.attack-bonus')?.focus({ preventScroll: true });
    if (
      previous.panel === 'achievements' &&
      previous.focus?.action === 'starter' &&
      !this.modalEl.querySelector('[data-action="starter"]')
    )
      this.modalEl
        .querySelector<HTMLElement>('[data-action="achievement-jump:awards"]')
        ?.focus({ preventScroll: true });
    if (
      previous.panel === 'trader' &&
      previous.focus?.action?.startsWith('trader-manage:') &&
      !this.modalEl.querySelector(`[data-action="${previous.focus.action}"]`)
    )
      this.focusTraderDeal(previous.focus.action.slice('trader-manage:'.length));
  }
  private panelBack() {
    if (this.panel === 'trader' && this.dealReview) return this.leaveDealReview();
    const previous = this.menuPath.backFrom(this.panel);
    if (previous && !this.model.battle) this.restorePanel(previous);
  }
  private show(panel: Panel, returning?: MenuPath) {
    if (this.applyingVillage && panel !== 'import-confirm') return;
    if (panel && this.awaitPanels(() => this.show(panel, returning))) return;
    if (this.panel !== panel) this.backupImportTicket++;
    if (panel === 'helpers') this.prospector = new ProspectorView();
    if (panel !== 'change-name') this.nameDialog = undefined;
    if (panel !== 'army-presets') this.recipeEditor = undefined;
    if (this.panel === 'layouts' || panel === 'layouts') {
      this.layoutShareTicket++;
      this.layoutCopy = undefined;
    }
    if (panel === 'surrender') {
      const battle = this.model.battle;
      if (!battle?.started || battle.finished || this.model.replay) return;
      this.surrenderBattle = battle;
    } else if (this.panel === 'surrender') this.surrenderBattle = undefined;
    if (panel === 'starter' && this.panel !== panel && !returning) {
      this.model.acknowledgeStarterHint('launcher');
      this.starterTab = this.model.state.starterHint === 'rewards' ? 'challenges' : 'rewards';
      this.starterReceipt = undefined;
      this.starterRewardJump = 0;
      this.starterTrackOffset = 0;
      this.starterGroupJump = this.model.townhallLevel;
      this.starterView = undefined;
    }
    if (panel === 'achievements' && this.panel !== panel && !returning) {
      this.achievementReceipt = undefined;
      this.bonusReceipt = undefined;
      this.bonusChanged = false;
    }
    if (panel === 'treasury' && this.panel !== panel && !returning && this.menuPath.backFrom(this.panel)?.panel !== 'treasury')
      this.treasuryReceipt = undefined;
    if (panel === 'progression' && this.panel !== panel && !returning) this.progressionJump = 0;
    if (panel === 'research' || panel === 'research-queue') prepareResearchReview();
    if (panel === 'research' && this.panel !== panel && !returning)
      this.researchFilter = { open: false, query: '', family: 'all' };
    if (panel === 'buildings' && this.panel !== panel)
      this.buildingListFilter = { query: '', category: 'All' };
    // A start notice can otherwise cover the very next decision on short screens.
    if (this.toastScope && (panel === 'magic-items' || panel === 'journey' || panel === 'heroes' || panel === 'pets' || panel === 'builders' || panel === 'research-queue' || panel === 'work-potion' || panel === 'layouts' || panel === 'edit-discard' || panel === 'edit-save' || panel === 'edit-collect' || panel === 'object-decision' || panel === 'charge-effect' || panel === 'stop-upgrade' || panel === 'speedup' || panel === 'building-upgrade')) this.toast('');
    if (returning) this.menuPath = returning;
    else if (panel && !this.panel) {
      if (this.toastScope && (panel === 'campaign' || panel === 'battle-log')) this.toast('');
      const body = this.drawerEl.querySelector('.drawer-body');
      this.menuPath = new MenuPath(
        focusMark(this.actionSource ?? document.activeElement),
        this.drawerPanel
          ? { panel: this.drawerPanel, left: body?.scrollLeft ?? 0, top: body?.scrollTop ?? 0 }
          : null,
      );
    } else if (panel !== this.panel) {
      const origin = this.actionSource && this.modalEl.contains(this.actionSource) ? this.panel : null;
      const next = this.menuPath.follow(origin, panel, (from) => this.capturePanel(from));
      if ('panel' in next) return this.restorePanel(next);
      this.menuPath = next;
    }
    if (panel !== 'heroes') this.heroCancelConfirm = null;
    if (panel !== 'blacksmith') this.nativeOrePurchase = null;
    this.rememberCampaign();
    this.shortfallReturn =
      panel === 'shortfall' &&
      this.panel &&
      SHORTFALL_RETURN_PANELS.has(this.panel) &&
      !this.model.battle
        ? this.capturePanel(this.panel)
        : undefined;
    // Capture the displayed terms before the dialog can receive another model tick.
    this.shortfallReview = panel === 'shortfall' ? reviewShortfall(this.model) : null;
    this.displayedOffer = null;
    // Another panel replaces an unanswered gem offer.
    if (panel !== 'shortfall') this.model.shortfall = null;
    // A direct contextual route (including a resource offer) must return to
    // the same selected building or wall group. No placement is in progress
    // when this card supplies the launcher, so cancellation is unnecessary.
    const fromBuildingContext = !!(
      this.actionSource?.closest(
        '.selected-building, .wall-context, .obstacle-context:not(.decoration-context)',
      ) &&
      this.contextEl.contains(this.actionSource) &&
      this.model.selected !== null &&
      !this.model.placement &&
      !this.model.wallMove
    );
    const preserveSelection =
      returning ||
      panel === 'info' ||
      panel === 'stop-upgrade' ||
      panel === 'collector-boost' ||
      panel === 'speedup' ||
      panel === 'guardians' ||
      panel === 'guardian-guide' ||
      (panel === 'roster-info' && this.menuPath.backFrom(panel)?.panel === 'guardians') ||
      this.shortfallReturn?.panel === 'roster-info' ||
      panel === 'building-upgrade' ||
      this.shortfallReturn?.panel === 'building-upgrade' ||
      (panel === 'heroes' && this.actionSource?.id === 'hero-hall-heroes');
    const selected = this.model.selected;
    if (panel !== 'building-upgrade' && this.shortfallReturn?.panel !== 'building-upgrade')
      this.pendingUpgrade = undefined;
    if (panel !== 'collector-boost') this.collectorBoost = undefined;
    if (panel !== 'helper-review') this.helperPrompt = undefined;
    if (panel !== 'work-potion') this.potion = undefined;
    if (panel !== 'trader' && this.dealReview) {
      this.dealReview.dialog.close();
      this.dealReview = undefined;
    }
    if (panel !== 'builders') this.builderWatch = undefined;
    if (panel !== 'magic-items') this.inventoryReview = undefined;
    if (panel === 'magic-items' && this.panel !== panel && !returning) this.magicSelection = undefined;
    if (panel !== 'speedup') this.speedup = undefined;
    if (panel !== 'super-stop') this.stopBoostReview = undefined;
    if (panel !== 'super-boost') this.boostReview = undefined;
    if (panel !== 'stop-upgrade') this.pendingStop = undefined;
    if (panel !== 'object-decision') this.objectReview = undefined;
    this.panel = panel;
    if (panel) {
      this.drawerPanel = null;
      const keepMapSelection =
        (panel === 'buildings' || (panel === 'info' && !!selectedBanner(this.model))) &&
        !this.model.battle &&
        !this.model.placement &&
        !this.model.decorationPlacement &&
        this.model.movingObstacle === null &&
        !this.model.wallMove &&
        !this.model.holdingBuildingForEdit;
      if (panel === 'surrender' || panel === 'practice-restart') {
        // Interrupt a held pointer without clearing the player's current deployment selection.
        this.scene.interruptDeploymentInput();
      } else if (panel !== 'charge-effect' && panel !== 'object-decision' && !fromBuildingContext && !keepMapSelection) {
        this.model.cancel();
        if (preserveSelection) this.model.selected = selected;
      }
    }
    this.render();
    if (!this.model.battle) {
      if (panel === 'layouts') this.onSharedPreviewShown('layout');
      if (panel === 'army-presets') this.revealIncomingArmy();
    }
  }
  private closePanel() {
    if (this.panel === 'trader' && this.dealReview) return this.leaveDealReview();
    if (this.applyingVillage) return;
    if (this.panel === 'change-name') {
      this.nameDialog = undefined;
      if (!this.model.battle && this.menuPath.backFrom(this.panel)) return this.panelBack();
    }
    if (this.panel === 'army-presets' && this.recipeEditor) return this.leaveRecipeEditor();
    if (this.panel === 'magic-items' && this.inventoryReview) return this.leaveInventoryReview();
    this.backupImportTicket++;
    if (this.panel === 'charge-effect') this.model.chargeSelection = null;
    if (this.panel === 'object-decision') this.objectReview = undefined;
    if (this.panel === 'layouts') this.layoutShareTicket++;
    if (this.panel === 'surrender') this.surrenderBattle = undefined;
    if (this.panel === 'practice-restart') this.practiceReview = undefined;
    if (this.panel === 'helper-review' && this.helperPrompt && !this.model.battle) {
      const { origin, review } = this.helperPrompt;
      this.restorePanel(origin);
      if (!this.modalEl.contains(document.activeElement)) this.focusHelperCard(review.kind);
      return;
    }
    if (this.panel === 'speedup' || this.panel === 'work-potion') {
      const origin = this.panel === 'speedup' ? this.speedup?.origin : this.potion?.origin;
      this.speedup = undefined;
      this.potion = undefined;
      if (origin && !this.model.battle) {
        this.restorePanel(origin);
        if (!this.modalEl.contains(document.activeElement))
          this.modalEl.querySelector<HTMLElement>('.close-btn')?.focus({ preventScroll: true });
        return;
      }
    }
    this.pendingStop = undefined;
    this.collectorBoost = undefined;
    const closingBuildings = this.panel === 'buildings';
    this.boostReview = undefined;
    this.stopBoostReview = undefined;
    const closingShortfall = this.panel === 'shortfall';
    const treasureReturn = this.panel === 'treasure' ? this.treasureConfirm : null;
    if (this.panel === 'merge-confirm' && this.pendingMerge) {
      this.cancelMergePreview();
      return;
    }
    if (this.panel === 'recipe-confirm') {
      this.returnToRecipe();
      return;
    }
    if (this.panel === 'import-confirm') {
      this.action('import-cancel');
      return;
    }
    if (this.panel === 'blacksmith') this.nativeOrePurchase = null;
    this.heroCancelConfirm = null;
    this.rememberCampaign();
    if (this.panel === 'shortfall') {
      const previous = this.shortfallReturn;
      this.shortfallReturn = undefined;
      this.shortfallReview = null;
      this.displayedOffer = null;
      this.model.dismissShortfall();
      if (
        previous &&
        !this.model.battle &&
        !this.model.placement &&
        !this.model.decorationPlacement &&
        ((previous.panel !== 'info' && previous.panel !== 'building-upgrade') ||
          this.model.state.buildings.some((building) => building.id === previous.selected))
      ) {
        this.restorePanel(previous);
        if (
          previous.panel === 'heroes' &&
          previous.focus?.action?.startsWith('hero-upgrade:') &&
          !this.modalEl.querySelector(`[data-action="${previous.focus.action}"]:enabled`)
        ) {
          const kind = previous.focus.action.split(':')[1] as HeroKind;
          this.focusHeroCard(kind, `hero-finish:${kind}`);
        }
        if (
          previous.panel === 'pets' &&
          previous.focus?.action?.startsWith('pet-resource-review:') &&
          !this.modalEl.querySelector(`[data-action="${previous.focus.action}"]:enabled`)
        ) {
          const kind = previous.focus.action.split(':')[1] as PetKind;
          this.focusPetCard(
            kind,
            this.model.petProgress.research?.kind === kind ? 'pet-finish' : `pet-research:${kind}`,
          );
        }
        if (previous.panel === 'crafting' && previous.focus?.action?.startsWith('craft-module:')) {
          const [kind, module] = previous.focus.action.slice('craft-module:'.length).split('-');
          if (validCraftedKind(kind))
            this.focusCraftModule(kind, Number(module), previous.focus.action);
        }
        if (
          previous.panel === 'merge-confirm' &&
          (!this.modalEl.contains(document.activeElement) ||
            !this.modalEl.querySelector('[data-action="merge-confirm"]:enabled'))
        )
          this.modalEl
            .querySelector<HTMLElement>('[data-action="merge-cancel"]')
            ?.focus({ preventScroll: true });
        if (
          (previous.panel === 'research' || previous.panel === 'research-review') &&
          previous.focus?.action?.startsWith('research-start:') &&
          !this.modalEl.querySelector(`[data-action="${previous.focus.action}"]:enabled`)
        ) {
          (
            this.modalEl.querySelector<HTMLElement>('[data-action="research-finish"]:enabled') ??
            this.modalEl.querySelector<HTMLElement>('.modal-header [data-action="close"]')
          )?.focus();
        }
        if (previous.panel === 'info' && !this.modalEl.contains(document.activeElement)) {
          (
            this.modalEl.querySelector<HTMLElement>('.info-action-content button:enabled') ??
            this.modalEl.querySelector<HTMLElement>('.modal-header [data-action="close"]')
          )?.focus();
        }
        return;
      }
    }
    if (this.panel === 'treasure') {
      this.treasureConfirm = null;
      this.displayedPack = null;
    }
    if (this.panel === 'practice-cargo') {
      this.cargoRecipeReturn = undefined;
      this.practiceCargo = [];
      this.cargoLogReturn = undefined;
    }
    if (this.panel === 'campaign-scout') {
      this.scoutLogReturn = undefined;
      this.scoutCampaignFocus = null;
      this.scoutFromResult = false;
    }
    if (this.panel === 'cookbook' || this.panel === 'army-presets') {
      this.cookbookFilter = 'all';
      this.cookbookCastleOpen.clear();
      this.cookbookStripScroll.clear();
    }
    this.pendingUpgrade = undefined;
    const { launcher, drawer: previous } = this.menuPath;
    this.menuPath = new MenuPath();
    this.panel = null;
    if (previous && !this.model.battle) this.drawerPanel = previous.panel;
    this.render();
    const body = document.querySelector('.drawer-body');
    if (body && previous) {
      body.scrollLeft = previous.left;
      body.scrollTop = previous.top;
    }
    restoreFocusMark(launcher);
    if (treasureReturn && this.drawerPanel === 'shop') this.focusTreasureReturn(treasureReturn);
    if (
      closingShortfall &&
      (!document.activeElement?.isConnected || document.activeElement === document.body)
    )
      (
        this.drawerEl.querySelector<HTMLElement>('.drawer-head h2') ??
        this.contextEl.querySelector<HTMLElement>('[data-action="info"]') ??
        document.getElementById('game')
      )?.focus({ preventScroll: true });
    if (
      closingBuildings &&
      (!document.activeElement?.isConnected || document.activeElement === document.body)
    )
      document.getElementById('game')?.focus({ preventScroll: true });
  }
  private captureArmyReturn(): HUD['armyReturn'] {
    const source = this.actionSource ?? document.activeElement;
    switch (this.panel) {
      case 'battle-log':
        return { panel: 'battle-log', ...this.captureBattleLogReturn(source) };
      case 'magic-items':
        return { panel: 'magic-items', previous: this.capturePanel(this.panel) };
      case 'campaign':
      case 'campaign-scout':
        this.rememberCampaign();
        return {
          panel: this.panel,
          path: this.menuPath,
          launcher: focusMark(source),
          scoutScroll: this.modalEl.querySelector('.campaign-scout-content')?.scrollTop ?? 0,
          scoutPrimary: !!source?.hasAttribute('data-scout-primary'),
          preparing: !this.model.armyReady,
        };
      default:
        if (this.model.selected !== null && this.actionSource?.closest('.selected-building') &&
            this.contextEl.contains(this.actionSource))
          return { panel: 'building', selected: this.model.selected };
    }
  }
  private showDrawer(drawer: NonNullable<Drawer>, repeatAttack?: RepeatAttack) {
    if (this.drawerPanel === drawer) {
      this.closeDrawer();
      return;
    }
    if (drawer === 'shop') {
      this.shopTabScroll.clear();
      this.buildFilter = defaultBuildFilter;
    }
    this.armyOverviewReturn = undefined;
    this.armyReturn = drawer === 'army' ? this.captureArmyReturn() : undefined;
    // Preparation from a raid or log cannot strand an empty army behind an old search.
    if (drawer === 'army' && !this.model.armyReady &&
        (this.panel === 'campaign' || this.panel === 'campaign-scout' || this.panel === 'battle-log')) {
      const trainable = [...TROOP_ORDER, ...SQUAD_KEYS].filter((kind) => this.model.troopRoom(kind) > 0);
      if (trainable.length && !trainable.some((kind) => this.armyShown(kind, false)))
        this.armyFilter = { query: '', show: 'all', family: 'all' };
    }
    this.repeatAttack = repeatAttack;
    // Opening a dialog over the sheet must preserve its village launcher.
    if (!this.drawerPanel)
      this.drawerLauncher = focusMark(this.actionSource ?? document.activeElement);
    this.drawerPanel = drawer;
    this.menuPath = new MenuPath();
    this.panel = null;
    this.model.cancel();
    this.render();
  }
  private closeDrawer() {
    if (this.repeatPointer !== null) {
      // The touch still ends on the detached control. Suppress the compatibility
      // mouse events it would otherwise send to the newly exposed village canvas.
      this.repeatControl?.addEventListener('touchend', (event) => event.preventDefault(), {
        once: true,
        passive: false,
      });
      this.cancelledActionPointers.add(this.repeatPointer);
      this.pressedActions.delete(this.repeatPointer);
      this.stopRepeat();
    }
    const previous = this.drawerPanel === 'army' ? this.armyReturn : undefined;
    this.armyOverviewReturn = undefined;
    this.armyReturn = undefined;
    this.repeatAttack = undefined;
    this.drawerPanel = null;
    if (
      previous?.panel === 'building' &&
      !this.model.battle &&
      !this.model.placement &&
      this.model.state.buildings.some((b) => b.id === previous.selected)
    ) {
      this.model.selected = previous.selected;
      this.model.changed();
    }
    if (!previous || previous.panel === 'building' || this.model.battle) this.render();
    else if (previous.panel === 'battle-log') this.returnToBattleLog(previous);
    else if (previous.panel === 'magic-items') {
      this.restorePanel(previous.previous);
    } else {
      this.show(previous.panel, previous.path);
      const scout = this.modalEl.querySelector('.campaign-scout-content');
      if (scout) scout.scrollTop = previous.scoutScroll;
      // The empty-army prompt is gone once preparation succeeds. Keep the
      // dialog's initial focus instead of re-opening the drawer on Enter.
      const prepared = previous.panel === 'campaign' && previous.preparing &&
        previous.launcher?.action === 'campaign-army' && this.model.armyReady;
      if (!prepared) restoreFocusMark(previous.launcher);
      if (
        previous.panel === 'campaign-scout' &&
        previous.launcher?.action &&
        /^(scout-prepare|attack):/.test(previous.launcher.action) &&
        (previous.scoutPrimary ||
          !this.modalEl.contains(document.activeElement) ||
          document.activeElement?.matches('.modal-header [data-action="close"]'))
      ) {
        const primary = this.modalEl.querySelector<HTMLElement>('[data-scout-primary]:enabled');
        (
          primary ??
          this.modalEl.querySelector<HTMLElement>('.campaign-scout-actions button:enabled')
        )?.focus({ preventScroll: true });
      }
    }
  }
  private expandedRaids = new WeakSet<RaidRecord>();
  private captureBattleLogReturn(
    source = this.actionSource ?? document.activeElement,
  ): BattleLogReturn {
    return {
      scroll: this.modalEl.querySelector('.battle-log-body')?.scrollTop ?? 0,
      focus: focusMark(source),
      path: this.menuPath,
      recordId: Number(source?.closest<HTMLElement>('[data-raid-id]')?.dataset.raidId) || undefined,
      viewport: [innerWidth, innerHeight],
    };
  }
  private returnToBattleLog(previous: BattleLogReturn) {
    this.show('battle-log', previous.path);
    const log = this.modalEl.querySelector('.battle-log-body');
    if (log) log.scrollTop = previous.scroll;
    restoreFocusMark(previous.focus);
    if (previous.recordId !== undefined && !log?.contains(document.activeElement)) {
      (
        this.modalEl.querySelector<HTMLElement>(`#raid-title-${previous.recordId}`) ??
        this.modalEl.querySelector<HTMLElement>('#battle-log-heading')
      )?.focus({ preventScroll: true });
    }
    const control = document.activeElement;
    if (previous.focus && control instanceof HTMLElement && log?.contains(control)) {
      // Rotation can put the restored control outside the old scroll window.
      const bounds = control.getBoundingClientRect();
      const viewport = log.getBoundingClientRect();
      // A changed viewport can leave the focused action a fractional pixel
      // outside the final clip after the dialog's opening animation.
      const rotated = previous.viewport[0] !== innerWidth || previous.viewport[1] !== innerHeight;
      const edge = rotated ? 8 : 0;
      if (bounds.top < viewport.top + edge) log.scrollTop += bounds.top - viewport.top - Math.max(5, edge);
      else if (bounds.bottom > viewport.bottom - edge) log.scrollTop += bounds.bottom - viewport.bottom + Math.max(5, edge);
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
      else {
        restoreFocusMark(campaignFocus);
        const list = this.modalEl.querySelector<HTMLElement>('.campaign-list'),
          focus = document.activeElement;
        if (campaignFocus?.action && list && !list.contains(focus))
          this.revealCampaignStage(this.scoutedStage);
        else if (list && focus instanceof HTMLElement && list.contains(focus)) {
          const r = focus.getBoundingClientRect(),
            v = list.getBoundingClientRect();
          if (r.top < v.top || r.bottom > v.bottom)
            focus.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
    }
  }
  private focusHeroUpgrade(kind: HeroKind) {
    const next = this.modalEl.querySelector<HTMLElement>(
      `[data-action="hero-upgrade:${kind}"]:enabled`,
    );
    (next ?? this.modalEl.querySelector<HTMLElement>('.modal [data-action="close"]'))?.focus();
  }
  /**
   * Picks a building up out of the shop drawer and follows the pointer onto the
   * map, dropping it where the pointer is released. A tap or release over the drawer
   * keeps the building armed for a later map tap instead.
   */
  private beginDrawerDrag(kind: BuildingKind, event: PointerEvent, storedId?: number) {
    this.cancelDrawerDrag?.();
    // Pressing a tile to drag (or to scroll the sheet) never opens the gem offer.
    if(storedId!==undefined) {
      if(!this.model.pickStored(storedId)) return;
    } else this.model.beginBuild(kind, false);
    if (!this.model.placement) return;
    // The moving sheet must not retarget compatibility mouse events onto the map.
    event.preventDefault();
    const showDrag = () => {
      this.dragging = true;
      if(storedId===undefined) this.drawerEl.classList.add('dragging');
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
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (!this.dragging && dragged && dy > dx) showDrag();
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
        // The browser cancels the tentative pickup when it takes over scrolling.
        cancel(false);
        return;
      }
      dragged ||= movedFromPress(e);
      if(storedId!==undefined) this.cancelledActionPointers.add(pointerId);
      finish();
      if (dragged && this.scene.isMapScreenPoint(e.clientX, e.clientY)) {
        const g = this.scene.gridAtScreen(e.clientX, e.clientY);
        if (this.scene.placeBuilding(Math.floor(g.x), Math.floor(g.y))) {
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
  /**
   * True while the panel module (panels.ts) is still on its way, which it is for the first moments
   * after the village appears. `next` then runs once it arrives.
   */
  private awaitPanels(next: () => void) {
    if (panels) return false;
    loadPanels().then(next, () =>
      this.toast('That screen could not load. Check your connection and try again.'),
    );
    return true;
  }
  private action(a: string) {
    const source = this.actionSource;
    const resume = () => {
      this.actionSource = source;
      try {
        this.action(a);
      } finally {
        this.actionSource = null;
      }
    };
    if (this.awaitPanels(resume)) return;
    const m = this.model;
    if (a === 'spell:recall') {
      const target = recallDeployment(m)?.kind;
      if (this.actionSource && this.actionSource.dataset.returnKind !== target) {
        this.updateLive();
        return;
      }
      if (target) a = `troop:${target}`;
    }
    const [verb, arg] = a.split(':');
    if (m.moveAll && !verb.startsWith('shift-') && !['zoom-in', 'zoom-out', 'recenter', 'center'].includes(verb)) return;
    if (
      this.actionSource?.closest('.result-modal') &&
      (this.resultBattle !== m.battle || !m.battle?.finished || m.replay)
    ) {
      this.render();
      return;
    }
    if (this.actionSource?.closest('.replay-controls') && (!m.replay || this.hudReplay !== m.replay)) {
      this.render();
      return;
    }
    const reviewedCost = this.actionSource?.dataset.searchCost;
    if (reviewedCost !== undefined && !m.checkSearchCost(Number(reviewedCost))) {
      this.render();
      return;
    }
    const logCard = this.actionSource?.closest<HTMLElement>('[data-raid-id]');
    if (logCard) {
      const id = Number(logCard.dataset.raidId);
      const position = m.state.raidLog?.findIndex(record => record.id === id) ?? -1;
      const row = position >= 0 ? battleLogRow(m, m.state.raidLog![position], position) : null;
      const valid = this.panel === 'battle-log' && !m.battle && row &&
        (verb === 'log-stats' ? Number(arg) === id
          : verb === 'replay' || verb === 'replay-export'
            ? row.canReplay && Number(arg) === id
            : row.retry?.enabled && row.retry.action === a);
      if (!valid) {
        this.render();
        return;
      }
    }
    if (verb.startsWith('layout-')) {
      const index = Number(arg);
      if (this.panel !== 'layouts' || m.battle || !Number.isInteger(index) || index < 0 || index > 2) return;
      // A held action belongs to the village and slot it displayed, not a replacement.
      if (this.layoutReviewState !== m.state || this.layoutReviewSlots[index] !== JSON.stringify(m.layouts[index] ?? null)) {
        this.render();
        return;
      }
    }
    const setting = this.actionSource?.closest<HTMLElement>('[data-setting-intent]');
    if (setting) {
      const current = Object.values(this.settingsControlRows()).flat().find(row => row.key === verb);
      const allowed = this.panel === 'settings' || (this.panel === 'deployment-size' && verb === 'two-row-deployment');
      if (!allowed || m.battle || this.settingsRenderedState !== m.state || !current || current.pending || setting.dataset.settingIntent !== String(current.on)) {
        this.render();
        return;
      }
    }
    if (['export', 'export-village', 'import', 'import-undo', 'offline-retry'].includes(verb) &&
      (this.panel !== 'settings' || m.battle || this.settingsRenderedState !== m.state)) return;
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
        panels.revealEquipment(this.modalEl, 'detail');
        break;
      case 'blacksmith-hero':
        this.nativeOrePurchase = null;
        this.inspectedSmithHero = HERO_KINDS.includes(arg as HeroKind) ? (arg as HeroKind) : 'king';
        this.show('blacksmith');
        this.modalEl.querySelector('.equipment-pages')?.scrollTo(0, 0);
        this.modalEl.querySelector('.equipment-inventory')?.scrollTo(0, 0);
        this.modalEl
          .querySelector<HTMLElement>(`[data-action="blacksmith-hero:${this.inspectedSmithHero}"]`)
          ?.focus({ preventScroll: true });
        break;
      case 'trader-equipment-hero':
        if (HERO_KINDS.includes(arg as HeroKind) && m.heroProgress(arg as HeroKind)) {
          this.inspectedSmithHero = arg as HeroKind;
          this.show('trader-equipment');
          this.modalScrollBody()?.scrollTo(0, 0);
          const tab = this.modalEl.querySelector<HTMLElement>(
            `[data-action="trader-equipment-hero:${arg}"]`,
          );
          tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          tab?.focus({ preventScroll: true });
        }
        break;
      case 'native-item':
      case 'native-slot': {
        if (!validItem(arg)) break;
        if (
          this.panel === 'trader-equipment' &&
          (itemHero(arg) !== this.inspectedSmithHero || !m.heroProgress(this.inspectedSmithHero))
        ) { this.render(); break; }
        this.nativeOrePurchase = null;
        this.inspectedSmithHero = itemHero(arg);
        this.inspectedNativeItem = arg;
        this.show('blacksmith');
        panels.revealEquipment(this.modalEl, 'detail');
        break;
      }
      case 'equipment-catalog-back': {
        if (this.panel !== 'blacksmith') break;
        this.nativeOrePurchase = null;
        this.render();
        this.modalEl.querySelector('.equipment-pages')?.scrollTo(0, 0);
        const selected = this.modalEl.querySelector<HTMLElement>(
          `[data-action="native-item:${this.inspectedNativeItem}"]`,
        );
        selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        selected?.focus({ preventScroll: true });
        break;
      }
      case 'native-equip': {
        const [slug, rawSlot] = arg.split(',');
        if (slug === this.inspectedNativeItem && this.assignEquipment(slug, Number(rawSlot)))
          panels.revealEquipment(this.modalEl, 'detail');
        break;
      }
      case 'native-upgrade': {
        const [slug, rawLevel] = arg.split(','),
          level = Number(rawLevel);
        if (!this.canEditEquipment(slug)) break;
        const view = blacksmithView(m, slug);
        if (view.level !== level || !view.canUpgrade) break;
        if (view.gems > 0) {
          this.nativeOrePurchase = { slug, level, gems: view.gems };
          this.render();
          panels.revealEquipment(this.modalEl, 'review');
        } else this.applyEquipmentUpgrade(slug, level);
        break;
      }
      case 'native-ore-buy': {
        const purchase = this.nativeOrePurchase;
        if (!purchase || this.panel !== 'blacksmith' || purchase.slug !== this.inspectedNativeItem || !blacksmithView(m, purchase.slug, purchase).canConfirm) {
          this.render();
          break;
        }
        this.applyEquipmentUpgrade(purchase.slug, purchase.level, purchase.gems);
        break;
      }
      case 'native-ore-cancel': {
        const purchase = this.nativeOrePurchase;
        this.nativeOrePurchase = null;
        this.render();
        const btn = purchase
          ? this.modalEl.querySelector<HTMLElement>(
              `[data-action="native-upgrade:${purchase.slug},${purchase.level}"]:enabled`,
            )
          : null;
        if (btn) {
          btn.scrollIntoView({ block: 'nearest' });
          btn.focus({ preventScroll: true });
        } else panels.revealEquipment(this.modalEl, 'detail');
        break;
      }
      case 'epic-buy': {
        if (this.panel === 'trader-equipment') {
          // A detached/old catalogue action must not buy an item for a hero no longer shown.
          if (
            !validItem(arg) ||
            itemRarity(arg) !== 'EPIC' ||
            itemHero(arg) !== this.inspectedSmithHero ||
            !m.heroProgress(this.inspectedSmithHero)
          ) {
            m.notify('This equipment catalogue changed. Review the current hero.');
            this.render();
            break;
          }
          m.buyEpicItem(arg);
          this.render();
          this.focusEpicCard(arg);
        } else if (this.canEditEquipment(arg) && m.buyEpicItem(arg)) {
          this.showEquipmentReceipt('Unlocked', EPIC_ITEM_GEMS);
        }
        break;
      }
      case 'close':
        this.closePanel();
        break;
      case 'panel-back':
        this.panelBack();
        break;
      case 'treasure-pack': {
        const [resource, share] = arg.split(',');
        const pack = TREASURE_PACKS.find(
          (p) => p.resource === resource && p.share === Number(share),
        );
        if (!pack || m.battle) break;
        this.treasureConfirm = reviewTreasure(m, pack.resource, pack.share);
        this.show('treasure');
        break;
      }
      case 'treasure-review': {
        const p = this.treasureConfirm;
        if (this.panel !== 'treasure' || !p) break;
        const view = treasureReviewView(m, p);
        const candidate = this.displayedPack;
        if (
          view.canReview &&
          candidate?.canReview &&
          candidate.reviewed === p.reviewed &&
          candidate.fillInstead === view.fillInstead &&
          candidate.quote.amount === view.quote.amount &&
          candidate.quote.gems === view.quote.gems
        ) this.treasureConfirm = reviewTreasure(m, p.resource, p.share);
        this.patchTreasure();
        this.focusTreasureReview();
        break;
      }
      case 'treasure-buy': {
        const p = this.treasureConfirm;
        if (this.panel !== 'treasure' || !p) break;
        if (m.buyResourcePack(p.resource, p.share, p.reviewed)) {
          this.audio.effect(
            p.resource === 'gold'
              ? 'Collect Gold'
              : p.resource === 'dark'
                ? 'Collect Dark Elixir'
                : 'Collect Elixir',
            'collect',
          );
          this.closePanel();
        } else {
          // A blocked or changed quote stays open; a fresh review is required before purchase.
          this.render();
          this.focusTreasureReview();
        }
        break;
      }
      case 'gem-details':
        if (
          this.panel === 'shortfall' ||
          this.panel === 'treasure' ||
          this.panel === 'speedup' ||
          this.dealReview
        )
          toggleGemDetails(this.modalEl);
        break;
      case 'shortfall-review': {
        const reviewed = this.shortfallReview;
        if (this.panel !== 'shortfall' || !reviewed) break;
        const view = shortfallReviewView(m, reviewed);
        const candidate = this.displayedOffer;
        if (
          view?.canReview &&
          candidate?.canReview &&
          candidate.request === m.shortfall &&
          candidate.offer.missing === view.offer.missing &&
          candidate.offer.gems === view.offer.gems
        )
          this.shortfallReview = reviewShortfall(m);
        this.patchShortfall();
        this.focusShortfallAction();
        break;
      }
      case 'shortfall-return':
        if (this.panel === 'shortfall') this.closePanel();
        break;
      case 'shortfall-buy': {
        const reviewed = this.shortfallReview;
        if (this.panel !== 'shortfall' || !reviewed) break;
        const mergeReview = this.shortfallReturn?.panel === 'merge-confirm' && this.pendingMerge;
        const view = shortfallReviewView(m, reviewed);
        const bought = m.buyShortfall(reviewed);
        if (bought && this.shortfallReturn?.panel === 'research-review' && m.state.research)
          this.toast('');
        if (bought && this.shortfallReturn?.panel === 'building-upgrade') {
          this.finishUpgradeReview();
          break;
        }
        if (bought && mergeReview) {
          this.finishMergeReview();
          break;
        }
        if (!bought && view && !view.issue && m.shortfall) {
          // A stale quote or wallet change must not make an unreviewed payment.
          this.patchShortfall();
          this.focusShortfallAction();
          break;
        }
        this.closePanel();
        // A funded building or decoration is in hand; leave the map clear to place it.
        if (bought && (m.placement || m.decorationPlacement)) {
          this.drawerPanel = null;
          this.render();
          document.getElementById('game')?.focus({ preventScroll: true });
        }
        if (bought) this.audio.play('build');
        break;
      }
      case 'wall-move':
        if (m.beginWallMove()) {
          this.toast('');
          if (this.scene.keyCursor) this.scene.toggleKeyCursor(true);
          this.render();
          (this.scene.keyCursor
            ? document.getElementById('game')
            : this.contextEl.querySelector<HTMLElement>('.wall-move-toolbar')
          )?.focus({ preventScroll: true });
        }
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
      case 'merge-details':
        if (!m.battle && isMergedKind(arg as BuildingKind)) {
          this.inspectedMerge = arg as MergedKind;
          this.show('merge-details');
        }
        break;
      case 'merge': {
        const [kind, id] = arg.split('.');
        if (m.battle || !isMergedKind(kind as BuildingKind)) break;
        const result = kind as MergedKind;
        const anchor = Number(id);
        const review = createMergeReview(m, result, anchor);
        if (!review) break;
        this.pendingMerge = review;
        this.show('merge-confirm');
        break;
      }
      case 'merge-cancel':
        if (this.panel === 'merge-confirm') this.cancelMergePreview();
        break;
      case 'merge-confirm': {
        const pending = this.pendingMerge;
        if (this.panel !== 'merge-confirm' || !pending) break;
        if (mergeReviewView(m, pending).issue) { this.render(); break; }
        if (m.merge(pending.result, pending.anchor, pending.inputs)) this.finishMergeReview();
        else if (this.panel === 'merge-confirm') this.render();
        break;
      }
      case 'guardians':
        if (!this.panel && !m.battle && m.guardianHome && m.guardianHome.id === m.selected)
          this.show('guardians');
        break;
      case 'guardian-guide':
        if (this.panel === 'guardians') this.show('guardian-guide');
        break;
      case 'guardian-continue':
        if (this.panel === 'guardian-guide') this.panelBack();
        break;
      case 'guardian-next': {
        const home = m.guardianHome;
        if (!home || home.id !== m.selected) break;
        const current = home.guardian ?? 'longshot';
        const training = trainingGuardian(home);
        const index = GUARDIAN_KINDS.indexOf(current);
        for (let offset = 1; offset < GUARDIAN_KINDS.length; offset++) {
          const next = GUARDIAN_KINDS[(index + offset) % GUARDIAN_KINDS.length];
          if (next !== training) {
            m.selectGuardian(next);
            break;
          }
        }
        break;
      }
      case 'super-trial': {
        const kind = this.inspectedTroop;
        if (m.battle || this.panel !== 'troop-info' || !kind || arg !== kind) break;
        const origin = this.capturePanel(this.panel);
        if (!m.startSuperTrial(kind)) break;
        this.previewReturn = origin;
        this.panel = null;
        this.render();
        this.hudEl.querySelector<HTMLElement>('#battle-exit')?.focus({ preventScroll: true });
        break;
      }
      case 'unit-preview': {
        if (m.battle || !this.panel) break;
        const origin = this.capturePanel(this.panel);
        let preview: ReturnType<typeof unitPreview>;
        if (this.panel === 'blacksmith') {
          if (!this.canEditEquipment(arg)) break;
          preview = panels.equipmentPreview(arg, m.gear.levels[arg] ?? 1);
        } else if (this.panel === 'info') {
          const tower = m.state.buildings.find(b => b.id === m.selected);
          if (arg !== 'spikytower' || tower?.kind !== arg) break;
          preview = panels.spikyTowerPreview(tower.level);
        } else if (this.panel === 'squad-info') {
          if (arg !== this.inspectedSquad) break;
          preview = panels.unitPreview(this.inspectedSquad, m.squadLevel(this.inspectedSquad), k => m.armyLevel(k));
        } else {
          const kind = this.panel === 'troop-info' ? this.inspectedTroop
            : this.panel === 'spell-info' ? this.inspectedSpell
            : this.panel === 'roster-info' ? this.inspectedRoster : null;
          if (!kind || arg !== kind) break;
          const level = isGuardianKind(kind) ? guardianView(m, kind).level
            : validHero(kind) ? heroDisplaySetup(m, kind).level
            : validPet(kind) ? petHouseView(m, kind).level ?? 1
            : isSpellKind(kind) ? m.armySpellLevel(kind) : m.armyLevel(kind);
          preview = panels.unitPreview(kind, level);
        }
        if (!preview || !m.openReplay(preview.data, null, preview.context)) {
          this.toast('This preview is unavailable.');
          break;
        }
        this.previewReturn = origin;
        this.panel = null;
        this.render();
        this.hudEl.querySelector<HTMLElement>('[data-action="replay-exit"]')?.focus({ preventScroll: true });
        break;
      }
      case 'guardian-upgrade': {
        if (this.panel !== 'roster-info' || this.menuPath.backFrom(this.panel)?.panel !== 'guardians' ||
            m.selected !== m.guardianHome?.id || this.inspectedRoster !== arg || !isGuardianKind(arg)) break;
        const offer = guardianOffer(m, arg);
        if (!offer || offer.issue || offer.action !== a) break;
        if (m.upgradeGuardian(arg)) {
          this.audio.play('build');
          this.panelBack();
        }
        break;
      }
      case 'supercharge': {
        const b = m.state.buildings.find((v) => v.id === Number(arg));
        if (!b || b.id !== m.selected || this.panel || m.editing) break;
        const review = reviewSupercharge(m, b);
        if (review) {
          this.pendingUpgrade = review;
          this.show('building-upgrade');
        }
        break;
      }
      case 'gear-up':
        if (m.gearUp(Number(arg))) this.audio.play('build');
        break;
      case 'spelltower-mode':
        this.model.cycleSpellTowerMode();
        this.audio.playModeToggle();
        break;
      case 'gear-mode':
        if (arg === 'fast' || arg === 'long') {
          if (m.toggleGearMode(arg)) this.audio.playModeToggle();
        } else if (!arg && m.toggleGearMode()) this.audio.playModeToggle();
        break;
      case 'wall-rotate':
        m.rotateWallMove();
        break;
      case 'wall-place':
        if (m.confirmWallMove()) {
          this.audio.play('build');
          this.render();
          (this.scene.keyCursor
            ? document.getElementById('game')
            : this.contextEl.querySelector<HTMLElement>('[data-action="wall-move"]')
          )?.focus({ preventScroll: true });
        }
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
      case 'wall-info-elixir':
        m.upgradeWalls([Number(arg)], verb === 'wall-info-elixir' ? 'elixir' : 'gold');
        break;
      case 'wall-upgrade':
        m.upgradeWalls(
          m.selectedWalls.map((b) => b.id),
          arg as 'gold' | 'elixir',
        );
        break;
      case 'obstacle-stash':
      case 'decoration-stash':
      case 'obstacle-shovel':
      case 'obstacle-remove': {
        if (this.panel) break;
        const id = Number(arg);
        if (verb === 'obstacle-remove' && m.selectedObstacle?.id === id && !m.selectedObstacle.movable) {
          this.clearObstacle(id);
          break;
        }
        const action = verb === 'obstacle-stash' ? 'store' : verb === 'decoration-stash' ? 'stash' : verb === 'obstacle-shovel' ? 'shovel' : 'remove';
        this.objectReview = reviewObject(m, action, id);
        if (this.objectReview) this.show('object-decision');
        break;
      }
      case 'object-confirm': {
        const review = this.objectReview;
        if (this.panel !== 'object-decision' || !review || arg !== `${review.action},${review.target.id}`) break;
        if (!currentObject(m, review)) {
          this.closePanel();
          break;
        }
        const id = review.target.id;
        this.closePanel();
        if (review.action === 'hammer') m.useHammer('hammer-of-building', { building: id });
        else if (review.action === 'remove') this.clearObstacle(id);
        else if ((review.action === 'stash' && m.stashDecoration(id)) ||
                 (review.action === 'store' && m.stashObstacle(id))) {
          this.render();
          const next = review.action === 'store'
            ? (m.editing ? '[data-action="layouts"]' : '[data-action="edit"]')
            : (m.editing ? '[data-action="edit-done"]' : '.shop-btn');
          this.hudEl.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
        } else if (review.action === 'shovel' && m.shovelObstacle(id)) {
          this.render();
          this.contextEl.querySelector<HTMLElement>(`[data-action="obstacle-move:${id}"]`)?.focus({ preventScroll: true });
        }
        break;
      }
      case 'obstacle-move':
        m.moveObstacle(Number(arg));
        break;
      case 'obstacle-cancel':
        if (m.cancelObstacleRemoval(Number(arg))) {
          this.render();
          this.contextEl
            .querySelector<HTMLElement>(`[data-action="obstacle-remove:${Number(arg)}"]`)
            ?.focus({ preventScroll: true });
        }
        break;
      case 'obstacle-finish':
        if (!this.panel) this.showSpeedup(reviewObstacleSpeedup(m, Number(arg)));
        break;
      case 'close-drawer':
        this.closeDrawer();
        break;
      case 'heroes':
        this.show('heroes');
        if (HERO_KINDS.includes(arg as HeroKind)) this.jumpToHero(arg as HeroKind);
        break;
      case 'hero-jump':
        if (this.panel === 'heroes')
          this.jumpToHero(HERO_KINDS.includes(arg as HeroKind) ? arg as HeroKind : this.heroHallJump);
        break;
      case 'hall-swap':
        if (this.panel === 'heroes' && HERO_KINDS.includes(arg as HeroKind)) {
          this.heroHallJump = arg as HeroKind;
          this.actionSource?.focus({ preventScroll: true });
          panels.showHeroSwap(this.modalEl, m, this.heroHallJump);
        }
        break;
      case 'hall-home':
        if (this.panel === 'heroes') panels.returnToHeroTile(this.modalEl, this.heroHallJump);
        break;
      case 'hall-scroll':
        if (this.panel === 'heroes') panels.scrollHeroes(this.modalEl, arg === 'right');
        break;
      case 'hall-defence-close':
      case 'hall-defence':
        if (this.panel === 'heroes') panels.toggleHallDefence(this.modalEl, m);
        break;
      case 'banner-info':
        if (m.selectedDecoration?.id === Number(arg) && selectedBanner(m)) this.show('info');
        break;
      case 'banner-remove': {
        const post = m.selectedDecoration;
        if (post?.id === Number(arg) && PLACED_OBJECTS[post.kind].defender) m.stashDecoration(post.id);
        break;
      }
      case 'banner-assign': {
        const post = m.selectedDecoration;
        if (m.editing || post?.id !== Number(arg) || !PLACED_OBJECTS[post.kind].defender) break;
        this.show('heroes');
        panels.toggleHallDefence(this.modalEl, m, post.id);
        break;
      }
      case 'banner-pick': {
        const [target, id] = arg.split(',');
        const kind = target as HeroKind;
        if (this.panel !== 'heroes' || !HERO_KINDS.includes(kind) || !m.bannerSlots) break;
        if (id) {
          if (m.reassignBanner(Number(id), kind)) {
            if (this.modalEl.querySelector('#hall-defence:not([hidden])'))
              panels.toggleHallDefence(this.modalEl, m);
            this.render();
            panels.returnToHeroTile(this.modalEl, kind);
          }
          break;
        }
        const post = m.heroBanners.find(d => d.kind === bannerKey(kind));
        if (!post && !m.canAssignBanner(kind)) {
          panels.toggleHallDefence(this.modalEl, m, kind);
          break;
        }
        this.closePanel();
        if (post) m.moveDecoration(post.id);
        else m.beginDecoration(bannerKey(kind));
        this.render();
        break;
      }
      case 'hall-return':
      case 'hall-review':
      case 'hall-cancel': {
        const kind = arg as HeroKind;
        if (this.panel !== 'heroes' || !HERO_KINDS.includes(kind)) break;
        this.heroHallJump = kind;
        if (verb === 'hall-review' && m.heroProgress(kind)?.upgradeEnd) {
          this.showSpeedup(reviewHeroSpeedup(m, kind));
          break;
        }
        if (verb === 'hall-return') panels.returnToHeroTile(this.modalEl, kind);
        else if (verb === 'hall-cancel') this.action(`hero-cancel-request:${kind}`);
        else {
          const section = this.modalEl.querySelector<HTMLElement>(`[data-hero="${kind}"] .hero-hall-upgrade`);
          section?.scrollIntoView({ block: 'center' });
          section?.focus({ preventScroll: true });
        }
        break;
      }
      case 'hero-builder-job': {
        if (m.battle || !(HERO_KINDS as readonly string[]).includes(arg)) break;
        this.show('heroes');
        const finish = this.modalEl.querySelector<HTMLElement>(
          `[data-action="hero-finish:${arg}"]`,
        );
        this.heroHallJump = arg as HeroKind;
        const jump = this.modalEl.querySelector<HTMLSelectElement>('#hero-hall-jump');
        if (jump) jump.value = arg;
        if (finish && !(finish as HTMLButtonElement).disabled) {
          finish.scrollIntoView({ block: 'center' });
          finish.focus({ preventScroll: true });
        } else this.jumpToHero(arg as HeroKind);
        break;
      }
      case 'journey':
        this.show('journey');
        break;
      case 'inventory':
      case 'magic-items':
        this.show('magic-items');
        break;
      case 'treasury-tab':
        if ((this.panel === 'treasury' || this.panel === 'magic-items') && !this.inventoryReview &&
            (arg === 'treasury' || arg === 'magic-items') && arg !== this.panel) {
          this.show(arg);
          this.modalEl.querySelector<HTMLElement>('.treasury-tab[aria-current]')?.focus({ preventScroll: true });
        }
        break;
      case 'castle-mode':
        if (!this.panel && m.selected === m.clanCastle?.id &&
            (arg === 'guard' || arg === 'sleep') && m.setCastleDefense(arg)) {
          m.notify(arg === 'sleep' ? 'Practice defenders will stay inside.' :
            m.state.practiceDefense?.troops.length ? 'Practice defenders on guard.' :
              'Choose practice defenders in Clan Castle Info.');
          this.render();
          this.contextEl.querySelector<HTMLElement>('[data-action^="castle-mode:"]')?.focus({ preventScroll: true });
        }
        break;
      case 'castle-add':
      case 'castle-remove':
        if (this.panel === 'info' && m.selected === m.clanCastle?.id &&
            m.setCastleDefense(verb === 'castle-add' ? 'add' : 'remove', arg)) {
          this.render();
          const other = verb === 'castle-add' ? 'castle-remove' : 'castle-add';
          (this.modalEl.querySelector<HTMLElement>(`[data-action="${a}"]:enabled`) ??
           this.modalEl.querySelector<HTMLElement>(`[data-action="${other}:${arg}"]`))?.focus({ preventScroll: true });
        }
        break;
      case 'treasury':
        this.show('treasury');
        break;
      case 'starter-pass':
        if (m.starterActive && !m.battle && !m.editing) this.show('starter');
        break;
      case 'starter':
        this.show('starter');
        break;
      case 'treasury-details':
      case 'treasury-collect': {
        if (this.panel !== 'treasury') break;
        const moved = verb === 'treasury-collect' && m.collectTreasury();
        if (moved) {
          this.treasuryReceipt = { moved, remaining: { ...m.treasury } };
          this.render();
        }
        const heading = this.modalEl.querySelector<HTMLElement>(
          moved ? '#treasury-receipt-heading' : '[data-treasury-summary-heading]',
        );
        heading?.scrollIntoView({ block: 'start' });
        heading?.focus({ preventScroll: true });
        break;
      }
      case 'treasury-storage':
        if (this.panel === 'treasury') {
          this.openBuildingList();
          this.buildingListFilter.query = 'Storage';
          this.patchBuildingListFilter(true);
        }
        break;
      case 'campaign-snack':
        if (this.panel === 'campaign' && m.starBonusUnlocked &&
            m.magicItemCount('star-snack') && !m.snackActive('star-snack')) {
          this.show('magic-items');
          this.focusMagicCard('star-snack');
        }
        break;
      case 'campaign-bonus':
      case 'treasury-bonus':
        if (this.panel !== (verb === 'campaign-bonus' ? 'campaign' : 'treasury')) break;
        if (this.panel === 'campaign' && !m.starBonusReady) {
          this.show(m.starBonusUnlocked ? 'bonus-info' : 'castle-repair');
        } else {
          this.show('achievements');
          const card = this.modalEl.querySelector<HTMLElement>('.star-bonus');
          card?.scrollIntoView({ block: 'start' });
          const target =
            card?.querySelector<HTMLElement>('[data-action="star-bonus"]:enabled') ||
            card?.querySelector<HTMLElement>('.star-bonus-head');
          if (target && !target.matches('button')) target.tabIndex = -1;
          target?.focus({ preventScroll: true });
        }
        break;
      case 'trader':
        this.show('trader');
        break;
      case 'trader-equipment':
        this.show('trader-equipment');
        break;
      case 'trader-buy': {
        if (this.panel !== 'trader' || this.dealReview) break;
        const root = this.actionSource?.closest<HTMLElement>('[data-panel="trader"]');
        if (!root || !this.modalEl.contains(root)) break;
        const week = Number(this.actionSource?.dataset.dealWeek);
        const deal = m.traderDeals.find((d) => d.id === arg);
        if (deal?.gems) {
          const quote = panels.paidDealReview(m, arg, week);
          if (quote) {
            const dialog = panels.openTraderReview(root, quote, this.traderArt(quote), () =>
              this.leaveDealReview(),
            );
            this.dealReview = { quote, dialog };
          } else {
            this.render();
            this.focusTraderDeal(arg);
          }
          break;
        }
        m.buyDeal(arg, week);
        this.render();
        if (this.panel === 'trader') this.focusTraderDeal(arg);
        break;
      }
      case 'trader-cancel':
      case 'trader-confirm': {
        if (this.panel === 'trader' && this.dealReview)
          this.leaveDealReview(this.actionSource?.dataset.action === 'trader-confirm');
        break;
      }
      case 'trader-manage': {
        if (this.panel !== 'trader') break;
        const deal = m.traderDeals.find((d) => d.id === arg);
        if (
          !deal ||
          (this.actionSource?.dataset.dealWeek &&
            Number(this.actionSource.dataset.dealWeek) !== traderWeek(m.clock))
        ) { this.render(); break; }
        if ('item' in deal.good) {
          this.show('magic-items');
          this.focusMagicCard(deal.good.item);
        } else this.show('blacksmith');
        break;
      }
      case 'starter-tab': {
        if (
          this.panel !== 'starter' ||
          !m.starterActive ||
          (arg !== 'rewards' && arg !== 'challenges')
        )
          break;
        if (this.starterTab === arg) break;
        if (arg === 'challenges')
          this.starterTrackOffset = this.modalEl.querySelector('.starter-track')?.scrollLeft ?? 0;
        this.starterTab = arg;
        if (arg === 'rewards' && m.state.starterHint === 'rewards') {
          m.acknowledgeStarterHint('rewards');
          this.render();
        } else selectStarterTab(this.modalEl, arg);
        this.modalScrollBody()?.scrollTo(0, 0);
        if (arg === 'rewards') {
          this.modalEl.querySelector('.starter-track')?.scrollTo(this.starterTrackOffset, 0);
          updateStarterArrows(this.modalEl);
        }
        this.modalEl
          .querySelector<HTMLElement>(`#starter-tab-${arg}`)
          ?.focus({ preventScroll: true });
        break;
      }
      case 'starter-move': {
        if (this.panel !== 'starter' || (arg !== 'left' && arg !== 'right')) break;
        const index = updateStarterArrows(this.modalEl, arg);
        if (index !== undefined) this.focusStarterTier(index);
        break;
      }
      case 'starter-next-ready': {
        if (this.panel !== 'starter') break;
        const next = starterPassView(m).tiers.find((t) => t.status === 'ready');
        if (next) this.focusStarterTier(next.index);
        break;
      }
      case 'starter-claim': {
        if (this.panel !== 'starter' || this.starterTab !== 'rewards') break;
        const index = Number(arg),
          row = this.starterView?.tiers[index];
        if (row?.status === 'ready' && m.claimStarterTier(index, row.grant)) this.starterReceipt = row.grant;
        this.render();
        if (m.starterActive) this.focusStarterTier(index);
        break;
      }
      case 'collector-boost-single':
      case 'collector-boost-all': {
        if (this.panel || m.selected !== Number(arg)) break;
        const b = m.state.buildings.find(v => v.id === m.selected);
        if (!b) break;
        const review = reviewCollectorBoost(m, b, verb === 'collector-boost-all');
        if (!review) break;
        this.collectorBoost = review;
        this.show('collector-boost');
        break;
      }
      case 'confirm-collector-boost': {
        const review = this.collectorBoost;
        if (this.panel !== 'collector-boost' || !review) break;
        if (m.selected === review.source.id && purchaseCollectorBoost(m, review)) {
          this.closePanel();
          this.contextEl.querySelector<HTMLElement>('[data-context-collect]')?.focus({ preventScroll: true });
        } else updateCollectorBoost(this.modalEl, m, review);
        break;
      }
      case 'work-potion': {
        const building = !this.panel && arg === 'builders'
          ? this.itemLauncher(boostItem('builders'))
          : undefined;
        if (!building && (!this.panel || !this.actionSource?.matches('[data-work-boost]'))) break;
        const review = reviewPotion(m, arg as WorkBoost);
        if (!review) break;
        review.building = building;
        this.potion = { review, origin: this.panel ? this.capturePanel(this.panel) : undefined };
        this.show('work-potion');
        break;
      }
      case 'confirm-work-potion': {
        if (this.panel !== 'work-potion' || !this.potion) break;
        const { review } = this.potion;
        if (potionCurrent(m, review) && m.usePotion(boostItem(review.boost))) {
          this.toast('');
          this.closePanel();
        } else updatePotionDialog(this.modalEl, m, review);
        break;
      }
      case 'snack-use':
        if (this.panel === 'magic-items' && !this.inventoryReview &&
          this.modalEl.querySelector<HTMLElement>('.inventory-card')?.dataset.item === arg &&
          m.useSnack(arg)) this.focusMagicCard(arg);
        break;
      case 'morsel-review':
      case 'morsel-cancel':
        if (this.panel === 'magic-items' || this.panel === 'journey')
          reviewMorsel(this.modalEl, m, verb === 'morsel-review');
        break;
      case 'morsel-use':
        if (this.modalEl.querySelector('[data-morsel] [data-action="morsel-use"]') && m.useMorsel()) {
          this.render();
          if (this.panel === 'magic-items') this.focusMagicCard(MORSEL);
          else this.modalEl.querySelector<HTMLElement>('#journey-items-heading')?.focus();
        }
        break;
      case 'item-view':
        if (this.panel === 'magic-items' && !this.inventoryReview && validMagicItem(arg))
          this.focusMagicCard(arg);
        break;
      case 'item-sell':
      case 'item-rune':
      case 'item-potion':
        this.reviewInventory(arg, a);
        break;
      case 'item-cancel':
        this.leaveInventoryReview();
        break;
      case 'item-confirm':
        if (this.panel === 'magic-items' && this.inventoryReview &&
          this.modalEl.querySelector('.inventory-confirm:enabled')) {
          const used = panels.useReviewedItem(m, this.inventoryReview);
          if (used) this.leaveInventoryReview();
          else panels.updateInventoryPrompt(this.modalEl, m, this.inventoryReview);
        }
        break;
      case 'item-route': {
        if (this.panel !== 'magic-items') break;
        if (arg === 'wall') {
          this.openBuildingList();
          this.buildingListFilter.query = 'Wall';
          this.patchBuildingListFilter(true);
        } else if (arg === 'spells') {
          this.show('research');
          this.researchFilter = { open: true, query: '', family: 'spells' };
          this.render();
        } else if (arg === 'super') {
          this.armyFilter = { query: '', show: 'all', family: 'super' };
          this.showDrawer('army');
        }
        break;
      }
      case 'item-obstacle': {
        if (this.panel !== 'magic-items' || m.battle) break;
        const obstacle = m.obstacles.find(
          (o) => o.id === Number(arg) && !o.movable && !o.removeEnd,
        );
        if (!obstacle) { this.render(); break; }
        this.panel = null;
        this.menuPath = new MenuPath();
        m.cancel();
        m.selected = -obstacle.id;
        this.scene.focusObstacle(obstacle.id, true);
        m.changed();
        this.render();
        this.contextEl
          .querySelector<HTMLElement>(`[data-action="obstacle-shovel:${obstacle.id}"]`)
          ?.focus({ preventScroll: true });
        break;
      }
      case 'book-building':
      case 'book-research':
      case 'book-hero':
      case 'book-pet': {
        const target =
          verb === 'book-building'
            ? { building: Number(arg) }
            : verb === 'book-research'
              ? { research: true as const }
              : verb === 'book-pet'
                ? { pet: true as const }
                : { hero: arg as HeroKind };
        const pet = verb === 'book-pet' ? m.petProgress.research?.kind : undefined;
        const petSource = this.actionSource?.closest<HTMLElement>('[data-pet]')?.dataset.pet;
        if (pet && this.panel === 'pets' && petSource && petSource !== pet) break;
        if (this.panel === 'magic-items') {
          const source = this.actionSource;
          const kind = source?.closest<HTMLElement>('[data-item]')?.dataset.item;
          if (kind) this.reviewInventory(kind, a, source?.dataset.itemBookKey);
          break;
        }
        const book = m.booksFor(target)[0];
        const displayed = this.actionSource?.dataset.buildingItem;
        if (displayed && (displayed !== book || m.selected !== Number(arg))) break;
        const used = book && m.useBook(book, target);
        this.render();
        if (used && verb === 'book-hero' && this.panel === 'heroes')
          this.focusHeroCard(arg as HeroKind, `hero-upgrade:${arg}`);
        if (used && pet && this.panel === 'pets') this.focusPetCard(pet, `pet-research:${pet}`);
        break;
      }
      case 'hammer-building': {
        const id = Number(arg);
        if (this.panel || m.selected !== id) break;
        this.objectReview = reviewObject(m, 'hammer', id);
        if (this.objectReview) this.show('object-decision');
        else m.useHammer('hammer-of-building', { building: id });
        break;
      }
      case 'hammer-research':
        m.useHammer(isSpellKind(arg) ? 'hammer-of-spells' : 'hammer-of-fighting', {
          research: arg as LabKind,
        });
        this.render();
        break;
      case 'hammer-hero': {
        const used = m.useHammer('hammer-of-heroes', { hero: arg as HeroKind });
        this.render();
        if (used && this.panel === 'heroes')
          this.focusHeroCard(arg as HeroKind, `hero-upgrade:${arg}`);
        break;
      }
      case 'hammer-pet': {
        const used = m.useHammer('hammer-of-heroes', { pet: arg as PetKind });
        this.render();
        if (used && this.panel === 'pets' && validPet(arg))
          this.focusPetCard(arg, `pet-research:${arg}`);
        break;
      }
      case 'wall-ring':
        m.useWallRing(Number(arg));
        break;
      case 'wall-ring-group':
        m.useWallRings(m.selectedWalls.map((wall) => wall.id));
        break;
      case 'crafting':
        this.craftingStation = Number(arg);
        this.show('crafting');
        break;
      case 'helpers': {
        const role = arg || 'builder';
        if (role !== 'prospector' && !HELPER_KINDS.includes(role as HelperKind)) break;
        this.show('helpers');
        if (this.panel === 'helpers') this.focusHelperCard(role as HelperKind | 'prospector');
        break;
      }
      case 'helper-buy': {
        const kind = arg as HelperKind;
        if (HELPER_KINDS.includes(kind) && m.buyHelper(kind)) {
          this.audio.play('build');
          this.render();
          this.focusHelperCard(kind, `helper-buy:${kind}`);
        }
        break;
      }
      case 'helper-repeat':
        if (HELPER_KINDS.includes(arg as HelperKind)) {
          const kind = arg as HelperKind;
          this.helperRepeat[kind] = !this.helperRepeat[kind];
          this.render();
          this.focusHelperCard(kind, `helper-repeat:${kind}`);
        }
        break;
      case 'alchemy-from':
      case 'alchemy-to':
        if (CONVERT_RESOURCES.includes(arg as ConvertResource)) {
          const r = arg as ConvertResource;
          if (verb === 'alchemy-from' && this.alchemyFrom !== r) {
            this.alchemyFrom = r;
            this.alchemyAmount = null;
            if (this.alchemyTo === r) this.alchemyTo = CONVERT_RESOURCES.find((v) => v !== r)!;
          } else if (verb === 'alchemy-to' && r !== this.alchemyFrom) this.alchemyTo = r;
          this.render();
          this.focusHelperCard('alchemist', a);
        }
        break;
      case 'alchemy-convert':
        this.reviewHelper(
          panels.reviewConversion(m, this.alchemyFrom, this.alchemyTo, this.alchemyAmount),
        );
        break;
      case 'helper-stop': {
        const kind = arg as HelperKind;
        if (HELPER_KINDS.includes(kind)) this.reviewHelper(panels.reviewStop(m, kind));
        break;
      }
      case 'helper-assign': {
        const kind = arg.slice(0, arg.indexOf('.')) as HelperKind;
        const id = arg.slice(arg.indexOf('.') + 1);
        if (!HELPER_KINDS.includes(kind)) break;
        const job = m.helperJobs(kind).find((j) => helperJobId(j.target) === id);
        if (job) this.reviewHelper(panels.reviewAssignment(m, kind, job, this.helperRepeat[kind]));
        break;
      }
      case 'helper-review-repeat': {
        const review = this.helperPrompt?.review;
        if (this.panel === 'helper-review' && review?.action === 'assign') {
          review.repeat = !review.repeat;
          this.modalEl
            .querySelector('.helper-check')
            ?.setAttribute('aria-pressed', String(review.repeat));
        }
        break;
      }
      case 'confirm-helper': {
        if (this.panel !== 'helper-review' || !this.helperPrompt) break;
        const { review } = this.helperPrompt;
        if (!panels.applyHelperReview(m, review)) {
          panels.updateHelperDialog(this.modalEl, m, review);
          break;
        }
        if (review.action === 'convert') {
          this.alchemyAmount = null;
          this.audio.play('collect');
        } else if (review.action === 'assign') {
          this.helperRepeat[review.kind] = review.repeat;
          this.audio.play('build');
        } else this.helperRepeat[review.kind] = false;
        this.closePanel();
        this.focusHelperCard(review.kind);
        break;
      }
      case 'prospector': {
        if (this.panel !== 'helpers' || !m.helperHut) break;
        if (arg !== 'jump') {
          if (this.prospector.action(m, arg)) this.audio.play('collect');
          this.render();
        }
        const focus = arg === 'review' ? 'confirm' : arg === 'cancel' ? 'review' : arg;
        this.focusHelperCard('prospector', arg === 'jump' ? undefined : `prospector:${focus}`);
        break;
      }
      case 'helper-jump':
        if (HELPER_KINDS.includes(arg as HelperKind)) this.focusHelperCard(arg as HelperKind);
        break;
      case 'craft-choose': {
        const station = this.activeCraftingStation();
        if (
          this.panel === 'crafting' &&
          station &&
          !station.constructing &&
          validCraftedKind(arg) &&
          m.chooseCrafted(station.id, arg)
        ) {
          this.render();
          this.focusCraftCard(arg);
        }
        break;
      }
      case 'craft-jump':
        if (this.panel === 'crafting' && validCraftedKind(arg)) this.focusCraftCard(arg);
        break;
      case 'craft-module':
      case 'craft-finish':
      case 'craft-book': {
        const [kind, rawModule] = arg.split('-');
        const module = Number(rawModule);
        const station = this.activeCraftingStation();
        if (
          this.panel !== 'crafting' ||
          !station ||
          !validCraftedKind(kind) ||
          !Number.isInteger(module) ||
          module < 0 ||
          module > 2
        )
          break;
        const view = panels.craftingModuleView(m, station, kind, module);
        const expected = this.actionSource?.dataset.craftLevel;
        if (expected && Number(expected) !== view.level) {
          m.notify('This module has changed. Review its current level.');
          this.render();
          this.focusCraftModule(kind, module);
          break;
        }
        if (verb === 'craft-module') {
          if (view.canRequest && m.upgradeCraftedModule(station.id, kind, module)) {
            this.audio.play('build');
            this.render();
            this.focusCraftModule(kind, module);
          }
        } else if (view.state === 'running') {
          if (verb === 'craft-finish') {
            this.openSpeedup(station);
            break;
          }
          const book = m.booksFor({ building: station.id })[0];
          if (book) m.useBook(book, { building: station.id });
          this.render();
          this.focusCraftModule(kind, module, `craft-module:${kind}-${module}`);
        }
        break;
      }
      case 'journey-prepare':
        if (this.panel === 'journey' && HERO_KINDS.includes(arg as HeroKind)) {
          this.show('heroes');
          this.jumpToHero(arg as HeroKind);
        }
        break;
      case 'journey-jump':
        if (this.panel === 'journey') this.jumpToJourneyTier(this.journeyJump);
        break;
      case 'journey-scroll':
        if (this.panel === 'journey') panels.scrollJourney(this.modalEl, arg === 'next');
        break;
      case 'journey-keep':
        panels.dismissJourneyReview(this.modalEl);
        break;
      case 'journey-overview':
        panels.dismissJourneyReview(this.modalEl);
        this.modalScrollBody()?.scrollTo(0, 0);
        break;
      case 'journey-details':
        this.modalEl.querySelector<HTMLElement>('#journey-jump')?.focus();
        break;
      case 'journey-active':
        this.modalEl.querySelector<HTMLElement>('#journey-quest-heading')?.focus();
        break;
      case 'journey-ready': {
        const index = (m.blacksmith && m.journey.pendingChests?.[0]?.tier) ?? m.journeyClaimable[0];
        if (this.panel === 'journey' && index !== undefined) this.jumpToJourneyTier(index);
        break;
      }
      case 'journey-next': {
        const next = JOURNEY_TIERS.findIndex((t) => t.level > m.journeyPoints);
        if (this.panel === 'journey' && next >= 0) this.jumpToJourneyTier(next);
        break;
      }
      case 'journey-confirm-loss':
      case 'journey-collect':
      case 'journey-claim': {
        const index = Number(arg);
        if (this.panel === 'journey' && panels.requestJourneyReward(this.modalEl, m, index, verb)) {
          this.render();
          if (m.journey.quest?.tier === index) {
            this.journeyJump = -1;
            const select = this.modalEl.querySelector<HTMLSelectElement>('#journey-jump');
            if (select) select.value = '-1';
            const target = this.modalEl.querySelector<HTMLElement>('#journey-quest-heading');
            target?.scrollIntoView({ block: 'start' });
            target?.focus({ preventScroll: true });
          } else this.jumpToJourneyTier(index);
        }
        break;
      }
      case 'book-of-heroes':
        if (
          HERO_KINDS.includes(arg as HeroKind) &&
          m.useBookOfHeroes(arg as HeroKind) &&
          this.panel === 'journey'
        ) {
          this.render();
          const target = this.modalEl.querySelector<HTMLElement>('#journey-items-heading');
          target?.scrollIntoView({ block: 'start' });
          target?.focus({ preventScroll: true });
        }
        break;
      case 'progression':
        this.show('progression');
        break;
      case 'progression-current':
        this.jumpToProgressionTier(m.townhallLevel);
        break;
      case 'progression-next':
        if (m.townhallLevel < MAX_TOWNHALL) this.jumpToProgressionTier(m.townhallLevel + 1);
        break;
      case 'hero-upgrade': {
        this.heroCancelConfirm = null;
        const kind = (HERO_KINDS as string[]).includes(arg) ? (arg as HeroKind) : 'king';
        if (m.upgradeRosterHero(kind)) {
          this.audio.effect('Start Hero Upgrade', 'build');
          if (this.panel === 'heroes') {
            this.render();
            this.focusHeroCard(kind, `hero-finish:${kind}`);
          }
        }
        break;
      }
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
        else if (this.panel === 'heroes') {
          this.render();
          this.focusHeroCard(kind, `hero-upgrade:${kind}`);
        }
        break;
      }
      case 'hero-finish': {
        if (this.panel === 'heroes' && (HERO_KINDS as string[]).includes(arg))
          this.showSpeedup(reviewHeroSpeedup(m, arg as HeroKind));
        break;
      }
      case 'warden-mode':
        m.toggleWardenMode();
        break;
      case 'hall-pick':
      case 'hero-lineup': {
        if (!(HERO_KINDS as string[]).includes(arg)) break;
        const fromCard = verb === 'hall-pick';
        if (fromCard && !this.actionSource?.closest('#hall-swap:popover-open')) break;
        const kind = arg as HeroKind;
        if (!m.heroProgress(kind)) break;
        const current = m.heroLineup;
        if (current.includes(kind)) break;
        const replace = fromCard
          ? this.actionSource?.dataset.outgoing as HeroKind | undefined
          : this.heroSwapTarget(current, kind);
        if (fromCard && (!replace || !current.includes(replace))) break;
        const next = replace
          ? current.map((hero) => (hero === replace ? kind : hero))
          : [...current, kind];
        if (!m.setHeroLineup(next)) m.notify('That hero cannot join the lineup right now.');
        else if (this.panel === 'heroes') {
          this.render();
          if (fromCard) panels.returnToHeroTile(this.modalEl, this.heroHallJump);
          else this.focusHeroCard(kind);
        }
        break;
      }
      case 'pets':
        this.show('pets');
        if (validPet(arg)) this.jumpToPet(arg);
        break;
      case 'pet-jump':
        if (this.panel === 'pets') this.jumpToPet(validPet(arg) ? arg : this.petHouseJump);
        break;
      case 'pet-assignment':
        if (this.panel === 'pets' && validPet(arg)) panels.openPetAssignment(this.modalEl, arg);
        break;
      case 'pet-gallery':
        if (this.panel === 'pets' && validPet(arg)) panels.focusPetTile(this.modalEl, arg);
        break;
      case 'pet-job-jump':
        if (this.panel === 'pets' && m.petProgress.research)
          this.jumpToPet(m.petProgress.research.kind, 'pet-finish');
        break;
      case 'pet-research':
      case 'pet-resource-review': {
        if (!validPet(arg)) break;
        const view = petHouseView(m, arg);
        if (
          (verb === 'pet-research' && !view.canResearch) ||
          (verb === 'pet-resource-review' && !view.canReview)
        )
          break;
        if (m.researchPet(arg) && this.panel === 'pets') {
          this.render();
          this.focusPetCard(arg, 'pet-finish');
        }
        break;
      }
      case 'pet-finish':
      case 'pet-job-finish': {
        const pending = m.petProgress.research?.kind;
        const source = this.actionSource?.closest<HTMLElement>('[data-pet]')?.dataset.pet;
        if (this.panel === 'pets' && pending && (verb === 'pet-job-finish' || source === pending))
          this.showSpeedup(reviewPetSpeedup(m));
        break;
      }
      case 'pet-assign': {
        const [pet, hero] = arg.split(',');
        if (!validPet(pet)) break;
        let changed = false;
        if (hero === 'none') {
          const current = HERO_KINDS.find((h) => m.petProgress.assigned[h] === pet);
          if (current) changed = m.assignPet(current, null);
        } else if (HERO_KINDS.includes(hero as HeroKind)) {
          const view = petAssignmentView(m, pet, hero as HeroKind);
          if (view.canAssign) changed = m.assignPet(hero as HeroKind, pet);
        }
        if (changed && this.panel === 'pets') {
          const quick = this.actionSource?.closest('.pet-quick');
          this.render();
          if (quick) panels.focusPetTile(this.modalEl, pet);
          else this.focusPetCard(pet);
        }
        break;
      }
      case 'battle-warden': {
        const stance = this.actionSource?.closest<HTMLElement>('.warden-slot')?.dataset.stance;
        if (!m.canSwitchBattleWarden || this.panel || m.activeSpell === 'revive') break;
        if (stance !== (m.battleHero('warden')?.wardenAir ? 'air' : 'ground')) break;
        this.scene.interruptDeploymentInput();
        m.setBattleWardenMode(stance === 'ground' ? 'air' : 'ground');
        break;
      }
      case 'hero-select': {
        if (!m.battle || m.battle.finished || m.replay) break;
        if (m.battle.nativeHeroes?.length) {
          const kind = arg
            ? (HERO_KINDS as string[]).includes(arg)
              ? (arg as HeroKind)
              : null
            : battleHeroHotkey(m);
          const view = kind ? battleHeroView(m, kind) : null;
          if (
            !view?.enabled ||
            (this.actionSource?.dataset.heroIntent !== undefined &&
              this.actionSource.dataset.heroIntent !== view.intent)
          ) {
            this.updateLive();
            break;
          }
          this.scene.interruptDeploymentInput();
          if (view.intent === 'revive') m.castReviveOnHero(view.kind);
          else if (view.intent === 'deploy') m.selectNativeHero(view.kind);
          else if (view.intent === 'ability') m.activateNativeHeroAbility(view.kind);
          this.deploymentPager.reveal(`hero-select:${view.kind}`);
          break;
        }
        const view = battleLegacyHeroView(m);
        if (
          !view?.enabled ||
          (this.actionSource?.dataset.heroIntent !== undefined &&
            this.actionSource.dataset.heroIntent !== view.intent)
        ) {
          this.updateLive();
          break;
        }
        this.scene.interruptDeploymentInput();
        if (view.intent === 'deploy') {
          m.activeHero = true;
          m.activeHeroKind = null;
          m.activeSpell = null;
          m.changed();
        } else if (view.intent === 'ability') m.activateHeroAbility();
        break;
      }
      case 'find-building': {
        const kind = this.panel && FACILITIES[this.panel];
        if (!m.battle && kind) this.openBuildingCatalog(kind, 'shop');
        break;
      }
      case 'toggle-camera':
        this.cameraExpanded = !this.cameraExpanded;
        this.render();
        break;
      case 'toggle-roster':
        this.rosterExpanded = !this.rosterExpanded;
        this.render();
        break;
      case 'shop':
        this.tab = 'All';
        this.showDrawer('shop');
        break;
      case 'resource-shop':
        if (m.battle) break;
        this.tab = GEM_TEXTS.treasureTab;
        if (this.drawerPanel === 'shop') this.render();
        else this.showDrawer('shop');
        if (arg === 'gold' || arg === 'elixir' || arg === 'dark')
          this.revealShopTile(`[data-pack="${arg}-10"]`);
        break;
      case 'squad-catalog':
        if (m.battle || !isSquad(arg)) break;
        if (this.panel === 'squad-info') this.closePanel();
        this.armyFilter = { query: '', show: 'all', family: 'squads' };
        if (this.drawerPanel === 'army') this.render();
        else this.showDrawer('army');
        this.drawerEl.querySelector<HTMLButtonElement>(`[data-action="squad-info:${arg}"]`)?.focus();
        break;
      case 'squad-stats':
        if (this.panel === 'squad-info') {
          this.showSquadMembers = arg === 'troops';
          this.render();
          this.modalEl.querySelector<HTMLButtonElement>('.squad-switch [aria-pressed="true"]')?.focus();
        }
        break;
      case 'squad-info':
        if (isSquad(arg)) {
          this.showSquadMembers = false;
          this.inspectedSquad = arg;
          this.show('squad-info');
        }
        break;
      case 'army-unit': {
        if (m.battle || this.drawerPanel || this.panel) break;
        const kind = TROOP_ORDER.find((k) => k === arg) ?? SPELL_ORDER.find((k) => k === arg);
        if (kind) this.openUnitInArmy(kind);
        break;
      }
      case 'army': {
        if (this.panel === 'troop-info') {
          this.openUnitInArmy(this.inspectedTroop);
          break;
        }
        if (this.panel === 'spell-info') {
          this.openUnitInArmy(this.inspectedSpell);
          break;
        }
        if (this.panel === 'army-presets' && this.menuPath.drawer?.panel === 'army') {
          this.closePanel();
          break;
        }
        const family = this.actionSource?.dataset.armyFamily as ArmyFamily | undefined;
        if (family && ['all', 'elixir', 'dark', 'siege', 'squads', 'spells'].includes(family))
          this.armyFilter = { query: '', show: 'all', family };
        this.showDrawer('army');
        break;
      }
      case 'campaign-army':
        this.showDrawer('army');
        break;
      case 'build-filter':
        if (this.drawerPanel !== 'shop' || this.panel || m.battle) break;
        this.draftFilter = this.buildFilter;
        this.show('build-filter');
        break;
      case 'build-choice': {
        if (this.panel !== 'build-filter') break;
        const draft = this.draftFilter;
        switch (arg) {
          case 'any': case 'gold': case 'elixir': case 'dark': case 'gems':
            this.draftFilter = { ...draft, payment: arg };
            break;
          case 'default': case 'time': case 'cost':
            this.draftFilter = { ...draft, order: arg, descending: false };
            break;
          case 'reverse':
            if (draft.order !== 'default') this.draftFilter = { ...draft, descending: !draft.descending };
            break;
          case 'ready':
            this.draftFilter = { ...draft, ready: !draft.ready };
            break;
          case 'reset':
            this.draftFilter = defaultBuildFilter;
            break;
        }
        this.render();
        break;
      }
      case 'build-apply':
        if (this.panel !== 'build-filter') break;
        if (this.buildFilter === this.draftFilter) {
          this.closePanel();
          break;
        }
        this.buildFilter = this.draftFilter;
        this.shopTabScroll.clear();
        this.closePanel();
        this.drawerEl.querySelector('.shop-strip')?.scrollTo(0, 0);
        break;
      case 'build-clear':
        if (this.drawerPanel !== 'shop') break;
        this.buildFilter = defaultBuildFilter;
        this.shopTabScroll.clear();
        this.render();
        this.drawerEl.querySelector<HTMLElement>('.build-filter-toggle')?.focus({ preventScroll: true });
        break;
      case 'build-menu': {
        const link = BUILD_LINKS.find(([panel]) => panel === arg);
        if (link && this.drawerPanel === 'shop' && !this.panel && !m.battle) this.show(link[0]);
        break;
      }
      case 'research-queue':
        if (!m.battle && (m.laboratory || m.state.research)) this.show('research-queue');
        break;
      case 'builders':
        m.acknowledgeBuilderHint();
        this.show('builders');
        break;
      case 'builder-option': {
        // Each tap shows the next building of the group, as the original cycles them.
        const menu = builderMenu(m);
        const option = [...menu.suggested, ...menu.other].find(
          (o) => builderOptionKey(o) === arg,
        );
        if (m.battle) break;
        if (!option) {
          this.render();
          m.notify('That upgrade is no longer available.');
          break;
        }
        if (!option.ids.length) {
          // A new building: the Shop, on its own tab.
          this.openBuildingCatalog(option.kind, 'builders');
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
      case 'buy-builder':
      case 'builder-hut':
        if (!m.battle) this.openBuildingCatalog('builder', 'builders');
        break;
      case 'select-building': {
        const id = Number(arg);
        if (m.battle) break;
        if (!m.state.buildings.some((v) => v.id === id)) {
          this.render();
          m.notify('That building is no longer in your village.');
          break;
        }
        this.panel = null;
        this.menuPath = new MenuPath();
        m.cancel();
        m.selected = id;
        this.scene.focusBuilding(id, true);
        m.changed();
        this.render();
        this.contextEl
          .querySelector<HTMLElement>(
            this.model.editing
              ? '.editor-building [data-action^="move:"], .wall-context [data-action="info"]'
              : '.building-context [data-action="info"]',
          )
          ?.focus();
        break;
      }
      case 'buildings':
        this.openBuildingList(!!this.actionSource?.classList.contains('skip-link'));
        break;
      case 'building-list-reset':
        this.buildingListFilter = { query: '', category: 'All' };
        this.patchBuildingListFilter(true);
        this.modalEl
          .querySelector<HTMLInputElement>('#building-search')
          ?.focus({ preventScroll: true });
        break;
      case 'route-scout':
      case 'campaign-scout': {
        const index = Number(arg);
        if (!Number.isInteger(index) || index < 0 || index >= NATIVE_CAMPAIGN.length) break;
        const routeCard = this.modalEl.querySelector<HTMLElement>(
          `.goblin-route #campaign-stage-${index}[data-campaign-family="goblin"]`,
        );
        if (verb === 'route-scout' && !routeCard?.hasAttribute('data-route-selected')) break;
        if (routeCard && this.actionSource?.matches('.campaign-map-button') &&
            !routeCard.hasAttribute('data-route-selected') && m.campaignOpen(index) &&
            !campaignPending(index)) {
          this.campaignPanel.selectPin(this.modalEl, m, index);
          break;
        }
        this.scoutFromResult = false;
        this.scoutLogReturn =
          this.panel === 'battle-log' ? this.captureBattleLogReturn() : undefined;
        this.scoutCampaignFocus =
          this.panel === 'campaign'
            ? focusMark(routeCard?.querySelector('.campaign-map-button') ?? this.actionSource ?? document.activeElement)
            : null;
        this.scoutedStage = index;
        this.show('campaign-scout');
        break;
      }
      case 'scout-highlight':
        if (this.panel === 'campaign-scout') highlightScoutGroup(this.modalEl, arg);
        break;
      case 'scout-prepare': {
        if (this.panel !== 'campaign-scout' || Number(arg) !== this.scoutedStage) break;
        const view = scoutView(m, this.scoutedStage);
        if (view?.canPrepare) this.showDrawer('army');
        else this.render();
        break;
      }
      case 'scout-back-log':
        this.returnFromScout();
        break;
      case 'campaign-next': {
        if (this.resultBattle !== m.battle) break;
        const next = this.nextGoblinScout();
        if (next === undefined) break;
        m.returnHome();
        this.resultShown = false;
        this.scoutedStage = next;
        this.scoutLogReturn = undefined;
        this.scoutCampaignFocus = null;
        this.scoutFromResult = true;
        this.show('campaign-scout');
        this.menuPath = new MenuPath(focusMark(this.hudEl.querySelector('.attack-btn')));
        break;
      }
      case 'campaign-view': {
        if (this.panel !== 'campaign' || !attackPage(arg)) break;
        if (arg === 'trail' && !this.campaignPanel.onMap) this.campaignFilter = 'all';
        this.campaignPanel.switchView(this.modalEl, arg, () => this.render());
        break;
      }
      case 'campaign-continue': {
        const next = this.campaignPanel.next;
        if (next !== null) this.revealCampaignStage(next);
        break;
      }
      case 'coach-speedup': {
        if (this.panel || this.drawerPanel || m.editing || m.state.openingStep !== 1) break;
        const cannon = m.state.buildings.find((b) => b.id === Number(arg));
        if (cannon?.kind === 'cannon' && cannon.constructing) this.openSpeedup(cannon);
        break;
      }
      case 'coach-attack': {
        if (this.panel || this.drawerPanel || m.state.openingStep !== 3) break;
        const step = villageCoach(m, null, this.tab);
        if (step?.attack !== undefined && step.attack === Number(arg))
          this.action(`attack:${step.attack}`);
        break;
      }
      case 'coach-reveal': {
        const step = villageCoach(m, this.drawerPanel, this.tab);
        if (!step?.reveal || this.panel) break;
        if (this.drawerPanel === 'shop') {
          this.tab = 'All';
          this.buildFilter = defaultBuildFilter;
          this.shopTabScroll.clear();
          this.render();
        } else {
          this.clearArmyFilters();
        }
        // Reveal the first eligible action without spending or training for the player.
        const selector = this.hudEl.querySelector<HTMLElement>('[data-coach]')?.dataset.coach;
        const control = selector && this.drawerEl.querySelector<HTMLElement>(selector);
        if (control) {
          control.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
          control.focus({ preventScroll: true });
          this.markCoachTarget();
        }
        break;
      }
      case 'army-filter-clear':
        this.clearArmyFilters();
        break;
      case 'army-overview': {
        const strip = this.drawerEl.querySelector('.army-strip');
        if (!strip || this.panel || this.drawerPanel !== 'army' || m.battle) break;
        this.armyOverviewReturn = { left: strip.scrollLeft, top: strip.scrollTop };
        this.render();
        this.drawerEl.querySelector('.army-summary')?.scrollTo(0, 0);
        this.focusPresetTab();
        break;
      }
      case 'army-catalog': {
        if (!this.armyOverviewReturn || this.drawerPanel !== 'army' || this.panel || m.battle) break;
        const { left, top } = this.armyOverviewReturn;
        this.armyOverviewReturn = undefined;
        if (arg) {
          const family = arg === 'siege' || arg === 'spells' ? arg : 'all';
          this.armyFilter = { query: '', show: 'all', family };
        }
        this.render();
        this.drawerEl.querySelector('.army-strip')?.scrollTo(arg ? 0 : left, arg ? 0 : top);
        this.drawerEl.querySelector<HTMLElement>('[data-action="army-overview"]')?.focus({ preventScroll: true });
        break;
      }
      case 'clear-group': {
        if (this.drawerPanel !== 'army' || !this.armyOverviewReturn || this.panel || m.battle) break;
        if (arg !== 'troops' && arg !== 'spells' && arg !== 'siege') break;
        m.clearArmy(arg);
        this.drawerEl.querySelector<HTMLElement>(`[data-area="${arg}"] .summary-title`)?.focus({ preventScroll: true });
        break;
      }
      case 'army-jump': {
        if (arg !== 'troops' && arg !== 'spells') break;
        let body = document.querySelector<HTMLElement>('.army-strip');
        let tile = body?.querySelector<HTMLElement>(`[data-army-category="${arg}"]`);
        if (body && !tile) {
          // A header shortcut must still lead somewhere when a prior search or
          // Ready/family filter excludes the entire requested category.
          this.armyFilter = { query: '', show: 'all', family: arg === 'spells' ? 'spells' : 'all' };
          this.render();
          body = document.querySelector<HTMLElement>('.army-strip');
          tile = body?.querySelector<HTMLElement>(`[data-army-category="${arg}"]`);
        }
        if (body && tile) {
          const left =
            body.scrollLeft +
            tile.getBoundingClientRect().left -
            body.getBoundingClientRect().left -
            parseFloat(getComputedStyle(body).paddingLeft);
          body.scrollTo({
            // Troops returns to the catalog entrance, including the Army tools.
            left: arg === 'troops' ? 0 : left,
            top: 0,
            behavior: m.reducedMotion ? 'instant' : 'smooth',
          });
        }
        break;
      }
      case 'guardian-select':
        if ((this.panel === 'guardians' || (this.panel === 'roster-info' && this.inspectedRoster === arg)) && isGuardianKind(arg))
          m.selectGuardian(arg);
        break;
      case 'guardian-details':
      case 'roster-info':
        if (panels.isRosterKind(arg)) {
          this.inspectedRoster = arg;
          this.show('roster-info');
        }
        break;
      case 'troop-info':
        this.inspectedTroop = arg as TroopKind;
        this.show('troop-info');
        break;
      case 'spell-info':
        this.inspectedSpell = arg as SpellKind;
        this.show('spell-info');
        break;
      case 'research-review': {
        if ((this.panel !== 'research-queue' && this.panel !== 'research') || m.battle) break;
        this.reviewedResearch = arg as LabKind;
        this.show('research-review');
        this.modalEl.querySelector<HTMLElement>('.lab-portrait h3')?.focus({ preventScroll: true });
        break;
      }
      case 'research-view': {
        this.show('research');
        const card = this.modalEl.querySelector<HTMLElement>(`[data-research-kind="${arg}"]`);
        if (card?.hidden) {
          this.researchFilter.query = '';
          this.researchFilter.family = 'all';
          this.patchResearchFilter();
        }
        card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        card?.querySelector('h3')?.focus({ preventScroll: true });
        break;
      }
      case 'lab-page':
        panels.moveLabPage(this.modalEl, arg === 'next' ? 1 : -1);
        break;
      case 'research-filter':
        this.researchFilter.open = !this.researchFilter.open;
        if (!this.researchFilter.open) {
          this.researchFilter.query = '';
          this.researchFilter.family = 'all';
        }
        this.render();
        if (this.researchFilter.open)
          this.modalEl
            .querySelector<HTMLInputElement>('#research-search')
            ?.focus({ preventScroll: true });
        break;
      case 'research-filter-reset':
        this.researchFilter.query = '';
        this.researchFilter.family = 'all';
        this.patchResearchFilter(true);
        this.modalEl
          .querySelector<HTMLInputElement>('#research-search')
          ?.focus({ preventScroll: true });
        break;
      case 'research':
        this.show('research');
        break;
      case 'research-start': {
        const idle = !m.state.research;
        m.research(arg as LabKind);
        if (idle && m.state.research) {
          if (this.panel === 'research-review') this.toast('');
          this.audio.effect('Troop Upgrade Start', 'build');
        }
        break;
      }
      case 'research-finish':
        if (
          this.panel === 'research' ||
          (this.panel === 'research-review' && this.reviewedResearch === m.state.research?.kind)
        )
          this.showSpeedup(reviewResearchSpeedup(m));
        break;
      case 'train-five':
        if (isSquad(arg)) m.trainSquad(arg, 5);
        else m.train(arg as TroopKind, 5);
        break;
      case 'brew':
        // The model announces the change; its scheduled render covers the drawer.
        m.brew(arg as SpellKind);
        break;
      case 'brew-five':
        m.brew(arg as SpellKind, 5);
        break;
      case 'training-army': {
        if (m.battle || this.drawerPanel === 'army') break;
        if (this.panel !== 'army-presets' && this.panel !== 'cookbook') break;
        const { drawer, launcher } = this.menuPath;
        this.recipeEditor = undefined;
        if (drawer?.panel === 'army') this.closePanel();
        else {
          this.showDrawer('army');
          this.drawerLauncher = launcher;
        }
        this.focusPresetTab();
        break;
      }
      case 'choose-army-slot': {
        if (m.battle || this.drawerPanel !== 'army' || !m.canSaveArmyPreset) break;
        const slot = Math.max(0, m.freeRecipeSlot);
        this.show('army-presets');
        // Never overwrite a full slot from the header. Leave all three choices visible.
        this.focusPresetSection(String(slot));
        break;
      }
      case 'army-presets':
      case 'cookbook': {
        const fromTab = this.actionSource?.matches('.preset-tabs [role="tab"]');
        if (this.panel !== verb) this.show(verb);
        if (fromTab) this.focusPresetTab();
        break;
      }
      case 'cookbook-filter-reset':
        this.cookbookFilter = 'all';
        this.patchCookbookFilter(true);
        this.modalEl.querySelector<HTMLSelectElement>('#cookbook-filter')?.focus();
        break;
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
          scroll: this.modalEl.querySelector('.modal-body')?.scrollTop ?? 0,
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
      case 'guide-play':
      case 'guide-skip': {
        const battle = m.battle;
        const mode = verb === 'guide-play' ? 'on' : 'off';
        if (this.panel || !battle || battle !== this.hudBattle || !practiceRestartAvailable(m, battle, mode)) break;
        this.practiceReview = { battle, mode };
        this.show('practice-restart');
        break;
      }
      case 'practice-restart': {
        const review = this.practiceReview;
        if (
          this.panel !== 'practice-restart' || !review || (arg !== 'on' && arg !== 'off') ||
          (review.mode !== 'perfect' && review.mode !== arg) ||
          !practiceRestartAvailable(m, review.battle, review.mode)
        ) break;
        if (m.restartPractice(review.battle, arg === 'on')) this.render();
        break;
      }
      case 'attack-guided':
        if (
          this.panel !== 'campaign-scout' ||
          Number(arg) !== this.scoutedStage ||
          !scoutView(m, this.scoutedStage)?.canGuide
        ) { this.render(); break; }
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
        const target = slot === undefined ? m.freeRecipeSlot : Number(slot);
        if (m.saveArmyRecipe(id, slot === undefined ? undefined : target)) {
          this.render();
          // The third Save becomes three numbered overwrite targets. Keep focus on the saved slot.
          const action = m.freeRecipeSlot < 0 ? `recipe-save:${id},${target}` : `recipe-save:${id}`;
          this.modalEl.querySelector<HTMLElement>(`[data-action="${action}"]`)?.focus({ preventScroll: true });
        }
        break;
      }
      case 'battle-info':
      case 'ranked-info':
      case 'league-guide':
        if (this.panel === 'campaign' && this.campaignPanel.inBattleModes) {
          this.guidePage = 0;
          this.show(verb);
        } else if (this.panel === 'ranked-info' && verb === 'league-guide') {
          this.show(verb);
        }
        break;
      case 'guide-page':
        if (validGuidePage(this.panel, Number(arg))) {
          this.guidePage = Number(arg);
          this.render();
          this.modalEl.querySelector('.guide-content')?.scrollTo(0, 0);
          this.modalEl.querySelector<HTMLElement>('.guide-tabs [aria-pressed="true"]')?.focus({ preventScroll: true });
        }
        break;
      case 'campaign-log':
      case 'battle-log':
        this.show('battle-log');
        break;
      case 'log-stats': {
        const record = m.state.raidLog?.find(r => r.id === Number(arg));
        const stats = logCard?.querySelector<HTMLElement>('.raid-stats');
        if (!record || !stats || !this.actionSource) break;
        stats.hidden = !stats.hidden;
        this.actionSource.setAttribute('aria-expanded', String(!stats.hidden));
        if (stats.hidden) this.expandedRaids.delete(record);
        else {
          this.expandedRaids.add(record);
          stats.scrollIntoView({ block: 'nearest' });
          this.actionSource.scrollIntoView({ block: 'nearest' });
        }
        break;
      }
      case 'log-prepare': {
        if (this.panel !== 'battle-log' || m.battle) break;
        const position = m.state.raidLog?.findIndex(record => record.id === Number(arg)) ?? -1;
        if (arg && (position < 0 || battleLogRow(m,m.state.raidLog![position],position).retry?.action !== a)) break;
        if (!arg && m.armyReady) break;
        this.showDrawer('army');
        break;
      }
      case 'log-cargo': {
        if (this.panel !== 'battle-log' || m.battle) break;
        const position = m.state.raidLog?.findIndex(record => record.id === Number(arg)) ?? -1;
        if (position < 0) break;
        const record = m.state.raidLog![position];
        const row = battleLogRow(m,record,position);
        if (!row.cargo || row.retry?.action !== a) break;
        this.cargoLogReturn = this.captureBattleLogReturn();
        this.practiceCargo = recordedCargoDraft(m, record);
        this.show('practice-cargo');
        break;
      }
      case 'army-share':
        void this.shareArmy(arg === 'current' ? undefined : Number(arg));
        break;
      case 'recipe-delete':
      case 'recipe-edit': {
        const slot = Number(arg), deleting = verb === 'recipe-delete';
        if (this.panel !== 'army-presets' || this.recipeEditor || m.battle || ![0, 1, 2].includes(slot)) break;
        const source = m.state.armyPresets?.[slot] ?? null;
        if (deleting && !source) break;
        const name = this.presetNames.get(slot)?.name ?? source?.name ?? `Army ${slot + 1}`;
        this.toast('');
        this.recipeEditor = new panels.RecipeEditor(slot, source, deleting, name);
        this.render();
        this.modalScrollBody()?.scrollTo(0, 0);
        this.modalEl.querySelector<HTMLElement>(deleting ? '[data-action="recipe-dismiss"]' : '#recipe-editor-title')?.focus({ preventScroll: true });
        break;
      }
      case 'recipe-adjust': {
        if (this.panel !== 'army-presets' || !this.recipeEditor) break;
        const [key, amount] = arg.split(',');
        this.recipeEditor.adjust(key, Number(amount));
        this.recipeEditor.update(this.modalEl, m, key);
        break;
      }
      case 'recipe-commit':
        if (this.panel === 'army-presets' && this.recipeEditor?.commit(m)) this.leaveRecipeEditor();
        break;
      case 'recipe-dismiss':
        if (this.panel === 'army-presets') this.leaveRecipeEditor();
        break;
      case 'recipe-order':
        if (this.panel === 'army-presets') toggleRecipeDestinations(this.modalEl, Number(arg));
        break;
      case 'recipe-move': {
        const [from, to] = arg.split(',').map(Number);
        this.moveRecipe(from, to);
        break;
      }
      case 'preset-jump':
        if (this.panel === 'army-presets') this.focusPresetSection(arg);
        break;
      case 'army-code-clear':
        this.sharedArmyCode = '';
        this.sharedArmyCopy = false;
        this.patchSharedArmyPreview();
        this.modalEl.querySelector<HTMLInputElement>('#army-code')?.focus({ preventScroll: true });
        break;
      case 'save-shared-recipe': {
        if (this.panel !== 'army-presets' || this.recipeEditor || m.battle) break;
        const code = sharedCode(this.sharedArmyCode);
        const slot = arg === undefined ? m.freeRecipeSlot : Number(arg);
        if (m.saveSharedArmy(code, slot)) {
          this.render();
          this.focusPresetSection(String(slot));
        } else m.notify('Check the army link and available recipe slots.');
        break;
      }
      case 'army-import': {
        const code = sharedCode(this.sharedArmyCode);
        if (m.useSharedArmy(code)) {
          this.sharedArmyCode = '';
          this.sharedArmyCopy = false;
        }
        this.render();
        break;
      }
      case 'preset-save': {
        const slot = Number(arg);
        m.saveArmyPreset(
          slot,
          document.querySelector<HTMLInputElement>(`#preset-name-${arg}`)?.value,
        );
        break;
      }
      case 'preset-load':
        m.loadArmyPreset(Number(arg));
        break;
      case 'back-to-scout':
        if (this.drawerPanel === 'army' && this.armyReturn?.panel === 'campaign-scout') this.closeDrawer();
        break;
      case 'lineup-hero':
        if (this.drawerPanel === 'army') this.show('heroes');
        break;
      case 'lineup-troop':
        if (this.drawerPanel === 'army') m.removeTroop(arg as TroopKind);
        break;
      case 'lineup-spell':
        if (this.drawerPanel === 'army') m.removeSpell(arg as SpellKind);
        break;
      case 'remove-squad':
      case 'remove-all-squad':
        if (isSquad(arg)) m.removeSquad(arg, verb === 'remove-all-squad');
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
        if (isSquad(arg)) m.trainSquad(arg, m.troopRoom(arg));
        else m.fillTroop(arg as TroopKind);
        break;
      case 'brew-fill':
        m.fillSpell(arg as SpellKind);
        break;
      case 'clear-army':
        m.clearArmy();
        break;
      case 'replay':
        if (m.battle?.finished && !m.replay &&
            (this.resultBattle !== m.battle || battleResultView(m)?.replay.id !== Number(arg))) break;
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
          (position ?? this.hudEl.querySelector<HTMLElement>('[data-action="replay-exit"]'))?.focus(
            { preventScroll: true },
          );
        }
        break;
      case 'replay-pause': {
        const view = this.replayView();
        const intent = this.actionSource?.dataset.replayIntent;
        if (view?.canPlay && (!intent || intent === view.playbackAction)) m.toggleReplay();
        else this.scheduleRender();
        break;
      }
      case 'scout-inspect':
        if (!m.clearScoutingSelection()) break;
        this.scene.interruptDeploymentInput();
        this.updateLive();
        break;
      case 'deployment-scroll':
        if (m.battle && !m.battle.finished && !m.replay && (arg === 'left' || arg === 'right'))
          this.deploymentPager.page(arg);
        break;
      case 'battle-speed':
        if (m.battle && !m.battle.finished && !m.replay) m.cycleBattleSpeed();
        break;
      case 'replay-speed':
        if (m.replay) m.setReplaySpeed(nextBattleSpeed(m.replay.speed));
        break;
      case 'replay-restart':
        if (this.replayView()?.canRestart) m.restartReplay();
        break;
      case 'replay-jump': {
        const view = this.replayView();
        if (view && ((arg === '-10' && view.canBack) || (arg === '10' && view.canForward)))
          m.seekReplay(view.time + Number(arg));
        break;
      }
      case 'replay-next-event': {
        if (!this.replayView()?.canNext) break;
        const when = nextReplayMarker(m);
        if (when !== null) m.seekReplay(when);
        break;
      }
      case 'replay-skip':
        if (this.replayView()?.canFirst) m.skipReplayScouting();
        break;
      case 'replay-export': {
        if (m.replay?.preview) break;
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
        if (this.panel === 'battle-log' && !m.battle)
          document.querySelector<HTMLInputElement>('#import-replay-file')!.click();
        break;
      case 'replay-exit': {
        if (!m.replay) break;
        const raid = m.goblinRaid;
        const recordId = m.replay?.recordId;
        const previous = this.replayLogReturn;
        const details = m.replay.preview && this.previewReturn;
        this.previewReturn = undefined;
        this.replayLogReturn = undefined;
        m.returnHome();
        this.resultShown = false;
        if (details) {
          this.restorePanel(details);
          break;
        }
        // The opening raid hands back to the coach; other replays return to the log.
        if (raid) {
          this.panel = null;
          this.render();
          this.root.querySelector<HTMLElement>('.coach-target')?.focus({ preventScroll: true });
        } else if (previous) this.returnToBattleLog(previous);
        else {
          this.show('battle-log');
          if (recordId != null) {
            const watch = this.modalEl.querySelector<HTMLElement>(
              `[data-action="replay:${recordId}"]`,
            );
            const target = watch ?? this.modalEl.querySelector<HTMLElement>(`#raid-title-${recordId}`) ??
              this.modalEl.querySelector<HTMLElement>('#battle-log-heading');
            if (target) {
              this.menuPath = new MenuPath(focusMark(this.hudEl.querySelector('[data-action="battle-log"]')));
              // Returning from a result has no prior scroll to preserve: center the record action.
              target.scrollIntoView({ block: 'center', inline: 'nearest' });
              target.focus({ preventScroll: true });
            }
          }
        }
        break;
      }
      case 'goblin-raid':
        m.watchGoblinRaid();
        this.panel = null;
        this.drawerPanel = null;
        this.render();
        this.hudEl.querySelector<HTMLElement>('.goblin-raid-controls [data-action="replay-exit"]')?.focus({ preventScroll: true });
        break;
      case 'casual':
      case 'ladder':
        if (!m.armyReady && this.panel === 'battle-log') {
          this.showDrawer('army');
          break;
        }
        m.startLocalMatch(verb, this.panel === 'campaign' ? this.campaignPanel.ladder : undefined);
        if (m.battle) {
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
          this.audio.feedback('deploy');
        }
        this.render();
        break;
      case 'recipe-cargo': {
        if (this.panel !== 'army-presets' || this.recipeEditor || m.battle) break;
        const cargo = recipeCargo(m, Number(arg));
        if (cargo.reason) { this.render(); break; }
        this.cargoLogReturn = undefined;
        this.cargoRecipeReturn = this.capturePanel('army-presets');
        this.practiceCargo = cargo.troops;
        this.show('practice-cargo');
        break;
      }
      case 'army-cargo':
      case 'practice-cargo':
        if (verb === 'army-cargo' ? this.drawerPanel !== 'army' || !this.armyOverviewReturn : this.panel !== 'campaign') break;
        if (!canOpenPracticeCargo(m)) break;
        this.cargoLogReturn = undefined;
        this.practiceCargo = [];
        this.show('practice-cargo');
        break;
      case 'practice-cargo-back':
        if (this.panel === 'practice-cargo') this.returnFromPracticeCargo();
        break;
      case 'practice-cargo-clear':
        if (this.panel !== 'practice-cargo' || !practiceCargoView(m, this.practiceCargo).canClear)
          break;
        this.practiceCargo = [];
        this.render();
        break;
      case 'practice-cargo-add':
      case 'practice-cargo-remove': {
        if (this.panel !== 'practice-cargo' || m.battle) break;
        const next = changePracticeCargo(
          m,
          this.practiceCargo,
          arg as TroopKind,
          verb === 'practice-cargo-add',
        );
        if (next) this.practiceCargo = next;
        this.render();
        break;
      }
      case 'practice-cargo-start': {
        if (this.panel !== 'practice-cargo') break;
        const view = practiceCargoView(m, this.practiceCargo);
        if (!view.setup) { this.render(); break; }
        // Revalidate the current selection, then let the practice entry snapshot the cargo.
        m.startBattle(0, true, 'valley-v1', undefined, view.setup.troops);
        if (!m.battle) {
          m.notify('Check your Clan Castle, troop housing and prepared siege.');
          this.render();
          break;
        }
        this.practiceCargo = [];
        this.cargoLogReturn = undefined;
        this.cargoRecipeReturn = undefined;
        this.panel = null;
        this.drawerPanel = null;
        this.resultShown = false;
        this.render();
        break;
      }
      case 'practice':
        m.startBattle(0, true);
        if (m.battle) {
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
        }
        this.render();
        break;
      case 'result-breakdown':
      case 'result-score': {
        if (!m.battle?.finished || m.replay) break;
        const details = verb === 'result-breakdown';
        const root = this.modalEl.querySelector<HTMLElement>('#result-details');
        const target = root?.querySelector<HTMLElement>(details ? '#battle-receipt' : '#result-title');
        if (root && target) {
          root.scrollTop = details ? target.offsetTop : 0;
          target.focus({preventScroll:true});
        }
        break;
      }
      case 'practice-next': {
        const next = battleResultView(m)?.nextLesson;
        if (this.panel === 'practice-restart' || this.resultBattle !== m.battle || next === undefined || next !== Number(arg)) break;
        this.panel = null;
        m.returnHome();
        m.startCampaign(next);
        this.render();
        break;
      }
      case 'raid-again': {
        const battle = m.battle;
        if (!battle?.finished || m.replay || this.resultBattle !== battle || this.panel === 'practice-restart') break;
        this.panel = null;
        if (battle.trial) {
          m.returnHome();
          m.startSuperTrial(battle.trial.kind);
          this.render();
          break;
        }
        if (battle.fixedArmy) {
          if (practiceRestartAvailable(m, battle, 'perfect')) {
            this.practiceReview = { battle, mode: 'perfect' };
            this.show('practice-restart');
          } else if (m.restartPractice(battle, true)) this.render();
          break;
        }
        m.returnHome();
        if (!battle.practice && (!m.retrain() || !m.armyReady)) {
          this.resultShown = false;
          this.showDrawer('army', {
            index: battle.index,
            catalog: battle.catalog,
            match: battle.ladder ? battle.ladder.casual ? 'casual' : 'ladder' : undefined,
          });
          break;
        }
        // Another ladder match meets a new opponent, not the one just fought.
        if (battle.ladder) m.startLocalMatch(battle.ladder.casual ? 'casual' : 'ladder');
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
        if (repeat.match) m.startLocalMatch(repeat.match);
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
        if (this.drawerPanel === 'army' && m.lastArmyReplacement()) this.show('restore-army');
        else m.retrain();
        break;
      case 'restore-army':
        if (this.panel !== 'restore-army' || this.menuPath.drawer?.panel !== 'army') break;
        if (m.retrain('replace')) this.closePanel();
        else this.render();
        break;
      case 'campaign':
        if (this.panel === 'campaign-scout') this.returnFromScout();
        else {
          this.campaignPanel.openFromVillage(
            !m.state.tutorial && (!m.goblinStars || m.state.openingStep === 10),
          );
          this.show('campaign');
        }
        break;
      case 'settings':
        this.show('settings');
        break;
      case 'star-bonus': {
        if (this.panel !== 'achievements' || !this.bonusReview) break;
        const review = this.bonusReview;
        const taken = m.collectStarBonus(review);
        this.bonusChanged = !taken && m.starBonusReady && !m.battle;
        // A changed quote must stay visible alongside the corrected amounts.
        if (this.bonusChanged) this.toast('');
        if (taken) {
          this.bonusReceipt = review;
          this.treasuryDeposit.queue(review.deposit);
        }
        this.render();
        const target = this.modalEl.querySelector<HTMLElement>(
          taken ? '#star-bonus-receipt' : '.star-bonus-head',
        );
        target?.scrollIntoView({ block: 'nearest' });
        target?.focus({ preventScroll: true });
        break;
      }
      case 'bonus-info':
        if (this.panel === 'treasury' || this.panel === 'achievements') this.show('bonus-info');
        break;
      case 'bonus-tiers':
        if (this.panel === 'bonus-info') this.show('bonus-tiers');
        break;
      case 'bonus-treasury':
        if (this.panel === 'achievements' && m.clanCastle) this.show('treasury');
        break;
      case 'achievement-jump': {
        if (this.panel !== 'achievements') break;
        const target = this.modalEl.querySelector<HTMLElement>(
          arg === 'army'
            ? '.profile-army'
            : arg === 'bonus'
              ? '.star-bonus .star-bonus-head'
              : '.achievement-heading',
        );
        target?.scrollIntoView({ block: 'start' });
        target?.focus({ preventScroll: true });
        break;
      }
      case 'achievements':
        this.show('achievements');
        break;
      case 'help':
        this.show('help');
        break;
      case 'info':
        this.show('info');
        break;
      case 'layouts':
        this.openLayouts();
        break;
      case 'obstacle-restore':
        if (this.panel === 'layouts' && m.previewStashedObstacle(Number(arg))) {
          this.closePanel();
          this.render();
        }
        break;
      case 'layout-select':
        this.layoutSelected = Number(arg);
        this.render();
        break;
      case 'layout-edit':
        if (m.editLayout(Number(arg))) {
          this.editorCollapsed = false;
          this.closePanel();
          this.render();
          this.hudEl.querySelector<HTMLElement>('#editor-heading')?.focus({ preventScroll: true });
        }
        break;
      case 'layout-copy': {
        const from = Number(arg);
        if (!m.layouts[from]?.slots.length) break;
        this.layoutShareTicket++;
        this.layoutSelected = from;
        this.layoutCopy = { from, source: this.layoutReviewSlots[from] };
        this.render();
        this.modalEl.querySelector<HTMLElement>('[data-action^="layout-target:"]')?.focus();
        break;
      }
      case 'layout-cancel':
        this.layoutCopy = undefined;
        this.render();
        this.modalEl.querySelector<HTMLElement>(`[data-action="layout-copy:${arg}"]`)?.focus();
        break;
      case 'layout-target':
      case 'layout-replace': {
        const copy = this.layoutCopy;
        const target = Number(arg);
        if (
          !copy ||
          copy.from === target ||
          copy.source !== JSON.stringify(m.layouts[copy.from] ?? null)
        ) {
          this.layoutCopy = undefined;
          this.render();
          break;
        }
        if (verb === 'layout-target') {
          if (copy.target !== undefined) break;
          if (target === m.currentLayoutSlot()) break;
          if (m.layouts[target]?.slots.length) {
            this.layoutCopy = { ...copy, target, destination: this.layoutReviewSlots[target] };
            this.render();
            this.modalEl.querySelector<HTMLElement>('[data-action^="layout-cancel:"]')?.focus();
            break;
          }
        } else if (copy.target !== target || copy.destination !== this.layoutReviewSlots[target])
          break;
        this.layoutCopy = undefined;
        this.layoutSelected = target;
        m.copyLayout(copy.from, target);
        this.render();
        this.modalEl.querySelector<HTMLElement>(`[data-action="layout-select:${arg}"]`)?.focus();
        break;
      }
      case 'layout-save':
        this.layoutSelected = Number(arg);
        m.saveLayout(Number(arg));
        break;
      case 'layout-load':
        this.layoutSelected = Number(arg);
        m.loadLayout(Number(arg));
        break;
      case 'layout-share':
        void this.shareLayout(Number(arg));
        break;
      case 'layout-import': {
        const review = sharedLayoutView(m, this.layoutCode);
        if (review.canCopy && m.importLayout(review.code, Number(arg)) !== false) {
          this.layoutSelected = Number(arg);
          this.layoutCode = '';
          this.layoutShareTicket++;
          this.render();
          const next = this.modalEl.querySelector<HTMLElement>(`[data-action="layout-load:${arg}"]`);
          next?.scrollIntoView({ block: 'nearest' });
          next?.focus({ preventScroll: true });
        }
        break;
      }
      case 'build-edit':
      case 'edit':
        this.editorCollapsed = false;
        m.beginEdit();
        this.drawerPanel = null;
        this.panel = null;
        this.render();
        this.hudEl.querySelector<HTMLElement>('#editor-heading')?.focus({ preventScroll: true });
        break;
      case 'edit-scroll': {
        const strip = this.hudEl.querySelector<HTMLElement>('.editor-cards');
        if (strip)
          strip.scrollBy({
            left: (arg === 'left' ? -1 : 1) * Math.max(70, strip.clientWidth - 36),
          });
        break;
      }
      case 'edit-erase':
        if (!m.editing || this.panel) break;
        m.toggleErase();
        this.render();
        this.hudEl.querySelector<HTMLElement>('.editor-erase')?.focus({ preventScroll: true });
        break;
      case 'edit-remove':
        if (m.selected === Number(arg) && !this.panel && m.storeBuildings(Number(arg)))
          this.render();
        break;
      case 'edit-remove-all':
        if (m.editing && !this.panel && !m.editorPlacementPending && m.buildings.length)
          this.show('edit-collect');
        break;
      case 'edit-collect-confirm':
        if (this.panel !== 'edit-collect') break;
        this.closePanel();
        if (m.storeBuildings()) {
          this.editorCollapsed = m.state.editorSlot === undefined;
          this.render();
          this.hudEl.querySelector<HTMLElement>('.editor-card')?.focus({ preventScroll: true });
        }
        break;
      case 'edit-pick':
        if (!this.panel && m.pickStored(Number(arg))) {
          this.render();
          document.getElementById('game')?.focus({ preventScroll: true });
        }
        break;
      case 'editor-toggle':
        if (!m.editing || this.panel || m.editorPlacementPending || m.editPhotoMode) break;
        this.editorCollapsed = !this.editorCollapsed;
        this.render();
        this.hudEl.querySelector<HTMLElement>('.editor-handle')?.focus({ preventScroll: true });
        break;
      case 'edit-discard':
        if (m.editing && !this.panel && !m.editorPlacementPending && !m.editPhotoMode)
          this.show('edit-discard');
        break;
      case 'edit-discard-confirm':
      case 'edit-save-confirm':
      case 'edit-done': {
        if (!m.editing || m.battle || m.editPhotoMode) break;
        const slot = m.state.editorSlot;
        if (verb === 'edit-discard-confirm') {
          if (this.panel !== 'edit-discard') break;
          this.closePanel();
          if (!m.discardEdit()) break;
        } else {
          if (verb === 'edit-save-confirm') {
            if (this.panel !== 'edit-save' || slot === undefined || m.editorPlacementPending) break;
            this.closePanel();
          } else {
            if (this.panel) break;
            if (m.state.editorStored && !m.canFinishLater) {
              m.endEdit();
              break;
            }
            if (slot !== undefined) {
              if (!m.editorPlacementPending) this.show('edit-save');
              break;
            }
          }
          this.scene.cancelEditorGesture();
          m.cancel();
          if (!m.endEdit(verb === 'edit-save-confirm')) break;
        }
        this.editorCollapsed = false;
        this.onLayoutFinished();
        if (this.scene.keyCursor) this.scene.toggleKeyCursor(false);
        if (slot !== undefined) {
          this.openLayouts(slot);
          this.modalEl.querySelector<HTMLElement>(`[data-action="layout-select:${slot}"]`)?.focus();
        } else {
          this.render();
          this.hudEl
            .querySelector<HTMLElement>('[data-action="edit"]')
            ?.focus({ preventScroll: true });
        }
        break;
      }
      case 'shift-village':
      case 'shift-confirm':
      case 'shift-cancel': {
        if (!m.moveAll || !m.editing || m.battle) break;
        if (verb === 'shift-village') {
          if (!Object.hasOwn(SHIFT_DIRECTIONS, arg)) break;
          m.shiftVillage(arg as ShiftDirection);
        } else m.finishMoveAll(verb === 'shift-confirm');
        this.render();
        const next = m.moveAll ? a : 'edit-move-all';
        this.hudEl.querySelector<HTMLElement>(`[data-action="${next}"]`)?.focus({ preventScroll: true });
        break;
      }
      case 'edit-move-all':
      case 'edit-walls':
      case 'edit-gaps':
      case 'edit-scout':
      case 'edit-photo': {
        if (!m.editing || m.battle || m.editorPlacementPending) break;
        this.scene.cancelEditorGesture();
        if (this.scene.keyCursor) this.scene.toggleKeyCursor(false);
        m.selected = null;
        if (verb === 'edit-move-all') m.beginMoveAll();
        else if (verb === 'edit-walls') m.toggleEditorView('walls');
        else if (verb === 'edit-gaps') m.toggleEditorView('gaps');
        else if (verb === 'edit-scout') m.toggleEditScoutView();
        else m.toggleEditPhotoMode();
        this.audio.play('click');
        this.render();
        const next = m.moveAll ? 'shift-village:nw' : verb;
        this.hudEl.querySelector<HTMLElement>(`[data-action="${next}"]`)?.focus({ preventScroll: true });
        break;
      }
      case 'next-ladder':
        if (m.battle === this.hudBattle && m.nextLadderMatch()) {
          this.scene.interruptDeploymentInput();
          this.resultShown = false;
          this.render();
        }
        break;
      case 'undo':
      case 'redo': {
        if (m.wallMove || m.placement || m.decorationPlacement || m.movingObstacle !== null) {
          m.notify('Finish or cancel the preview before using layout history.');
          break;
        }
        if (m.holdingBuildingForEdit) {
          this.scene.cancelEditorGesture();
          m.notify('Move canceled. The original position is kept.');
          break;
        }
        const fromButton =
          document.activeElement?.matches(`[data-action="${verb}"]`) ||
          this.actionSource?.matches(`[data-action="${verb}"]`);
        if (verb === 'undo') m.undo();
        else m.redo();
        this.render();
        if (fromButton && !this.hudEl.querySelector(`[data-action="${verb}"]:enabled`))
          (
            this.hudEl.querySelector<HTMLElement>(
              `[data-action="${verb === 'undo' ? 'redo' : 'undo'}"]:enabled`,
            ) ?? this.hudEl.querySelector<HTMLElement>('#editor-heading')
          )?.focus({ preventScroll: true });
        break;
      }
      case 'tab':
        this.tab = arg;
        this.render();
        break;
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
      case 'castle-repair':
        if ((this.panel === 'treasury' || this.panel === 'achievements') && !m.clanCastle)
          this.show('castle-repair');
        break;
      case 'castle-place':
        if (this.panel !== 'castle-repair' || m.battle) break;
        m.beginBuild('clancastle');
        if (m.placement === 'clancastle') this.show(null);
        else if (!m.shortfall) this.render();
        break;
      case 'build':
        if (arg === 'clancastle' && !m.battle && !m.countOf('clancastle')) {
          this.show('castle-repair');
          break;
        }
        m.beginBuild(arg as BuildingKind);
        if (m.placement) this.drawerPanel = null;
        this.render();
        break;
      case 'confirm-place': {
        // The floating button confirms the recorded ghost tile, not the tile
        // underneath the button. Recheck live eligibility before spending.
        if (
          m.battle ||
          this.panel ||
          this.drawerPanel ||
          this.dragging ||
          this.canvasPlaceEl.hidden ||
          !this.scene.ghostScreenPoint()?.valid ||
          this.placementBlocker()
        ) break;
        if (this.scene.confirmGhostPlacement()) {
          this.positionCanvasPlaceActions(null);
          this.render();
          document.getElementById('game')?.focus({ preventScroll: true });
        }
        break;
      }
      case 'charge-pick':
        if (m.beginChargeEffect()) {
          this.drawerPanel = null;
          this.render();
          this.contextEl.querySelector<HTMLElement>('.effect-choices button')?.focus({ preventScroll: true });
        }
        break;
      case 'charge-review': {
        const fromPicker = m.chargeSelection === 'pick';
        if (m.reviewChargeEffect(Number(arg))) {
          const target = m.chargeSelection;
          if (fromPicker && target && target !== 'pick')
            this.scene.focusVillageObject(target.item, target.def.size, true);
          this.show('charge-effect');
        }
        break;
      }
      case 'charge-confirm':
        if (this.panel !== 'charge-effect') break;
        if (m.confirmChargeEffect(Number(arg))) {
          this.closePanel();
          this.contextEl.querySelector<HTMLElement>('[data-action^="charge-toggle:"]')?.focus({ preventScroll: true });
        } else this.render();
        break;
      case 'charge-toggle':
        m.toggleChargeEffect(Number(arg));
        break;
      case 'decoration':
        m.beginDecoration(arg);
        if (m.decorationPlacement) this.drawerPanel = null;
        this.render();
        break;
      case 'decoration-move':
        m.moveDecoration(Number(arg));
        break;
      case 'cancel': {
        if (m.wallMove) {
          this.scene.cancelEditorGesture();
          if (this.scene.keyCursor) this.scene.toggleKeyCursor(false);
          m.cancel();
          m.notify('');
          this.render();
          document.getElementById('game')?.focus({ preventScroll: true });
          break;
        }
        const closingEditorSelection =
          (m.editing || !!m.wallAxis) && (m.selected !== null || !!m.selectedDecoration);
        const placing = !!(m.placement || m.decorationPlacement || m.movingObstacle !== null);
        const moving =
          m.moving !== null || m.movingDecoration !== null || m.movingObstacle !== null;
        const returnToList =
          m.placement === this.filteredPickup && !moving && !m.editing && !this.cancelDrawerDrag
            ? this.filteredPickup
            : null;
        if (this.cancelDrawerDrag) this.cancelDrawerDrag();
        else m.cancel();
        if (returnToList) {
          this.drawerPanel = 'shop';
          this.render();
          const item = this.drawerEl.querySelector<HTMLElement>(
            `[data-action="build:${returnToList}"]:enabled`,
          );
          (item ?? this.drawerEl.querySelector<HTMLElement>('.build-filter-toggle'))?.focus({
            preventScroll: true,
          });
          break;
        }
        if (placing) {
          this.render();
          const next =
            moving || m.editing
              ? document.getElementById('game')
              : this.hudEl.querySelector<HTMLElement>('.shop-btn');
          next?.focus({ preventScroll: true });
        } else if (closingEditorSelection) {
          this.render();
          document.getElementById('game')?.focus({ preventScroll: true });
        }
        break;
      }
      case 'hall-boost-info':
        toggleHallBoost(this.modalEl, arg);
        return;
      case 'upgrade': {
        const b = m.state.buildings.find((v) => v.id === Number(arg));
        if (!b || b.id !== m.selected || b.kind === 'wall' || b.upgradeEnd) break;
        // Building details already display both levels and the full price.
        if (this.panel === 'info' && localBoostEnd(b, m.clock, m.state.boosts?.resources) && producedResource(b.kind)) {
          this.pendingUpgrade = reviewUpgrade(m, b);
          this.show('building-upgrade');
        } else if (this.panel === 'info') {
          m.upgrade(b.id);
          if (b.upgradeEnd) this.audio.play('build');
        } else if (!this.panel && buildingUpgradeQuote(m, b).canPurchase) {
          this.pendingUpgrade = reviewUpgrade(m, b);
          this.show('building-upgrade');
        }
        break;
      }
      case 'confirm-upgrade': {
        const review = this.pendingUpgrade;
        if (this.panel !== 'building-upgrade' || !review) break;
        if (!checkedUpgrade(m, review)?.canPurchase) {
          this.updateUpgradeFooter();
          break;
        }
        if (review.charge) m.supercharge(review.building.id);
        else m.upgrade(review.building.id);
        if (review.building.upgradeEnd) this.finishUpgradeReview();
        break;
      }
      case 'stop-upgrade': {
        const b = m.state.buildings.find((v) => v.id === Number(arg));
        if (!b || b.id !== m.selected || this.panel || m.editing) break;
        const review = upgradeCancellation(m, b);
        if (review) {
          this.pendingStop = review;
          this.show('stop-upgrade');
        }
        break;
      }
      case 'confirm-stop-upgrade': {
        const review = this.pendingStop;
        if (!review || this.panel !== 'stop-upgrade') break;
        if (m.selected !== review.building.id || !m.cancelBuildingUpgrade(review)) {
          updateStopUpgrade(this.modalEl, m, review);
          break;
        }
        this.closePanel();
        (this.contextEl.querySelector<HTMLElement>('[data-action^="upgrade:"]:enabled') ??
          this.contextEl.querySelector<HTMLElement>('[data-action="info"]'))?.focus({ preventScroll: true });
        break;
      }
      case 'finish': {
        const b = m.state.buildings.find((v) => v.id === Number(arg));
        if (b && b.id === m.selected && (!this.panel || this.panel === 'info')) this.openSpeedup(b);
        break;
      }
      case 'confirm-finish': {
        const pending = this.speedup;
        if (this.panel !== 'speedup' || !pending) break;
        const { review, displayed, origin } = pending;
        const quote = speedupQuote(m, review);
        if (!quote.enabled || !displayed.enabled || quote.gems !== displayed.gems) {
          this.updateSpeedup();
          break;
        }
        if ('obstacle' in review) {
          if (m.finishObstacleRemoval(review.id)) this.closePanel();
          break;
        }
        if ('lab' in review) {
          m.finishResearch();
          this.closePanel();
          const target =
            this.modalEl.querySelector<HTMLElement>(
              `[data-action="research-start:${review.kind}"]:enabled`,
            ) ?? this.modalEl.querySelector<HTMLElement>('.lab-portrait h3');
          target?.focus({ preventScroll: true });
          break;
        }
        if ('pet' in review) {
          if (m.finishPetResearch()) {
            this.closePanel();
            this.focusPetCard(review.pet, `pet-research:${review.pet}`);
          }
          break;
        }
        if ('hero' in review) {
          if (m.finishRosterHero(review.hero)) {
            this.closePanel();
            this.focusHeroCard(review.hero, `hero-upgrade:${review.hero}`);
          }
          break;
        }
        const b = review.building;
        const module = b.moduleUpgrade;
        m.finish(b.id);
        this.closePanel();
        if (origin?.panel === 'crafting' && module)
          this.focusCraftModule(
            module.kind,
            module.module,
            `craft-module:${module.kind}-${module.module}`,
          );
        else if (!origin && b.kind === 'cannon' && m.state.openingStep === 2)
          this.hudEl.querySelector<HTMLElement>('.coach-watch')?.focus({ preventScroll: true });
        else if (!origin)
          this.contextEl.querySelector<HTMLElement>('[data-action="info"]')?.focus({ preventScroll: true });
        break;
      }
      case 'move':
        m.move(Number(arg));
        if (m.editing) {
          this.render();
          document.getElementById('game')?.focus({ preventScroll: true });
        }
        break;
      case 'boost-super':
      case 'super-potion':
      case 'super-cancel-request': {
        if (this.panel || this.drawerPanel !== 'army' || !Object.hasOwn(TROOPS, arg)) break;
        const kind = arg as TroopKind;
        if (verb === 'super-cancel-request') {
          const review = stopReview(m, kind);
          if (!review) break;
          this.stopBoostReview = review;
          this.show('super-stop');
        } else {
          const offer = boostOptions(m, kind);
          if (!offer || !(verb === 'super-potion' ? offer.potion : offer.dark)) break;
          this.boostReview = offer;
          this.show('super-boost');
        }
        break;
      }
      case 'super-use':
      case 'super-buy': {
        const review = this.boostReview;
        if (this.panel !== 'super-boost' || !review || arg !== review.kind) break;
        const { kind } = review;
        const potion = verb === 'super-use';
        if (!sameBoost(review, boostOptions(m, kind)) || !(potion ? review.potion : review.dark)) {
          this.closePanel();
          this.toast('Boost options changed. Choose again.');
          break;
        }
        if (potion) m.useSuperPotion(kind);
        else m.boostSuperTroop(kind);
        if (m.shortfall) break;
        this.closePanel();
        this.drawerEl.querySelector<HTMLElement>(`[data-action="train:${kind}"]:enabled, [data-action="super-cancel-request:${kind}"]`)?.focus({ preventScroll: true });
        break;
      }
      case 'super-cancel-confirm': {
        const review = this.stopBoostReview;
        if (this.panel !== 'super-stop' || !review || review.kind !== arg) break;
        const current = stopReview(m, review.kind);
        const stopped = current?.count === review.count && m.cancelSuperBoost(review.kind, review.end);
        this.closePanel();
        if (!stopped) this.toast('Boost or army changed. Review again.');
        this.drawerEl.querySelector<HTMLElement>(`[data-action="troop-info:${review.kind}"]`)?.focus({ preventScroll: true });
        break;
      }
      case 'train':
        if (isSquad(arg)) m.trainSquad(arg);
        else m.train(arg as TroopKind);
        break;
      case 'attack': {
        const index = Number(arg);
        if (this.panel === 'campaign-scout') {
          if (index !== this.scoutedStage) break;
          const view = scoutView(m, index);
          if (!view || !view.row.gate.open || m.battle) {
            this.render();
            break;
          }
        }
        if (
          (this.panel === 'campaign' || this.panel === 'campaign-scout') &&
          !m.armyReady &&
          m.campaignOpen(index) &&
          !campaignPending(index) &&
          !practiceLevelAt(index)
        ) {
          if (this.panel === 'campaign') this.action(`campaign-scout:${index}`);
          else this.showDrawer('army');
          break;
        }
        m.startCampaign(index);
        if (m.battle) {
          this.panel = null;
          this.drawerPanel = null;
          this.resultShown = false;
          this.audio.feedback('deploy');
        }
        this.render();
        break;
      }
      case 'siege-end':
        if (
          m.deployedSiege &&
          (!this.actionSource?.dataset.siegeId ||
            Number(this.actionSource.dataset.siegeId) === m.deployedSiege.id)
        )
          m.endSiege();
        break;
      case 'squad':
        if (!isSquad(arg) || !m.selectSquad(arg)) break;
        this.scene.interruptDeploymentInput();
        this.audio.playCardSelect('troop');
        this.updateLive();
        this.deploymentPager.reveal(`squad:${arg}`);
        break;
      case 'troop':
        if (
          !m.battle ||
          !Object.hasOwn(TROOPS, arg) ||
          !battleTroopView(m, arg as DeployTroopKind).canSelect
        )
          break;
        this.scene.interruptDeploymentInput();
        m.activeHero = false;
        m.activeHeroKind = null;
        m.activeTroop = arg as DeployTroopKind;
        m.activeSpell = null;
        this.audio.playCardSelect('troop');
        // Selection only moves the highlight and hint, which updateLive patches in place.
        this.updateLive();
        this.deploymentPager.reveal(`troop:${arg}`);
        break;
      case 'spell':
        if (
          !m.battle ||
          !Object.hasOwn(SPELLS, arg) ||
          !battleSpellView(m, arg as SpellKind).canSelect
        )
          break;
        this.scene.interruptDeploymentInput();
        m.activeHero = false;
        m.activeHeroKind = null;
        m.activeSpell = m.activeSpell === arg ? null : (arg as SpellKind);
        this.audio.playCardSelect('spell');
        this.updateLive();
        this.deploymentPager.revealSelected();
        break;
      case 'surrender':
        if (m.battle?.started && !m.battle.finished && !m.replay) this.show('surrender');
        break;
      case 'end':
        // A release from an old review must never end a different battle.
        if (
          this.panel === 'surrender' &&
          this.surrenderBattle === m.battle &&
          m.battle?.started &&
          !m.battle.finished &&
          !m.replay
        ) {
          this.panel = null;
          this.surrenderBattle = undefined;
          m.finishBattle();
        }
        this.render();
        break;
      case 'home':
        // A held Return home button can outlive the scouting phase that rendered it.
        if (m.battle?.started && !m.battle.finished && !m.replay) {
          this.show('surrender');
          break;
        }
        if (m.battle?.trial && this.previewReturn) {
          const origin = this.previewReturn;
          this.previewReturn = undefined;
          m.returnHome();
          this.resultShown = false;
          this.restorePanel(origin);
          break;
        }
        m.returnHome();
        this.panel = null;
        this.resultShown = false;
        this.render();
        break;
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
      case 'coach-name':
        if (!this.panel && m.state.openingStep === 11) {
          this.nameDialog = panels.NameDialog.open(m);
          if (this.nameDialog) this.show('change-name');
        }
        break;
      case 'coach-upgrade':
        if (!this.panel && m.state.openingStep === 12 && m.townhall && !m.townhall.upgradeEnd) {
          m.selected = m.townhall.id;
          this.pendingUpgrade = reviewUpgrade(m, m.townhall);
          this.show('building-upgrade');
        }
        break;
      case 'change-name':
        if (this.panel !== 'settings' || this.settingsRenderedState !== m.state) break;
        this.nameDialog = panels.NameDialog.open(m);
        if (this.nameDialog) this.show('change-name');
        break;
      case 'chief-next': {
        if (this.panel !== 'change-name' || !this.nameDialog ||
            this.actionSource !== this.modalEl.querySelector('.chief-next:enabled')) break;
        const result = this.nameDialog.advance(this.modalEl, m, arg);
        if (result === 'done') {
          this.closePanel();
          this.toast(nameText.NAME_CHANGED_SUCCESS);
        } else if (result === 'next') {
          this.render();
          this.modalEl.querySelector<HTMLInputElement>('#chief-input')?.focus();
        }
        break;
      }
      case 'deployment-size':
        if (this.panel === 'settings' && this.settingsRenderedState === m.state && !m.battle)
          this.show('deployment-size');
        break;
      case 'reset-deployment-size': {
        const slider = this.modalEl.querySelector<HTMLInputElement>('#deployment-size');
        if (slider && this.settingsInputCurrent(slider)) {
          updateDeploymentSize(slider, m.state.settings, true);
          m.settingAdjusted();
        }
        break;
      }
      case 'battle-fast-forward':
        m.toggleDefaultOnSetting('battleFastForward');
        break;
      case 'screen-shake':
        m.toggleDefaultOnSetting('screenShake');
        break;
      case 'hide-battle-decorations':
        m.toggleDefaultOnSetting('hideBattleDecorations');
        break;
      case 'two-row-deployment':
        m.state.settings.twoRowDeployment = !m.state.settings.twoRowDeployment;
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
      case 'compact-village':
        this.rosterExpanded = false;
        if (m.state.settings.compactVillage) delete m.state.settings.compactVillage;
        else m.state.settings.compactVillage = true;
        m.changed();
        break;
      case 'battery':
        m.toggleBatterySaver();
        break;
      case 'haptics':
        m.toggleHaptics();
        break;
      case 'fullscreen':
        // Requested inside the tap: browsers grant full screen only to a user gesture.
        if (!this.fullscreen.available || this.fullscreenPending) break;
        this.fullscreenPending = true;
        this.render();
        void this.fullscreen.toggle().then((ok) => {
          this.fullscreenPending = false;
          if (!ok && this.panel === 'settings') this.toast('Your browser did not allow full screen.');
          if (this.panel === 'settings') this.render();
        });
        break;
      case 'claim': {
        if (this.panel !== 'achievements') break;
        const [id, tier] = arg.split(',');
        const expected = Number(tier);
        const entry = m.achievements.find((a) => a.def.id === id);
        if (entry?.next && Number.isInteger(expected) && m.claimAchievement(id, expected)) {
          this.achievementReceipt = {
            id,
            tier: expected + 1,
            gems: entry.next.gems,
            xp: entry.next.xp,
          };
          this.audio.effect('Collect Diamonds', 'collect');
        }
        this.render();
        const card = this.modalEl.querySelector<HTMLElement>(`[data-achievement="${id}"]`);
        const heading = card?.querySelector<HTMLElement>('h3');
        // The card may move as it is no longer claimable; stay with that achievement.
        card?.scrollIntoView({ block: 'nearest' });
        heading?.focus({ preventScroll: true });
        break;
      }
      case 'offline-retry':
        if ((offlineStatus() === 'partial' || offlineStatus() === 'failed') && !retryOfflineWarm()) this.toast('Offline storage is not ready. Try again when the connection is available.');
        this.render();
        break;
      case 'import-cancel':
        if (this.applyingVillage) break;
        this.backupImportTicket++;
        this.pendingImport = null;
        this.pendingImportName = '';
        this.show('settings');
        this.modalEl.querySelector('.settings-body')?.scrollTo(0, this.backupSettingsScroll);
        this.modalEl.querySelector<HTMLButtonElement>('[data-action="import"]')?.focus();
        break;
      case 'import-confirm': {
        const data = this.pendingImport;
        if (this.panel !== 'import-confirm' || this.applyingVillage || !data || m.battle || data !== this.importReviewData || this.importReviewVillage !== m.state) {
          this.render();
          break;
        }
        this.pendingImport = null;
        this.startVillageApply('Keeping your previous village and restoring the backup…');
        void keepReplacedVillage(m.state).catch(() => false).then(kept => this.applyVillage(data,
          kept ? 'Village restored successfully. Undo it from Settings.' : 'Village restored successfully. The previous village could not be kept for Undo.',
        ));
        break;
      }
      case 'import-undo': {
        const replaced = replacedVillage();
        if (!replaced || m.battle || this.applyingVillage || replaced.at !== this.settingsRollbackAt) { this.render(); break; }
        this.startVillageApply('Restoring your previous village…');
        void this.applyVillage(replaced.state, 'Your previous village is back.').then(saved => {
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
        ).catch(() => this.toast('The backup could not be exported. Try again.'));
        break;
      }
      case 'import':
        document.querySelector<HTMLInputElement>('#import-file')!.click();
        break;
      case 'help-jump': {
        if (this.panel !== 'help' || !panels.GUIDE_TOPICS.some(topic => topic.key === arg)) break;
        const heading = this.modalEl.querySelector<HTMLElement>(`#help-${arg}`);
        heading?.scrollIntoView({ block: 'start' });
        heading?.focus({ preventScroll: true });
        break;
      }
      case 'tutorial':
        if (this.panel === 'help') this.closePanel();
        break;
      case 'skip-tutorial':
        m.skipTutorial();
        this.render();
        this.hudEl.querySelector<HTMLElement>('[data-action="help"]')?.focus({ preventScroll: true });
        break;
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
  private pendingImportName = '';
  private backupSettingsScroll = 0;
  private backupImportTicket = 0;
  private importReviewData: Save | null = null;
  private importReviewVillage?: Save;
  private applyingVillage = false;
  private applyingVillageMessage = '';
  private async import(file: File) {
    // Read requests are bound to the selected file and village. A later choice or
    // leaving the review must not let an older file reopen or replace the page.
    document.querySelector<HTMLInputElement>('#import-file')!.value = '';
    if (this.applyingVillage) return;
    if (this.model.battle) { this.toast('Return to your village before importing a backup.'); return; }
    const ticket = ++this.backupImportTicket;
    const current = this.model.state;
    const panel = this.panel;
    if (panel === 'import-confirm') {
      this.pendingImport = null;
      this.pendingImportName = '';
      this.render();
    }
    let data: Save | null = null;
    try {
      if (file.size <= MAX_SAVE_FILE_BYTES) data = parseSaveFile(await file.text());
    } catch { data = null; }
    if (ticket !== this.backupImportTicket || current !== this.model.state || panel !== this.panel || this.model.battle) return;
    if (!data) {
      this.toast(file.size > MAX_SAVE_FILE_BYTES ? 'That backup exceeds the 16 MB file limit.' : 'That backup is not a valid Crown & Clan village.');
      return;
    }
    // Review before anything is replaced.
    this.backupSettingsScroll = this.modalEl.querySelector('.settings-body')?.scrollTop ?? this.backupSettingsScroll;
    this.pendingImport = data;
    this.pendingImportName = file.name;
    this.show('import-confirm');
  }
  /** What a backup holds, beside the village it would replace. */
  private importConfirm() {
    const data = this.pendingImport;
    this.importReviewData = data;
    this.importReviewVillage = this.model.state;
    if (this.applyingVillage) return `<div class="modal-body import-review backup-applying" role="status" aria-live="polite" data-backup-state="applying"><h2 tabindex="-1">Restoring village</h2><p>${html(this.applyingVillageMessage)}</p><p>Keep this page open until the save finishes.</p></div>`;
    if (!data) return `<div class="modal-body import-review" data-backup-state="missing"><section class="backup-warning"><h2>No backup selected</h2><p>Choose a valid village backup from Settings. Your current village has not changed.</p></section></div><footer class="modal-footer backup-actions">${button('import-cancel','Back to Settings','game-btn stone')}</footer>`;
    const view = backupReviewView(this.model.state, data);
    const when = new Date(view.lastPlayed).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
    const labels: Record<string,string> = { gold: resource('gold'), elixir: resource('elixir'), dark: resource('dark'), gems: resource('gems') };
    return `<div class="modal-body confirm-body import-review" data-backup-state="review"><section class="backup-file-summary"><h2>Backup to restore</h2>${this.pendingImportName ? `<p class="backup-file-name">${html(this.pendingImportName)}</p>` : ''}<p>Last played ${html(when)}${view.earlier ? ' · Earlier than the current village' : ''}</p><p>Town Hall ${view.to.townhall} · ${n(view.to.buildings)} buildings and traps</p></section><table class="backup-comparison"><caption>Compare village progress</caption><thead><tr><th scope="col">Item</th><th scope="col">Current</th><th scope="col">Backup</th></tr></thead><tbody>${view.rows.map(row => `<tr data-backup-row="${row.key}" data-backup-changed="${row.changed}"><th scope="row">${labels[row.key] ?? ''}${html(row.label)}</th><td>${n(row.current)}</td><td>${n(row.backup)}${row.changed ? '<span class="visually-hidden"> (changed)</span>' : ''}</td></tr>`).join('')}</tbody></table><p class="backup-explanation">The backup replaces the whole village, including settings, army, research, timers and battle history. Stored recordings are not necessarily playable in this version.</p>${view.moved ? `<p class="backup-explanation">${n(view.moved)} building${view.moved === 1 ? ' was' : 's were'} moved to fit the current village grid during import.</p>` : ''}<section class="backup-warning"><h2>${icon('ShieldCheck',20)} Before replacing</h2><p>The game will try to keep your current village for Undo import in Settings. If this browser cannot save it, Undo may not be available. Cancel to export a separate copy first.</p></section></div><footer class="modal-footer backup-actions"><p>Replaces all village progress. Undo is not guaranteed.</p>${button('import-cancel','Cancel','game-btn stone')}${button('import-confirm',`${icon('Upload',18)} Replace village`,'game-btn orange','aria-description="Replace the current village with the selected backup"')}</footer>`;
  }
  private startVillageApply(message: string) {
    this.applyingVillage = true;
    this.applyingVillageMessage = message;
    this.backupImportTicket++;
    if (this.panel !== 'import-confirm') this.show('import-confirm');
    else this.render();
    this.modalEl.querySelector<HTMLElement>('.backup-applying h2')?.focus({ preventScroll: true });
  }
  /** Makes `data` the village: resets transient state, then saves it and says whether it stuck. */
  private async applyVillage(data: Save, done: string | Promise<string>) {
    this.model.state = data;
    this.model.starterFinalGrants = null;
    this.model.clearSlotHistory();
    this.presetNames.clear();
    this.recipeEditor = undefined;
    this.model.returnHome();
    this.model.initializeVillage();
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
    // Imports and Undo replace the army after boot. An installing worker
    // reads the new roster on takeover, an active one needs a fresh list.
    if (offlineStatus() !== 'unsupported') retryOfflineWarm();
    // A structural change keeps the timed save retrying until a write succeeds.
    this.model.changed();
    this.applyingVillage = false;
    this.applyingVillageMessage = '';
    this.pendingImportName = '';
    this.panel = null;
    this.render();
    this.hudEl.querySelector<HTMLElement>('[data-action="settings"]')?.focus({ preventScroll: true });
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
      this.openBuildingList(true);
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
      if (this.model.wallMove) {
        this.action('wall-place');
        return true;
      }
      this.scene.activateKeyCursor();
      // A selected building's card is keyboard-reachable at once.
      requestAnimationFrame(() =>
        this.contextEl
          .querySelector<HTMLElement>(
            this.model.editing
              ? '.editor-building [data-action^="move:"], .wall-context [data-action="info"]'
              : '.building-context [data-action="info"]',
          )
          ?.focus(),
      );
      return true;
    }
    return false;
  }
  /** Polite screen-reader announcement for keyboard map actions. */
  private announce(text: string) {
    const region = this.root.querySelector<HTMLElement>('#map-announcer');
    if (region) region.textContent = text;
  }
  private openBuildingList(focusSearch = false) {
    if (this.model.battle) return;
    this.show('buildings');
    if (focusSearch)
      this.modalEl
        .querySelector<HTMLInputElement>('#building-search')
        ?.focus({ preventScroll: true });
  }
  private setBuildingListFilter(field: HTMLInputElement | HTMLSelectElement) {
    if (field.id === 'building-search') {
      const query = field.value.slice(0, 64);
      if (query === this.buildingListFilter.query) return;
      this.buildingListFilter.query = query;
    } else {
      const category = field.value as BuildingListCategory;
      if (category !== 'All' && !panels.BUILDING_LIST_CATEGORIES.includes(category)) return;
      if (category === this.buildingListFilter.category) return;
      this.buildingListFilter.category = category;
    }
    this.patchBuildingListFilter(true);
  }
  /** Native text and select controls stay mounted while their values filter the rows. */
  private patchBuildingListFilter(resetScroll = false) {
    const modal = this.modalEl.querySelector<HTMLElement>('[data-panel="buildings"]');
    if (!modal) return;
    const { query, category } = this.buildingListFilter;
    const search = modal.querySelector<HTMLInputElement>('#building-search');
    const select = modal.querySelector<HTMLSelectElement>('#building-category');
    if (search && search.value !== query) search.value = query;
    if (select && select.value !== category) select.value = category;
    let total = 0,
      shown = 0;
    for (const group of Array.from(modal.querySelectorAll<HTMLElement>('[data-building-group]'))) {
      let count = 0;
      const categoryMatches = category === 'All' || group.dataset.buildingGroup === category;
      for (const entry of Array.from(
        group.querySelectorAll<HTMLElement>('[data-building-list-search]'),
      )) {
        total++;
        entry.hidden =
          !categoryMatches || !panels.matchesBuildingSearch(entry.dataset.buildingListSearch!, query);
        if (!entry.hidden) count++;
      }
      group.hidden = count === 0;
      shown += count;
      setText(group.querySelector('[data-building-group-count]'), n(count));
    }
    const reset = modal.querySelector<HTMLButtonElement>('[data-action="building-list-reset"]');
    if (reset) reset.disabled = !query && category === 'All';
    const empty = modal.querySelector<HTMLElement>('.building-list-empty');
    if (empty) empty.hidden = shown > 0;
    setText(
      modal.querySelector('[data-building-list-count]'),
      `Showing ${n(shown)} of ${n(total)} buildings`,
    );
    if (resetScroll) modal.querySelector('.building-list-body')?.scrollTo(0, 0);
  }
  /** Every owned building has its own stable row, even if there are many at the same level. */
  private buildingList() {
    const buildings = panels.sortedVillageBuildings(this.model.state.buildings);
    const groups = panels.BUILDING_LIST_CATEGORIES.map((category) => {
      const entries = buildings.filter((b) => BUILDINGS[b.kind].category === category);
      const rows = entries
        .map((b) => {
          const d = BUILDINGS[b.kind];
          const tile = panels.buildingListTile(b);
          const art = ownedPortrait(b);
          return `<li data-building-list-search="${html(panels.buildingListSearchText(b))}">${button(`select-building:${b.id}`, `<img class="building-list-art" src="${listPortrait(art)}" alt="" width="46" height="46" loading="lazy" decoding="async"><span class="building-list-copy"><b>${html(d.name)}</b><small>Level ${b.level} · ${tile}</small><span class="building-list-status" data-building-list-status></span></span>${icon('ChevronRight', 17)}`, 'building-list-item', `data-building-list-id="${b.id}" aria-label="Locate ${html(d.name)}, level ${b.level}, ${tile}"`)}</li>`;
        })
        .join('');
      return {
        category,
        count: entries.length,
        markup: `<section class="building-list-section" data-building-group="${category}" aria-labelledby="building-group-${category.toLowerCase()}"><h2 id="building-group-${category.toLowerCase()}">${category} <small data-building-group-count>${n(entries.length)}</small></h2><ul class="building-list">${rows}</ul></section>`,
      };
    });
    return `<div class="building-list-controls"><label class="building-search-label" for="building-search">Find a building<input id="building-search" type="text" inputmode="search" autocomplete="off" maxlength="64" placeholder="Name, level or tile"></label><label class="building-category-label" for="building-category">Category<select id="building-category"><option value="All">All (${n(buildings.length)})</option>${groups.map((g) => `<option value="${g.category}">${g.category} (${n(g.count)})</option>`).join('')}</select></label>${button('building-list-reset', 'Reset', 'game-btn stone building-list-reset', 'aria-label="Reset building filters" disabled')}<p class="building-list-count" role="status" data-building-list-count>Showing ${n(buildings.length)} of ${n(buildings.length)} buildings</p></div><div class="modal-body building-list-body" aria-label="Owned buildings">${groups.map((g) => g.markup).join('')}<p class="building-list-empty" hidden>No matching buildings. Change the search or category, or reset the filters.</p></div>`;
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
    if (this.root.inert) return;
    if (this.panel === 'change-name' && e.key === 'Enter' && !e.isComposing &&
        e.target instanceof HTMLInputElement && e.target.id === 'chief-input') {
      e.preventDefault();
      if (!e.repeat) this.modalEl.querySelector<HTMLButtonElement>('.chief-next:enabled')?.click();
      return;
    }
    if (e.key === 'Escape' && this.panel === 'heroes') {
      const picker = this.modalEl.querySelector<HTMLElement>('#hall-swap:popover-open');
      if (picker) {
        picker.hidePopover();
        e.preventDefault();
        return;
      }
      if (this.modalEl.querySelector('#hall-defence:not([hidden])')) {
        panels.toggleHallDefence(this.modalEl, this.model);
        e.preventDefault();
        return;
      }
    }
    if (e.key === 'Escape' && (this.resourceDetails.close() ||
      (!this.panel && !this.model.battle && this.treasuryDeposit.dismiss()))) {
      e.preventDefault();
      return;
    }
    if (this.model.moveAll && !this.panel) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.action('shift-cancel');
      }
      return;
    }
    if (this.model.editPhotoMode) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.action('edit-photo');
      }
      return;
    }
    if (e.target instanceof HTMLInputElement && e.target.id === 'replay-progress' &&
        ['Home','End','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key))
      this.replayRangeCancelled = false;
    if (
      !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey &&
      e.target instanceof HTMLElement && e.target.matches('[role="tab"]') &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
    ) {
      const tabs = Array.from(e.target.closest('[role="tablist"]')?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)') ?? []);
      const index = tabs.indexOf(e.target as HTMLButtonElement);
      if (index >= 0) {
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (index + (e.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
        const action = tabs[next].dataset.action;
        if (next !== index) tabs[next].click();
        // Many tabs rerender their catalog or destination. Focus the replacement,
        // not the old detached node, and scroll the active tab into reach.
        const control = Array.from(this.root.querySelectorAll<HTMLElement>('[role="tab"]')).find((tab) => tab.dataset.action === action && tab.getAttribute('aria-selected') === 'true');
        control?.focus({ preventScroll: true });
        control?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return;
      }
    }
    // Results are modal even though they do not set this.panel.
    const result = !!this.model.battle?.finished && !this.model.replay;
    if (e.key === 'Escape' && !this.panel && !result && this.model.wallMove) {
      e.preventDefault();
      this.action('cancel');
      return;
    }
    if (e.key === 'Escape' && !this.panel && !result && this.model.holdingBuildingForEdit) {
      e.preventDefault();
      this.scene.cancelEditorGesture();
      this.model.notify('Move canceled. The original position is kept.');
      document.getElementById('game')?.focus({ preventScroll: true });
      return;
    }
    if (
      e.key === 'Escape' &&
      !this.panel &&
      !result &&
      this.scene.keyCursor &&
      !this.cancelDrawerDrag
    ) {
      this.scene.toggleKeyCursor(false);
      this.announce('Map cursor off');
      return;
    }
    if (e.key === 'Escape' && (!result || this.panel === 'practice-restart')) {
      if (this.cameraExpanded && !this.panel) {
        this.cameraExpanded = false;
        this.render();
        this.hudEl.querySelector<HTMLElement>('.camera-toggle')?.focus();
        return;
      }
      if (this.cancelDrawerDrag) {
        e.preventDefault();
        this.action('cancel');
        return;
      }
      if (this.panel === 'campaign-scout') {
        this.returnFromScout();
      } else if (this.panel === 'practice-cargo') {
        this.returnFromPracticeCargo();
      } else if (this.panel === 'blacksmith' && this.nativeOrePurchase) {
        this.action('native-ore-cancel');
      } else if (this.panel) {
        this.closePanel();
      } else if (this.drawerPanel === 'shop' && this.closeShopInfo()) {
        e.preventDefault();
      } else if (this.drawerPanel === 'army' && this.armyOverviewReturn) {
        this.action('army-catalog');
      } else if (this.drawerPanel) {
        this.closeDrawer();
      } else if (
        this.model.placement ||
        this.model.decorationPlacement ||
        this.model.movingObstacle !== null
      )
        this.action('cancel');
      else if (this.model.editing) this.action('edit-done');
      else this.model.cancel();
    }
    if ((this.panel || result) && e.key === 'Tab') {
      const dialog =
        this.dealReview?.dialog ?? this.modalEl.querySelector<HTMLElement>('[role="dialog"]');
      const resultHeading = result && document.activeElement?.id === 'result-title';
      if (dialog) trapDialogTab(e, dialog, resultHeading);
    }
    if (this.panel || result || typingTarget(e.target instanceof Element ? e.target : null)) return;
    if (this.deploymentPager.navigate(e)) return;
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
    if (this.model.replay && !e.altKey && !e.ctrlKey && !e.metaKey &&
        e.target instanceof HTMLButtonElement && e.target.dataset.action === 'replay-speed' &&
        ['1', '2', '4'].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat && this.hudReplay === this.model.replay)
        this.model.setReplaySpeed(Number(e.key));
      return;
    }
    // Space activates a focused control (Restart, Back, speed); otherwise it pauses the replay.
    if (this.model.replay && e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      this.action('replay-pause');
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
    if (this.model.replay?.preview?.equipmentSlug) return;
    if (e.key === '+' || e.key === '=') this.scene.zoomBy(1.15);
    if (e.key === '-') this.scene.zoomBy(1 / 1.15);
  }
  render() {
    // A tapped map object can open a drawer without passing through an action.
    const drawer = this.drawerPanel;
    const openDrawer = () => {
      this.drawerPanel = drawer;
      this.render();
    };
    if (drawer && this.awaitPanels(openDrawer)) this.drawerPanel = null;
    // Rendering now satisfies any render already queued for the next frame.
    if (this.raf) {
      cancelAnimationFrame(this.rafId);
      this.raf = false;
    }
    // A structural update must not remove a control between press and release.
    if (this.pressedActions.size) {
      this.renderPending = true;
      this.updateLive();
      return;
    }
    this.renderPending = false;
    const m = this.model,
      b = m.battle;
    if (this.panel === 'object-decision' && !currentObject(m, this.objectReview)) {
      this.objectReview = undefined;
      this.panel = null;
      this.menuPath = new MenuPath();
    }
    if (
      this.panel === 'surrender' &&
      (!b?.started || b.finished || b !== this.surrenderBattle || m.replay)
    ) {
      this.panel = null;
      this.surrenderBattle = undefined;
      this.menuPath = new MenuPath();
    }
    const review = this.practiceReview;
    if (this.panel === 'practice-restart' && (!review || !practiceRestartAvailable(m, review.battle, review.mode))) {
      this.panel = null;
      this.practiceReview = undefined;
      this.menuPath = new MenuPath();
    }
    // A notice belongs to the mode that issued it. A village/Edit hint should
    // not cover a new battle, and a combat warning should not follow us home.
    // A guide warning expires as soon as the requested action changes.
    if (this.toastScope && (
      this.toastScope.battle !== b || this.toastScope.editing !== m.editing ||
      (this.toastScope.step && this.toastScope.step !== m.guideStep)
    ))
      this.toast('');
    if (this.replayScrubPointer !== null && m.replay) {
      this.updateLive();
      return;
    }
    const drawerBody = this.drawerMarkup ? this.drawerEl.querySelector('.drawer-body') : null;
    const previousStarterState =
      this.panel === 'starter'
        ? this.modalEl.querySelector<HTMLElement>('.starter-body')?.dataset.starterState
        : undefined;
    const armyDrawer = this.drawerPanel === 'army';
    let drawerScroll = armyDrawer ? 0 : (drawerBody?.scrollLeft ?? 0);
    let drawerScrollY = 0;
    const nextShopTab = this.drawerPanel === 'shop' ? this.tab : null;
    // A cancelled filtered pickup should return to the same project, including
    // its saved tab offset. A completed purchase ends that return path.
    if (!m.placement || m.moving !== null || b || this.panel || nextShopTab)
      this.filteredPickup = null;
    else if (this.renderedShopTab && isBuildFiltered(this.buildFilter))
      this.filteredPickup = m.placement;
    if (nextShopTab !== this.renderedShopTab) {
      if (this.renderedShopTab && drawerBody)
        this.shopTabScroll.set(this.renderedShopTab, drawerBody.scrollLeft);
      if (nextShopTab) drawerScroll = this.shopTabScroll.get(nextShopTab) ?? 0;
    }
    let drawerRebuilt = false;
    const categoryScroll = nextShopTab
      ? (this.drawerEl.querySelector('.shop-tabs')?.scrollLeft ?? 0)
      : 0;
    // Preserve the position across HUD rebuilds within a raid. A rematch can
    // replace the battle before the village HUD has had a chance to render.
    const armyScroll =
      b && b === this.hudBattle ? (this.hudEl.querySelector('.army-tray')?.scrollLeft ?? 0) : 0;
    const active = document.activeElement;
    const focused = focusMark(active);
    const expiredHeroCancel =
      this.heroCancelConfirm && !m.heroUpgradeCancellation(this.heroCancelConfirm)
        ? this.heroCancelConfirm
        : null;
    if (expiredHeroCancel) this.heroCancelConfirm = null;
    let rebuilt = false;
    if (b || m.editing || m.selected || m.placement) this.rosterExpanded = false;
    if (b || m.editing || this.drawerPanel) this.cameraExpanded = false;
    if (b || m.editing || m.wallMove) this.achievementNotice.clear();
    const replayOrigin = m.replay ? replayOriginFor(m) : '';
    const retainReplay = !!m.replay && this.hudReplay === m.replay &&
      this.hudReplayDuration === m.replay.duration &&
      this.hudEl.querySelector<HTMLElement>('[data-replay-origin]')?.dataset.replayOrigin === replayOrigin &&
      !!this.hudEl.querySelector('.replay-controls');
    // Time, status and seek controls are patched in place while a replay is mounted.
    if (!retainReplay) {
      const hudMarkup = b ? this.battleHUD() : this.homeHUD();
      const previous = this.hudMarkup;
      const patchHome =
        Array.isArray(hudMarkup) &&
        Array.isArray(previous) &&
        previous.length === hudMarkup.length &&
        this.hudEl.children.length === previous.length;
      if (
        m.replay ||
        (patchHome ? hudMarkup.some((part, i) => part !== previous[i]) : hudMarkup !== previous)
      ) {
        const startingBattle =
          !!b?.started && b === this.hudBattle && !!this.hudEl.querySelector('.scouting-hud-top');
        const tray = this.hudEl.querySelector<HTMLElement>('.editor-cards');
        if (!m.state.editorStored) this.inventoryScroll = 0;
        else if (tray) this.inventoryScroll = tray.scrollLeft;
        // Each village section is a single root. Keep independent targets mounted
        // through changes to a neighboring counter, timer or activity badge.
        if (patchHome) {
          hudMarkup.forEach((part, i) => {
            if (part !== previous[i]) this.hudEl.children[i].outerHTML = part;
          });
        } else if (startingBattle && typeof hudMarkup === 'string') {
          // The first drop changes the header and controls. Keep the scroll
          // position and focused card when the roster itself hasn't changed.
          const template = document.createElement('template');
          template.innerHTML = hudMarkup;
          const bottom = this.hudEl.querySelector('.battle-bottom');
          const strip = bottom?.querySelector('.deployment-strip');
          const next = template.content.querySelector('.deployment-strip');
          const actions = (root: Element) =>
            Array.from(root.querySelectorAll<HTMLElement>('[data-action]'), el => el.dataset.action).join('|');
          if (bottom && strip && next && actions(strip) === actions(next)) {
            const controls = next.parentElement!;
            next.remove();
            for (const el of Array.from(bottom.children)) if (el !== strip) el.remove();
            strip.before(...Array.from(controls.children));
            controls.remove();
            this.hudEl.querySelector('.scouting-hud-top')!.replaceWith(template.content);
          } else this.hudEl.replaceChildren(template.content);
        } else this.hudEl.innerHTML = typeof hudMarkup === 'string' ? hudMarkup : hudMarkup.join('');
        if (this.inventoryScroll) {
          const next=this.hudEl.querySelector<HTMLElement>('.editor-cards');
          if (next) next.scrollLeft=this.inventoryScroll;
        }
        if (m.replay) mountReplayHints(this.hudEl, this.model);
        if (b || this.hudBattle) this.deploymentPager.mount(this.hudEl, startingBattle);
        this.root.classList.toggle('village-view', !!this.hudEl.querySelector('.player-hud'));
        // The wallet may grow a new resource row without changing the selected card.
        this.anchorCard = null;
        rebuilt = true;
        this.syncLoops(this.hudEl);
        this.hudMarkup = hudMarkup;
      }
    }
    if (this.hasRendered && b !== this.hudBattle) {
      this.lastCountdownSec = -1;
      this.battleFeedback.reset(b?.stars);
      this.clouds.play(m.reducedMotion);
      this.audio.playCloudSweep();
    }
    this.hasRendered = true;
    const enteringBattle = b && b !== this.hudBattle;
    this.hudBattle = b;
    if (enteringBattle) {
      this.shownGuideStep = null;
      this.scene.scoutHudReady();
    }
    if (this.hudReplay !== m.replay) {
      this.replayRangeCancelled = false;
      this.replayInputAt = -Infinity;
    }
    this.hudReplay = m.replay;
    this.hudReplayDuration = m.replay?.duration;
    const contextMarkup = this.context();
    if (contextMarkup !== this.contextMarkup) {
      const oldCard = this.contextCard;
      const oldAnchor = oldCard?.dataset.anchor,
        oldTop = oldCard?.scrollTop ?? 0;
      this.contextEl.innerHTML = contextMarkup;
      const next = this.contextEl.querySelector<HTMLElement>('.building-context[data-anchor]');
      this.contextCard = next;
      if (next) prepareDecisionArt(next);
      if (next && next.dataset.anchor === oldAnchor && oldTop) next.scrollTop = oldTop;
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
    this.renderedShopTab = drawerMarkup ? nextShopTab : null;
    if (drawerMarkup && armyDrawer) {
      if (this.drawerParts?.fills) this.updateArmyFill(this.drawerParts.fills);
      updateLineup(this.drawerEl, m, hudAsset, heroRosterIcon);
    }
    this.drawerEl.classList.toggle('dragging', this.dragging);
    this.root.classList.toggle('drawer-open', !!this.drawerPanel && !b);
    const result = b?.finished && !m.replay;
    if (!result) {
      this.resultBattle = undefined;
      this.resultShown = false;
    }
    // The inset video locks the map but its controls belong to the HUD itself.
    const modal = !!this.panel || !!result;
    this.scene.uiBlocked = modal || !!m.replay?.preview?.equipmentSlug;
    if (this.scene.uiBlocked || b || m.editing) this.resourceDetails.close();
    else if (rebuilt) this.resourceDetails.position();
    this.hudEl.hidden = !!result;
    this.hudEl.inert = modal;
    const buildingShortcut = this.root.querySelector<HTMLButtonElement>('.skip-link');
    if (buildingShortcut) buildingShortcut.hidden = !!b || this.scene.uiBlocked;
    this.contextEl.inert = this.scene.uiBlocked;
    this.drawerEl.inert = this.scene.uiBlocked;
    this.canvasPlaceEl.inert = this.scene.uiBlocked;
    this.canvasPlacementBoxes = null;
    this.positionCanvasPlaceActions(this.scene.ghostScreenPoint());
    // These dialogs have live, in-place patches. Rebuilding the original markup
    // when a balance changes back would overwrite the cached quote without
    // updating its mounted button. Let updateLive below reconcile the same job.
    const sameOffer =
      this.panel === this.lastPanel &&
      !this.resultShown &&
      (this.isWorkQueue() ||
        (this.panel === 'trader' &&
          (this.dealReview || this.traderLayout === this.traderLayoutKey())) ||
        (this.panel === 'surrender' && this.surrenderBattle === b && !!this.modalMarkup) ||
        (this.panel === 'helper-review' && this.helperPrompt) ||
        (this.panel === 'work-potion' && this.potion) ||
        (this.panel === 'speedup' && this.speedup) ||
        (this.panel === 'treasure' && this.displayedPack &&
          this.displayedPack.reviewed === this.treasureConfirm?.reviewed) ||
        (this.panel === 'shortfall' && this.displayedOffer && this.model.shortfall &&
          this.displayedOffer.reviewed === this.shortfallReview)
      );
    const priorInventory = this.inventoryView;
    if (this.panel !== 'magic-items' || this.inventoryReview) this.inventoryView = undefined;
    const displayedPass = this.starterView;
    const modalMarkup = result && this.panel !== 'practice-restart' ? battleResultWindow(m, clock) : sameOffer ? this.modalMarkup
      : this.panel ? this.modal(this.panel) : '';
    if (modalMarkup !== this.modalMarkup) {
      const root = this.modalEl;
      const updatingOpenDialog =
        !!this.modalMarkup &&
        (result
          ? this.resultShown && this.resultBattle === b
          : this.panel !== null && this.panel === this.lastPanel);
      // Only a changed, already-open dialog needs scroll measurements.
      const scrollBody = updatingOpenDialog ? this.modalScrollBody() : null;
      const modalScroll = scrollBody?.scrollTop ?? 0;
      const catalogLeft = scrollBody?.matches('.research-grid') ? scrollBody.scrollLeft : 0;
      const rewardTrack =
        this.panel === 'starter'
          ? '.starter-track'
          : this.panel === 'journey'
            ? '.journey-track'
            : null;
      const trackScroll =
        updatingOpenDialog && rewardTrack
          ? (root.querySelector<HTMLElement>(rewardTrack)?.scrollLeft ?? 0)
          : 0;
      if (this.lastPanel === 'cookbook') {
        for (const strip of Array.from(
          root.querySelectorAll<HTMLElement>('.cookbook-body :is(.recipe-castle .quick-composition-strip, .recipe-lane > .quick-composition, .recipe-lineup)'),
        ))
          if (!strip.closest('[hidden]')) this.cookbookStripScroll.set(strip.id, strip.scrollLeft);
      }
      const patched =
        updatingOpenDialog &&
        !result &&
        (this.panel === 'campaign'
          ? this.campaignPanel.patch(this.modalEl, modalMarkup)
          : this.panel === 'magic-items' && !this.inventoryReview
            ? selectInventoryTile(root, priorInventory, this.inventoryView)
            : this.panel === 'practice-cargo'
              ? this.patchPracticeCargo()
              : false);
      if (!patched) {
        const restore = !updatingOpenDialog ? undefined
          : this.panel === 'blacksmith' ? panels.rememberEquipment(root)
          : this.panel === 'heroes' ? panels.rememberHeroGallery(root, m)
          : undefined;
        root.innerHTML = modalMarkup;
        restore?.();
      }
      this.observeCampaignMaps();
      // Updating research, settings or results must not fade/shrink an already open dialog.
      if (updatingOpenDialog || (this.lastPanel === 'speedup' && this.panel && !result))
        root.querySelectorAll<HTMLElement>('.modal, .modal-backdrop').forEach((el) => {
          el.style.animation = 'none';
        });
      this.modalMarkup = modalMarkup;
      if (this.panel === 'magic-items' && !this.inventoryReview) revealInventoryTile(this.modalEl);
      if (this.panel === 'battle-log') {
        for (const record of m.state.raidLog ?? []) {
          if (!this.expandedRaids.has(record)) continue;
          root.querySelector(`#raid-stats-${record.id}`)?.removeAttribute('hidden');
          root.querySelector(`#log-stats-${record.id}`)?.setAttribute('aria-expanded', 'true');
        }
      }
      if (this.panel === 'buildings') this.patchBuildingListFilter();
      if (this.panel === 'research') this.patchResearchFilter();
      if (this.panel === 'blacksmith' || this.panel === 'trader-equipment') this.modalEl.querySelector<HTMLElement>('.shop-tabs [aria-selected="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
      if (this.panel === 'cookbook') {
        this.patchCookbookFilter();
        for (const strip of Array.from(root.querySelectorAll<HTMLElement>('.cookbook-body :is(.recipe-castle .quick-composition-strip, .recipe-lane > .quick-composition, .recipe-lineup)')))
          strip.scrollLeft = this.cookbookStripScroll.get(strip.id) ?? 0;
      }
      // A different window starts at its own beginning; a live update must
      // not move the reader. Back/confirmation routes restore their own view.
      if (modalMarkup && (patched || catalogLeft || modalScroll))
        this.modalScrollBody()?.scrollTo(catalogLeft, modalScroll);
      if (this.panel === 'bonus-tiers') showCurrentBonus(this.modalEl);
      if (rewardTrack && updatingOpenDialog)
        this.modalEl.querySelector<HTMLElement>(rewardTrack)?.scrollTo(trackScroll, 0);
      if (this.panel === 'starter') updateStarterArrows(this.modalEl);
      else {
        this.starterView = undefined;
        this.starterCurrent = undefined;
      }
      rebuilt = true;
    } else if (this.panel === 'starter') {
      // An unchanged HTML string may describe an earlier storage balance.
      // Diff the next live update against the controls still on screen.
      this.starterView = displayedPass;
      this.starterCurrent = undefined;
    }
    // A Town Hall upgrade can change the selected pin's warning even when the
    // rest of the campaign markup is unchanged.
    if (this.panel === 'campaign') this.campaignPanel.refreshPin(this.modalEl, m);
    if (rebuilt) this.liveRefs = null;
    const armyTray = b ? this.hudEl.querySelector('.army-tray') : null;
    if (armyTray && armyTray.scrollLeft !== armyScroll) armyTray.scrollLeft = armyScroll;
    // A patched Army drawer keeps its scroll container. Reading and writing its offsets
    // forces layout on every troop edit, even while its position stays the same.
    if (drawerChanged && drawerMarkup && (!armyDrawer || drawerRebuilt)) {
      const body = this.drawerEl.querySelector('.drawer-body');
      if (body) {
        body.scrollLeft = drawerScroll;
        body.scrollTop = drawerScrollY;
      }
    }
    if (drawerChanged && nextShopTab) this.revealShopCategory(categoryScroll);
    this.positionContext();
    this.markCoachTarget();
    this.scheduleToastPosition();
    // Every step satisfied: retire the coaching for good.
    if (!m.state.tutorial && !b && completedTutorial(m)) {
      delete m.state.openingMissions;
      m.state.tutorial = true;
      this.toast('That is the whole loop, Chief. The valley is yours from here.');
    }
    if (!b && this.deferredResultToast) {
      this.toast(this.deferredResultToast);
      this.deferredResultToast = undefined;
    }
    const drawerSwitched = this.drawerPanel !== this.lastDrawer;
    this.lastDrawer = this.drawerPanel;
    if (this.isWorkQueue() && (this.lastPanel !== this.panel || rebuilt)) this.positionWorkQueue();
    if (this.panel === 'campaign' && this.lastPanel !== 'campaign') this.campaignPanel.position(this.modalEl);
    const panelChanged = this.panel !== this.lastPanel;
    this.lastPanel = this.panel;
    if (panelChanged && this.panel) {
      if (this.panel === 'surrender')
        this.modalEl.querySelector<HTMLElement>('[data-surrender-keep]')?.focus({ preventScroll: true });
      else if (this.panel !== 'bonus-tiers') this.modalEl.querySelector<HTMLElement>('.modal [data-action="close"]')?.focus();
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
    } else if (!panelChanged && focused && active && !active.isConnected && (result || this.panel || !this.scene.uiBlocked)) {
      // The focused control (or text field, with its caret) was rebuilt: focus its replacement.
      restoreFocusMark(focused);
      if (result && !this.modalEl.contains(document.activeElement))
        this.modalEl.querySelector<HTMLElement>('#result-title')?.focus({ preventScroll: true });
      if (this.panel === 'battle-log' && !this.modalEl.contains(document.activeElement)) {
        const record = active.closest<HTMLElement>('[data-raid-id]')?.dataset.raidId;
        (
          (record ? this.modalEl.querySelector<HTMLElement>(`#raid-title-${record}`) : null) ??
          this.modalEl.querySelector<HTMLElement>('#battle-log-heading')
        )?.focus({ preventScroll: true });
      }
      if (
        this.panel === 'merge-confirm' &&
        focused.action === 'merge-confirm' &&
        !this.modalEl.querySelector('[data-action="merge-confirm"]:enabled')
      )
        this.modalEl
          .querySelector<HTMLElement>('[data-action="merge-cancel"]')
          ?.focus({ preventScroll: true });
      if (
        this.panel === 'shortfall' &&
        active.hasAttribute('data-shortfall-primary') &&
        !this.modalEl.contains(document.activeElement)
      )
        this.focusShortfallAction();
      if (
        this.panel === 'campaign' &&
        focused.action &&
        !this.modalEl.contains(document.activeElement)
      ) {
        const index = focused.action.startsWith('attack:')
          ? Number(focused.action.slice(7))
          : focused.action.startsWith('campaign-scout:')
            ? Number(focused.action.slice(15))
            : -1;
        const target =
          index >= 0
            ? this.modalEl.querySelector<HTMLElement>(`[data-action="campaign-scout:${index}"]`)
            : null;
        (target ?? this.modalEl.querySelector<HTMLElement>('#campaign-filter'))?.focus({
          preventScroll: true,
        });
      }
      if (
        this.panel === 'campaign-scout' &&
        active.hasAttribute('data-scout-primary') &&
        !this.modalEl.contains(document.activeElement)
      )
        (
          this.modalEl.querySelector<HTMLElement>('[data-scout-primary]:enabled') ??
          this.modalEl.querySelector<HTMLElement>('.campaign-scout-actions button:enabled')
        )?.focus({ preventScroll: true });
      if (this.panel === 'practice-cargo' && !this.modalEl.contains(document.activeElement))
        this.modalEl
          .querySelector<HTMLElement>('[data-action="practice-cargo-back"]')
          ?.focus({ preventScroll: true });
      if (this.panel === 'buildings' && document.activeElement?.matches('.building-list-item'))
        document.activeElement.scrollIntoView({ block: 'nearest' });
      if (this.isWorkQueue() && active.closest('.work-queue')) {
        const queue = this.modalEl.querySelector('.work-queue');
        if (queue?.contains(document.activeElement))
          document.activeElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        else this.modalEl.querySelector<HTMLElement>('[data-action="close"]')?.focus({ preventScroll: true });
      }
    }
    if (
      this.panel === 'starter' &&
      previousStarterState === 'active' &&
      this.modalEl.querySelector<HTMLElement>('.starter-body')?.dataset.starterState === 'ended'
    ) {
      const target =
        this.modalEl.querySelector<HTMLElement>('#starter-final-heading') ??
        this.modalEl.querySelector<HTMLElement>('#starter-summary-heading');
      target?.scrollIntoView({ block: 'nearest' });
      target?.focus({ preventScroll: true });
    }
    if (result && (!this.resultShown || this.resultBattle !== b)) {
      this.resultShown = true;
      this.resultBattle = b;
      this.treasuryDeposit.queue(m.battleReceipt?.bonus?.deposit);
      // Keep home notifications out of the outcome and show the latest one on return.
      this.deferredResultToast ??= this.root.querySelector('#toast.show')?.textContent || undefined;
      this.toast('');
      presentResult(this.modalEl, m.reducedMotion);
      if ((b.result?.stars ?? 0) > 0) this.audio.play('victory');
      // A short viewport must open on the outcome, even when the actions are below the fold.
      this.modalEl.querySelector<HTMLElement>('#result-title')?.focus({ preventScroll: true });
    }
    this.treasuryDeposit.sync(!b && !this.panel && !this.drawerPanel && !m.editing);
    this.updateLive();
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
      sheet.children.length !== (prev.foot ? 3 : 2) ||
      !!prev.foot !== !!next.foot
    )
      return false;
    const [head, body, foot] = Array.from(sheet.children);
    if (body.children.length !== prev.items.length) return false;
    const tiles = Array.from(body.children);
    if (prev.head !== next.head) {
      if (this.drawerPanel === 'army') {
        // Replacing a select during its input event can stall WebKit's native picker.
        // Update the save state, capacity counters and filter values in place.
        const template = document.createElement('template');
        template.innerHTML = next.head;
        const save = head.querySelector<HTMLButtonElement>('.training-save');
        const nextSave = template.content.querySelector<HTMLButtonElement>('.training-save');
        if (save && nextSave && save.disabled !== nextSave.disabled) {
          save.disabled = nextSave.disabled;
          save.title = nextSave.title;
        }
        const categories = head.querySelector('.army-categories');
        const nextCategories = template.content.querySelector('.army-categories');
        if (categories && nextCategories && categories.outerHTML !== nextCategories.outerHTML)
          categories.replaceWith(nextCategories);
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
      patchFill(control, fill);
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
  private coach() {
    const step = villageCoach(this.model, this.drawerPanel, this.tab);
    if (!step) return '';
    const { number, target, reveal, body } = step;
    const stepCount = stepTotal(this.model);
    let mission = '';
    if (step.speedup !== undefined) {
      mission = button(
        step.action,
        `${resource('gems')} ${n(step.speedup)}`,
        'game-btn green coach-speedup',
        `aria-label="Review finishing the Cannon for ${step.speedup} gem${step.speedup === 1 ? '' : 's'}"`,
      );
    } else if (step.attack !== undefined) {
      mission = button(
        `coach-attack:${step.attack}`,
        html(openingButtons.attack),
        'game-btn orange coach-attack',
        'aria-description="Start the Payback attack"',
      );
    } else if (step.action) {
      const price =
        step.build && step.build !== 'townhall'
          ? buildPrice(step.build, this.model.countOf(step.build))
          : undefined;
      const label = price
        ? price.cost
          ? `${resource(price.resource)} ${n(price.cost)}`
          : 'Free'
        : step.build
          ? 'Upgrade'
          : 'Name';
      mission = button(
        step.action,
        label,
        `game-btn green ${step.build === 'cannon' ? 'coach-cannon' : 'coach-mission'}`,
        `aria-label="${html(step.title)}${price ? ` for ${n(price.cost)} ${price.resource}` : ''}"`,
      );
    }
    const defense = step.watch
      ? button(
          'goblin-raid',
          this.model.state.openingStep === 2
            ? html(openingButtons.defend)
            : `${icon('Play', 16)} Watch`,
          'game-btn orange coach-watch',
          'aria-description="Watch the opening practice raid; nothing is spent"',
        )
      : '';
    const shortcut = reveal
      ? button('coach-reveal', reveal, 'game-btn orange coach-reveal', 'hidden')
      : '';
    return `<section class="coach-banner" aria-label="Getting started, step ${number} of ${stepCount}" data-coach-step="${number}" data-coach="${html(target)}" data-instruction="${html(body)}"><span class="coach-step" aria-hidden="true">${number}<i>/${stepCount}</i></span><div class="coach-copy"><b>${step.title}</b><small>${html(body)}</small></div>${mission}${shortcut}${defense}${button('skip-tutorial', 'Skip', 'coach-skip', 'title="Dismiss getting started" aria-description="Dismiss getting started; your village progress is kept"')}</section>`;
  }
  /** Rings the control the current step is about, without touching its layout. */
  markCoachTarget() {
    const banner = this.hudEl.querySelector<HTMLElement>('[data-coach]');
    const hint =
      this.model.showBuilderHint &&
      !this.panel &&
      !this.drawerPanel &&
      !this.scene.uiBlocked &&
      !this.model.battle &&
      !this.model.editing &&
      !this.model.placement &&
      !this.model.decorationPlacement &&
      !this.model.selectedObstacle;
    const active = banner && !this.scene.uiBlocked;
    let target = active ? visibleCoachTarget(this.root, banner.dataset.coach ?? '') : undefined;
    if (hint) target = visibleCoachTarget(this.hudEl, '.worker-count');
    const reveal = banner?.querySelector<HTMLElement>('.coach-reveal');
    if (active && reveal) {
      let instruction = banner.dataset.instruction;
      if (!target) {
        const shop = this.drawerPanel === 'shop';
        const { query, show, family } = this.armyFilter;
        const filtered = shop ? this.tab !== 'All' || isBuildFiltered(this.buildFilter) : query || show !== 'all' || family !== 'all';
        if (filtered || this.drawerEl.querySelector(banner.dataset.coach!)) {
          target = reveal;
          instruction = shop ? 'Choose All to find a building.' : 'Show troops to reset the filters and find a unit.';
        } else {
          // Resetting an unfiltered catalog with no eligible tiles would loop.
          target = visibleCoachTarget(this.drawerEl, '[data-action="close-drawer"]');
          instruction = shop
            ? 'No building is ready to place. Check your resources and builders.'
            : 'No troop is available. Check your Barracks and Army Camps.';
        }
      }
      reveal.hidden = target !== reveal;
      setText(banner.querySelector('small'), instruction ?? '');
    }
    const announcer = this.root.querySelector('#coach-announcer');
    setText(
      announcer,
      hint && target
        ? 'Open Builders to see suggested upgrades and construction times.'
        : active
          ? `Step ${banner.dataset.coachStep} of ${stepTotal(this.model)}. ${banner.querySelector('b')?.textContent}. ${banner.querySelector('small')?.textContent}`
          : '',
    );
    for (const el of Array.from(this.root.querySelectorAll('.coach-target')))
      if (el !== target) el.classList.remove('coach-target');
    target?.classList.add('coach-target');
    // The pulse lives on its own element outside #hud: it animates only transform and
    // opacity (no per-frame repaint of box-shadow) and survives #hud rebuilds unrestarted.
    const ring = this.root.querySelector<HTMLElement>('#coach-ring');
    if (!ring) return;
    ring.toggleAttribute('data-builder-hint', hint && !!target);
    const rect = target ? target.getBoundingClientRect() : null;
    if (!rect || !rect.width || !rect.height) {
      ring.hidden = true;
      return;
    }
    const radius = getComputedStyle(target!).borderRadius;
    const next = `${Math.round(rect.left)}px,${Math.round(rect.top)}px,${Math.round(rect.width)}px,${Math.round(rect.height)}px,${radius}`;
    if (ring.hidden) ring.hidden = false;
    if (ring.dataset.box === next) return;
    ring.dataset.box = next;
    ring.style.setProperty('--coach-left', `${Math.round(rect.left)}px`);
    ring.style.left = `${Math.round(rect.left)}px`;
    ring.style.top = `${Math.round(rect.top)}px`;
    ring.style.width = `${Math.round(rect.width)}px`;
    ring.style.height = `${Math.round(rect.height)}px`;
    ring.style.borderRadius = radius;
  }
  private villageArmy() {
    const m = this.model;
    if (m.selected || m.selectedDecoration || m.placement || m.decorationPlacement || m.movingObstacle !== null || this.drawerPanel)
      return '';

    if (m.state.settings.compactVillage) return villageRoster(m, false, '');
    const { army, spells } = m.state;
    const troops = TROOP_ORDER.filter((k) => army[k] > 0)
      .map((k) => villageCard(m,k,army[k],hudAsset(k)))
      .join('');
    const magic = SPELL_ORDER.filter((k) => spells[k])
      .map((k) => villageCard(m,k,spells[k],hudAsset(k)))
      .join('');

    const squads = SQUAD_KEYS.filter(k => army[k]).map(k => squadCard(m, k)).join('');
    return villageRoster(m, this.rosterExpanded, this.rosterCards() + troops + squads + magic);
  }
  private homeHUD() {
    const m = this.model,
      s = m.state;
    if (m.wallMove) return this.editorHeader('preview');
    if (m.editing) return this.editHUD();
    if (m.wallAxis && m.selectedWalls.length > 1) return this.editorHeader('row');
    const passReady = m.starterActive ? m.starterClaimable : 0;
    const roster = this.villageArmy();
    const awards = m.achievements;
    const ready = awards.reduce((count, entry) => count + Number(entry.ready), passReady);
    this.achievementNotice.observe(
      m, awards, this.panel === 'achievements',
      !this.panel && !this.drawerPanel && !m.placement && !m.selected,
    );
    return [
      villageProfile(m, hudAsset('townhall', m.townhallLevel)),
      `<div class="village-status"><div class="status-chips">${workerCounter(m)}<button data-action="help" aria-label="How to play" title="How to play">${icon('Info', 20)} <b>Village guide</b></button></div></div>`,
      villageWallet(m),
      villageActivities(m, ready),
      `<div class="right-tools"><button class="hud-art-button square-btn village-store" data-action="resource-shop" aria-label="Shop for resources" title="Open Treasure">${villageFace('shop')}</button><button class="hud-art-button square-btn small native-settings-btn" data-action="settings" aria-label="Settings" title="Settings">${villageFace('settings')}</button><button class="square-btn camera-toggle" data-action="toggle-camera" aria-label="Camera controls" title="Camera controls" aria-controls="village-camera" aria-expanded="${this.cameraExpanded}">${icon('LocateFixed', 24)}</button><div class="camera-tools" id="village-camera"><button data-action="zoom-in" aria-label="Zoom in">${icon('Plus', 20)}</button><button data-action="recenter" aria-label="Center village">${icon('LocateFixed', 18)}</button><button data-action="zoom-out" aria-label="Zoom out">${icon('Minus', 20)}</button></div></div>`,
      `<div class="bottom-left"><button class="hud-art-button attack-btn" data-action="campaign">${m.starBonusUnlocked ? '<i class="battle-bonus-counter" aria-hidden="true"></i>' : ''}${villageFace('battle', NATIVE_CAMPAIGN.some((_, i) => !s.nativeCampaign?.stars[i] && this.model.campaignOpen(i) && !campaignPending(i)) ? '!' : undefined)}</button>${roster && m.starterActive ? starterLauncher(passReady, s.starterHint === 'launcher' && !m.showBuilderHint && !this.panel && !this.drawerPanel) : ''}</div>`,
      `<div class="bottom-center">${roster}</div>`,
      `<div class="bottom-right">${collectShortcut()}<button class="hud-art-button shop-btn ${this.drawerPanel === 'shop' ? 'open' : ''}" data-action="shop">${villageFace('build')}</button></div>`,
      this.coach(),
      `<div class="control-hint">Drag to explore <span>·</span> Scroll to zoom <span>·</span> Click a building</div>`,
    ].filter(Boolean);
  }
  private editorHeader(mode: 'edit' | 'preview' | 'row' | 'shift' = 'edit') {
    const slot = this.model.state.editorSlot;
    const label =
      mode === 'preview'
        ? 'Wall row preview'
        : mode === 'shift'
          ? 'Move All'
          : mode === 'row'
            ? 'Wall row selected'
            : slot === undefined ? 'Edit village' : html(this.model.layouts[slot].name);
    const status =
      mode === 'preview'
        ? 'Free move · Preview only'
        : mode === 'shift'
          ? 'Move buildings one tile at a time'
          : mode === 'row'
            ? this.wallWallet()
            : 'Drag buildings or select one to move';
    return `<header class="editor-header"><div class="editor-heading" id="editor-heading" tabindex="-1"><b>${label}</b><small data-editor-status>${html(status)}</small></div><div class="camera-tools editor-camera" role="group" aria-label="Village camera"><button data-action="zoom-in" aria-label="Zoom in">${icon('Plus', 20)}</button><button data-action="recenter" aria-label="Center village">${icon('LocateFixed', 18)}</button><button data-action="zoom-out" aria-label="Zoom out">${icon('Minus', 20)}</button></div></header>`;
  }
  private wallWallet() {
    const s = this.model.state;
    return `Gold ${n(s.gold)} · Elixir ${n(s.elixir)} · Gems ${n(s.gems)}`;
  }
  private editHUD() {
    const m = this.model;
    if (m.editPhotoMode)
      return button(
        'edit-photo',
        '',
        'photo-exit-btn',
        'aria-label="Exit Photo Mode" title="Exit Photo Mode (Esc)"',
      );
    const history = m.editHistory;
    const pending = m.editorPlacementPending;
    const facts = (verb: 'undo' | 'redo') =>
      `${history[verb]} ${history[verb] === 1 ? 'step' : 'steps'} available`;
    if (m.moveAll) return this.editorHeader('shift') + villageShiftControls(m.moveAll);
    const views =
      pending || m.selected !== null || m.selectedDecoration
        ? ''
        : editorViews(m, this.editorCollapsed);
    return `${this.editorHeader()}${views}<nav class="edit-toolbar" aria-label="Village editor controls">
      ${button('undo', `${icon('Undo2', 20)}<span>Undo</span>`, 'game-btn stone edit-tool', `${m.canUndo && !pending ? '' : 'disabled'} aria-description="${pending ? 'Finish the current preview first' : facts('undo')}" title="Undo · Ctrl/⌘+Z"`)}
      ${button('redo', `${icon('Redo2', 20)}<span>Redo</span>`, 'game-btn stone edit-tool', `${m.canRedo && !pending ? '' : 'disabled'} aria-description="${pending ? 'Finish the current preview first' : facts('redo')}" title="Redo · Ctrl/⌘+Shift+Z"`)}
      ${m.state.editorSlot !== undefined || (m.state.editorStored && views) ? '' : button('layouts', `${icon('LayoutGrid', 20)}<span>Layouts</span>`, 'game-btn blue edit-tool', 'aria-label="Saved layouts"' + (m.state.editorStored ? ' disabled' : ''))}
      ${views || pending ? '' : finishEditor(m)}
    </nav>${views && m.state.editorStored ? editorTray(m) : ''}`;
  }
  private siegeUnavailable(kind: DeployTroopKind) {
    return !!this.model.battle?.siegeDeployed && isSiege(kind);
  }
  private carriedTroop(kind: DeployTroopKind) {
    const siege = this.model.deployedSiege;
    if (siege?.kind === kind) return this.siegeReleaseCard(siege);
    return deploymentCard(this.model, kind, isSplitHog(kind) ? RECALL_CARD_ART[kind] : hudAsset(kind));
  }

  private deploymentCards(b: Battle, heroes: ReturnType<typeof heroDeck>) {
    const lesson = b.fixedArmy && !this.model.replay && (b.trial ?? practiceLevelAt(b.index));
    if (lesson) return lesson.lineup.map((card) => {
      if ('hero' in card) {
        const hero = heroes.find((entry) => entry.view.kind === card.hero);
        return hero ? heroCard(hero) : '';
      }
      if ('troop' in card) return this.carriedTroop(card.troop);
      return deploymentCard(this.model, card.spell, hudAsset(card.spell));
    }).join('');
    const troops = TROOP_ORDER.filter(k => b.carriedArmy[k] > 0);
    const recalled = SPLIT_HOG_KINDS.filter(k => b.recalledSplits?.[k] !== undefined);
    const spells = SPELL_ORDER.filter(k => b.carried[k]);
    return heroes.map(heroCard).join('') +
      [...troops, ...recalled].map(k => this.carriedTroop(k)).join('') +
      SQUAD_KEYS.filter(k => b.carriedArmy[k]).map(k => squadCard(this.model, k)).join('') +
      (spells.length ? '<span class="tray-divider"></span>' : '') +
      spells.map(k => deploymentCard(this.model, k, hudAsset(k))).join('');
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
    const issue = this.model.guideAbilityIssue({ troop: unit.kind as TroopKind });
    const title =
      issue ??
      (loaded
        ? `Destroy ${name} now and deploy its cargo.`
        : `Destroy ${name} now. Already released troops and shots remain active.`);
    const health = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
    return `<button class="troop-card siege-release-card" data-action="siege-end" data-siege-kind="${unit.kind}" data-siege-id="${unit.id}" data-card-state="${issue ? 'guide-locked' : loaded ? 'cargo-ready' : 'siege-active'}" aria-label="End ${name}${loaded ? ' and release cargo' : ''}" aria-description="${html(title)}" title="${html(title)}" ${issue ? 'disabled' : ''}><span class="deployment-face" data-slot="siege"><span class="tray-identity">${html(name.split(' ').at(-1)!)}</span><img src="${siegeIcon(unit.kind as TroopKind, 'release')}" alt="" draggable="false">${deploymentLevel(level)}${deploymentMeter(name + ' health', health)}<span class="troop-name">${issue ? 'Follow guide' : label}</span></span></button>`;
  }
  /** The Crafting Station card opens its panel. */
  private craftingButton(b: Building) {
    if (b.kind !== 'craftingstation') return '';
    return buildingButton(
      'seasonal_defence',
      `crafting:${b.id}`,
      `<span>${b.crafted ? craftedName(b.crafted) : 'Choose a defense'}</span><small>Crafting</small>`,
      'game-btn',
    );
  }
  /** Crafting Station id the open panel belongs to. */
  private craftingStation: number | null = null;
  private activeCraftingStation() {
    return this.model.state.buildings.find(
      (b) => b.id === this.craftingStation && b.kind === 'craftingstation',
    );
  }
  private focusCraftCard(kind: CraftedKind) {
    const heading = this.modalEl.querySelector<HTMLElement>(`#craft-heading-${kind}`);
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  }
  private focusCraftModule(kind: CraftedKind, module: number, action?: string) {
    const row = this.modalEl.querySelector<HTMLElement>(
      `[data-crafted-module="${kind}-${module}"]`,
    );
    const target =
      (action && row?.querySelector<HTMLElement>(`[data-action="${action}"]:enabled`)) ||
      row?.querySelector<HTMLElement>('h4');
    target?.scrollIntoView({ block: 'nearest' });
    target?.focus({ preventScroll: true });
  }
  private craftingModuleNote(view: ReturnType<typeof craftingModuleView>, b: Building) {
    const m = this.model;
    const q = view.quote;
    if (!q || view.state === 'maximum') return 'Module fully upgraded.';
    switch (view.state) {
      case 'running':
        return 'Paid · one builder is working on this module.';
      case 'gate':
        return `Requires Town Hall ${q.townHall}. Your Town Hall is level ${m.townhallLevel}.`;
      case 'station-busy': {
        const job = panels.craftingRunningJob(b);
        return job
          ? `Finish ${craftedName(job.kind)}: ${craftedModules(job.kind)[job.module].name} first.`
          : 'The station already has a builder job.';
      }
      case 'builders':
        return 'All builders are busy.';
      case 'storage':
        return `Storage holds only ${n(view.capacity)} ${GEM_TEXTS[q.resource]}. Upgrade storage before starting.`;
      case 'short':
        return `Need ${n(view.missing)} more ${GEM_TEXTS[q.resource]}. Estimated ${n(view.gems)} gems; you have ${n(m.state.gems)}. Review before paying.`;
      default:
        return `After starting: ${n(view.balance - q.cost)} ${GEM_TEXTS[q.resource]} remaining.`;
    }
  }
  private craftingModuleActionLabel(view: ReturnType<typeof craftingModuleView>) {
    return view.state === 'short'
      ? 'Review gems'
      : `Upgrade to level ${view.quote?.level ?? view.level}`;
  }
  private craftingModuleAriaLabel(
    view: ReturnType<typeof craftingModuleView>,
    kind: CraftedKind,
    module: number,
  ) {
    const target = `${craftedName(kind)} ${craftedModules(kind)[module].name} to level ${view.quote?.level ?? view.level}`;
    return view.state === 'short' ? `Review gems for ${target}` : `Upgrade ${target}`;
  }
  private craftingFinishNote(b: Building) {
    const short = this.model.finishCost(b) - this.model.state.gems;
    return short > 0
      ? `Need ${n(short)} more gems to finish now.`
      : this.model.booksFor({ building: b.id }).length
        ? 'Finish now with gems or the available Book.'
        : 'Finish now with gems.';
  }
  private patchCrafting() {
    const m = this.model,
      b = this.activeCraftingStation();
    if (!b) return;
    setText(this.modalEl.querySelector('[data-craft-gems]'), n(m.state.gems));
    setText(
      this.modalEl.querySelector('[data-craft-builders]'),
      `${Math.max(0, m.builders - m.busy)} / ${m.builders}`,
    );
    for (const kind of CRAFTED_KINDS)
      for (let module = 0; module < 3; module++) {
        const row = this.modalEl.querySelector<HTMLElement>(
          `[data-crafted-module="${kind}-${module}"]`,
        );
        if (!row) continue;
        const view = panels.craftingModuleView(m, b, kind, module);
        row.dataset.craftState = view.state;
        setText(row.querySelector('[data-craft-balance]'), n(view.balance));
        setText(row.querySelector('[data-craft-capacity]'), n(view.capacity));
        setText(row.querySelector('[data-craft-note]'), this.craftingModuleNote(view, b));
        const upgrade = row.querySelector<HTMLButtonElement>(
          `[data-action="craft-module:${kind}-${module}"]`,
        );
        if (upgrade) {
          upgrade.disabled = !view.canRequest;
          upgrade.classList.toggle('green', view.state === 'ready');
          upgrade.classList.toggle('blue', view.state === 'short');
          upgrade.classList.toggle('stone', !view.canRequest);
          setText(
            upgrade.querySelector('[data-craft-label]'),
            this.craftingModuleActionLabel(view),
          );
          upgrade.setAttribute('aria-description', this.craftingModuleNote(view, b));
          upgrade.setAttribute('aria-label', this.craftingModuleAriaLabel(view, kind, module));
        }
        if (view.state === 'running') {
          setText(
            row.querySelector('[data-crafting-timer]'),
            time((buildingFinishAt(m, b) - m.clock) / 1000),
          );
          const progress = row.querySelector<HTMLProgressElement>('[data-craft-progress]');
          if (progress) progress.value = this.contextJobProgress(b);
          const finish = row.querySelector<HTMLButtonElement>(
            `[data-action="craft-finish:${kind}-${module}"]`,
          );
          if (finish) {
            const cost = m.finishCost(b);
            finish.disabled = m.state.gems < cost;
            finish.classList.toggle('green', !finish.disabled);
            finish.classList.toggle('stone', finish.disabled);
            setText(finish.querySelector('[data-craft-finish-cost]'), n(cost));
            finish.setAttribute(
              'aria-label',
              `Finish ${craftedName(kind)} ${craftedModules(kind)[module].name} for ${n(cost)} gems`,
            );
          }
          setText(row.querySelector('[data-craft-finish-note]'), this.craftingFinishNote(b));
        }
      }
  }
  /** Each defense has independent permanent levels; only the placed defense is active. */
  private crafting() {
    const m = this.model;
    const b = this.activeCraftingStation();
    if (!b || b.constructing) {
      const existing = b ?? m.state.buildings.find((v) => v.kind === 'craftingstation');
      return `<div class="modal-body crafting-body"><section class="crafting-empty"><span class="helper-glyph">${icon('Hammer', 30)}</span><h2>${b?.constructing ? 'Crafting Station under construction' : existing ? 'Choose the station in your village' : 'Crafting Station is not built'}</h2><p>${b?.constructing ? `Module work opens once the station is complete.${b.upgradeEnd ? ` Time remaining: <b data-upgrade="${b.id}">${time((buildingFinishAt(m, b) - m.clock) / 1000)}</b>.` : ''}` : existing ? 'Open the available Crafting Station to select a defense.' : m.townhallLevel < CRAFTING_STATION.townHall ? `Available at Town Hall ${CRAFTING_STATION.townHall}. Your Town Hall is level ${m.townhallLevel}.` : 'Place the free Crafting Station from the Shop.'}</p>${existing ? (b ? button(`select-building:${b.id}`, 'Locate station', 'game-btn blue') : button(`crafting:${existing.id}`, 'Open Crafting Station', 'game-btn blue')) : m.townhallLevel < CRAFTING_STATION.townHall ? button('progression', 'Town Hall progression', 'game-btn blue') : this.facilityLink()}</section></div>`;
    }
    const running = panels.craftingRunningJob(b);
    const cards = CRAFTED_KINDS.map((kind) => {
      const levels = panels.craftingLevels(b, kind),
        on = b.crafted === kind;
      const title = craftedName(kind);
      const summary = panels.craftingDefenseSummary(b, kind);
      const modules = craftedModules(kind)
        .map((mod, i) => {
          const view = panels.craftingModuleView(m, b, kind, i),
            q = view.quote;
          const id = `${kind}-${i}`;
          const running = view.state === 'running';
          const facts = q
            ? `<div class="crafted-values"><div><small>Current</small><b>${html(view.currentValue)}</b></div><span aria-hidden="true">${icon('ArrowRight', 16)}</span><div><small>${running ? 'After work' : `Level ${q.level}`}</small><b>${html(view.nextValue!)}</b></div></div>`
            : `<p class="crafted-max-value">${html(view.currentValue)}</p>`;
          const cost =
            q && !running
              ? `<div class="crafted-quote"><span>${resource(q.resource)} <b>${n(q.cost)} ${GEM_TEXTS[q.resource]}</b></span><span>${icon('Clock3', 15)} ${time(q.seconds)}</span><span>Town Hall ${q.townHall}</span></div><small class="crafted-wallet">Available <b data-craft-balance>${n(view.balance)}</b> · Storage <b data-craft-capacity>${n(view.capacity)}</b></small>`
              : '';
          const finishCost = running ? m.finishCost(b) : 0;
          const book = running ? m.booksFor({ building: b.id })[0] : undefined;
          const action = running
            ? `<div class="crafted-job"><span class="crafted-state">${icon('Clock3', 15)} <b data-crafting-timer>${time((buildingFinishAt(m, b) - m.clock) / 1000)}</b> left</span>${b.upgradeStart !== undefined ? `<progress max="100" value="${this.contextJobProgress(b)}" data-craft-progress aria-label="Module upgrade progress"></progress>` : ''}<div class="crafted-job-actions">${button(`craft-finish:${id}`, `Finish ${gem} <span data-craft-finish-cost>${n(finishCost)}</span>`, `game-btn ${m.state.gems >= finishCost ? 'green' : 'stone'}`, `data-craft-level="${view.level}" ${m.state.gems >= finishCost ? '' : 'disabled'} aria-label="Finish ${html(title)} ${html(mod.name)} for ${n(finishCost)} gems" aria-describedby="craft-finish-note-${id}"`)}${book ? button(`craft-book:${id}`, `${icon('BookOpen', 17)} ${html(MAGIC_ITEMS[book].name)} (${m.magicItemCount(book)})`, 'game-btn blue', `data-craft-level="${view.level}" aria-label="Finish ${html(title)} ${html(mod.name)} with ${html(MAGIC_ITEMS[book].name)}"`) : ''}</div><small id="craft-finish-note-${id}" data-craft-finish-note>${html(this.craftingFinishNote(b))}</small></div>`
            : q
              ? button(
                  `craft-module:${id}`,
                  `<span data-craft-label>${html(this.craftingModuleActionLabel(view))}</span>`,
                  `game-btn ${view.state === 'ready' ? 'green' : view.state === 'short' ? 'blue' : 'stone'}`,
                  `data-craft-level="${view.level}" ${view.canRequest ? '' : 'disabled'} aria-label="${html(this.craftingModuleAriaLabel(view, kind, i))}" aria-description="${html(this.craftingModuleNote(view, b))}" aria-describedby="craft-note-${id}"`,
                )
              : '<span class="crafted-state crafted-max">Max level</span>';
          return `<li class="crafted-module" data-crafted-module="${id}" data-craft-state="${view.state}"><div class="crafted-module-info"><h4 tabindex="-1">${html(mod.name)} <span>Level ${view.level} / ${MODULE_MAX_LEVEL}</span></h4>${facts}${q && view.nextTier > view.tier ? `<small class="crafted-tier-note">Next module level unlocks visual tier ${view.nextTier} at total level ${view.nextTotal}.</small>` : ''}</div><div class="crafted-module-payment">${cost}<p id="craft-note-${id}" data-craft-note>${html(this.craftingModuleNote(view, b))}</p>${action}</div></li>`;
        })
        .join('');
      return `<article class="crafted-card ${on ? 'on' : ''}" data-crafted="${kind}"><header><img src="${craftedArt(kind, craftedArtTier(kind, levels))}" alt="" width="72" height="72"><div><h3 id="craft-heading-${kind}" tabindex="-1">${html(title)}</h3><small>Level ${craftedLevel(levels)} / 30 · Visual tier ${craftedArtTier(kind, levels)} / 4</small></div>${on ? `<span class="crafted-state on">${icon('Check', 16)} On the platform</span>` : button(`craft-choose:${kind}`, 'Place', 'game-btn blue', `aria-label="Place ${html(title)} on the platform"`)}</header><div class="crafted-combat"><p>Ground and air · ${summary.range} tile range · ${summary.stats.attackSeconds}s per attack</p><small>${html(summary.detail)}</small></div><ul>${modules}</ul></article>`;
    });
    return `<div class="crafting-toolbar"><div><b>${b.crafted ? html(craftedName(b.crafted)) : 'Empty platform'}</b><span>${icon('Hammer', 15)} <b data-craft-builders>${Math.max(0, m.builders - m.busy)} / ${m.builders}</b> builders free</span><span>${gem} <b data-craft-gems>${n(m.state.gems)}</b></span></div><nav aria-label="Jump to crafted defense">${CRAFTED_KINDS.map((kind) => button(`craft-jump:${kind}`, html(craftedName(kind)), 'game-btn stone')).join('')}</nav></div><div class="modal-body crafting-body"><section class="crafting-overview"><p>${b.crafted ? `${html(craftedName(b.crafted))} is defending your village.` : `The empty platform has ${n(CRAFTING_STATION.hp)} hitpoints and does not attack.`} Switching is instant and free; every defense retains its own module levels.</p><p>${running ? `In progress: <b>${html(craftedName(running.kind))} · ${html(craftedModules(running.kind)[running.module].name)}</b>. You may switch the placed defense while this work continues.` : 'One module can be upgraded at a time. Each upgrade needs a free builder.'}</p>
      <p class="crafting-stones"><img src="/${SPARKY.assets.stone.path}" alt="">+${SPARKY.module} ${html(SPARKY.texts.name)} per completed module · ${n(m.state.sparkyStones ?? 0)} held</p></section>${cards.join('')}</div>`;
  }
  /** "Keep assigned until upgrade is complete" for the next assignment of each helper. */
  private helperRepeat: Record<HelperKind, boolean> = {
    builder: false,
    lab: false,
    alchemist: false,
  };
  /** The Alchemist's chosen conversion; a null amount means as much as she can take. */
  private prospector = new ProspectorView();
  private alchemyFrom: ConvertResource = 'gold';
  private alchemyTo: ConvertResource = 'elixir';
  private alchemyAmount: number | null = null;
  private alchemyPreview() {
    return conversionQuote(this.model, this.alchemyFrom, this.alchemyTo, this.alchemyAmount);
  }
  private reviewHelper(review: HelperReview | undefined) {
    if (this.panel !== 'helpers' || !review) return;
    this.toast('');
    this.helperPrompt = { review, origin: this.capturePanel('helpers') };
    this.show('helper-review');
  }
  private focusHelperCard(kind: HelperKind | 'prospector', preferredAction?: string) {
    const card = this.modalEl.querySelector<HTMLElement>(
      kind === 'prospector' ? '[data-prospector]' : `[data-helper="${kind}"]`,
    );
    const target =
      (preferredAction &&
        card?.querySelector<HTMLElement>(`[data-action="${preferredAction}"]:enabled`)) ||
      card?.querySelector<HTMLElement>('h3');
    target?.scrollIntoView({ block: preferredAction ? 'nearest' : 'start' });
    target?.focus({ preventScroll: true });
  }
  /** Keep the control and live quote in sync without remounting the slider. */
  private patchAlchemy() {
    const slider = this.modalEl.querySelector<HTMLInputElement>('#alchemy-amount');
    if (!slider) return;
    const q = this.alchemyPreview();
    if (slider.max !== String(q.max)) slider.max = String(q.max);
    if (slider.value !== String(q.take)) slider.value = String(q.take);
    slider.disabled = q.max === 0;
    slider.setAttribute(
      'aria-valuetext',
      `${n(q.take)} ${conversionResourceName(this.alchemyFrom)}`,
    );
    for (const [key, value] of Object.entries({
      in: q.take,
      out: q.out,
      kept: q.kept,
      lost: q.lost,
      balance: q.balance,
      room: q.room,
      max: q.max,
    }))
      setText(this.modalEl.querySelector(`[data-alchemy-${key}]`), n(value));
    this.modalEl.querySelector('[data-alchemy-warn]')?.toggleAttribute('hidden', q.lost === 0);
    this.modalEl.querySelector('[data-alchemy-zero]')?.toggleAttribute('hidden', q.take > 0);
    const convert = this.modalEl.querySelector<HTMLButtonElement>(
      '[data-action="alchemy-convert"]',
    );
    if (convert) convert.disabled = q.take === 0;
  }
  private alchemy() {
    const name = conversionResourceName;
    const choice = (verb: string, r: ConvertResource, on: boolean, disabled = false) =>
      button(
        `${verb}:${r}`,
        `${resource(r)} <span>${name(r)}</span>`,
        `alchemy-choice ${on ? 'on' : ''}`,
        `aria-pressed="${on}" ${disabled ? 'disabled title="Cannot convert to the same resource"' : ''}`,
      );
    const q = this.alchemyPreview();
    return `<section class="alchemy-form" aria-label="Resource conversion"><small class="helper-heading">Choose a resource to convert:</small><div class="alchemy-row" role="group" aria-label="Source resource">${CONVERT_RESOURCES.map((r) => choice('alchemy-from', r, r === this.alchemyFrom)).join('')}</div><small class="helper-heading">Convert ${name(this.alchemyFrom)} to:</small><div class="alchemy-row" role="group" aria-label="Destination resource">${CONVERT_RESOURCES.map((r) => choice('alchemy-to', r, r === this.alchemyTo, r === this.alchemyFrom)).join('')}</div><div class="alchemy-balances"><span>Available: <b data-alchemy-balance>${n(q.balance)}</b> ${name(this.alchemyFrom)}</span><span>Free storage: <b data-alchemy-room>${n(q.room)}</b> ${name(this.alchemyTo)}</span></div><label class="helper-heading" for="alchemy-amount">Amount to exchange</label><input id="alchemy-amount" class="alchemy-amount" type="range" min="0" max="${q.max}" step="1" value="${q.take}" aria-label="Amount of ${name(this.alchemyFrom)} to convert" aria-valuetext="${n(q.take)} ${name(this.alchemyFrom)}" ${q.max ? '' : 'disabled'}><div class="alchemy-range"><span>0</span><span>Maximum: <b data-alchemy-max>${n(q.max)}</b></span></div><div class="alchemy-preview"><div><small>You spend</small><b>${resource(this.alchemyFrom)} <span data-alchemy-in>${n(q.take)}</span></b></div>${icon('ArrowRight', 18)}<div><small>Conversion output</small><b>${resource(this.alchemyTo)} <span data-alchemy-out>${n(q.out)}</span></b></div></div><p class="alchemy-receipt">You receive <b data-alchemy-kept>${n(q.kept)}</b> ${name(this.alchemyTo)} in storage.</p><p class="alchemy-warn" data-alchemy-warn ${q.lost ? '' : 'hidden'}>Your storage is almost full and some of the resources will be lost. <b data-alchemy-lost>${n(q.lost)}</b> ${name(this.alchemyTo)} will not fit.</p><p class="helper-gate" data-alchemy-zero ${q.take ? 'hidden' : ''}>Choose an amount above zero to convert.</p>${button('alchemy-convert', 'Convert', 'game-btn green alchemy-convert', q.take > 0 ? '' : 'disabled')}</section>`;
  }
  private helperPurchaseNote(kind: HelperKind) {
    const m = this.model;
    const next = m.helperNext(kind);
    if (!next) return 'Maximum level';
    const blocker = m.helperBlocker(kind);
    if (blocker === 'Not enough gems.')
      return `Need ${n(Math.max(0, next.cost - m.state.gems))} more gems.`;
    return (
      blocker ??
      (next.cost
        ? `After purchase: ${n(m.state.gems - next.cost)} gems remaining.`
        : 'No gems needed.')
    );
  }
  private patchHelperHut(refs: ReturnType<typeof helperHutRefs>) {
    const m = this.model;
    if (refs.prospector && !this.prospector.patch(m, refs.prospector)) this.scheduleRender();
    setText(refs.gems, n(m.state.gems));
    for (const { kind, jobs, saved, buy, note, timer, progress } of refs.cards) {
      const h = m.helper(kind);
      setText(saved, time(h?.saved ?? 0));
      if (buy) {
        const blocked = !!m.helperBlocker(kind);
        if (buy.disabled !== blocked) buy.disabled = blocked;
      }
      setText(note, this.helperPurchaseNote(kind));
      if (!h) continue;
      const working = helperWorking(kind, h);
      if (!working && h.readyAt) setText(timer, time((h.readyAt - m.clock) / 1000));
      if (!jobs.size) continue;
      const assigned = h.job && helperJobId(h.job.target);
      for (const j of m.helperJobs(kind)) {
        const target = helperJobId(j.target);
        if (assigned && target !== assigned) continue;
        const fields = jobs.get(`${kind}.${target}`);
        if (!fields) continue;
        const preview = helperSessionPreview(m, kind, j);
        setText(fields.time, time(preview.remaining));
        if (!assigned) {
          setText(fields.saving, time(preview.saved));
        } else if (working) {
          setText(timer, time(preview.elapsed));
          setText(progress, time(preview.saved));
        }
      }
    }
    this.patchAlchemy();
  }
  /** Each helper, its current state, assignment controls, and next-level quote. */
  private helpers() {
    const m = this.model;
    if (!m.helperHut) {
      const hut = m.state.buildings.find((b) => b.kind === 'helperhut');
      const canBuild = m.townhallLevel >= 9;
      return `<div class="modal-body helpers-body"><section class="helper-empty"><span class="helper-glyph">${icon('Users', 30)}</span><h2>${hut ? 'Helper Hut under construction' : 'Helper Hut is not built'}</h2><p>${hut ? `Finish building the Helper Hut to hire helpers.${hut.upgradeEnd ? ` Time remaining: <b data-upgrade="${hut.id}">${time((buildingFinishAt(m, hut) - m.clock) / 1000)}</b>.` : ''}` : canBuild ? 'Build the Helper Hut to begin hiring and assigning helpers.' : `Available from Town Hall 9. Your Town Hall is level ${m.townhallLevel}.`}</p>${hut ? button(`select-building:${hut.id}`, 'Locate Helper Hut', 'game-btn blue') : canBuild ? this.facilityLink() : button('progression', 'Town Hall progression', 'game-btn blue')}</section></div>`;
    }
    const cards = HELPER_KINDS.map((kind) => {
      const h = m.helper(kind);
      const row = helperLevel(kind, h?.level ?? 1)!;
      const next = m.helperNext(kind);
      const working = helperWorking(kind, h);
      const ready = helperReady(h, m.clock);
      const jobs = m.helperJobs(kind);
      const current =
        h?.job && jobs.find((j) => helperJobId(j.target) === helperJobId(h.job!.target));
      const currentPreview = h && current ? helperSessionPreview(m, kind, current) : undefined;
      const status = !h
        ? `${icon('LockKeyhole', 15)} Locked`
        : working
          ? `${icon('Hammer', 15)} Time left: <b data-helper-timer="${kind}">${time(currentPreview?.elapsed ?? (helperWorkEnd(kind, h)! - m.clock) / 1000)}</b>`
          : ready
            ? `${icon('Check', 15)} Ready to work!`
            : `${icon('Clock3', 15)} Available in: <b data-helper-timer="${kind}">${time((h.readyAt! - m.clock) / 1000)}</b>`;
      const job =
        h?.job && (working || h.job.repeat)
          ? `<section class="helper-assignment"><p class="helper-job">${working ? 'Working on' : 'Returns to'} <b>${html(current?.name ?? 'an upgrade')}</b>${h.job.repeat ? ' every day until it completes.' : '.'}</p>${current ? `<small>${html(helperTargetDetail(m, current.target))}</small><small>Upgrade time left: <b data-helper-job="${kind}.${helperJobId(current.target)}">${time(currentPreview!.remaining)}</b></small>` : ''}${working && currentPreview ? `<small>Remaining helper progress this session: <b data-helper-current-saving>${time(currentPreview.saved)}</b></small>` : ''}${h.job.repeat ? button(`helper-stop:${kind}`, 'Stop recurrence', 'game-btn stone', 'aria-description="Today’s work continues if already in progress"') : ''}</section>`
          : h && !ready && kind !== 'alchemist'
            ? '<p class="helper-job">Resting after its last assignment. A new job can be chosen once the timer ends.</p>'
            : '';
      const list =
        h && ready && !h.job
          ? jobs.length
            ? `<small class="helper-heading">${kind === 'lab' ? 'Ongoing research:' : 'Ongoing upgrades:'} <b>${jobs.length}</b></small>${button(`helper-repeat:${kind}`, `${icon(this.helperRepeat[kind] ? 'Check' : 'Circle', 16)} Keep assigned until upgrade is complete`, `helper-repeat ${this.helperRepeat[kind] ? 'on' : ''}`, `aria-pressed="${this.helperRepeat[kind]}"`)}<ul class="helper-jobs">${jobs
                .map((j) => {
                  const id = `${kind}.${helperJobId(j.target)}`;
                  const detail = helperTargetDetail(m, j.target);
                  const preview = helperSessionPreview(m, kind, j);
                  return `<li><span><b>${html(j.name)}</b><small>${html(detail)}</small><small><span data-helper-job="${id}">${time(preview.remaining)}</span> left · <b data-helper-saving="${id}">${time(preview.saved)}</b> helper progress</small></span>${button(`helper-assign:${id}`, 'Assign', 'game-btn green', `aria-label="Assign the ${html(helperName(kind))} to ${html(j.name)}, ${html(detail)}"`)}</li>`;
                })
                .join('')}</ul>`
            : `<p class="helper-job">${kind === 'lab' ? 'Start a Laboratory research upgrade to assign the Lab Assistant.' : 'Start a Builder upgrade to assign the Builder’s Apprentice.'}</p>`
          : '';
      const blocker = next ? m.helperBlocker(kind) : undefined;
      const nextStats =
        next && kind === 'alchemist'
          ? `Gold / Elixir ${n(alchemistCap(next.level, 'gold'))} · Dark Elixir ${n(alchemistCap(next.level, 'dark'))} · Bonus +${next.ratePercent! - 100}%`
          : next
            ? `Extra work rate ×${next.multiplier} · Up to ${time(next.multiplier * next.seconds)} of progress per session`
            : '';
      const buy = next
        ? `<div class="helper-next"><div><b>${h ? `Next level ${next.level}` : 'Unlock · Level 1'}</b><small>Town Hall ${next.townHall} required · ${html(nextStats)}</small></div>${button(`helper-buy:${kind}`, `<span>${h ? `Upgrade to level ${next.level}` : 'Unlock'}</span><small>${next.cost ? `${gem} ${n(next.cost)}` : 'Free'}</small>`, 'game-btn green helper-buy', `${blocker ? 'disabled' : ''} aria-describedby="helper-purchase-${kind}"`)}</div><small class="helper-gate" id="helper-purchase-${kind}" data-helper-purchase-note>${html(this.helperPurchaseNote(kind))}</small>`
        : '<small class="helper-gate helper-max">Maximum level</small>';
      const stats =
        kind === 'alchemist'
          ? `<div><dt>Gold / Elixir cap</dt><dd>${n(alchemistCap(row.level, 'gold'))}</dd></div><div><dt>Dark Elixir cap</dt><dd>${n(alchemistCap(row.level, 'dark'))}</dd></div><div><dt>Conversion bonus</dt><dd>+${row.ratePercent! - 100}%</dd></div><div><dt>Cooldown</dt><dd>${time(HELPER_COOLDOWN_SECONDS)}</dd></div>`
          : `<div><dt>Working time</dt><dd>${time(row.seconds)}</dd></div><div><dt>Cooldown</dt><dd>${time(HELPER_COOLDOWN_SECONDS)}</dd></div><div><dt>Extra work rate</dt><dd>×${row.multiplier}</dd></div>${h ? `<div><dt>Total saved time</dt><dd data-helper-saved>${time(h.saved ?? 0)}</dd></div>` : ''}`;
      const body =
        kind === 'alchemist'
          ? h && ready
            ? this.alchemy()
            : h
              ? '<p class="helper-job">Resting. Resource conversion will become available when the timer ends.</p>'
              : ''
          : `${job}${list}`;
      return `<article data-helper="${kind}" class="helper-card ${!h ? 'locked' : working ? 'working' : ready ? 'ready' : 'resting'}"><header><img class="helper-portrait" src="/assets/hud-native/v19/menu-${kind}.png" alt="" draggable="false"><div><h3 tabindex="-1">${html(helperName(kind))}</h3><small>${h ? `Level ${h.level} / ${helperMaxLevel(kind)}` : `Town Hall ${row.townHall}`}</small></div><span class="helper-status">${status}</span></header><p class="helper-info">${html(helperInfo(kind))}</p>${!h ? '<small class="helper-heading">Level 1 preview</small>' : ''}<dl class="helper-stats">${stats}</dl>${body}<footer>${buy}</footer></article>`;
    });
    const jump = (kind: HelperKind | 'prospector') => {
      const seasonal = kind === 'prospector';
      const name = seasonal ? 'Prospector' : html(helperName(kind));
      const art = `<img src="/assets/hud-native/v19/menu-${kind}.png" alt="" draggable="false">`;
      return button(
        seasonal ? 'prospector:jump' : `helper-jump:${kind}`,
        `${art}<span>${kind === 'builder' ? 'Apprentice' : name}</span>`,
        'game-btn stone',
        `aria-label="Jump to ${name}" title="${name}"`,
      );
    };
    return `<div class="helper-toolbar"><div><b>${HELPER_KINDS.filter((k) => m.helper(k)).length} / ${HELPER_KINDS.length} hired</b><span>${gem} <b data-helper-gems>${n(m.state.gems)}</b> gems</span></div><nav aria-label="Jump to helper">${HELPER_KINDS.map(jump).join('')}${jump('prospector')}</nav></div><div class="modal-body helpers-body">${cards.join('')}${this.prospector.card(m)}<p class="crafting-note">Helpers have a daily work and rest cycle. Assignments accelerate existing upgrades; conversions happen immediately.</p></div>`;
  }
  private guardianButtons(b: Building) {
    if (b.kind === 'townhall' && b.level === 19 && !this.model.guardianHome)
      return buildingButton('guardians', 'build:guardianshrine', '<span>Guardian</span><small>Shrine</small>',
        'game-btn', 'aria-label="Place Guardian Shrine for free"');
    if (b !== this.model.guardianHome) return '';
    const kind = b.guardian ?? 'longshot';
    const state = trainingGuardian(b) === kind ? 'Upgrading' : `Level ${b.guardianLevel ?? 1}`;
    return buildingButton('guardians', 'guardians', guardianLabels.title) + buildingButton(
      kind,
      'guardian-next',
      `<span>${GUARDIAN_NAMES[kind]}</span><small>${state}</small>`,
      'game-btn',
      `aria-label="${guardianLabels.cycle} (currently ${GUARDIAN_NAMES[kind]}, ${state})"`,
    );
  }
  private inspectedMerge: MergedKind = 'ricochetcannon';
  private pendingMerge?: PendingMergeReview;
  private mergeFundingText(view: ReturnType<typeof mergeFundingView>) {
    return view.state === 'ready'
      ? 'Required resources are available.'
      : view.state === 'storage'
        ? `Storage holds ${n(view.capacity)} ${view.currency}, less than this merge costs. Upgrade storage first.`
        : `Need ${n(view.missing)} more ${view.currency}. The merge can offer missing resources for gems once its other requirements are met.`;
  }
  private patchMergeFunding() {
    const card = this.modalEl.querySelector<HTMLElement>('[data-merge-funding]');
    if (!card) return;
    const view = mergeFundingView(this.model, this.inspectedMerge);
    card.dataset.mergeFunding = view.state;
    setText(card.querySelector('[data-merge-balance]'), n(view.balance));
    setText(card.querySelector('[data-merge-storage]'), n(view.capacity));
    setText(card.querySelector('[data-merge-funding-note]'), this.mergeFundingText(view));
  }
  /** A Shop merge is a route to its actual requirements, not a disabled purchase. */
  private mergeDetails() {
    const m = this.model,
      kind = this.inspectedMerge,
      view = mergeDetailsView(m, kind);
    const { quote, funding, inputs, issue } = view;
    const requirements = view.requirements
      .map((row, index) => {
        const input = row.requirement,
          b = row.building;
        const name = BUILDINGS[input.kind].name;
        const state =
          row.state === 'ready'
            ? 'Eligible'
            : row.state === 'missing'
              ? 'Missing'
              : row.state === 'level'
                ? 'Level required'
                : row.state === 'gear'
                  ? 'Variant required'
                  : row.state === 'working'
                    ? 'Working'
                    : 'Under construction';
        return `<li data-merge-input="${index}" data-input-state="${row.state}" data-input-id="${b?.id ?? ''}"><div class="merge-input-top"><img src="${largeAsset(input.kind, input.level)}" alt=""><div><span>${html(input.geared ? `Geared-up ${name}` : name)}</span><small>Level ${input.level} · ${input.geared ? 'Geared-up' : 'Standard (not geared-up)'}</small></div></div><strong class="merge-input-state">${state}</strong><small>${html(row.notes.join(' · '))}</small>${b ? `<small class="merge-input-owned">Owned: level ${b.level} · Tile ${b.x}, ${b.y}${b.geared ? ' · Geared-up' : ''}</small>${b.upgradeEnd ? `<small>Time left: <b data-upgrade="${b.id}">${time((buildingFinishAt(m, b) - m.clock) / 1000)}</b></small>` : ''}${button(`select-building:${b.id}`, `${icon('LocateFixed', 15)} Locate ${html(name)}`, 'game-btn stone', `aria-label="Locate ${html(name)} at tile ${b.x}, ${b.y}"`)}` : '<small>Build or finish another required defense.</small>'}</li>`;
      })
      .join('');
    const preview = makeBuilding(0, kind, 0, 0, 1);
    const stats = statRows(preview, 1, Math.max(m.townhallLevel, quote.townhall));
    return `<div class="modal-body merge-details-body"><div class="merge-details-heading"><img src="${largeAsset(kind, 1)}" alt=""><div><h2>${html(BUILDINGS[kind].name)}</h2><p>Requires Town Hall ${quote.townhall} · Yours: ${m.townhallLevel}</p><p>${view.completed} completed · ${view.constructing} under construction · ${view.count}/${view.limit} placed</p><p>Combine two completed defenses into one. Both inputs are permanently consumed when the merge starts.</p></div></div><h3>Required defenses</h3><ul class="merge-details-inputs">${requirements}</ul><p class="merge-details-status" role="status" data-merge-readiness="${issue ? 'blocked' : view.freeBuilders ? 'ready' : 'busy'}">${html(issue ?? (view.freeBuilders ? 'Both defenses are ready to merge.' : 'Both defenses are ready. All builders are busy.'))}</p><section class="merge-details-quote"><h3>Merge requirements</h3><div class="merge-quote-grid"><div><small>Cost</small><b>${resource(quote.resource)} ${n(quote.cost)} ${funding.currency}</b></div><div><small>Construction time</small><b>${time(quote.seconds)}</b></div><div><small>Builder needed</small><b>1 · ${view.freeBuilders} of ${m.builders} free</b></div></div><div class="merge-funding" data-merge-funding="${funding.state}"><p>Available ${funding.currency}: <b data-merge-balance>${n(funding.balance)}</b> · Storage: <b data-merge-storage>${n(funding.capacity)}</b></p><small data-merge-funding-note>${html(this.mergeFundingText(funding))}</small></div></section><section class="merge-result-preview"><h3>Result · Level 1</h3><p>Preview of the completed merged defense.</p><dl class="merge-result-stats">${stats.map(([glyph, label, value]) => `<div><dt>${icon(glyph, 15)} ${html(label)}</dt><dd>${html(value)}</dd></div>`).join('')}</dl></section></div><footer class="merge-details-footer"><div class="confirm-actions merge-details-actions">${button('close', 'Back to Build', 'game-btn stone')}${inputs?.length ? button(`select-building:${inputs[0].id}`, 'Locate defense', 'game-btn blue', 'aria-description="Locate the first eligible merge input in the village"') : button('progression', 'Town Hall progression', 'game-btn blue')}</div></footer>`;
  }
  private focusMergeContext(action?: string) {
    const source = action
      ? this.contextEl.querySelector<HTMLElement>(`[data-action="${action}"]:enabled`)
      : null;
    (
      source ??
      this.contextEl.querySelector<HTMLElement>('[data-action="info"]') ??
      document.getElementById('game')
    )?.focus({ preventScroll: true });
  }
  private cancelMergePreview() {
    const pending = this.pendingMerge;
    this.pendingMerge = undefined;
    this.closePanel();
    if (!pending) return;
    const anchor = this.model.state.buildings.find(({ id }) => id === pending.anchor);
    this.model.selected = anchor?.id ?? null;
    this.render();
    this.focusMergeContext(anchor ? `merge:${pending.result}.${anchor.id}` : undefined);
  }
  private finishMergeReview() {
    this.pendingMerge = undefined;
    this.shortfallReturn = undefined;
    this.closePanel();
    this.focusMergeContext();
    this.audio.play('build');
  }
  private mergeReviewStatus(view: ReturnType<typeof mergeReviewView>) {
    return (
      view.issue ??
      (view.state === 'short'
        ? 'Review the missing resources before starting.'
        : 'Ready to start. Both defenses will be consumed.')
    );
  }
  private mergeReviewFundingText(view: ReturnType<typeof mergeReviewView>) {
    const { funding, gems, gemsAvailable } = view;
    if (funding.state === 'storage')
      return `Storage cannot hold the full cost. Upgrade ${funding.currency} storage first.`;
    if (funding.state === 'ready')
      return `After starting: ${n(funding.balance - view.quote.cost)} ${funding.currency} remaining.`;
    return `Need ${n(funding.missing)} more ${funding.currency}. Estimated ${n(gems)} gems; you have ${n(gemsAvailable)}.${gemsAvailable < gems ? ' Not enough gems for this estimate.' : ''} No resources are charged until you confirm the separate offer.`;
  }
  private patchMergeReview() {
    const pending = this.pendingMerge;
    const card = this.modalEl.querySelector<HTMLElement>('[data-merge-review-funding]');
    if (!pending || !card) return;
    const view = mergeReviewView(this.model, pending);
    card.dataset.mergeFunding = view.funding.state;
    setText(card.querySelector('[data-merge-balance]'), n(view.funding.balance));
    setText(card.querySelector('[data-merge-storage]'), n(view.funding.capacity));
    setText(card.querySelector('[data-merge-funding-note]'), this.mergeReviewFundingText(view));
    setText(
      this.modalEl.querySelector('[data-merge-review-builders]'),
      `1 · ${view.freeBuilders} of ${this.model.builders} free`,
    );
    const status = this.modalEl.querySelector<HTMLElement>('[data-merge-review-state]');
    if (status) {
      status.dataset.mergeReviewState = view.state;
      setText(status, this.mergeReviewStatus(view));
    }
    const action = this.modalEl.querySelector<HTMLButtonElement>('[data-action="merge-confirm"]');
    if (action) {
      const focused = document.activeElement === action;
      setText(action, view.action);
      action.disabled = !!view.issue;
      action.classList.toggle('green', view.state === 'ready');
      action.classList.toggle('blue', view.state === 'short');
      action.classList.toggle('stone', view.state === 'blocked');
      if (action.getAttribute('aria-description') !== this.mergeReviewStatus(view))
        action.setAttribute('aria-description', this.mergeReviewStatus(view));
      if (focused && action.disabled)
        this.modalEl
          .querySelector<HTMLElement>('[data-action="merge-cancel"]')
          ?.focus({ preventScroll: true });
    }
  }
  private mergePreview() {
    const pending = this.pendingMerge;
    if (!pending) return '';
    const m = this.model,
      view = mergeReviewView(m, pending);
    const { quote, funding, site, previousSite } = view;
    const name = BUILDINGS[pending.result].name;
    const components = view.rows
      .map((row) => {
        const b = row.display,
          req = row.requirement;
        const kind = b?.kind ?? req.kind,
          level = b?.level ?? req.level;
        return `<li data-merge-review-input="${row.id ?? ''}" data-input-status="${row.eligible ? 'ready' : 'blocked'}"><div class="merge-review-input-head"><img src="${largeAsset(kind, level)}" alt=""><div><small>${row.selected ? 'Selected defense' : 'Partner defense'}</small><h3>${html(BUILDINGS[kind].name)}</h3><p>Level ${level} · ${(b?.geared ?? req.geared) ? 'Geared-up' : 'Standard (not geared-up)'}</p></div></div><p>${b ? `Tile ${b.x}, ${b.y}` : 'Tile unavailable'}${row.site ? ' · Result site' : ''}</p><strong>${html(row.notes.join(' · '))}</strong></li>`;
      })
      .join('');
    const location = site
      ? `The new defense will be built at tile ${site.x}, ${site.y}.`
      : previousSite
        ? `Previously reviewed site: tile ${previousSite.x}, ${previousSite.y}. This review cannot start yet.`
        : 'This review cannot start yet.';
    return `<div class="modal-body merge-review-body"><div class="merge-review-heading"><img src="${largeAsset(pending.result, 1)}" alt=""><div><h2>${html(name)}</h2><p>Result · Level 1 · ${view.resultCount}/${view.limit} placed</p><p>Requires Town Hall ${quote.townhall} · Yours: ${m.townhallLevel}</p></div></div><div class="merge-review-warning"><strong>${icon('TriangleAlert', 17)} Permanent merge</strong><p>Both reviewed defenses will be permanently consumed when construction starts. This cannot be undone.</p><p data-merge-review-site>${html(location)}</p></div><h3>Defenses to merge</h3><ul class="merge-components">${components}</ul><section class="merge-review-quote"><h3>Construction requirements</h3><div class="merge-quote-grid"><div><small>Cost</small><b>${resource(quote.resource)} ${n(quote.cost)} ${funding.currency}</b></div><div><small>Construction time</small><b>${time(quote.seconds)}</b></div><div><small>Builder needed</small><b data-merge-review-builders>1 · ${view.freeBuilders} of ${m.builders} free</b></div></div><div class="merge-funding" data-merge-review-funding data-merge-funding="${funding.state}"><p>Available ${funding.currency}: <b data-merge-balance>${n(funding.balance)}</b> · Storage: <b data-merge-storage>${n(funding.capacity)}</b></p><small data-merge-funding-note>${html(this.mergeReviewFundingText(view))}</small></div></section></div><footer class="merge-review-footer"><p role="status" data-merge-review-state="${view.state}">${html(this.mergeReviewStatus(view))}</p><div class="confirm-actions merge-review-actions">${button('merge-cancel', 'Cancel', 'game-btn stone')}${button('merge-confirm', html(view.action), `game-btn ${view.state === 'ready' ? 'green' : view.state === 'short' ? 'blue' : 'stone'}`, `${view.issue ? 'disabled' : ''} aria-description="${html(this.mergeReviewStatus(view))}"`)}</div></footer>`;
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
      html += buildingButton(
        'utility',
        `merge:${result}.${b.id}`,
        `<span>${icon('Layers', 19)} ${BUILDINGS[result].name}</span>${this.contextQuoteFacts(quote)}`,
        'game-btn',
        `aria-label="Merge into ${BUILDINGS[result].name}"`,
      );
    }
    const charge = superchargeQuote(b.kind, b.supercharge ?? 0);
    if (charge && b.level >= BUILDINGS[b.kind].maxLevel && m.townhallLevel >= charge.townhall)
      html += this.contextPaidButton(
        'upgrade_mini_level',
        `supercharge:${b.id}`,
        chargeAction,
        charge,
      );
    if (isGearable(b.kind) && !b.geared) {
      const quote = gearUpQuote(b.kind);
      const geared = m.gearUpCount(b.kind);
      if (quote && b.level >= quote.level && geared < quote.limit)
        html += this.contextPaidButton('gearup', `gear-up:${b.id}`, 'Gear Up', quote);
    }
    return html;
  }

  // ------------------------------------------------------- anchored context
  private clearObstacle(id: number) {
    if (!this.model.removeObstacle(id)) return;
    this.render();
    this.contextEl.querySelector<HTMLElement>(`[data-action="obstacle-cancel:${id}"]`)?.focus({ preventScroll: true });
  }
  /** A pickup is not a purchase. Keep the quote and the placement instructions together. */
  private placementBanner() {
    const m = this.model;
    const movingObstacle = m.obstaclePreview;
    const restoring = !!movingObstacle && !('x' in movingObstacle);
    const moving = m.moving !== null || m.movingDecoration !== null || (!!movingObstacle && !restoring);
    const building = m.placement && BUILDINGS[m.placement];
    const decoration = m.decorationPlacement && PLACED_OBJECTS[m.decorationPlacement];
    const d = building || decoration || (movingObstacle && OBSTACLES[movingObstacle.kind]);
    if (!d) return '';
    const stashed = restoring || !!(m.decorationPlacement && m.stashedDecorations[m.decorationPlacement]);
    const price = m.placement
      ? buildPrice(m.placement, m.countOf(m.placement))
      : decoration || undefined;
    const quote =
      decoration && decoration.defender
        ? `Alert radius · ${bannerRadius(decoration.defender)} tiles`
        : moving
          ? 'Free move'
          : stashed
            ? 'Free from stash'
            : price
              ? `${n(price.cost)} ${priceResource(price.resource)}${m.placement === 'wall' ? ' each' : ' on placement'}`
              : '';
    return `<section class="placement-banner${m.editing ? ' placement-in-editor' : ''}" aria-label="Placement controls" data-placement-kind="${m.placement || m.decorationPlacement || movingObstacle?.kind}" data-placement-mode="${moving ? 'move' : stashed ? 'stash' : 'buy'}"><div class="placement-copy"><b>${moving ? 'Move' : 'Place'} ${html(d.name)}</b><small class="placement-quote">${d.size}×${d.size} ${d.size === 1 ? 'tile' : 'tiles'} · ${html(quote)}</small></div><small class="placement-status" data-placement-state="aim">Choose a tile on the map</small></section>`;
  }
  private placementBlocker(): string | null {
    const m = this.model;
    if (m.placement && m.moving === null) {
      const price = buildPrice(m.placement, m.countOf(m.placement));
      if (isMergedKind(m.placement)) return 'Requires a defense merge';
      if (m.countOf(m.placement) >= m.maxCount(m.placement)) return 'Building limit reached';
      if (needsBuilder(m.placement) && m.busy >= m.builders) return 'All builders are busy';
      if (m.state[price.resource] < price.cost)
        return `Need ${price.resource === 'gems' ? 'Gems' : GEM_TEXTS[price.resource]} to build`;
    } else if (
      m.decorationPlacement &&
      m.movingDecoration === null &&
      !m.stashedDecorations[m.decorationPlacement]
    ) {
      const d = PLACED_OBJECTS[m.decorationPlacement];
      if (d.defender) return m.canAssignBanner(d.defender) ? null : 'No free Hero Banner';
      if (m.chiefLevel < d.chiefLevel || m.decorationCount(m.decorationPlacement) >= d.max)
        return 'Shop requirement not met';
      if ((m.state[d.resource] ?? 0) < d.cost)
        return `Need ${priceResource(d.resource)} to place`;
    }
    return null;
  }
  private placementStatus() {
    const m = this.model;
    const target = this.scene.placementTarget();
    const keyboard = !!this.scene.keyCursor && !this.drawerPanel;
    const text = keyboard ? 'Enter to place' : 'Tap or drop to place';
    if (!target || target.issue === 'hud')
      return {
        state: 'aim',
        text: m.placement
          ? 'Choose a tile inside the build area'
          : 'Choose a map tile · edges allowed',
      };
    if (target.issue === 'edge')
      return {
        state: 'blocked',
        text: m.placement ? 'Outside the build area' : 'Outside the village map',
      };
    if (target.issue === 'occupied')
      return { state: 'blocked', text: 'Space blocked · choose another tile' };
    const blocker = this.placementBlocker();
    if (blocker) return { state: 'blocked', text: blocker };
    return { state: 'clear', text: `Clear tile · ${text}` };
  }
  private patchPlacementStatus() {
    const label = this.contextEl.querySelector<HTMLElement>('.placement-status');
    if (!label) return;
    const status = this.placementStatus();
    if (label.dataset.placementState !== status.state) label.dataset.placementState = status.state;
    if (label.textContent !== status.text) {
      setText(label, status.text);
      this.canvasPlacementBoxes = null;
      if (this.root.querySelector('#toast.show')) this.scheduleToastPosition();
    }
  }
  private buildingModeButton(b: Building) {
    if (b.constructing) return '';
    const mode = (
      action: string,
      glyph: string,
      label: string,
      extra: string,
      face?: 'rotate' | 'spelltower',
    ) =>
      buildingButton(
        face ?? 'utility',
        action,
        face ? actionCaption(face, label) : `${icon(glyph, 21)}<span>${label}</span>`,
        'game-btn',
        extra,
      );
    switch (b.kind) {
      case 'inferno':
        return mode(
          'inferno-mode',
          'Target',
          b.infernoMode === 'multi' ? 'Multi-target' : 'Single-target',
          `aria-label="Switch Inferno Tower to ${b.infernoMode === 'multi' ? 'single' : 'multi'}-target mode"`,
        );
      case 'airsweeper':
      case 'firespitter': {
        const degrees = b.kind === 'airsweeper' ? 45 : 90;
        return mode(
          'sweeper-rotate',
          'RotateCw',
          'Rotate',
          `aria-label="Rotate ${BUILDINGS[b.kind].name} ${degrees} degrees" title="Rotate clockwise · R"`,
          'rotate',
        );
      }
      case 'skeletontrap':
        return mode(
          'skeleton-mode',
          b.skeletonMode === 'air' ? 'Wind' : 'Swords',
          b.skeletonMode === 'air' ? 'Air' : 'Ground',
          `aria-label="Switch Skeleton Trap to ${b.skeletonMode === 'air' ? 'ground' : 'air'} mode"`,
        );
      case 'xbow':
        return mode(
          'xbow-mode',
          b.xbowMode === 'both' ? 'Wind' : 'Swords',
          b.xbowMode === 'both' ? 'Ground & air' : 'Ground',
          `aria-label="Switch X-Bow to ${b.xbowMode === 'both' ? 'ground' : 'ground and air'} mode"`,
        );
      case 'spelltower':
        return mode(
          'spelltower-mode',
          'Sparkles',
          SPELL_TOWER_LABEL[b.spellMode ?? 'rage'],
          `aria-label="Change the Spell Tower spell" ${spellTowerModes(b.level).length < 2 ? 'disabled title="Upgrade Spell Tower to unlock more spells" aria-description="Upgrade Spell Tower to unlock more spells"' : ''}`,
          'spelltower',
        );
      case 'multigeartower':
        return mode(
          'gear-mode',
          b.gearMode === 'fast' ? 'Zap' : 'Target',
          b.gearMode === 'fast' ? 'Fast Attack' : 'Long Range',
          `aria-label="Switch Multi-Gear Tower to ${b.gearMode === 'fast' ? 'Long Range' : 'Fast Attack'} mode"`,
        );
      default:
        return '';
    }
  }
  private context() {
    const m = this.model;
    // The card can appear over the finger before the first move on compact screens.
    if (m.battle || m.holdingBuildingForEdit || m.editPhotoMode || m.moveAll) return '';
    if (this.panel === 'charge-effect' || this.panel === 'object-decision') return '';
    if (m.chargeSelection === 'pick') return effectPicker(m);
    if (m.wallMove) return this.wallMoveContext();
    if (m.placement || m.decorationPlacement || m.movingObstacle !== null)
      return this.placementBanner();
    const decoration = m.selectedDecoration;
    if (decoration) return decorationMenu(m, decoration);
    const b = m.state.buildings.find((v) => v.id === m.selected);
    if (!b) {
      const o = m.selectedObstacle;
      return o ? obstacleMenu(m, o) : '';
    }
    const rotate = this.buildingModeButton(b);
    if (m.editing && (b.kind !== 'wall' || b.upgradeEnd))
      return `<section class="building-context selected-building editor-building" data-anchor="${b.id}" aria-label="Edit ${html(BUILDINGS[b.kind].name)}"><div class="context-info"><small>EDIT BUILDING</small><h2>${html(BUILDINGS[b.kind].name)}</h2><span>Level ${b.level} · Free move</span></div><div class="context-actions">${buildingButton('move', `move:${b.id}`, 'Move', 'game-btn', `aria-label="Move ${html(BUILDINGS[b.kind].name)}"`)}${rotate}${removeBuilding(b)}</div><button class="context-close" data-action="cancel" aria-label="Close building selection">${icon('X', 18)}</button></section>`;
    if (b.kind === 'wall' && !b.upgradeEnd) return this.wallContext(b);
    const d = BUILDINGS[b.kind];
    const production = producedResource(b.kind);
    const capped = b.level >= d.maxLevel;
    const gated = !capped && b.level >= m.maxLevel(b.kind);
    const job = b.upgradeEnd
      ? b.constructing
        ? 'Construction in progress'
        : b.improving
          ? `${buildingJobDetail(b)} in progress`
          : `Upgrading to level ${b.level + 1}`
      : '';
    const state = b.upgradeEnd
      ? b.constructing
        ? 'constructing'
        : (b.improving ?? 'upgrading')
      : capped
        ? 'maximum'
        : gated
          ? 'townhall'
          : 'ready';
    const hall = requiredTownHall(b.kind, b.level + 1);
    const jobProgress = job
      ? `<small class="context-job-label">${html(job)} · <b data-upgrade="${b.id}">${constructionTime((buildingFinishAt(m, b) - m.clock) / 1000)}</b></small><progress class="context-job-progress" max="100" value="${this.contextJobProgress(b)}" data-context-job="${b.id}" aria-label="${html(job)}"></progress>`
      : '';
    const markers = chargeMarkers(b);
    const cap = b.upgradeEnd || markers
      ? ''
      : capped
        ? '<span class="context-cap">★ Max level</span>'
        : gated
          ? `<span class="context-cap">${icon('LockKeyhole', 14)} ${hall ? `Requires Town Hall ${hall}` : 'Village tier maximum'}</span>`
          : '';
    const status = d.trap
      ? `<span>${icon('ShieldCheck', 13)} ${b.upgradeEnd ? 'Inactive' : 'Armed'}</span>`
      : '';
    const art = ownedPortrait(b);
    const actions = [
      buildingButton('info', 'info', actionCaption('info')),
      buildingButton('move', `move:${b.id}`, actionCaption('move', 'Move')),
      rotate,
      b.upgradeEnd && upgradeCancellation(m, b)
        ? buildingButton(
            'cancel',
            `stop-upgrade:${b.id}`,
            actionCaption('cancel'),
            'game-btn',
            `aria-label="Cancel ${html(d.name)} upgrade" aria-description="Review the refund before stopping"`,
          )
        : '',
      b.upgradeEnd ? this.contextFinishButton(b) : capped || gated ? '' : this.upgradeControl(b),
      buildingItemActions(m, b, capped || gated),
      this.buildingShortcuts(b),
      this.mergeButtons(b),
      this.guardianButtons(b),
      this.craftingButton(b),
      this.contextArmyButton(b),
      production ? collectorBoostActions(m, b) + contextCollectButton(m, b) : '',
    ];
    return `<section class="building-context selected-building building-menu" data-anchor="${b.id}" data-building-kind="${b.kind}" data-building-state="${state}" aria-label="${html(d.name)} controls">
      <img class="context-art" src="${largePortrait(art)}" alt="${n(b.maxHp)} HP" title="${n(b.maxHp)} HP">
      <div class="context-info">
        ${buildingTitle(b)}
        ${markers}${status}
        ${jobProgress}${cap}
      </div>
      <button class="context-close" data-action="cancel" aria-label="Close building">${icon('X', 18)}</button>
      <div class="context-actions">${actions.join('')}</div>
    </section>`;
  }

  private buildingShortcuts(b: Building) {
    const m = this.model;
    const badge = (show: boolean) => (show ? '<span class="notification">!</span>' : '');
    switch (b.kind) {
      case 'blacksmith':
        return buildingButton('blacksmith', 'blacksmith', actionCaption('blacksmith'));
      case 'clancastle': {
        if (b.constructing || b.npc) return '';
        const full = TREASURY_RESOURCES.some(
          (k) => m.treasury[k] > 0 && m.treasury[k] >= m.treasuryCapacity[k],
        );
        return (
          castleModeButton(m) +
          buildingButton('treasury', 'treasury', actionCaption('treasury') + badge(full))
        );
      }
      case 'herohall':
        return (
          buildingButton(
            'utility',
            'heroes',
            `${icon('ShieldCheck', 20)} Heroes`,
            'game-btn',
            'id="hero-hall-heroes"',
          ) +
          (m.journeyOpen
            ? buildingButton(
                'chiefs_journey',
                'journey',
                actionCaption('chiefs_journey', 'Journey') +
                  badge(
                    !!m.journeyClaimable.length ||
                      !!(m.blacksmith && m.journey.pendingChests?.length),
                  ),
              )
            : '')
        );
      case 'pethouse':
        return buildingButton('pets', 'pets', actionCaption('pets'));
      case 'helperhut':
        return b.constructing ? '' : helperShortcuts(m);
      case 'townhall':
        return buildingButton(
          'utility',
          'progression',
          `${icon('Layers', 20)} Progression`,
          'game-btn',
        );
      case 'laboratory':
        return buildingButton('upgrade_troop', 'research', actionCaption('upgrade_troop'));
      default:
        return '';
    }
  }

  private contextArmyButton(b: Building) {
    const family: ArmyFamily | undefined =
      b.kind === 'squadbarracks' ? 'squads' :
      b.kind === 'barracks'
        ? 'elixir'
        : b.kind === 'darkbarracks'
          ? 'dark'
          : b.kind === 'spellfactory' || b.kind === 'darkspellfactory'
            ? 'spells'
            : b.kind === 'workshop'
              ? 'siege'
              : b.kind === 'camp'
                ? 'all'
                : undefined;
    if (!family) return '';
    const name =
      family === 'squads' ? 'Train squads' :
      family === 'all'
        ? 'Manage army from camp'
        : family === 'spells'
          ? 'Prepare spells'
          : family === 'siege'
            ? 'Prepare siege machines'
            : `Train ${family === 'dark' ? 'Dark Elixir' : 'Elixir'} troops`;
    return buildingButton(
      'train',
      'army',
      actionCaption('train'),
      'game-btn',
      `data-army-family="${family}" aria-label="${name}"`,
    );
  }
  private contextJobProgress(b: Building) {
    if (!b.upgradeEnd || b.upgradeStart === undefined) return 0;
    return Math.round(
      Math.max(
        0,
        Math.min(
          100,
          ((this.model.clock - b.upgradeStart) / Math.max(1, b.upgradeEnd - b.upgradeStart)) * 100,
        ),
      ),
    );
  }
  private contextFinishButton(b: Building) {
    const m = this.model;
    const { price, short, reason, label } = finishOffer(
      BUILDINGS[b.kind].name,
      m.finishCost(b),
      m.state.gems,
    );
    return buildingButton(
      'speed_up',
      `finish:${b.id}`,
      finishFace(b.id, price, short),
      'game-btn context-finish',
      `data-context-finish="${b.id}" data-quote-state="${short ? 'short' : 'ready'}" ${short ? 'disabled' : ''} aria-label="${html(label)}" aria-description="${html(reason)}" title="${html(reason)}"`,
    );
  }
  private contextQuoteFacts(
    quote: { resource: GemResource; cost: number; seconds: number },
    builders = false,
  ) {
    const m = this.model;
    const currency = quote.resource === 'dark' ? 'dark_elixir' : quote.resource;
    return `<small class="upgrade-facts"><span data-currency="${currency}" data-digits="${String(quote.cost).length}" class="${quote.cost >= 10000000 ? 'long-price' : ''}" title="${GEM_TEXTS[quote.resource]}"><img class="action-price" src="/assets/hud-native/v19/action-price-${currency}.png" alt=""> <i class="upgrade-amount">${n(quote.cost)}</i></span><span title="Duration">${icon('Clock3', 12)} ${projectTime(quote.seconds)}</span>${builders ? `<span title="Free builders">${icon('Hammer', 12)} ${Math.max(0, m.builders - m.busy)}/${m.builders}</span>` : ''}</small>`;
  }
  private contextPaidButton(
    face: BuildingFace,
    action: string,
    label: string,
    quote: { resource: GemResource; cost: number; seconds: number },
  ) {
    const m = this.model;
    const { state, canPurchase } = shopPurchasePresentation({
      resource: quote.resource,
      cost: quote.cost,
      balance: m.state[quote.resource],
      capacity: m.resourceCap(quote.resource),
      busy: m.busy >= m.builders,
    });
    const note =
      state === 'busy'
        ? 'Builders busy'
        : state === 'storage'
          ? 'Upgrade storage'
          : state === 'short'
            ? `Need ${GEM_TEXTS[quote.resource]}`
            : '';
    const reason =
      state === 'busy'
        ? 'All builders are busy.'
        : state === 'storage'
          ? 'Upgrade storage to hold the quoted amount.'
          : state === 'short'
            ? `Not enough ${GEM_TEXTS[quote.resource]} — review a gem offer.`
            : 'Ready to start';
    return buildingButton(
      face,
      action,
      `<span>${label}</span>${this.contextQuoteFacts(quote)}${note ? `<small class="context-quote-note">${note}</small>` : ''}`,
      'game-btn context-paid',
      `data-quote-state="${state}" ${canPurchase ? '' : 'disabled'} aria-description="${html(reason)}" title="${html(reason)}"`,
    );
  }

  /**
   * Upgrade with everything that decides it in view: cost, duration and free builders, and the
   * exact blocker when there is one (with a way to the building a Town Hall merge needs).
   */
  private upgradeControl(b: Building) {
    const m = this.model;
    const quote = buildingUpgradeQuote(m, b);
    const { issue, state, canPurchase } = quote;
    const storage = state === 'storage';
    const reason = issue
      ? `${issue.reason}${storage ? ' Upgrade storage to hold this amount.' : ''}`
      : '';
    const target = issue?.requiredBuilding
      ? m.state.buildings.find((v) => v.kind === issue.requiredBuilding)
      : undefined;
    return `<div class="upgrade-control" data-quote-state="${state}">${buildingButton(
      'upgrade',
      `upgrade:${b.id}`,
      `<span>Upgrade<span class="visually-hidden"> to ${b.level + 1}</span></span>${this.contextQuoteFacts(quote, true)}`,
      'game-btn',
      `${canPurchase ? '' : 'disabled'} ${issue ? `aria-describedby="upgrade-blocker-${b.id}" title="${html(reason)}"` : ''}`,
    )}${issue ? `<small class="upgrade-blocker" id="upgrade-blocker-${b.id}" role="note">${icon('Info', 12)} ${html(reason)}${target ? ` ${button(`select-building:${target.id}`, `Show ${BUILDINGS[target.kind].name}`, 'replay-link')}` : issue.requiredBuilding ? ` ${button('progression', 'See requirements', 'replay-link')}` : ''}</small>` : ''}</div>`;
  }
  private wallMoveContext() {
    const move = this.model.wallMove!;
    return `<section class="wall-move-toolbar" aria-label="Move wall row" tabindex="-1">
      <div class="wall-move-heading"><b>Move ${move.source.length} walls</b><span><i data-wall-turn>0° rotation</i> · Free move</span><small data-wall-instruction>Tap ground or drag the row, then Place</small></div>
      <p class="wall-move-status" role="status">Clear ground · Ready to place</p>
      <div class="wall-move-actions">${button('cancel', `${icon('X', 18)} Cancel`, 'game-btn stone', 'aria-description="Discard the preview without moving the walls" title="Cancel · Escape"')}${buildingButton('rotaterow', 'wall-rotate', html(wallText.rotate), 'game-btn', 'aria-label="Rotate wall row 90 degrees" title="Rotate clockwise · R"')}${button('wall-place', `${icon('Check', 18)} Place`, 'game-btn green', 'title="Place this row · Enter"')}</div>
    </section>`;
  }
  /** The selected walls' Wall Ring upgrade, when rings are held. */
  private ringButton(walls: readonly Building[], onMap = false) {
    const m = this.model,
      held = m.magicItemCount('wall-ring');
    if (m.editing || !held) return '';
    const quote = m.wallRingQuote(walls.map((wall) => wall.id));
    if (!quote) return '';
    const { rings } = quote;
    const action = walls.length === 1 ? `wall-ring:${walls[0].id}` : 'wall-ring-group';
    const attrs = `${held < rings ? 'disabled' : ''} aria-label="Upgrade with ${rings} Wall ${rings === 1 ? 'Ring' : 'Rings'}" aria-description="${held} held"`;
    if (onMap)
      return buildingButton('magic_item_upgrade', action,
        `${inventoryIcon('wall-ring')}<span>Ring</span><b>${rings}/${held}</b>`, 'game-btn wall-rings', attrs);
    return button(action, `<span>${icon('Circle', 18)} Ring</span><small>${rings} of ${held} Wall Rings</small>`, 'game-btn blue', attrs);
  }
  private wallContext(anchor: Building) {
    const m = this.model;
    const walls = m.selectedWalls,
      ids = walls.map((b) => b.id);
    const { gold, elixir: pink } = m.wallUpgradeOffers(ids);
    const low = Math.min(...walls.map((b) => b.level)),
      high = Math.max(...walls.map((b) => b.level));
    const rowAvailable = m.wallAxis
      ? m.selectedWallRow(m.wallAxis === 'x' ? 'y' : 'x').length > 1
      : Math.max(m.selectedWallRow('x').length, m.selectedWallRow('y').length) > 1;
    const adjust = (delta: number) =>
      button(
        `wall-count:${delta}`,
        `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`,
        'game-btn stone',
        `${m.canAdjustWallSelection(delta) ? '' : 'disabled'} aria-label="${delta > 0 ? 'Add' : 'Remove'} ${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'wall' : 'walls'}"`,
      );
    const purchase = (kind: 'gold' | 'elixir', quote: typeof gold) =>
      buildingButton(
        quote.walls.length > 1 ? 'upgrade_multi' : 'upgrade',
        `wall-upgrade:${kind}`,
        `<span>Upgrade</span><small class="wall-price${quote.cost >= 10000000 ? ' long-price' : ''}" data-currency="${kind}" data-digits="${String(quote.cost).length}"><img class="action-price" src="/assets/hud-native/v19/action-price-${kind}.png" alt=""><i class="upgrade-amount">${n(quote.cost)}</i></small>`,
        'game-btn',
        `data-quote-state="${quote.short ? 'short' : 'ready'}" ${quote.issue && !quote.short ? 'disabled' : ''} aria-label="Upgrade ${quote.walls.length} ${quote.walls.length === 1 ? 'wall' : 'walls'} with ${kind}" aria-description="${n(quote.cost)} ${kind}${quote.issue ? ' · ' + html(quote.issue) : ''}"${quote.issue ? ` title="${html(quote.issue)}"` : ''}`,
      );
    const levelText = low === high ? `Level ${low}` : `Levels ${low}–${high}`;
    const note = gold.limitIssue ?? (!gold.walls.length
      ? requiredTownHall('wall', low + 1)
        ? `Requires Town Hall ${requiredTownHall('wall', low + 1)} for the next level.`
        : 'Maximum wall level reached.'
      : m.busy >= m.builders
        ? 'Gold and Elixir upgrades need a free builder.'
        : gold.skipped
          ? `${gold.walls.length} of ${walls.length} walls can upgrade; capped or unfinished walls stay as they are.`
          : gold.issue && !gold.short && (low < 4 || (pink.issue && !pink.short))
            ? 'Upgrade storage to hold the quoted amount, or select fewer walls.'
            : 'Instant upgrade · Requires one free builder');
    const tools = [
      buildingButton('info', 'info', actionCaption('info')),
      walls.length === 1
        ? buildingButton('move', `move:${anchor.id}`, actionCaption('move', 'Move'))
        : buildingButton('select_more', 'wall-single', 'Single wall'),
      buildingButton(
        'select_more',
        'wall-row',
        m.wallAxis ? 'Other row' : html(wallText.select),
        'game-btn',
        rowAvailable
          ? ''
          : `disabled aria-description="${m.wallAxis ? 'No perpendicular row at the selected wall' : 'Connect at least two walls to select a row'}"`,
      ),
      m.wallAxis
        ? buildingButton('move', 'wall-move', actionCaption('move', 'Move row'))
        : m.editing
          ? removeBuilding(anchor)
          : '',
    ].join('');
    const upgrades = m.editing ? '' : [
      gold.walls.length ? purchase('gold', gold) : '',
      gold.walls.length && low >= 4 ? purchase('elixir', pink) : '',
      this.ringButton(walls, true),
    ].join('');
    return `<section class="building-context wall-context ${m.editing ? 'wall-editor' : 'building-menu'}" data-anchor="${anchor.id}" data-wall-row="${!!m.wallAxis}" aria-label="Wall controls">
      <img class="context-art" src="${largeAsset('wall', anchor.level)}" alt="">
      <div class="context-info"><div class="building-caption"><h2>${walls.length === 1 ? 'Wall' : `${walls.length} Walls`}</h2> <span>(${levelText})</span></div>${m.wallAxis ? `<small>Connected row ${m.wallAxis === 'x' ? '↘' : '↙'}</small>` : ''}</div>
      <div class="context-actions">
        <div class="wall-tools">${tools}</div>
        ${m.editing || m.wallAxis ? '' : `<div class="wall-quantity" aria-label="Select walls of the same level">${adjust(-10)}${adjust(-1)}<span><b>${walls.length}</b><small>selected</small></span>${adjust(1)}${adjust(10)}</div>`}
        ${upgrades ? `<div class="wall-upgrade-actions">${upgrades}</div>` : ''}
      </div>
      <p class="wall-note">${m.editing ? (m.wallAxis ? 'Move or rotate this connected row together.' : rowAvailable ? 'Select a connected row or move this wall.' : 'No connected row here. Move this wall individually.') : note}</p>
      <button class="context-close" data-action="cancel" aria-label="Close wall selection">${icon('X', 18)}</button>
    </section>`;
  }

  private jumpToJourneyTier(index: number) {
    if (index !== -1 && (!Number.isInteger(index) || !JOURNEY_TIERS[index])) return;
    this.journeyJump = index;
    const select = this.modalEl.querySelector<HTMLSelectElement>('#journey-jump');
    if (select) select.value = String(index);
    const body = this.modalScrollBody();
    const target = this.modalEl.querySelector<HTMLElement>(
      index === -1 ? '#journey-overview-heading' : `#journey-tier-${index}`,
    );
    if (index !== -1) body?.scrollTo(0, 0);
    target?.scrollIntoView({ block: 'nearest', inline: 'center' });
    target?.focus({ preventScroll: true });
  }
  private journeyTimeLeft(milliseconds: number) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return seconds >= 86400
      ? `${Math.floor(seconds / 86400)}d ${Math.floor(seconds / 3600) % 24}h`
      : time(seconds);
  }
  private journeyQuestCard(view: NonNullable<ReturnType<typeof journeyView>['active']>) {
    const target = view.item
      ? `${nativeItemImage(view.item, 'journey-icon')} ${html(nativeItemName(view.item))}`
      : `<img class="journey-icon" src="${heroPortrait(view.hero)}" alt=""> ${html(HERO_SOURCE[view.hero])}`;
    const requirement = view.effectiveItem
      ? `Deploy ${html(HERO_SOURCE[view.hero])} carrying ${html(nativeItemName(view.effectiveItem))}. ${view.fallback ? `${html(nativeItemName(view.item!))} is not owned yet, so this starting item qualifies instead.` : ''}`
      : `Deploy ${html(HERO_SOURCE[view.hero])} in Battle or Ladder.`;
    return `<section class="journey-quest" data-journey-quest-tier="${view.tier}"><span class="eyebrow">ACTIVE HERO QUEST</span><h3 id="journey-quest-heading" tabindex="-1">${target}</h3><p>Earn <b>${n(view.stars)} / ${JOURNEY_QUEST_STARS}</b> stars in Battle or Ladder. <b data-journey-quest>${this.journeyTimeLeft(view.remaining)}</b> left.</p><div class="journey-bar" role="progressbar" aria-label="Hero Quest stars" aria-valuemin="0" aria-valuemax="${JOURNEY_QUEST_STARS}" aria-valuenow="${Math.min(JOURNEY_QUEST_STARS, view.stars)}"><i style="transform:${fillScale((view.stars / JOURNEY_QUEST_STARS) * 100)}"></i></div><p>${requirement}</p><p data-quest-readiness="${view.issue}">${html(view.label)}</p><p>Complete the quest to open Shiny, Glowy and Starry Ore Chests. Ore is stored up to your Blacksmith capacity.</p><div class="journey-quest-actions">${view.issue === 'equipment' && view.effectiveItem ? button(`native-item:${view.effectiveItem}`, 'Manage quest equipment', 'game-btn stone') : !view.ready ? button(`journey-prepare:${view.hero}`, 'Prepare quest hero', 'game-btn stone') : ''}${button('ladder', 'Play ladder match', `game-btn ${view.canPlay ? 'blue' : 'stone'}`, `${view.canPlay ? '' : 'disabled'} aria-description="${html(view.canPlay ? 'Deploy the required hero to earn quest stars' : view.label)}"`)}</div></section>`;
  }
  private journeyInventory() {
    const m = this.model,
      items = MAGIC_ITEM_KINDS.filter((k) => m.magicItemCount(k) > 0 || m.snackActive(k)),
      upgrading = HERO_KINDS.filter((h) => m.heroProgress(h)?.upgradeEnd);
    return `<section class="journey-items"><div class="journey-section-heading"><h3 id="journey-items-heading" tabindex="-1">Magic items · ${items.length} types held</h3>${button('magic-items', 'Manage magic items', 'game-btn stone')}</div>${
      items.length
        ? items
            .map((k) => {
              const def = MAGIC_ITEMS[k],
                book = k === 'book-of-heroes' || k === 'book-of-everything',
                targets = book ? upgrading.filter((h) => m.booksFor({ hero: h })[0] === k) : [];
              return `<article class="journey-item" data-journey-item="${k}">${def.icon ? `<img class="journey-icon" src="/${def.icon.path}" alt="">` : ''}<div class="journey-item-text"><strong>${html(def.name)}</strong><b>${n(m.magicItemCount(k))} / ${n(def.max)} held</b><small>${html(def.description)}</small></div>${k === MORSEL ? morselControls(m) : targets.length ? `<div class="journey-item-actions">${targets.map((h) => button(`book-of-heroes:${h}`, `Finish ${html(HERO_SOURCE[h])}`, 'game-btn green', `aria-description="Use one ${html(def.name)} to finish this hero upgrade"`)).join('')}</div>` : book ? '<small class="journey-hint">Use it while an eligible hero upgrades.</small>' : ''}</article>`;
            })
            .join('')
        : '<p>No magic items currently held. Claim rewards along the track or open the inventory.</p>'
    }</section>`;
  }
  private journey() {
    const m = this.model,
      view = journeyView(m);
    if (!view.open)
      return `<div class="modal-body journey-body journey-gate" data-journey-gate="${view.gate}"><section class="journey-locked"><h2>${icon('LockKeyhole', 23)} Hero’s Journey locked</h2><p>Hero’s Journey opens at Town Hall ${JOURNEY_TOWN_HALL} with a completed Hero Hall. Your Town Hall: ${m.townhallLevel}.</p>${view.gate === 'townhall' ? button('progression', 'Town Hall progression', 'game-btn blue') : view.gate === 'building' && view.building ? `<p>Hero Hall under construction · <b data-upgrade="${view.building.id}">${time((buildingFinishAt(m, view.building) - m.clock) / 1000)}</b> left.</p>${button(`select-building:${view.building.id}`, 'Locate Hero Hall', 'game-btn blue')}` : `<p>Build and finish the Hero Hall first.</p>${this.facilityLink()}`}</section></div>`;
    const quest = view.active
      ? this.journeyQuestCard(view.active)
      : '<section class="journey-quest journey-quest-idle"><h3>No active Hero Quest</h3><p>Start a reached Quest milestone to earn stars with its required hero or equipment. Only one quest can run at a time.</p></section>';
    return panels.journeyTrack(view, this.journeyJump, quest, this.journeyInventory());
  }
  private patchJourney(refs: NonNullable<LiveRefs['journey']>) {
    const m = this.model, quest = m.journey.quest;
    if (quest) setText(refs.timer, this.journeyTimeLeft(quest.ends - m.clock));
    const notes = refs.notes;
    if (!notes.length) return;
    // Passive collector ticks leave most previews unchanged. Structural changes
    // cover inventory, storage upgrades, equipment and hero readiness.
    const ore = m.ores;
    const balances = [m.structuralRevision, m.state.dark, m.state.elixir,
      ore.shiny, ore.glowy, ore.starry].join('/');
    if (refs.balances === balances) return;
    refs.balances = balances;
    const snapshot = journeySnapshot(m);
    for (const note of notes) {
      const index = Number(note.dataset.journeyPreview);
      if (JOURNEY_TIERS[index]) setText(note, journeyRewardPreview(m, index, snapshot).note);
    }
  }
  // ----------------------------------------------------------------- battle
  private battleHUD() {
    const replay = this.replayView();
    if (replay) return replayHUD(this.model, replay);
    const m = this.model,
      b = m.battle!;
    const scout =
      !b.started && !b.finished && !m.replay
        ? battleScoutView(m, this.scene.scoutingArtNotice())
        : null;
    const live = battleLiveView(m);
    const { enemy, wallet } = battleReadout(b, scout, live);
    if (b.nativeSplitRecall && typeof Image !== 'undefined')
      for (const asset of Object.values(RECALL_CARD_ART)) {
        if (this.recallCardImages.has(asset)) continue;
        const image = new Image();
        this.recallCardImages.set(asset, image);
        image.onerror = () => this.recallCardImages.delete(asset);
        image.decoding = 'async';
        image.src = asset;
      }
    const header = `${enemy}
 ${battleClock(b, scout
    ? `<small data-scout-clock-note>${scout.artNotice && scout.timed ? 'Countdown paused' : ''}</small>`
    : live ? `<small data-live-clock-note>${this.liveClockNote(live)}</small>` : '', null, scout?.clockNote)}
 ${wallet || (scout ? battleScore(b, '', 'scout') : '')}
 ${m.practiceGuide ? practiceGuideBanner(m, scout?.artNotice) : scout ? this.scoutingBanner(scout) : playTutorialButton(m)}`;
    const clockedHeader = scout
      ? `<div class="scouting-hud-top" data-scout-mode="${scout.mode}" data-scout-art="${scout.artNotice ? 'waiting' : 'ready'}">${header}</div>`
      : live
        ? `<div class="battle-live-top" data-live-mode="${live.mode}">${header}</div>`
        : header;
    if (m.replay) return clockedHeader;
    const heroes = heroDeck(m);
    return `${clockedHeader}
      <div class="battle-bottom">
        ${scout ? '' : battleScore(b, fillScale(b.destruction))}
        ${battleControls(b, m.searchCost, scout?.exitNote)}
        ${battleSpeedControl(m, scout?.speedNote)}
        <div class="deployment-message">
          <div class="deploy-label" role="status">${this.deployHint(heroes)}</div>
          <div class="battle-tip">${icon('MousePointer2', 19)}<span>Use the keys shown on the cards · Drag to move the camera</span></div>
        </div>
        <div class="deploy-tray deployment-strip">
          <button class="tray-scroll" data-action="deployment-scroll:left" aria-label="Scroll army left" aria-controls="deployment-cards"></button>
          <div class="army-tray" id="deployment-cards" ${deploymentAttributes(m.state.settings)} role="group" aria-label="Deployment army">${this.deploymentCards(b, heroes)}</div>
          <button class="tray-scroll" data-action="deployment-scroll:right" aria-label="Scroll army right" aria-controls="deployment-cards"></button>
        </div>
      </div>`;
  }

  private liveClockNote(view: NonNullable<ReturnType<typeof battleLiveView>>) {
    return this.scene.scoutingArtNotice()
      ? 'Battle paused'
      : view.timed
        ? ''
        : `Elapsed ${clock(view.elapsed)}`;
  }
  private patchLiveBattle() {
    const top = this.hudEl.querySelector<HTMLElement>('.battle-live-top');
    if (!top) return;
    const view = battleLiveView(this.model);
    if (!view) return;
    setText(top.querySelector('[data-live-clock-note]'), this.liveClockNote(view));
    patchBattleReadout(top, this.model, view);
    return view;
  }
  // ----------------------------------------------------------------- drawer
  private replayView() {
    if (!this.model.replay) return null;
    const art: ReplayArtState = this.scene.replayNeedsConnection()
      ? 'offline'
      : this.scene.scoutingArtNotice() ? 'loading' : 'ready';
    const range = this.hudEl.querySelector<HTMLInputElement>('#replay-progress');
    return replayTransportView(this.model, art,
      this.replayScrubPointer !== null && range ? Number(range.value) : undefined);
  }
  private patchReplayUI() {
    // A newer recording may exist while the pointer is still on the old transport.
    if (this.hudReplay !== this.model.replay) return;
    const view = this.replayView();
    if (view) patchReplayHUD(this.hudEl, view, this.pressedActions.size > 0, this.replayInputAt);
  }
  private deployHint(heroes?: ReturnType<typeof heroDeck>) {
    const m = this.model,
      b = m.battle!;
    if (m.activeSpell === 'revive' && b.nativeReviveTargets)
      return 'Revive · Tap a knocked-out Hero card or the battlefield';
    if (m.activeSpell) return `Tap the battlefield to cast ${SPELLS[m.activeSpell].name}`;
    const selected = heroes?.find(card => card.view.selected);
    if (selected) return heroDeploymentHint(selected, !this.compactDeployment.matches);
    if (m.activeSquad) {
      const name = SQUADS[m.activeSquad].name;
      if (b.remaining[m.activeSquad]) return name + ' · Tap to deploy';
      return allForcesSpent(b) ? allForcesDeployed : name + ' · All deployed';
    }
    if (!m.troopSelected) return allForcesSpent(b) ? allForcesDeployed : 'Select a troop, hero or spell';
    if (isSplitHog(m.activeTroop)) {
      const name = TROOPS[m.activeTroop].name;
      if (m.troopRemaining(m.activeTroop)) return name + ' · Recalled · Tap, hold or drag to redeploy';
      return allForcesSpent(b) ? allForcesDeployed : name + ' · All redeployed';
    }
    const siege = m.deployedSiege;
    if (siege?.kind === m.activeTroop)
      return this.siegeHasCargo(siege.id)
        ? `${TROOPS[siege.kind].name} · Release cargo destroys the machine and deploys its troops`
        : `${TROOPS[siege.kind].name} · End siege destroys this machine`;
    if (this.siegeUnavailable(m.activeTroop))
      return `${TROOPS[m.activeTroop].name} · Only one siege machine per attack`;
    if (b.remaining[m.activeTroop] <= 0) {
      if (allForcesSpent(b)) return allForcesDeployed;
      return b.carriedArmy[m.activeTroop] > 0
        ? `${TROOPS[m.activeTroop].name} · All deployed`
        : 'Select a troop, hero or spell';
    }
    const troop = TROOPS[m.activeTroop];
    const role = troop.prefersResources
      ? 'Resources ×2'
      : troop.wallBreaker
        ? 'Walls ×40'
        : troop.prefersDefenses
          ? 'Targets defenses'
          : troop.role.toLowerCase();
    const air = troop.flying && !role.startsWith('air') ? 'Air · ' : '';
    return `${troop.name} · ${air}${role} · ${placementHint}`;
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
        return `<button class="troop-card hero-card" data-action="heroes" data-card-state="${upgrading ? 'upgrading' : 'ready'}" aria-label="${HERO_SOURCE[kind]}, level ${progress.level}${upgrading ? ', upgrading' : ''}"><img src="${heroPortrait(kind, m.wardenMode)}" alt=""><span class="troop-level">★ ${progress.level}</span><span class="troop-name">${HERO_SOURCE[kind].replace('Barbarian ', '').replace('Archer ', '').replace('Grand ', '').replace('Royal ', '').replace('Minion ', '').replace('Dragon ', '')}</span></button>`;
      })
      .join('');
  }
  private facilityLink() {
    const kind = this.panel && FACILITIES[this.panel];
    return kind ? button('find-building', `Find ${html(BUILDINGS[kind].name)}`, 'game-btn blue') : '';
  }
  /** Show the requested building without picking it up or initiating a purchase. */
  private openBuildingCatalog(kind: BuildingKind, fallback: 'builders' | 'shop') {
    const fromBuild = this.menuPath.drawer?.panel === 'shop';
    this.tab = kind === 'builder' ? 'All' : BUILDINGS[kind].category;
    this.showDrawer('shop');
    // The dialog link disappears when the catalog opens. Restore a village control on close.
    const launcher = fromBuild || fallback === 'shop' ? '.shop-btn' : '.status-chips [data-action="builders"]';
    this.drawerLauncher = focusMark(this.hudEl.querySelector(launcher));
    const selector = `[data-action="build:${kind}"]`;
    this.revealShopTile(selector);
    const control = this.drawerEl.querySelector<HTMLButtonElement>(selector);
    if (!control) return;
    if (!control.disabled) control.focus({ preventScroll: true });
    else {
      const card = control.closest<HTMLElement>('.shop-tile');
      if (!card) return;
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
    }
  }
  private builderMenu(menu = builderMenu(this.model), key = this.builderMenuSignature(menu)) {
    this.builderMenuKey = key;
    this.builderWatch = watchBuilderQueue(this.model, menu);
    return builderQueue(this.model, menu);
  }

  private isWorkQueue() {
    return this.panel === 'builders' || this.panel === 'research-queue';
  }

  private positionWorkQueue() {
    const selector = this.panel === 'research-queue' ? '.researcher-count' : '.worker-count';
    const counter = this.hudEl.querySelector<HTMLElement>(selector);
    const backdrop = this.modalEl.querySelector<HTMLElement>('.modal-backdrop');
    if (!counter || !backdrop) return;
    const box = counter.getBoundingClientRect();
    if (!box.width) return;
    backdrop.style.setProperty('--worker-x', `${box.left + box.width / 2}px`);
    backdrop.style.setProperty('--worker-y', `${box.bottom}px`);
  }

  private builderMenuSignature(menu: ReturnType<typeof builderMenu>) {
    const m = this.model;
    return JSON.stringify({
      builders: m.builders,
      potion: [m.magicItemCount('builder-potion'), m.state.boosts?.builders?.end],
      busy: m.busy,
      huts: [
        m.countOf('builder'),
        m.maxCount('builder'),
        Math.min(m.state.gems, buildPrice('builder', m.countOf('builder')).cost),
      ],
      jobs: menu.jobs.map(({ end: _end, ...job }) => job),
      suggested: menu.suggested,
      other: menu.other,
    });
  }
  private researchQueueSignature() {
    const m = this.model;
    return [m.structuralRevision, m.state.elixir, m.state.dark].join('/');
  }

  private laboratoryMenu() {
    this.researchQueueKey = this.researchQueueSignature();
    return researchQueue(this.model);
  }

  private updateResearchQueue() {
    if (this.researchQueueKey === this.researchQueueSignature()) return false;
    const content = this.modalEl.querySelector<HTMLElement>('.research-queue');
    if (!content) return false;
    this.patchWorkQueue(content, this.laboratoryMenu());
    return true;
  }

  private patchWorkQueue(content: HTMLElement, markup: string) {
    // A quote changed or a job moved in the deadline order. Preserve focus and
    // the scroll anchor when the same row moves between recommendation groups.
    const active = document.activeElement;
    const mark = content.contains(active) ? focusMark(active) : null;
    const scroll = content.scrollTop;
    const before =
      mark && active instanceof HTMLElement
        ? active.getBoundingClientRect().top - content.getBoundingClientRect().top
        : null;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const next = template.content.firstElementChild!;
    // Keep the actual button nodes, including rows that move between the two
    // recommendation groups. A touch or keyboard target retains its identity.
    const previousButtons = new Map(
      Array.from(content.querySelectorAll<HTMLButtonElement>('button[data-action]')).map(
        (btn) => [btn.dataset.action, btn],
      ),
    );
    for (const incoming of Array.from(
      next.querySelectorAll<HTMLButtonElement>('button[data-action]'),
    )) {
      const old = previousButtons.get(incoming.dataset.action);
      if (!old) continue;
      for (const attr of Array.from(old.attributes))
        if (!incoming.hasAttribute(attr.name)) old.removeAttribute(attr.name);
      for (const attr of Array.from(incoming.attributes))
        if (old.getAttribute(attr.name) !== attr.value) old.setAttribute(attr.name, attr.value);
      if (old.innerHTML !== incoming.innerHTML) old.innerHTML = incoming.innerHTML;
      incoming.replaceWith(old);
    }
    content.replaceChildren(...Array.from(next.childNodes));
    content.scrollTop = scroll;
    restoreFocusMark(mark);
    if (mark && content.contains(document.activeElement) && before !== null) {
      const after =
        document.activeElement!.getBoundingClientRect().top - content.getBoundingClientRect().top;
      content.scrollTop += after - before;
    } else if (mark)
      this.modalEl
        .querySelector<HTMLElement>('[data-action="close"]')
        ?.focus({ preventScroll: true });
  }

  private updateBuilderMenu() {
    const content = this.modalEl.querySelector<HTMLElement>('.builder-menu');
    if (!content) return false;
    if (!this.builderWatch?.current(this.model)) {
      const menu = builderMenu(this.model);
      const key = this.builderMenuSignature(menu);
      if (key !== this.builderMenuKey) {
        this.patchWorkQueue(content, this.builderMenu(menu, key));
        return true;
      }
      this.builderWatch = watchBuilderQueue(this.model, menu);
    }
    // Only the timers, accessible countdowns, and job bars change on ordinary ticks.
    for (const j of this.builderWatch.jobs) {
      const row = content.querySelector<HTMLButtonElement>(
        `[data-builder-job="${j.hero ? `hero:${j.hero}` : `building:${j.id}`}"]`,
      );
      if (!row) continue;
      const timeLeft = builderTime(this.model, j);
      if (j === this.builderWatch.jobs[0])
        setText(content.querySelector('[data-next-builder-finish]'), timeLeft);
      const name = row.querySelector('.builder-option-main > small')?.textContent ?? j.detail;
      const label = `${j.name}, ${name}, ${timeLeft} left`;
      if (row.getAttribute('aria-label') !== label) row.setAttribute('aria-label', label);
      const progress = row.querySelector<HTMLProgressElement>('[data-builder-progress]');
      const value = builderJobProgress(this.model, j);
      if (progress && value !== null && progress.value !== value) progress.value = value;
    }
    return false;
  }
  private focusTreasureReturn(review: TreasureReview) {
    const tile = this.drawerEl.querySelector<HTMLElement>(
      `[data-pack="${review.resource}-${review.share}"]`,
    );
    const target =
      tile?.querySelector<HTMLElement>('[data-action^="treasure-pack:"]:enabled') ||
      tile?.querySelector<HTMLElement>('h3') ||
      this.drawerEl.querySelector<HTMLElement>(`[data-action="tab:${GEM_TEXTS.treasureTab}"]`);
    if (target && target.matches('h3')) target.tabIndex = -1;
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    target?.focus({ preventScroll: true });
  }
  private focusTreasureReview() {
    const target =
      this.modalEl.querySelector<HTMLElement>('[data-action="treasure-review"]:enabled') ||
      this.modalEl.querySelector<HTMLElement>('[data-action="treasure-buy"]:enabled') ||
      this.modalEl.querySelector<HTMLElement>('[data-treasure-heading]');
    target?.scrollIntoView({ block: 'nearest' });
    target?.focus({ preventScroll: true });
  }
  private treasureTitle() {
    const p = this.treasureConfirm;
    return p ? GEM_TEXTS.packHeader.replace('<resource>', GEM_TEXTS[p.resource]) : 'Treasure';
  }
  private displayedPack: ReturnType<typeof treasureReviewView> | null = null;
  private patchTreasure(limits?: ReturnType<GameModel['resourceCaps']>) {
    const p = this.treasureConfirm;
    if (!p || this.pressedActions.size) return;
    const view = treasureReviewView(this.model, p, limits?.[p.resource]);
    const last = this.displayedPack;
    if (
      last?.reviewed === view.reviewed &&
      last.stored === view.stored &&
      last.capacity === view.capacity &&
      last.wallet === view.wallet &&
      last.state === view.state &&
      last.canReview === view.canReview
    ) return;
    const body = this.modalEl.querySelector<HTMLElement>('.treasure-confirm-body');
    if (!body) return;
    this.displayedPack = view;
    patchGemOffer(body, view);
  }
  private treasureBody() {
    const p = this.treasureConfirm;
    this.displayedPack = p && treasureReviewView(this.model, p);
    return this.displayedPack ? gemOfferBody(this.displayedPack) : emptyOffer(true);
  }
  private shortfallView() {
    return this.shortfallReview ? shortfallReviewView(this.model, this.shortfallReview) : null;
  }
  private focusShortfallAction() {
    (
      this.modalEl.querySelector<HTMLElement>('[data-shortfall-primary]:enabled') ??
      this.modalEl.querySelector<HTMLElement>('.shortfall-footer [data-action="close"]')
    )?.focus({ preventScroll: true });
  }
  private patchShortfall() {
    // A held Review or Return button must never turn into Buy under the pointer.
    // Dispatch still rechecks the live terms and eligibility before any payment.
    if (this.pressedActions.size) return;
    const view = this.shortfallView();
    const last = this.displayedOffer;
    if (!view || !last) {
      if (view !== last) this.render();
      return;
    }
    if (
      last.reviewed === view.reviewed &&
      last.held === view.held &&
      last.wallet === view.wallet &&
      last.capacity === view.capacity &&
      last.issue === view.issue &&
      last.subject === view.subject &&
      last.offer.cost === view.offer.cost &&
      last.offer.resource === view.offer.resource
    ) return;
    const body = this.modalEl.querySelector<HTMLElement>('.shortfall-review-body');
    if (!body) return;
    this.displayedOffer = view;
    patchGemOffer(body, view);
  }
  private shortfallBody() {
    const view = this.shortfallView();
    this.displayedOffer = view;
    return view ? gemOfferBody(view) : emptyOffer(false);
  }
  /** The Trader's Weekly Deals: the free one, then this week's Gem offers. */
  private treasuryReceipt?: TreasuryReceipt;

  private dealReview?: {
    quote: NonNullable<ReturnType<typeof paidDealReview>>;
    dialog: HTMLDialogElement;
  };
  private traderLayout = '';

  private traderLayoutKey() {
    const m = this.model;
    return `${traderWeek(m.clock)}/${m.townhallLevel}/${!!m.blacksmith}`;
  }

  private leaveDealReview(confirm = false) {
    if (!this.dealReview) return;
    const { quote, dialog } = this.dealReview;
    this.dealReview = undefined;
    dialog.close();
    dialog.remove();
    if (confirm && !dialog.hasAttribute('data-expired')) {
      if (panels.currentPaidDeal(this.model, quote)) this.model.buyDeal(quote.deal.id, quote.week);
      else this.toast('Deal or balance changed. Review the offer again.');
    }
    this.render();
    this.focusTraderDeal(quote.deal.id);
  }

  private focusTraderDeal(id: string) {
    const card = this.modalEl.querySelector<HTMLElement>(`[data-deal="${id}"]`);
    const target =
      card?.querySelector<HTMLElement>(`[data-action="trader-buy:${id}"]:enabled`) ||
      card?.querySelector<HTMLElement>('h3') ||
      this.modalEl.querySelector<HTMLElement>('[data-deal] h3');
    target?.scrollIntoView({ block: 'nearest' });
    target?.focus({ preventScroll: true });
  }
  private traderGateText() {
    const th = this.model.townhallLevel;
    return th < TRADER_TOWN_HALL
      ? `Trader arrives at Town Hall Level ${TRADER_TOWN_HALL}. Gem deals unlock at ${TRADER_GEM_TOWN_HALL}.`
      : th < TRADER_GEM_TOWN_HALL
        ? `Gem Offers unlock at Town Hall Level ${TRADER_GEM_TOWN_HALL}.`
        : '';
  }
  private traderStatus(view: ReturnType<typeof traderDealView>) {
    return view.state === 'ready'
      ? view.deal.gems
        ? 'Available'
        : 'Free claim'
      : view.state === 'sold'
        ? 'Out of stock'
        : view.state === 'storage'
          ? 'Storage Full'
          : view.state === 'gems'
            ? `Need ${n(view.missingGems)} gems`
            : 'Locked';
  }
  private traderNote(view: ReturnType<typeof traderDealView>) {
    const d = view.deal;
    switch (view.state) {
      case 'ready':
        return `${d.gems ? 'After purchase' : 'After claim'}: ${n(view.afterHeld)} / ${n(view.capacity)} held${d.gems ? ` · ${n(view.afterGems)} gems remaining` : ' · no gems spent'}.`;
      case 'sold':
        return 'Out of stock · This offer restocks with the next weekly rotation.';
      case 'storage':
        return `Storage Full · This bundle needs room for all ${n(d.amount)}. Only ${n(view.room)} fit; make room for ${n(view.missingRoom)} more.`;
      case 'gems':
        return `Not enough gems · Need ${n(view.missingGems)} more gems to buy this bundle.`;
      default:
        return view.issue ?? '';
    }
  }
  private traderManageButton(view: ReturnType<typeof traderDealView>, week: number) {
    return view.state === 'storage'
      ? button(
          `trader-manage:${view.deal.id}`,
          view.item ? 'Manage items' : 'Check ore storage',
          'game-btn blue',
          `data-deal-week="${week}" aria-label="${view.item ? 'Manage' : 'Check storage for'} ${html(view.name)}"`,
        )
      : '';
  }
  // A live countdown should not rebuild the seven quotes or write to a
  // held button. Key the snapshot by the mounted list so returns start fresh.
  private traderViews = new WeakMap<HTMLElement, ReturnType<typeof weeklyDealsView>>();

  private patchTrader() {
    if (this.dealReview) {
      panels.checkTraderReview(this.model, this.dealReview.quote, this.dealReview.dialog);
      return;
    }
    const m = this.model,
      body = this.modalEl.querySelector<HTMLElement>('.weekly-deals-body');
    if (!body) return;
    const previous = this.traderViews.get(body);
    setText(
      this.modalEl.querySelector('[data-panel="trader"] .modal-header p'),
      this.panelText.deals(),
    );
    if (previous && panels.weeklyDealsUnchanged(m, previous)) return;
    const summary = panels.weeklyDealsView(m);
    // A rotation changes the cards, not just their countdown. Rebuild after a pending press,
    // while the purchase command itself rejects a button from the older week.
    if (
      Number(body.dataset.traderWeek) !== summary.week ||
      !!body.querySelector('.weekly-gate') !== !!this.traderGateText()
    ) {
      this.scheduleRender();
      return;
    }
    this.traderViews.set(body, summary);
    setText(this.modalEl.querySelector('[data-trader-gems]'), n(summary.gems));
    setText(
      this.modalEl.querySelector('[data-trader-stock]'),
      `${summary.left} / ${summary.total}`,
    );
    setText(this.modalEl.querySelector('[data-trader-ready]'), String(summary.ready));
    setText(body.querySelector('[data-trader-gate-note]'), this.traderGateText());
    setText(body.querySelector('[data-trader-th]'), String(m.townhallLevel));
    for (const view of summary.deals) {
      const card = body.querySelector<HTMLElement>(`[data-deal="${view.deal.id}"]`);
      if (!card) continue;
      card.dataset.dealState = view.state;
      setText(card.querySelector('[data-deal-stock]'), `${view.left}/${view.deal.quantity} left`);
      setText(card.querySelector('[data-deal-status]'), this.traderStatus(view));
      setText(card.querySelector('[data-deal-held]'), n(view.held));
      setText(card.querySelector('[data-deal-capacity]'), n(view.capacity));
      setText(card.querySelector('[data-deal-room]'), n(view.room));
      setText(card.querySelector('[data-deal-note]'), this.traderNote(view));
      const buy = card.querySelector<HTMLButtonElement>('[data-action^="trader-buy:"]');
      if (buy) {
        const focused = document.activeElement === buy;
        buy.disabled = view.state !== 'ready';
        if (focused && buy.disabled) this.focusTraderDeal(view.deal.id);
      }
      const manage = card.querySelector<HTMLElement>('[data-deal-manage]');
      if (manage && (view.state === 'storage') !== !!manage.querySelector('button')) {
        const focused = manage.contains(document.activeElement);
        manage.innerHTML = this.traderManageButton(view, summary.week);
        if (focused) this.focusTraderDeal(view.deal.id);
      }
    }
  }
  private traderArt(view: ReturnType<typeof traderDealView>) {
    const item = view.item ? MAGIC_ITEMS[view.item] : undefined;
    return item?.icon
      ? `<img src="/${item.icon.path}" alt="" width="54" height="54" loading="lazy">`
      : view.ore
        ? `<img src="/assets/hud-native/v19/trader-${view.ore}.png" alt="">`
        : icon('Sparkles', 30);
  }

  private trader() {
    if (this.panel === 'trader-equipment') return this.traderEquipment();
    this.traderLayout = this.traderLayoutKey();
    const m = this.model,
      summary = panels.weeklyDealsView(m),
      gate = this.traderGateText();
    const cards = summary.deals
      .map((view) => {
        const d = view.deal;
        const item = view.item ? MAGIC_ITEMS[view.item] : undefined;
        const art = this.traderArt(view);
        const description = item
          ? item.description
          : m.blacksmith
            ? 'Used for Hero Equipment upgrades at the Blacksmith.'
            : 'Ore can be held before building the Blacksmith and used for equipment later.';
        const price = d.gems ? `<span>${n(d.gems)}</span><i aria-hidden="true"></i>` : 'Free';
        const label = `Buy ${d.amount} ${view.name} ${d.gems ? `for ${n(d.gems)} gems` : 'for free'}`;
        const note = this.traderNote(view);
        return `<article class="trader-deal weekly-deal" data-deal="${d.id}" data-deal-state="${view.state}">
          <div class="weekly-face">
            <h3 id="trader-heading-${d.id}" tabindex="-1">
              <span class="weekly-amount"><span>${n(d.amount)}×</span></span> ${html(view.name)}
            </h3>
            <div class="weekly-deal-art">${art}</div>
            <details class="weekly-info">
              <summary aria-label="Information about ${html(view.name)}"></summary>
              <div class="weekly-description" tabindex="0" role="region" aria-labelledby="trader-heading-${d.id}">
                <p>${html(description)}</p>
                <p>${view.item ? 'Inventory' : 'Ore storage'} <b data-deal-held>${n(view.held)}</b> / <b data-deal-capacity>${n(view.capacity)}</b> · Room <b data-deal-room>${n(view.room)}</b></p>
                <p id="trader-note-${d.id}" data-deal-note>${html(note)}</p>
              </div>
            </details>
            <div class="weekly-availability">
              <span data-deal-status>${html(this.traderStatus(view))}</span>
              <b data-deal-stock>${view.left}/${d.quantity} left</b>
            </div>
            ${button(`trader-buy:${d.id}`, price, 'weekly-price', `data-deal-week="${summary.week}" ${view.state === 'ready' ? '' : 'disabled'} aria-label="${html(label)}" aria-describedby="trader-note-${d.id}"`)}
          </div>
          <div data-deal-manage>${this.traderManageButton(view, summary.week)}</div>
        </article>`;
      })
      .join('');
    return `<section class="weekly-deals-toolbar" aria-label="Weekly offer summary"><div><b>Next reset</b><small>${html(panels.weeklyResetDate(summary.reset))}</small></div><div><span><b data-trader-ready>${summary.ready}</b> of ${summary.deals.length} offers available</span><small><b data-trader-stock>${summary.left} / ${summary.total}</b> purchases left</small></div><div class="trader-wallet">${gem} <b data-trader-gems>${n(summary.gems)}</b> gems</div></section><div class="modal-body magic-items-body weekly-deals-body" data-trader-week="${summary.week}">${gate ? `<section class="weekly-gate"><p><b data-trader-gate-note>${html(gate)}</b> Your Town Hall is level <span data-trader-th>${m.townhallLevel}</span>.</p>${button('progression', 'Town Hall progression', 'game-btn blue')}</section>` : ''}<div class="magic-item-grid">${cards}</div><p class="weekly-intro">Each purchase gives the full listed bundle. The offers and purchase limits refresh together every Tuesday.</p><p class="weekly-intro">Raid Medal deals require Clan Capital, which is not available here.</p></div><footer class="modal-footer trader-footer weekly-deals-footer">${button('trader-equipment', `${icon('Anvil', 16)} Epic Equipment`, 'game-btn orange')}${button('magic-items', `${icon('Sparkles', 16)} Magic items`, 'game-btn stone')}</footer>`;
  }
  private focusEpicCard(slug: string) {
    const heading = this.modalEl.querySelector<HTMLElement>(`#epic-shop-heading-${slug}`);
    heading?.scrollIntoView({ block: 'nearest' });
    heading?.focus({ preventScroll: true });
  }
  private epicForgeState() {
    const m = this.model;
    if (m.blacksmith) return 'ready';
    return m.state.buildings.some((b) => b.kind === 'blacksmith' && b.constructing)
      ? 'constructing'
      : 'missing';
  }
  private epicShopNote(view: ReturnType<typeof epicShopItemView>) {
    switch (view.state) {
      case 'owned':
        return view.unlocked
          ? view.level === view.max
            ? 'Already owned at maximum level. Open Details to equip.'
            : 'Already owned. Open Details to equip or upgrade.'
          : 'Already owned. Complete the Blacksmith to manage equipment.';
      case 'forge':
        return 'Build a Blacksmith before acquiring Epic equipment.';
      case 'constructing':
        return 'Complete Blacksmith construction before acquiring Epic equipment.';
      case 'battle':
        return 'Return to your village to acquire equipment.';
      case 'gems':
        return `Not enough gems · Need ${n(view.missingGems)} more.`;
      default:
        return `After purchase: ${n(view.afterGems)} gems remaining.`;
    }
  }
  private epicEquipText(view: ReturnType<typeof epicShopItemView>) {
    return !view.owned
      ? 'Not owned · Level 1 preview'
      : view.equippedSlot >= 0
        ? `Equipped in slot ${view.equippedSlot + 1}`
        : 'Owned · Not equipped';
  }
  private epicCapText(view: ReturnType<typeof epicShopItemView>) {
    return !view.unlocked
      ? view.level === view.max
        ? `Maximum level ${view.max} reached.`
        : `Maximum level ${view.max} · Complete the Blacksmith to upgrade.`
      : view.surplusCap
        ? `Blacksmith cap ${view.cap} · Retained level ${view.level} is above this cap.${view.level === view.max ? ' Maximum level reached.' : ''}`
        : view.level === view.max
          ? `Maximum level ${view.max} reached.`
          : `Blacksmith cap ${view.cap} · Maximum level ${view.max}`;
  }
  private epicHeroTabs(roster: ReturnType<typeof epicShopRoster>) {
    return `<div class="shop-tabs epic-shop-tabs" role="tablist" aria-label="Epic equipment by hero">${roster.map(({ hero, catalog, owned }) => button(`trader-equipment-hero:${hero}`, `<img src="${heroPortrait(hero, this.model.wardenMode)}" alt=""><span>${html(HERO_SOURCE[hero].split(' ').pop()!)}</span><small data-epic-tab-count="${hero}"><b>${owned}/${catalog.length}</b><span> owned</span></small>`, `tab ${this.inspectedSmithHero === hero ? 'active' : ''}`, `title="${html(HERO_SOURCE[hero])}" aria-label="${html(HERO_SOURCE[hero])}" id="trader-equipment-hero-tab-${hero}" role="tab" aria-selected="${this.inspectedSmithHero === hero}" tabindex="${this.inspectedSmithHero === hero ? 0 : -1}" aria-controls="trader-equipment-hero-panel"`)).join('')}</div>`;
  }
  private epicUpdates = new WeakMap<HTMLElement, string>();
  private patchEpicShop() {
    const m = this.model,
      body = this.modalEl.querySelector<HTMLElement>('.trader-equipment-body');
    if (!body) return;
    const roster = panels.epicShopRoster(m),
      forge = this.epicForgeState(),
      selected = roster.find((r) => r.hero === this.inspectedSmithHero);
    if (
      body.dataset.epicRoster !== roster.map((r) => r.hero).join(',') ||
      body.dataset.epicForge !== forge ||
      body.dataset.epicHero !== (selected?.hero ?? '') ||
      (forge === 'missing' && body.dataset.epicTownhall !== String(m.townhallLevel))
    ) {
      this.scheduleRender();
      return;
    }
    // Only the selected hero needs level and slot details. Other tabs show totals.
    const gear = m.state.gear;
    const revision = [
      m.state.gems,
      !!m.battle,
      m.blacksmithLevel,
      m.wardenMode,
      ...roster.map((r) => r.owned),
      ...(selected?.catalog.map((slug) => gear?.levels[slug]) ?? []),
      ...(selected ? (gear?.loadouts[selected.hero] ?? []) : []),
    ].join('|');
    if (this.epicUpdates.get(body) === revision) return;
    this.epicUpdates.set(body, revision);
    setText(this.modalEl.querySelector('[data-epic-wallet]'), n(m.state.gems));
    setText(
      this.modalEl.querySelector('[data-epic-total]'),
      `${roster.reduce((n, r) => n + r.owned, 0)} / ${roster.reduce((n, r) => n + r.catalog.length, 0)}`,
    );
    setText(
      this.modalEl.querySelector('[data-epic-selected-total]'),
      selected ? `${selected.owned} / ${selected.catalog.length}` : '0 / 0',
    );
    for (const r of roster)
      setText(
        this.modalEl.querySelector(`[data-epic-tab-count="${r.hero}"] b`),
        `${r.owned}/${r.catalog.length}`,
      );
    for (const slug of selected?.catalog ?? []) {
      const card = body.querySelector<HTMLElement>(`[data-epic="${slug}"]`),
        view = panels.epicShopItemView(m, slug);
      if (!card) continue;
      if (
        card.dataset.epicLevel !== String(view.level ?? 0) ||
        card.dataset.epicSlot !== String(view.equippedSlot)
      ) {
        this.scheduleRender();
        continue;
      }
      card.dataset.epicState = view.state;
      setText(card.querySelector('[data-epic-note]'), this.epicShopNote(view));
      setText(card.querySelector('[data-epic-equip]'), this.epicEquipText(view));
      setText(card.querySelector('[data-epic-cap]'), this.epicCapText(view));
      const buy = card.querySelector<HTMLButtonElement>(`[data-action="epic-buy:${slug}"]`);
      if (buy) {
        const focused = document.activeElement === buy;
        buy.disabled = !view.canBuyEpic;
        buy.classList.toggle('green', view.canBuyEpic);
        buy.classList.toggle('stone', !view.canBuyEpic);
        buy.setAttribute('aria-description', this.epicShopNote(view));
        if (focused && buy.disabled) this.focusEpicCard(slug);
      }
    }
  }
  /** Permanent Epic purchases share the Blacksmith command and do not consume weekly deals. */
  private traderEquipment() {
    const m = this.model,
      roster = panels.epicShopRoster(m),
      forge = this.epicForgeState();
    if (roster.length && !roster.some((r) => r.hero === this.inspectedSmithHero))
      this.inspectedSmithHero = roster[0].hero;
    const selected = roster.find((r) => r.hero === this.inspectedSmithHero),
      hero = selected?.hero,
      catalog = selected?.catalog ?? [];
    const summary = `<div class="epic-shop-summary"><div><b data-epic-total>${roster.reduce((n, r) => n + r.owned, 0)} / ${roster.reduce((n, r) => n + r.catalog.length, 0)}</b> owned</div><div class="trader-wallet">${gem} <span><b data-epic-wallet>${n(m.state.gems)}</b></span></div></div>`;
    const forgeBuilding = m.state.buildings.find((b) => b.kind === 'blacksmith');
    const gate =
      forge === 'ready'
        ? ''
        : `<section class="epic-shop-gate"><p>${forge === 'constructing' ? `Blacksmith under construction${forgeBuilding?.upgradeEnd ? ` · <b data-upgrade="${forgeBuilding.id}">${time((buildingFinishAt(m, forgeBuilding) - m.clock) / 1000)}</b> left` : ''}. Complete it to buy Epic items.` : 'Build a Blacksmith at Town Hall 8 to purchase Epic equipment.'}</p>${forge === 'constructing' && forgeBuilding ? button(`select-building:${forgeBuilding.id}`, 'Locate Blacksmith', 'game-btn blue') : m.townhallLevel < 8 ? button('progression', 'Town Hall progression', 'game-btn blue') : button('blacksmith', 'Blacksmith requirements', 'game-btn blue')}</section>`;
    const cards = catalog
      .map((slug) => {
        const view = panels.epicShopItemView(m, slug),
          preview = panels.epicShopPreview(slug, view.inspectLevel),
          name = nativeItemName(slug);
        const price = `${gem} ${n(EPIC_ITEM_GEMS)}`;
        return `<article class="magic-item trader-epic epic-shop-card" data-epic="${slug}" data-epic-state="${view.state}" data-epic-level="${view.level ?? 0}" data-epic-slot="${view.equippedSlot}"><div class="epic-shop-art equipment-face" ${view.equippedSlot >= 0 ? 'data-item-state="equipped"' : ''}>${nativeItemImage(slug)}${view.owned ? `<span class="equipment-level" data-max="${view.level === view.max}">${view.level}</span>` : ''}${view.equippedSlot >= 0 ? '<span class="equipment-badge" aria-hidden="true"></span>' : ''}</div><div class="epic-shop-title"><h3 id="epic-shop-heading-${slug}" tabindex="-1">${html(name)} <b>${view.owned ? `Level ${view.level}` : 'Epic'}</b></h3><small class="epic-shop-owner">${preview.passive ? 'Passive ability' : 'Active ability'}</small><strong class="epic-shop-status" data-epic-equip>${html(this.epicEquipText(view))}</strong></div><div class="epic-shop-card-details"><p>${html(preview.description)}</p>${preview.attributes.length ? `<dl class="epic-shop-attributes" aria-label="${html(name)} level ${view.inspectLevel} preview">${preview.attributes.map(([label, value]) => `<div><dt>${html(label)}</dt><dd>${html(value)}</dd></div>`).join('')}</dl>` : ''}<p class="epic-shop-cap" data-epic-cap>${html(this.epicCapText(view))}</p><div class="epic-shop-actions">${button(`epic-buy:${slug}`, view.owned ? 'Owned' : price, `game-btn ${view.canBuyEpic ? 'green' : 'stone'}`, `${view.canBuyEpic ? '' : 'disabled'} aria-label="${html(view.owned ? `${name}: owned` : `Buy ${name} for ${n(EPIC_ITEM_GEMS)} gems`)}" aria-description="${html(this.epicShopNote(view))}" aria-describedby="epic-shop-note-${slug}"`)}${button(`native-item:${slug}`, 'Details', 'game-btn stone', `aria-label="Details for ${html(name)}"`)}</div><p class="epic-shop-note" id="epic-shop-note-${slug}" data-epic-note>${html(this.epicShopNote(view))}</p></div></article>`;
      })
      .join('');
    return `<div class="epic-shop-toolbar">${summary}${roster.length ? this.epicHeroTabs(roster) : ''}</div><div class="modal-body trader-equipment-body epic-shop-body" data-epic-roster="${roster.map((r) => r.hero).join(',')}" data-epic-forge="${forge}" data-epic-townhall="${m.townhallLevel}" data-epic-hero="${hero ?? ''}"${hero ? ` id="trader-equipment-hero-panel" role="tabpanel" aria-labelledby="trader-equipment-hero-tab-${hero}"` : ''}>${gate}${hero ? `<div class="epic-shop-roster-title"><h2>${html(HERO_SOURCE[hero])}</h2><b data-epic-selected-total>${selected!.owned} / ${catalog.length}</b> owned</div><div class="magic-item-grid">${cards || '<p class="army-empty">This hero has no Epic equipment.</p>'}</div>` : `<section class="epic-shop-empty"><p>Recruit a hero at the Hero Hall to see its Epic equipment.</p>${button('heroes', 'Hero Hall', 'game-btn blue')}</section>`}<p class="epic-shop-note">Purchasing equipment does not equip it or change weekly offer stock. Manage upgrades and slots in its Details.</p></div><footer class="modal-footer trader-footer epic-shop-footer">${button('trader', `${icon('ShoppingBasket', 16)} Weekly Deals`, 'game-btn stone')}<span>Open Details to equip or upgrade</span></footer>`;
  }
  private magicSelection?: string;
  private inventoryReview?: InventoryReview;

  private inventoryView?: ReturnType<typeof inventoryWindow>;
  private focusMagicCard(kind: string, action?: string) {
    if (this.toastScope) this.toast('');
    this.magicSelection = kind;
    this.render();
    const card = this.modalEl.querySelector<HTMLElement>(`[data-item="${kind}"]`);
    const target = (action && card?.querySelector<HTMLElement>(`[data-action="${action}"]:enabled`))
      || card?.querySelector<HTMLElement>('h3');
    revealInventoryTile(this.modalEl);
    target?.scrollIntoView({ block: 'nearest' });
    target?.focus({ preventScroll: true });
  }

  private itemLauncher(kind: string) {
    const source = this.actionSource;
    if (!source || source.dataset.buildingItem !== kind || !this.contextEl.contains(source)) return;
    return selectedItemBuilding(this.model, kind, Number(source.dataset.itemBuilding));
  }

  private reviewInventory(kind: string, action: string, key?: string) {
    if (this.inventoryReview || !validMagicItem(kind)) return;
    const building =
      !this.panel && (action === `item-rune:${kind}` || action === `item-potion:${kind}`)
        ? this.itemLauncher(kind)
        : undefined;
    if (
      !building &&
      (this.panel !== 'magic-items' ||
        this.actionSource?.closest<HTMLElement>('[data-item]')?.dataset.item !== kind)
    )
      return;
    const review = panels.reviewItem(this.model, kind, action, key, building);
    if (!review) {
      if (!building) this.focusMagicCard(kind);
      return;
    }
    if (this.toastScope) this.toast('');
    this.inventoryReview = review;
    if (building) this.show('magic-items');
    else this.render();
    this.modalEl.querySelector<HTMLElement>('.inventory-cancel')?.focus();
  }

  private leaveInventoryReview() {
    const review = this.inventoryReview;
    if (!review || this.panel !== 'magic-items') return;
    this.inventoryReview = undefined;
    if (review.building) this.closePanel();
    else this.focusMagicCard(review.kind, review.action);
  }

  private focusHeroCard(kind: HeroKind, preferredAction?: string) {
    const card = this.modalEl.querySelector<HTMLElement>(`[data-hero="${kind}"]`);
    const target =
      (preferredAction &&
        card?.querySelector<HTMLElement>(`[data-action="${preferredAction}"]:enabled`)) ||
      card?.querySelector<HTMLElement>('h2');
    if (target) {
      target.scrollIntoView({ block: 'nearest' });
      target.focus({ preventScroll: true });
    } else
      this.modalEl
        .querySelector<HTMLElement>('[data-action="close"]')
        ?.focus({ preventScroll: true });
  }
  private jumpToHero(kind: HeroKind) {
    this.heroHallJump = kind;
    const select = this.modalEl.querySelector<HTMLSelectElement>('#hero-hall-jump');
    if (select) select.value = kind;
    const target = this.modalEl.querySelector<HTMLElement>(`#hero-hall-heading-${kind}`);
    target?.closest('[data-hero]')?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }
  private heroes() {
    const m = this.model,
      { hall, building, state } = heroHallState(m);
    if (!hall) {
      const constructing = state === 'building' && building;
      return `<div class="modal-body hero-body hero-hall-empty" data-hall-state="${state}"><div class="hero-portrait"><img src="${hudAsset('king')}" alt="Barbarian King"></div><h2>${constructing ? 'Hero Hall under construction' : 'Meet the Barbarian King'}</h2><p>${constructing ? `Your Hero Hall will unlock its first hero when construction completes. Time left: <b data-upgrade="${building.id}">${time((buildingFinishAt(m, building) - m.clock) / 1000)}</b>.` : `Build a Hero Hall at Town Hall 4 to unlock your first hero. ${state === 'locked' ? 'Your Town Hall is level ' + m.townhallLevel + '.' : 'Find the Hero Hall under Build → Army.'}`}</p><p>Heroes fight without using army housing and return at full health for each new attack.</p>${constructing ? button(`select-building:${building.id}`, 'Locate Hero Hall', 'game-btn blue') : this.facilityLink()}</div>`;
    }
    const slots = m.heroSlotCount,
      lineup = m.heroLineup,
      views = new Map(HERO_KINDS.map((kind) => [kind, heroHallUpgradeView(m, kind)]));
    const ready = new Map(m.heroSetups().map(({ kind, level }) => [kind, level]));
    const options = HERO_KINDS.map(
      (kind) =>
        `<option value="${kind}"${this.heroHallJump === kind ? ' selected' : ''}>${html(HERO_SOURCE[kind])}${m.heroUnlocked(kind) ? '' : ' · Locked'}</option>`,
    ).join('');
    const roster = Array.from({ length: slots }, (_, index) => {
      const kind = lineup[index],
        hero = kind ? m.heroProgress(kind) : undefined;
      return `<li data-hero-hall-slot="${index + 1}" data-slot-state="${!kind ? 'empty' : ready.has(kind) ? 'ready' : 'upgrading'}">${kind ? `<img src="${heroPortrait(kind, m.wardenMode)}" alt=""><div><b>${html(HERO_SOURCE[kind])}</b><small>Level ${hero?.level ?? 1} · ${ready.has(kind) ? 'Ready' : 'Upgrading'}</small></div>` : `<div><b>Empty slot</b><small>Unlock another hero</small></div>`}</li>`;
    }).join('');
    const heroBoost = levelBoost(m, 'heroes');
    return `<div class="modal-body hero-body hero-hall-body" data-hall-state="ready">${panels.heroGallery(m, lineup, views)}
      <div class="hero-hall-toolbar"><div class="hero-hall-summary"><b>Hero Hall ${hall.level}</b><span>${ready.size}/${slots} ready · ${lineup.length} selected</span></div><div class="hero-hall-jump"><label for="hero-hall-jump">Jump to hero</label><select id="hero-hall-jump" aria-label="Jump to hero">${options}</select>${button('hero-jump', 'View', 'game-btn stone', 'aria-label="View selected hero"')}</div></div>
      <section class="hero-hall-lineup"><h2>Battle lineup</h2><p>${slots} battle slot${slots === 1 ? '' : 's'} · ${lineup.length} selected · ${ready.size} ready to deploy. Heroes use no army space and return at full health for every attack.</p><ol>${roster}</ol>${hall.upgradeEnd ? `<p>Hero Hall upgrading to level ${hall.level + 1} · <b data-upgrade="${hall.id}">${time((buildingFinishAt(m, hall) - m.clock) / 1000)}</b> left. New unlocks become available when it finishes.</p>` : ''}</section>${heroBoost ? `<p class="hero-hall-potion">${icon('Sparkles', 14)} ${heroBoost.name} · ${heroBoost.left} · heroes fight at their Town Hall maximum.</p>` : ''}${HERO_KINDS.map((kind) => this.heroRosterCard(kind, ready.get(kind), views.get(kind))).join('')}<footer class="hero-hall-footer"><span>${m.armyReady ? 'Practice without spending your army.' : 'Prepare troops or a ready hero to practice.'}</span>${button('practice', 'Practice with this army', 'game-btn blue', m.armyReady ? '' : 'disabled')}</footer></div>`;
  }
  private heroSwapTarget(lineup: HeroKind[], incoming: HeroKind) {
    const m = this.model;
    if (lineup.length < m.heroSlotCount) return undefined;
    const unavailable = m.heroProgress(incoming)?.upgradeEnd
      ? undefined
      : lineup.find((hero) => m.heroProgress(hero)?.upgradeEnd);
    return unavailable ?? lineup.at(-1);
  }
  private heroUpgradeMessage(
    view: NonNullable<ReturnType<typeof heroHallUpgradeView>>,
    kind: HeroKind,
  ) {
    if (view.state === 'maximum') return 'Maximum hero level';
    if (view.state === 'capped')
      return kind === 'king' && this.model.townhallLevel < 7
        ? 'Hero upgrades unlock at Town Hall 7'
        : view.missingGates.length
          ? `Upgrade to ${view.missingGates.join(' and ')} for level ${view.quote?.level ?? view.hero.level + 1}.`
          : 'At the current Hero Hall level cap.';
    if (view.state === 'working') return 'Unavailable for attacks until the upgrade completes.';
    if (view.state === 'busy') return 'All builders are busy.';
    if (view.state === 'storage')
      return `Storage cannot hold the full ${view.currency} cost. Upgrade storage first.`;
    if (view.state === 'offer')
      return `Need ${n(view.missing)} more ${view.currency}. Review a separate offer for ${n(view.gems)} gems before starting.`;
    return 'Resources and a builder are available.';
  }
  private heroUpgradeMarkup(
    kind: HeroKind,
    view: NonNullable<ReturnType<typeof heroHallUpgradeView>>,
  ) {
    const m = this.model,
      { hero, quote, currency, freeBuilders } = view;
    if (view.state === 'working') {
      const cancellation = m.heroUpgradeCancellation(kind),
        book = view.books[0];
      const cancel = cancellation
        ? this.heroCancelConfirm === kind
          ? `<div class="hero-hall-cancel"><p>Cancel this upgrade and recover ${n(cancellation.refund)} ${cancellation.resource === 'dark' ? 'dark elixir' : cancellation.resource}? The level will not increase.</p><div class="confirm-actions">${button('hero-cancel-keep', 'Keep upgrading', 'game-btn stone')}${button(`hero-cancel-confirm:${kind}`, 'Confirm cancellation', 'game-btn red')}</div></div>`
          : button(`hero-cancel-request:${kind}`, 'Cancel upgrade', 'game-btn stone')
        : '';
      const progress =
        hero.upgradeStart !== undefined
          ? Math.max(
              0,
              Math.min(
                100,
                (100 * (m.clock - hero.upgradeStart)) /
                  Math.max(1, hero.upgradeEnd! - hero.upgradeStart),
              ),
            )
          : 0;
      return `<section class="hero-upgrade hero-hall-upgrade" id="hero-review-${kind}" tabindex="-1" data-hero-upgrade-state="working"><h3>Upgrading to level ${hero.level + 1}</h3><p>${html(HERO_SOURCE[kind])} upgrade completes in <b data-hero-timer="${kind}">${time((view.finishAt - m.clock) / 1000)}</b></p><progress data-hero-job-progress="${kind}" max="100" value="${progress}" aria-label="${html(HERO_SOURCE[kind])} upgrade progress"></progress><p class="hero-hall-job-note">${html(this.heroUpgradeMessage(view, kind))}</p><div class="hero-hall-action-grid">${button(`hero-finish:${kind}`, `Finish ${gem} <span data-hero-gems="${kind}">${view.finishCost}</span>`, `game-btn ${view.canFinish ? 'green' : 'stone'}`, `${view.canFinish ? '' : 'disabled'} aria-description="${view.canFinish ? 'Finish this upgrade now' : `Need ${n(view.finishCost - m.state.gems)} more gems`}"`)}${book ? button(`book-hero:${kind}`, `<img class="hall-item" src="/assets/magic-items-native/${book}.png" alt=""> ${html(MAGIC_ITEMS[book].name)}`, 'game-btn blue') : ''}${cancel}</div><p class="hero-hall-job-note" data-hero-finish-note>${view.canFinish ? 'Finish instantly with gems.' : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems to finish.`}</p></section>`;
    }
    if (view.capped || !quote)
      return `<section class="hero-upgrade hero-hall-upgrade" id="hero-review-${kind}" tabindex="-1" data-hero-upgrade-state="${view.state}"><h3>Hero level</h3><p class="max-level">${html(this.heroUpgradeMessage(view, kind))}</p></section>`;
    const upgradeLabel =
      view.state === 'offer' ? 'Review missing resources' : `Upgrade to ${quote.level}`;
    return `<section class="hero-upgrade hero-hall-upgrade" id="hero-review-${kind}" tabindex="-1" data-hero-upgrade-state="${view.state}"><h3>Upgrade to level ${quote.level}</h3><div class="hero-hall-quote"><div><small>Cost</small><b>${resource(quote.resource)} ${n(quote.cost)} ${currency}</b></div><div><small>Time</small><b>${projectTime(quote.seconds)}</b></div><div><small>Builder needed</small><b data-hero-builders>1 · ${freeBuilders} of ${m.builders} free</b></div></div><p class="hero-hall-wallet">Available ${currency}: <b data-resource="${quote.resource}">${n(view.balance)}</b> · Storage: <b data-hero-storage>${n(view.capacity)}</b></p><p data-hero-upgrade-note role="status">${html(this.heroUpgradeMessage(view, kind))}</p><div class="hero-hall-action-grid">${button(`hero-upgrade:${kind}`, `<span data-hero-upgrade-label>${upgradeLabel}</span><span class="hall-cost">${n(quote.cost)} ${resource(quote.resource)}</span>`, `game-btn ${view.state === 'offer' ? 'blue' : view.canUpgrade ? 'green' : 'stone'}`, `${view.canUpgrade ? '' : 'disabled'} aria-description="${html(this.heroUpgradeMessage(view, kind))}"`)}${view.hammer ? button(`hammer-hero:${kind}`, '<img class="hall-item" src="/assets/magic-items-native/hammer-of-heroes.png" alt=""> Hammer of Heroes', 'game-btn blue', `${view.canHammer ? '' : 'disabled'} aria-description="Instant upgrade without spending resources; requires a free builder"`) : ''}</div></section>`;
  }
  /** One roster entry: unlock gate, native stats, equipment, pet, upgrade and lineup. */
  private heroRosterCard(
    kind: HeroKind,
    battleLevel: number | undefined,
    view: ReturnType<typeof heroHallUpgradeView> | undefined,
  ) {
    const m = this.model,
      hall = m.heroHall!,
      name = HERO_SOURCE[kind],
      back = button(`hall-return:${kind}`, 'All heroes', 'game-btn blue hall-return'),
      unlocked = m.heroUnlocked(kind);
    const heading = `id="hero-hall-heading-${kind}" tabindex="-1"`;
    if (!unlocked || !view) {
      const th = heroUnlockTownHall(kind),
        hh = heroUnlockHall(kind);
      return `<section class="hero-section" data-hero="${kind}" data-hero-roster-state="${unlocked ? 'joining' : 'locked'}">${back}<article class="hero-overview"><div class="hero-portrait"><img src="${heroPortrait(kind, m.wardenMode)}" alt=""></div><div><span class="eyebrow">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span><h2 ${heading}>${html(name)}</h2><p>${unlocked ? 'Joining your village…' : `Requires Town Hall ${th} and Hero Hall ${hh}`}</p>${unlocked ? '' : `<p>Town Hall ${m.townhallLevel}/${th} · Hero Hall ${hall.level}/${hh}</p>`}</div></article></section>`;
    }
    const progress = view.hero,
      lineup = m.heroLineup,
      inLineup = lineup.includes(kind),
      replace = inLineup ? undefined : this.heroSwapTarget(lineup, kind);
    const setup = heroDisplaySetup(m, kind),
      loadout = setup.items;
    const native = heroStatsFor(setup, m.townhallLevel),
      upcoming = view.capped
        ? null
        : heroStatsFor({ ...setup, level: progress.level + 1 }, m.townhallLevel),
      heal = heroAbilityHeal(setup, m.townhallLevel),
      nextHeal = upcoming ? heroAbilityHeal({ ...setup, level: progress.level + 1 }, m.townhallLevel) : undefined,
      scale = heroTownHallScale(kind, m.townhallLevel);
    const stat = (label: string, value: number, next?: number, suffix = '') =>
      `<div><small>${label}</small><b>${damageNumber(value)}${suffix}${next === undefined || damageNumber(next) === damageNumber(value) ? '' : ` <span class="hero-stat-next"><span class="hall-stat-arrow">→</span> ${damageNumber(next)}${suffix}</span>`}</b></div>`;
    const pets = m.petProgress,
      pet = pets.assigned[kind],
      petStatus = pet
        ? `${PET_DISPLAY[pet]}${pets.research?.kind === pet ? ' (unavailable while upgrading)' : ''}`
        : 'None';
    return `<section class="hero-section" data-hero="${kind}" data-hero-roster-state="${progress.upgradeEnd ? 'upgrading' : inLineup ? 'selected' : 'benched'}">${back}<article class="hero-overview"><div class="hero-portrait"><img src="${kind === 'king' ? hudAsset('king') : heroPortrait(kind, m.wardenMode)}" alt=""></div><div><span class="eyebrow">HERO HALL ${hall.level}${inLineup ? ` · SLOT ${lineup.indexOf(kind) + 1} OF ${m.heroSlotCount}` : ' · BENCHED'}</span><h2 ${heading}>${html(name)}</h2><p>Level ${progress.level} / ${view.max} · ${progress.upgradeEnd ? 'Upgrading · unavailable for attacks' : inLineup ? 'In battle lineup' : 'Benched'}</p>${battleLevel !== undefined && battleLevel > progress.level ? `<p class="hero-battle-level">Deploys at level ${battleLevel} with ${levelBoost(m, 'heroes')?.name ?? 'a boost'}</p>` : ''}${!inLineup ? button(`hero-lineup:${kind}`, replace ? `Swap in for ${html(HERO_SOURCE[replace])}` : 'Add to lineup', 'game-btn blue') : ''}${kind === 'warden' ? button('warden-mode', m.wardenMode === 'air' ? 'Air mode' : 'Ground mode', 'game-btn stone', `aria-label="Grand Warden mode: ${m.wardenMode}" aria-description="Switch between air and ground attack mode"`) : ''}</div></article><h3>Combat stats${upcoming ? ` · Level ${progress.level} → ${progress.level + 1}` : ''}</h3><div class="hero-stat-grid">${stat('Hitpoints', native.hp, upcoming?.hp)}${stat('Damage per second', native.dps, upcoming?.dps)}${stat('Damage per hit', native.damage, upcoming?.damage)}${stat('Attack interval', native.rate, undefined, 's')}${stat('Attack range', native.range, undefined, native.range === 1 ? ' tile' : ' tiles')}${stat('Movement', native.speed, undefined, ' tiles/s')}${stat('Health on activation', heal, nextHeal)}</div>${scale < 1 ? `<p class="hero-scaling">Town Hall ${m.townhallLevel} strength: ${scale * 100}% health, damage and recovery. Full strength at Town Hall 6.</p>` : ''}<p class="hero-stats-note">Stats include equipped items. ${upcoming ? 'Arrows preview the next hero level.' : ''}</p>${this.heroUpgradeMarkup(kind, view)}<h3>Equipment</h3><p class="hero-activation"><b>Recover ${damageNumber(heal)} hitpoints on first activation.</b> ${html(activationInstructions(setup))}</p>${loadout.length ? `<div class="hero-equipment">${loadout.map(({ slug, level }) => `<article class="hero-ability">${nativeItemImage(slug, 'hero-gear-icon')}<div><span class="eyebrow">EQUIPPED · LEVEL ${level}</span><h3>${html(nativeItemName(slug))}</h3>${button(`native-slot:${slug}`, 'View equipment', 'replay-link')}</div></article>`).join('')}</div>` : '<p class="hero-stats-note">No equipment assigned.</p>'}<div class="hero-hall-pet"><div><b>Pet</b><p>${html(petStatus)}</p></div>${button('pets', 'Manage pets', 'replay-link')}</div></section>`;
  }
  private patchHeroHall() {
    const m = this.model;
    for (const card of Array.from(this.modalEl.querySelectorAll<HTMLElement>('[data-hero]'))) {
      const kind = card.dataset.hero as HeroKind,
        view = heroHallUpgradeView(m, kind),
        section = card.querySelector<HTMLElement>('[data-hero-upgrade-state]');
      if (!view || !section) continue;
      panels.patchHeroTile(this.modalEl, m, kind, view);
      if (view.finishAt)
        setText(section.querySelector('[data-hero-timer]'), time((view.finishAt - m.clock) / 1000));
      if (section.dataset.heroUpgradeState !== view.state)
        section.dataset.heroUpgradeState = view.state;
      setText(
        section.querySelector('[data-hero-builders]'),
        `1 · ${view.freeBuilders} of ${m.builders} free`,
      );
      setText(section.querySelector('[data-hero-storage]'), n(view.capacity));
      const note = this.heroUpgradeMessage(view, kind);
      setText(section.querySelector('[data-hero-upgrade-note]'), note);
      const upgrade = section.querySelector<HTMLButtonElement>(
          `[data-action="hero-upgrade:${kind}"]`,
        ),
        finish = section.querySelector<HTMLButtonElement>(`[data-action="hero-finish:${kind}"]`),
        hammer = section.querySelector<HTMLButtonElement>(`[data-action="hammer-hero:${kind}"]`);
      const patch = (
        btn: HTMLButtonElement | null,
        enabled: boolean,
        reason: string,
        color = 'green',
      ) => {
        if (!btn) return;
        const focused = document.activeElement === btn;
        if (btn.disabled === enabled) btn.disabled = !enabled;
        for (const c of ['green', 'blue', 'stone'])
          btn.classList.toggle(c, c === (enabled ? color : 'stone'));
        if (btn.getAttribute('aria-description') !== reason)
          btn.setAttribute('aria-description', reason);
        if (focused && !enabled) this.focusHeroCard(kind);
      };
      patch(upgrade, view.canUpgrade, note, view.state === 'offer' ? 'blue' : 'green');
      setText(
        upgrade?.querySelector('[data-hero-upgrade-label]'),
        view.state === 'offer'
          ? 'Review missing resources'
          : `Upgrade to ${view.quote?.level ?? view.hero.level + 1}`,
      );
      patch(
        finish,
        view.canFinish,
        view.canFinish
          ? 'Finish this upgrade now'
          : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems`,
      );
      setText(
        section.querySelector('[data-hero-finish-note]'),
        view.canFinish
          ? 'Finish instantly with gems.'
          : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems to finish.`,
      );
      patch(
        hammer,
        view.canHammer,
        'Instant upgrade without spending resources; requires a free builder',
        'blue',
      );
      const bar = section.querySelector<HTMLProgressElement>('[data-hero-job-progress]');
      if (bar && view.hero.upgradeStart !== undefined && view.hero.upgradeEnd) {
        const progress = Math.max(
          0,
          Math.min(
            100,
            (100 * (m.clock - view.hero.upgradeStart)) /
              Math.max(1, view.hero.upgradeEnd - view.hero.upgradeStart),
          ),
        );
        if (bar.value !== progress) bar.value = progress;
      }
    }
  }
  private focusPetCard(kind: PetKind, preferredAction?: string) {
    const card = this.modalEl.querySelector<HTMLElement>(`[data-pet="${kind}"]`);
    const target =
      (preferredAction &&
        card?.querySelector<HTMLElement>(`[data-action="${preferredAction}"]:enabled`)) ||
      card?.querySelector<HTMLElement>('h2');
    if (target) {
      target.scrollIntoView({ block: 'nearest' });
      target.focus({ preventScroll: true });
    } else
      this.modalEl
        .querySelector<HTMLElement>('[data-action="close"]')
        ?.focus({ preventScroll: true });
  }
  private jumpToPet(kind: PetKind, preferredAction?: string) {
    this.petHouseJump = kind;
    const select = this.modalEl.querySelector<HTMLSelectElement>('#pet-house-jump');
    if (select) select.value = kind;
    if (preferredAction) {
      this.focusPetCard(kind, preferredAction);
      return;
    }
    const heading = this.modalEl.querySelector<HTMLElement>(`#pet-house-heading-${kind}`);
    heading?.closest('[data-pet]')?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  }
  private petDeploymentText(view: ReturnType<typeof petHouseView>) {
    if (view.deployment === 'researching') return 'Unavailable for attacks while upgrading';
    if (view.deployment === 'unassigned') return 'Unassigned · choose a hero to deploy';
    if (view.deployment === 'missing-hero') return 'Assigned hero is not available';
    if (view.deployment === 'hero-upgrading') return 'Assigned hero is upgrading';
    if (view.deployment === 'benched') return 'Assigned hero is not in the battle lineup';
    return 'Ready to deploy with its hero';
  }
  private petResearchNote(view: ReturnType<typeof petHouseView>) {
    if (view.state === 'house-upgrading') return petHouseData.labels.PET_SHOP_UPGRADING;
    if (view.state === 'capped')
      return `Upgrade the Pet House to level ${view.nextGate} for pet level ${view.quote?.level ?? (view.level ?? 0) + 1}.`;
    if (view.state === 'maximum') return 'Maximum pet level';
    if (view.state === 'busy')
      return `${PET_DISPLAY[view.research!.kind]} is already researching. Only one pet research can run at a time.`;
    if (view.state === 'storage')
      return `Storage cannot hold the full Dark Elixir cost. Upgrade storage first.`;
    if (view.state === 'short')
      return `Need ${n(view.missing)} more Dark Elixir. Review a separate offer for ${n(view.reviewGems)} gems if you want to start now.`;
    return 'Dark Elixir and the research slot are available.';
  }
  private petResourceReviewButton(kind: PetKind, view: ReturnType<typeof petHouseView>) {
    return view.canReview
      ? button(
          `pet-resource-review:${kind}`,
          'Review missing resources',
          'game-btn blue',
          `aria-description="${html(this.petResearchNote(view))}"`,
        )
      : '';
  }
  private petResearchMarkup(kind: PetKind, view: ReturnType<typeof petHouseView>) {
    const m = this.model,
      { quote, research } = view;
    if (view.upgrading && research) {
      const book = view.books[0],
        progress = Math.max(
          0,
          Math.min(
            100,
            (100 * (m.clock - research.start)) / Math.max(1, research.end - research.start),
          ),
        );
      return `<section class="hero-upgrade pet-research-card" data-pet-research-state="working"><h3>Researching to level ${(view.level ?? 0) + 1}</h3><p>Unavailable for attacks. Upgrade completes in <b data-pet-timer>${time((view.finishAt - m.clock) / 1000)}</b></p><progress max="100" value="${progress}" data-pet-job-progress aria-label="${html(PET_DISPLAY[kind])} research progress"></progress><div class="pet-research-actions">${potionControl(m, 'pets')}${button('pet-finish', `Finish ${gem} <span data-pet-gems>${view.finishCost}</span>`, `game-btn ${view.canFinish ? 'green' : 'stone'}`, `${view.canFinish ? '' : 'disabled'} aria-description="${view.canFinish ? 'Finish this pet research now' : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems`}"`)}${book ? button('book-pet', `${icon('BookOpen', 17)} ${html(MAGIC_ITEMS[book].name)}`, 'game-btn blue') : ''}</div><p data-pet-finish-note>${view.canFinish ? 'Finish instantly with gems.' : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems to finish.`}</p></section>`;
    }
    if (!quote || view.state === 'capped' || view.state === 'maximum')
      return `<section class="hero-upgrade pet-research-card" data-pet-research-state="${view.state}"><h3>Pet level</h3><p class="max-level">${html(this.petResearchNote(view))}</p></section>`;
    const hammer =
      m.magicItemCount('hammer-of-heroes') && view.canHammer
        ? button(
            `hammer-pet:${kind}`,
            `${icon('Hammer', 17)} Hammer of Heroes`,
            'game-btn blue',
            'aria-description="Instantly upgrade without a builder or Dark Elixir"',
          )
        : '';
    return `<section class="hero-upgrade pet-research-card" data-pet-research-state="${view.state}"><h3>Research to level ${quote.level}</h3><div class="pet-quote-grid"><div><small>Cost</small><b>${resource(quote.resource)} ${n(quote.cost)} ${html(GEM_TEXTS[quote.resource])}</b></div><div><small>Research time</small><b>${time(quote.seconds)}</b></div><div><small>Requirement</small><b>No builder needed</b></div></div><p class="pet-wallet">Available Dark Elixir: <b data-resource="dark">${n(view.balance)}</b> · Storage: <b data-pet-storage>${n(view.capacity)}</b></p><p data-pet-research-note role="status">${html(this.petResearchNote(view))}</p><div class="pet-research-actions">${view.state === 'busy' ? '' : button(`pet-research:${kind}`, `${resource(quote.resource)} ${n(quote.cost)} · Research to ${quote.level}`, `game-btn ${view.canResearch ? 'green' : 'stone'}`, `aria-label="Research to level ${quote.level} for ${n(quote.cost)} ${html(GEM_TEXTS[quote.resource])}" ${view.canResearch ? '' : 'disabled'} aria-description="${html(this.petResearchNote(view))}"`)}${this.petResourceReviewButton(kind, view)}${hammer}</div></section>`;
  }
  private petRosterCard(view: ReturnType<typeof petHouseView>) {
    const m = this.model,
      house = m.petHouse!,
      { kind } = view,
      back = button(`pet-gallery:${kind}`, 'All pets', 'game-btn blue pet-return'),
      name = PET_DISPLAY[kind],
      heading = `id="pet-house-heading-${kind}" tabindex="-1"`;
    if (!view.owned)
      return `<section class="hero-section" data-pet="${kind}" data-pet-state="${view.state}">${back}<article class="hero-overview"><div class="hero-portrait"><img src="${petRosterIcon(kind)}" alt=""></div><div><span class="eyebrow">${view.state === 'joining' ? 'UNLOCKED' : 'LOCKED'}</span><h2 ${heading}>${html(name)}</h2><p>${view.state === 'joining' ? 'Joining your village…' : `Locked · Requires Pet House ${view.unlock}`}</p><p>${html(PET_DESCRIPTIONS[kind])}</p></div></article></section>`;
    const attributes = petAttributes(kind, view.level!),
      next = view.quote ? new Map(petAttributes(kind, view.quote.level)) : null;
    return `<section class="hero-section" data-pet="${kind}" data-pet-state="${view.state}">${back}<article class="hero-overview"><div class="hero-portrait"><img src="${petRosterIcon(kind)}" alt=""></div><div><span class="eyebrow">PET HOUSE ${house.level}</span><h2 ${heading}>${html(name)}</h2><p>Level ${view.level} / ${view.max} · Pet House cap ${view.cap}</p><p>Assigned to: <b>${view.assigned ? html(HERO_SOURCE[view.assigned]) : 'None'}</b></p><p class="pet-deployment" data-deployment="${view.deployment}">${html(this.petDeploymentText(view))}</p>${view.battleLevel > view.level! ? `<p class="pet-potion-level">Hero Potion battle level: ${view.battleLevel} when available</p>` : ''}</div></article><p class="pet-description">${html(PET_DESCRIPTIONS[kind])}</p><h3>Pet stats${next ? ` · Level ${view.level} → ${view.quote!.level}` : ''}</h3><div class="hero-stat-grid pet-stat-grid">${attributes
      .map(([label, value]) => {
        const upcoming = next?.get(label);
        return `<div><small>${html(label)}</small><b>${html(value)}${upcoming && upcoming !== value ? ` <span class="hero-stat-next">→ ${html(upcoming)}</span>` : ''}</b></div>`;
      })
      .join(
        '',
      )}</div>${this.petResearchMarkup(kind, view)}${panels.petAssignment(m, view, this.petDeploymentText(view))}</section>`;
  }
  /** Pet House: one research at a time, exact assignments and current pet availability. */
  private pets() {
    const m = this.model,
      { house, building, state } = petHouseState(m);
    if (!house)
      return `<div class="modal-body hero-body pet-house-empty" data-pet-house-state="${state}"><div class="hero-portrait"><img src="${petRosterIcon('lassi')}" alt="L.A.S.S.I"></div><h2>${state === 'building' ? 'Pet House under construction' : 'Meet your future companions'}</h2><p>${state === 'building' && building ? `Unlock the first pet when construction finishes. Time left: <b data-upgrade="${building.id}">${time((buildingFinishAt(m, building) - m.clock) / 1000)}</b>.` : `Build a Pet House at Town Hall 14 to research pets and assign one to each hero. ${state === 'locked' ? `Your Town Hall is level ${m.townhallLevel}.` : 'Find the Pet House under Build → Army.'}`}</p><p>A pet deploys with its hero and stays by its side in battle.</p>${state === 'building' && building ? button(`select-building:${building.id}`, 'Locate Pet House', 'game-btn blue') : this.facilityLink()}</div>`;
    const pets = m.petProgress,
      views = PET_KINDS.map((k) => petHouseView(m, k)),
      owned = views.filter((view) => view.owned),
      ready = m.heroSetups().filter((h) => h.pet).length;
    return `<div class="modal-body hero-body pet-house-body" data-pet-house-state="ready">${panels.petGallery(m, views)}
      <div class="pet-house-toolbar"><div class="pet-house-summary"><b>Pet House ${house.level}</b><span>${owned.length}/${PET_KINDS.length} unlocked · ${ready} ready</span></div><div class="pet-house-jump"><label for="pet-house-jump">Jump to pet</label><select id="pet-house-jump" aria-label="Jump to pet">${PET_KINDS.map((k) => `<option value="${k}" ${this.petHouseJump === k ? 'selected' : ''}>${html(PET_DISPLAY[k])}${pets.levels[k] === undefined ? ' · Locked' : ''}</option>`).join('')}</select>${button('pet-jump', 'View', 'game-btn stone', 'aria-label="View selected pet"')}</div></div>
      <section class="pet-house-overview pet-pairings"><h2>Hero companions</h2>${house.upgradeEnd ? `<p>Pet House upgrading to level ${house.level + 1} · <b data-upgrade="${house.id}">${time((buildingFinishAt(m, house) - m.clock) / 1000)}</b> left.</p>` : ''}<p>${resource('dark')} <b data-resource="dark">${n(m.state.dark)}</b> Dark Elixir · ${gem} <b data-resource="gems">${n(m.state.gems)}</b> gems</p>${m.boostLeft('pets') ? `<p class="pet-potion-level">Pet Potion · <b data-boost-end="${m.state.boosts!.pets!.end}">${time(m.boostLeft('pets'))}</b> left · research accelerated.</p>` : ''}${m.boostLeft('heroes') ? `<p class="pet-potion-level">Hero Potion · <b data-boost-end="${m.state.boosts!.heroes!.end}">${time(m.boostLeft('heroes'))}</b> left · pets fight at their Town Hall maximum when available.</p>` : ''}<p>One pet per hero. Only ready heroes in the selected battle lineup deploy their available pet.</p><div>${
        HERO_KINDS.filter((h) => m.heroProgress(h))
          .map((hero) => {
            const pet = pets.assigned[hero],
              view = views.find((v) => v.kind === pet);
            return `<article data-pet-pairing="${hero}"><img src="${heroPortrait(hero)}" alt=""><div><b>${html(HERO_SOURCE[hero])}</b><small>${pet ? html(PET_DISPLAY[pet]) : 'No pet assigned'}${view ? ` · ${view.deployment === 'ready' ? 'Ready' : html(this.petDeploymentText(view))}` : ''}</small></div></article>`;
          })
          .join('') || '<p>No recruited heroes.</p>'
      }</div></section>${views.map((view) => this.petRosterCard(view)).join('')}</div>`;
  }
  private patchPetHouse() {
    const m = this.model,
      job = m.petProgress.research;
    for (const card of Array.from(this.modalEl.querySelectorAll<HTMLElement>('[data-pet]'))) {
      const kind = card.dataset.pet;
      if (!validPet(kind)) continue;
      const view = petHouseView(m, kind),
        section = card.querySelector<HTMLElement>('[data-pet-research-state]');
      if (!section) continue;
      this.modalEl
        .querySelector(`[data-pet-tile="${kind}"]`)
        ?.classList.toggle('pet-short', !!view.missing);
      if (section.dataset.petResearchState !== view.state)
        section.dataset.petResearchState = view.state;
      if (view.upgrading) {
        const remaining = time((view.finishAt - m.clock) / 1000);
        setText(this.modalEl.querySelector('[data-pet-job-left]'), remaining);
        setText(section.querySelector('[data-pet-timer]'), remaining);
      }
      const research = section.querySelector<HTMLButtonElement>(
          `[data-action="pet-research:${kind}"]`,
        ),
        finish = section.querySelector<HTMLButtonElement>('[data-action="pet-finish"]'),
        actions = section.querySelector('.pet-research-actions');
      const patch = (btn: HTMLButtonElement | null, enabled: boolean, reason: string) => {
        if (!btn) return;
        const focused = document.activeElement === btn;
        if (btn.disabled === enabled) btn.disabled = !enabled;
        btn.classList.toggle('green', enabled);
        btn.classList.toggle('stone', !enabled);
        if (btn.getAttribute('aria-description') !== reason)
          btn.setAttribute('aria-description', reason);
        if (focused && !enabled) this.focusPetCard(kind);
      };
      const note = this.petResearchNote(view);
      setText(section.querySelector('[data-pet-research-note]'), note);
      setText(section.querySelector('[data-pet-storage]'), n(view.capacity));
      patch(research, view.canResearch, note);
      const review = section.querySelector<HTMLButtonElement>(
        `[data-action="pet-resource-review:${kind}"]`,
      );
      if (view.canReview && !review)
        actions?.insertAdjacentHTML('beforeend', this.petResourceReviewButton(kind, view));
      else if (!view.canReview && review) {
        const focused = document.activeElement === review;
        review.remove();
        if (focused) this.focusPetCard(kind, `pet-research:${kind}`);
      } else if (review && review.getAttribute('aria-description') !== note)
        review.setAttribute('aria-description', note);
      patch(
        finish,
        view.canFinish,
        view.canFinish
          ? 'Finish this pet research now'
          : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems`,
      );
      setText(
        section.querySelector('[data-pet-finish-note]'),
        view.canFinish
          ? 'Finish instantly with gems.'
          : `Need ${n(Math.max(0, view.finishCost - m.state.gems))} more gems to finish.`,
      );
      const bar = section.querySelector<HTMLProgressElement>('[data-pet-job-progress]');
      if (bar && view.upgrading && job) {
        const progress = Math.max(
          0,
          Math.min(100, (100 * (m.clock - job.start)) / Math.max(1, job.end - job.start)),
        );
        if (bar.value !== progress) bar.value = progress;
      }
    }
  }
  private assignEquipment(slug: string, slot: number) {
    if (
      this.panel !== 'blacksmith' ||
      this.nativeOrePurchase ||
      !this.model.equipItem(this.inspectedSmithHero, slug, slot)
    )
      return false;
    this.inspectedNativeItem = slug;
    this.render();
    this.announce(`${nativeItemName(slug)} equipped in slot ${slot + 1}`);
    return true;
  }
  private canEditEquipment(slug: string) {
    return (
      this.panel === 'blacksmith' &&
      slug === this.inspectedNativeItem &&
      validItem(slug) &&
      !this.nativeOrePurchase
    );
  }
  private applyEquipmentUpgrade(slug: string, level: number, ceiling = 0) {
    const before = this.model.state.gems;
    if (!this.model.upgradeItem(slug, level, ceiling)) {
      this.render();
      return;
    }
    this.nativeOrePurchase = null;
    this.audio.play('build');
    this.showEquipmentReceipt('Upgraded', before - this.model.state.gems);
  }
  private showEquipmentReceipt(result: string, gems: number) {
    // The normal toast overlaps the hero tabs on phones. Keep the actual price
    // beside the new item level, even when the quote dropped before checkout.
    this.toast('');
    this.render();
    panels.revealEquipment(this.modalEl, 'detail');
    setText(
      this.modalEl.querySelector('[data-equipment-receipt]'),
      gems ? `${result} · ${n(gems)} gems spent` : `${result} with stored ore`,
    );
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
    this.inspectedSmithHero = hero;
    const catalog = heroItems(hero);
    if (!catalog.includes(this.inspectedNativeItem))
      this.inspectedNativeItem = m.gear.loadouts[hero]?.find((item) => catalog.includes(item)) ?? catalog[0];
    const view = blacksmithView(m, this.inspectedNativeItem, this.nativeOrePurchase);
    return panels.blacksmithPanel(m, hero, view, this.facilityLink());
  }
  private jumpToProgressionTier(tier: number) {
    if (this.panel !== 'progression' || !Number.isInteger(tier) || tier < 0 || tier > MAX_TOWNHALL)
      return;
    const body = this.modalEl.querySelector<HTMLElement>('.progression-body');
    if (!body) return;
    this.progressionJump = tier;
    const jump = this.modalEl.querySelector<HTMLSelectElement>('#progression-jump');
    if (jump) jump.value = String(tier);
    if (!tier) {
      body.scrollTop = 0;
      body.querySelector<HTMLElement>('#progression-overview-heading')?.focus({ preventScroll: true });
      return;
    }
    const card = body.querySelector<HTMLElement>(`#progression-tier-${tier}`);
    if (!card) return;
    body.scrollTop += card.getBoundingClientRect().top - body.getBoundingClientRect().top - 6;
    card.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }
  private progressionOverview(view = townHallOverview(this.model)) {
    const m = this.model,
      hall = m.townhall;
    this.progressionOverviewKey = JSON.stringify(view);
    const next = view.next;
    const quote = next
      ? `<div class="progression-quote"><b>Town Hall ${next}</b><span>${resource('gold')} ${n(view.cost)} Gold</span><span>${icon('Clock3', 15)} ${time(view.seconds)}</span></div>`
      : '<p class="progression-max">Maximum Town Hall tier reached.</p>';
    const status =
      view.active && hall
        ? `<p class="progression-status" data-progression-state="running">${icon('Hammer', 16)} <span><b>${html(view.improving ? view.active : `Upgrading to Town Hall ${next}`)}</b> · <span data-upgrade="${hall.id}">${time((view.jobEnd! - m.clock) / 1000)}</span> left</span></p>${hall.upgradeStart !== undefined ? `<progress data-progression-progress max="100" value="${this.contextJobProgress(hall)}" aria-label="Town Hall job progress"></progress>` : ''}`
        : next
          ? `<p class="progression-status" data-progression-state="${view.blocker || view.merge ? 'blocked' : 'ready'}">${view.blocker || view.merge ? icon('LockKeyhole', 16) : icon('Check', 16)} <span>${html(view.blocker ?? view.merge ?? 'Ready to upgrade.')} ${view.blocker && view.merge ? html(view.merge) : ''} ${view.funding ? html(view.funding) : ''}</span></p><p class="progression-builder-fact">${icon('Hammer', 15)} ${view.free} ${view.free === 1 ? 'builder' : 'builders'} free</p>`
          : '';
    const actual = view.extra.length
      ? `<p class="progression-actual">Your village's current merge-adjusted allowances: ${view.extra.map(({ kind, count }) => `${html(BUILDINGS[kind].name)} ${n(count)}`).join(' · ')}.</p>`
      : '';
    return `<div class="progression-overview-head"><img src="${largeAsset('townhall', view.level)}" alt=""><div><span class="eyebrow">YOUR VILLAGE</span><h2 id="progression-overview-heading" tabindex="-1">Current Town Hall ${view.level}</h2><p>Explore the buildings, army and abilities that each tier makes available.</p></div></div>${quote}${status}${actual}${hall ? button(`select-building:${hall.id}`, `${icon('LocateFixed', 17)} View Town Hall`, 'game-btn blue progression-locate', 'aria-label="Locate your Town Hall in the village"') : ''}`;
  }
  private progressionBuildingRow(change: TierBuildingChange) {
    const { kind, before, after, merged, consumed } = change;
    const countChanged = before.count !== after.count;
    const capChanged = before.level !== after.level;
    const quantity = !after.count
      ? 'No standalone allowance'
      : !before.count
        ? `Unlock · Up to ${n(after.count)}`
        : countChanged
          ? `Allowance ${n(before.count)} → ${n(after.count)}`
          : `Up to ${n(after.count)}`;
    const level = after.level
      ? before.level && capChanged
        ? `Level cap ${before.level} → ${after.level}`
        : `Level cap ${after.level}`
      : '';
    const merge = consumed
      ? 'Consumed by the Town Hall upgrade'
      : merged && (!before.count || before.count < after.count) && isMergedKind(kind)
        ? `Create by merging ${mergeInputs(kind)
            .map(
              (input) =>
                `${input.geared ? 'geared ' : ''}level ${input.level} ${BUILDINGS[input.kind].name}`,
            )
            .join(' + ')}`
        : '';
    const base =
      before.baseCount !== after.baseCount &&
      (before.baseCount !== before.count || after.baseCount !== after.count)
        ? `Base allowance ${before.baseCount} → ${after.baseCount} before merges`
        : '';
    return `<span class="progression-unlock" data-progression-kind="${kind}" data-entry-count="${after.count}" data-level-cap="${after.level}" data-base-count="${after.baseCount}"><img src="${listPortrait(hudAsset(kind, after.level || before.level || 1))}" alt=""><span><b>${html(BUILDINGS[kind].name)}</b><small>${quantity}${level ? ` · ${level}` : ''}</small>${merge ? `<small class="progression-merge-note">${html(merge)}</small>` : ''}${base ? `<small>${base}</small>` : ''}</span></span>`;
  }
  private progressionTierCard(tier: TownHallTier) {
    const m = this.model,
      th = tier.level,
      current = m.townhallLevel;
    const state =
      th === current
        ? 'current'
        : th < current
          ? 'reached'
          : th === current + 1
            ? 'next'
            : 'future';
    const badge =
      state === 'current'
        ? 'Current tier'
        : state === 'reached'
          ? 'Reached'
          : state === 'next'
            ? m.townhall?.upgradeEnd && !m.townhall.improving
              ? 'Upgrade in progress'
              : 'Next tier'
            : 'Future tier';
    const quote =
      th === 1
        ? 'Starting tier'
        : `${resource('gold')} ${n(tier.cost)} Gold · ${icon('Clock3', 13)} ${time(tier.seconds)}`;
    const requirements = [
      ...(tier.requiredHero
        ? [
            `Complete Hero Hall level ${heroUnlockHall(tier.requiredHero)} to unlock ${HERO_SOURCE[tier.requiredHero]} before advancing.`,
          ]
        : []),
      ...tier.requiredMerges.map(
        (v) => `Complete ${v.count} ${BUILDINGS[v.kind].name} ${v.count === 1 ? 'merge' : 'merges'}.`,
      ),
      ...tier.consumed.map(
        (v) =>
          `This upgrade permanently merges level ${v.level} ${BUILDINGS[v.kind].name} into the Town Hall.`,
      ),
    ];
    const tile = (family: string, kind: string, name: string, src: string, detail: string) =>
      `<span class="progression-unlock" data-progression-family="${family}" data-progression-entity="${kind}"><img src="${src}" alt=""><span><b>${html(name)}</b><small>${html(detail)}</small></span></span>`;
    const group = (name: string, rows: string) =>
      rows
        ? `<section class="progression-group"><h3>${name}</h3><div class="progression-grid">${rows}</div></section>`
        : '';
    const buildings = tier.buildings.map((v) => this.progressionBuildingRow(v)).join('');
    const army =
      tier.troops
        .filter((v) => !v.original)
        .map((v) =>
          tile(
            'troop',
            v.kind,
            TROOPS[v.kind].name,
            hudAsset(v.kind),
            `Requires ${BUILDINGS[v.facility].name} ${v.level}`,
          ),
        )
        .join('') +
      tier.spells
        .map((v) =>
          tile(
            'spell',
            v.kind,
            SPELLS[v.kind].name,
            hudAsset(v.kind),
            `Requires ${BUILDINGS[v.facility].name} ${v.level}`,
          ),
        )
        .join('');
    const supers = tier.troops
      .filter((v) => v.original)
      .map((v) =>
        tile(
          'super',
          v.kind,
          TROOPS[v.kind].name,
          hudAsset(v.kind),
          `Boost · Requires ${TROOPS[v.original!].name} level ${v.minimum}`,
        ),
      )
      .join('');
    const heroes = tier.heroes
      .map((v) =>
        tile(
          'hero',
          v.kind,
          HERO_SOURCE[v.kind],
          heroRosterIcon(v.kind),
          v.before
            ? `Level cap ${v.before} → ${v.after}`
            : `Unlock · Hero Hall ${v.hall} · Level cap ${v.after}`,
        ),
      )
      .join('');
    const pets = tier.pets
      .map((v) =>
        tile(
          'pet',
          v.kind,
          PET_DISPLAY[v.kind],
          petRosterIcon(v.kind),
          v.before
            ? `Level cap ${v.before} → ${v.after}`
            : `Unlock · Pet House ${v.house} · Level cap ${v.after}`,
        ),
      )
      .join('');
    const milestones = [
      ...(tier.slotsAfter > tier.slotsBefore
        ? [
            `${tier.slotsAfter} hero ${tier.slotsAfter === 1 ? 'slot' : 'slots'} with the upgraded Hero Hall`,
          ]
        : []),
      ...(tier.weapon && tier.weaponChanged
        ? [
            `${th === 17 ? 'Inferno Artillery' : 'Town Hall defense'} · ${tier.weapon.dps} damage per second per target`,
          ]
        : []),
      ...(tier.guardians ? ['Choose a Town Hall Guardian: Longshot, Smasher or Logger'] : []),
    ];
    return `<article id="progression-tier-${th}" class="progression-tier ${state === 'current' ? 'current' : ''}" data-tier="${th}" data-tier-state="${state}" aria-labelledby="progression-heading-${th}"><header class="progression-tier-head"><img src="${hudAsset('townhall', th)}" alt=""><div><span class="progression-tier-badge">${badge}</span><h2 id="progression-heading-${th}" tabindex="-1">Town Hall ${th}${state === 'current' ? ' · Current' : ''}</h2><p>${quote}</p></div></header>${requirements.length ? `<section class="progression-requirements"><h3>Before upgrading</h3><ul>${requirements.map((r) => `<li>${html(r)}</li>`).join('')}</ul></section>` : ''}${milestones.length ? `<section class="progression-milestones"><h3>New abilities</h3><ul>${milestones.map((v) => `<li>${html(v)}</li>`).join('')}</ul></section>` : ''}${group('Buildings and limits', buildings)}${group('Army unlocks', army)}${group('Super Troop boosts', supers)}${group('Hero progression', heroes)}${group('Pet progression', pets)}</article>`;
  }
  private progression() {
    const m = this.model,
      current = m.townhallLevel;
    this.progressionLadder ??= townHallLadder(m);
    return `<div class="progression-nav"><label for="progression-jump"><span>Jump to</span><select id="progression-jump"><option value="0" ${this.progressionJump === 0 ? 'selected' : ''}>Village overview</option>${Array.from({ length: MAX_TOWNHALL }, (_, i) => `<option value="${i + 1}" ${this.progressionJump === i + 1 ? 'selected' : ''}>Town Hall ${i + 1}${i + 1 === current ? ' (current)' : ''}</option>`).join('')}</select></label>${button('progression-current', `${icon('LocateFixed', 16)} Current`, 'game-btn blue', `aria-label="Jump to current Town Hall ${current}"`)}${button('progression-next', `Next ${icon('ChevronRight', 16)}`, 'game-btn stone', `aria-label="${current < MAX_TOWNHALL ? `Jump to Town Hall ${current + 1}` : 'No next Town Hall tier'}" ${current >= MAX_TOWNHALL ? 'disabled' : ''}`)}</div><div class="modal-body progression-body"><section class="progression-overview" data-progression-overview>${this.progressionOverview()}</section><p class="progression-guide-note">Building limits are the entry allowances for each tier after earlier required merges. New merges can reduce the standalone limits. Army and hero unlocks still require their indicated facilities.</p>${this.progressionLadder.map((tier) => this.progressionTierCard(tier)).join('')}</div>`;
  }
  private updateProgressionOverview() {
    const el = this.modalEl.querySelector<HTMLElement>('[data-progression-overview]');
    if (!el) return false;
    const view = townHallOverview(this.model),
      key = JSON.stringify(view);
    if (key !== this.progressionOverviewKey) {
      const focused = el.contains(document.activeElement),
        mark = focused ? focusMark(document.activeElement) : null;
      el.innerHTML = this.progressionOverview(view);
      restoreFocusMark(mark);
      if (focused && !el.contains(document.activeElement))
        this.modalEl
          .querySelector<HTMLElement>('[data-action="close"]')
          ?.focus({ preventScroll: true });
      return true;
    }
    const progress = el.querySelector<HTMLProgressElement>('[data-progression-progress]');
    const hall = this.model.townhall;
    if (progress && hall && progress.value !== this.contextJobProgress(hall))
      progress.value = this.contextJobProgress(hall);
    return false;
  }
  /** Army catalog search and filters; kept while the drawer is closed and reopened. */
  /** Last selected building in each Builder menu group, keyed by kind and level. */
  private builderLastSelection = new Map<string, number>();
  /** The Treasure pack waiting for its confirmation. */
  private treasureConfirm: TreasureReview | null = null;
  private armyFilter = { query: '', show: 'all' as ArmyShow, family: 'all' as ArmyFamily };
  private armyFilters() {
    const f = this.armyFilter;
    const option = (value: string, label: string, current: string) =>
      `<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`;
    return `<div class="army-filters" role="search"><input id="army-search" type="search" placeholder="Search" aria-label="Search troops and spells" maxlength="40" autocomplete="off" value="${html(f.query)}"><select id="army-show" aria-label="Army availability">${option('all', 'All', f.show)}${option('unlocked', 'Unlocked', f.show)}${option('ready', 'Prepared', f.show)}</select><select id="army-family" aria-label="Army family">${option('all', 'Any family', f.family)}${option('elixir', 'Elixir', f.family)}${option('dark', 'Dark', f.family)}${option('super', 'Super', f.family)}${option('siege', 'Siege', f.family)}${option('squads', 'Squads', f.family)}${option('spells', 'Spells', f.family)}</select></div>`;
  }
  /** Whether a catalog tile passes the Army drawer's search and filters. */
  private armyShown(kind: TroopKind | SpellKind | SquadKind, spell: boolean) {
    const m = this.model,
      f = this.armyFilter;
    if (f.family !== 'all' && (isSquad(kind) ? 'squads' : spell ? 'spells' : troopFamily(kind as TroopKind)) !== f.family)
      return false;
    if (f.query) {
      const name = (isSquad(kind) ? SQUADS[kind] : spell ? SPELLS[kind as SpellKind] : TROOPS[kind as TroopKind]).name;
      const key = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (!key(name).includes(key(f.query))) return false;
    }
    if (isSquad(kind)) {
      if (f.show === 'unlocked') return !m.squadTrainingIssue(kind);
      if (f.show === 'ready') return !!m.state.army[kind];
      return true;
    }
    if (f.show === 'unlocked')
      return spell ? m.spellUnlocked(kind as SpellKind) : m.troopUnlocked(kind as TroopKind);
    if (f.show === 'ready')
      return spell ? m.state.spells[kind as SpellKind] > 0 : m.state.army[kind as TroopKind] > 0;
    return true;
  }
  private clearArmyFilters() {
    this.armyFilter = { query: '', show: 'all', family: 'all' };
    this.render();
    this.resetArmyScroll();
  }
  private resetArmyScroll() {
    this.drawerEl.querySelector('.army-strip')?.scrollTo(0, 0);
  }
  private drawer() {
    if (!this.drawerPanel || this.model.battle) return '';
    const summary = this.drawerPanel === 'army' && !!this.armyOverviewReturn;
    const scouting = this.armyReturn?.panel === 'campaign-scout';
    const titles = { shop: 'Build', army: summary ? 'Army Overview' : 'Army' };
    const body: Pick<DrawerParts, 'body' | 'items' | 'foot' | 'fills'> =
      this.drawerPanel === 'shop'
        ? {
            body: `<div class="drawer-body shop-strip" id="shop-category-panel" role="tabpanel" aria-labelledby="shop-tab-${this.tab.toLowerCase()}">`,
            items: shopCards(this.model, this.tab, this.buildFilter, largeAsset),
            foot: buildTools(),
          }
        : summary ? panels.armyOverview(this.model, scouting) : this.army();
    const catalog = () => `<nav class="army-categories" aria-label="Army catalog">${armyCapacityButton(this.model, 'troops')}${armyCapacityButton(this.model, 'spells')}</nav>${this.armyFilters()}${lineupBar(scouting)}`;
    const head =
      this.drawerPanel === 'shop'
        ? buildHeader(
            this.tab,
            DECORATION_TEXTS.shopTab,
            GEM_TEXTS.treasureTab,
            isBuildFiltered(this.buildFilter),
            { free: this.model.builders - this.model.busy, total: this.model.builders },
            this.model.state.sparkyStones ?? 0,
          )
        : `<header class="drawer-head army-head"><h2 tabindex="-1">${titles.army}</h2>${armyNavigation('training-army', this.model.canSaveArmyPreset)}${summary ? '' : catalog()}</header>`;
    const open = `<section class="drawer-sheet" data-drawer="${this.drawerPanel}" aria-label="${titles[this.drawerPanel]}">`;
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
  private revealShopCategory(offset?: number) {
    const categories = this.drawerEl.querySelector<HTMLElement>('.shop-tabs');
    const active = categories?.querySelector<HTMLElement>('.active');
    if (!categories || !active) return;
    if (offset !== undefined) categories.scrollLeft = offset;
    const bounds = categories.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    if (tab.right > bounds.right) categories.scrollLeft += tab.right - bounds.right;
    if (tab.left < bounds.left) categories.scrollLeft -= bounds.left - tab.left;
  }
  private revealShopInfo(
    info = this.drawerEl.querySelector<HTMLDetailsElement>('.shop-info[open]'),
  ) {
    const tile = info?.closest<HTMLElement>('.shop-tile');
    const strip = tile?.closest<HTMLElement>('.shop-strip');
    if (!tile || !strip) return;
    const bounds = strip.getBoundingClientRect();
    const card = tile.getBoundingClientRect();
    if (card.left < bounds.left) strip.scrollLeft += Math.floor(card.left - bounds.left);
    else if (card.right > bounds.right) strip.scrollLeft += Math.ceil(card.right - bounds.right);
  }

  private closeShopInfo() {
    const info = this.drawerEl.querySelector<HTMLDetailsElement>('.shop-info[open]');
    if (!info) return false;
    info.open = false;
    info.querySelector('summary')?.focus();
    return true;
  }

  /** Resource and builder shortcuts reveal the matching card, not the previous category offset. */
  private revealShopTile(selector: string) {
    const strip = this.drawerEl.querySelector<HTMLElement>('.shop-strip');
    const tile = strip?.querySelector(selector)?.closest('.shop-tile');
    if (!strip || !tile) return;
    const style = getComputedStyle(strip);
    const bounds = strip.getBoundingClientRect();
    const card = tile.getBoundingClientRect();
    strip.scrollLeft += card.left - bounds.left - parseFloat(style.paddingLeft);
  }
  private army() {
    const m = this.model;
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
          repeat.match
            ? repeat.match === 'casual' ? `Find next match · ${m.searchCost} gold` : 'Find next match'
            : `Attack ${html(campaignStage(repeat.index, repeat.catalog).name)}`,
          'game-btn green',
          m.armyReady && !overCapacity
            ? repeat.match === 'casual' ? `data-search-cost="${m.searchCost}"` : ''
            : 'disabled',
        )
      : '';
    const power = levelBoost(m, 'army');
    const preparationNote = overCapacity
      ? overTroops && overSpells
        ? 'Your army is kept. Deploy or remove troops and spells to make room.'
        : overSpells
          ? 'Your army is kept. Deploy or remove spells to make room.'
          : 'Your troops are kept. Deploy or remove troops to make room.'
      : upgradingFacilities.length
        ? `${upgradingFacilities.join(' and ')} upgrading`
        : '';
    const potionNote = power
      ? `<span class="army-footer-status" title="Troops and spells fight at their Town Hall maximum while active">${power.name} · ${power.left}</span>`
      : '';
    const reserveNote =
      siegeCapacity || siegeCount || this.armyFilter.family === 'siege'
        ? `<span class="army-footer-status" data-siege-reserve>Siege reserve ${siegeCount}/${siegeCapacity}</span>`
        : '';
    const cards = trainingCards(m, troopSpace, spellRoomSpace, siegeCapacity - siegeCount);
    const troopTiles = TROOP_ORDER.filter((k) => this.armyShown(k, false)).map(cards.troop);
    if (m.townhallLevel >= 8 || this.armyFilter.family === 'squads')
      troopTiles.push(...SQUAD_KEYS.filter(k => this.armyShown(k, false)).map(cards.squad));
    const spellTiles = SPELL_ORDER.filter((k) => this.armyShown(k, true)).map(cards.spell);
    return {
      body: '<div class="drawer-body army-strip" id="preset-panel-training-army" role="tabpanel" aria-labelledby="preset-tab-training-army">',
      fills: cards.fills,
      items: [
        `<div class="army-actions modern-army-actions" role="toolbar" aria-label="Army actions"><span class="army-ready-label">ARMY TOOLS</span>${armyAction('heroes', villageArt('catalog-native/hero-hall/level-1.png'), 'Heroes', 'blue')}${armyAction('progression', villageArt('catalog-native/builders-hut/level-1.png'), 'Progression', 'stone')}${armyAction('retrain', icon('RotateCcw', 20), 'Last army', 'stone', !m.state.lastArmy)}${armyAction('research', villageArt('catalog-native/laboratory/level-1.png'), 'Research', 'blue')}${armyAction('practice', villageArt('hud-native/campaign.png'), 'Practice', 'blue', !m.armyReady)}${armyAction('clear-army', armyGlyph('clear'), 'Clear army', 'stone', !(m.armySize || m.siegeCount || m.spellCount))}</div>`,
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
      foot: `<footer class="drawer-foot ${overCapacity ? 'army-over-capacity' : ''}">${icon(overCapacity ? 'UsersRound' : 'Check', 17)} ${overCapacity ? 'Over capacity' : preparationLabel} ${preparationNote ? `<span class="army-footer-status">${preparationNote}</span>` : ''}${potionNote}${reserveNote}<span class="army-footer-hint">Tap a portrait to add · hold to repeat</span>${attack}</footer>`,
    };
  }

  // ----------------------------------------------------------------- modals
  private readonly panelBodies: Record<PanelId, () => string | { body: string; confirm: string; title?: string }> = {
    'magic-items': () => {
      if (this.inventoryReview) return panels.inventoryPrompt(this.inventoryReview);
      this.inventoryView = inventoryWindow(this.model, this.magicSelection);
      return panels.treasuryTabs('magic-items') + this.inventoryView.body;
    },
    'super-boost': () => boostDialog(this.model, this.boostReview!),
    'super-stop': () => stopDialog(this.stopBoostReview!),
    shortfall: () => this.shortfallBody(),
    treasure: () => this.treasureBody(),
    builders: () => this.builderMenu(),
    'research-queue': () => this.laboratoryMenu(),
    'collector-boost': () => collectorBoostDialog(this.collectorBoost!),
    'helper-review': () => panels.helperDialog(this.helperPrompt!.review),
    'work-potion': () => potionDialog(this.potion!.review),
    'build-filter': () => filterPanel(this.draftFilter, buildCatalog(this.model, this.tab, this.draftFilter).length),
    trader: () => this.trader(),
    'trader-equipment': () => this.trader(),
    'castle-repair': () => castleRepair(this.model),
    'battle-info': () => battleGuide('battle', this.guidePage, this.model),
    'ranked-info': () => battleGuide('ranked', this.guidePage, this.model),
    'league-guide': () => leagueGuide(this.model),
    'bonus-info': () => starBonusInfo(this.model),
    'bonus-tiers': () => starBonusOverview(this.model.townhallLevel),
    treasury: () => panels.treasuryWindow(this.model, this.treasuryReceipt, this.starBonusStatus(), this.facilityLink()),
    starter: () => this.starterPass(),
    blacksmith: () => this.blacksmith(),
    heroes: () => this.heroes(),
    journey: () => this.journey(),
    crafting: () => this.crafting(),
    helpers: () => this.helpers(),
    pets: () => this.pets(),
    progression: () => this.progression(),
    'army-presets': () => this.armyPresets(),
    'restore-army': () => this.restoreArmyReview(),
    cookbook: () => this.cookbook(),
    'battle-log': () => panels.battleLogWindow(this.model, clock),
    guardians: () => guardianMenu(this.model),
    'guardian-guide': guardianGuide,
    'roster-info': () => panels.rosterInfo(this.model, this.inspectedRoster, this.menuPath.backFrom(this.panel)?.panel === 'guardians'),
    'spell-info': () => this.spellInfo(),
    'squad-info': () => squadInfo(this.model, this.inspectedSquad, this.showSquadMembers),
    'troop-info': () => this.troopInfo(),
    campaign: () => this.campaignPanel.render(this.model, this.campaignFilter),
    'campaign-scout': () => this.campaignScout(),
    settings: () => this.settings(),
    'change-name': () => this.nameDialog?.body() ?? '',
    'deployment-size': () => {
      this.settingsRenderedState = this.model.state;
      return deploymentSizeWindow(this.model.state.settings);
    },
    'import-confirm': () => this.importConfirm(),
    buildings: () => this.buildingList(),
    achievements: () => this.achievements(),
    research: () => this.research(),
    'research-review': () => {
      this.researchWalletKey = this.researchWalletSignature();
      return panels.laboratoryReview(this.model, this.reviewedResearch, () => this.researchFinishActions(true));
    },
    'edit-collect': collectDecision,
    'edit-save': () => saveDecision(this.model),
    'edit-discard': discardDecision,
    'object-decision': () => objectDecision(this.objectReview!),
    'charge-effect': () => ({ body: effectReview(this.model), confirm: effectConfirm(this.model) }),
    'stop-upgrade': () => stopUpgradeBody(this.pendingStop),
    speedup: () => {
      const pending = this.speedup;
      if (!pending) return '<div class="modal-body">No active job.</div>';
      pending.displayed = speedupQuote(this.model, pending.review);
      return speedupBody(pending.review, pending.displayed);
    },
    'building-upgrade': () => this.upgradeWindow(),
    info: () => this.info(),
    layouts: () => this.layoutPanel(),
    surrender: () => surrenderWindow(this.model, this.scene.scoutingArtNotice()),
    'practice-restart': () => practiceRestartWindow(this.practiceReview!.mode),
    'practice-cargo': () => this.practiceCargoPanel(),
    'recipe-confirm': () => this.confirmRecipe(),
    'merge-details': () => this.mergeDetails(),
    'merge-confirm': () => this.mergePreview(),
    help: () => this.help(),
  };

  private readonly panelText: PanelText = {
    bannerTitle: () => selectedBanner(this.model)?.post.name,
    roster: () => panels.rosterName(this.inspectedRoster),
    troop: () => TROOPS[this.inspectedTroop].name,
    spell: () => SPELLS[this.inspectedSpell].name,
    upgrade: () => upgradeTitle(this.pendingUpgrade),
    shortfall: () => gemOfferTitle(this.displayedOffer),
    treasure: () => this.treasureTitle(),
    deals: () => `New deals in ${panels.weeklyCountdown(this.model.clock)}!`,
    surrender: () => exitCopy(this.model.battle?.stars ?? 0).title,
    epicPrice: () => `Permanent level 1 unlocks · ${n(EPIC_ITEM_GEMS)} gems each`,
  };

  private modal(panel: PanelId) {
    const content = this.panelBodies[panel]();
    return panelFrame(panel, typeof content === 'string' ? content : content.body, this.panelText, {
      attack: this.campaignPanel.navigation,
      parent: this.inventoryReview || panel === 'change-name' ? undefined : this.menuPath.backFrom(panel)?.panel,
      tabs: panel === 'guardians'
        ? button('guardian-guide', '<img src="/assets/hud-native/v19/info-help.png" alt="">', 'guardian-help', 'aria-label="How Guardians work"')
        : (panel === 'heroes' || panel === 'journey') && this.model.journeyOpen ? panels.hallTabs(panel) : undefined,
      upgrade: this.pendingUpgrade,
      decision: typeof content === 'string' ? undefined : content,
      applying: this.applyingVillage,
      filterOpen: panel === 'research' && (this.model.laboratory || this.model.state.research)
        ? this.researchFilter.open
        : undefined,
    });
  }

  private composition(
    army: import('../game/model').Army,
    spells: import('../game/model').SpellBook,
    levels?: Pick<PracticeLevel, 'troopLevels' | 'spellLevels'> & Partial<Pick<PracticeLevel, 'lineup'>>,
  ) {
    const stack = (kind: TroopKind | SpellKind | SquadKind, name: string, count: number, level?: number) => {
      const label = level ? `${name} · Level ${level}` : name;
      return `<span title="${label}" aria-label="${count} ${label}"><img src="${isSquad(kind) ? '/' + SQUADS[kind].icon : hudAsset(kind)}" alt=""><b>×${count}</b>${level ? `<small class="composition-level">Lvl ${level}</small>` : ''}</span>`;
    };
    const troop = (k: TroopKind) => stack(k, TROOPS[k].name, army[k], levels?.troopLevels[k]);
    const spell = (k: SpellKind) => stack(k, SPELLS[k].name, spells[k], levels?.spellLevels[k]);
    const cards = levels?.lineup
      ? levels.lineup.map((card) => 'troop' in card ? troop(card.troop) : 'spell' in card ? spell(card.spell) : '')
      : [...TROOP_ORDER.filter((k) => army[k]).map(troop), ...SQUAD_KEYS.filter(k => army[k]).map(k => stack(k, SQUADS[k].name, army[k]!, this.model.squadLevel(k))), ...SPELL_ORDER.filter((k) => spells[k]).map(spell)];
    return `<div class="composition">${cards.join('')}</div>`;
  }
  private castleComposition(castle?: ArmyRecipe['castle'], named = false, key = 'castle') {
    if (!castle || (!castle.troops.length && !castle.spells.length)) return '';
    const army = emptyArmy(),
      spells = emptySpells();
    for (const [kind, count] of castle.troops) army[kind] += count;
    for (const [kind, count] of castle.spells) spells[kind] += count;
    return `<details class="recipe-castle"${key !== 'castle' ? ` data-cookbook-castle="${key}"${this.cookbookCastleOpen.has(key) ? ' open' : ''}` : ''}><summary${named ? ` id="quick-castle-summary${key === 'castle' ? '' : `-${key}`}"` : ''}>${icon('ChevronRight', 15)} ${icon('Castle', 15)} Clan Castle · not used here</summary>${named ? this.quickArmyComposition(army, spells, key) : this.composition(army, spells)}</details>`;
  }
  /** A Quick army's heroes, items and pets, and what loading it here would change. */
  private presetHeroes(preset: ArmyPreset, note = 'When used here:', changes = this.model.presetHeroPlan(preset).changes) {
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
    return `<p class="preset-heroes">${icon('ShieldCheck', 14)} ${heroes}</p>${changes.length ? `<p class="preset-empty">${note} ${changes.map(html).join(' · ')}.</p>` : ''}`;
  }
  /** Visible names and separate housing families, without changing recipe or battle-log cards. */
  private quickArmyComposition(army: Army, spells: SpellBook, key: string) {
    const sharedStrip = key.startsWith('recipe-') || /^\d+$/.test(key);
    const tile = (kind: ResearchKind | SquadKind, count: number) => {
      const name = isSquad(kind) ? SQUADS[kind].name : isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name;
      const image = isSquad(kind) ? '/' + SQUADS[kind].icon : hudAsset(kind);
      const face = sharedStrip
        ? presetUnitFace(this.model, kind, image, count)
        : `<img src="${image}" alt=""><b>×${n(count)}</b>`;
      return `<span data-composition-kind="${kind}" role="listitem" title="${html(name)}" aria-label="${count} ${html(name)}">${face}<small>${html(name)}</small></span>`;
    };
    const heading = key.startsWith('castle') ? 'h5' : 'h4';
    const group = (name: string, family: string, kinds: (ResearchKind | SquadKind)[]) => kinds.length
      ? `<div class="quick-composition-group"><${heading}>${name} · ${family === 'siege' ? `${presetSiege(army)} siege` : `${kinds.length} ${kinds.length === 1 ? 'type' : 'types'}`}${kinds.length > 4 ? ' · Scroll to see all' : ''}</${heading}><div class="composition quick-composition-strip" data-composition-family="${family}" role="list" aria-label="${name} in composition" id="quick-composition-${key}-${family}"${sharedStrip ? '' : ' tabindex="0"'}>${kinds.map((kind) => tile(kind, isSpellKind(kind) ? spells[kind] : army[kind]!)).join('')}</div></div>`
      : '';
    return `<div class="quick-composition"${sharedStrip ? ` id="lineup-${key}" tabindex="0" role="group" aria-label="Army composition"` : ''}>${group('Troops', 'troops', TROOP_ORDER.filter(k => !isSiege(k) && army[k]))}${group('Squads', 'squads', SQUAD_KEYS.filter(k => army[k]))}${group('Spells', 'spells', SPELL_ORDER.filter(k => spells[k]))}${group('Siege machines', 'siege', TROOP_ORDER.filter(k => isSiege(k) && army[k]))}</div>`;
  }
  private quickCapacity(army: Army, spells: SpellBook) {
    return `<div class="quick-capacities">${quickArmyCapacity(this.model, army, spells).map((v) =>
      `<div class="quick-capacity" data-quick-capacity="${v.kind}" data-capacity-state="${v.state}" data-amount="${v.amount}" data-limit="${v.limit}"><small>${v.label}</small><b>${n(v.amount)} / ${n(v.limit)}</b><span class="quick-capacity-meter" aria-hidden="true"><i style="width:${v.percent}%"></i></span>${v.state === 'over-capacity' ? '<small class="quick-capacity-note">Above capacity</small>' : v.state === 'unavailable' ? '<small class="quick-capacity-note">Unavailable</small>' : ''}</div>`).join('')}</div>`;
  }
  private restoreArmyReview() {
    const plan = this.model.lastArmyReplacement();
    const keep = button('close', 'Keep current', 'game-btn stone');
    if (!plan)
      return `<div class="modal-body restore-army-body">Your army or capacity changed. Check the current lineup before trying again.</div><footer class="modal-footer restore-army-actions">${keep}</footer>`;
    const { army, spells, removed, removedSpells, reason } = plan;
    return `<div class="modal-body restore-army-body">
      <p>Keeping your current units would exceed capacity. ${html(reason)}</p>
      <div class="restore-army-groups">
        <section><h3>Remove from current army</h3>${this.composition(removed, removedSpells)}</section>
        <section><h3>Last army</h3>${this.composition(army, spells)}</section>
      </div>
      ${this.quickCapacity(army, spells)}
    </div><footer class="modal-footer restore-army-actions">${keep}${button('restore-army', 'Restore last army', 'game-btn green')}</footer>`;
  }
  private leaveRecipeEditor() {
    if (!this.recipeEditor) return;
    const { slot } = this.recipeEditor;
    this.recipeEditor = undefined;
    this.render();
    if (!this.revealIncomingArmy(true)) this.focusPresetSection(String(slot));
  }
  private armyPresets() {
    if (this.recipeEditor) return this.recipeEditor.markup(this.model, hudAsset);
    const m = this.model;
    const canSave = m.canSaveArmyPreset;
    const current = m.currentArmyComposition('Current army');
    const shareCurrent = !!m.armyShareCode();
    const currentIssue = m.armyPreparationIssue(current.army, current.spells);
    const jump = (target: string, label: string, description: string) =>
      button(`preset-jump:${target}`, label, 'game-btn stone', `aria-label="${description}"${target === 'current' || target === 'shared' ? '' : ` data-recipe-position="${target}"`}`);
    const nav = `<div class="quick-army-nav"><nav class="quick-army-jump" aria-label="Saved recipe sections">${jump('current', 'Current', 'Go to current army')}${[0, 1, 2].map(slot => jump(String(slot), String(slot + 1), `Go to army slot ${slot + 1}`)).join('')}${jump('shared', 'Link', 'Go to shared army link')}</nav></div>`;
    const overview = `<section class="preset-current quick-current" id="quick-current"><h3 id="quick-current-heading" data-quick-heading tabindex="-1">Current army</h3>${this.quickCapacity(current.army, current.spells)}<p class="quick-current-note">${canSave ? 'Save the prepared troops, spells and selected heroes. Research levels and queued preparation are not included.' : 'Add troops or a Siege Machine before saving or sharing an army.'}</p>${currentIssue ? `<p class="quick-status-message bad">${html(currentIssue)}</p>` : ''}${m.queuedSize || m.queuedSpellHousing ? `<p class="quick-current-note">Not saved: ${n(m.queuedSize)} queued troop spaces · ${n(m.queuedSpellHousing)} queued spell spaces.</p>` : ''}<div class="preset-actions quick-current-actions">${button('army-share:current', `${icon('Upload', 16)} Share current army`, 'game-btn stone', `${shareCurrent ? '' : 'disabled'} title="${shareCurrent ? 'Share the prepared army and hero lineup' : canSave ? 'This composition cannot be encoded as a link' : 'Add troops or a Siege Machine first'}"`)}${button('army', `${icon('Swords', 17)} Edit current army`, 'game-btn blue')}</div>${m.armySize || m.siegeCount || m.spellCount ? `<details class="quick-current-composition" id="quick-current-composition" ${this.quickArmyOpenCurrent ? 'open' : ''}><summary id="quick-current-composition-summary">${icon('ChevronRight', 16)} View current composition</summary>${this.quickArmyComposition(current.army, current.spells, 'current')}${current.heroes?.length ? this.presetHeroes(current, 'If loaded:') : ''}</details>` : ''}</section>`;
    const slots = [0, 1, 2].map(slot => recipeCard(m, slot, this.presetNames,
      p => this.quickArmyComposition(p.army, p.spells, String(slot)),
      p => this.presetHeroes(p),
      hudAsset,
    )).join('');
    return `${nav}<div class="modal-body preset-body quick-armies-body"><div id="preset-panel-${this.panel}" role="tabpanel" aria-labelledby="preset-tab-${this.panel}">${slots}${overview}${sharedArmyField(this.sharedArmyCode, this.sharedArmyCopy, this.sharedArmyPreview())}</div></div>`;
  }
  private patchSharedArmyPreview() {
    const field = this.modalEl.querySelector<HTMLInputElement>('#army-code');
    if (field && field.value !== this.sharedArmyCode) field.value = this.sharedArmyCode;
    const clear = this.modalEl.querySelector<HTMLButtonElement>('[data-action="army-code-clear"]');
    if (clear) clear.disabled = !this.sharedArmyCode;
    setText(this.modalEl.querySelector('[data-army-link-hint]'), sharedArmyHint(this.sharedArmyCopy));
    const preview = this.modalEl.querySelector('.army-import-preview');
    if (preview) preview.innerHTML = this.sharedArmyPreview();
  }
  private sharedArmyPreview() {
    return sharedArmyPreview(this.model, this.sharedArmyCode, hudAsset,
      preset => this.presetHeroes(preset), plan => this.castleComposition(plan, true));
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
    this.sharedArmyCopy = true;
    this.render();
    const field = this.root.querySelector<HTMLInputElement>('#army-code');
    field?.focus();
    field?.select();
    this.model.notify('Copy the army link from the field below.');
  }
  private revealIncomingArmy(fromEditor = false) {
    if (!this.pendingArmyPreview) return false;
    const preview = this.modalEl.querySelector('.army-import-preview');
    if (!preview) return false;
    if (fromEditor) {
      const target = preview.querySelector<HTMLElement>('.shared-strip') ?? this.modalEl.querySelector<HTMLInputElement>('#army-code');
      target?.focus({ preventScroll: true });
    }
    preview.scrollIntoView({ block: 'start' });
    this.pendingArmyPreview = false;
    this.onSharedPreviewShown('army');
    return true;
  }
  receiveArmy(code: string) {
    this.pendingArmyPreview = true;
    this.sharedArmyCode = code;
    this.sharedArmyCopy = false;
    if (this.model.battle) {
      this.model.notify('Shared army ready. Return home and open Saved Recipes to use it.');
      return;
    }
    if (!this.recipeEditor) this.show('army-presets');
  }
  private moveRecipe(from: number, to: number) {
    if (this.panel !== 'army-presets' || !this.model.moveArmyPreset(from, to)) return;
    moveSlotEntries(this.presetNames, from, to);
    this.render();
    this.focusPresetSection(String(to));
  }
  private focusPresetSection(section: string) {
    const selector = section === 'current' ? '#quick-current' : section === 'shared' ? '#quick-shared' : `[data-preset-slot="${section}"]`;
    const target = this.modalEl.querySelector<HTMLElement>(selector);
    target?.scrollIntoView({ block: 'start' });
    target?.querySelector<HTMLElement>('[data-quick-heading]')?.focus({ preventScroll: true });
  }
  private focusPresetTab() {
    this.root.querySelector<HTMLElement>('.preset-tabs [aria-selected="true"]')?.focus({ preventScroll: true });
  }

  private patchCookbookFilter(resetScroll = false) {
    const modal = this.modalEl.querySelector<HTMLElement>('[data-panel="cookbook"]');
    if (!modal) return;
    const select = modal.querySelector<HTMLSelectElement>('#cookbook-filter');
    if (select) select.value = this.cookbookFilter;
    const cards = Array.from(modal.querySelectorAll<HTMLElement>('.recipe-card'));
    let shown = 0;
    for (const card of cards) {
      card.hidden = !panels.cookbookMatches(this.cookbookFilter, card.dataset.recipeState as ReturnType<typeof cookbookRecipeView>['state'], card.dataset.recipeGuide === 'true');
      if (!card.hidden) shown++;
    }
    setText(modal.querySelector('[data-cookbook-count]'), `Showing ${shown} of ${cards.length} recipes`);
    const empty = modal.querySelector<HTMLElement>('.cookbook-filter-empty');
    if (empty) empty.hidden = shown !== 0;
    if (resetScroll) modal.querySelector('.cookbook-body')?.scrollTo(0, 0);
  }
  /** Cookbook recipes are kept in catalog order for the current Town Hall. */
  private cookbook() {
    const m = this.model, recipes = m.armyRecipes;
    const empty = m.townhallLevel < FIRST_RECIPE_TOWN_HALL
      ? `Featured and Creator recipes start appearing at Town Hall ${FIRST_RECIPE_TOWN_HALL}.`
      : `No recipes for Town Hall ${m.townhallLevel} yet.`;
    const occupied = (m.state.armyPresets ?? []).filter(Boolean).length;
    const filter = recipes.length ? `<div class="cookbook-filter"><label for="cookbook-filter">Show<select id="cookbook-filter">${panels.COOKBOOK_FILTERS.map(([value,label]) => `<option value="${value}"${value === this.cookbookFilter ? ' selected' : ''}>${label}</option>`).join('')}</select></label><small role="status" data-cookbook-count>Showing ${recipes.length} of ${recipes.length} recipes</small></div>` : '';
    return `<div class="cookbook-nav">${filter}</div><div class="modal-body preset-body cookbook-body"><div id="preset-panel-${this.panel}" role="tabpanel" aria-labelledby="preset-tab-${this.panel}"><section class="cookbook-overview"><div><h3>Town Hall ${m.townhallLevel} · ${recipes.length} ${recipes.length === 1 ? 'recipe' : 'recipes'}</h3><p>Current army · ${occupied} of 3 slots saved</p></div>${recipeCapacity(quickArmyCapacity(m, m.state.army, m.state.spells))}${recipes.length ? '<p>Use replaces your army. Save keeps a copy in Saved Recipes.</p>' : ''}</section>${recipes.length ? `${recipes.map(recipe => this.recipeCard(recipe)).join('')}<div class="cookbook-filter-empty" hidden><p>No recipes match this filter.</p>${button('cookbook-filter-reset', 'Show all recipes', 'game-btn stone')}</div>` : `<div class="cookbook-empty"><p>${empty}</p><p>Save your own armies under Saved Recipes.</p></div>`}</div></div>`;
  }
  private recipeConfirmation?: { id: string; scroll: number };
  private returnToRecipe() {
    const pending = this.recipeConfirmation;
    this.recipeConfirmation = undefined;
    this.show('cookbook');
    if (!pending) return;
    const card = this.modalEl.querySelector<HTMLElement>(`[data-recipe="${pending.id}"]`);
    if (card?.hidden) {
      this.cookbookFilter = 'all';
      this.patchCookbookFilter();
    }
    const body = this.modalEl.querySelector('.cookbook-body');
    if (card) {
      body?.scrollTo(0, pending.scroll);
      const use = card.querySelector<HTMLButtonElement>(`[data-action="recipe-use:${pending.id}"]`);
      const target = use && !use.disabled ? use : card.querySelector<HTMLElement>('.recipe-head h3');
      if (target && body) {
        const rect = target.getBoundingClientRect(), bounds = body.getBoundingClientRect();
        if (rect.top < bounds.top || rect.bottom > bounds.bottom)
          target.scrollIntoView({ block: 'nearest' });
        target.focus({ preventScroll: true });
        return;
      }
    }
    // The recipe might have disappeared, e.g. when the Town Hall upgraded during review.
    body?.scrollTo(0, 0);
    const filter = this.modalEl.querySelector<HTMLSelectElement>('#cookbook-filter');
    if (filter) filter.focus({ preventScroll: true });
    else this.focusPresetTab();
  }
  private reviewLineup(title: string, key: 'current' | 'after', heroes: readonly PresetHero[]) {
    const m = this.model;
    return `<section class="recipe-review-lineup" data-review-lineup="${key}"><h4>${title}</h4>${heroes.length ? heroes.map(hero => {
      const upgrade = m.heroProgress(hero.kind)?.upgradeEnd;
      const equipment = hero.items.map(slug => nativeItemName(slug));
      const pet = hero.pet ? PET_DISPLAY[hero.pet] : 'No pet assigned';
      return `<article class="recipe-review-hero" data-review-hero="${hero.kind}" data-review-items="${html(hero.items.join(','))}" data-review-pet="${hero.pet ?? ''}" data-review-mode="${hero.wardenMode ?? ''}">${recipeHeroTile(hero)}<div class="recipe-review-details"><strong>${HERO_SOURCE[hero.kind]}</strong>${upgrade ? '<small class="recipe-review-warning">Unavailable while upgrading</small>' : ''}<small>Equipment: ${equipment.length ? equipment.map(html).join(' · ') : 'None'}</small><small>Pet: ${html(pet)}</small>${hero.wardenMode ? `<small>${hero.wardenMode === 'air' ? 'Air' : 'Ground'} mode</small>` : ''}</div></article>`;
    }).join('') : '<p>No heroes selected in this village.</p>'}</section>`;
  }
  private confirmRecipe() {
    const m = this.model;
    const recipe = m.armyRecipes.find(({ id }) => id === this.recipeConfirmation?.id);
    const review = recipe ? panels.recipeReviewView(m, recipe) : undefined;
    const issue = recipe ? review!.issue : 'This recipe is no longer available.';
    const content = recipe && review ? (() => {
      const family = (kind: 'troops' | 'spells' | 'siege', title: string) => {
        const units = review.units.filter(unit => unit.family === kind);
        if (!units.length) return '';
        return `<section class="recipe-review-unit-group" aria-label="${title}"><h4>${title}</h4>${units.map(unit => {
          const name = isSquad(unit.kind) ? SQUADS[unit.kind].name : isSpellKind(unit.kind) ? SPELLS[unit.kind].name : TROOPS[unit.kind].name;
          const change = unit.after - unit.before;
          return `<div class="recipe-review-unit" data-review-unit="${unit.kind}" data-review-family="${kind}" data-before="${unit.before}" data-after="${unit.after}"><img src="${isSquad(unit.kind) ? '/' + SQUADS[unit.kind].icon : hudAsset(unit.kind)}" alt=""><strong>${html(name)}</strong><div class="recipe-review-count"><b aria-label="${unit.before} prepared, ${unit.after} after use">${n(unit.before)} → ${n(unit.after)}</b><small data-delta="${change > 0 ? 'added' : change < 0 ? 'removed' : 'same'}">${change > 0 ? `+${n(change)} added` : change < 0 ? `−${n(-change)} removed` : 'Unchanged'}</small></div></div>`;
        }).join('')}</section>`;
      };
      return `<section class="recipe-review-intro ${recipe.creator ? 'creator' : 'event'}">
          <h2>${html(recipe.name)}</h2>
          <p>Use replaces your prepared army. No resources or gems are spent.</p>
        </section>
        ${review.queuedTroops || review.queuedSpells ? `<p class="recipe-review-queue" data-review-queue>Waiting preparation will be cleared: ${n(review.queuedTroops)} troop spaces · ${n(review.queuedSpells)} spell spaces.</p>` : ''}
        <div class="recipe-review-notes"><h3>Lineup adjustments</h3>${review.notes.length ? `<ul>${review.notes.map(note => `<li data-review-note>${html(note)}</li>`).join('')}</ul>` : '<p>No substitutions are currently needed.</p>'}</div>
        ${review.currentHeroes.length || review.afterHeroes.length
          ? `<section class="recipe-review-section"><h3>Hero lineup and equipment</h3>
              <div class="recipe-review-hero-grid">
                ${this.reviewLineup('Current lineup', 'current', review.currentHeroes)}
                ${this.reviewLineup('After using recipe', 'after', review.afterHeroes)}
              </div>
            </section>`
          : ''}
        <section class="recipe-review-section" data-recipe-comparison><h3>Army composition</h3><p class="recipe-review-caption">Prepared now → after using the recipe</p><div class="recipe-review-capacities">${review.capacities.map(cap => `<div class="quick-capacity" data-review-capacity="${cap.kind}" data-before="${cap.before}" data-after="${cap.amount}" data-limit="${cap.limit}" data-capacity-state="${cap.state}"><small>${cap.label}</small><b>${n(cap.before)} → ${n(cap.amount)}</b><small>Capacity ${n(cap.limit)}</small><span class="quick-capacity-meter" aria-hidden="true"><i style="width:${cap.percent}%"></i></span>${cap.state === 'over-capacity' ? '<small class="quick-capacity-note">Above capacity</small>' : ''}</div>`).join('')}</div>${family('troops','Troops')}${family('spells','Spells')}${family('siege','Siege machines')}</section>
        ${this.castleComposition(recipe.castle,true,`castle-review-${recipe.id}`)}`;
    })() : `<section class="recipe-review-intro"><h2>Recipe no longer available</h2><p role="status">${html(issue ?? 'This recipe is no longer available.')}</p><p>Return to the Cookbook to choose a recipe for your current Town Hall. Your army has not changed.</p></section>`;
    return `<div class="modal-body recipe-review-body" data-review-state="${issue ? recipe ? 'blocked' : 'stale' : review?.notes.length ? 'review' : 'ready'}">${content}</div><footer class="recipe-review-footer">${issue && recipe ? `<small class="recipe-review-blocked" role="status">${html(issue)}</small>` : ''}<div class="confirm-actions recipe-review-actions">${button('recipe-confirm-cancel','Cancel','game-btn red')}${button('recipe-confirm-use', 'Use army','game-btn green',`${issue ? 'disabled' : ''} aria-description="${html(issue ?? 'Replace your current army and apply the reviewed lineup')}"`)}</div></footer>`;
  }
  private recipeCard(recipe: ArmyRecipe) {
    const m = this.model, view = panels.cookbookRecipeView(m, recipe);
    const creator = recipe.creator ? ARMY_RECIPE_TEXTS.creator.replace('<creator>', recipe.creator) : 'Featured';
    const capacities = quickArmyCapacity(m, recipe.army, recipe.spells);
    const [troops, spells, siege] = capacities.map(value => value.amount);
    const castle = castlePlanView(m, recipe.castle);
    const presets = m.state.armyPresets ?? [null, null, null];
    const free = m.freeRecipeSlot;
    const stateLabel = view.state === 'blocked' ? 'Cannot prepare' : view.state === 'review' ? 'Review lineup before use' : 'Ready to use';
    const save = free >= 0
      ? `<div class="recipe-save-choice">${button(`recipe-save:${recipe.id}`, ARMY_RECIPE_TEXTS.save, 'recipe-action', `title="Save recipe in slot ${free+1}" aria-description="Save recipe in slot ${free+1}"`)}<small>Save to slot ${free+1}</small></div>`
      : `<div class="cookbook-overwrite"><p>Replace a saved recipe · Undo available in Saved Recipes</p><div class="recipe-slots">${[0,1,2].map(slot => `<div class="recipe-slot-choice">${button(`recipe-save:${recipe.id},${slot}`, String(slot+1), 'game-btn stone', `aria-label="Save over ${html(presets[slot]!.name)}" title="Replace recipe in slot ${slot+1}"`)}<small>${html(presets[slot]!.name)}</small></div>`).join('')}</div></div>`;
    const use = button(`recipe-use:${recipe.id}`, view.issue ? ARMY_RECIPE_TEXTS.cannotTrain : 'Use army', 'recipe-action',
      `${view.issue ? 'disabled' : ''} aria-description="${html(view.issue ?? (view.changes.length ? 'Review lineup changes before replacing your army' : 'Replace the current prepared army'))}"`);
    const guide = recipe.guide
      ? `<a class="recipe-action recipe-guide" href="${html(recipe.guide)}" target="_blank" rel="noopener noreferrer" aria-label="Watch guide" title="Opens the creator’s video in a new tab">${html(cookbook.guide)}</a>`
      : '';
    const status = view.issue
      ? `${html(view.issue)} You can still save this recipe for later.`
      : view.changes.length
        ? `${view.changes.length} lineup or loadout ${view.changes.length === 1 ? 'note' : 'notes'} to review before using this army.`
        : 'All preparation and lineup requirements are met.';
    return `<article class="preset-card recipe-card" data-recipe="${recipe.id}" data-recipe-state="${view.state}" data-recipe-guide="${!!recipe.guide}" aria-labelledby="recipe-heading-${recipe.id}">
      <div class="recipe-head${recipe.creator ? ' creator' : ''}">
        <div><h3 id="recipe-heading-${recipe.id}" tabindex="-1">${html(recipe.name)}</h3>
        <small>${html(creator)} · ${troops} troop · ${spells} spell spaces${siege ? ` · ${siege} siege` : ''}</small></div>
        ${recipeCapacity(capacities, castle.badge)}
      </div>
      <div class="recipe-content">
        <div class="recipe-lane">${this.quickArmyComposition(recipe.army, recipe.spells, `recipe-${recipe.id}`)}</div>
        <div class="recipe-support">
          ${recipe.heroes.length ? `<div class="recipe-lane recipe-heroes">${heroTiles(recipe, recipe.id)}${this.presetHeroes(recipe, ARMY_RECIPE_TEXTS.autofix, view.changes)}</div>` : ''}
          ${this.castleComposition(recipe.castle, true, `castle-${recipe.id}`)}
        </div>
        <div class="recipe-state-row"><strong class="recipe-state-label">${stateLabel}</strong>
          ${view.savedSlots.length ? `<span class="recipe-saved-note">Saved in slot${view.savedSlots.length === 1 ? '' : 's'} ${view.savedSlots.map(slot => slot+1).join(', ')}</span>` : ''}
          <p class="quick-status-message${view.issue ? ' bad' : ''}">${status}</p>
        </div>
      </div>
      <div class="cookbook-card-actions">${use}${free >= 0 ? save : ''}${guide}</div>
      ${free < 0 ? save : ''}
    </article>`;
  }
  /** Reveal a roster or detail selection, preserving a compatible catalog filter and scroll. */
  private openUnitInArmy(kind: ResearchKind) {
    this.armyOverviewReturn = undefined;
    const spell = isSpellKind(kind);
    if (this.menuPath.drawer?.panel === 'army' && !this.model.battle) this.closePanel();
    else this.showDrawer('army');
    if (!this.armyShown(kind, spell)) {
      this.armyFilter = { query: '', show: 'all', family: spell ? 'spells' : 'all' };
      this.render();
    }
    const info = this.drawerEl.querySelector<HTMLButtonElement>(
      `[data-action="${spell ? 'spell' : 'troop'}-info:${kind}"]`,
    );
    info?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    info?.focus({ preventScroll: true });
  }
  private troopInfo() {
    return panels.troopInfo(this.model, this.inspectedTroop);
  }
  private spellInfo() {
    return panels.spellInfo(this.model, this.inspectedSpell);
  }
  private buildingModeOptions(b: Building) {
    if (b.constructing) return '';
    if (b.geared && isGearable(b.kind))
      return `<p class="building-mode"><b>${b.kind === 'archertower' ? 'Fast Attack' : 'Burst'} mode</b></p>`;
    if (b.kind !== 'xbow' && b.kind !== 'multigeartower') return '';
    const xbow = b.kind === 'xbow';
    const current = xbow ? b.xbowMode ?? 'ground' : b.gearMode ?? 'long';
    const options = xbow
      ? ([
          ['ground', 'Ground only', xbowRange('ground')],
          ['both', 'Ground & air', xbowRange('both')],
        ] as const)
      : ([
          ['long', 'Long Range', weaponFor({ ...b, gearMode: 'long' })!.range],
          ['fast', 'Fast Attack', weaponFor({ ...b, gearMode: 'fast' })!.range],
        ] as const);
    const controls = options.map(([mode, label, range]) =>
      button(
        `${xbow ? 'xbow' : 'gear'}-mode:${mode}`,
        `<span>${label}</span><small>${range} tiles</small>`,
        `game-btn ${mode === current ? 'green' : 'stone'}`,
        `aria-pressed="${mode === current}"`,
      ),
    ).join('');
    return `<div class="building-mode" role="group" aria-label="${xbow ? 'X-Bow targeting' : 'Multi-Gear Tower attack mode'}">${controls}</div>`;
  }
  private facilityUnlockNames(b: Building) {
    if (b.kind === 'squadbarracks')
      return SQUAD_KEYS.filter(k => SQUADS[k].unlock === b.level + 1).map(k => SQUADS[k].name);
    if (b.kind === 'barracks' || b.kind === 'darkbarracks' || b.kind === 'workshop') {
      const available = facilityUnlocks(b.kind, b.level + 1);
      return TROOP_ORDER.filter((kind) => available.includes(kind)).map((kind) => TROOPS[kind].name);
    }
    if (b.kind === 'spellfactory' || b.kind === 'darkspellfactory')
      return SPELL_ORDER.filter(
        (kind) => spellFactory(kind) === b.kind && SPELL_UNLOCK[kind] === b.level + 1,
      ).map((kind) => SPELLS[kind].name);
    return [];
  }

  private openSpeedup(b: Building) {
    if (this.model.battle || !b.upgradeEnd || b.upgradeEnd <= this.model.clock) return;
    this.showSpeedup(reviewSpeedup(b));
  }
  private showSpeedup(review: SpeedupReview | undefined) {
    if (!review) return;
    this.speedup = {
      review,
      displayed: speedupQuote(this.model, review),
      origin: this.panel ? this.capturePanel(this.panel) : undefined,
    };
    this.show('speedup');
  }
  private updateSpeedup() {
    const pending = this.speedup;
    if (!pending || this.pressedActions.size) return;
    const next = speedupQuote(this.model, pending.review);
    const last = pending.displayed;
    if (next.seconds === last.seconds && next.gems === last.gems && next.wallet === last.wallet)
      return;
    patchSpeedup(this.modalEl, pending.review, next);
    pending.displayed = next;
  }
  private upgradeWindow() {
    const review = this.pendingUpgrade;
    if (!review || !checkedUpgrade(this.model, review))
      return '<div class="modal-body"><p role="status">This upgrade changed. Close and review it again.</p></div>';
    const b = review.building;
    const next = review.charge
      ? { ...b, supercharge: review.charge }
      : { ...b, level: review.level + 1 };
    const hall = this.model.townhallLevel;
    const portrait = largePortrait(ownedPortrait(next));
    const body = upgradeBody(
      review, portrait, statRows(b, b.level, hall), statRows(next, next.level, hall),
      review.charge ? [] : this.facilityUnlockNames(b), (kind) => hudAsset(kind, 1),
    );
    this.upgradeFooterMarkup = upgradeFooter(this.model, review);
    return `${body}<footer class="upgrade-footer">${this.upgradeFooterMarkup}</footer>`;
  }

  private updateUpgradeFooter() {
    if (!this.pendingUpgrade) return;
    const markup = upgradeFooter(this.model, this.pendingUpgrade);
    if (markup === this.upgradeFooterMarkup) return;
    const footer = this.modalEl.querySelector<HTMLElement>('.upgrade-footer');
    if (!footer) return;
    const focused = footer.contains(document.activeElement);
    footer.innerHTML = this.upgradeFooterMarkup = markup;
    if (focused)
      (footer.querySelector<HTMLElement>('button:enabled') ??
        this.modalEl.querySelector<HTMLElement>('.close-btn'))?.focus({ preventScroll: true });
  }

  private finishUpgradeReview() {
    const id = this.pendingUpgrade?.building.id;
    this.shortfallReturn = undefined;
    this.closePanel();
    this.contextEl.querySelector<HTMLElement>(`[data-action="finish:${id}"]:enabled`)?.focus({ preventScroll: true });
    this.audio.play('build');
  }

  private info() {
    const m = this.model;
    const banner = selectedBanner(m);
    if (banner) return bannerInfo(m, banner);
    const b = m.state.buildings.find((v) => v.id === m.selected);
    if (!b) return '<div class="modal-body"><p>Select a building first.</p></div>';
    const d = BUILDINGS[b.kind];
    const capped = b.level >= d.maxLevel;
    const destination = buildingDetailDestination(b);
    const now = statRows(b, b.level, m.townhallLevel);
    const next = destination
      ? statRows(destination.building, destination.building.level, m.townhallLevel)
      : [];
    const compared = compareBuildingStats(now, next, !destination);
    const portrait = largePortrait(ownedPortrait(b));
    const townHallUpgrade = b.kind === 'townhall' && !capped && !b.upgradeEnd;
    const mergeBlocker = townHallUpgrade ? m.townHallMergeIssue(b.level) : null;
    const issue = townHallUpgrade ? m.upgradeIssue(b) : null;
    const heroHallBlocker = issue?.requiredBuilding === 'herohall' ? issue.reason : null;
    const merges = townHallUpgrade ? townHallMergeInputs(b.level + 1) : [];
    const nextUnlocks = this.facilityUnlockNames(b);
    this.infoActionMarkup = this.buildingDetailsAction(b);
    return `<div class="modal-body info-body"><div class="building-profile"><div class="info-hero"><img src="${portrait}" alt="">${b.kind === 'spikytower' ? button('unit-preview:spikytower', '', 'unit-preview', 'aria-label="Watch Spiky Tower defend"') : ''}<div><span class="eyebrow">${d.category.toUpperCase()} · LEVEL ${b.level} OF ${d.maxLevel}</span><h2>${d.name}</h2><p>${d.description}</p><p class="info-meta">${d.size} × ${d.size} ${d.size === 1 ? 'tile' : 'tiles'}${b.supercharge ? ` · Supercharge ${b.supercharge}` : ''}${b.constructing ? ' · Under construction' : ''}</p>${b.kind === 'skeletontrap' ? `<p class="trap-note"><b>${b.skeletonMode === 'air' ? 'Air mode' : 'Ground mode'}</b> · Skeletons pursue ${b.skeletonMode === 'air' ? 'flying' : 'ground'} troops.</p>` : ''}${d.trap ? `<p class="trap-note">${b.kind === 'gigabomb' ? 'Visible to attackers.' : 'Hidden from attackers until triggered.'} One use per attack; automatically armed for the next practice. Traps do not count toward destruction.</p>` : ''}${collectorDetails(m, b)}<div class="info-levels" aria-hidden="true">${Array.from({ length: d.maxLevel }, (_, i) => `<i class="${i < b.level ? 'on' : ''}"></i>`).join('')}</div></div></div>
 <table class="info-table"><thead><tr><th scope="col">Stat</th><th scope="col">${b.constructing ? 'When complete' : `Level ${b.level}`}</th>${destination ? `<th scope="col">${destination.heading}</th>` : ''}</tr></thead>
 <tbody>${compared
   .map(({ icon: ic, label, current, next: after, change }) => {
     const arrow =
       change === 'better'
         ? icon('ArrowBigUp', 13)
         : change === 'lower'
           ? icon('ArrowBigDown', 13)
           : '';
     const comparison = destination
       ? `<td class="${change}">${html(after)}${arrow ? ` ${arrow}` : ''}</td>`
       : '';
     return `<tr><td><span class="info-stat-label">${statIcon(b.kind, label, ic, 15)} <span>${label === 'Production' ? 'Base rate' : html(label)}</span></span></td><td>${html(current)}</td>${comparison}</tr>`;
   })
   .join('')}</tbody></table></div>
 ${b.kind === 'townhall' && m.starBonusBoosted ? hallBoostTiles(b.level, { end: m.starBonus.boostUntil!, now: m.clock }) : ''}
 ${this.buildingModeOptions(b)}
 ${b.kind === 'clancastle' && !b.constructing && !b.npc ? castleDefense(m, hudAsset) : ''}
 ${destination && !b.improving && nextUnlocks.length ? `<p class="upgrade-unlocks">Unlocks at level ${b.level + 1}: <b>${nextUnlocks.join(', ')}</b></p>` : ''}
 ${merges.length ? `<p class="upgrade-unlocks townhall-merge-consequence">Starting this upgrade permanently merges ${merges.map(({ kind, level }) => `level ${level} ${BUILDINGS[kind].name}`).join(', ')} into the Town Hall${b.level === 16 ? '. Inferno Artillery becomes available when Town Hall 17 completes' : ''}.</p>` : ''}
 ${mergeBlocker ? `<p id="townhall-merge-blocker" class="upgrade-unlocks townhall-merge-blocker" role="note">${icon('LockKeyhole', 15)} ${html(mergeBlocker)}</p>` : ''}
 <div class="info-upgrade">${heroHallBlocker ? `<p id="townhall-hero-hall-blocker" class="upgrade-unlocks" role="note">${icon('LockKeyhole', 15)} ${html(heroHallBlocker)}</p>` : ''}<div class="info-action-content">${this.infoActionMarkup}</div></div></div>`;
  }
  private buildingDetailsAction(b: Building) {
    const m = this.model;
    if (b.upgradeEnd) {
      const status = b.constructing
        ? 'Construction in progress'
        : b.improving
          ? buildingJobDetail(b)
          : `Upgrading to level ${b.level + 1}`;
      const cost = m.finishCost(b),
        short = m.state.gems < cost;
      return `<div class="info-cost info-job"><b>${html(status)}</b><span>${icon('Clock3', 15)} <b data-upgrade="${b.id}">${time((buildingFinishAt(m, b) - m.clock) / 1000)}</b></span></div>${b.upgradeStart !== undefined ? `<progress class="info-job-progress" data-info-job max="100" value="${this.contextJobProgress(b)}" aria-label="${html(status)} progress"></progress>` : ''}<p class="info-action-note" id="info-finish-note" data-info-finish-note>${short ? `Need ${n(cost - m.state.gems)} more gems` : 'Finish this job now'}</p>${button(`finish:${b.id}`, `Finish ${gem} <span data-finish="${b.id}">${cost}</span>`, `game-btn ${short ? 'stone' : 'green'}`, `data-context-finish data-quote-state="${short ? 'short' : 'ready'}" aria-label="Finish ${html(BUILDINGS[b.kind].name)} for ${cost} gems" aria-describedby="info-finish-note" ${short ? 'disabled' : ''}`)}`;
    }
    if (b.level >= BUILDINGS[b.kind].maxLevel) {
      const charge = superchargeQuote(b.kind, b.supercharge ?? 0);
      return `<span class="building-maximum">Maximum building level</span>${charge ? `<p class="info-action-note">${m.townhallLevel >= charge.townhall ? 'Supercharge available from the building controls.' : `Supercharge requires Town Hall ${charge.townhall}.`}</p>` : ''}${b.kind === 'craftingstation' ? '<p class="info-action-note">Upgrade the selected defense’s modules from Crafting.</p>' : ''}`;
    }
    if (b.level >= m.maxLevel(b.kind)) {
      const hall = requiredTownHall(b.kind, b.level + 1);
      return `<span class="max-level locked">${icon('LockKeyhole', 15)} ${hall ? `Requires Town Hall ${hall}` : 'Maximum level for the available Town Hall tiers'}</span>`;
    }
    if (b.kind === 'wall') {
      const offers = m.wallUpgradeOffers([b.id]);
      const cost = offers.gold.walls.length ? offers.gold.cost : m.upgradeCost(b);
      const free = Math.max(0, m.builders - m.busy);
      const facts = `<span>${icon('Clock3', 15)} <b>Instant</b></span><span>${icon('Hammer', 15)} <b>${free} ${free === 1 ? 'builder' : 'builders'} free</b></span>`;
      const currencies = (b.level >= 4 ? ['gold', 'elixir'] : ['gold']) as ('gold' | 'elixir')[];
      return `<div class="info-cost"><span>${resource('gold')} ${b.level >= 4 ? resource('elixir') : ''} <b>${n(cost)} ${b.level >= 4 ? 'Gold or Elixir' : 'Gold'}</b></span>${facts}</div><div class="info-wall-actions">${currencies
        .map((currency) => {
          const quote = offers[currency],
            label = currency === 'gold' ? 'Gold' : 'Elixir';
          const note = quote.issue ?? `Upgrade this wall with ${label.toLowerCase()}.`;
          return `<div class="info-wall-option"><p class="info-action-note" id="info-wall-${currency}-note">${html(note)}</p>${button(`${currency === 'gold' ? 'wall-info-upgrade' : 'wall-info-elixir'}:${b.id}`, `${icon('ArrowBigUp', 19)} Upgrade with ${label}`, `game-btn ${quote.issue ? 'stone' : 'green'}`, `aria-describedby="info-wall-${currency}-note" ${quote.issue && !quote.short ? 'disabled' : ''}`)}</div>`;
        })
        .join('')}${this.ringButton([b])}</div>`;
    }
    return buildingInfoPurchase(m, b);
  }
  private layoutPanel() {
    const m = this.model;
    const slots = [0, 1, 2].map((i) => JSON.stringify(m.layouts[i] ?? null));
    const copy = this.layoutCopy;
    if (
      copy &&
      (m.state !== this.layoutReviewState ||
        slots[copy.from] !== copy.source ||
        (copy.target !== undefined && slots[copy.target] !== copy.destination))
    )
      this.layoutCopy = undefined;
    this.layoutReviewState = m.state;
    this.layoutReviewSlots = slots;
    return panels.savedLayouts(
      m,
      this.layoutCode,
      this.layoutSelected,
      m.currentLayoutSlot(),
      this.layoutCopy,
    );
  }
  private patchLayoutImport() {
    const section = this.modalEl.querySelector<HTMLElement>('.layout-import');
    if (!section) return;
    const v = sharedLayoutView(this.model, this.layoutCode);
    section.dataset.layoutImportState = v.state;
    const summary = section.querySelector('#layout-import-summary');
    setText(summary, v.summary);
    summary?.classList.toggle('bad', v.state === 'invalid' || v.state === 'blocked');
    setText(section.querySelector('#layout-import-detail'), v.detail);
    section.querySelector('#layout-code')?.setAttribute('aria-invalid', String(v.state === 'invalid'));
    section.querySelectorAll<HTMLButtonElement>('[data-action^="layout-import:"]').forEach(b => b.disabled = !v.canCopy);
  }
  /** A saved layout as a link: the share sheet on phones, else the clipboard, else the field. */
  private async shareLayout(slot: number) {
    const code = this.model.layoutShareCode(slot);
    if (!code || !layoutSlotView(this.model, slot).canShare) return;
    const ticket = ++this.layoutShareTicket;
    const state = this.model.state;
    const current = () => ticket === this.layoutShareTicket && this.panel === 'layouts' && this.model.state === state && this.model.layoutShareCode(slot) === code;
    const link = layoutLink(location.origin, code);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Crown & Clan layout', url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      if (current()) this.model.notify('Layout link copied.');
      return;
    } catch (error) {
      // A dismissed share sheet needs nothing more.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    // Neither works (an insecure page, a denied permission): show it to copy by hand.
    if (!current()) return;
    this.layoutCode = link;
    this.render();
    const field = document.querySelector<HTMLInputElement>('#layout-code');
    field?.focus();
    field?.select();
    this.model.notify('Copy the layout link from the field below.');
  }
  private openLayouts(slot = Math.max(0, this.model.currentLayoutSlot())) {
    if (this.model.state.editorSlot !== undefined) {
      this.model.notify('Finish editing this layout before opening another.');
      return;
    }
    this.layoutSelected = slot;
    this.show('layouts');
  }
  /** A layout link the page was opened with: offer it in the layouts panel. */
  receiveLayout(code: string) {
    this.layoutShareTicket++;
    this.layoutCode = code;
    if (this.model.battle) {
      this.model.notify('Shared layout ready. Return home and open Layouts to use it.');
      return;
    }
    this.openLayouts();
  }
  private patchResearchFilter(resetScroll = false) {
    const modal = this.modalEl.querySelector<HTMLElement>('[data-panel="research"]');
    if (!modal) return;
    const { query, family } = this.researchFilter;
    const search = modal.querySelector<HTMLInputElement>('#research-search');
    const select = modal.querySelector<HTMLSelectElement>('#research-family');
    if (search && search.value !== query) search.value = query;
    if (select && select.value !== family) select.value = family;
    const cards = Array.from(modal.querySelectorAll<HTMLElement>('[data-research-kind]'));
    let count = 0;
    for (const card of cards) {
      card.hidden =
        (family !== 'all' && card.dataset.researchFamily !== family) ||
        !(card.dataset.researchName ?? '').toLowerCase().includes(query.trim().toLowerCase());
      if (!card.hidden) count++;
    }
    setText(
      modal.querySelector('[data-research-count]'),
      `Showing ${count} of ${cards.length} research entries`,
    );
    const empty = modal.querySelector<HTMLElement>('.research-empty');
    if (empty) empty.hidden = count !== 0;
    if (resetScroll) this.modalScrollBody()?.scrollTo(0, 0);
    panels.updateLabPages(modal);
  }
  private researchWalletSignature(limits = researchLimits(this.model)) {
    const { elixir, dark } = this.model.state;
    return `${elixir}/${dark}/${limits.elixir}/${limits.dark}/${limits.lab}`;
  }
  /** Passive resource changes update the displayed price state without remounting actions. */
  private updateResearchQuotes() {
    const limits = researchLimits(this.model);
    const key = this.researchWalletSignature(limits);
    if (key === this.researchWalletKey) return;
    this.researchWalletKey = key;
    for (const card of Array.from(this.modalEl.querySelectorAll<HTMLElement>('[data-research-kind]'))) {
      const start = card.querySelector<HTMLButtonElement>('[data-action^="research-start:"]');
      if (!start) continue;
      const q = researchQuote(this.model, card.dataset.researchKind as LabKind, limits);
      if (card.dataset.researchState !== q.state) card.dataset.researchState = q.state;
      if (start.disabled !== q.disabled) start.disabled = q.disabled;
      start.classList.toggle('stone', q.disabled || q.short);
      start.classList.toggle('green', !q.disabled && !q.short);
      if (start.title !== q.reason) start.title = q.reason;
      if (start.getAttribute('aria-description') !== q.reason)
        start.setAttribute('aria-description', q.reason);
      setText(card.querySelector('[data-research-reason]'), q.reason);
    }
  }
  private researchFinishStatus() {
    const m = this.model;
    const cost = m.state.research ? m.finishCost({ upgradeEnd: m.state.research.end }) : 0;
    const missing = Math.max(0, cost - m.state.gems);
    const reason = missing ? `Need ${n(missing)} more gems` : 'Finish research now';
    return { cost, missing, reason };
  }
  private researchItem(key: Parameters<GameModel['magicItemCount']>[0]) {
    return `<img src="/assets/magic-items-native/${key}.png" alt="${html(MAGIC_ITEMS[key].name)}"> ×${this.model.magicItemCount(key)}`;
  }
  private researchFinishActions(review = false) {
    const m = this.model;
    const finish = this.researchFinishStatus();
    const book = m.booksFor({ research: true })[0];
    return `${potionControl(m, 'laboratory')}${button('research-finish', `Finish ${gem} <span data-research-cost>${finish.cost}</span>`, `game-btn ${finish.missing ? 'stone' : 'green'}`, `${finish.missing ? 'disabled' : ''} title="${finish.reason}" aria-label="Finish research for ${n(finish.cost)} gems" aria-description="${finish.reason}"`)}<small data-research-finish-note>${finish.reason}</small>${book ? button('book-research', review ? this.researchItem(book) : `${icon('BookOpen', 17)} ${MAGIC_ITEMS[book].name} · ${m.magicItemCount(book)}`, 'game-btn blue') : ''}`;
  }
  private research() {
    const m = this.model,
      lab = m.laboratory,
      r = m.state.research;
    if (!lab && !r) {
      const building = m.state.buildings.find((b) => b.kind === 'laboratory' && b.constructing);
      const required = unlockTownHall('laboratory');
      const locked = m.townhallLevel < required;
      const title = building
        ? 'Laboratory under construction'
        : locked
          ? `Research unlocks at Town Hall ${required}`
          : 'Build a Laboratory';
      const detail = building?.upgradeEnd
        ? `Research opens when construction finishes in <b data-upgrade="${building.id}">${time((buildingFinishAt(m, building) - m.clock) / 1000)}</b>.`
        : locked
          ? 'Upgrade your Town Hall, then build a Laboratory to research troop upgrades.'
          : 'Find the Laboratory under Build → Army.';
      const action = building
        ? ''
        : locked
          ? button('progression', 'View Town Hall progression', 'game-btn blue')
          : this.facilityLink();
      return `<div class="modal-body confirm-body"><h2>${title}</h2><p>${detail}</p>${action}</div>`;
    }
    const limits = researchLimits(m);
    this.researchWalletKey = this.researchWalletSignature(limits);
    return panels.laboratoryCatalog(
      m,
      this.researchFilter.open,
      r ? this.researchFinishActions() : '',
      limits,
    );
  }
  private campaignMapObserver?: IntersectionObserver;
  private observeCampaignMaps() {
    this.campaignMapObserver?.disconnect();
    const list = this.modalEl.querySelector('.campaign-list');
    if (!list) return;
    const images = list.querySelectorAll<HTMLImageElement>(
      'img[data-campaign-map]:not([src]), img[data-route-src]:not([src])',
    );
    const load = (image: HTMLImageElement) => {
      if (image.dataset.routeSrc) image.src = image.dataset.routeSrc;
      else if (image.getClientRects().length)
        image.src = campaignMapSource(Number(image.dataset.campaignMap));
    };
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
  private scoutingBanner(view: NonNullable<ReturnType<typeof battleScoutView>>) {
    const mode = view.inspecting ? 'Inspect mode' : 'Scout the base';
    const detail = view.inspection?.message ?? '';
    return `<div class="prep-banner" data-inspecting="${view.inspecting}"><div class="scout-banner-copy"><b data-scout-heading>${mode}</b><small role="status">${html(view.status)}</small><small data-scout-defense ${detail ? '' : 'hidden'}>${html(detail)}</small></div>${button('scout-inspect', 'Inspect', 'inspect-action', `aria-pressed="${view.inspecting}" aria-description="Clear the selected army card to inspect defenses without deploying"`)}${playTutorialButton(this.model)}</div>`;
  }
  private patchBattleScout() {
    const top = this.hudEl.querySelector<HTMLElement>('.scouting-hud-top');
    if (!top) return;
    const view = battleScoutView(this.model, this.scene.scoutingArtNotice());
    if (!view) return;
    patchBattleReadout(top, this.model, view);
    top.dataset.scoutArt = view.artNotice ? 'waiting' : 'ready';
    const clock = top.querySelector('.battle-clock');
    for (const name of ['title', 'aria-description'])
      if (clock?.getAttribute(name) !== view.clockNote) clock?.setAttribute(name, view.clockNote);
    setText(
      top.querySelector('[data-scout-clock-note]'),
      view.artNotice && view.timed ? 'Countdown paused' : '',
    );
    const loading = top.querySelector<HTMLElement>('[data-guide-art]');
    if (loading) {
      setText(loading, view.artNotice ?? '');
      loading.hidden = !view.artNotice;
    }
    const banner = top.querySelector<HTMLElement>('.prep-banner');
    if (!banner) return;
    banner.dataset.inspecting = String(view.inspecting);
    setText(
      banner.querySelector('[data-scout-heading]'),
      view.inspecting ? 'Inspect mode' : 'Scout the base',
    );
    setText(banner.querySelector('[role="status"]'), view.status);
    const detail = banner.querySelector<HTMLElement>('[data-scout-defense]');
    if (detail) {
      setText(detail, view.inspection?.message ?? '');
      detail.hidden = !view.inspection;
      // The toast is also the polite live region. Keep the announcement,
      // but don't cover the selected building with a second copy of its range.
      if (view.inspection) {
        const notice = this.root.querySelector('#toast.show');
        if (notice?.textContent === view.inspection.message) notice.classList.remove('show');
      }
    }
    const button = banner.querySelector<HTMLElement>('[data-action="scout-inspect"]');
    if (button?.getAttribute('aria-pressed') !== String(view.inspecting))
      button?.setAttribute('aria-pressed', String(view.inspecting));
  }
  /** A Practice level's own army, as its scout page shows it. */
  private practiceArmy(drill: PracticeLevel, automaticGuide: boolean) {
    const heroes = drill.heroes
      .map(
        (hero) =>
          `<b>${html(HERO_SOURCE[hero.kind])}</b> level ${hero.level}${hero.wardenAir ? ' · Air mode' : ''}`,
      )
      .join(' · ');
    const cargo = drill.siegeCargo
      ?.map(({ kind, count, level }) => `${count} × ${html(TROOPS[kind].name)} · Level ${level}`)
      .join(' · ');
    return `<section class="scout-army-section"><h3>Army provided</h3><p class="campaign-scout-note">This Practice level provides its own troops, spells and heroes at these levels; your own army stays home.${drill.steps.length ? (automaticGuide ? ' The guide starts automatically until this lesson earns a star.' : ' You can replay with the guide again.') : ''}</p>${this.composition(drill.army, drill.spells, drill)}${cargo ? `<p><b>Siege cargo</b> · ${cargo}</p>` : ''}${heroes ? `<p class="preset-heroes">${icon('ShieldCheck', 14)} ${heroes}</p>` : ''}</section>`;
  }
  private scoutArmyKey(view: NonNullable<ReturnType<typeof scoutView>>) {
    return view.row.drill
      ? 'fixed'
      : JSON.stringify([
          this.model.state.army,
          this.model.state.spells,
          view.army,
          TROOP_ORDER.filter((k) => this.model.state.army[k]).map((k) => this.model.armyLevel(k)),
          SPELL_ORDER.filter((k) => this.model.state.spells[k]).map((k) => this.model.armySpellLevel(k)),
        ]);
  }
  private scoutHomeArmy(view: NonNullable<ReturnType<typeof scoutView>>) {
    const m = this.model,
      army = view.army;
    const levels = {
      troopLevels: Object.fromEntries(
        TROOP_ORDER.map((k) => [k, m.armyLevel(k)]),
      ) as PracticeLevel['troopLevels'],
      spellLevels: Object.fromEntries(
        SPELL_ORDER.map((k) => [k, m.armySpellLevel(k)]),
      ) as PracticeLevel['spellLevels'],
    };
    const heroes = army.heroes
      .map(
        (hero) =>
          `${html(HERO_SOURCE[hero.kind])} · Level ${hero.level}${hero.wardenAir ? ' · Air mode' : ''}`,
      )
      .join(' · ');
    return `<section class="scout-army-section"><h3>Your prepared army</h3><p>${m.armyReady ? 'Ready to deploy.' : 'Prepare troops, a siege machine or a ready hero before attacking.'}</p><dl class="scout-army-counts"><div><dt>Troop housing</dt><dd>${n(army.housing)} / ${n(army.capacity)}</dd></div><div><dt>Spell housing</dt><dd>${n(army.spellHousing)} / ${n(army.spellCapacity)}</dd></div><div><dt>Siege machines</dt><dd>${n(army.siege)}</dd></div><div><dt>Ready heroes</dt><dd>${n(army.heroes.length)}</dd></div></dl>${this.composition(m.state.army, m.state.spells, levels)}${heroes ? `<p class="preset-heroes">${icon('ShieldCheck', 14)} ${heroes}</p>` : ''}</section>`;
  }
  private scoutStatus(view: NonNullable<ReturnType<typeof scoutView>>) {
    if (view.state === 'pending') return 'This layout is not ready to attack.';
    if (view.state === 'locked') return view.row.gate.reason;
    if (view.state === 'battle') return 'Return to your village before attacking.';
    if (view.state === 'prepare') return 'Open village · prepare your army first.';
    return view.row.drill ? 'Available · army provided' : 'Available · army ready';
  }
  private scoutLootNote(view: NonNullable<ReturnType<typeof scoutView>>) {
    if (!view.row.hasLoot)
      return view.row.originallyHadLoot
        ? 'Loot depleted; stars can still be earned.'
        : 'This stage has no loot reward.';
    return view.overflow
      ? 'Some remaining loot exceeds current storage room. If taken, excess is lost. Actual loot earned depends on the attack.'
      : 'All remaining loot fits in current storages. Actual loot earned depends on the attack.';
  }
  private scoutLootTable(view: NonNullable<ReturnType<typeof scoutView>>) {
    return `<section class="scout-loot-section"><h3>Loot and storage</h3><p class="campaign-scout-note">Maximum amounts based on available loot and current room; storage room is captured when the attack starts.</p><table class="scout-loot-table"><thead><tr><th scope="col">Resource</th><th scope="col">Remaining</th><th scope="col">Storage room</th><th scope="col">Max fits</th><th scope="col">Excess</th></tr></thead><tbody>${view.rewards.map((row) => `<tr data-scout-reward="${row.kind}"><th scope="row">${resource(row.kind)} ${html(GEM_TEXTS[row.kind])}</th><td data-scout-remaining>${n(row.remaining)}</td><td><b data-scout-room>${n(row.room)}</b><small data-scout-held>${n(row.held)} / ${n(row.capacity)} held</small></td><td data-scout-fits>${n(row.fits)}</td><td data-scout-excess>${n(row.excess)}</td></tr>`).join('')}</tbody></table><p class="campaign-scout-note" data-scout-loot-note>${html(this.scoutLootNote(view))}</p></section>`;
  }
  private campaignScout() {
    const i = this.scoutedStage,
      view = scoutView(this.model, i);
    const back = this.scoutLogReturn
      ? button('scout-back-log', 'Back to battle log', 'game-btn stone')
      : button('campaign', 'Back to campaign', 'game-btn stone');
    if (!view)
      return `<div class="campaign-scout"><div class="modal-body campaign-scout-content" data-scout-state="unavailable"><p>No village selected. Return to the list to choose one.</p></div><footer class="modal-footer campaign-scout-actions">${back}</footer></div>`;
    const { row, defenses } = view,
      v = row.stage,
      drill = row.drill;
    const mode = drill
      ? 'Provided-army Practice'
      : row.family === 'forged'
        ? 'Fan-made raid'
        : 'Single-player raid';
    const primary =
      view.state === 'prepare'
        ? button(`scout-prepare:${i}`, 'Prepare army', 'game-btn blue', 'data-scout-primary')
        : button(
            `attack:${i}`,
            view.state === 'locked'
              ? 'Locked'
              : view.state === 'pending'
                ? 'Coming soon'
                : `Attack ${icon('ArrowRight', 17)}`,
            `game-btn ${view.canAttack ? 'orange' : 'stone'}`,
            `data-scout-primary ${view.canAttack ? '' : 'disabled'} aria-description="${html(this.scoutStatus(view))}"`,
          );
    const manage = view.canPrepare && this.model.armyReady
      ? button(`scout-prepare:${i}`, 'Manage army', 'game-btn blue', 'aria-description="Change your army without losing this village preview"')
      : '';
    const guided = view.canGuide
      ? button(
          `attack-guided:${i}`,
          `${icon('Info', 17)} Guided attack`,
          'game-btn blue',
          'aria-description="Replay this Practice lesson with its guide"',
        )
      : '';
    return `<div class="campaign-scout"><div class="modal-body campaign-scout-content" data-scout-state="${view.state}" data-scout-score="${row.score}" data-scout-army="${html(this.scoutArmyKey(view))}"><div class="scout-map-wrap">${row.gate.pending ? '<div class="scout-map-unavailable">Layout preview not available</div>' : scoutMap(i, html(v.name), hudAsset)}</div><div class="campaign-scout-info"><div class="scout-heading"><span class="eyebrow">STAGE ${v.stage} · ${html(mode)}${v.recommendedTownHall ? ` · SUGGESTED TOWN HALL ${v.recommendedTownHall}` : ''}</span><h2>${html(v.name)}</h2><div class="scout-status-row">${campaignStars(row.score)}<small data-scout-status>${html(this.scoutStatus(view))}</small></div><p class="campaign-loot scout-loot-summary" aria-label="Remaining loot">${view.rewards.map((r) => `<span>${resource(r.kind)} <b data-scout-loot="${r.kind}">${n(r.remaining)}</b></span>`).join('')}</p></div><section class="scout-defenses-section"><h3>Defenses on show</h3>${row.gate.pending ? '<p>Defense details are not available for this layout.</p>' : defenses.length ? `<ul class="campaign-scout-defenses">${defenses.map((d, group) => `<li><button data-action="scout-highlight:${group}" aria-pressed="false" aria-label="Locate ${d.count} × ${html(d.name)}"><span data-scout-defense-heading><b>${d.count}×</b> ${html(d.name)}</span><small>${d.levels.map((l) => `Level ${l.level}${d.levels.length > 1 ? ` (${l.count})` : ''}`).join(' · ')}</small>${d.modes.length ? `<small>${d.modes.map((m) => `${html(m.mode)}${d.modes.length > 1 ? ` (${m.count})` : ''}`).join(' · ')}</small>` : ''}</button></li>`).join('')}</ul>` : '<p>No defenses in sight.</p>'}<p class="campaign-scout-note">Traps and hidden defenses are not shown until they trigger.</p>${scoutDefenders(view)}</section>${this.scoutLootTable(view)}${drill ? this.practiceArmy(drill, view.automaticGuide) : this.scoutHomeArmy(view)}<p class="campaign-scout-note scout-rules">No time limit · no trophy changes · loot does not replenish${drill ? ' · provided army stays separate from your village' : ''}.</p></div></div><footer class="modal-footer confirm-actions campaign-scout-actions">${back}${manage}${guided}${primary}</footer></div>`;
  }
  private patchScout() {
    const body = this.modalEl.querySelector<HTMLElement>('.campaign-scout-content');
    if (!body) return;
    const view = scoutView(this.model, this.scoutedStage);
    if (!view) return;
    // A structural readiness/roster change gets a fresh footer action; do not mutate the intent
    // of a button already pressed. The action handler independently rechecks the actual stage.
    if (
      body.dataset.scoutState !== view.state ||
      body.dataset.scoutScore !== String(view.row.score) ||
      body.dataset.scoutArmy !== this.scoutArmyKey(view)
    ) {
      if (!this.pressedActions.size) this.render();
      return;
    }
    for (const row of view.rewards) {
      setText(body.querySelector(`[data-scout-loot="${row.kind}"]`), n(row.remaining));
      const el = body.querySelector(`[data-scout-reward="${row.kind}"]`);
      if (!el) continue;
      setText(el.querySelector('[data-scout-remaining]'), n(row.remaining));
      setText(el.querySelector('[data-scout-room]'), n(row.room));
      setText(el.querySelector('[data-scout-held]'), `${n(row.held)} / ${n(row.capacity)} held`);
      setText(el.querySelector('[data-scout-fits]'), n(row.fits));
      setText(el.querySelector('[data-scout-excess]'), n(row.excess));
    }
    setText(body.querySelector('[data-scout-loot-note]'), this.scoutLootNote(view));
  }
  private practiceCargo: SiegeCargoEntry[] = [];
  private get cargoFromOverview() {
    return this.menuPath.drawer?.panel === 'army' && this.menuPath.launcher?.action === 'army-cargo';
  }
  private cargoLogReturn?: BattleLogReturn;
  private cargoRecipeReturn?: PanelReturn;
  private returnFromPracticeCargo() {
    if (this.cargoFromOverview) return this.closePanel();
    const previous = this.cargoLogReturn;
    const recipe = this.cargoRecipeReturn;
    this.cargoLogReturn = undefined;
    this.cargoRecipeReturn = undefined;
    this.practiceCargo = [];
    if (recipe) {
      this.restorePanel(recipe);
      return;
    }
    if (previous) {
      this.returnToBattleLog(previous);
      return;
    }
    this.show('campaign');
    (
      this.modalEl.querySelector<HTMLElement>('[data-action="practice-cargo"]:enabled') ??
      this.modalEl.querySelector<HTMLElement>('[data-action="campaign-army"]:enabled')
    )?.focus({ preventScroll: true });
  }
  private cargoCastleLabel(view: ReturnType<typeof practiceCargoView>) {
    return view.castleLevel
      ? `Clan Castle · Level ${view.castleLevel}`
      : 'Clan Castle not available';
  }
  private cargoSiegeLabel(view: ReturnType<typeof practiceCargoView>) {
    return view.sieges.length
      ? `Prepared siege: ${view.sieges.map((s) => `${s.count} × ${s.name} (Level ${s.level})`).join(' · ')}`
      : 'No Siege Machine prepared';
  }
  private cargoRoomLabel(view: ReturnType<typeof practiceCargoView>) {
    return `${n(view.troopCount)} ${view.troopCount === 1 ? 'troop' : 'troops'} · ${view.over ? `${n(view.over)} over capacity` : `${n(view.free)} housing free`}`;
  }
  private cargoRowNote(
    view: ReturnType<typeof practiceCargoView>,
    row: ReturnType<typeof practiceCargoView>['rows'][number],
  ) {
    return row.lockReason || (!view.issue ? row.addReason : '');
  }
  private practiceCargoPanel() {
    const view = practiceCargoView(this.model, this.practiceCargo);
    const attrs = (enabled: boolean, reason: string) =>
      `${enabled ? '' : 'disabled'} aria-description="${html(reason)}" title="${html(reason)}"`;
    const rows = view.rows.map((row) => {
      const note = this.cargoRowNote(view, row);
      return `<li data-cargo-row="${row.kind}" data-cargo-selected="${row.count > 0}" data-cargo-available="${row.available}"><img src="${hudAsset(row.kind)}" alt="" width="40" height="40"><span class="cargo-troop-copy"><b>${html(row.name)}</b><small data-cargo-level>Level ${row.level} · ${row.space} housing each</small><small data-cargo-note ${note ? '' : 'hidden'}>${html(note)}</small></span>${button(`practice-cargo-remove:${row.kind}`, '−', 'game-btn stone', `aria-label="Remove ${html(row.name)}" ${attrs(row.canRemove, row.canRemove ? `Remove one ${row.name} from cargo` : 'None selected')}`)}<output aria-label="${html(row.name)} in cargo" data-cargo-count>${row.count}</output>${button(`practice-cargo-add:${row.kind}`, '+', 'game-btn green', `aria-label="Add ${html(row.name)}" ${attrs(row.canAdd, row.addReason || `Add one ${row.name} · ${row.space} housing`)}`)}</li>`;
    });
    return `<section class="practice-cargo-summary" data-capacity-state="${view.capacityState}"><div class="cargo-summary-main"><div><p role="status" class="practice-cargo-capacity">${view.housing} / ${view.capacity} troop housing</p><small data-cargo-room>${html(this.cargoRoomLabel(view))}</small></div>${button('practice-cargo-clear', `${icon('RotateCcw', 16)} Clear cargo`, 'game-btn stone', attrs(view.canClear, view.canClear ? 'Empty this practice cargo only' : 'Cargo is empty'))}</div><div class="cargo-meter" role="progressbar" aria-label="Cargo housing" aria-valuemin="0" aria-valuemax="${Math.max(1, view.capacity)}" aria-valuenow="${Math.min(view.capacity, view.housing)}" aria-valuetext="${view.housing} of ${view.capacity} troop housing"><i style="width:${view.percent}%"></i></div><small class="cargo-status" data-cargo-status role="status">${html(view.status)}</small></section><div class="modal-body practice-cargo-body"><section class="cargo-context"><small data-cargo-castle>${html(this.cargoCastleLabel(view))}</small><p data-cargo-sieges>${html(this.cargoSiegeLabel(view))}</p><p class="cargo-note">One prepared siege carries these troops. End it or let it fall to release them. Practice against your village without spending your army or resources.</p></section><ul class="practice-cargo-rows" data-cargo-keys="${view.rows.map((row) => row.kind).join(',')}">${rows.join('')}</ul>${rows.length ? '' : '<p class="cargo-empty">No regular troops are available. Complete a Barracks or Dark Barracks to unlock troops.</p>'}</div><footer class="modal-footer practice-cargo-footer">${button('practice-cargo-back', 'Back', 'game-btn stone', this.cargoFromOverview ? 'aria-description="Discard this draft and return to Army Overview"' : this.cargoRecipeReturn ? 'aria-description="Discard this draft and return to Saved Recipes"' : this.cargoLogReturn ? 'aria-description="Discard this draft and return to Battle Log"' : 'aria-description="Discard this draft and return to Campaign"')}${button('practice-cargo-start', 'Start practice', 'game-btn green', attrs(view.canStart, view.status))}</footer>`;
  }
  /** Patch the mounted controls so repeated selection does not recreate the troop list. */
  private patchPracticeCargo(): boolean {
    const panel = this.modalEl.querySelector<HTMLElement>('[data-panel="practice-cargo"]');
    if (!panel) return false;
    const view = practiceCargoView(this.model, this.practiceCargo);
    const list = panel.querySelector<HTMLElement>('.practice-cargo-rows');
    if (!list || list.dataset.cargoKeys !== view.rows.map((row) => row.kind).join(','))
      return false;
    const focus = document.activeElement as HTMLElement | null;
    const attr = (el: Element | null, name: string, value: string) => {
      if (el && el.getAttribute(name) !== value) el.setAttribute(name, value);
    };
    const control = (el: HTMLButtonElement | null, enabled: boolean, reason: string) => {
      if (!el) return;
      if (el.disabled === enabled) el.disabled = !enabled;
      attr(el, 'aria-description', reason);
      attr(el, 'title', reason);
    };
    const get = (action: string) =>
      panel.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
    setText(
      panel.querySelector('.practice-cargo-capacity'),
      `${view.housing} / ${view.capacity} troop housing`,
    );
    setText(panel.querySelector('[data-cargo-room]'), this.cargoRoomLabel(view));
    setText(panel.querySelector('[data-cargo-status]'), view.status);
    setText(panel.querySelector('[data-cargo-castle]'), this.cargoCastleLabel(view));
    setText(panel.querySelector('[data-cargo-sieges]'), this.cargoSiegeLabel(view));
    attr(panel.querySelector('.practice-cargo-summary'), 'data-capacity-state', view.capacityState);
    const meter = panel.querySelector('.cargo-meter');
    attr(meter, 'aria-valuemax', String(Math.max(1, view.capacity)));
    attr(meter, 'aria-valuenow', String(Math.min(view.capacity, view.housing)));
    attr(meter, 'aria-valuetext', `${view.housing} of ${view.capacity} troop housing`);
    const fill = meter?.querySelector<HTMLElement>('i');
    if (fill && fill.style.width !== `${view.percent}%`) fill.style.width = `${view.percent}%`;
    control(
      get('practice-cargo-clear'),
      view.canClear,
      view.canClear ? 'Empty this practice cargo only' : 'Cargo is empty',
    );
    control(get('practice-cargo-start'), view.canStart, view.status);
    for (const row of view.rows) {
      const el = list.querySelector<HTMLElement>(`[data-cargo-row="${row.kind}"]`);
      if (!el) continue;
      attr(el, 'data-cargo-selected', String(row.count > 0));
      attr(el, 'data-cargo-available', String(row.available));
      setText(
        el.querySelector('[data-cargo-level]'),
        `Level ${row.level} · ${row.space} housing each`,
      );
      setText(el.querySelector('[data-cargo-count]'), String(row.count));
      const note = el.querySelector<HTMLElement>('[data-cargo-note]');
      const reason = this.cargoRowNote(view, row);
      setText(note, reason);
      if (note && note.hidden === !!reason) note.hidden = !reason;
      control(
        get(`practice-cargo-remove:${row.kind}`),
        row.canRemove,
        row.canRemove ? `Remove one ${row.name} from cargo` : 'None selected',
      );
      control(
        get(`practice-cargo-add:${row.kind}`),
        row.canAdd,
        row.addReason || `Add one ${row.name} · ${row.space} housing`,
      );
    }
    if (focus?.matches('button:disabled') && panel.contains(focus)) {
      const row = focus.closest('[data-cargo-row]');
      (
        row?.querySelector<HTMLElement>('button:enabled') ??
        panel.querySelector<HTMLElement>('[data-action="practice-cargo-back"]')
      )?.focus({ preventScroll: true });
    }
    return true;
  }
  /** Campaign list filter and position; kept between visits. */
  private guidePage = 0;
  private readonly campaignPanel = new CampaignPanel();
  private campaignFilter: CampaignFilter = 'all';
  private settingsControlRows() {
    return settingsRows(this.model, { vibration: typeof navigator.vibrate === 'function', fullscreen: this.fullscreen.available, fullscreenActive: this.fullscreen.active, fullscreenPending: this.fullscreenPending });
  }
  private settingsInputCurrent(input: HTMLInputElement) {
    const panel = input.id === 'deployment-size' ? 'deployment-size' : 'settings';
    return this.panel === panel && !this.model.battle && this.settingsRenderedState === this.model.state && input === this.modalEl.querySelector(`#${input.id}`);
  }
  private settings() {
    const replaced = replacedVillage();
    this.settingsRenderedState = this.model.state;
    this.settingsRollbackAt = replaced?.at;
    return settingsWindow(this.settingsControlRows(), {
      nameControl: panels.nameSetting(this.model),
      save: settingsSaveStatus(this.saveOk),
      offline: offlineStatus(),
      replaced,
      installHint: !this.fullscreen.available && safariTab(),
    });
  }
  private bonusReview: StarBonusReview | null = null;
  private bonusReceipt?: StarBonusReview;
  private bonusChanged = false;
  private achievementReceipt?: AchievementReceipt;
  /** The Star Bonus line names both independent requirements, even when both are missing. */
  private starBonusStatus(view = starBonusProgress(this.model)) {
    if (view.state === 'locked') return bonusLocked;
    if (view.state === 'battle') return 'Return to your village to collect';
    const parts: string[] = [];
    if (view.missing) parts.push(`${view.missing} more ${view.missing === 1 ? 'star' : 'stars'}`);
    if (view.waiting)
      parts.push(`${view.missing ? 'Cooldown ends in' : 'Ready in'} ${time(view.waiting / 1000)}`);
    if (!parts.length) parts.push('Ready to collect');
    if (view.stacked) parts.push('Next bonus stacked');
    return parts.join(' · ');
  }
  private starBonusNote(view: ReturnType<typeof starBonusView>) {
    if (view.hasLoss)
      return `Some rewards do not fit and will be lost. Collection uses ${STAR_BONUS_STARS} stars, even if nothing fits.`;
    return 'All rewards fit.';
  }
  private starBonusReceipt() {
    const receipt = this.bonusReceipt;
    if (!receipt) return '';
    const rows = [...TREASURY_RESOURCES, ...ORE_KEYS].filter((k) => receipt.deposit.reward[k] > 0);
    return `<section class="star-bonus-receipt"><h3 id="star-bonus-receipt" tabindex="-1">Star Bonus collected</h3><p>${STAR_BONUS_STARS} stars used · ${bonusReceiptSummary(receipt.deposit)}</p><dl>${rows.map((k) => `<div data-bonus-receipt="${k}"><dt>${ORE_KEYS.includes(k as (typeof ORE_KEYS)[number]) ? ORES[k as (typeof ORE_KEYS)[number]].name : TREASURY_NAMES[k as keyof Treasury]}</dt><dd><strong data-bonus-received>${n(receipt.deposit.taken[k])}</strong> received${receipt.deposit.lost[k] ? ` · <span data-bonus-discarded>${n(receipt.deposit.lost[k])}</span> lost` : ''}</dd></div>`).join('')}</dl>${snackReceipt(this.model.claimedSnacks)}</section>`;
  }
  private starBonusCard() {
    if (!this.model.starBonusUnlocked) {
      this.bonusReview = null;
      this.bonusChanged = false;
      return lockedStarBonus(this.model);
    }
    const view = starBonusView(this.model);
    this.bonusReview = view.review;
    return `<section class="star-bonus${view.boostLeft ? ' boosted' : ''}" data-bonus-state="${view.state}"><div class="bonus-cycle"><header id="profile-bonus-heading" class="star-bonus-head" tabindex="-1"><h2>Star Bonus</h2>${bonusOverviewButton()}</header>${this.bonusChanged ? '<p class="bonus-changed" role="alert">Reward changed. Check the new amounts before collecting.</p>' : ''}<div class="star-bonus-progress" role="progressbar" aria-label="Banked stars toward Star Bonus" aria-valuemin="0" aria-valuemax="${STAR_BONUS_STARS}" aria-valuenow="${view.shown}">${bonusStars(view.shown, !!this.model.starBonus.smallClaimed)}<b data-star-bonus-status>${view.shown}/${STAR_BONUS_STARS} stars · ${html(this.starBonusStatus(view))}</b></div><p class="star-bonus-note" data-bonus-carried ${view.carried ? '' : 'hidden'}>${n(view.carried)} extra ${view.carried === 1 ? 'star' : 'stars'} carried forward.</p><p class="star-bonus-note boosted" data-bonus-boost ${view.boostLeft ? '' : 'hidden'}>${icon('Zap', 14)} ${TOWN_HALL_BOOST_MULTIPLIER}× Town Hall boost · <b data-bonus-boost-time>${time(view.boostLeft)}</b> left</p><p class="star-bonus-note">Resources go to the Treasury. Ore goes to the Blacksmith.</p></div><div class="bonus-quote"><table class="star-bonus-reward"><caption>Next reward at Town Hall <span data-bonus-level-label>${this.model.townhallLevel}</span></caption><thead><tr><th scope="col">Type</th><th scope="col">Reward</th><th scope="col">Fits</th><th scope="col">Lost</th></tr></thead><tbody>${view.rows.map((row) => `<tr data-bonus-resource="${row.kind}" ${row.reward ? '' : 'hidden'}><th scope="row">${row.ore ? oreImage(row.kind as (typeof ORE_KEYS)[number]) : resource(row.kind)} <span>${html(row.name)}</span></th><td data-star-bonus-reward>${n(row.reward)}</td><td data-star-bonus-fits>${n(row.fits)}</td><td data-star-bonus-lost ${row.lost ? 'class="loss"' : ''}>${n(row.lost)}</td></tr>`).join('')}</tbody></table></div><div class="bonus-claim"><p class="star-bonus-note" data-bonus-note>${html(this.starBonusNote(view))}</p><div class="star-bonus-actions">${button('star-bonus', 'Collect', `game-btn ${view.canCollect ? 'green' : 'stone'}`, `${view.canCollect ? '' : 'disabled'} aria-label="Collect Star Bonus" aria-description="${html(this.starBonusStatus(view))}"`)}${button('bonus-treasury', 'View Treasury', 'game-btn blue', 'data-bonus-treasury')}</div></div>${this.starBonusReceipt()}</section>`;
  }
  private patchStarBonus() {
    const card = this.modalEl.querySelector<HTMLElement>('.star-bonus[data-bonus-state]');
    if (!card) return;
    const locked = card.dataset.bonusState === 'locked';
    const needsRebuild = !this.model.starBonusUnlocked;
    if (locked !== needsRebuild) return this.scheduleRender();
    if (locked) return;
    const view = starBonusView(this.model);
    this.bonusReview = view.review;
    if (card.dataset.bonusState !== view.state) card.dataset.bonusState = view.state;
    setText(card.querySelector('[data-bonus-level-label]'), String(this.model.townhallLevel));
    card.classList.toggle('boosted', !!view.boostLeft);
    updateBonusStars(card, view.shown, !!this.model.starBonus.smallClaimed);
    const status = this.starBonusStatus(view);
    setText(
      card.querySelector('[data-star-bonus-status]'),
      `${view.shown}/${STAR_BONUS_STARS} stars · ${status}`,
    );
    const carried = card.querySelector<HTMLElement>('[data-bonus-carried]');
    if (carried) {
      carried.toggleAttribute('hidden', !view.carried);
      setText(
        carried,
        `${n(view.carried)} extra ${view.carried === 1 ? 'star' : 'stars'} carried forward.`,
      );
    }
    card.querySelector('[data-bonus-boost]')?.toggleAttribute('hidden', !view.boostLeft);
    setText(card.querySelector('[data-bonus-boost-time]'), time(view.boostLeft));
    setText(card.querySelector('[data-bonus-note]'), this.starBonusNote(view));
    for (const row of view.rows) {
      const el = card.querySelector<HTMLElement>(`[data-bonus-resource="${row.kind}"]`);
      if (!el) continue;
      el.toggleAttribute('hidden', !row.reward);
      setText(el.querySelector('[data-star-bonus-reward]'), n(row.reward));
      setText(el.querySelector('[data-star-bonus-fits]'), n(row.fits));
      const lost = el.querySelector('[data-star-bonus-lost]');
      lost?.classList.toggle('loss', row.lost > 0);
      setText(lost, n(row.lost));
    }
    const collect = card.querySelector<HTMLButtonElement>('[data-action="star-bonus"]');
    if (collect) {
      const focused = document.activeElement === collect;
      if (collect.disabled === view.canCollect) collect.disabled = !view.canCollect;
      collect.classList.toggle('green', view.canCollect);
      collect.classList.toggle('stone', !view.canCollect);
      if (collect.getAttribute('aria-description') !== status) collect.setAttribute('aria-description', status);
      if (focused && collect.disabled)
        card.querySelector<HTMLElement>('.star-bonus-head')?.focus({ preventScroll: true });
    }
  }
  private starterTrackOffset = 0;
  private starterCurrent?: () => boolean;
  private starterTab: StarterTab = 'rewards';
  private starterReceipt?: StarterGrant;
  private starterView?: ReturnType<typeof starterPassView>;
  private starterRewardJump = 0;
  private starterGroupJump = 2;
  private focusStarterTier(index: number) {
    if (!Number.isInteger(index) || index < 0 || index >= STARTER_TIERS.length) return;
    this.starterRewardJump = index;
    focusStarterReward(this.modalEl, index);
  }
  private focusStarterGroup(th: number) {
    const heading = this.modalEl.querySelector<HTMLElement>(`[data-starter-group="${th}"]`);
    if (!heading) return;
    this.starterGroupJump = th;
    heading.scrollIntoView({ block: 'start' });
    heading.focus({ preventScroll: true });
  }
  private starterPass() {
    const view = starterPassView(this.model);
    this.starterView = view;
    this.starterCurrent = watchStarterPass(this.model);
    return starterPassBody(view, {
      finalGrants: view.state === 'ended' ? this.model.starterFinalGrants : null,
      receipt: this.starterReceipt,
      tab: this.starterTab,
      hint: this.model.state.starterHint === 'rewards',
      selectedTier: this.starterRewardJump,
      selectedGroup: this.starterGroupJump,
    });
  }
  private patchStarter() {
    if (this.starterCurrent?.()) return;
    const body = this.modalEl.querySelector<HTMLElement>('.starter-body');
    if (!body) return;
    const view = starterPassView(this.model);
    const previous = this.starterView;
    if (!previous || previous.state !== view.state || previous.revealed !== view.revealed) {
      if (!this.pressedActions.size) this.render();
      return;
    }
    patchStarterPass(body, previous, view);
    this.starterView = view;
    this.starterCurrent = watchStarterPass(this.model);
  }
  private achievements() {
    return panels.playerProfile(
      this.model,
      hudAsset('townhall', this.model.townhallLevel),
      starterProfileCard(this.model) + this.starBonusCard(),
      this.achievementReceipt,
    );
  }
  private help() {
    const m = this.model;
    const description = (rows: readonly (readonly [string,string])[]) => `<dl class="guide-controls-list">${rows.map(([label,detail]) => `<div><dt>${html(label)}</dt><dd>${html(detail)}</dd></div>`).join('')}</dl>`;
    const heading = (key: string, label: string) => `<h2 id="help-${key}" tabindex="-1">${html(label)}</h2>`;
    return `<div class="modal-body help-body"><section class="guide-hero"><img src="${asset('swordsman')}" alt=""><div><span class="guide-kicker">YOUR VILLAGE · TOWN HALL ${m.townhallLevel}</span><h2>Village field guide</h2><p>From the first building to your next raid. Choose a topic for controls, battle rules and saving progress.</p></div></section><nav class="guide-nav" aria-label="Guide topics">${panels.GUIDE_TOPICS.map(topic => button(`help-jump:${topic.key}`,html(topic.label),'game-btn stone',`aria-controls="help-${topic.key}"`)).join('')}</nav><section class="guide-section">${heading('village','1 · Develop your village')}<div class="guide-village-list">${panels.GUIDE_VILLAGE.map(({title,detail}) => `<article><h3>${html(title)}</h3><p>${html(detail)}</p></article>`).join('')}</div></section><section class="guide-section">${heading('battle','2 · Choose a battle mode')}<p class="guide-section-intro">Tap Battle to choose a mode or review your battle log.</p><div class="guide-modes">${panels.guideBattleModes(m).map(mode => `<article data-guide-mode="${mode.key}"><div class="guide-mode-heading"><h3>${html(mode.title)}</h3><span>${html(mode.badge)}</span></div><p>${html(mode.detail)}</p><small>${html(mode.state)}</small></article>`).join('')}</div><p class="guide-tip">Tip: inspect troop and defense details for targets, ranges and abilities. Air troops cross walls; use air-targeting defenses and test your layout in Practice.</p></section><section class="guide-section">${heading('controls','3 · Controls')}<h3>Touch and mouse</h3>${description(panels.GUIDE_TOUCH)}<h3>Keyboard shortcuts</h3>${description(panels.GUIDE_KEYS)}</section><section class="guide-section">${heading('progress','4 · Save and review')}<article class="guide-progress"><h3>Battle Log</h3><p>Review recent attacks, loot and trophies. Watch available recordings without changing your village, and export or open replay files.</p><h3>Settings and backups</h3><p>Adjust audio, motion and display options. Progress saves in this browser. Export a backup to keep your village or move it to another device; importing replaces the current village only after review.</p><h3>Offline play</h3><p>Settings reports offline readiness. Art for a village you have not visited may need a connection.</p></article></section></div><footer class="modal-footer guide-footer">${button('tutorial',`${icon('ArrowLeft',18)} Return to village`,'game-btn green start-btn')}</footer>`;
  }
  private nextGoblinScout() {
    return nextResultScout(this.model);
  }
  /** Looks up every element updateLive() patches, once per rebuilt region. */
  private collectLiveRefs(): LiveRefs {
    const all = <T extends HTMLElement = HTMLElement>(selector: string, scope = this.root) =>
      Array.from(scope.querySelectorAll<T>(selector));
    const one = <T extends HTMLElement = HTMLElement>(selector: string, scope = this.hudEl) =>
      scope.querySelector<T>(selector);
    const battleElement = (selector: string) => (this.model.battle ? one(selector) : null);
    const tray = battleElement('#deployment-cards');
    return {
      buildingListRows: (this.panel === 'buildings'
        ? all<HTMLButtonElement>('[data-building-list-id]', this.modalEl)
        : []
      ).map((button) => ({
        button,
        status: button.querySelector<HTMLElement>('[data-building-list-status]')!,
      })),
      hutTimers:
        this.contextCard?.dataset.buildingKind === 'helperhut'
          ? all('[data-hut-end]', this.contextCard).map((el) => ({
              el,
              end: Number(el.dataset.hutEnd),
              seconds: -1,
            }))
          : undefined,
      helperHut: this.panel === 'helpers' ? helperHutRefs(this.modalEl) : undefined,
      journey:
        this.panel === 'journey'
          ? {
              timer: one('[data-journey-quest]', this.modalEl),
              notes: all('[data-journey-preview]', this.modalEl),
            }
          : undefined,
      heroTimers:
        this.panel === 'builders' || this.panel === 'heroes'
          ? all('[data-hero-timer]', this.modalEl)
          : [],
      heroGems: this.panel === 'heroes' ? all('[data-hero-gems]', this.modalEl) : [],
      petGems: this.panel === 'pets' ? all('[data-pet-gems]', this.modalEl) : [],
      heroCards: all<HTMLButtonElement>('.deploy-tray .hero-card', this.hudEl),
      tray,
      trayButtons: tray
        ? Array.from(
            tray.querySelectorAll<HTMLButtonElement>(
              '[data-action^="troop:"],[data-action^="squad:"],[data-action^="spell:"],[data-action="siege-end"]',
            ),
            (el) => ({ el, action: el.dataset.action! }),
          )
        : [],
      deployLabel: battleElement('.deploy-label'),
      resources: all('[data-resource]'),
      collectButton: one('.collect-btn'),
      storageMeters: all('[data-storage-meter]', this.hudEl).map(storageMeter),
      bonusCounter: one('.battle-bonus-counter'),
      obstacleTimes: all('[data-obstacle-time]', this.contextEl),
      upgrades: all('[data-upgrade]'),
      finishes: all('[data-finish]'),
      researchTimers: all('[data-research], [data-lab-countdown]', this.modalEl),
      researchCost: one('[data-research-cost]', this.modalEl),
      boostTimers: all('[data-boost-end]'),
      armyCounts: all('[data-army-count]', this.drawerEl).map((el) => {
        const [type, kind] = el.dataset.armyCount!.split(':');
        const tile = el.closest<HTMLElement>('.army-tile')!;
        return { el, type, kind, tile, fill: tile.querySelector<HTMLButtonElement>('[data-army-fill]')! };
      }),
      armyCapacityButtons: all('[data-army-capacity]', this.drawerEl),
      siegeReserve: one('[data-siege-reserve]', this.drawerEl),
      contextJob: one<HTMLProgressElement>('[data-context-job]', this.contextEl),
      contextCollect: one<HTMLButtonElement>('[data-context-collect]', this.contextEl),
      attackFooter: this.panel === 'campaign' ? one('.attack-footer', this.modalEl) : null,
      battleTimer: battleElement('#battle-timer'),
      battlePhase: battleElement('.battle-clock > span'),
      battlePrepFill: battleElement('#battle-prep-fill'),
      destructionValue: battleElement('#destruction-value'),
      destructionFill: battleElement('#destruction-fill'),
      battleExit: battleElement('#battle-exit[data-action="surrender"] span'),
      battleStars: battleElement('#battle-stars'),
    };
  }
  private updateLive() {
    const m = this.model;
    this.audio.musicScene(musicScene(m.battle));
    let refs = (this.liveRefs ??= this.collectLiveRefs());
    if (this.panel === 'progression' && this.updateProgressionOverview())
      refs = this.liveRefs = this.collectLiveRefs();
    if (this.panel === 'research-queue' && this.updateResearchQueue())
      refs = this.liveRefs = this.collectLiveRefs();
    if (this.panel === 'builders' && this.updateBuilderMenu())
      refs = this.liveRefs = this.collectLiveRefs();
    if (this.panel === 'stop-upgrade' && this.pendingStop)
      updateStopUpgrade(this.modalEl, m, this.pendingStop);
    if (this.panel === 'collector-boost' && this.collectorBoost)
      updateCollectorBoost(this.modalEl, m, this.collectorBoost);
    if (this.panel === 'helper-review' && this.helperPrompt)
      panels.updateHelperDialog(this.modalEl, m, this.helperPrompt.review);
    if (this.panel === 'work-potion' && this.potion)
      updatePotionDialog(this.modalEl, m, this.potion.review);
    if (this.panel === 'guardians')
      setText(this.modalEl.querySelector('[data-guardian-end]'), remainingTraining(m));
    if (this.panel === 'speedup') this.updateSpeedup();
    if (this.panel === 'building-upgrade') this.updateUpgradeFooter();
    if (this.panel === 'info') {
      const b = m.state.buildings.find((v) => v.id === m.selected);
      if (b) updateCollectorDetails(this.modalEl, m, b);
      else updateBannerInfo(this.modalEl, m);
      const content = this.modalEl.querySelector<HTMLElement>('.info-action-content');
      if (b && content && !b.upgradeEnd) {
        const markup = this.buildingDetailsAction(b);
        if (markup !== this.infoActionMarkup) {
          const focused = content.contains(document.activeElement);
          const mark = focused ? focusMark(document.activeElement) : null;
          content.innerHTML = markup;
          this.infoActionMarkup = markup;
          restoreFocusMark(mark);
          if (focused && !content.contains(document.activeElement))
            this.modalEl
              .querySelector<HTMLElement>('[data-action="close"]')
              ?.focus({ preventScroll: true });
          refs = this.liveRefs = this.collectLiveRefs();
        }
      } else if (b?.upgradeEnd && content) {
        const short = m.state.gems < m.finishCost(b);
        const progress = content.querySelector<HTMLProgressElement>('[data-info-job]');
        if (progress && progress.value !== this.contextJobProgress(b))
          progress.value = this.contextJobProgress(b);
        setText(
          content.querySelector('[data-info-finish-note]'),
          short ? `Need ${n(m.finishCost(b) - m.state.gems)} more gems` : 'Finish this job now',
        );
      }
    }
    if (this.panel === 'buildings' && refs.buildingListRows.length) {
      // Collector production and balance changes bump revision. Between those
      // events only rows with a running countdown need another status read.
      const watch = refs.buildingListWatch;
      if (watch?.revision !== m.revision || watch.timers.length) {
        const read = panels.buildingStatusReader(m);
        const update = ({ button, status }: BuildingRow, b: Building) => {
          const view = read(b);
          setText(status, view.label);
          if (button.dataset.buildingListState !== view.state)
            button.dataset.buildingListState = view.state;
          const label = `Locate ${BUILDINGS[b.kind].name}, level ${b.level}, ${panels.buildingListTile(b)}, ${view.label}`;
          if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
          if (button.getAttribute('aria-description') !== view.detail)
            button.setAttribute('aria-description', view.detail);
        };
        if (watch?.revision === m.revision) {
          for (const row of watch.timers) update(row, row.building);
        } else {
          const byId = new Map(m.state.buildings.map((b) => [b.id, b]));
          const timers = [];
          for (const row of refs.buildingListRows) {
            const building = byId.get(Number(row.button.dataset.buildingListId));
            if (!building) continue;
            update(row, building);
            if (building.upgradeEnd) timers.push({ ...row, building });
          }
          refs.buildingListWatch = { revision: m.revision, timers };
        }
      }
    }

    if (m.wallMove) {
      const toolbar = this.contextEl.querySelector<HTMLElement>('.wall-move-toolbar');
      if (toolbar) {
        const issue = m.wallPlacementIssue;
        const status = toolbar.querySelector<HTMLElement>('.wall-move-status');
        status?.classList.toggle('blocked', !!issue);
        setText(status, issue ?? 'Clear ground · Ready to place');
        setText(toolbar.querySelector('[data-wall-turn]'), `${m.wallMove.turns * 90}° rotation`);
        setText(
          toolbar.querySelector('[data-wall-instruction]'),
          this.scene.keyCursor
            ? 'Arrows move · R rotates · Enter places'
            : 'Tap ground or drag the row, then Place',
        );
        const place = toolbar.querySelector<HTMLButtonElement>('[data-action="wall-place"]');
        if (place) {
          place.disabled = !!issue;
          if (issue) place.setAttribute('aria-description', issue);
          else place.removeAttribute('aria-description');
        }
      }
    } else if (m.editing && !m.moveAll) {
      const status = this.hudEl.querySelector<HTMLElement>('[data-editor-status]');
      if (status) {
        const preview = m.editDragPreview;
        const issue = preview?.issue;
        const message = !m.holdingBuildingForEdit
          ? m.editErase ? 'Tap buildings to put them in inventory' : m.state.editorStored ? `${m.state.editorStored.length} in inventory · Drag to place` : 'Drag buildings or select one to move'
          : !preview
            ? 'Hold and drag to a clear tile'
            : issue === 'hud'
              ? 'Over a control · Release to return'
              : issue === 'edge'
                ? 'Outside build area · Release to return'
                : issue
                  ? 'Blocked ground · Release to return'
                  : 'Clear tile · Release to move';
        status.dataset.editState = issue ? 'blocked' : preview ? 'clear' : 'idle';
        setText(status, message);
      }
    } else if (m.wallAxis && m.selectedWalls.length > 1) {
      const wallet = this.hudEl.querySelector<HTMLElement>('[data-editor-status]');
      const text = this.wallWallet();
      if (wallet && wallet.textContent !== text) {
        setText(wallet, text);
        this.anchorCard = null;
      }
    }
    if (m.placement || m.decorationPlacement || m.movingObstacle !== null) {
      this.patchPlacementStatus();
      if (this.canvasPlacementBoxes === null)
        this.positionCanvasPlaceActions(this.scene.ghostScreenPoint());
      if (!this.canvasPlaceEl.hidden) {
        const confirm = this.canvasPlaceEl.querySelector<HTMLButtonElement>('.confirm');
        if (confirm)
          confirm.disabled = !this.scene.ghostScreenPoint()?.valid || !!this.placementBlocker();
      }
    }
    this.patchBattleScout();
    const liveBattle = this.patchLiveBattle();
    if (this.panel === 'surrender')
      patchSurrender(
        this.modalEl,
        this.model,
        this.surrenderBattle,
        liveBattle,
        this.scene.scoutingArtNotice(),
      );
    // The roster refresh shares one forecast between each portrait and its details.
    if (this.panel !== 'heroes')
      for (const el of refs.heroTimers) {
        const kind = (el.dataset.heroTimer || 'king') as HeroKind;
        const end = m.heroProgress(kind)?.upgradeEnd;
        if (end) setText(el, time(Math.ceil((heroFinishAt(m, kind, end) - m.clock) / 1000)));
      }
    for (const el of refs.heroGems) {
      const kind = el.dataset.heroGems;
      const end =
        kind && (HERO_KINDS as string[]).includes(kind)
          ? m.heroProgress(kind as HeroKind)?.upgradeEnd
          : m.state.king?.upgradeEnd;
      if (end) setText(el, String(m.finishCost({ upgradeEnd: end } as Building)));
    }
    const petResearch = m.state.pets?.research;
    if (petResearch) {
      for (const el of refs.petGems)
        setText(el, String(m.finishCost({ upgradeEnd: petResearch.end } as Building)));
    }
    // A passive tick can run between two battles before the new HUD mounts.
    // The previous cards may have different gear, pets or siege controls.
    const mountedBattle = m.battle && m.battle === this.hudBattle && !m.replay;
    const heroes = mountedBattle && refs.heroCards.length ? heroDeck(m) : undefined;
    if (heroes) {
      for (const button of refs.heroCards) {
        if (!button.isConnected) continue;
        const card = heroes.find((hero) => hero.action === button.dataset.action);
        if (card && !patchHeroCard(button, card, !!this.pressedActions.size)) this.renderPending = true;
      }
    }
    // Deploy tray counts: patched live so each deploy doesn't rebuild the whole
    // HUD. Mirrors troopCard/spellCard state (count, empty, disabled, selected).
    if (mountedBattle && m.battle && refs.trayButtons.length) {
      const b = m.battle;
      const { tray } = refs;
      let added = false;
      if (tray)
        for (const kind of SPLIT_HOG_KINDS) {
          if (
            b.recalledSplits?.[kind] === undefined ||
            tray.querySelector(`[data-action="troop:${kind}"]`)
          )
            continue;
          const card = this.carriedTroop(kind),
            divider = tray.querySelector('.tray-divider');
          if (divider) divider.insertAdjacentHTML('beforebegin', card);
          else tray.insertAdjacentHTML('beforeend', card);
          added = true;
        }
      if (added) {
        refs = this.liveRefs = this.collectLiveRefs();
        this.deploymentPager.refresh();
      }
      let siegeCardsChanged = false;
      const siege = m.deployedSiege;
      for (const slot of refs.trayButtons) {
        const { el, action } = slot;
        if (action === 'siege-end') {
          if (!siege || siege.kind !== el.dataset.siegeKind) {
            if (this.pressedActions.size) {
              this.renderPending = true;
              continue;
            }
            const kind = el.dataset.siegeKind as TroopKind;
            el.outerHTML = this.carriedTroop(kind);
            siegeCardsChanged = true;
          } else {
            const meter = el.querySelector<HTMLElement>('.hero-health');
            if (meter) patchDeploymentMeter(meter, Math.max(0, Math.min(100, (siege.hp / siege.maxHp) * 100)));
            if (!this.pressedActions.size) {
              const issue = m.guideAbilityIssue({ troop: siege.kind as TroopKind });
              const loaded = this.siegeHasCargo(siege.id);
              const state = issue ? 'guide-locked' : loaded ? 'cargo-ready' : 'siege-active';
              if (el.dataset.cardState === state && (!issue || el.title === issue)) continue;
              if (el.disabled !== !!issue) el.disabled = !!issue;
              setText(el.querySelector('.troop-name'), issue ? 'Follow guide' : loaded ? 'Release cargo' : 'End siege');
              el.dataset.cardState = state;
              const name = TROOPS[siege.kind].name;
              el.setAttribute('aria-label', `End ${name}${loaded ? ' and release cargo' : ''}`);
              const reason =
                issue ??
                (loaded
                  ? `Destroy ${name} now and deploy its cargo.`
                  : `Destroy ${name} now. Already released troops and shots remain active.`);
              for (const key of ['title', 'aria-description'])
                if (el.getAttribute(key) !== reason) el.setAttribute(key, reason);
            }
          }
          continue;
        }
        const squad = action.startsWith('squad:') ? action.slice(6) : null;
        const troop = action.startsWith('troop:')
          ? (action.slice('troop:'.length) as DeployTroopKind)
          : null;
        if (troop && siege?.kind === troop) {
          if (this.pressedActions.size) {
            this.renderPending = true;
            continue;
          }
          el.outerHTML = this.siegeReleaseCard(siege);
          siegeCardsChanged = true;
          continue;
        }
        const spell = troop ? null : (action.slice('spell:'.length) as SpellKind);
        const returning = spell === 'recall' ? recallDeployment(m) : undefined;
        if (spell === 'recall' && el.dataset.returnKind !== returning?.kind) {
          if (this.pressedActions.size) {
            this.renderPending = true;
            continue;
          }
          patchRecallFace(el, returning, m);
          slot.previous = undefined;
        }
        const view =
          returning ??
          (isSquad(squad)
            ? battleSquadView(m, squad)
            : troop
              ? battleTroopView(m, troop)
              : battleSpellView(m, spell!));
        // A live refresh usually changes one stack. The action and face are
        // stable until the tray is rebuilt or Recall replaces its contents.
        const prev = slot.previous;
        if (
          prev &&
          prev.count === view.count &&
          prev.selected === view.selected &&
          prev.level === view.level &&
          prev.canSelect === view.canSelect &&
          prev.state === view.state &&
          prev.reason === view.reason
        )
          continue;
        slot.previous = view;
        const { count, selected, state } = view;
        const unavailable = !view.canSelect;
        setText(el.querySelector('.slot-rank'), String(view.level));
        const description = `Level ${view.level} · ${view.reason}`;
        if (el.getAttribute('aria-description') !== description)
          el.setAttribute('aria-description', description);
        setText(el.querySelector('.troop-count'), `x${count}`);
        if (el.dataset.cardState !== state) el.dataset.cardState = state;
        if(el.getAttribute('aria-pressed')!==String(selected))el.setAttribute('aria-pressed',String(selected));
        if (el.classList.contains('empty') !== unavailable) el.classList.toggle('empty');
        patchDeploymentSelection(el, selected, view.canSelect);
        const label =
          'label' in view
            ? view.label
            : deploymentLabel(
                troop ?? spell!,
                count,
                view.level,
                'restricted' in view && view.restricted,
              );
        if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
      }
      if (siegeCardsChanged) refs = this.liveRefs = this.collectLiveRefs();
      // Reveal the requested card once per step. Swiping during the prompt stays manual.
      const step = m.guideStep;
      if (step !== this.shownGuideStep) {
        this.shownGuideStep = step;
        // A deployment can enter a wait while the renderer is paused.
        if (!m.practiceGuide?.spot || step?.ability) this.scene.onGuideScreen?.(null);
        const unit = step?.unit;
        if (unit) {
          const action = 'hero' in unit
            ? `hero-select:${unit.hero}`
            : 'spell' in unit
              ? `spell:${unit.spell}`
              : step.ability ? 'siege-end' : `troop:${unit.troop}`;
          this.deploymentPager.reveal(action);
        }
      }
    }
    if (mountedBattle && m.battle && refs.deployLabel) {
      const hint = this.deployHint(heroes);
      setText(refs.deployLabel, hint);
      const end = this.deploymentNoticeEnd.get(m.battle);
      const spent = hint === allForcesDeployed;
      if (spent && end === undefined) this.deploymentNoticeEnd.set(m.battle, performance.now() + 2000);
      if (!spent && end !== undefined) this.deploymentNoticeEnd.delete(m.battle);
      refs.deployLabel.parentElement?.toggleAttribute('data-spent', spent && end !== undefined && performance.now() >= end);
    }
    for (const el of refs.resources) {
      const amount = m.state[el.dataset.resource as 'gold' | 'elixir' | 'dark' | 'gems'];
      const formatted = n(amount);
      setText(el, formatted);
      if (el.classList.contains('resource-amount')) {
        const size = walletAmountClass(formatted);
        if (el.dataset.walletSize !== size) el.dataset.walletSize = size;
      }
    }
    const limits = refs.storageMeters.length ? m.resourceCaps() : undefined;
    patchCollection(m, refs.collectButton, refs.contextCollect, limits);
    if (limits)
      for (const meter of refs.storageMeters) patchStorageMeter(m, meter, limits[meter.kind]);
    this.resourceDetails.update(limits);
    if (refs.bonusCounter) {
      const counter = refs.bonusCounter;
      const stars = Math.min(m.starBonus.stars, STAR_BONUS_STARS);
      if (counter.dataset.stars !== String(stars)) {
        counter.dataset.stars = String(stars);
        counter.style.backgroundPositionY = `${(stars / STAR_BONUS_STARS) * 100}%`;
        counter.parentElement?.setAttribute('aria-description', `Star Bonus · ${stars} of ${STAR_BONUS_STARS} stars`);
      }
    }
    // Army tile counts, patched while a held Add or Remove defers the drawer's redraw.
    // A held portrait defers rebuilding cards. Patch sibling actions in place.
    const fills = this.repeatControl && this.renderedDrawerParts?.fills;
    const free = fills && {
      housing: m.capacity - m.armySize - m.queuedSize,
      spell: m.spellCapacity - m.spellHousing - m.queuedSpellHousing,
      siege: m.siegeCapacity - m.siegeCount,
    };
    for (const { el, type, kind, tile, fill } of refs.armyCounts) {
      if (fills && free) {
        const info = fills.get(fill.dataset.action!);
        if (info) patchFill(fill, info, free[info.group]);
      }
      const ready =
        type === 'troop' || type === 'squad'
          ? (m.state.army[kind as TroopKind] ?? 0)
          : (m.state.spells[kind as SpellKind] ?? 0);
      setText(el, String(ready));
      if (tile.dataset.armyPrepared !== String(ready > 0))
        tile.dataset.armyPrepared = String(ready > 0);
      if (tile?.dataset.armyState === 'ready' || tile?.dataset.armyState === 'prepared') {
        const state = ready ? 'prepared' : 'ready';
        if (tile.dataset.armyState !== state) tile.dataset.armyState = state;
      }
    }
    // The header must keep up with held Add/Remove without replacing the held button.
    updateArmyCapacity(m, refs.armyCapacityButtons);
    if (refs.siegeReserve)
      setText(refs.siegeReserve, `Siege reserve ${m.siegeCount}/${m.siegeCapacity}`);
    for (const el of refs.boostTimers)
      setText(el, time(Math.ceil(Math.max(0, Number(el.dataset.boostEnd) - m.clock) / 1000)));
    if (refs.attackFooter) patchAttackFooter(refs.attackFooter, m);
    if (this.panel === 'achievements') this.patchStarBonus();
    if (this.panel === 'campaign-scout') this.patchScout();
    if (this.panel === 'practice-cargo' && !this.patchPracticeCargo() && !this.pressedActions.size)
      this.render();
    if (this.panel === 'starter') this.patchStarter();
    for (const el of refs.obstacleTimes) {
      const o = m.selectedObstacle;
      if (o && o.id === Number(el.dataset.obstacleTime)) updateObstacleTimer(m, el, o);
    }
    if (refs.upgrades.length || refs.finishes.length) {
      // A selected job usually has just a countdown and a finish quote.
      // Only index the village for lists with many simultaneous timers.
      const buildings = m.state.buildings;
      const byId =
        refs.upgrades.length + refs.finishes.length > 4
          ? new Map(buildings.map((v) => [v.id, v]))
          : null;
      const lookup = (id: number) => (byId ? byId.get(id) : buildings.find((v) => v.id === id));
      for (const el of refs.upgrades) {
        const b = lookup(Number(el.dataset.upgrade));
        if (b?.upgradeEnd) setText(el, constructionTime((buildingFinishAt(m, b) - m.clock) / 1000));
      }
      for (const el of refs.finishes) {
        const b = lookup(Number(el.dataset.finish));
        if (b?.upgradeEnd) {
          const cost = m.finishCost(b);
          const finish = el.closest<HTMLButtonElement>('[data-context-finish]');
          if (finish) patchFinishOffer(finish, BUILDINGS[b.kind].name, cost, m.state.gems);
          else setText(el, String(cost));
        }
      }
    }
    if (refs.contextJob) {
      const b = m.state.buildings.find((v) => v.id === Number(refs.contextJob!.dataset.contextJob));
      if (b?.upgradeEnd) {
        const value = this.contextJobProgress(b);
        if (refs.contextJob.value !== value) refs.contextJob.value = value;
      }
    }
    if (this.panel === 'research-review' || (this.panel === 'research' && this.modalEl.querySelector('.research-grid')))
      this.updateResearchQuotes();
    if (this.panel === 'settings') panels.updateNameSetting(this.modalEl, m);
    if (this.panel === 'change-name') this.nameDialog?.update(this.modalEl, m);
    if (this.panel === 'merge-details') this.patchMergeFunding();
    if (this.panel === 'merge-confirm') this.patchMergeReview();
    if (this.panel === 'heroes') this.patchHeroHall();
    if (this.panel === 'blacksmith' && validItem(this.inspectedNativeItem))
      panels.patchBlacksmith(this.modalEl, this.model, blacksmithView(this.model, this.inspectedNativeItem, this.nativeOrePurchase));
    if (this.panel === 'pets') this.patchPetHouse();
    if (refs.journey) this.patchJourney(refs.journey);
    if (this.panel === 'bonus-info') {
      const info = this.modalEl.querySelector<HTMLElement>('.bonus-info');
      info?.querySelector('[data-pack-earned]')?.toggleAttribute('hidden', !m.starBonus.smallClaimed);
      if (info && (info.dataset.boost !== String(m.starBonusBoosted) ||
          info.dataset.tier !== String(m.townhallLevel))) this.scheduleRender();
    }
    if (this.panel === 'magic-items' || refs.journey) updateMorsel(this.modalEl, m);
    if (refs.hutTimers) {
      for (const timer of refs.hutTimers) {
        const seconds = Math.max(0, Math.ceil((timer.end - m.clock) / 1000));
        if (timer.seconds === seconds) continue;
        timer.seconds = seconds;
        setText(timer.el, time(seconds));
      }
    }
    if (refs.helperHut) this.patchHelperHut(refs.helperHut);
    if (this.panel === 'crafting') this.patchCrafting();
    if (this.panel === 'magic-items') {
      if (this.inventoryReview) panels.updateInventoryPrompt(this.modalEl, m, this.inventoryReview);
      else patchInventory(this.modalEl, m);
    }
    if (this.panel === 'trader') this.patchTrader();
    if (this.panel === 'trader-equipment') this.patchEpicShop();
    if (this.panel === 'treasury' && !panels.patchTreasury(this.modalEl, this.model, this.starBonusStatus()))
      this.scheduleRender();
    if (this.panel === 'treasure') this.patchTreasure(limits);
    if (this.panel === 'shortfall') this.patchShortfall();
    if (m.state.research && refs.researchTimers.length) {
      const remaining = remainingTime((laboratoryFinishAt(m) - m.clock) / 1000);
      for (const timer of refs.researchTimers) setText(timer, remaining);
    }
    if (m.state.research && refs.researchCost) {
      const finish = this.researchFinishStatus();
      setText(refs.researchCost, String(finish.cost));
      const action = refs.researchCost?.closest('button');
      if (action) {
        if (action.disabled !== finish.missing > 0) action.disabled = finish.missing > 0;
        action.classList.toggle('stone', finish.missing > 0);
        action.classList.toggle('green', finish.missing === 0);
        if (action.title !== finish.reason) action.title = finish.reason;
        const label = `Finish research for ${n(finish.cost)} gems`;
        if (action.getAttribute('aria-label') !== label) action.setAttribute('aria-label', label);
        if (action.getAttribute('aria-description') !== finish.reason)
          action.setAttribute('aria-description', finish.reason);
        setText(this.modalEl.querySelector('[data-research-finish-note]'), finish.reason);
      }
    }
    if (m.replay) this.patchReplayUI();
    const b = m.battle;
    if (b) {
      setText(refs.battlePhase, battleClockLabel(b, m.replay));
      const clockBox = refs.battlePhase?.parentElement;
      clockBox?.classList.toggle('prep', !b.started && !m.replay);
      const seconds = battleCountdown(b, m.replay);
      const urgent = !m.replay && seconds !== null && seconds > 0 && seconds <= (b.started ? 30 : 10);
      clockBox?.classList.toggle('urgent', urgent);
      setText(refs.battleTimer, battleClockValue(b, m.replay, seconds));
      if (!urgent) {
        this.lastCountdownSec = -1;
      } else if (seconds !== this.lastCountdownSec) {
        this.lastCountdownSec = seconds;
        if (seconds <= 10) this.audio.playCountdownTick(seconds <= 3);
        if (!m.reducedMotion)
          refs.battleTimer?.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
            { duration: 440 / (b.started ? m.battleSpeed : 1), easing: 'ease-in-out' },
          );
      }
      if (refs.battlePrepFill && !b.started && timedBattle(b)) {
        const nextPrep = fillScale((b.prep / PREP_SECONDS) * 100);
        if (refs.battlePrepFill.style.transform !== nextPrep)
          refs.battlePrepFill.style.transform = nextPrep;
      }
      refs.deployLabel?.classList.toggle('spell-armed', Boolean(m.activeSpell));
      setText(refs.destructionValue, `${b.destruction}%`);
      if (refs.destructionValue?.getAttribute('aria-valuenow') !== String(b.destruction))
        refs.destructionValue?.setAttribute('aria-valuenow', String(b.destruction));
      const fill = refs.destructionFill;
      if (fill) {
        const next = fillScale(b.destruction);
        if (fill.style.transform !== next) fill.style.transform = next;
      }
      if (refs.battleExit) setText(refs.battleExit, exitCopy(b.stars).button);
      const stars = refs.battleStars;
      if (stars && this.battleFeedback.update(stars, b, m.replay, m.reducedMotion))
        this.audio.playStar(b.stars);
    }
  }
}

/** UI framing is independent of world registration; Cannon crops retain original pixels. */
function hudAsset(...args: Parameters<typeof asset>) {
  const mode = portraitMode(args[0], args[2], args[3], args[6]);
  return buildingPortrait(args[0], args[1] ?? 1, mode) ?? rosterIcon(args[0]) ?? asset(...args);
}

/** The same picture where it is drawn large. */
const largeAsset = (kind: BuildingKind, level?: number) => largePortrait(hudAsset(kind, level));
