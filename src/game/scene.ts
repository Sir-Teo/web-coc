import guardianUI from '../../reference/hud/guardians.json';
import { guardianPatrolRadius, guardianRoofLift } from './native-guardians';
import { FIELD_ART_SCALE, TILE_WIDTH, TILE_HEIGHT, TILE_HALF_WIDTH, TILE_HALF_HEIGHT } from './tile-projection';
import { CLASSIC_SCENERY, type HOME_SCENERIES } from './home-scenery';
import classicScenery from '../../reference/scenery/classic.json';
import campaignFrames from '../../reference/campaign/entry-camera.json';
import welcomeFrame from '../../reference/hud/opening-home-camera.json';
import returningFrame from '../../reference/hud/returning-home-camera.json';
import laboratoryMenu from '../../reference/hud/laboratory.json';
import { rosterIcon } from '../ui/roster-art';
import hallField from '../../reference/hud/town-hall-field.json';
import resourceJobs from '../../reference/hud/resource-jobs.json';
import { shieldTime } from './magic-shield';
import collectionBubbles from '../../reference/hud/collection-bubbles.json';
import { superchargeCount } from './native-supercharge';
import { collectorBubbleFrame, isCollector } from './collector-production';
import { nativeDefense } from './native-defenses';
import { isRecoverableBootImage, markRecoverableBootImage } from './image-decode';
import { HEADING_FONT } from '../ui/fonts';
import { FIELD_SPELL_PROFILES, fieldSpellPresentationName } from './field-spell-effects';
import { NativeSpellCastPresentation } from './native-spell-cast-scene';
import { NativeRecallPresentation } from './native-recall-scene';
import { needsRecallPresentation } from './native-recall';
import { ReviveTargetPresentation } from './revive-target-scene';
import { JumpSpellPresentation } from './jump-spell-scene';
import { jumpWalls } from './native-spells';
import { FreezeSpellPresentation } from './freeze-spell-scene';
import { OvergrowthPresentation } from './overgrowth-scene';
import { bowlerImpactArtNeeded, garrisonBowlerContactEffect } from './bowler-impact-effects';
import { SUPER_ARCHER_EFFECTS } from './super-archer-effects';
import { SUPER_WIZARD_EFFECTS } from './super-wizard-effects';
import { ELECTRO_DRAGON_EFFECTS } from './electro-dragon-effects';
import { ELECTROMITE_EFFECTS } from './electromite-effects';
import { carriedMiteArt, MITE_SPAWN_PARENTS } from './native-mite-jumps';
import { builderHutArt } from './builder-hut-art';
import { phoenixLifeFraction } from './native-status';
import { HeroNativePresentation } from './hero-native-scene';
import { typingTarget } from '../ui/keyboard';
import {
  CRAFTED_PLATFORM_WIDTH,
  craftedArt,
  craftedArtTier,
  craftedRegistration,
  craftedTexture,
} from './crafted-defenses';
import { HERO_KINDS, heroPortraitImage, type HeroKind } from './native-hero-data';
import { heroUnitKind, petUnitKind } from './native-heroes';
import { TroopNativePresentation } from './troop-native-scene';
import { DecorationNativePresentation } from './decoration-native-scene';
import { invalidateLostFramebuffers } from './native-scene-view';
import { createUnmaskedRenderTexture } from './native-group-buffer';
import { ruinDecalBounds } from './ruin-decal-bounds';
import { defenderAnimations } from './defender-art-demand';
import {
  ALL_LATE_BUILDING_ART,
  LATE_BUILDING_ART,
  lateBuildingArtMask,
  lateBuildingDemand,
} from './late-building-demand';
import {
  VillageNativePresentation,
  usesHomeFieldFrame,
  hasVillageNativeArt,
  prefetchVillageArt,
} from './village-native-scene';
import { NativeArtPacks, type NativeArtPack } from './native-art-pack';
import { NativeProjectilePresentation } from './native-projectile-scene';
import { airBombProjectileName, airDefenseProjectileName } from './native-projectile-poses';
import { nativeUnitStats } from './native-units';
import { superMinionLongShot } from './native-super-minion';
import { heroProjectileNames } from './hero-projectile-prefetch';
import { SUPER_HOG_LANDING_EFFECT, superHogSplitStats } from './native-super-hog';
import { heroSummonLevels } from './hero-summon-prefetch';
import { spawnedTroopArtLevels } from './spawned-troop-prefetch';
import { fireballEffects } from './fireball-effects';
import { fireballShake } from './fireball-shake';
import {
  METEOR_STAFF_SPELL,
  METEOR_STAFF_PROFILES,
  METEOR_STAFF_CARRIED,
  meteorStaffShake,
} from './meteor-staff-effects';
import {
  electroBootsCarried,
  electroBootsShake,
  ELECTRO_BOOTS_PRESENTATION,
} from './electro-boots-effects';
import { heroAbilityActivation } from './hero-ability-feedback';
import { SPIKY_BALL_PRESENTATION, spikyBallCarried } from './spiky-ball-effects';
import { DARK_ORB_PRESENTATION, darkOrbCarried } from './dark-orb-effects';
import { SEEKING_SHIELD_PRESENTATION, seekingShieldCarried } from './seeking-shield-effects';
import {
  FROST_FLAKE_PRESENTATION,
  frostFlakeCarried,
  frostFlakeSoundEffects,
} from './frost-flake-effects';
import { NativeDefensePresentation } from './native-defense-scene';
import { nativeRow, tiles as nativeTiles } from './native-data';
import { ArcherTowerProjectiles } from './archer-tower-projectile-scene';
import { archerTowerProjectilePose } from './archer-tower-projectile';
import {
  VillageArcherTowers,
  preloadVillageArcherTowers,
  villageArcherTowerBounds,
} from './archer-tower-scene';
import { DarkDrillPresentation, preloadDarkDrills } from './dark-drill-scene';
import type { LateCampaignPresentation } from './late-campaign-scene';
import { hasLateArt, lateArt, lateAsset, lateTexture } from './late-campaign-art';
import { isLateBuilding, isLateCampaignBuilding, lateUnitTimeLost } from './late-campaign';
import { darkDrillArtLoaded, darkDrillBounds, loadDarkDrillArt } from './dark-drill-art';
import { loadXbowArt, xbowArtLoaded } from './xbow-poses';
import { infernoSoundCues } from './inferno-sounds';
import { preloadInfernos, InfernoPresentation } from './inferno-scene';
import { infernoDragonSoundCues } from './inferno-dragon-sounds';
import { infernoPortrait } from './inferno-art';
import { infernoArtLoaded, infernoBounds, loadInfernoArt } from './inferno-graph';
import {
  garrisonNeedsLateArt,
  BOOT_GARRISON_CHARACTERS,
  preloadGarrisonCharacter,
  preloadGarrisonDeath,
  preloadGarrisonTroops,
  preloadLateGarrisonTroops,
  GarrisonPresentation,
} from './garrison-scene';
import { garrisonSoundCues } from './garrison-sounds';
import { garrisonSoundEffects } from './garrison-native-sounds';
import {
  BattleSoundLog,
  DESTROYED_EFFECT,
  effectCue,
  spellSoundEffect,
  spellSoundEnabled,
  TroopSoundLoader,
  troopCue,
  troopSoundCues,
} from './troop-sounds';
import { SPELL_SOURCE } from './spell-progression';
import { garrisonStats, isGarrisonKind } from './garrison-kinds';
import { nativeMeshTexture, nativeScenePoses, type NativeMeshGraph } from './native-mesh';
import { NativeSceneView } from './native-scene-view';
import { PaybackResidents } from './payback-residents';
import { DeploymentFeedbackView } from './deployment-feedback-view';
import { PaybackTorches } from './payback-torches';
import paybackArt from '../../reference/hud/payback.json';
import { characterBarHeight } from './character-poses';
import {
  characterArt,
  characterArtLoaded,
  commonDeathArt,
  loadCharacterArt,
} from './character-art';
import { preloadCastles, CastlePresentation } from './castle-scene';
import { CASTLE_ART } from './castle-art';
import { castleArtLoaded, castleBounds, loadCastleArt } from './castle-graph';
import { CANNON_ART, TUTORIAL_CANNON_ART } from './cannon-art';
import { usesNativeCannon } from './cannon-attack';
import { preloadCannons, CannonPresentation } from './cannon-scene';
import { cannonBounds, showsDoubleCannon } from './cannon-poses';
import { preloadSeekingMines, SeekingMinePresentation } from './seeking-mine-scene';
import { SEEKING_MINE_ART } from './seeking-mine-art';
import {
  loadSeekingMineArt,
  seekingMineArtLoaded,
  seekingMineBounds,
  seekingMineBodyState,
} from './seeking-mine-poses';
import { seekingMineShake } from './seeking-mine-shake';
import { bombTowerShake } from './bomb-tower-shake';
import { preloadGoblinBuildings, GoblinBuildingPresentation } from './goblin-building-scene';
import { isGoblinBuilding } from './goblin-building-art';
import { preloadDarkStorages, DarkStoragePresentation } from './dark-storage-scene';
import { DARK_STORAGE_ART } from './dark-storage-art';
import { nativeSceneryArt, sceneryAsset, sceneryArt, type ScenerySprite } from './campaign-scenery';
import { goblinField, goblinStageField, NATIVE_CAMPAIGN, NATIVE_SCENERY } from './native-campaign';
import { npcArt } from './npc-buildings';
import { PUMPKIN_ART, pumpkinFrame } from './pumpkin-bomb';
import { santaTrapFrame } from './santa-art';
import { preloadSanta, SantaPresentation } from './santa-scene';
import { preloadShrinkTraps, ShrinkTrapPresentation } from './shrink-trap-scene';
import { isShrunk } from './shrink-trap';
import { heroGrowthScale, heroKnockoutFadeAt } from './hero-growth';
import { loadShrinkArt, shrinkArtLoaded } from './shrink-trap-poses';
import { preloadXbows, XbowPresentation } from './xbow-scene';
import { XBOW_ART, xbowTexture } from './xbow-art';
import { XBOW_LEVELS } from './xbow-stats';
import { buildingRange } from './building-range';
import { firespitterFacing, nativeWeapon } from './native-defense-stats';
import { battleTrapStats } from './traps';
import { BOMB_TOWER_ART } from './bomb-tower-art';
import { preloadBombTowers, BombTowerPresentation } from './bomb-tower-scene';
import {
  bombTowerArtLoaded,
  bombTowerBounds,
  bombTowerMuzzle,
  loadBombTowerArt,
} from './bomb-tower-poses';
import { WIZARD_TOWER_ART, WIZARD_TOWER_ART_LEVELS, wizardTowerTexture } from './wizard-tower-art';
import { preloadWizardTowers, WizardTowerPresentation } from './wizard-tower-scene';
import { loadWizardTowerArt, wizardTowerArtLoaded, wizardTowerBounds } from './wizard-tower-poses';
import {
  SKELETON_ART_TIERS,
  skeletonTrapArt,
  skeletonTrapFrame,
  skeletonTrapAsset,
  skeletonTrapTexture,
  skeletonAsset,
} from './skeleton-art';
import { skeletonStats } from './skeleton-stats';
import { isGarrisonDefender } from './defenders';
import { defenderOpacity } from './defender-opacity';
import { TESLA_ART } from './tesla-art';
import { preloadTeslas, TeslaPresentation } from './tesla-scene';
import { loadTeslaArt, teslaArtLoaded, teslaBodyBounds } from './tesla-poses';
import { teslaRevealShake } from './tesla-shake';
import { CameraShakeLayer, combineShakes } from './camera-shake-layer';
import { SWEEPER_ART } from './air-control-art';
import { preloadSweepers, SweeperPresentation } from './air-sweeper-scene';
import { loadSweeperArt, sweeperArtLoaded, sweeperBounds } from './air-sweeper-poses';
import { SWEEPER, sweeperAngle } from './air-control-stats';
import { CAMERA_KEYS, isDefense, type SpellKind, type TroopKind } from './data';
import { campTexture, campArt } from './camp-art';
import { MAP_SIZE, FULL_MAP_SIZE, battleMapSize, BUILD_MIN, BUILD_MAX } from './grid';
import { MORTAR_ART, MORTAR_ART_LEVELS, mortarBodyMode, mortarTexture } from './mortar-art';
import { preloadMortars, MortarPresentation } from './mortar-scene';
import { loadMortarArt, mortarArtLoaded, mortarBounds } from './mortar-poses';
import { mortarShake } from './mortar-shake';
import { infernoShake } from './inferno-shake';
import { infernoDragonShake } from './inferno-dragon-effects';
import { SPRING_AIRTIME } from './trap-stats';
import { wallArt, wallTexture, wallNeighborMask, wallPreviewId } from './wall-art';
import { LazyTextures } from './lazy-textures';
import { OBSTACLES, obstacleArtPlacement } from './obstacles';
import {
  DECORATIONS,
  DECORATION_GROUND,
  DECORATION_SCALE,
  type DecorationKind,
} from './decorations';
import {
  VILLAGE_OBJECT_SCALE,
  villageObjects,
  type VillageObjectArt,
  type VillageObjectDef,
} from './village-objects';
import Phaser from 'phaser';
import {
  BUILDINGS,
  producedResource,
  hasFieldCommands,
  isTrap,
  blocksHomeDeployment,
  SPELLS,
  TROOPS,
  PRE_EXPANSION_TROOP_KEYS,
  TROOP_KEYS,
  TIER3_LEVEL,
  buildingTexture,
  asset,
  walkAsset,
  type BuildingKind,
} from './data';
import { GameModel, DEPLOYMENT_BOUNDARY_WARNING, blocksBattleDeployment, formatTime, makeBuilding, type Battle, type Building, type FX } from './model';
import { cueAudible, registerCachedSample, type SampleCue } from './sample-audio';
import { ShapeAtlas, ShapePool, applyShape, type BakedShape } from './shape-atlas';
import { RenderInterpolation } from './render-interpolation';
import { AudioManager } from './audio';
import { CollectionEffects, collectionResources, preloadCollectionEffects } from './collection-effects';
import { CombatEffects } from './combat-effects';
import { projectileEffect } from './projectiles';
import { unitPose } from './unit-pose';
import { troopArt } from './troop-art';
import { KING_ART, KING_DIRECTIONS, kingAtlas, kingTexture, kingPose } from './king-art';
import { campPlan, campPose, type CampActor } from './camp-presentation';
import { configureQuadRendering } from './quad-renderer';
import { holdFilterContexts } from './native-group-color';
import { useFastDepthSort, useFastVisibleChildren } from './display-sort';
import { setMaxDensity } from './display';
import { PanFling } from './pan-fling';
import { RenderDetail } from './render-detail';
import { FramePacing } from './frame-pacing';
import { configureFieldTiles } from './field-tiles';
import { defeatPose } from './unit-defeat';
import { EffectTimeline, type EffectTween } from './effect-timeline';
import { heroStats } from './heroes';
import { unitDepth } from './unit-depth';
import { deploymentBoundary, DEPLOY_CELLS_PER_TILE } from './boundary-edges';
import { defenderIndex, unitIndex } from './battle-index';
import {
  presentationLive,
  presentationProjectiles,
  presentationTime,
  settlePresentation,
} from './presentation-clock';
import { defenderStatusTint, unitStatusTint } from './unit-status-tint';
/** Appearance shared by placed buildings, Move previews and lower-level art fallbacks. */
type BuildingAppearance = Readonly<
  Pick<
    Building,
    | 'direction'
    | 'skeletonMode'
    | 'npc'
    | 'xbowMode'
    | 'spellMode'
    | 'spellTowerWeapon'
    | 'crafted'
    | 'craftedModules'
    | 'infernoMode'
    | 'gearMode'
  >
>;
/** Screen height a flying troop floats above its ground position. */
const AIR_LIFT = 46;
/** Fixed simulation step, seconds. */
const TICK = 0.05;
/** The original platform and source portraits share one ground registration. */
const STATION_WIDTH = CRAFTED_PLATFORM_WIDTH;
/** A hero's roster portrait, its sprite until the native atlas draws it. */
const heroKey = (kind: HeroKind) => `hero-fallback-${kind}`;
/** Stepping budget per frame for a sped-up attack. */
const MAX_STEP_MS = 10;
/** Ruin ground renders at half resolution: soft, low-contrast ellipses. */
const RUIN_DECAL_SCALE = 0.5;
/** Radius of the baked dot shape, world pixels. */
const DOT_RADIUS = 8;
const NO_CUES: SampleCue[] = [];
const ZERO = Object.freeze({ x: 0, y: 0 });
const LOADING_LATE_ART = 'Loading village art…';
export const BATTLE_READY_RETRY = 'Battle ready. Tap the battlefield again.';
const OFFLINE_LATE_ART = 'Reconnect to download this village’s art.';
/** Press and hold: the first troop drops after this still press, the stream then speeds up. */
export const HOLD_DEPLOY_DELAY_MS = 260;
const HOLD_DEPLOY_FIRST_MS = 180;
const HOLD_DEPLOY_FASTEST_MS = 70;
/** Milliseconds the interval shrinks per millisecond held. */
const HOLD_DEPLOY_RAMP = 0.1;
/** Home time after a battle before defense families the village does not draw are released. */
const FAMILY_RELEASE_MS = 20_000;
/** Home time after a late battle before the late campaign art is released. */
const LATE_RELEASE_MS = 20_000;
/** How long a visible page waits for the browser to restore a lost WebGL context. */
const CONTEXT_RESTORE_WAIT_MS = 5000;
/** A context-loss reload happens at most once in this window per tab. */
const RELOAD_GUARD_MS = 120_000;
const CONTEXT_RELOAD_KEY = 'crown-clan:context-reload';
/** Longest the loading screen waits, after the preload, for the home village's native art. */
const HOME_ART_WAIT_MS = 2500;
const TERRAIN_RETRY_OFFER_MS = 8000;
/** Stands in for the late campaign presentation until its art has loaded. */
const INERT_LATE_CAMPAIGN = {
  handles: () => false,
  bounds: () => undefined,
  render: () => [],
  clear: () => {},
  destroy: () => {},
};
const WOOD_RUINS = new Set<BuildingKind>([
  'barracks',
  'builder',
  'camp',
  'archertower',
  'cannon',
  'tesla',
]);
/** Practice Mode's guide marks: gold, like the original's tutorial pointers. */
const GUIDE_COLOR = 0xffe36e;
const SPELL_COLOR: Record<string, number> = {
  rage: 0xcf79ef,
  heal: 0xffed8a,
  lightning: 0x6fd4ff,
};
/** Ring colors for client spell rows cast through the version 45 spell engine. */
const NATIVE_SPELL_COLOR: Record<string, number> = {
  Jump: 0x9be86a,
  Freeze: 0x9fe3ff,
  Clone: 0x7ee0ff,
  Invisibility: 0xe8f4ff,
  Recall: 0xffd36a,
  Revive: 0xffe9a8,
  'Totem Spell': 0xffb35c,
  TotemSummon: 0xffb35c,
  Poison: 0x86e04f,
  Earthquake: 0xc9a06b,
  Haste: 0xff9fe3,
  'Skeleton Spell': 0xd9d4c7,
  'Bat Spell': 0x9b7ad6,
  Overgrowth: 0x57c95b,
  'Ice Block': 0xbfeaff,
  AngrySpell: 0xff6a5c,
  'Electro Titan Aura': 0x8fd8ff,
  'Apprentice Aura': 0xffe07a,
  TreantWallDamageAura: 0x7cc46a,
  FireSpiritBurn: 0xff8a3c,
  ElectroDragonDie: 0x8fd8ff,
  IceGolemFreeze: 0x9fe3ff,
  IceGolemFreeze_DEF: 0x9fe3ff,
};
// The painted surround covers the full supported zoom-out view beyond the playable grid.
const TERRAIN_SCALE = 1.35;
const CAMERA_MARGIN = 224;
/** Live spark cap: heavy fights previously held ~1,900 Arc tweens at once. */
const MAX_SPARKS = 240;
/**
 * Boot art of the defense families, by the buildings that draw it. A family the home village
 * does not own (and the campaign-only ones) loads with the deferred art after the village
 * appears instead of in the boot preload: a young village would otherwise download every
 * late defense before it could show itself. A battle that needs one waits for it.
 */
interface ArtFamily {
  draws: (b: Building) => boolean;
  /** Art needed by something other than a building (legacy recordings, campaign garrisons). */
  needed?: (model: GameModel) => boolean;
  /** Fetches what `preload` needs first (a render graph kept out of the startup bundle). */
  prepare?: () => Promise<unknown>;
  /** Whether `prepare` has finished; families without it are always prepared. */
  prepared?: () => boolean;
  preload: (
    scene: Phaser.Scene,
    fetching?: (key: string) => boolean,
    buildings?: readonly Building[],
  ) => void;
}
interface LateArtRequest {
  withCharacters: boolean;
  buildingMask: number;
  expectedBattle?: Battle;
  /** Undefined preserves the explicit full preload. */
  animations?: ReadonlySet<string>;
}
const IDLE_WAKE_EVENTS = ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'] as const;
/** Bounded backoff for a failed art request: 5 s, 10 s, 20 s ... capped at five minutes. */
const artRetryDelay = (attempts: number) => Math.min(300_000, 5000 * 2 ** (attempts - 1));
/**
 * Desktop development preloads every family for visual QA. Phones use production's demand
 * loading to avoid hundreds of unused uploads. `?eagerart` explicitly enables the gallery
 * preload; `?lazyart` always keeps demand loading, including on desktop.
 */
const EAGER_FAMILIES =
  import.meta.env.DEV &&
  typeof location !== 'undefined' &&
  !location.search.includes('lazyart') &&
  (location.search.includes('eagerart') || !globalThis.matchMedia?.('(pointer: coarse)').matches);
const XBOW_FAMILY: ArtFamily = {
  draws: (b) => b.kind === 'xbow',
  prepare: loadXbowArt,
  prepared: xbowArtLoaded,
  preload: (scene, _fetching, buildings = []) =>
    preloadXbows(
      scene,
      EAGER_FAMILIES
        ? undefined
        : [1, ...buildings.filter((b) => b.kind === 'xbow').map((b) => b.level)],
    ),
};
const WIZARD_TOWER_FAMILY: ArtFamily = {
  draws: (b) => b.kind === 'wizardtower',
  prepare: loadWizardTowerArt,
  prepared: wizardTowerArtLoaded,
  preload: (scene, _fetching, buildings = []) =>
    preloadWizardTowers(
      scene,
      EAGER_FAMILIES
        ? undefined
        : [1, ...buildings.filter((b) => b.kind === 'wizardtower').map((b) => b.level)],
    ),
};
const MORTAR_FAMILY: ArtFamily = {
  draws: (b) => b.kind === 'mortar',
  prepare: loadMortarArt,
  prepared: mortarArtLoaded,
  preload: (scene, _fetching, buildings = []) =>
    preloadMortars(
      scene,
      EAGER_FAMILIES
        ? undefined
        : [1, ...buildings.filter((b) => b.kind === 'mortar').map((b) => b.level)],
    ),
};
const SANTA_FAMILY: ArtFamily = { draws: (b) => b.npc === 'santa-trap', preload: preloadSanta };
/** The seasonal campaign trap's sheet (about 0.2 MB) loads with the battle that places one. */
const PUMPKIN_FAMILY: ArtFamily = {
  draws: (b) => b.npc === 'pumpkin-bomb',
  preload: (scene) =>
    scene.load.spritesheet(PUMPKIN_ART.texture, PUMPKIN_ART.asset, {
      frameWidth: PUMPKIN_ART.frameWidth,
      frameHeight: PUMPKIN_ART.frameHeight,
      endFrame: 44,
    }),
};
/** The procedural King sheets draw only in recordings made before the hero roster. */
const LEGACY_KING_FAMILY: ArtFamily = {
  draws: () => false,
  needed: (model) => !!model.battle?.hero,
  preload: (scene) => {
    for (const direction of KING_DIRECTIONS)
      scene.load.spritesheet(kingTexture(direction), kingAtlas(direction), {
        frameWidth: KING_ART.cell,
        frameHeight: KING_ART.cell,
      });
  },
};
// Battle rosters include future summons and recording defenders. Cache their demand for the
// family callbacks, just as the late loader caches it for the lifetime of a battle.
const foundationDemand = new WeakMap<Battle, ReadonlySet<string>>();
function foundationAnimations(battle: Battle) {
  let wanted = foundationDemand.get(battle);
  if (!wanted) foundationDemand.set(battle, (wanted = defenderAnimations(battle)));
  return wanted;
}
const GARRISON_SHARED_FAMILY: ArtFamily = {
  draws: () => false,
  needed: (model) =>
    !!model.battle &&
    (!!model.battle.garrisons?.length ||
      !!model.battle.defenders?.some((defender) => isGarrisonKind(defender.kind))),
  prepare: () => loadCharacterArt(new Set()),
  prepared: characterArtLoaded,
  preload: (scene) => {
    preloadGarrisonDeath(scene);
    preloadGarrisonTroops(scene);
  },
};
const GARRISON_DRAGON_FAMILY: ArtFamily = {
  draws: () => false,
  needed: (model) => {
    if (!model.battle) return false;
    const animations = foundationAnimations(model.battle);
    return animations.has('Dragon7') || animations.has('Golden Dragon');
  },
  prepare: () => loadCharacterArt(new Set(['Dragon7'])),
  prepared: () => characterArtLoaded('Dragon7'),
  preload: (scene) => preloadGarrisonCharacter(scene, 'Dragon7'),
};
const ART_FAMILIES: ArtFamily[] = [
  XBOW_FAMILY,
  { draws: b => b.kind === 'townhall' && b.level >= 18,
    preload: scene => scene.load.spritesheet('guardian-roof', '/assets/hud-native/guardians/roof.webp', {
      frameWidth: guardianUI.roof.frameWidth, frameHeight: guardianUI.roof.frameHeight,
    }) },
  LEGACY_KING_FAMILY,
  // Shared effects precede the independent bodies, so the family owns their common pages.
  GARRISON_SHARED_FAMILY,
  ...BOOT_GARRISON_CHARACTERS.map((name): ArtFamily =>
    name === 'Dragon7'
      ? GARRISON_DRAGON_FAMILY
      : {
          draws: () => false,
          needed: (model) => !!model.battle && foundationAnimations(model.battle).has(name),
          prepare: () => loadCharacterArt(new Set([name])),
          prepared: () => characterArtLoaded(name),
          preload: (scene) => preloadGarrisonCharacter(scene, name),
        },
  ),
  // The Skeleton Trap's skeletons (two sheets, about 0.1 MB): with a village that has the trap.
  {
    draws: (b) => b.kind === 'skeletontrap',
    preload: (scene) => {
      for (const mode of ['ground', 'air'] as const)
        scene.load.spritesheet(`skeleton-${mode}`, skeletonAsset(mode), {
          frameWidth: 128,
          frameHeight: 128,
        });
    },
  },
  // Ruins of fallen buildings (about 0.07 MB): only a battle has any.
  {
    draws: () => false,
    needed: (model) => !!model.battle,
    preload: (scene) => {
      for (const material of ['stone', 'wood'])
        scene.load.image(`ruins-${material}`, `/assets/environment/ruins-${material}.webp`);
    },
  },
  SANTA_FAMILY,
  PUMPKIN_FAMILY,
  {
    draws: (b) => b.kind === 'darkstorage',
    preload: preloadDarkStorages,
    prepare: loadCastleArt,
    prepared: castleArtLoaded,
  },
  { draws: (b) => isGoblinBuilding(b.npc), preload: preloadGoblinBuildings },
  {
    draws: (b) => b.kind === 'tesla',
    prepare: loadTeslaArt,
    prepared: teslaArtLoaded,
    preload: preloadTeslas,
  },
  {
    draws: (b) => b.kind === 'bombtower',
    prepare: loadBombTowerArt,
    prepared: bombTowerArtLoaded,
    preload: preloadBombTowers,
  },
  WIZARD_TOWER_FAMILY,
  {
    draws: (b) => b.kind === 'airsweeper',
    preload: preloadSweepers,
    prepare: loadSweeperArt,
    prepared: sweeperArtLoaded,
  },
  MORTAR_FAMILY,
  {
    draws: (b) => b.kind === 'clancastle',
    preload: preloadCastles,
    prepare: loadCastleArt,
    prepared: castleArtLoaded,
  },
  {
    draws: (b) => b.kind === 'inferno',
    needed: (model) =>
      !!model.battle?.nativeTroopDamageRamp &&
      (model.battle.remaining.infernodragon > 0 ||
        model.battle.units.some((u) => u.kind === 'infernodragon')),
    preload: preloadInfernos,
    prepare: loadInfernoArt,
    prepared: infernoArtLoaded,
  },
  {
    draws: (b) => b.kind === 'darkdrill',
    prepare: loadDarkDrillArt,
    prepared: darkDrillArtLoaded,
    preload: preloadDarkDrills,
  },
  {
    draws: (b) => b.kind === 'seekingairmine',
    preload: preloadSeekingMines,
    prepare: loadSeekingMineArt,
    prepared: seekingMineArtLoaded,
  },
  {
    draws: (b) => b.npc === 'shrink-trap',
    preload: preloadShrinkTraps,
    prepare: loadShrinkArt,
    prepared: shrinkArtLoaded,
  },
  {
    // Ghost Traps reuse these coffins even in villages with no ordinary Skeleton Trap.
    draws: (b) => b.kind === 'skeletontrap' || b.npc === 'ghost-trap',
    preload: (scene) => {
      for (const level of SKELETON_ART_TIERS) {
        const art = skeletonTrapArt(level);
        scene.load.spritesheet(art.texture, art.asset, {
          frameWidth: art.frameWidth,
          frameHeight: art.frameHeight,
          endFrame: art.frames - 1,
        });
        for (const mode of ['ground', 'air', 'spent'] as const)
          scene.load.image(skeletonTrapTexture(mode, level), skeletonTrapAsset(mode, level));
      }
    },
  },
];
/**
 * Fetches the graphs of the families the home village draws, before the scene's synchronous
 * preload queues their textures. One that fails simply loads on demand later.
 */
export async function prepareHomeArt(buildings: Building[]) {
  const preparing = Promise.allSettled(
    ART_FAMILIES.filter((family) => family.prepare && buildings.some(family.draws)).map((family) =>
      family.prepare!(),
    ),
  );
  // The scene can start with portraits while a stalled graph finishes in the background.
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, HOME_ART_WAIT_MS);
    void preparing.then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}
/** A kind's base (Level 1) fallback sprite, keyed by the kind itself. */
const baseAsset = (kind: string) =>
  kind === 'darkdrill' ? '/assets/buildings/darkdrill.webp' : asset(kind);
export const WORLD = {
  left: 896 - MAP_SIZE * TILE_HALF_WIDTH,
  width: MAP_SIZE * TILE_WIDTH,
  height: MAP_SIZE * TILE_HEIGHT + 299,
  ox: 896,
  oy: 112,
  tw: TILE_WIDTH,
  th: TILE_HEIGHT,
};
const FULL_MAP_WORLD = {
  ...WORLD,
  left: 896 - FULL_MAP_SIZE * TILE_HALF_WIDTH,
  width: FULL_MAP_SIZE * TILE_WIDTH,
  height: FULL_MAP_SIZE * TILE_HEIGHT + 299,
};
export const iso = (x: number, y: number) =>
  new Phaser.Math.Vector2(WORLD.ox + (x - y) * TILE_HALF_WIDTH, WORLD.oy + (x + y) * TILE_HALF_HEIGHT);
/** Non-allocating `iso` for hot loops: writes into and returns `out`. */
export const isoInto = <T extends { x: number; y: number }>(out: T, x: number, y: number) => {
  out.x = WORLD.ox + (x - y) * TILE_HALF_WIDTH;
  out.y = WORLD.oy + (x + y) * TILE_HALF_HEIGHT;
  return out;
};
export { typingTarget } from '../ui/keyboard';
export const uniso = (x: number, y: number) => ({
  x: ((x - WORLD.ox) / TILE_HALF_WIDTH + (y - WORLD.oy) / TILE_HALF_HEIGHT) / 2,
  y: ((y - WORLD.oy) / TILE_HALF_HEIGHT - (x - WORLD.ox) / TILE_HALF_WIDTH) / 2,
});
/**
 * Classic troops draw walk sheets (128 px cells); the rest draw native art or a stand-in.
 * Only they have one: spawned units, heroes and pets share the troop table but no sheet, and
 * asking for theirs fetched a page that does not decode as an image.
 */
const WALK_FRAMES = { frameWidth: 128, frameHeight: 128 };

// The ordinary Home Village overlay warms the ground on the restricted side of its outline.
const HOME_BOUNDARY_BANDS = [[5, 0xca643b, 0.28], [2, 0xa44c35, 0.65]] as const;
const BATTLE_BOUNDARY_BANDS = [[8, 0xff362e, 0.24], [2.5, 0xff5247, 0.96]] as const;
// Broad, warm shoulder and a darker center measured across the published NPC1 border.
const PAYBACK_BOUNDARY_BANDS = [
  [13, 0xd26d4b, 0.11], [8, 0xd26d4b, 0.24], [4.8, 0x8f5b33, 0.45], [2.9, 0x8f5b33, 0.50],
] as const;
const WALK_SHEET_KINDS: ReadonlySet<string> = new Set(PRE_EXPANSION_TROOP_KEYS);
const hasWalkSheet = (kind: string) => WALK_SHEET_KINDS.has(kind);
const walkSheetUrl = (kind: string) =>
  walkAsset(kind).replace('.webp', `${troopArt(kind as TroopKind).version}.webp`);

export class VillageScene extends Phaser.Scene {
  model: GameModel;
  audio: AudioManager;
  obstacleSprites = new Map<number, Phaser.GameObjects.Image>();
  decorationSprites = new Map<number, Phaser.GameObjects.Image>();
  /** Battle traps with a state when the scene last synced in full (see syncTraps). */
  private trapsSynced = new Set<number>();
  /** The Trader's camp and the Super Troop building, by object id. */
  villageObjectSprites = new Map<string, Phaser.GameObjects.Image>();
  private decorationGhost?: Phaser.GameObjects.Image;
  /** The ghost of a shoveled obstacle being moved. */
  private obstacleGhost?: Phaser.GameObjects.Image;
  sprites = new Map<number, Phaser.GameObjects.Image>();
  unitSprites = new Map<number, Phaser.GameObjects.Image>();
  bubbles = new Map<number, Phaser.GameObjects.Image>();
  /** Ground-level markings that buildings must sit on top of. */
  private groundMarks!: Phaser.GameObjects.Graphics;
  private overlay!: Phaser.GameObjects.Graphics;
  private selectedWallTiles?: Phaser.GameObjects.Graphics;
  private homeRange?: Phaser.GameObjects.Image;
  private drawnTacticalTargets?: GameModel['tacticalTargets'];
  private tacticalRings?: Phaser.GameObjects.Container;
  private tacticalLabels?: HTMLDivElement;
  private tacticalTransform = '';
  private mortarBlindSpot?: Phaser.GameObjects.Image;
  private detail!: Phaser.GameObjects.Graphics;
  private defenderMarkers!: Phaser.GameObjects.Graphics;
  private unitBars!: Phaser.GameObjects.Graphics;
  private ghost?: Phaser.GameObjects.Image;
  wallGhosts = new Map<number, Phaser.GameObjects.Image>();
  private wallGhostLinks?: Phaser.GameObjects.Graphics;
  private wallRowPreview?: { buildings: Building[]; valid: boolean };
  private wallDragOffset?: { x: number; y: number };
  private mode = '';
  private homeCamera?: { x: number; y: number; zoom: number; recenter?: boolean };
  private renderedBattle: GameModel['battle'] = null;
  private renderedReplay: GameModel['replay'] = null;
  private lastRevision = -1;
  private cannonArtSeen = 0;
  private down?: {
    x: number;
    y: number;
    cx: number;
    cy: number;
    t: number;
    building?: { id: number; offsetX: number; offsetY: number };
    previewOffset?: { x: number; y: number };
    artBlocked: boolean;
    rejectedDeployment?: boolean;
    guideStep: GameModel['guideStep'];
    touchId?: number;
  };
  private dragged = false;
  /** Which role the current pointer gesture has committed to. */
  private gesture: 'none' | 'pan' | 'deploy' | 'drag-building' | 'drag-wall' | 'drag-preview' = 'none';
  /**
   * Momentum after a touch pan, the camera it last left (other moves end the glide) and when.
   * The glide runs on wall-clock time like the finger it continues: Phaser substitutes and caps
   * frame deltas on slow or throttled frames.
   */
  private fling = new PanFling();
  private flingCamera?: { x: number; y: number; zoom: number; t: number };
  private lastDeploy = { x: -99, y: -99 };
  /** Press-and-hold deployment: when the next troop of the held stream drops. */
  private holdNext = 0;
  private boundaryBattle: Battle | null = null;
  private boundaryShownAt = -Infinity;
  private boundary: { signature: number; edges: number[][] } = { signature: -1, edges: [] };
  /** Half-tile raster of the no-deploy zone, rebuilt with `boundary`. */
  private blockedGrid = new Uint8Array((FULL_MAP_SIZE * DEPLOY_CELLS_PER_TILE) ** 2);
  private terrain?: Phaser.GameObjects.Image;
  private fieldChecks?: Phaser.GameObjects.Container;
  previewHomeScenery?: (typeof HOME_SCENERIES)[number];
  private terrainMapSize = 0;
  private terrainWasHome = false;
  private get onHomeGround() {
    const battle = this.model.battle;
    return !battle || this.model.goblinRaid || battle.practice || !!((battle.ladder || battle.regularMatch) && battle.fixedHomeDeployment);
  }
  private get worldBounds() {
    return battleMapSize(this.model.battle) === FULL_MAP_SIZE ? FULL_MAP_WORLD : WORLD;
  }
  /** Presentation detail level for this frame (see RenderDetail); the simulation ignores it. */
  detailLevel = 0;
  private detailGovernor = new RenderDetail();
  /** CPU time of the previous frame's step and render submission, from the game loop events. */
  private frameStartedAt = NaN;
  private lastBusyMs = NaN;
  private pinch?: {
    first: Phaser.Input.Pointer;
    second: Phaser.Input.Pointer;
    distance: number;
    x: number;
    y: number;
  };
  private tick = 0;
  private renderClock = 0;
  private focusKeys!: Record<string, Phaser.Input.Keyboard.Key>;
  private paused = false;
  private mapInputBlocked = false;
  get uiBlocked() {
    return this.mapInputBlocked;
  }
  set uiBlocked(blocked: boolean) {
    if (blocked === this.mapInputBlocked) return;
    this.mapInputBlocked = blocked;
    if (blocked) this.cancelMapGesture();
  }
  private cancelMapGesture = () => {
    this.fling.stop();
    this.model.endDrag(true);
    this.down = undefined;
    this.gesture = 'none';
    this.dragged = false;
    this.pinch = undefined;
  };
  /** An explicit tray selection starts a new deployment gesture, including from a shortcut. */
  interruptDeploymentInput() {
    this.boundaryShownAt = performance.now();
    this.cancelMapGesture();
  }
  ready = false;
  onReady = () => {};
  onReveal = () => {};
  /** Download of the home village's native building art, started in `preload`. */
  private homeArt: Promise<void> = Promise.resolve();
  onSelect = () => {};
  /** A tap on the Trader's camp or the Super Troop building, for the HUD to open what it opens. */
  onVillageObject: (opens: VillageObjectDef['opens']) => void = () => {};
  /** Notifies the HUD when the placement ghost's viewport anchor changes. */
  onGhostScreen: (point: { x: number; y: number; valid: boolean } | null) => void = () => {};
  /** Pooled world-space nameplate centered above the selected building. */
  private nameplate?: Phaser.GameObjects.Text;
  private nameplateText = '';
  private producerLevelLabel?: Phaser.GameObjects.Text;
  private producerChargeMarks: Phaser.GameObjects.Image[] = [];
  /** Pooled world-space upgrade countdown labels keyed by building id. */
  private buildingSites = new Map<number, { meter: Phaser.GameObjects.Image; builder: Phaser.GameObjects.Image }>();
  private upgradeTimers = new Map<number, Phaser.GameObjects.Text>();
  /** Recent invalid-deploy world tap marker + timestamp for red X & border flash. */
  private invalidDrop?: { x: number; y: number; at: number };
  /** Short-lived expanding deploy chevrons/ripples on troop/hero drop. */
  private deployRipples: { x: number; y: number; at: number; color: number }[] = [];
  /** Last reported floating placement button screen coordinates (throttled). */
  private lastGhostScreen?: { x: number; y: number; valid: boolean } | null;
  /** Per-battle loot delta tracker for floating combat loot popups. */
  private battleLootSeen?: {
    battle: Battle;
    gold: number;
    elixir: number;
    dark: number;
    lastAt: number;
  };
  /** Cached home-village Scout View no-deploy boundary. */
  private scoutBoundary = { signature: NaN, edges: [] as number[][] };
  /** Callbacks waiting for Phaser to inject `events` (the HUD is built before the game boots). */
  private bootWaiters: (() => void)[] = [];
  /** Attribute boot errors to their family; release File references once the scene is created. */
  private bootFamilyFiles = new Map<Phaser.Loader.File, ArtFamily>();
  /** Runs `callback` once scene systems (events, cameras) exist: now, or when Phaser boots the scene. */
  whenBooted(callback: () => void) {
    if (this.sys?.events) callback();
    else this.bootWaiters.push(callback);
  }
  baseZoom = 1;
  private cameraViewport = { width: 0, height: 0, densityX: 1 };
  private wallNeighbors = new Map<number, number>();
  private wallLinkArtRevision = -1;
  wallLinks = new Map<
    string,
    {
      a: number;
      b: number;
      ax: number;
      ay: number;
      bx: number;
      by: number;
      px: number;
      py: number;
      qx: number;
      qy: number;
      /** The nearer wall draws this join when its native page is ready. */
      nativeLevel?: number;
      /** Baked link art, inside its row's container (see `wallLinkRow`). */
      image?: Phaser.GameObjects.Image;
    }
  >();
  /** Vector art baked once into shared texture pages (wall links, shadows, markers, effects). */
  private shapes!: ShapeAtlas;
  /** Per-frame unit shadows and fallback markers, ground-detail depth. */
  private unitMarks!: ShapePool;
  /** Trap arming dots, redrawn with the building pass. */
  private detailMarks!: ShapePool;
  /** Spell ring fills, just under the overlay strokes. */
  private auraFills!: ShapePool;
  /** Skeleton badges beside defender bars. */
  private defenderDots!: ShapePool;
  private interpolation = new RenderInterpolation((x, y, out) => isoInto(out, x, y));
  /** Bumped by every sync pass; the battle frame memo keys on it. */
  private syncCount = 0;
  /** Ruined buildings already restyled, so a destroy restyles only the new ruins. */
  private ruinSynced = new Set<number>();
  /** Scan for new ruins on the next frame (a destroy event arrived). */
  private ruinsDirty = false;
  private ruinScan: { battle: unknown; elapsed: number } = { battle: null, elapsed: NaN };
  /** Revision of the last `changed(true)` (resource ticks), for the cheap idle-village path. */
  private passiveRevision = -1;
  private pendingFx: FX[] = [];
  private pendingFxBattle: GameModel['battle'] = null;
  private armyPrefetchSignature = '';
  private projectilePrefetchSignature = '';
  private heroPrefetchSignature = '';
  private seekingMinePresentation!: SeekingMinePresentation;
  private bombTowerPresentation!: BombTowerPresentation;
  private wizardTowerPresentation!: WizardTowerPresentation;
  private sweeperPresentation!: SweeperPresentation;
  private mortarPresentation!: MortarPresentation;
  private garrisonPresentation!: GarrisonPresentation;
  private archerTowerProjectiles!: ArcherTowerProjectiles;
  private villageArcherTowers!: VillageArcherTowers;
  /** Per-level fallback sprites fetched on first use (see deferredTexture). */
  private deferredArt!: LazyTextures;
  private deploymentFeedbackView!: DeploymentFeedbackView;
  private paybackResidents!: PaybackResidents;
  private paybackTorches!: PaybackTorches;
  /** Kinds whose base sprite the boot left for first use: the village owns none of them. */
  private deferredBases = new Set<string>();
  private heroNativePresentation!: HeroNativePresentation;
  private troopNativePresentation!: TroopNativePresentation;
  private villageNativePresentation!: VillageNativePresentation;
  private decorationNativePresentation!: DecorationNativePresentation;
  private nativeEffectPacks!: NativeArtPacks<NativeArtPack>;
  private overgrowthPresentation!: OvergrowthPresentation;
  private freezeSpellPresentation!: FreezeSpellPresentation;
  private jumpSpellPresentation!: JumpSpellPresentation;
  private fieldSpellPresentations = new Map<string, NativeSpellCastPresentation>();
  private recallPresentation!: NativeRecallPresentation;
  private reviveTargets!: ReviveTargetPresentation;
  private nativeProjectiles!: NativeProjectilePresentation;
  private nativeDefenses!: NativeDefensePresentation;
  private darkDrillPresentation!: DarkDrillPresentation;
  private infernoPresentation!: InfernoPresentation;
  private castlePresentation!: CastlePresentation;
  private cannonPresentation!: CannonPresentation;
  private defenderSprites = new Map<number, Phaser.GameObjects.Image>();
  private ambientUnits: Phaser.GameObjects.Image[] = [];
  private campActors: CampActor[] = [];
  private campViews = new Map<string, Phaser.GameObjects.Image>();
  private campShadows!: Phaser.GameObjects.Graphics;
  private campSignature = '';
  private campTime = 0;
  private collectionEffects!: CollectionEffects;
  private combatEffects!: CombatEffects;
  private santaPresentation!: SantaPresentation;
  private shrinkTrapPresentation!: ShrinkTrapPresentation;
  private goblinBuildingPresentation!: GoblinBuildingPresentation;
  private darkStoragePresentation!: DarkStoragePresentation;
  private xbowPresentation!: XbowPresentation;
  private teslaPresentation!: TeslaPresentation;
  /** Inert until the late campaign art loads; see `loadLateAssets`. */
  private lateCampaign: Pick<
    LateCampaignPresentation,
    'handles' | 'bounds' | 'render' | 'clear' | 'destroy'
  > = INERT_LATE_CAMPAIGN;
  private lateCampaignFactory?: () => LateCampaignPresentation;
  private lateAssets?: Promise<void>;
  private lateRequest?: LateArtRequest;
  lateAssetsReady = false;
  /** Attempted building families; a failed page keeps its fallback until its retry. */
  private lateBuildingCoverage = 0;
  private lateBuildingKeys = new Map<number, Set<string>>();
  private lateCharactersReady = false;
  private lateAllCharactersReady = false;
  private lateCharacterAnimations = new Set<string>();
  private lateCharacterRevision = 0;
  private lateCharacterDemand = {
    battle: null as Battle | null,
    animations: new Set<string>() as ReadonlySet<string>,
    revision: -1,
    ready: false,
  };
  private lateArtLoading = false;
  private lateArtFailure?: { attempts: number; retryAt: number; module: boolean };
  private lateBattle: { battle: GameModel['battle']; needed: boolean; mask: number } = {
    battle: null,
    needed: false,
    mask: 0,
  };
  private cameraShake!: CameraShakeLayer;
  private effectTimeline = new EffectTimeline();
  private reducedCombatMotion = false;
  /** Pooled spark dots; live count is capped so heavy fights cannot spawn thousands of Arcs. */
  // Sparks are baked-dot images: Arc shapes each flush the batch (a filled path per dot).
  private sparkPool: Phaser.GameObjects.Image[] = [];
  private liveSparks = new Set<Phaser.GameObjects.Image>();
  constructor(model: GameModel, audio: AudioManager) {
    super('village');
    this.model = model;
    this.audio = audio;
  }
  preload() {
    preloadCollectionEffects(this);
    this.load.image('mortar-range', '/assets/hud-native/mortar-range.webp');
    this.load.image('tactical-range', '/assets/hud-native/tactical-range.webp');
    this.load.image('home-defense-range', '/assets/hud-native/defense-range.webp');
    const progress = resourceJobs.faces.progress;
    this.load.spritesheet('producer-job-progress', '/assets/hud-native/job-progress.webp', {
      frameWidth: progress.width, frameHeight: progress.height, endFrame: progress.frames - 1,
    });
    this.load.json('payback-guide', '/assets/payback/tap-guide.json');
    for (const state of ['on', 'off'])
      this.load.image('producer-charge-' + state, '/assets/hud-native/producer-charge-' + state + '.webp');
    const master = resourceJobs.faces.masterBuilder;
    this.load.spritesheet('master-builder-work', '/assets/hud-native/job-master-builder.webp', {
      frameWidth: master.width, frameHeight: master.height, endFrame: master.frames - 1,
    });
    this.load.spritesheet('opening-builder', '/assets/hud-native/build-worker.webp', { frameWidth: 64, frameHeight: 64 });
    for (const face of ['up_left', 'up_right', 'down_left', 'down_right'])
      this.load.image('place-' + face, '/assets/hud-native/place-move_arrow_' + face + '.webp');
    this.bootFamilyFiles.clear();
    for (const callback of this.bootWaiters.splice(0)) callback();
    // The home village's native building art is fetched outside the Phaser loader; start it now
    // so it downloads alongside the preload instead of popping in after the village appears.
    this.homeArt = prefetchVillageArt(this.model.buildings);
    // Cannon pages are heavy; they bundle in after startup (see loadHeavyArt) with fallback
    // sprites covering. Defense families the home village does not own (X-Bow and Santa
    // included) load when something first draws them (see loadFamilies).
    const home = this.model.buildings;
    this.deferredFamilies = [];
    // A family whose graph could not be fetched before boot joins the on-demand ones.
    for (const family of ART_FAMILIES)
      if (
        (home.some(family.draws) || family.needed?.(this.model)) &&
        (family.prepared?.() ?? true)
      ) {
        const queued = new Set(this.load.list);
        family.preload(this, undefined, home);
        for (const file of this.load.list)
          if (!queued.has(file)) this.bootFamilyFiles.set(file, family);
      } else this.deferredFamilies.push(family);
    this.load.image('cannon', '/assets/buildings/cannon.webp');
    // Level 1 too: a tower bought from the Shop draws natively from its first frame.
    preloadVillageArcherTowers(this, [
      1,
      ...home.filter((b) => b.kind === 'archertower').map((b) => b.level),
    ]);
    for (const file of this.load.list)
      if (/^archer-tower-(body|resident):mesh:/.test(file.key)) markRecoverableBootImage(file);
    // Per-level fallback sprites: Level 1 and the home village's own levels load now; any other
    // level loads when something first draws it (see deferredTexture), as Level 1 meanwhile.
    const owned = (kind: string) =>
      home.filter((b) => b.kind === kind && !b.npc).map((b) => b.level);
    for (const level of new Set([1, ...owned('wall')].map((l) => wallArt(l).level)))
      this.load.image(wallTexture(level), asset('wall', level));
    for (const level of new Set(owned('camp').map((l) => Math.min(8, Math.max(1, l)))))
      if (level > 1) this.load.image(campTexture(level), asset('camp', level));
    // Hero portraits stand in until a hero's native atlas arrives: the village's own heroes'
    // load now, the rest when one is deployed. Campaign scenery loads when a battle shows it.
    for (const kind of HERO_KINDS)
      if (this.model.heroProgress(kind))
        this.load.image(`hero-fallback-${kind}`, heroPortraitImage(kind));
    this.load.image('terrain', classicScenery.image.path);
    const [frameWidth, frameHeight] = collectionBubbles.frameSize;
    this.load.spritesheet('collection-bubbles', collectionBubbles.path, { frameWidth, frameHeight });
    // Base sprites only for the kinds the village owns; the Shop's other kinds, and those a
    // battle brings, load when something first draws them (see deferredTexture).
    const ownedKinds = new Set(home.filter((b) => !b.npc).map((b) => b.kind as string));
    this.deferredBases = new Set();
    for (const k of Object.keys(BUILDINGS)) {
      // Late campaign kinds render from their own per-level art, loaded with the late families.
      if (hasLateArt(k)) continue;
      // The per-level wall preload already owns its shared Level 1/base texture.
      if (k !== 'mortar' && k !== 'cannon' && k !== 'wall') {
        if (ownedKinds.has(k)) this.load.image(k, baseAsset(k));
        else this.deferredBases.add(k);
      }
      if (
        k !== 'wall' &&
        k !== 'mortar' &&
        k !== 'cannon' &&
        k !== 'camp' &&
        !BUILDINGS[k as keyof typeof BUILDINGS].singleArtwork &&
        owned(k).some((level) => level >= TIER3_LEVEL)
      )
        this.load.image(`${k}-tier3`, asset(k, TIER3_LEVEL));
    }
    // The Crafting Station's defenses likewise: only those the village's stations show.
    for (const building of home) {
      if (!building.crafted) continue;
      const tier = craftedArtTier(building.crafted, building.craftedModules?.[building.crafted]);
      this.load.image(craftedTexture(building.crafted, tier), craftedArt(building.crafted, tier));
    }
    // Walk sheets of the classic troops the village's army holds: they walk around its camps.
    // The others load when a camp or a battle first shows one (see walkSheet); the dev server
    // loads them all, as it does every art family.
    for (const k of TROOP_KEYS)
      if (hasWalkSheet(k) && (EAGER_FAMILIES || this.model.state.army[k] > 0))
        this.load.spritesheet(`${k}-walk`, walkSheetUrl(k), WALK_FRAMES);
    // Extra / siege / super troops have no walk spritesheet and no scene texture: battle and
    // camp sprites fall back to the transparent `troop-fallback` texture (plus a ground marker)
    // until the native mesh is ready, and the HUD shows their roster portraits as plain images.
    // Loading those 62 portraits here cost 4.4 MB of boot download that nothing drew. Nor does
    // the scene draw the classic troops' portraits, the spell icons or the King's portrait (the
    // HUD shows them as images), so they are not scene textures either.
    this.load.image('flag', asset('flag'));
    // The client's obstacle portraits for the kinds the village has; regrown kinds load later.
    for (const d of new Set(this.model.obstacles.map((o) => OBSTACLES[o.kind])))
      this.load.image(d.texture, '/' + d.art.path);
    // Likewise the decorations it has placed; one bought later loads when it first draws.
    for (const d of new Set(this.model.decorations.map((v) => DECORATIONS[v.kind])))
      this.load.image(d.texture, '/' + d.art.path);
    // LoaderPlugin survives scene restarts: drop prior handlers before re-adding.
    this.load.off('progress');
    this.load.off('loaderror');
    const onProgress = (p: number) => {
      const bar = document.querySelector<HTMLElement>('#load-progress');
      if (bar) bar.style.width = `${Math.round(p * 100)}%`;
    };
    const terrainWaiting = setTimeout(() => {
      if (!this.textures.exists('terrain')) this.offerTerrainRetry(false);
    }, TERRAIN_RETRY_OFFER_MS);
    const terrainLoaded = () => {
      clearTimeout(terrainWaiting);
      const retry = document.querySelector('#retry-terrain');
      if (!retry) return;
      retry.remove();
      const label = document.querySelector('#load-label');
      if (label) label.textContent = 'Preparing your village…';
    };
    const onLoadError = (file: Phaser.Loader.File) => {
      if (file.key === 'terrain') {
        clearTimeout(terrainWaiting);
        this.offerTerrainRetry(true);
        return;
      }
      const retrying = this.deferFailedBootFamily(file) || isRecoverableBootImage(file);
      const label = document.querySelector('#load-label');
      if (label && !document.querySelector('#retry-terrain'))
        label.textContent = retrying
          ? 'Some village art could not load. It will retry automatically.'
          : 'An asset could not load. Please refresh to retry.';
    };
    this.load.on('progress', onProgress);
    this.load.on('loaderror', onLoadError);
    this.load.once('filecomplete-image-terrain', terrainLoaded);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      clearTimeout(terrainWaiting);
      this.load.off('filecomplete-image-terrain', terrainLoaded);
      this.bootFamilyFiles.clear();
      this.load.off('progress', onProgress);
      this.load.off('loaderror', onLoadError);
    });
  }
  private offerTerrainRetry(failed: boolean) {
    const loading = document.querySelector('#loading');
    if (!loading) return;
    const label = loading.querySelector('#load-label');
    if (label)
      label.textContent = failed
        ? 'Your village terrain could not load. Try again when the connection is available.'
        : 'Your village terrain is taking longer to load. You can wait or try again.';
    if (loading.querySelector('#retry-terrain')) return;
    const retry = document.createElement('button');
    retry.id = 'retry-terrain';
    retry.className = 'game-btn stone';
    retry.textContent = 'Try again';
    retry.onclick = () => window.location.reload();
    loading.append(retry);
  }
  private deferFailedBootFamily(file: Phaser.Loader.File) {
    const family = this.bootFamilyFiles.get(file);
    if (!family) return false;
    if (!this.deferredFamilies.includes(family)) this.deferredFamilies.push(family);
    if (!this.failedFamilies.has(family))
      this.failedFamilies.set(family, {
        attempts: 1,
        retryAt: performance.now() + artRetryDelay(1),
      });
    this.trackBootFamilyTextures(family);
    return true;
  }
  private trackBootFamilyTextures(family: ArtFamily) {
    // A later retry queues only missing files. Keep every boot image, so successful
    // and recovered families can both release all their pages when no longer needed.
    const keys = [...this.bootFamilyFiles]
      .filter(
        ([owned, owner]) =>
          owner === family && (owned.type === 'image' || owned.type === 'spritesheet'),
      )
      .map(([owned]) => owned.key);
    this.trackFamilyTextures(family, keys);
  }
  private trackFamilyTextures(family: ArtFamily, keys: string[]) {
    // Per-level portraits may arrive through LazyTextures after the native batch. Own their
    // keys before they arrive too, so releasing a family also releases those later uploads.
    if (family === MORTAR_FAMILY) keys = [...keys, ...MORTAR_ART_LEVELS.map(mortarTexture)];
    if (family === WIZARD_TOWER_FAMILY)
      keys = [
        ...keys,
        ...WIZARD_TOWER_ART_LEVELS.filter((level) => level > 1).map(wizardTowerTexture),
      ];
    if (family === XBOW_FAMILY)
      keys = [
        ...keys,
        ...XBOW_LEVELS.flatMap(({ level }) => [xbowTexture(level), xbowTexture(level, 'both')]),
      ];
    if (family === GARRISON_SHARED_FAMILY || family === GARRISON_DRAGON_FAMILY) {
      const art = family === GARRISON_SHARED_FAMILY ? commonDeathArt() : characterArt('Dragon7');
      const shared = Object.keys(art.graph.textures).map((id) => nativeMeshTexture(art.prefix, id));
      keys = [...keys, ...shared];
      // The late character batch may have loaded these first. Transfer release ownership
      // even when Phaser borrows resident pages instead of adding files to its queue.
      const sharedKeys = new Set(shared);
      this.lateTextureKeys = this.lateTextureKeys.filter((key) => !sharedKeys.has(key));
      this.lateCharacterKeys = this.lateCharacterKeys.filter((key) => !sharedKeys.has(key));
    }
    this.familyTextures.set(family, [
      ...new Set([...(this.familyTextures.get(family) ?? []), ...keys]),
    ]);
  }
  create() {
    if (!this.textures.exists('terrain')) {
      this.offerTerrainRetry(true);
      return;
    }
    this.collectionEffects = new CollectionEffects(this);
    const bootFamilies = ART_FAMILIES.filter((family) => !this.deferredFamilies.includes(family));
    for (const family of bootFamilies) {
      this.trackBootFamilyTextures(family);
      this.loadedFamilies.add(family);
      this.deferredFamilies.push(family);
    }
    this.bootFamilyFiles.clear();
    configureQuadRendering(this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer);
    holdFilterContexts(this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer);
    useFastDepthSort(this);
    useFastVisibleChildren(this);
    // Frame CPU time feeds the detail governor: pre-step to post-render, not the vsync interval.
    const frameStart = () => {
      this.frameStartedAt = performance.now();
    };
    const frameEnd = () => {
      this.lastBusyMs = performance.now() - this.frameStartedAt;
    };
    this.game.events.on('prestep', frameStart);
    this.game.events.on('postrender', frameEnd);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('prestep', frameStart);
      this.game.events.off('postrender', frameEnd);
    });
    // Transparent 1x1 fallback for troops without a walk sheet (TH8+ / siege /
    // super). Keeps the sprite pipeline alive without ever showing a roster card.
    if (!this.textures.exists('troop-fallback')) {
      const canvas = this.textures.createCanvas('troop-fallback', 2, 2);
      if (canvas) {
        const ctx = canvas.getContext();
        ctx.clearRect(0, 0, 2, 2);
        canvas.refresh();
      }
    }
    this.terrain = this.add.image(0, 0, 'terrain').setDepth(-1000);
    this.groundMarks = this.add.graphics().setDepth(-850);
    this.campShadows = this.add.graphics().setDepth(-840);
    this.detail = this.add.graphics().setDepth(5000);
    // Attacker bars share the defender bar layer so flyers (7500 band) never cover them.
    this.defenderMarkers = this.add.graphics().setDepth(7600);
    this.unitBars = this.add.graphics().setDepth(7600);
    // Selection, footprint and grid overlays sit above home flying camp units (6500).
    this.overlay = this.add.graphics().setDepth(6600);
    this.shapes = new ShapeAtlas(this, 'scene-shapes');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shapes.destroy());
    this.unitMarks = new ShapePool(this, 5000);
    this.detailMarks = new ShapePool(this, 5000);
    this.auraFills = new ShapePool(this, 6599);
    this.defenderDots = new ShapePool(this, 7600);
    this.combatEffects = new CombatEffects(
      this,
      (config) => this.animateEffect(config),
      this.shapes,
    );
    this.santaPresentation = new SantaPresentation(this, this.audio);
    this.shrinkTrapPresentation = new ShrinkTrapPresentation(this, this.audio);
    this.goblinBuildingPresentation = new GoblinBuildingPresentation(this);
    this.xbowPresentation = new XbowPresentation(this, this.audio);
    this.teslaPresentation = new TeslaPresentation(this, this.audio);
    this.bombTowerPresentation = new BombTowerPresentation(this, this.audio);
    this.wizardTowerPresentation = new WizardTowerPresentation(this, this.audio);
    this.sweeperPresentation = new SweeperPresentation(this, this.audio);
    this.mortarPresentation = new MortarPresentation(this, this.audio, () =>
      this.loadedFamilies.has(MORTAR_FAMILY),
    );
    this.nativeEffectPacks = new NativeArtPacks<NativeArtPack>(this);
    this.darkStoragePresentation = new DarkStoragePresentation(this, this.nativeEffectPacks);
    this.garrisonPresentation = new GarrisonPresentation(this, this.audio, this.nativeEffectPacks);
    this.castlePresentation = new CastlePresentation(this);
    this.infernoPresentation = new InfernoPresentation(this, this.audio);
    this.deferredArt = new LazyTextures(this);
    this.deploymentFeedbackView = new DeploymentFeedbackView(this, this.deferredArt);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.deploymentFeedbackView.clear());
    this.paybackResidents = new PaybackResidents(this, this.deferredArt);
    this.paybackTorches = new PaybackTorches(this, this.deferredArt);
    this.archerTowerProjectiles = new ArcherTowerProjectiles(this, this.deferredArt);
    this.archerTowerProjectiles.prefetch();
    this.villageArcherTowers = new VillageArcherTowers(this, this.audio);
    this.darkDrillPresentation = new DarkDrillPresentation(this, this.audio);
    this.heroNativePresentation = new HeroNativePresentation(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.heroNativePresentation.destroy());
    this.troopNativePresentation = new TroopNativePresentation(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.troopNativePresentation.destroy());
    this.villageNativePresentation = new VillageNativePresentation(
      this,
      (message) => this.model.notify(message),
      (resource) => this.model.state[resource] / Math.max(1, this.model.resourceCap(resource)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.villageNativePresentation.destroy());
    this.decorationNativePresentation = new DecorationNativePresentation(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.decorationNativePresentation.destroy(),
    );
    this.recallPresentation = new NativeRecallPresentation(this, this.nativeEffectPacks);
    this.reviveTargets = new ReviveTargetPresentation(this, this.nativeEffectPacks);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.reviveTargets.destroy());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.recallPresentation.destroy());
    for (const [name, config] of Object.entries(FIELD_SPELL_PROFILES))
      this.fieldSpellPresentations.set(
        name,
        new NativeSpellCastPresentation(
          this,
          this.nativeEffectPacks,
          name,
          config.key in SPELLS ? (config.key as SpellKind) : undefined,
          config.levels,
          name === 'IceGolemFreeze' || name === 'IceGolemFreeze_DEF'
            ? { troop: 'icegolem', side: name === 'IceGolemFreeze' ? 'attack' : 'defense' }
            : undefined,
        ),
      );
    this.jumpSpellPresentation = new JumpSpellPresentation(this, this.nativeEffectPacks);
    this.fieldSpellPresentations.set(
      METEOR_STAFF_SPELL,
      new NativeSpellCastPresentation(
        this,
        this.nativeEffectPacks,
        METEOR_STAFF_SPELL,
        undefined,
        METEOR_STAFF_PROFILES,
        METEOR_STAFF_CARRIED,
      ),
    );
    this.freezeSpellPresentation = new FreezeSpellPresentation(this, this.nativeEffectPacks);
    this.overgrowthPresentation = new OvergrowthPresentation(this, this.nativeEffectPacks);
    this.nativeProjectiles = new NativeProjectilePresentation(this, this.nativeEffectPacks);
    this.nativeDefenses = new NativeDefensePresentation(this, this.nativeEffectPacks);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.overgrowthPresentation.destroy();
      this.freezeSpellPresentation.destroy();
      this.jumpSpellPresentation.destroy();
      for (const view of this.fieldSpellPresentations.values()) view.destroy();
      this.nativeProjectiles.destroy();
      this.nativeDefenses.destroy();
      this.nativeEffectPacks.destroy();
    });
    this.cannonPresentation = new CannonPresentation(this, this.audio);
    this.seekingMinePresentation = new SeekingMinePresentation(this, this.audio);
    // Families the boot preload carried (the home village draws them) have already landed.
    for (const family of bootFamilies) this.familyLanded(family, false);
    // Source shakes are pure functions of battle time: sample them once per tick, not on every
    // camera preRender (each one walks and sorts its event table).
    const shakeMemo = {
      battle: null as GameModel['battle'],
      elapsed: NaN,
      reduced: false,
      replay: false,
      offset: { x: 0, y: 0 },
    };
    this.cameraShake = new CameraShakeLayer(this.cameras.main, () => {
      const battle = this.model.battle,
        reduced = this.model.reducedMotion,
        replay = !!this.model.replay;
      if (!battle) return ZERO;
      const elapsed = battle.finished ? this.effectClock(battle, true) : battle.elapsed;
      if (
        shakeMemo.battle !== battle ||
        shakeMemo.elapsed !== elapsed ||
        shakeMemo.reduced !== reduced ||
        shakeMemo.replay !== replay
      ) {
        shakeMemo.battle = battle;
        shakeMemo.elapsed = elapsed;
        shakeMemo.reduced = reduced;
        shakeMemo.replay = replay;
        combineShakes(
          [
            teslaRevealShake(battle, reduced, replay),
            bombTowerShake(battle, reduced, replay),
            seekingMineShake(battle, reduced, replay),
            mortarShake(battle, reduced, replay),
            infernoShake(battle, reduced, replay),
            infernoDragonShake(battle, reduced, replay),
            fireballShake(battle, reduced, replay, elapsed),
            electroBootsShake(battle, reduced, replay, elapsed),
            meteorStaffShake(battle, reduced, replay, elapsed),
          ],
          shakeMemo.offset,
        );
      }
      return shakeMemo.offset;
    });
    window.addEventListener('online', this.retryArtNow);
    for (const type of IDLE_WAKE_EVENTS)
      window.addEventListener(type, this.wake, { passive: true });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('online', this.retryArtNow);
      for (const type of IDLE_WAKE_EVENTS) window.removeEventListener(type, this.wake);
      this.combatEffects.clear();
      this.effectTimeline.clear();
      this.santaPresentation.destroy();
      this.shrinkTrapPresentation.destroy();
      this.xbowPresentation.destroy();
      this.darkStoragePresentation.destroy();
      this.goblinBuildingPresentation.destroy();
      this.paybackTorches.clear();
      this.paybackResidents.clear();
      this.teslaPresentation.destroy();
      this.lateCampaign.destroy();
      this.bombTowerPresentation.destroy();
      this.wizardTowerPresentation.destroy();
      this.sweeperPresentation.destroy();
      this.mortarPresentation.destroy();
      this.garrisonPresentation.clear();
      this.castlePresentation.clear();
      this.infernoPresentation.clear();
      this.darkDrillPresentation.clear();
      this.villageNativePresentation.clear();
      this.troopNativePresentation.clear();
      this.heroNativePresentation.clear();
      this.villageArcherTowers.clear();
      this.archerTowerProjectiles.clear();
      this.paybackGuide?.destroy();
      this.cannonPresentation.destroy();
      this.seekingMinePresentation.destroy();
      this.cameraShake.destroy();
    });
    this.drawField();
    this.decorate();
    this.syncTerrain();
    this.cameras.main.setBackgroundColor('#50683d');
    this.resetCamera();
    const onResize = () => this.resizeCamera();
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.collectionEffects.clear();
      this.scale.off('resize', onResize);
    });
    this.input.addPointer(2);
    // No global key capture: Phaser would preventDefault these keys at window level,
    // so HUD text fields could not receive w/a/s/d and range sliders ignored arrows.
    // (The body never scrolls, so uncaptured arrows move nothing but the camera.)
    this.focusKeys = this.input.keyboard!.addKeys(
      [...CAMERA_KEYS.map((k) => k.toUpperCase()), 'UP', 'DOWN', 'LEFT', 'RIGHT'].join(','),
      false,
    ) as Record<string, Phaser.Input.Keyboard.Key>;
    const pinchDistance = (first: Phaser.Input.Pointer, second: Phaser.Input.Pointer) =>
      Math.hypot(
        (first.x - second.x) / this.scale.displayScale.x,
        (first.y - second.y) / this.scale.displayScale.y,
      );
    const onPointerDown = (p: Phaser.Input.Pointer) => {
      // A finger on the map catches a gliding camera; a second one makes the gesture a pinch,
      // which clears the pan's samples so it ends without momentum.
      this.fling.stop();
      if (this.uiBlocked || this.contextGone() || this.pinch) return;
      const otherTouch = p.wasTouch
        ? this.input.manager.pointers.find((other) => other !== p && other.isDown && other.wasTouch)
        : undefined;
      if (otherTouch) {
        // Consume the tap and measure the spread before the first move samples it.
        cancelGesture();
        this.pinch = {
          first: otherTouch, second: p, distance: pinchDistance(otherTouch, p),
          x: (otherTouch.x + p.x) / 2, y: (otherTouch.y + p.y) / 2,
        };
        return;
      }
      // Pointer input takes over from the keyboard map cursor.
      if (this.keyCursor) this.toggleKeyCursor(false);
      this.audio.unlock();
      const world = this.cameras.main.getWorldPoint(p.x, p.y),
        grid = uniso(world.x, world.y);
      this.wallDragOffset = undefined;
      const move = this.model.wallMove;
      if (
        move &&
        this.model.wallPreview.some(
          (w) =>
            (Math.floor(grid.x) === w.x && Math.floor(grid.y) === w.y) ||
            this.wallGhosts.get(w.id)?.getBounds().contains(world.x, world.y),
        )
      )
        this.wallDragOffset = { x: move.x - Math.floor(grid.x), y: move.y - Math.floor(grid.y) };
      if (!move && this.model.wallAxis) {
        const row = this.model.selectedWalls;
        const grabbed = this.pickBuilding(world.x, world.y, grid);
        const anchor = row.find(wall => wall.id === this.model.selected);
        if (anchor && grabbed && row.some(wall => wall.id === grabbed.id))
          this.wallDragOffset = { x: anchor.x - Math.floor(grid.x), y: anchor.y - Math.floor(grid.y) };
      }
      const held =
        this.model.editing && !this.model.placement && !move && !this.wallDragOffset
          ? this.pickBuilding(world.x, world.y, grid)
          : undefined;
      const preview = this.model.openingPlacementPreview;
      const onPreview = preview && grid.x >= preview.x && grid.y >= preview.y &&
        grid.x < preview.x + BUILDINGS[this.model.placement!].size && grid.y < preview.y + BUILDINGS[this.model.placement!].size;
      this.down = {
        x: p.x,
        y: p.y,
        cx: this.cameras.main.scrollX,
        cy: this.cameras.main.scrollY,
        t: performance.now(),
        previewOffset: onPreview ? { x: preview.x - Math.floor(grid.x), y: preview.y - Math.floor(grid.y) } : undefined,
        building: held
          ? { id: held.id, offsetX: held.x - grid.x, offsetY: held.y - grid.y }
          : undefined,
        artBlocked: !!this.model.battle && this.battleArtPending(),
        guideStep: this.model.guideStep,
        touchId: p.wasTouch ? p.identifier : undefined,
      };
      this.dragged = false;
      this.gesture = 'none';
      this.lastDeploy = { x: -99, y: -99 };
      this.holdNext = 0;
      if (held) {
        this.model.beginDrag();
        this.model.selected = held.id;
        this.model.changed();
        const dragged = this.model.buildings.find((v) => v.id === held.id);
        if (dragged) this.audio.playBuilding(dragged.kind, 'pickup');
      }
    };
    this.input.on('pointerdown', onPointerDown);
    const onPointerMove = (p: Phaser.Input.Pointer) => {
      if (this.uiBlocked) return;
      const pinch = this.pinch;
      if (pinch) {
        const { first, second } = pinch;
        if ((p !== first && p !== second) || !first.isDown || !second.isDown) return;
        const distance = pinchDistance(first, second);
        const x = (first.x + second.x) / 2, y = (first.y + second.y) / 2;
        // Keep the ground under the old midpoint between the fingers as they spread and pan.
        if (pinch.distance > 0 && distance > 0)
          this.zoomAt(this.viewZoom * distance / pinch.distance, x, y, pinch.x, pinch.y);
        pinch.distance = distance;
        pinch.x = x;
        pinch.y = y;
        return;
      }
      this.ghostPoint = undefined;
      if (p.isDown && this.down) {
        const dx = p.x - this.down.x,
          dy = p.y - this.down.y,
          travel = Math.hypot(dx / this.scale.displayScale.x, dy / this.scale.displayScale.y);
        if (this.gesture === 'none' && travel > 7) this.gesture = this.classifyDrag(p);
        if (this.gesture !== 'none') this.dragged = true;
        if (this.gesture === 'pan') {
          this.cameras.main.scrollX = this.down.cx - dx / this.cameras.main.zoomX;
          this.cameras.main.scrollY = this.down.cy - dy / this.cameras.main.zoomY;
          this.clampCamera();
          if (p.wasTouch)
            this.fling.track(
              p.x / this.scale.displayScale.x,
              p.y / this.scale.displayScale.y,
              performance.now(),
            );
        } else if (this.gesture === 'deploy') this.dragDeploy(p);
        else if (this.gesture === 'drag-building') this.dragBuilding(p);
        else if (this.gesture === 'drag-preview' && this.down.previewOffset) {
          const grid = this.gridAtPointer(p);
          this.model.moveOpeningPlacementPreview(Math.floor(grid.x) + this.down.previewOffset.x,
            Math.floor(grid.y) + this.down.previewOffset.y);
        } else if (this.gesture === 'drag-wall' && this.wallDragOffset) {
          const grid = this.gridAtPointer(p);
          this.model.previewWallMove(
            Math.floor(grid.x) + this.wallDragOffset.x,
            Math.floor(grid.y) + this.wallDragOffset.y,
          );
        }
      }
      this.updateGhost(p);
    };
    this.input.on('pointermove', onPointerMove);
    const onPointerUp = (p: Phaser.Input.Pointer) => {
      if (this.pinch) {
        if (p === this.pinch.first || p === this.pinch.second) this.cancelMapGesture();
        return;
      }
      const gesture = this.gesture;
      this.gesture = 'none';
      const down = this.down;
      const cancelled =
        this.uiBlocked ||
        !down ||
        p.downElement !== this.game.canvas ||
        p.event.type.includes('cancel');
      // Touch keeps the canvas as its event target even when released over the HUD.
      const needsMap = gesture === 'drag-building' || (gesture === 'none' && !!this.model.battle);
      const droppedOnMap = !needsMap || (!cancelled && this.pointerOverCanvas(p));
      if (gesture === 'drag-building' && droppedOnMap) this.dragBuilding(p);
      this.down = undefined;
      // A touch pan glides on as phones scroll; a pinch, a cancel or reduced motion stops dead.
      if (
        gesture === 'pan' &&
        p.wasTouch &&
        !this.uiBlocked &&
        !this.model.reducedMotion &&
        !p.event.type.includes('cancel') &&
        this.fling.release(performance.now())
      ) {
        const camera = this.cameras.main;
        this.flingCamera = {
          x: camera.scrollX,
          y: camera.scrollY,
          zoom: camera.zoomX,
          t: performance.now(),
        };
      } else this.fling.stop();
      const draggedId = down?.building?.id;
      const hadSwap = this.model.dragSwapTarget !== null;
      this.model.endDrag(cancelled || !droppedOnMap);
      if (draggedId && !cancelled && droppedOnMap && (this.dragged || hadSwap)) {
        const placed = this.model.buildings.find((v) => v.id === draggedId);
        if (placed) this.audio.playBuilding(placed.kind, 'place');
      }
      if (cancelled || !droppedOnMap) return;
      // A new Practice objective can select a different unit while this pointer is down.
      if (down.guideStep !== this.model.guideStep || this.dragged || gesture !== 'none') return;
      // The art gate opening must not turn an earlier press into a deployment.
      if (down.artBlocked) {
        if (this.battleArtPending()) this.model.notify(this.battleArtWaitMessage());
        else if (
          this.model.battle &&
          !this.model.replay &&
          !this.model.battle.finished &&
          this.model.deploymentSelected
        )
          this.model.notify(BATTLE_READY_RETRY);
        return;
      }
      this.tap(p);
    };
    this.input.on('pointerup', onPointerUp);
    // Phaser sends DOM releases through a separate event. A control can move
    // under a held pointer when a drawer opens or rerenders.
    const cancelGesture = this.cancelMapGesture;
    // The DOM can reach the HUD before Phaser updates the active pointer. Stop an
    // attack press at the actual touch position rather than keep deploying at its old tile.
    const cancelCoveredTouch = (event: TouchEvent) => {
      const touchId = this.down?.touchId;
      if (
        touchId === undefined ||
        !this.model.battle ||
        this.model.replay ||
        this.gesture === 'pan'
      )
        return;
      for (let i = 0; i < event.changedTouches.length; i++) {
        const point = event.changedTouches.item(i);
        if (point?.identifier !== touchId) continue;
        if (document.elementFromPoint(point.clientX, point.clientY) !== this.game.canvas)
          cancelGesture();
        break;
      }
    };
    document.addEventListener('touchmove', cancelCoveredTouch, { capture: true, passive: true });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('touchmove', cancelCoveredTouch, true);
    });
    this.input.on('pointerdownoutside', cancelGesture);
    this.input.on('pointerupoutside', cancelGesture);
    this.game.canvas.addEventListener('pointercancel', cancelGesture);
    const cancelHiddenGesture = () => {
      if (document.hidden) cancelGesture();
    };
    window.addEventListener('blur', cancelGesture);
    document.addEventListener('visibilitychange', cancelHiddenGesture);
    const onWheel = (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (this.uiBlocked || !dy) return;
      // Proportional to the scroll distance (a notch of ~100 px is ~8%; trackpads send many
      // small deltas) and anchored at the cursor.
      const factor = Phaser.Math.Clamp(Math.exp(-dy * 0.0008), 0.7, 1.4);
      this.zoomAt(this.viewZoom * factor, p.x, p.y);
    };
    this.input.on('wheel', onWheel);
    this.model.onEffect = (fx) => this.effect(fx);
    // Note which revisions were passive resource ticks (see `passiveSync`). If another owner
    // replaces onChange later, passiveRevision just stops matching and every change syncs fully.
    const onChange = this.model.onChange;
    const noteChange = (passive = false) => {
      if (passive) this.passiveRevision = this.model.revision;
      onChange(passive);
    };
    this.model.onChange = noteChange;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.model.onChange === noteChange) this.model.onChange = onChange;
    });
    this.sync();
    this.ready = true;
    this.onReady();
    // Lift the loading screen once the home village's native art is in, so the first frame
    // players see is the finished village rather than fallback sprites swapping to native art.
    // A slow or failed pack never holds the boot for long: its fallback sprite covers it.
    // Rare, heavy art (Santa/XBow/Cannon) and the defense families the village does not own
    // bundle in once the village is on screen instead of blocking the boot; images decode off
    // the main thread, so the batch does not stall the first frames. Battles also trigger it
    // (see update) so scout time covers the fetch.
    const reveal = () => {
      const loading = document.querySelector('#loading');
      if (loading && !loading.classList.contains('loaded')) {
        loading.classList.add('loaded');
        document.querySelectorAll<HTMLElement>('#game, #ui').forEach((element) => {
          element.inert = false;
        });
        this.onReveal();
        setTimeout(() => loading.remove(), 500);
      }
      void this.loadHeavyArt();
    };
    void this.homeArt.then(() => this.time.delayedCall(0, reveal));
    setTimeout(reveal, HOME_ART_WAIT_MS);
    // A browser may never restore a lost context (Chrome blocks WebGL for a page after repeated
    // GPU resets), which left the canvas black for good. Past a wait while the page is visible,
    // reload: the unload path settles any battle and saves the village first. At most once per
    // RELOAD_GUARD_MS per tab, so a device that keeps losing its context cannot loop.
    let restoreTimer: ReturnType<typeof setTimeout> | undefined;
    const watchRestore = () => {
      clearTimeout(restoreTimer);
      if (document.hidden || !this.paused) return;
      restoreTimer = setTimeout(() => {
        if (document.hidden || !this.paused) return;
        let last = 0;
        try {
          last = Number(sessionStorage.getItem(CONTEXT_RELOAD_KEY)) || 0;
        } catch {
          /* Storage unavailable: treat as never reloaded. */
        }
        if (Date.now() - last < RELOAD_GUARD_MS) {
          this.model.notify('Graphics stopped responding. Refresh the page to continue.');
          return;
        }
        try {
          sessionStorage.setItem(CONTEXT_RELOAD_KEY, String(Date.now()));
        } catch {
          /* Storage unavailable: reload anyway. */
        }
        window.location.reload();
      }, CONTEXT_RESTORE_WAIT_MS);
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      // Drawing contexts and pooled buffers can outlive the last native view.
      invalidateLostFramebuffers(this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer);
      cancelGesture();
      this.paused = true;
      this.audio.samples.stop();
      this.model.notify('Graphics paused. Restoring your village…');
      watchRestore();
    };
    const onContextRestored = () => {
      clearTimeout(restoreTimer);
      this.paused = false;
    };
    // Hidden pages lose contexts routinely and restore them when shown: wait from then.
    document.addEventListener('visibilitychange', watchRestore);
    this.game.canvas.addEventListener('webglcontextlost', onContextLost);
    this.game.canvas.addEventListener('webglcontextrestored', onContextRestored);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', onPointerDown);
      this.input.off('pointermove', onPointerMove);
      this.input.off('pointerup', onPointerUp);
      this.input.off('pointerdownoutside', cancelGesture);
      this.input.off('pointerupoutside', cancelGesture);
      this.input.off('wheel', onWheel);
      this.game.canvas.parentElement?.classList.remove('payback-field');
      this.game.canvas.removeEventListener('pointercancel', cancelGesture);
      window.removeEventListener('blur', cancelGesture);
      document.removeEventListener('visibilitychange', cancelHiddenGesture);
      this.game.canvas.removeEventListener('webglcontextlost', onContextLost);
      this.game.canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', watchRestore);
      clearTimeout(restoreTimer);
      clearTimeout(this.frameRateTimer);
      this.frameRateTimer = undefined;
      if (this.model.onEffect !== undefined) this.model.onEffect = () => {};
    });
  }
  /**
   * Late building art can render at home without the defending-character textures. Explicit
   * callers retain the full preload; automatic home requests fetch buildings only.
   */
  loadLateAssets(
    withCharacters = true,
    expectedBattle?: Battle,
    buildingMask = ALL_LATE_BUILDING_ART,
  ): Promise<void> {
    return this.loadLateArtRequest({
      withCharacters,
      buildingMask,
      expectedBattle,
      animations:
        withCharacters && expectedBattle && !this.lateAllCharactersReady
          ? this.characterDemand(expectedBattle).animations
          : undefined,
    });
  }
  private characterDemand(battle: Battle) {
    if (this.lateCharacterDemand.battle !== battle)
      this.lateCharacterDemand = {
        battle,
        animations: defenderAnimations(battle),
        revision: -1,
        ready: false,
      };
    return this.lateCharacterDemand;
  }
  private charactersCovered(animations?: ReadonlySet<string>) {
    if (animations?.size === 0) return true;
    if (!this.lateCharactersReady) return false;
    if (this.lateAllCharactersReady) return true;
    if (!animations) return false;
    for (const name of animations) if (!this.lateCharacterAnimations.has(name)) return false;
    return true;
  }
  private charactersForBattle(battle: Battle) {
    if (this.lateAllCharactersReady) return this.lateCharactersReady;
    const demand = this.characterDemand(battle);
    if (demand.revision !== this.lateCharacterRevision) {
      demand.ready = this.charactersCovered(demand.animations);
      demand.revision = this.lateCharacterRevision;
    }
    return demand.ready;
  }
  private forgetLateCharacters() {
    this.lateCharacterKeys = [];
    this.lateCharactersReady = false;
    this.lateAllCharactersReady = false;
    this.lateCharacterAnimations.clear();
    this.lateCharacterRevision++;
    this.lateCharacterDemand = {
      battle: null,
      animations: new Set<string>(),
      revision: -1,
      ready: false,
    };
  }
  private pendingLateRequestCovers(request: LateArtRequest) {
    const active = this.lateRequest;
    if (!active) return false;
    const buildings = this.lateBuildingCoverage | active.buildingMask;
    if ((buildings & request.buildingMask) !== request.buildingMask) return false;
    if (!request.withCharacters || this.charactersCovered(request.animations)) return true;
    if (!active.withCharacters) return false;
    if (!active.animations) return true;
    if (!request.animations) return false;
    for (const name of request.animations) if (!active.animations.has(name)) return false;
    return true;
  }
  private loadLateArtRequest(request: LateArtRequest): Promise<void> {
    const { withCharacters, expectedBattle, animations, buildingMask } = request;
    const loadCharacters = withCharacters && animations?.size !== 0;
    const covered = this.charactersCovered(animations);
    if (this.lateAssets) {
      if (!this.pendingLateRequestCovers(request))
        return this.lateAssets.then(() => {
          if (this.lateAssetsReady && (!expectedBattle || this.model.battle === expectedBattle))
            return this.loadLateArtRequest(request);
        });
      return this.lateAssets;
    }
    // A failed module leaves scouting held. Other scene refreshes must honor the retry
    // backoff now that completed requests no longer occupy `lateAssets`.
    if (
      this.lateArtFailure &&
      this.lateArtFailure.retryAt > performance.now() &&
      (this.lateArtFailure.module ||
        (this.buildingArtCovered(buildingMask) && (!withCharacters || covered)))
    )
      return Promise.resolve();
    if (
      this.buildingArtCovered(buildingMask) &&
      (!withCharacters || covered) &&
      !this.lateArtFailure
    )
      return Promise.resolve();
    this.lateRequest = request;
    this.lateArtLoading = true;
    let shutdown = false;
    let slow: ReturnType<typeof setTimeout>;
    const onShutdown = () => {
      shutdown = true;
      clearTimeout(slow);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
    slow = setTimeout(() => {
      if (!shutdown && this.lateArtLoading) this.model.notify(this.battleArtWaitMessage());
    }, 400);
    const settle = () => {
      clearTimeout(slow);
      // Withdraw a loading notice that is still showing; later messages stay.
      const message = document.querySelector('#toast')?.textContent;
      if (message === LOADING_LATE_ART || message === OFFLINE_LATE_ART) this.model.notify('');
    };
    // Ordinary garrisons draw through GarrisonPresentation; their first battle does not
    // need the multi-megabyte late-building presentation graph. Recorded workers can still
    // need its presentation after their huts have disappeared from the setup.
    const needsWorkers =
      !!(buildingMask & LATE_BUILDING_ART.builderHut) ||
      !!this.model.battle?.late?.defendingBuilder?.builders.length;
    const needsPresentation = buildingMask !== 0 || needsWorkers;
    const loading = Promise.all([
      needsPresentation
        ? import('./late-campaign-scene').then(async (presentation) => {
            await presentation.prepareLateCampaign(buildingMask, needsWorkers);
            return presentation;
          })
        : Promise.resolve(undefined),
      loadCharacters ? loadCharacterArt(animations) : Promise.resolve(),
    ]).then(
      ([presentation]) =>
        new Promise<void>((resolve) => {
          const kick = () => {
            if (shutdown) return resolve();
            const owned = new Set<Phaser.Loader.File>();
            const previews = new Map<string, Promise<void>>();
            let failed = false;
            const failure = (file: Phaser.Loader.File) => {
              if (owned.has(file)) failed = true;
            };
            this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
            this.load.once(Phaser.Loader.Events.COMPLETE, async () => {
              this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
              await Promise.all(previews.values());
              settle();
              if (shutdown) return resolve();
              for (const key of previews.keys()) if (!this.textures.exists(key)) failed = true;
              if (failed) this.failLateArt();
              else this.lateArtFailure = undefined;
              // Rebuild against the completed textures, keeping failed bodies on their fallback.
              this.lateCampaign.destroy();
              this.garrisonPresentation.clear();
              if (presentation)
                this.lateCampaignFactory = () =>
                  new presentation.LateCampaignPresentation(this, this.audio);
              this.lateCampaign = this.lateCampaignFactory?.() ?? INERT_LATE_CAMPAIGN;
              this.lateAssetsReady = true;
              this.lateBuildingCoverage |= buildingMask;
              if (loadCharacters) {
                this.lateCharactersReady = true;
                if (animations)
                  for (const name of animations) this.lateCharacterAnimations.add(name);
                else this.lateAllCharactersReady = true;
                this.lateCharacterRevision++;
              }
              this.lastRevision = -1;
              resolve();
            });
            const queued = new Set(this.load.list);
            presentation?.preloadLateCampaign(
              this,
              buildingMask,
              (family, keys) => {
                let owned = this.lateBuildingKeys.get(family);
                if (!owned) this.lateBuildingKeys.set(family, (owned = new Set()));
                for (const key of keys) owned.add(key);
              },
              (key) => {
                if (!this.deferredArt.loading(key)) return false;
                previews.set(key, this.deferredArt.whenSettled(key));
                return true;
              },
            );
            if (loadCharacters) {
              const buildings = new Set(this.load.list);
              // Boot garrisons also use this death effect. Its family can have borrowed these
              // already-loaded pages, so keep them with the building/shared batch at home.
              const sharedDeathPrefix = commonDeathArt().prefix + ':mesh:';
              preloadLateGarrisonTroops(this, animations);
              this.lateCharacterKeys = [
                ...new Set([
                  ...this.lateCharacterKeys,
                  ...[...this.load.list]
                    .filter(
                      (file) =>
                        !buildings.has(file) &&
                        !file.key.startsWith(sharedDeathPrefix) &&
                        (file.type === 'image' || file.type === 'spritesheet'),
                    )
                    .map((file) => file.key),
                ]),
              ];
            }
            for (const file of this.load.list) if (!queued.has(file)) owned.add(file);
            // Retries queue only missing files; retain ownership of the first batch's pages too.
            this.lateTextureKeys = [
              ...new Set([
                ...this.lateTextureKeys,
                ...[...owned]
                  .filter((file) => file.type === 'image' || file.type === 'spritesheet')
                  .map((file) => file.key),
              ]),
            ];
            this.load.start();
          };
          if (this.load.isLoading()) this.load.once(Phaser.Loader.Events.COMPLETE, kick);
          else kick();
        }),
      () => {
        settle();
        if (shutdown) return;
        this.failLateArt(true);
      },
    );
    this.lateAssets = loading.finally(() => {
      this.lateAssets = undefined;
      this.lateRequest = undefined;
      this.lateArtLoading = false;
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
    });
    return this.lateAssets;
  }
  private failLateArt(module = false) {
    const attempts = (this.lateArtFailure?.attempts ?? 0) + 1;
    this.lateArtFailure = {
      attempts,
      retryAt: performance.now() + artRetryDelay(attempts),
      module,
    };
    if (module && this.model.battle && !navigator.onLine) this.model.notify(OFFLINE_LATE_ART);
    else if (attempts === 1)
      this.model.notify('Some village art could not load. It will retry automatically.');
  }
  /** Texture keys the late campaign bundle added (see loadLateAssets). */
  private lateTextureKeys: string[] = [];
  /** Subset used only by battle defenders; safe to release while home buildings stay loaded. */
  private lateCharacterKeys: string[] = [];
  /** Home time (ms, game clock) since which the late bundle has gone unused, or undefined. */
  private lateIdleSince?: number;
  /**
   * After the home idle grace, release defenders and building families the home does not use.
   * A village with no late buildings releases the entire batch. The next battle holds for any
   * missing character pages before starting, as it does for building art.
   */
  private releaseLateAssetsWhenIdle(time: number) {
    if (
      !this.lateAssetsReady ||
      this.lateArtLoading ||
      this.model.battle ||
      this.model.replay ||
      this.lateAssetsPending()
    ) {
      this.lateIdleSince = undefined;
      return;
    }
    let keepMask = this.wantedLateBuildings();
    if (this.model.placement)
      keepMask |= lateBuildingArtMask({ kind: this.model.placement, level: 1 });
    const keepBuildings = keepMask !== 0;
    const unused = this.lateBuildingCoverage & ~keepMask;
    if (keepBuildings && !this.lateCharactersReady && !unused) {
      this.lateIdleSince = undefined;
      return;
    }
    this.lateIdleSince ??= time;
    if (time - this.lateIdleSince < LATE_RELEASE_MS) return;
    this.lateIdleSince = undefined;
    this.garrisonPresentation.clear();
    if (keepBuildings) {
      this.lateCampaign.destroy();
      const released = new Set(this.lateCharacterKeys);
      for (const [family, keys] of this.lateBuildingKeys)
        if (family & unused) {
          for (const key of keys) released.add(key);
          this.lateBuildingKeys.delete(family);
        }
      // A retained family can share a queued page with one that is leaving.
      for (const keys of this.lateBuildingKeys.values())
        for (const key of keys) released.delete(key);
      for (const key of released) if (this.textures.exists(key)) this.textures.remove(key);
      this.lateTextureKeys = this.lateTextureKeys.filter((key) => !released.has(key));
      this.lateBuildingCoverage &= ~unused;
      this.lateCampaign = this.lateCampaignFactory?.() ?? INERT_LATE_CAMPAIGN;
      this.forgetLateCharacters();
      this.lastRevision = -1;
      return;
    }
    this.lateCampaign.destroy();
    this.lateCampaign = INERT_LATE_CAMPAIGN;
    this.lateCampaignFactory = undefined;
    for (const key of this.lateTextureKeys)
      if (this.textures.exists(key)) this.textures.remove(key);
    this.lateTextureKeys = [];
    this.lateAssets = undefined;
    this.lateAssetsReady = false;
    this.lateBuildingCoverage = 0;
    this.lateBuildingKeys.clear();
    this.forgetLateCharacters();
    this.lateArtFailure = undefined;
    this.lastRevision = -1;
  }
  private heavyArt?: Promise<void>;
  private heavyArtAttempts = 0;
  private artRetryCheckAt = 0;
  heavyArtReady = false;
  /** Families in the on-demand/release cycle; successful boot families join at create. */
  private deferredFamilies: ArtFamily[] = [];
  /** Families whose pages all loaded, including those carried by the boot preload. */
  private loadedFamilies = new Set<ArtFamily>();
  /**
   * Deferred families with a page that failed to load, and when to try again (performance.now
   * ms). A failed family never holds a battle; it keeps its fallback sprites and retries with a
   * bounded backoff, or at once when the browser comes back online.
   */
  private failedFamilies = new Map<ArtFamily, { attempts: number; retryAt: number }>();
  /** The Cannon batch failed: when to request it again. */
  private heavyArtRetryAt?: number;
  /** Texture keys owned by each family, for releasing it again. */
  private familyTextures = new Map<ArtFamily, string[]>();
  /** Home time (ms, game clock) since which no battle has needed the loaded families. */
  private familyIdleSince?: number;
  private familyCheckAt = 0;
  /**
   * Releases families the home village does not draw once the player has been
   * home for FAMILY_RELEASE_MS, as the late campaign art is: a few battles otherwise left every
   * defense family resident for the rest of the session. A later battle loads them again under
   * the usual hold. Eager development pages keep every family (EAGER_FAMILIES).
   */
  private releaseIdleFamilies(time: number) {
    if (
      EAGER_FAMILIES ||
      this.model.battle ||
      this.model.replay ||
      this.requestedFamilies.size ||
      this.load.isLoading()
    ) {
      this.familyIdleSince = undefined;
      return;
    }
    // Nothing to release, or a decision made less than a second ago: skip the scan.
    if (!this.familyTextures.size || time < this.familyCheckAt) return;
    this.familyCheckAt = time + 1000;
    const buildings = this.model.buildings,
      placement = this.model.placement;
    const idle = [...this.loadedFamilies].filter(
      (family) =>
        this.familyTextures.has(family) &&
        !this.familyTextures.get(family)!.some((key) => this.deferredArt.loading(key)) &&
        !buildings.some(family.draws) &&
        !family.needed?.(this.model) &&
        !(placement && family.draws({ kind: placement } as Building)),
    );
    if (!idle.length) {
      this.familyIdleSince = undefined;
      return;
    }
    this.familyIdleSince ??= time;
    if (time - this.familyIdleSince < FAMILY_RELEASE_MS) return;
    this.familyIdleSince = undefined;
    for (const family of idle) {
      for (const key of this.familyTextures.get(family)!)
        if (this.textures.exists(key)) this.textures.remove(key);
      this.familyTextures.delete(family);
      this.loadedFamilies.delete(family);
      if (family === XBOW_FAMILY) this.xbowPresentation.artReady = false;
      if (family === SANTA_FAMILY) this.santaPresentation.artReady = false;
    }
    this.lastRevision = -1;
  }
  /** Deferred families queued or loading. */
  private requestedFamilies = new Set<ArtFamily>();
  /** Chain of family loads, one loader batch after another. */
  private familyLoad?: Promise<void>;
  /** Set once the post-boot batch (Santa, X-Bow, Cannon) has finished. */
  private deferredArtSettled = false;
  /**
   * True once the boot preload and the post-boot batch have finished and nothing the current
   * village (home, battle or placement) draws is still loading. Browser QA waits for this.
   */
  get artSettled() {
    return (
      this.ready &&
      this.deferredArtSettled &&
      this.requestedFamilies.size === 0 &&
      this.missingFamilies().length === 0
    );
  }
  private missingMemo = {
    buildings: null as Building[] | null,
    revision: -1,
    placement: undefined as unknown,
    loaded: -1,
    missing: [] as ArtFamily[],
  };
  /** Deferred families the current village, battle or placement draws that have not loaded. */
  private missingFamilies(): ArtFamily[] {
    if (this.loadedFamilies.size === this.deferredFamilies.length) return [];
    const memo = this.missingMemo,
      buildings = this.model.buildings,
      placement = this.model.placement;
    // A battle's buildings never gain a kind mid-fight: its revision can be ignored.
    const revision = this.model.battle ? -2 : this.model.revision;
    if (
      memo.buildings !== buildings ||
      memo.revision !== revision ||
      memo.placement !== placement ||
      memo.loaded !== this.loadedFamilies.size + this.failedFamilies.size * 1000
    ) {
      memo.buildings = buildings;
      memo.revision = revision;
      memo.placement = placement;
      memo.loaded = this.loadedFamilies.size + this.failedFamilies.size * 1000;
      memo.missing = this.deferredFamilies.filter(
        (family) =>
          !this.loadedFamilies.has(family) &&
          !this.failedFamilies.has(family) &&
          (buildings.some(family.draws) ||
            !!family.needed?.(this.model) ||
            (!!placement && family.draws({ kind: placement } as Building))),
      );
    }
    return memo.missing;
  }
  /**
   * True while the current battle, or the home village, draws a deferred family whose art has
   * not loaded. A battle holds its clock and input until it lands, as for late campaign art.
   */
  private deferredArtPending() {
    return this.missingFamilies().length > 0;
  }
  /**
   * Families whose presentation keeps a fallback until its art is in (X-Bow, Santa) switch to the
   * native art once it has landed, whether in the boot preload or a later batch. A failed page
   * keeps the fallback sprites rather than hiding them behind incomplete meshes.
   */
  private familyLanded(family: ArtFamily, failed: boolean) {
    const presentation =
      family === XBOW_FAMILY
        ? this.xbowPresentation
        : family === SANTA_FAMILY
          ? this.santaPresentation
          : undefined;
    if (!presentation) return;
    presentation.artReady = !failed;
    presentation.bindAudio();
  }
  /**
   * Whether the deferred family that draws this building, if any, has its pages resident. Until
   * then the fallback sprite stays visible: the native view has nothing to draw with.
   */
  private familyArtReady(b: Building) {
    if (isGoblinBuilding(b.npc)) return this.goblinBuildingPresentation.artReady;
    const family = this.deferredFamilies.find((f) => f.draws(b));
    return !family || this.loadedFamilies.has(family);
  }
  /**
   * Drops every deferred-family building view. Each redraws from scratch on its next render,
   * which is what a mode change needs and what a family landing needs: views drawn before the
   * family's textures existed keep blank meshes behind an unchanged pose signature.
   */
  private clearBuildingPresentations() {
    this.santaPresentation.clear();
    this.shrinkTrapPresentation.clear();
    this.xbowPresentation.clear();
    this.darkStoragePresentation.clear();
    this.goblinBuildingPresentation.clear();
    this.teslaPresentation.clear();
    this.lateCampaign.clear();
    this.bombTowerPresentation.clear();
    this.wizardTowerPresentation.clear();
    this.sweeperPresentation.clear();
    this.mortarPresentation.clear();
    this.castlePresentation.clear();
    this.infernoPresentation.clear();
    this.darkDrillPresentation.clear();
    this.seekingMinePresentation.clear();
  }
  /**
   * Requests failed art again once its backoff has passed: deferred families something on the
   * map still draws, the Cannon batch and native defense pages. Called from sync and on a
   * slow timer from update, including when scouting or a paused replay caches the world frame.
   */
  private retryFailedArt(now = performance.now(), immediate = false) {
    const due = [...this.failedFamilies]
      .filter(
        ([family, failure]) =>
          failure.retryAt <= now &&
          !this.requestedFamilies.has(family) &&
          (this.model.buildings.some(family.draws) ||
            !!family.needed?.(this.model) ||
            (!!this.model.placement && family.draws({ kind: this.model.placement } as Building))),
      )
      .map(([family]) => family);
    if (due.length) void this.loadFamilies(due);
    if (this.heavyArtRetryAt !== undefined && this.heavyArtRetryAt <= now) {
      this.heavyArtRetryAt = undefined;
      this.heavyArt = undefined;
      void this.loadHeavyArt();
    }
    if (
      this.lateArtFailure &&
      this.lateArtFailure.retryAt <= now &&
      !this.lateArtLoading &&
      this.needsLateAssets()
    ) {
      this.lateAssets = undefined;
      // Retry every previously attempted character page too, even if the player returned home.
      const battle = this.model.battle;
      const animations = this.lateAllCharactersReady
        ? undefined
        : new Set([
            ...this.lateCharacterAnimations,
            ...(battle ? this.characterDemand(battle).animations : []),
          ]);
      void this.loadLateArtRequest({
        withCharacters: !!battle || this.lateCharactersReady,
        buildingMask: this.lateBuildingCoverage | this.wantedLateBuildings(),
        animations,
      });
    }
    const cannons = new Set<number>(),
      towers = new Set<number>();
    for (const building of this.model.buildings) {
      if (usesNativeCannon(building, this.model.battle)) cannons.add(building.level);
      if (building.npc) continue;
      if (building.kind === 'archertower') towers.add(building.level);
    }
    const level = this.model.state.buildings.find((b) => b.id === this.model.moving)?.level ?? 1;
    if (this.model.placement === 'cannon') cannons.add(level);
    if (this.model.placement === 'archertower') towers.add(level);
    this.cannonPresentation?.retryPages(cannons, immediate);
    this.villageArcherTowers?.retryPages(towers, immediate);
    if (towers.size && !this.archerTowerProjectiles.artReady)
      this.archerTowerProjectiles.prefetch();
  }
  /** Back online: every failed request is due now. */
  private retryArtNow = () => {
    for (const failure of this.failedFamilies.values()) failure.retryAt = 0;
    if (this.heavyArtRetryAt !== undefined) this.heavyArtRetryAt = 0;
    if (this.lateArtFailure) this.lateArtFailure.retryAt = 0;
    this.retryFailedArt(performance.now(), true);
    if (this.model.battle && this.audible()) {
      this.needTroopSounds(this.model.battle);
      this.troopSoundLoader.retry(true);
    }
  };
  /** Any art the current battle waits for: late campaign families or deferred defenses. */
  private battleArtPending() {
    return this.lateAssetsPending() || (!!this.model.battle && this.deferredArtPending());
  }
  replayNeedsConnection() {
    return (
      !!this.model.replay &&
      !navigator.onLine &&
      !!this.lateArtFailure?.module &&
      this.lateAssetsPending()
    );
  }
  private battleArtWaitMessage() {
    return this.lateArtFailure?.module && !navigator.onLine ? OFFLINE_LATE_ART : LOADING_LATE_ART;
  }
  scoutingArtNotice() {
    return this.battleArtPending() ? this.battleArtWaitMessage() : null;
  }
  /**
   * Loads deferred families in one loader batch, after any batch already running. Their samples
   * registered before the files existed, so every cached sample is bound again afterwards.
   */
  private loadFamilies(families: ArtFamily[]): Promise<void> {
    const wanted = families.filter(
      (family) => !this.loadedFamilies.has(family) && !this.requestedFamilies.has(family),
    );
    if (!wanted.length) return this.familyLoad ?? Promise.resolve();
    for (const family of wanted) this.requestedFamilies.add(family);
    let shutdown = false;
    const onShutdown = () => (shutdown = true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
    // A queued graph or loader batch may outlive the battle or placement that requested it.
    // Drop its request before starting more work; a later use can request it normally.
    const currentDemand = (families: ArtFamily[]) => {
      if (!shutdown && EAGER_FAMILIES) return families;
      const buildings = this.model.buildings;
      const placement = this.model.placement;
      return families.filter((family) => {
        const needed =
          !shutdown &&
          (buildings.some(family.draws) ||
            !!family.needed?.(this.model) ||
            (!!placement && family.draws({ kind: placement } as Building)));
        if (!needed) this.requestedFamilies.delete(family);
        return needed;
      });
    };
    const run = async () => {
      const queued = currentDemand(wanted);
      if (!queued.length) return;
      // Graphs first: a family whose graph cannot be fetched fails like a failed page.
      const prepared = await Promise.all(
        queued.map((family) =>
          (family.prepare?.() ?? Promise.resolve()).then(
            () => true,
            () => false,
          ),
        ),
      );
      const needed = new Set(currentDemand(queued));
      for (const [i, family] of queued.entries())
        if (needed.has(family) && !prepared[i]) {
          this.requestedFamilies.delete(family);
          const attempts = (this.failedFamilies.get(family)?.attempts ?? 0) + 1;
          this.failedFamilies.set(family, {
            attempts,
            retryAt: performance.now() + artRetryDelay(attempts),
          });
        }
      const ready = queued.filter((family, i) => needed.has(family) && prepared[i]);
      if (!ready.length) return;
      await new Promise<void>((resolve) => {
        if (shutdown) return resolve();
        const kick = () => {
          const active = currentDemand(ready);
          if (!active.length) return resolve();
          const failedKeys = new Set<string>();
          const failure = (file: Phaser.Loader.File) => failedKeys.add(file.key);
          this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
          this.load.once(Phaser.Loader.Events.COMPLETE, () => {
            this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
            if (shutdown) return resolve();
            // Attribute each failed file to its family; a file no family claims fails them all.
            const claimed = new Set(active.flatMap((f) => this.familyTextures.get(f) ?? []));
            const unclaimed = [...failedKeys].some((key) => !claimed.has(key));
            let anyFailed = false;
            for (const family of active) {
              this.requestedFamilies.delete(family);
              const failed =
                unclaimed || (this.familyTextures.get(family) ?? []).some((k) => failedKeys.has(k));
              if (failed) {
                anyFailed = true;
                const attempts = (this.failedFamilies.get(family)?.attempts ?? 0) + 1;
                this.failedFamilies.set(family, {
                  attempts,
                  retryAt: performance.now() + artRetryDelay(attempts),
                });
              } else {
                this.failedFamilies.delete(family);
                this.loadedFamilies.add(family);
              }
              this.familyLanded(family, failed);
            }
            if (anyFailed)
              this.model.notify('Some village art could not load. It will retry automatically.');
            for (const key of this.cache.binary.getKeys())
              registerCachedSample(this, this.audio.samples, key);
            // Views drawn while the pages were missing cached their poses against absent
            // textures; their signatures would keep them blank until the building changed.
            this.clearBuildingPresentations();
            this.garrisonPresentation.clear();
            // Restyle: fallback sprites hide now that native bodies draw.
            this.lastRevision = -1;
            resolve();
          });
          for (const family of active) {
            const queued = new Set(this.load.list);
            family.preload(this, (key) => this.deferredArt.loading(key), this.model.buildings);
            // The texture keys this family added (keys already resident are never listed).
            const added = [...this.load.list]
              .filter(
                (file) =>
                  !queued.has(file) && (file.type === 'image' || file.type === 'spritesheet'),
              )
              .map((file) => file.key);
            // A retry lists only the pages still missing; keep the ones already resident too.
            this.trackFamilyTextures(family, added);
          }
          this.load.start();
        };
        // Another batch may own the loader; queue behind it.
        if (this.load.isLoading()) this.load.once(Phaser.Loader.Events.COMPLETE, kick);
        else kick();
      });
    };
    this.familyLoad = (this.familyLoad ?? Promise.resolve())
      .then(run)
      .finally(() => this.events.off(Phaser.Scenes.Events.SHUTDOWN, onShutdown));
    return this.familyLoad;
  }
  /** Santa, X-Bow and Cannon pages are heavy and rarely needed at boot; they
   * bundle in afterwards while fallback sprites cover, then restyle. */
  loadHeavyArt(): Promise<void> {
    if (this.heavyArt) return this.heavyArt;
    let shutdown = false;
    const onShutdown = () => {
      shutdown = true;
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
    this.heavyArt = new Promise<void>((resolve) => {
      const done = (failed: boolean) => {
        if (shutdown) {
          resolve();
          return;
        }
        // Loader COMPLETE also fires after file errors. Keep the boot-time sprites when
        // any required page failed instead of hiding them behind incomplete native meshes.
        this.cannonPresentation.artReady = !failed;
        this.cannonPresentation.bindAudio();
        this.deferredArtSettled = true;
        this.heavyArtReady = !failed;
        // A failed batch is requested again later; the fallback sprites cover meanwhile.
        if (failed) {
          this.heavyArtAttempts++;
          this.heavyArtRetryAt = performance.now() + artRetryDelay(this.heavyArtAttempts);
        } else this.heavyArtRetryAt = undefined;
        // Restyle: fallback sprites hide now that native bodies draw.
        this.lastRevision = -1;
        resolve();
      };
      const kick = () => {
        let failed = false;
        const failure = () => (failed = true);
        this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
        this.load.once(Phaser.Loader.Events.COMPLETE, () => {
          this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
          if (failed)
            this.model.notify('Some village art could not load. It will retry automatically.');
          done(failed);
        });
        // The village's own Cannon levels load with the batch; others load as they first draw.
        preloadCannons(
          this,
          this.model.buildings.filter((b) => usesNativeCannon(b, this.model.battle)).map((b) => b.level),
          (key) => this.deferredArt.loading(key),
        );
        this.load.start();
        // Desktop visual QA can keep every family resident. Phones and production only load
        // the families something draws.
        if (EAGER_FAMILIES) void this.loadFamilies(this.deferredFamilies);
      };
      // The late-campaign bundle may own the loader; wait for it first.
      if (this.load.isLoading()) this.load.once(Phaser.Loader.Events.COMPLETE, kick);
      else kick();
    }).finally(() => this.events.off(Phaser.Scenes.Events.SHUTDOWN, onShutdown));
    return this.heavyArt;
  }
  private darkCapCache = { revision: -1, value: 0 };
  /** Dark storage capacity, recomputed only when the village changes. */
  private darkCap() {
    const cache = this.darkCapCache;
    if (cache.revision !== this.model.revision) {
      cache.revision = this.model.revision;
      cache.value = this.model.resourceCap('dark');
    }
    return cache.value;
  }
  private homeLate = {
    buildings: null as Building[] | null,
    revision: -1,
    needed: false,
    mask: 0,
  };
  private buildingArtCovered(mask: number) {
    return this.lateAssetsReady && (this.lateBuildingCoverage & mask) === mask;
  }
  private wantedLateBuildings() {
    this.needsLateAssets();
    return this.model.battle ? this.lateBattle.mask : this.homeLate.mask;
  }
  /** True while the current battle waits for late campaign art; its clock and input hold. */
  private lateAssetsPending() {
    return (
      this.needsLateAssets() &&
      (!this.buildingArtCovered(this.wantedLateBuildings()) ||
        (!!this.model.battle && !this.charactersForBattle(this.model.battle)))
    );
  }
  /** Whether the current village uses the late bundle, including a settled batch with failures. */
  private needsLateAssets() {
    const battle = this.model.battle;
    // A home village that owns a late family needs the same art outside battle
    // (checked once per village change, not every frame).
    if (!battle) {
      const home = this.homeLate,
        buildings = this.model.state.buildings;
      if (home.buildings !== buildings || home.revision !== this.model.revision) {
        home.buildings = buildings;
        home.revision = this.model.revision;
        home.needed = buildings.some(isLateBuilding);
        home.mask = lateBuildingDemand(buildings);
      }
      return home.needed;
    }
    if (this.lateBattle.battle !== battle)
      this.lateBattle = {
        battle,
        needed:
          battle.buildings.some(isLateCampaignBuilding) || garrisonNeedsLateArt(battle.garrisons),
        mask: lateBuildingDemand(battle.buildings, battle),
      };
    return this.lateBattle.needed;
  }
  private drawField() {
    // One tiny repeating texture avoids tessellating 968 static diamonds every frame.
    if (!this.textures.exists('field-checks')) {
      const tile = this.add.graphics().fillStyle(0xffffff);
      tile.fillTriangle(0, 0, 64, 0, 32, 16);
      tile.fillTriangle(0, 32, 32, 16, 64, 32);
      tile.generateTexture('field-checks', 64, 32);
      tile.destroy();
    }
    const side = BUILD_MAX - BUILD_MIN;
    const center = iso((BUILD_MIN + BUILD_MAX) / 2, (BUILD_MIN + BUILD_MAX) / 2);
    const turf = this.add
      .tileSprite(center.x, center.y, side * TILE_WIDTH, side * 32, 'field-checks')
      .setScale(1, TILE_HEIGHT / 32)
      .setTint(0x23491d)
      .setAlpha(0.065);
    configureFieldTiles(turf);
    this.fieldChecks = this.add.container(0, 0, [turf]).setDepth(-900);
  }
  prepareCampaignField(index: number) {
    const field = goblinStageField(NATIVE_CAMPAIGN[index]);
    if (field) return this.deferredArt.request(field.key, field.path);
  }
  get homeViewReady() {
    return !this.model.battle && this.mode === 'home' && !this.renderedBattle &&
      this.cameraFramed && this.terrainWasHome === true;
  }
  get campaignScoutReady() {
    const battle = this.model.battle;
    const field = goblinField(battle);
    return !field || (this.renderedBattle === battle && this.terrain?.texture.key === field.key &&
      !this.battleArtPending() && this.campaignScenery.every(prop => prop.visible) &&
      this.goblinBases.every(base => base.visible));
  }
  private syncTerrain() {
    if (!this.terrain) return;
    const home = this.onHomeGround;
    const size = battleMapSize(this.model.battle);
    const field = goblinField(this.model.battle);
    if (field) {
      if (!this.deferredArt.has(field.key, field.path)) return;
      if (this.terrain.texture.key !== field.key || this.terrainMapSize !== size) {
        const [left, top, right, bottom] = paybackArt.crop;
        const [cx, cy] = paybackArt.fieldCenter;
        const scale = TILE_WIDTH / paybackArt.sourceTile[0];
        const center = iso(size / 2, size / 2);
        this.terrain.setTexture(field.key)
          .setPosition(center.x + ((left + right) / 2 - cx) * scale, center.y + ((top + bottom) / 2 - cy) * scale)
          .setDisplaySize((right - left) * scale, (bottom - top) * scale);
        this.fieldChecks?.setVisible(false);
        this.terrainMapSize = size;
        this.terrainWasHome = false;
      }
      return;
    }
    const sameBoard = this.terrainMapSize === size && this.terrainWasHome === home;
    const choice = !this.model.battle ? this.previewHomeScenery ?? this.model.activeHomeScenery : CLASSIC_SCENERY;
    const homeKey = choice === CLASSIC_SCENERY ? 'terrain' : 'home-scenery-' + choice.id;
    if (sameBoard && this.terrain.texture.key === (home ? homeKey : 'battle-terrain')) return;
    const away =
      !home && this.deferredArt.has('battle-terrain', '/assets/environment/terrain-field-v4.webp');
    const custom = home && choice !== CLASSIC_SCENERY && this.deferredArt.has(homeKey, choice.terrain);
    const key = away ? 'battle-terrain' : custom ? homeKey : 'terrain';
    // The outbound battle can decode its scenery while the previous texture covers
    // the viewport. The current board decides whether to adopt the arriving image.
    if (sameBoard && this.terrain.texture.key === key) return;
    this.terrainMapSize = size;
    this.terrainWasHome = home;
    this.terrain.setTexture(key);
    if (home) {
      const [left, top, right, bottom] = classicScenery.crop;
      const [cx, cy] = classicScenery.fieldCenter;
      const scale = WORLD.tw / classicScenery.sourceTile[0];
      const center = iso(size / 2, size / 2);
      this.terrain
        .setDisplaySize((right - left) * scale, (bottom - top) * scale)
        .setPosition(
          center.x + ((left + right) / 2 - cx) * scale,
          center.y + ((top + bottom) / 2 - cy) * scale,
        );
    } else {
      const world = this.worldBounds;
      // This backdrop was painted on the earlier 64 × 32 grid. Register it
      // around the same tile origin as its separately rendered turf checks. The
      // interim texture covers these same bounds while the backdrop decodes.
      const paintedHeight = size * 32 + 299;
      const verticalScale = TILE_HEIGHT / 32;
      this.terrain
        .setPosition(world.ox, world.oy + (paintedHeight / 2 - world.oy) * verticalScale)
        .setDisplaySize(world.width * TERRAIN_SCALE, paintedHeight * TERRAIN_SCALE * verticalScale);
    }
    this.fieldChecks?.setVisible(away);
  }
  private goblinBases: Phaser.GameObjects.Image[] = [];
  private syncGoblinBases() {
    this.goblinBases.forEach(base => base.destroy());
    this.goblinBases = [];
    const b = this.model.battle;
    const field = goblinField(b);
    if (!b || !field) return;
    const payback = this.model.paybackField;
    const add = (x: number, y: number, size: number, obstacle = false) => {
      const face = (obstacle ? 'obstacle_base_' : 'base_') + size + 'x' + size;
      const key = (field.bases === '/assets/payback' ? 'payback-' : 'goblin-field-3-') + face;
      const center = iso(x + size / 2, y + size / 2);
      const base = this.add.image(center.x, center.y, '__DEFAULT').setDepth(payback ? -800 : -881).setVisible(false);
      this.goblinBases.push(base);
      const show = () => {
        if (base.active && this.textures.exists(key))
          base.setTexture(key).setDisplaySize(size * TILE_WIDTH, size * TILE_HEIGHT).setVisible(true);
      };
      if (this.deferredArt.has(key, field.bases + '/' + face + '.webp')) show();
      else void this.deferredArt.whenSettled(key).then(show);
    };
    for (const building of b.buildings) {
      // Concealed Tesla and trap locations must stay hidden during a scout.
      if (building.kind === 'tesla' || isTrap(building.kind)) continue;
      const size = BUILDINGS[building.kind].size;
      if (size >= 2 && size <= 5) add(building.x, building.y, size);
      if (payback && building.npc === 'goblin-townhall')
        this.paybackResidents.enter(iso(building.x + size / 2, building.y + size / 2));
    }
    if (!b.scenery?.length) return;
    const key = 'payback-scenery-shadows';
    const { width: frameWidth, height: frameHeight, frames } = paybackArt.shadows;
    const ready = this.deferredArt.has(key, '/assets/payback/scenery-shadows.webp', { frameWidth, frameHeight });
    const scale = TILE_WIDTH / paybackArt.sourceTile[0];
    for (const prop of b.scenery) {
      const def = NATIVE_SCENERY[prop.data];
      const size = def.size;
      if (size === 2 || size === 3) add(prop.x, prop.y, size, true);
      const frame = (frames as Record<number, number>)[prop.data];
      if (frame === undefined) continue;
      const p = iso(prop.x + size / 2, prop.y + size / 2);
      const shadow = this.add.image(p.x, p.y, '__DEFAULT').setDepth(payback ? -798 : -880).setVisible(false);
      this.goblinBases.push(shadow);
      if (def.faded) this.fadingScenery.push(shadow);
      const show = () => {
        if (shadow.active && this.textures.exists(key))
          shadow.setTexture(key, frame).setScale(scale).setVisible(true);
      };
      if (ready) show();
      else void this.deferredArt.whenSettled(key).then(show);
    }
  }
  private paybackGuide?: NativeSceneView;
  private guideStartedAt = 0;
  private paybackGuideFrame = -1;
  private drawPaybackGuide() {
    if (!this.model.openingPayback || this.model.battle!.started) {
      this.paybackGuide?.destroy();
      this.paybackGuide = undefined;
      this.paybackGuideFrame = -1;
      return;
    }
    const graph: NativeMeshGraph | undefined = this.cache.json.get('payback-guide');
    if (!graph || !this.deferredArt.has(nativeMeshTexture('payback-guide', 0), '/assets/payback/guide.webp')) return;
    const cannon = this.model.battle!.buildings.find(b => b.kind === 'cannon');
    if (!cannon) return;
    if (!this.paybackGuide) {
      this.paybackGuide = new NativeSceneView(this, 'payback-guide');
      this.guideStartedAt = this.renderClock;
    }
    const frame = this.model.reducedMotion ? 50 : Math.floor((this.renderClock - this.guideStartedAt) * paybackArt.fps / 1000) % paybackArt.frames;
    if (frame === this.paybackGuideFrame) return;
    this.paybackGuideFrame = frame;
    const center = iso(cannon.x + 1.5, cannon.y + 1.5);
    const scale = TILE_WIDTH / paybackArt.sourceTile[0];
    const poses = nativeScenePoses(graph, paybackArt.guide, frame / paybackArt.fps, {}, [scale, 0, 0, 0, scale, 0]);
    this.paybackGuide.render(poses, center.x + 36, center.y + 65, 8500);
  }
  private campaignScenery: Phaser.GameObjects.Image[] = [];
  private fadingScenery: Phaser.GameObjects.Image[] = [];
  private homeDecorations: Phaser.GameObjects.Image[] = [];
  decorate() {
    const dec: [string, number, number, number][] = [
      ['flag', 9, 24, 34],
      ['flag', 14, 24, 34],
    ];
    for (const [k, x, y, w] of dec) {
      const p = iso(x, y),
        im = this.add.image(p.x, p.y, k).setOrigin(0.5, 0.88);
      im.setDisplaySize(w, (w * im.height) / im.width).setDepth(p.y);
      this.homeDecorations.push(im);
    }
  }
  private updateBaseZoom() {
    const { width, height } = this.scale.canvasBounds;
    this.baseZoom = Math.max(width / 1792, height / 1195) * 1.04;
    if (width < 700) this.baseZoom = Math.max(width / 1250, height / 1400);
  }
  get minZoom() {
    const { width, height } = this.scale.canvasBounds;
    let fit = Math.min(
      this.baseZoom * 0.78,
      Math.max(
        width / this.worldBounds.width,
        height / this.worldBounds.height,
      ) * 0.95,
    );
    // A raid can temporarily display the Home texture as its battlefield art loads.
    // The current board determines camera limits on the first visit and on a retry.
    if (!this.onHomeGround || !this.terrain) return fit;
    if (!this.model.battle && width >= height) {
      // The Classic Home capture includes scenery beyond the buildable board.
      const [frameWidth, frameHeight] = returningFrame.viewport;
      const scale = Math.min(width / frameWidth, height / frameHeight);
      fit = Math.min(fit, (returningFrame.tileWidth / TILE_WIDTH) * scale);
    }
    return Math.max(fit, width / this.terrain.displayWidth, height / this.terrain.displayHeight);
  }
  /** Camera zoom in CSS pixels per world pixel, independent of display density. */
  get viewZoom() {
    return this.cameras.main.zoomX / this.cameraViewport.densityX;
  }
  private rememberViewport() {
    const c = this.cameras.main;
    this.cameraViewport = { width: c.width, height: c.height, densityX: this.scale.displayScale.x };
  }
  /** False until the camera has been framed on a canvas with a visible area. */
  private cameraFramed = false;
  private welcomeCamera?: { x: number; y: number; zoom: number };
  private get greetingVillage() {
    const s = this.model.state;
    return !this.model.battle && !this.model.editing && !s.tutorial &&
      s.openingMission === 'cannon' && (s.openingLine ?? 3) < 3;
  }
  /** True while the canvas has no visible area, so the camera cannot be framed yet. */
  private get viewportEmpty() {
    const { width, height } = this.scale.canvasBounds;
    return !(width > 0 && height > 0);
  }
  resetCamera(homeZoom?: number) {
    if (!this.cameras) return;
    // A background tab or collapsed pane can boot with no area; framing it would divide by
    // zero and leave the camera at NaN. The first real resize frames the village instead.
    if (this.viewportEmpty) return;
    this.cameraFramed = true;
    this.updateBaseZoom();
    this.rememberViewport();
    this.setZoom(homeZoom ?? this.baseZoom);
    const battle = this.model.battle;
    const hall = this.onHomeGround && this.model.buildings.find(b => b.kind === 'townhall');
    const cannon = this.model.openingPayback && battle?.buildings.find(b => b.kind === 'cannon');
    const { width, height } = this.scale.canvasBounds;
    const campaignFrame = battle && width >= height && !battle.fixedArmy && !this.model.replay && goblinField(battle)
      ? campaignFrames.entries.find(frame => frame.stage === NATIVE_CAMPAIGN[battle.index].stage)
      : undefined;
    this.welcomeCamera = undefined;
    if (cannon && width >= height) {
      const unit = Math.min(width / 1126, height / 520);
      const ground = iso(cannon.x + 1.5, cannon.y + 1.5);
      this.setZoom(unit * 250 / (11 * TILE_HALF_WIDTH));
      this.cameras.main.centerOn(ground.x + 24.5 * unit / this.viewZoom, ground.y + 47 * unit / this.viewZoom);
    } else if (campaignFrame) {
      const [refWidth, refHeight] = campaignFrames.viewport;
      const scale = Math.max(width / refWidth, height / refHeight);
      const [x, y] = campaignFrame.centerTile;
      const center = iso(x, y);
      this.setZoom(scale * campaignFrame.tileWidth / TILE_WIDTH);
      this.cameras.main.centerOn(center.x, center.y);
    } else if (battle?.catalog === 'goblin-v1') {
      const points = battle.buildings
        .filter((b) => !isTrap(b.kind))
        .flatMap((b) => {
          const size = BUILDINGS[b.kind].size;
          return [
            iso(b.x, b.y),
            iso(b.x + size, b.y),
            iso(b.x, b.y + size),
            iso(b.x + size, b.y + size),
          ];
        });
      const span = Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x));
      this.setZoom(Math.min(this.baseZoom, (this.scale.canvasBounds.width - 48) / (span + 64)));
      const x = (Math.min(...points.map((p) => p.x)) + Math.max(...points.map((p) => p.x))) / 2;
      const y =
        (Math.min(...points.map((p) => p.y)) + Math.max(...points.map((p) => p.y))) / 2 - 45;
      const portrait = this.scale.canvasBounds.width < 700;
      this.cameras.main.centerOn(x, y - (portrait ? 50 / this.viewZoom : 0));
    } else if (hall) {
      const half = BUILDINGS.townhall.size / 2;
      const center = iso(hall.x + half, hall.y + half);
      if (this.greetingVillage && width >= height) {
        const [refWidth, refHeight] = welcomeFrame.gameViewport;
        const [hallX, hallY] = welcomeFrame.groundCenters.townhall;
        const unit = height / refHeight;
        this.setZoom(unit * welcomeFrame.tileWidth / TILE_WIDTH);
        this.cameras.main.centerOn(
          center.x - (hallX - refWidth / 2) * unit / this.viewZoom,
          center.y - (hallY - refHeight / 2) * unit / this.viewZoom,
        );
      } else this.cameras.main.centerOn(center.x, center.y - 35);
    } else {
      const center = iso(14, 14);
      this.cameras.main.centerOn(center.x, center.y);
    }
    this.clampCamera();
    if (hall && this.greetingVillage) {
      const c = this.cameras.main;
      this.welcomeCamera = { x: c.scrollX + c.width / 2, y: c.scrollY + c.height / 2, zoom: this.viewZoom };
    }
  }
  /** Keyboard map cursor: the tile the arrow keys move and Enter acts on; null when hidden. */
  keyCursor: { x: number; y: number } | null = null;
  private cursorGraphics?: Phaser.GameObjects.Graphics;
  private drawnCursor = '';
  /** Shows the cursor at the tile in the middle of the view, or hides it. */
  toggleKeyCursor(on = !this.keyCursor) {
    if (!on) {
      this.keyCursor = null;
      this.drawKeyCursor();
      return null;
    }
    const c = this.cameras.main;
    const centre = uniso(c.worldView.centerX, c.worldView.centerY);
    const clamp = (v: number) =>
      Math.min(battleMapSize(this.model.battle) - 1, Math.max(0, Math.floor(v)));
    this.keyCursor = { x: clamp(centre.x), y: clamp(centre.y) };
    this.afterCursorMove();
    return this.keyCursor;
  }
  moveKeyCursor(dx: number, dy: number) {
    if (!this.keyCursor) return null;
    const clamp = (v: number) => Math.min(battleMapSize(this.model.battle) - 1, Math.max(0, v));
    this.keyCursor = { x: clamp(this.keyCursor.x + dx), y: clamp(this.keyCursor.y + dy) };
    this.afterCursorMove();
    return this.keyCursor;
  }
  private afterCursorMove() {
    const cursor = this.keyCursor!;
    const p = iso(cursor.x + 0.5, cursor.y + 0.5),
      view = this.cameras.main.worldView;
    // Keep the cursor clear of the view's edges: the camera follows it.
    const inset = Math.min(view.width, view.height) * 0.2;
    if (
      p.x < view.x + inset ||
      p.x > view.right - inset ||
      p.y < view.y + inset ||
      p.y > view.bottom - inset
    ) {
      this.cameras.main.centerOn(p.x, p.y);
      this.clampCamera();
    }
    if (this.model.placement) this.updateGhost(this.pointerScreen());
    this.drawKeyCursor();
  }
  private drawKeyCursor() {
    const cursor = this.keyCursor;
    const key = cursor ? `${cursor.x},${cursor.y}` : '';
    if (key === this.drawnCursor) return;
    this.drawnCursor = key;
    this.cursorGraphics ??= this.add.graphics().setDepth(6650);
    const g = this.cursorGraphics.clear();
    if (!cursor) return;
    const corners = [
      iso(cursor.x, cursor.y),
      iso(cursor.x + 1, cursor.y),
      iso(cursor.x + 1, cursor.y + 1),
      iso(cursor.x, cursor.y + 1),
    ];
    g.lineStyle(3, 0xffe066, 1).strokePoints(corners, true, true);
    g.fillStyle(0xffe066, 0.18).fillPoints(corners, true, true);
  }
  /** What stands on a tile: the building or obstacle covering it, if any. */
  private occupant(x: number, y: number) {
    const building = this.model.buildings.find((b) => {
      const size = BUILDINGS[b.kind].size;
      return (
        this.model.visibleBuilding(b) && x >= b.x && x < b.x + size && y >= b.y && y < b.y + size
      );
    });
    if (building) return { building };
    const obstacle = this.model.obstacles.find((o) => {
      const size = OBSTACLES[o.kind].size;
      return x >= o.x && x < o.x + size && y >= o.y && y < o.y + size;
    });
    if (obstacle) return { obstacle };
    const decoration = this.model.battle
      ? undefined
      : this.model.decorations.find((d) => {
          const size = DECORATIONS[d.kind].size;
          return x >= d.x && x < d.x + size && y >= d.y && y < d.y + size;
        });
    return decoration ? { decoration } : {};
  }
  /** A short description of the cursor tile, for the HUD to announce. */
  describeKeyCursor() {
    const cursor = this.keyCursor;
    if (!cursor) return 'Map cursor off';
    const { building, obstacle, decoration } = this.occupant(cursor.x, cursor.y);
    const what = building
      ? `${BUILDINGS[building.kind].name} level ${building.level}`
      : obstacle
        ? OBSTACLES[obstacle.kind].name
        : decoration
          ? DECORATIONS[decoration.kind].name
          : this.model.decorationPlacement
            ? this.model.canPlaceDecoration(
                this.model.decorationPlacement,
                cursor.x,
                cursor.y,
                this.model.movingDecoration ?? undefined,
              )
              ? 'clear ground'
              : 'blocked'
            : this.model.placement
              ? this.model.canPlace(
                  this.model.placement,
                  cursor.x,
                  cursor.y,
                  this.model.moving ?? undefined,
                )
                ? 'clear ground'
                : 'blocked'
              : this.model.battle
                ? this.model.deployBlocked(cursor.x + 0.5, cursor.y + 0.5)
                  ? 'no deploying here'
                  : 'open ground'
                : 'open ground';
    return `Tile ${cursor.x + 1}, ${cursor.y + 1}: ${what}`;
  }
  /**
   * Enter on the cursor tile does what a tap there does: place the building being placed, move a
   * wall row, deploy the selected troop, spell or hero, or select what stands there.
   */
  activateKeyCursor() {
    const cursor = this.keyCursor;
    if (!cursor || this.uiBlocked) return;
    const { x, y } = cursor;
    if (this.model.wallMove) return void this.model.previewWallMove(x, y);
    if (this.model.placement) {
      this.chooseBuildTile(x, y);
      return;
    }
    if (this.model.decorationPlacement) {
      if (this.model.placeDecoration(x, y)) this.audio.play('click');
      return;
    }
    if (this.model.movingObstacle !== null) {
      if (this.model.placeObstacle(x, y)) this.audio.play('click');
      return;
    }
    if (this.model.battle) {
      if (this.battleArtPending()) return void this.model.notify(this.battleArtWaitMessage());
      if (this.model.activeSpell) {
        if (this.model.castSpell(x + 0.5, y + 0.5)) this.castFeedback();
        return;
      }
      if (this.model.tacticalScouting && this.model.inspectTacticalTile(this.occupant(x, y).building, x + 0.5, y + 0.5)) return;
      if (this.model.deploymentSelected && this.model.deploy(x + 0.5, y + 0.5))
        this.deployFeedback();
      return;
    }
    const { building, obstacle, decoration } = this.occupant(x, y);
    if (decoration) this.model.selectDecoration(decoration.id);
    else this.model.selected = building?.id ?? (obstacle ? -obstacle.id : null);
    this.model.changed();
    this.onSelect();
    if (building && !decoration) this.audio.playBuilding(building.kind, 'pickup');
  }
  /** Centres the camera on a building (keyboard and card navigation). */
  focusBuilding(id: number) {
    const b = this.model.buildings.find((v) => v.id === id);
    if (!b) return;
    const size = BUILDINGS[b.kind].size,
      p = iso(b.x + size / 2, b.y + size / 2);
    this.cameras.main.centerOn(p.x, p.y);
    this.clampCamera();
  }
  /** Restore the village view against the current viewport after a raid or replay. */
  private restoreHomeCamera() {
    const view = this.homeCamera;
    if (!view || this.viewportEmpty) return;
    this.homeCamera = undefined;
    if (view.recenter) {
      this.resetCamera(view.zoom);
      return;
    }
    this.updateBaseZoom();
    this.rememberViewport();
    this.setZoom(view.zoom);
    this.cameras.main.centerOn(view.x, view.y);
    this.clampCamera();
  }
  // A narrow viewport can force the camera off the player's chosen landmark. Keep
  // the intended view across resizes while the camera stays at the clamped pose.
  private resizeIntent?: {
    x: number;
    y: number;
    zoom: number;
    actualX: number;
    actualY: number;
    actualZoom: number;
  };
  private resizeCamera() {
    // A new viewport invalidates both a held press and a pending rapid tap.
    this.cancelMapGesture();
    const c = this.cameras.main;
    // Phaser has resized the viewport, but scroll still refers to its previous size.
    const lastX = c.scrollX + this.cameraViewport.width / 2;
    const lastY = c.scrollY + this.cameraViewport.height / 2;
    const previous = this.resizeIntent;
    const unchanged =
      previous &&
      Math.abs(previous.actualX - lastX) < 0.001 &&
      Math.abs(previous.actualY - lastY) < 0.001 &&
      Math.abs(previous.actualZoom - this.viewZoom) < 0.000001;
    const x = unchanged ? previous.x : lastX;
    const y = unchanged ? previous.y : lastY;
    const zoom = unchanged ? previous.zoom : this.viewZoom;
    if (this.viewportEmpty) {
      // Nothing to frame yet; keep the last view.
    } else if (this.mode === 'home' && this.homeCamera) {
      this.restoreHomeCamera();
    } else if (this.welcomeCamera && this.greetingVillage &&
      Math.abs(this.welcomeCamera.x - lastX) < .001 && Math.abs(this.welcomeCamera.y - lastY) < .001 &&
      Math.abs(this.welcomeCamera.zoom - this.viewZoom) < .000001) {
      this.resetCamera();
    } else if (!this.cameraFramed || ![x, y, zoom].every(Number.isFinite) || !(zoom > 0)) {
      // The canvas had no area when the camera was last framed: frame it now.
      this.resetCamera();
    } else {
      this.updateBaseZoom();
      this.rememberViewport();
      this.setZoom(zoom);
      c.centerOn(x, y);
      this.clampCamera();
      this.resizeIntent = {
        x,
        y,
        zoom,
        actualX: c.scrollX + c.width / 2,
        actualY: c.scrollY + c.height / 2,
        actualZoom: this.viewZoom,
      };
    }
    this.ghostPoint = undefined;
    // Reproject the last DOM position into the new buffer for a stationary cursor.
    const pointer = this.input.activePointer;
    const event = pointer.event;
    if (event && 'clientX' in event) {
      const point = this.canvasPoint(event.clientX, event.clientY);
      pointer.position.set(point.x, point.y);
    }
  }
  setZoom(value: number) {
    this.resizeIntent = undefined;
    const { width, height } = this.scale.canvasBounds;
    const [referenceWidth, referenceHeight] = hallField.close.viewport;
    const close = this.model.state.tutorial && !this.model.battle
      ? Math.min(width / referenceWidth, height / referenceHeight) * hallField.close.tileWidth / TILE_WIDTH : 0;
    const zoom = Phaser.Math.Clamp(value, this.minZoom, Math.max(close, this.baseZoom * 2));
    this.cameras.main.setZoom(zoom * this.scale.displayScale.x, zoom * this.scale.displayScale.y);
    this.clampCamera();
  }
  /** Move the previous focal point to (x, y) in canvas pixels. A wheel has one fixed focus. */
  zoomAt(value: number, x: number, y: number, fromX = x, fromY = y) {
    const c = this.cameras.main;
    const worldX = c.scrollX + c.width / 2 + (fromX - c.width / 2) / c.zoomX,
      worldY = c.scrollY + c.height / 2 + (fromY - c.height / 2) / c.zoomY;
    this.setZoom(value);
    c.scrollX = worldX - c.width / 2 - (x - c.width / 2) / c.zoomX;
    c.scrollY = worldY - c.height / 2 - (y - c.height / 2) / c.zoomY;
    this.clampCamera();
  }
  zoomBy(delta: number) {
    this.setZoom(this.viewZoom * delta);
  }
  clampCamera() {
    const c = this.cameras.main,
      vw = c.width / c.zoomX,
      vh = c.height / c.zoomY;
    const centerX = Phaser.Math.Clamp(
        c.scrollX + c.width / 2,
        this.worldBounds.left + Math.min(vw / 2 - CAMERA_MARGIN, this.worldBounds.width / 2),
        this.worldBounds.left +
          Math.max(this.worldBounds.width - vw / 2 + CAMERA_MARGIN, this.worldBounds.width / 2),
      ),
      centerY = Phaser.Math.Clamp(
        c.scrollY + c.height / 2,
        Math.min(vh / 2 - CAMERA_MARGIN, this.worldBounds.height / 2),
        Math.max(this.worldBounds.height - vh / 2 + CAMERA_MARGIN, this.worldBounds.height / 2),
      );
    if (this.onHomeGround && this.terrain) {
      const { x, y, displayWidth, displayHeight } = this.terrain;
      const dx = Math.max(0, (displayWidth - vw) / 2);
      const dy = Math.max(0, (displayHeight - vh) / 2);
      c.centerOn(
        Phaser.Math.Clamp(centerX, x - dx, x + dx),
        Phaser.Math.Clamp(centerY, y - dy, y + dy),
      );
    } else c.centerOn(centerX, centerY);
  }
  /** Decides once per gesture whether a drag pans, deploys, or moves a building. */
  private classifyDrag(p: Phaser.Input.Pointer): 'pan' | 'deploy' | 'drag-building' | 'drag-wall' | 'drag-preview' {
    if (this.down?.previewOffset) return 'drag-preview';
    if (this.model.wallMove) return this.wallDragOffset ? 'drag-wall' : 'pan';
    if (this.wallDragOffset && this.model.wallAxis && this.model.beginWallMove()) return 'drag-wall';
    if (this.model.editing && this.down?.building?.id != null) return 'drag-building';
    if (this.canHoldDeploy()) {
      // A deliberate press then drag paints troops; a quick flick still pans.
      const deliberate = performance.now() - (this.down?.t ?? 0) >= 160;
      const grid = this.gridAtPointer(p);
      if (deliberate && !this.model.deployBlocked(grid.x, grid.y)) return 'deploy';
    }
    return 'pan';
  }
  /** True when a press on the battlefield may deploy the selected troop. */
  private canHoldDeploy() {
    const b = this.model.battle;
    return (
      !!b &&
      !this.down?.artBlocked &&
      this.down?.guideStep === this.model.guideStep &&
      !this.model.replay &&
      !b.finished &&
      !this.model.placement &&
      !this.model.activeSpell &&
      !this.model.activeHero &&
      !this.model.activeHeroKind &&
      this.model.troopSelected &&
      this.model.troopRemaining(this.model.activeTroop) > 0 &&
      !this.battleArtPending()
    );
  }
  /**
   * Press and hold: a finger held still keeps dropping the selected troop, slowly at first
   * and then faster, as in Clash. Moving the held finger paints troops along the drag instead.
   */
  private stepHoldDeploy(now: number) {
    const down = this.down;
    if (!down || this.uiBlocked || (this.gesture !== 'none' && this.gesture !== 'deploy')) return;
    if (this.input.manager.pointers.filter((v) => v.isDown).length !== 1) return;
    if (now - down.t < HOLD_DEPLOY_DELAY_MS || !this.canHoldDeploy()) return;
    if (this.gesture === 'none') {
      // The release must not also count as a tap.
      this.gesture = 'deploy';
      this.dragged = true;
      this.holdNext = now;
    }
    if (now < this.holdNext) return;
    const pointer = this.input.activePointer;
    const held = now - down.t - HOLD_DEPLOY_DELAY_MS;
    this.holdNext =
      now + Math.max(HOLD_DEPLOY_FASTEST_MS, HOLD_DEPLOY_FIRST_MS - held * HOLD_DEPLOY_RAMP);
    if (!this.pointerOverCanvas(pointer)) return;
    const grid = this.gridAtPointer(pointer);
    if (this.holdBlocked(grid.x, grid.y)) return;
    if (this.model.deploy(grid.x, grid.y)) {
      this.lastDeploy = { x: grid.x, y: grid.y };
      this.model.selected = null;
      this.recordDeployRipple(grid.x, grid.y);
      this.deployFeedback();
    }
  }
  private holdBlocked(x: number, y: number) {
    const blocked = this.model.deployBlocked(x, y);
    const down = this.down;
    if (blocked && down && !down.rejectedDeployment) {
      this.boundaryShownAt = performance.now();
      this.model.notify(DEPLOYMENT_BOUNDARY_WARNING);
      this.invalidDrop = { x, y, at: performance.now() };
      this.audio.playInvalid();
    }
    if (down) down.rejectedDeployment = blocked;
    return blocked;
  }
  private dragDeploy(p: Phaser.Input.Pointer) {
    if (this.down?.guideStep !== this.model.guideStep || !this.pointerOverCanvas(p)) return;
    const grid = this.gridAtPointer(p);
    if (Math.hypot(grid.x - this.lastDeploy.x, grid.y - this.lastDeploy.y) < 0.75) return;
    if (this.holdBlocked(grid.x, grid.y)) return;
    if (this.model.deploy(grid.x, grid.y)) {
      this.lastDeploy = { x: grid.x, y: grid.y };
      this.recordDeployRipple(grid.x, grid.y);
      this.deployFeedback();
    }
  }
  private dragBuilding(p: Phaser.Input.Pointer) {
    const held = this.down?.building;
    if (!held) return;
    const grid = this.gridAtPointer(p);
    // Preserve the picked point even when the finger lands on the edge or roof.
    this.model.dragTo(
      held.id,
      Math.round(grid.x + held.offsetX),
      Math.round(grid.y + held.offsetY),
    );
  }
  private tap(p: Phaser.Input.Pointer) {
    const world = this.cameras.main.getWorldPoint(p.x, p.y),
      grid = uniso(world.x, world.y);
    // A field tap outside the defender dismisses inspection, including taps consumed by a resource bubble.
    if (this.model.guardianPatrol) this.model.selected = null;
    if (this.model.wallMove) {
      this.model.previewWallMove(Math.floor(grid.x), Math.floor(grid.y));
      return;
    }
    if (this.model.placement) {
      this.chooseBuildTile(Math.floor(grid.x), Math.floor(grid.y));
      return;
    }
    if (this.model.decorationPlacement) {
      if (this.model.placeDecoration(Math.floor(grid.x), Math.floor(grid.y)))
        this.audio.play('click');
      return;
    }
    if (this.model.movingObstacle !== null) {
      if (this.model.placeObstacle(Math.floor(grid.x), Math.floor(grid.y)))
        this.audio.play('click');
      return;
    }
    if (this.model.battle) {
      if (this.battleArtPending()) {
        this.model.notify(this.battleArtWaitMessage());
        return;
      }
      this.boundaryShownAt = performance.now();
      const reviveHero =
        !this.model.replay && this.reviveTargets.pick(world.x, world.y, this.cameras.main.zoom);
      if (reviveHero) {
        if (this.model.castReviveOnHero(reviveHero)) this.castFeedback();
        return;
      }
      if (this.model.activeSpell) {
        if (this.model.castSpell(grid.x, grid.y)) this.castFeedback();
        return;
      }
      const hit = this.pickBuilding(world.x, world.y, grid);
      if (this.model.inspectTacticalTile(hit, grid.x, grid.y)) return;
      if (
        !this.model.battle.regularMatch && !this.model.openingPayback && hit &&
        hit.hp > 0 &&
        (isDefense(hit.kind) || (hit.kind === 'builder' && buildingRange(hit) !== undefined)) &&
        this.model.deployBlocked(grid.x, grid.y)
      ) {
        const d = BUILDINGS[hit.kind];
        this.model.selected = hit.id;
        this.model.changed();
        const geared = hit.geared && nativeDefense(this.model.battle, hit);
        const mode = geared
          ? hit.kind === 'archertower'
            ? ' · Fast Attack'
            : ' · Burst mode'
          : '';
        this.model.notify(
          `${d.name} · Level ${hit.level}${mode} · Range ${d.minRange ? `${d.minRange}–` : ''}${buildingRange(hit)} tiles${d.minRange ? (hit.kind === 'mortar' ? ' · Red ring = blind spot' : ' · Orange ring = blind spot') : ''}${hit.kind === 'xbow' ? ` · ${hit.xbowMode === 'both' ? 'Ground & air' : 'Ground only'} · ${(this.model.battle.xbows?.[hit.id]?.ammunition ?? 1500).toLocaleString()} bolts` : ''}`,
        );
        return;
      }
      if (!this.model.deploymentSelected) return;
      if (this.model.deploy(grid.x, grid.y)) {
        this.model.selected = null;
        this.recordDeployRipple(grid.x, grid.y);
        this.deployFeedback();
      } else if (this.model.deployBlocked(grid.x, grid.y)) {
        this.invalidDrop = { x: grid.x, y: grid.y, at: performance.now() };
        this.audio.playInvalid();
      }
      return;
    }
    if (!this.model.editing) {
      let hit: [number, Phaser.GameObjects.Image] | undefined;
      for (const entry of this.bubbles) {
        const bubble = entry[1];
        if ((!hit || bubble.depth > hit[1].depth) && bubble.getBounds().contains(world.x, world.y))
          hit = entry;
      }
      if (hit) {
        const producer = this.model.buildings.find(b => b.id === hit[0]);
        const resource = producer && !producer.upgradeEnd && producedResource(producer.kind);
        if (resource) this.model.collect(undefined, resource);
        return;
      }
    }
    const hit = this.pickBuilding(world.x, world.y, grid);
    if (!this.model.editing && this.hitsRoofGuardian(world.x, world.y, hit) && this.model.inspectGuardianPatrol()) {
      this.onSelect();
      return;
    }
    if (!this.model.editing && hit && this.bubbles.has(hit.id)) {
      const resource = producedResource(hit.kind);
      // A full wallet leaves the building selectable for Info and upgrades.
      if (resource && this.model.state[resource] < this.model.resourceCap(resource)) {
        this.model.collect(undefined, resource);
        return;
      }
    }
    // The Trader's camp and the Super Troop building stand beside the field, clear of it.
    const object = hit ? undefined : this.villageObjectAt(world.x, world.y);
    if (object) {
      this.model.selected = null;
      this.model.selectDecoration(null);
      this.audio.play('click');
      this.onVillageObject(object.opens);
      return;
    }
    // Front-most (deepest) obstacle under the tap, without copying and sorting them all.
    let obstacle: [number, Phaser.GameObjects.Image] | undefined;
    if (!hit)
      for (const entry of this.obstacleSprites) {
        const im = entry[1];
        if (
          im.visible &&
          (!obstacle || im.depth > obstacle[1].depth) &&
          im.getBounds().contains(world.x, world.y)
        )
          obstacle = entry;
      }
    // A decoration in front of that obstacle wins the tap.
    let decoration: [number, Phaser.GameObjects.Image] | undefined;
    if (!hit)
      for (const entry of this.decorationSprites) {
        const im = entry[1];
        if (
          im.visible &&
          (!decoration || im.depth > decoration[1].depth) &&
          (!obstacle || im.depth > obstacle[1].depth) &&
          im.getBounds().contains(world.x, world.y)
        )
          decoration = entry;
      }
    if (decoration) this.model.selectDecoration(decoration[0]);
    else this.model.selected = hit?.id ?? (obstacle ? -obstacle[0] : null);
    this.model.changed();
    this.onSelect();
    if (hit) this.audio.playBuilding(hit.kind, 'pickup');
    else if (decoration) this.audio.play('click');
  }
  gridAtPointer(p: { x: number; y: number }) {
    const world = this.cameras.main.getWorldPoint(p.x, p.y);
    return uniso(world.x, world.y);
  }
  /** Converts a DOM pointer position, so the shop drawer can drag onto the map. */
  canvasPoint(clientX: number, clientY: number) {
    const rect = this.game.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * this.scale.width) / rect.width,
      y: ((clientY - rect.top) * this.scale.height) / rect.height,
    };
  }
  private pointerOverCanvas(pointer: { x: number; y: number }) {
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const x = rect.left + (pointer.x * rect.width) / this.scale.width;
    const y = rect.top + (pointer.y * rect.height) / this.scale.height;
    return this.isMapScreenPoint(x, y);
  }
  isMapScreenPoint(clientX: number, clientY: number) {
    return document.elementFromPoint(clientX, clientY) === this.game.canvas;
  }
  gridAtScreen(clientX: number, clientY: number) {
    return this.gridAtPointer(this.canvasPoint(clientX, clientY));
  }
  /** A ground tap or Shop drop proposes the first Cannon location until the player confirms. */
  chooseBuildTile(x: number, y: number) {
    if (!this.model.openingPlacementPreview) return this.placeBuilding(x, y);
    const middle = Math.floor(BUILDINGS[this.model.placement!].size / 2);
    this.model.moveOpeningPlacementPreview(x - middle, y - middle);
    return true;
  }
  /** Commit through the normal build rules and play the corresponding placement sound. */
  placeBuilding(x: number, y: number) {
    const kind = this.model.placement;
    if (!this.model.place(x, y)) return false;
    if (
      kind !== 'archertower' &&
      kind !== 'darkdrill' &&
      kind !== 'tesla' &&
      kind !== 'bombtower' &&
      kind !== 'seekingairmine' &&
      kind !== 'airsweeper' &&
      kind !== 'mortar' &&
      kind !== 'cannon' &&
      kind !== 'xbow' &&
      kind !== 'wizardtower'
    )
      if (kind) this.audio.playBuilding(kind, 'place');
      else this.audio.play('build');
    return true;
  }
  private frameOpeningPlacement(tile: { x: number; y: number }) {
    if (this.viewportEmpty) return;
    const { width, height } = this.scale.canvasBounds;
    const middle = BUILDINGS[this.model.placement!].size / 2;
    const ground = iso(tile.x + middle, tile.y + middle);
    // The 960×720 reference shows a 140px-wide footprint centered at (456,382).
    // Preserve the ordinary Home zoom when the web viewport is upright.
    const landscape = width >= height;
    if (landscape) this.setZoom(Math.min(width / 960, height / 720) * 140 / (BUILDINGS.cannon.size * TILE_WIDTH));
    const dx = landscape ? width * (.5 - 456 / 960) : 0;
    const dy = height * (.5 - (landscape ? 382 / 720 : .44));
    this.cameras.main.centerOn(ground.x + dx / this.viewZoom, ground.y + dy / this.viewZoom);
    this.clampCamera();
  }
  /** Drives the placement ghost from a DOM drag that Phaser never sees. */
  trackGhost(clientX: number, clientY: number) {
    this.ghostPoint = this.canvasPoint(clientX, clientY);
    this.updateGhost(this.ghostPoint);
  }
  releaseGhost() {
    this.ghostPoint = undefined;
  }
  private ghostPoint?: { x: number; y: number };
  private lastGhostTile?: { x: number; y: number; size: number; valid: boolean };
  private lastSelectedId: number | null = null;
  private selectAt = 0;
  private pointerScreen(): { x: number; y: number } {
    return this.ghostPoint ?? this.input.activePointer;
  }
  /** Confirms placement at the last valid ghost tile on the map (touch/banner ✓ button). */
  confirmGhostPlacement() {
    const opening = this.model.openingPlacementPreview;
    if (opening) return this.placeBuilding(opening.x, opening.y);
    const candidate = this.lastGhostTile?.valid
      ? this.lastGhostTile
      : this.updateGhost(this.pointerScreen());
    if (!candidate?.valid) return false;
    if (this.model.placement) {
      const ok = this.placeBuilding(candidate.x, candidate.y);
      if (ok) this.lastGhostTile = undefined;
      return ok;
    }
    if (this.model.decorationPlacement) {
      if (!this.model.placeDecoration(candidate.x, candidate.y)) return false;
      this.lastGhostTile = undefined;
      this.audio.play('click');
      return true;
    }
    if (this.model.movingObstacle !== null) {
      if (!this.model.placeObstacle(candidate.x, candidate.y)) return false;
      this.lastGhostTile = undefined;
      this.audio.play('click');
      return true;
    }
    return false;
  }
  /**
   * Cache the exclusion outline for each layout. Earlier battle rules can change its footprint during combat.
   */
  private battleBoundary() {
    const b = this.model.battle;
    if (!b) return [];
    const mapSize = battleMapSize(b);
    let signature = ((b.index * 2654435761) ^ mapSize ^ (this.model.deploymentMargin * 2)) | 0;
    for (const v of b.buildings) {
      if (!blocksBattleDeployment(b, v)) continue;
      // Two practice layouts can have the same IDs with different positions or sizes.
      signature = (signature * 31 + v.id * 17 + v.x * 7 + v.y * 3 + BUILDINGS[v.kind].size) | 0;
    }
    if (signature === this.boundary.signature) return this.boundary.edges;
    const footprints = b.buildings
      .filter((v) => blocksBattleDeployment(b, v))
      .map((v) => ({ x: v.x, y: v.y, size: BUILDINGS[v.kind].size }));
    const edges = deploymentBoundary(footprints, mapSize, this.blockedGrid, this.model.deploymentMargin);
    this.boundary = { signature, edges };
    return edges;
  }
  private nativeBuildingBounds(b: Building) {
    const late = this.lateCampaign.bounds(b);
    if (late) return late;
    if (b.kind === 'archertower' && (!this.model.battle || this.model.battle.nativeArcherTowers))
      return villageArcherTowerBounds(
        b,
        this.model.reducedMotion ? 0 : (this.model.battle?.elapsed ?? this.renderClock / 1000),
        this.model.battle,
        this.model.reducedMotion,
      );
    if (b.kind === 'darkdrill')
      return darkDrillBounds(
        b,
        this.model.reducedMotion ? 0 : (this.model.battle?.elapsed ?? this.renderClock / 1000),
      );
    if (b.npc === 'tutorial-cannon' && this.model.battle?.nativeTutorialCannon) {
      if (b.hp > 0) return cannonBounds(b.level, 'setup', true);
      const { scale, anchorX, anchorY } = TUTORIAL_CANNON_ART;
      const [l, t, r, d] = paybackArt.cannon.rubble.bounds;
      return [(l - anchorX) * scale, (t - anchorY) * scale, (r - anchorX) * scale, (d - anchorY) * scale];
    }
    const state =
      b.hp <= 0 ? 'ruin' : b.constructing ? 'constructing' : b.upgradeEnd ? 'upgrading' : 'setup';
    if (b.kind === 'cannon' && !b.npc) return cannonBounds(b.level, state, false, showsDoubleCannon(b, this.model.battle));
    if (b.kind === 'mortar') return mortarBounds(b.level, state, mortarBodyMode(b));
    const sample =
      b.kind === 'inferno'
        ? infernoBounds
        : b.kind === 'clancastle'
          ? castleBounds
          : b.kind === 'airsweeper'
            ? sweeperBounds
            : b.kind === 'tesla'
              ? teslaBodyBounds
              : b.kind === 'bombtower'
                ? bombTowerBounds
                : b.kind === 'wizardtower'
                  ? wizardTowerBounds
                  : b.kind === 'seekingairmine'
                    ? seekingMineBounds
                    : undefined;
    if (!sample) return;
    if (b.kind === 'seekingairmine' && state === 'setup' && seekingMineArtLoaded()) {
      const pose = seekingMineBodyState(
        this.model.battle?.traps[b.id],
        this.model.battle?.elapsed ?? 0,
        this.model.reducedMotion,
        !!this.model.battle?.finished,
      );
      return seekingMineBounds(b.level, pose.state);
    }
    if (b.kind === 'inferno')
      return infernoBounds(
        b.level,
        state,
        this.model.reducedMotion ? 0 : (this.model.battle?.elapsed ?? this.renderClock / 1000),
        b.infernoMode ?? 'single',
      );
    return sample(b.level, state);
  }
  pickBuilding(wx: number, wy: number, grid: { x: number; y: number }) {
    // A small ground trap must remain selectable beneath a neighbouring roof.
    const groundTrap = this.model.buildings.find(
      (b) =>
        isTrap(b.kind) &&
        this.model.visibleBuilding(b) &&
        grid.x >= b.x &&
        grid.y >= b.y &&
        grid.x < b.x + BUILDINGS[b.kind].size &&
        grid.y < b.y + BUILDINGS[b.kind].size,
    );
    if (groundTrap) return groundTrap;
    const sorted = this.model.buildings
      .filter((b) => b.kind !== 'wall' && this.model.visibleBuilding(b))
      .sort((a, b) => b.x + b.y - (a.x + a.y));
    for (const b of sorted) {
      const im = this.sprites.get(b.id);
      const bounds = this.nativeBuildingBounds(b) ?? this.villageNativePresentation.homeFieldHitBounds(b);
      if (im && bounds) {
        if (
          wx > im.x + bounds[0] &&
          wx < im.x + bounds[2] &&
          wy > im.y + bounds[1] &&
          wy < im.y + bounds[3]
        )
          return b;
        continue;
      }
      if (
        im &&
        wx > im.x - im.displayWidth * 0.42 &&
        wx < im.x + im.displayWidth * 0.42 &&
        wy >
          im.y -
            im.displayHeight *
              (['xbow', 'darkstorage'].includes(b.kind) || isGoblinBuilding(b.npc)
                ? im.originY
                : 0.83) &&
        wy < im.y + im.displayHeight * 0.06
      )
        return b;
    }
    return this.model.buildings.find(
      (b) =>
        this.model.visibleBuilding(b) &&
        grid.x >= b.x &&
        grid.y >= b.y &&
        grid.x < b.x + BUILDINGS[b.kind].size &&
        grid.y < b.y + BUILDINGS[b.kind].size,
    );
  }
  private heroSummonArt() {
    return heroSummonLevels(this.model.battle?.nativeHeroes ?? this.model.heroSetups(), (kind) =>
      this.model.troopLevel(kind as TroopKind),
    );
  }
  /** Army and active Puppet tiers, including source secondary/summoned descendants. */
  private wantedTroopArtLevels() {
    const summons = this.heroSummonArt();
    for (const { kind, level } of this.model.battle?.siegeCargo?.troops ?? [])
      summons.set(kind, [...(summons.get(kind) ?? []), level]);
    const wanted = new Set<string>();
    for (const army of [this.model.state.army, this.model.battle?.carriedArmy]) {
      if (!army) continue;
      for (const [kind, count] of Object.entries(army)) if (count > 0) wanted.add(kind);
    }
    if (
      this.model.battle?.nativeFrostmites &&
      this.model.battle.nativeHeroes?.some((hero) => hero.pet?.kind === 'frosty')
    )
      wanted.add('frostmite');
    for (const child of carriedMiteArt(this.model.battle)) wanted.add(child);
    for (const kind of summons.keys()) wanted.add(kind);
    if (
      (!this.model.battle || this.model.battle.nativeSuperHogSplit) &&
      wanted.has('superhogrider')
    ) {
      wanted.add('superhog');
      wanted.add('superrider');
    }
    return spawnedTroopArtLevels(
      new Map(
        [...wanted].map((kind) => {
          const summoned = summons.get(kind) ?? [];
          const carried =
            this.model.state.army[kind as TroopKind] ||
            this.model.battle?.carriedArmy?.[kind as TroopKind];
          const parent =
            kind === 'superhog' || kind === 'superrider'
              ? 'superhogrider'
              : Object.hasOwn(MITE_SPAWN_PARENTS, kind)
                ? MITE_SPAWN_PARENTS[kind as keyof typeof MITE_SPAWN_PARENTS]
                : kind;
          const levels = [
            ...(!summoned.length || carried ? [this.model.troopLevel(parent as TroopKind)] : []),
            ...summoned,
          ];
          return [kind, levels];
        }),
      ),
      {
        researchedLevel: (kind) => this.model.troopLevel(kind),
        siegeBarracksTroops: !this.model.battle || !!this.model.battle.nativeSiegeBarracksTroops,
      },
    );
  }
  private wantedTroopArt() {
    return [...this.wantedTroopArtLevels().keys()].sort();
  }
  /** Baked character atlases the home lineup or current battle needs. */
  private wantedHeroArt() {
    const wanted = new Set<string>();
    const assigned = this.model.petProgress.assigned;
    for (const kind of this.model.heroLineup) {
      wanted.add(`heroes-native/${kind}`);
      const pet = assigned[kind];
      if (pet) wanted.add(`heroes-native/${pet}`);
    }
    for (const hero of this.model.battle?.nativeHeroes ?? []) {
      wanted.add(`heroes-native/${hero.kind}`);
      if (hero.pet) wanted.add(`heroes-native/${hero.pet.kind}`);
      if (this.model.battle?.nativePhoenixResurrection && hero.pet?.kind === 'phoenix')
        wanted.add('heroes-native/phoenixegg');
      if (this.model.battle?.nativeSneezyController && hero.pet?.kind === 'sneezy')
        wanted.add('heroes-native/booger');
    }
    for (const defender of this.model.battle?.defenders ?? []) {
      if (defender.kind === 'hero' && defender.hero) wanted.add(`heroes-native/${defender.hero}`);
      else if (defender.kind === 'guardian' && defender.guardian)
        wanted.add(`guardians-native/${defender.guardian}`);
    }
    return wanted;
  }
  /**
   * Prefetch native packs for the carried army and hero lineup when they change (or after a
   * release), not on first deploy, so the portrait window never opens mid-battle.
   */
  private prefetchArmyArt() {
    const demand = this.wantedTroopArtLevels();
    const kinds = [...demand.keys()].sort();
    const levels = (kind: string) => demand.get(kind)!;
    const level = (kind: string) => levels(kind)[0];
    const signature = kinds.map((kind) => `${kind}:${levels(kind).join('/')}`).join(',');
    if (signature !== this.armyPrefetchSignature) {
      this.armyPrefetchSignature = signature;
      if (!this.model.battle) {
        // Home recipes can change without a mode transition. Drop the previous
        // army's pages before warming the next one, including pending decodes.
        this.troopNativePresentation?.clear();
        this.troopNativePresentation?.releaseExcept(new Set(kinds));
      }
      if (kinds.length) this.troopNativePresentation?.prefetch(kinds, levels);
      if (kinds.includes('electromite'))
        this.nativeProjectiles?.prefetchEffects(ELECTROMITE_EFFECTS);
    }
    if (
      this.model.battle?.nativeElectroDragon &&
      !this.model.reducedMotion &&
      kinds.includes('electrodragon')
    )
      this.nativeProjectiles?.prefetchEffects(ELECTRO_DRAGON_EFFECTS);
    if (
      this.model.battle?.nativeSuperWizard &&
      !this.model.reducedMotion &&
      kinds.includes('superwizard')
    )
      this.nativeProjectiles?.prefetchEffects(SUPER_WIZARD_EFFECTS);
    if (
      this.model.battle?.nativeArcherPiercing &&
      !this.model.reducedMotion &&
      kinds.includes('superarcher')
    )
      this.nativeProjectiles?.prefetchEffects(SUPER_ARCHER_EFFECTS);
    if (!this.model.reducedMotion)
      this.nativeProjectiles?.prefetchEffects(bowlerImpactArtNeeded(this.model.battle));
    this.overgrowthPresentation?.prefetch(this.model.battle);
    this.freezeSpellPresentation?.prefetch(this.model.battle);
    this.jumpSpellPresentation?.prefetch(this.model.battle);
    for (const view of this.fieldSpellPresentations.values()) view.prefetch(this.model.battle);
    this.recallPresentation?.prefetch(this.model.battle);
    this.reviveTargets?.prefetch(this.model.battle);
    const setups = this.model.reducedMotion
      ? []
      : [...this.model.heroSetups(), ...(this.model.battle?.nativeHeroes ?? [])];
    const setupSignature = JSON.stringify(
      setups.map(({ kind, level, items, pet }) => ({ kind, level, items, pet })),
    );
    const fireball = !this.model.battle || !!this.model.battle.nativeWardenFireball;
    const giantArrow = !this.model.battle || !!this.model.battle.nativeGiantArrow;
    const frostFlake = !this.model.battle || !!this.model.battle.nativeFrostFlake;
    const electroBoots = !this.model.battle || !!this.model.battle.nativeElectroBootsPresentation;
    const spikyBall = !this.model.battle || !!this.model.battle.nativeSpikyBall;
    const darkOrb = !this.model.battle || !!this.model.battle.nativeDarkOrb;
    const seekingShield = !this.model.battle || !!this.model.battle.nativeSeekingShield;
    const superHog = !this.model.battle || !!this.model.battle.nativeSuperHogSplit;
    const superMinion = !this.model.battle || !!this.model.battle.nativeSuperMinionLongShots;
    const split =
      superHog && kinds.includes('superhogrider')
        ? superHogSplitStats(level('superhogrider'))
        : undefined;
    const projectiles = this.model.reducedMotion
      ? ''
      : `${signature}|${setupSignature}|phoenix:${!!this.model.battle?.nativePhoenixResurrection}|fireball:${fireball}|giant-arrow:${giantArrow}|frost-flake:${frostFlake}|electro-boots:${electroBoots}|spiky-ball:${spikyBall}|dark-orb:${darkOrb}|seeking-shield:${seekingShield}|super-hog:${superHog}|super-minion:${superMinion}`;
    if (projectiles !== this.projectilePrefetchSignature) {
      this.projectilePrefetchSignature = projectiles;
      this.nativeProjectiles?.prefetch(
        projectiles
          ? [
              ...kinds.flatMap((kind) =>
                levels(kind).flatMap((tier) => {
                  const stats = nativeUnitStats(kind, tier),
                    opening = superMinion ? superMinionLongShot(stats) : undefined;
                  return opening ? [stats.projectile, opening.projectile] : [stats.projectile];
                }),
              ),
              ...(split ? [split.projectile] : []),
              ...heroProjectileNames(setups, {
                phoenixResurrection: !!this.model.battle?.nativePhoenixResurrection,
                wardenFireball: fireball,
                giantArrow,
                frostFlake,
                spikyBall,
                seekingShield,
              }),
            ]
          : [],
      );
      if (projectiles && split) this.nativeProjectiles?.prefetchEffects([SUPER_HOG_LANDING_EFFECT]);
      if (fireball && !this.model.reducedMotion)
        this.nativeProjectiles?.prefetchEffects(fireballEffects(setups));
      if (
        giantArrow &&
        !this.model.reducedMotion &&
        setups.some(
          (hero) =>
            hero.kind === 'queen' && hero.items.some((item) => item.slug === 'piercing-arrow'),
        )
      )
        this.nativeProjectiles?.prefetchEffects(['Hero_Equip_AQ_Giant_Arrow_Trail']);
      if (frostFlake && !this.model.reducedMotion && frostFlakeCarried(setups)) {
        this.nativeProjectiles?.prefetchEffects([FROST_FLAKE_PRESENTATION.ActivationEffect]);
        this.nativeProjectiles?.prefetchEmitters([FROST_FLAKE_PRESENTATION.ParticleEmitter]);
      }
      if (electroBoots && !this.model.reducedMotion && electroBootsCarried(setups))
        this.nativeProjectiles?.prefetchEffects([ELECTRO_BOOTS_PRESENTATION.ActivationEffect]);
      if (spikyBall && !this.model.reducedMotion && spikyBallCarried(setups)) {
        this.nativeProjectiles?.prefetchEffects([SPIKY_BALL_PRESENTATION.impact]);
        this.nativeProjectiles?.prefetchEmitters([SPIKY_BALL_PRESENTATION.trail]);
      }
      if (darkOrb && !this.model.reducedMotion && darkOrbCarried(setups))
        this.nativeProjectiles?.prefetchEffects([
          DARK_ORB_PRESENTATION.SpawnEffect,
          DARK_ORB_PRESENTATION.DestroyedEffect,
          DARK_ORB_PRESENTATION.HitEffect,
        ]);
      if (seekingShield && !this.model.reducedMotion && seekingShieldCarried(setups)) {
        this.nativeProjectiles?.prefetchEffects([SEEKING_SHIELD_PRESENTATION.destroyed]);
        this.nativeProjectiles?.prefetchEmitters([SEEKING_SHIELD_PRESENTATION.trail]);
      }
    }
    const heroes = this.wantedHeroArt();
    const heroSignature = [...heroes].sort().join(',');
    if (heroSignature !== this.heroPrefetchSignature) {
      this.heroPrefetchSignature = heroSignature;
      if (!this.model.battle) {
        this.heroNativePresentation?.clear();
        this.heroNativePresentation?.releaseExcept(heroes);
      }
      if (heroes.size) this.heroNativePresentation?.prefetch(heroes);
    }
  }
  private homeBusyBuilders = 0;
  sync() {
    this.homeBusyBuilders = this.model.battle ? 0 : this.model.busy;
    // Traps whose state this full sync draws; ones that fire later reveal through syncTraps.
    this.trapsSynced = new Set(Object.keys(this.model.battle?.traps ?? {}).map(Number));
    if (this.lateAssetsPending())
      void this.loadLateAssets(
        !!this.model.battle,
        this.model.battle ?? undefined,
        this.wantedLateBuildings(),
      );
    if (this.deferredArtPending()) void this.loadFamilies(this.missingFamilies());
    this.retryFailedArt();
    const reduced = this.model.reducedMotion;
    if (reduced && !this.reducedCombatMotion) {
      this.combatEffects.clear();
      this.effectTimeline.clear();
    }
    this.reducedCombatMotion = reduced;
    if (this.model.reducedMotion) this.collectionEffects.clear();
    const mode = this.model.battle ? 'battle' : 'home';
    if (mode !== this.mode || this.renderedBattle !== this.model.battle) {
      this.deploymentFeedbackView.clear();
      if (mode === 'battle' && !this.model.goblinRaid) {
        this.deploymentFeedbackView.prefetch();
        this.deploymentFeedbackView.ringReady();
      }
      if (this.mode === 'home' && mode === 'battle' && this.cameraFramed && !this.homeCamera) {
        const c = this.cameras.main;
        this.homeCamera = {
          x: c.scrollX + this.cameraViewport.width / 2,
          y: c.scrollY + this.cameraViewport.height / 2,
          zoom: this.viewZoom,
        };
      }
      // A retry starts on the same guide step, but its camera has been framed afresh.
      this.guideFocus = '';
      this.combatEffects.clear();
      this.clearBuildingPresentations();
      this.garrisonPresentation.clear();
      this.villageNativePresentation.releaseExcept([
        ...this.model.state.buildings,
        ...this.model.buildings,
      ]);
      // Fetch every native pack the new village draws now, while scouting, rather than as each
      // building first scrolls into view (which swapped fallback sprites to native art in view).
      void prefetchVillageArt(this.model.buildings);
      if (mode === 'battle' && !reduced)
        this.nativeProjectiles.prefetch(
          this.model.buildings.flatMap((b) =>
            b.kind === 'airdefense'
              ? [airDefenseProjectileName(b.level)]
              : b.kind === 'airbomb' && !b.npc
                ? [airBombProjectileName(b.level)]
                : [],
          ),
        );
      if (this.model.battle?.nativeTutorialCannon) this.tutorialCannonRubble();
      if (this.cannonPresentation.artReady)
        void this.cannonPresentation.prefetchLevels(
          this.model.buildings.filter((b) => usesNativeCannon(b, this.model.battle)).map((b) => b.level),
        );
      void this.villageArcherTowers.prefetchLevels(
        this.model.buildings.filter((b) => b.kind === 'archertower').map((b) => b.level),
      );
      void this.prefetchDeferredArt(this.model.buildings);
      for (const hero of this.model.battle?.nativeHeroes ?? [])
        void this.deferredArt.request(heroKey(hero.kind), heroPortraitImage(hero.kind));
      // The army's walk sheets, while scouting, so deployed troops never wait on them.
      for (const [kind, count] of Object.entries(this.model.battle?.remaining ?? {}))
        if (count) this.walkSheet(kind);
      this.troopNativePresentation.clear();
      this.heroNativePresentation.clear();
      // Battle art accumulates forever otherwise: drop packs the new mode
      // cannot use (prefetch re-warms the rest before first deploy).
      {
        // The carried army and hero lineup stay warm too: the prefetch below would
        // otherwise fetch and decode them again right after they were dropped.
        const battle = mode === 'battle' ? this.model.battle : null;
        const keepTroops = new Set<string>(this.wantedTroopArt());
        if (battle) {
          for (const u of battle.units) keepTroops.add(u.kind);
        }
        this.troopNativePresentation.releaseExcept(keepTroops);
        this.heroNativePresentation.releaseExcept(this.wantedHeroArt());
        // Released packs must be fetched again: the prefetch below only runs on a
        // signature change, so a second battle would otherwise open on portraits.
        this.armyPrefetchSignature = '';
        this.projectilePrefetchSignature = '';
        this.heroPrefetchSignature = '';
      }
      this.nativeProjectiles.clear();
      this.overgrowthPresentation.clear();
      this.freezeSpellPresentation.clear();
      this.jumpSpellPresentation.clear();
      for (const view of this.fieldSpellPresentations.values()) view.clear();
      this.recallPresentation?.clear();
      this.reviveTargets?.clear();
      this.nativeDefenses.clear();
      this.villageArcherTowers.clear();
      this.archerTowerProjectiles.clear();
      this.cannonPresentation.clear();
      this.paybackTorches.clear();
      this.paybackResidents.clear();
      this.effectTimeline.clear();
      this.collectionEffects.clear();
      const keepCamera = !!this.model.replay && this.renderedReplay === this.model.replay;
      if (mode === 'home' && this.homeCamera && !this.renderedReplay && this.renderedBattle?.finished &&
          (this.renderedBattle.regularMatch || this.renderedBattle.fixedArmy)) {
        this.homeCamera.recenter = true;
      }
      this.renderedReplay = this.model.replay;
      this.renderedBattle = this.model.battle;
      // Short-lived combat effects must not survive a jump to an earlier timeline.
      const troops = new Set(this.unitSprites.values());
      for (const object of [...this.children.list]) {
        const display = object as Phaser.GameObjects.Image;
        if (
          display.depth >= 7000 &&
          !troops.has(display) &&
          object !== this.defenderMarkers &&
          object !== this.unitBars
        ) {
          this.tweens.killTweensOf(display);
          display.destroy();
        }
      }
      for (const im of this.campaignScenery) im.destroy();
      this.campaignScenery = [];
      this.fadingScenery = [];
      this.game.canvas.parentElement?.classList.toggle('payback-field', this.model.paybackField);
      this.syncGoblinBases();
      this.syncTerrain();
      for (const flag of this.homeDecorations)
        flag.setVisible(!this.onHomeGround && this.model.battle?.catalog !== 'goblin-v1');
      for (const o of this.model.battle?.scenery ?? []) {
        const art = sceneryArt(o.data),
          p = iso(o.x + art.size / 2, o.y + art.size / 2);
        const im = this.add
          .image(p.x, p.y, '__DEFAULT')
          .setOrigin(0.5, 225 / 256)
          .setDepth(p.y)
          .setData('nativeScenery', o.data)
          .setVisible(false);
        this.campaignScenery.push(im);
        if (NATIVE_SCENERY[o.data].faded) this.fadingScenery.push(im);
        if (this.model.paybackField && o.data === paybackArt.torch.data)
          this.paybackTorches.add(im, art.size, this.renderClock);
      }
      this.showScenery();
      this.boundary.signature = -1;
      for (const s of this.sprites.values()) s.destroy();
      for (const s of this.unitSprites.values()) s.destroy();
      for (const id of this.bubbles.keys()) this.removeBubble(id);
      this.sprites.clear();
      this.unitSprites.clear();
      this.bubbles.clear();
      for (const sprite of this.defenderSprites.values()) sprite.destroy();
      this.defenderSprites.clear();
      this.clearWallLinks();
      this.ruinSynced.clear();
      this.clearRuinGround();
      this.interpolation.reset();
      if (this.pendingFxBattle !== this.model.battle) this.pendingFx.length = 0;
      this.mode = mode;
      // The ruin layer's texture is allocated during scouting, not on the first destroyed
      // building mid-fight (a framebuffer completeness check stalls that frame).
      if (mode === 'battle') {
        this.resetRuinDecals().setVisible(false);
        this.ruinStamped.clear();
      }
      if (mode === 'home' && this.homeCamera) this.restoreHomeCamera();
      else if (!keepCamera && !(this.model.openingDefense && this.homeCamera)) this.resetCamera();
    }
    this.prefetchArmyArt();
    const obstacleIds = new Set(this.model.obstacles.map((o) => o.id));
    for (const [id, im] of this.obstacleSprites) {
      if (!obstacleIds.has(id)) {
        im.destroy();
        this.obstacleSprites.delete(id);
      }
    }
    for (const o of this.model.obstacles) {
      const d = OBSTACLES[o.kind],
        p = iso(o.x + d.size / 2, o.y + d.size / 2);
      let im = this.obstacleSprites.get(o.id);
      if (!im) {
        im = this.add.image(p.x, p.y, '__DEFAULT');
        this.obstacleSprites.set(o.id, im);
      }
      this.styleObstacle(im, d).setPosition(p.x, p.y).setDepth(p.y);
      if (this.model.battle && !this.model.goblinRaid) im.setVisible(false);
      im.setAlpha(o.removeEnd ? 0.65 : this.model.movingObstacle === o.id ? 0.4 : 1);
    }
    this.syncDecorations();
    this.syncVillageObjects();
    const ids = new Set(this.model.buildings.map((b) => b.id));
    for (const [id, s] of this.sprites) {
      if (!ids.has(id)) {
        s.destroy();
        this.sprites.delete(id);
        this.removeBubble(id);
      }
    }
    for (const b of this.model.buildings) this.syncBuilding(b);
    if (this.model.placement !== 'darkdrill') this.darkDrillPresentation.preview(undefined);
    if (this.model.placement !== 'archertower') this.villageArcherTowers.preview(undefined);
    if (this.model.placement) {
      // A paid upgrade can finish while this preview is open, even within one artwork tier.
      const moving = this.model.state.buildings.find(
        (building) => building.id === this.model.moving,
      );
      const level = moving?.level ?? 1;
      if (!this.ghost) {
        if (this.model.openingPlacementPreview) this.frameOpeningPlacement(this.model.openingPlacementPreview);
        this.ghost = this.add
          .image(0, 0, '__DEFAULT')
          .setAlpha(0.72)
          // Above home flying camp units (6500) so the preview is never buried.
          .setDepth(6600);
      }
      // Placement previews use building settings without campaign-only NPC artwork.
      this.styleBuilding(
        this.ghost,
        this.model.placement,
        level,
        moving ? { ...moving, npc: undefined } : undefined,
      );
      if (this.model.openingPlacementPreview && this.model.placement === 'cannon') {
        // Fit the level-one preview to the visible barrel and carriage in the tutorial frame.
        this.ghost.setDisplaySize(CANNON_ART.width * .89, CANNON_ART.height * .89)
          .setOrigin(CANNON_ART.originX, 89 / 173);
      }
      this.updateGhost(this.pointerScreen());
    } else {
      this.ghost?.destroy();
      this.ghost = undefined;
    }
    if (this.model.decorationPlacement) {
      this.decorationGhost ??= this.add.image(0, 0, '__DEFAULT').setDepth(6600);
      this.styleDecoration(this.decorationGhost, this.model.decorationPlacement);
      this.updateDecorationGhost(this.pointerScreen());
    } else {
      this.decorationGhost?.destroy();
      this.decorationGhost = undefined;
    }
    const moving = this.model.obstacles.find((o) => o.id === this.model.movingObstacle);
    if (moving) {
      const d = OBSTACLES[moving.kind];
      this.obstacleGhost ??= this.add.image(0, 0, '__DEFAULT').setDepth(6600);
      this.styleObstacle(this.obstacleGhost, d);
      this.updateObstacleGhost(this.pointerScreen());
    } else {
      this.obstacleGhost?.destroy();
      this.obstacleGhost = undefined;
    }
    this.syncWalls();
    this.syncWallPreview();
    this.drawRuinGround();
    this.syncCampUnits();
    this.lastRevision = this.model.revision;
    this.syncCount++;
  }
  /** Creates or restyles one building's fallback sprite, ruin and collector bubble. */
  private syncBuilding(b: Building) {
    const d = BUILDINGS[b.kind],
      p = iso(b.x + d.size / 2, b.y + d.size / 2);
    let im = this.sprites.get(b.id);
    if (!im) {
      im = this.add.image(p.x, p.y, '__DEFAULT').setOrigin(0.5, 0.88);
      this.sprites.set(b.id, im);
    }
    this.styleBuilding(im, b.kind, b.level, b).setPosition(p.x, p.y).setDepth(p.y).setCrop();
    im.setVisible(
      this.model.visibleBuilding(b) && !this.model.wallMove?.source.some((w) => w.id === b.id),
    );
    im.setData('intactHeight', this.intactHeight(b, im));
    const trap = this.model.battle?.traps[b.id];
    if (b.npc === 'pumpkin-bomb' && im.texture.key === PUMPKIN_ART.texture)
      im.setFrame(pumpkinFrame(trap, this.model.battle?.elapsed ?? 0, this.model.reducedMotion));
    im.setAlpha(trap?.resolved ? 0.35 : b.constructing ? 0.58 : 1);
    // Fallback sprites hide only once native bodies actually draw: X-Bow and
    // Cannon art bundles in after boot (see loadHeavyArt).
    const deferredNative = b.kind === 'xbow' || usesNativeCannon(b, this.model.battle);
    if (
      (b.kind === 'clancastle' ||
        b.kind === 'xbow' ||
        b.kind === 'darkstorage' ||
        b.kind === 'tesla' ||
        b.kind === 'bombtower' ||
        b.kind === 'wizardtower' ||
        b.kind === 'airsweeper' ||
        b.kind === 'mortar' ||
        usesNativeCannon(b, this.model.battle) ||
        b.kind === 'seekingairmine' ||
        b.npc === 'shrink-trap' ||
        isGoblinBuilding(b.npc)) &&
      b.hp > 0 &&
      (!deferredNative ||
        (b.kind === 'cannon' ? this.cannonPresentation.drawsLevel(b.level) : this.heavyArtReady)) &&
      this.familyArtReady(b)
    )
      im.setAlpha(0);
    if (b.npc === 'santa-trap')
      im.setFrame(
        santaTrapFrame(trap, this.model.battle?.elapsed ?? 0, this.model.reducedMotion),
      ).setAlpha(1);
    if (
      !b.npc &&
      b.level >= TIER3_LEVEL &&
      b.kind !== 'wall' &&
      b.kind !== 'mortar' &&
      b.kind !== 'cannon' &&
      b.kind !== 'camp' &&
      b.kind !== 'inferno' &&
      b.kind !== 'clancastle' &&
      b.kind !== 'xbow' &&
      b.kind !== 'darkstorage' &&
      b.kind !== 'tesla' &&
      b.kind !== 'bombtower' &&
      b.kind !== 'wizardtower' &&
      b.kind !== 'airsweeper' &&
      b.kind !== 'seekingairmine'
    )
      im.setTint(0xffecc7);
    else im.clearTint();
    if (b.hp <= 0) {
      this.renderRuin(b, im);
    }
    if (b.kind === 'clancastle' || b.kind === 'inferno' || b.kind === 'darkdrill') im.setAlpha(0);
    // Late campaign families draw their own bodies, foundations and ruins; until their art has
    // loaded (in battle or in a home village that owns one), the fallback sprites have no
    // texture to show either.
    if (
      this.lateCampaign.handles(b) ||
      ((this.model.battle ? isLateCampaignBuilding(b) : isLateBuilding(b)) &&
        !this.buildingArtCovered(lateBuildingArtMask(b, this.model.battle)))
    )
      im.setAlpha(0);
    if (
      b.kind === 'archertower' &&
      (!this.model.battle || this.model.battle.nativeArcherTowers) &&
      this.villageArcherTowers.drawsBuilding(b)
    )
      im.setAlpha(0);
    this.syncBubble(b, p, im);
    if (b.hp <= 0) this.ruinSynced.add(b.id);
    else this.ruinSynced.delete(b.id);
  }
  private syncBubble(b: Building, p: { x: number; y: number }, im: Phaser.GameObjects.Image) {
    if (!isCollector(b.kind)) {
      this.removeBubble(b.id);
      return;
    }
    const frame = !this.model.battle && b.id !== this.model.moving && !b.upgradeEnd
      ? collectorBubbleFrame(b.kind, b.level, b.stored, b.supercharge)
      : null;
    if (frame !== null) {
      let c = this.bubbles.get(b.id);
      if (!c) {
        c = this.add.image(p.x, p.y, 'collection-bubbles', frame)
          .setScale(TILE_WIDTH / classicScenery.sourceTile[0])
          .setOrigin(0.5, 41 / collectionBubbles.frameSize[1]);
        this.bubbles.set(b.id, c);
      } else if (Number(c.frame.name) !== frame) c.setFrame(frame);
      // The first Gold Mine's icon pivot is about 45 px above its ground center
      // in the 1280 × 720 original, where one tile is 62.5 px wide.
      const y = b.kind === 'goldmine' && b.level === 1
        ? p.y - welcomeFrame.mineIconPivotAboveGround * TILE_WIDTH / welcomeFrame.tileWidth
        : b.kind === 'darkdrill'
          ? p.y + darkDrillBounds(b, 0)[1] - 13
          : p.y - im.displayHeight * 0.86 - 13;
      const reduced = this.model.reducedMotion;
      const anchor = `${p.x},${y},${reduced}`;
      if (c.getData('anchor') !== anchor) {
        this.tweens.killTweensOf(c);
        c.setPosition(p.x, y)
          .setDepth(p.y + 300)
          .setData('anchor', anchor);
        if (!reduced)
          this.tweens.add({
            targets: c,
            y: y - 5,
            duration: 1100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
      }
    } else {
      this.removeBubble(b.id);
    }
  }
  /** Standing height of a building's body, for projectile anchors; one bounds call per kind. */
  private intactHeight(b: Building, im: Phaser.GameObjects.Image) {
    const intact = { ...b, hp: 1, constructing: false, upgradeEnd: undefined };
    const span = (bounds: readonly number[]) => bounds[3] - bounds[1];
    if (b.kind === 'archertower' && (!this.model.battle || this.model.battle.nativeArcherTowers))
      return span(villageArcherTowerBounds(intact, 0));
    if (b.kind === 'darkdrill') return span(darkDrillBounds(intact, 0));
    if (b.kind === 'inferno') return span(infernoBounds(b.level, 'setup', 0, b.infernoMode));
    if (b.kind === 'clancastle') return span(castleBounds(b.level, b.locked ? 'ruin' : 'setup'));
    if (usesNativeCannon(b, this.model.battle)) return span(cannonBounds(b.level, 'setup', !!b.npc, showsDoubleCannon(b, this.model.battle)));
    if (b.kind === 'mortar') return span(mortarBounds(b.level, 'setup', mortarBodyMode(b)));
    if (b.kind === 'airsweeper') return span(sweeperBounds(b.level));
    if (b.kind === 'bombtower') return span(bombTowerBounds(b.level));
    if (b.kind === 'wizardtower') return span(wizardTowerBounds(b.level));
    return im.displayHeight;
  }
  /**
   * A resource tick at home (`changed(true)`) only moves stored amounts: refresh the collector
   * bubbles instead of restyling the whole village every second.
   */
  private passiveSync() {
    for (const b of this.model.state.buildings) {
      const im = this.sprites.get(b.id);
      if (!im) continue;
      const d = BUILDINGS[b.kind];
      this.syncBubble(b, iso(b.x + d.size / 2, b.y + d.size / 2), im);
    }
    this.lastRevision = this.model.revision;
    this.syncCount++;
  }
  /**
   * Whether the one change since the last sync was a passive battle event: a deploy (the sprite
   * pass creates unit sprites itself) or a sprung trap. Only trap sprites need restyling then.
   */
  private battlePassiveOnly() {
    return (
      !!this.model.battle &&
      this.mode === 'battle' &&
      this.passiveRevision === this.model.revision &&
      this.lastRevision === this.model.revision - 1
    );
  }
  /**
   * The trap part of `syncBuilding`: spent fades and pumpkin frames follow the trap state, and a
   * hidden trap that fires since the last full sync is revealed (drawn in full, once).
   */
  private syncTraps() {
    const battle = this.model.battle!;
    for (const b of battle.buildings) {
      if (!isTrap(b.kind) && b.npc !== 'pumpkin-bomb') continue;
      const im = this.sprites.get(b.id);
      if (!im) continue;
      const trap = battle.traps[b.id];
      if (trap && !this.trapsSynced.has(b.id)) {
        this.trapsSynced.add(b.id);
        this.syncBuilding(b);
        continue;
      }
      if (b.npc === 'pumpkin-bomb' && im.texture.key === PUMPKIN_ART.texture)
        im.setFrame(pumpkinFrame(trap, battle.elapsed, this.model.reducedMotion));
      const alpha = trap?.resolved ? 0.35 : b.constructing ? 0.58 : 1;
      if (im.alpha !== alpha) im.setAlpha(alpha);
    }
    this.lastRevision = this.model.revision;
  }
  /** Whether every change since the last sync was a passive resource tick at home. */
  private passiveOnly() {
    return (
      !this.model.battle &&
      this.mode === 'home' &&
      this.passiveRevision === this.model.revision &&
      this.lastRevision === this.model.revision - 1
    );
  }
  /**
   * Destroyed buildings restyle one by one: their ruin sprite, the wall links around a fallen
   * wall, and the ruin ground. A battle used to run a full sync (every building restyled, both
   * bounds per building, wall links, ruin ground) on every destroy event.
   */
  private syncRuins(battle: NonNullable<GameModel['battle']>) {
    this.ruinsDirty = false;
    this.ruinScan.battle = battle;
    this.ruinScan.elapsed = battle.elapsed;
    let changed = false,
      walls = false;
    for (const b of battle.buildings) {
      if (b.hp > 0 || this.ruinSynced.has(b.id) || !this.sprites.has(b.id)) continue;
      this.syncBuilding(b);
      changed = true;
      if (b.kind === 'wall') walls = true;
    }
    if (!changed) return;
    if (walls) this.syncWalls();
    this.drawRuinGround();
    this.syncCount++;
  }
  private readonly pendingSceneryFallbacks = new Set<string>();
  /** Use a resident stand-in immediately. Fetch a new one only if the preferred art fails. */
  private showScenery() {
    const npc = !!goblinField(this.model.battle);
    for (const im of this.campaignScenery) {
      const data = im.getData('nativeScenery');
      const native = nativeSceneryArt(data, npc);
      if (native && this.deferredArt.has(native.texture, native.path)) {
        if (im.texture.key !== native.texture) {
          im.setTexture(native.texture)
            .setOrigin(native.originX, native.originY)
            .setDisplaySize(native.width, native.height)
            .setVisible(true);
        }
        continue;
      }
      if (im.visible) continue;
      const art = sceneryArt(data);
      if (
        native &&
        !this.textures.exists(art.texture) &&
        !this.deferredArt.failed(native.texture)
      ) {
        if (!this.pendingSceneryFallbacks.has(native.texture)) {
          this.pendingSceneryFallbacks.add(native.texture);
          void this.deferredArt.whenSettled(native.texture).then(() => {
            this.pendingSceneryFallbacks.delete(native.texture);
            if (this.deferredArt.failed(native.texture) && this.sys.isActive()) this.showScenery();
          });
        }
        continue;
      }
      if (
        !this.deferredArt.has(
          art.texture,
          sceneryAsset(art.texture.slice('campaign-'.length) as ScenerySprite),
        )
      )
        continue;
      im.setTexture(art.texture).setDisplaySize(art.width, art.width).setVisible(true);
    }
  }
  /**
   * Fallback sprites the boot loads only for the home village's own levels and kinds: per-level
   * walls, camps, Cannons and tier-3 art, and the base sprite of a kind the village lacks.
   */
  private deferrable(kind: BuildingKind, level: number, texture: string) {
    if (hasLateArt(kind)) return true;
    // The first family batch owns its current levels. Later upgrades load just their new
    // portrait, after the family can track and safely release that independent upload.
    if (kind === 'mortar') return level > 1 && this.loadedFamilies.has(MORTAR_FAMILY);
    if (texture === kind) return this.deferredBases.has(kind);
    if (kind === 'xbow') return this.loadedFamilies.has(XBOW_FAMILY);
    if (kind === 'wizardtower') return this.loadedFamilies.has(WIZARD_TOWER_FAMILY);
    const family =
      kind === 'wall' ||
      kind === 'camp' ||
      kind === 'cannon' ||
      (kind === 'builder' && level >= 5) ||
      texture.endsWith('-tier3');
    // Level 1 is the boot sprite, except the Cannon's, which keys its own per level.
    return family && (level > 1 || kind === 'cannon');
  }
  /** Where a fallback texture loads from, as the boot would have loaded it. */
  private textureUrl(
    kind: BuildingKind,
    level: number,
    texture: string,
    spellTowerWeapon?: string,
  ) {
    if (hasLateArt(kind)) return lateAsset(kind, level, spellTowerWeapon);
    if (kind === 'xbow' && texture !== kind)
      return asset(kind, level, undefined, texture.endsWith('-both') ? 'both' : 'ground');
    if (texture.endsWith('-tier3')) return asset(kind, TIER3_LEVEL);
    return texture === kind ? baseAsset(kind) : asset(kind, level);
  }
  /** Whether a troop's walk sheet is loaded; one that is not starts loading. */
  private walkSheet(kind: string) {
    if (!hasWalkSheet(kind)) return false;
    return this.deferredArt.has(`${kind}-walk`, walkSheetUrl(kind), WALK_FRAMES);
  }
  /** Whether a building's fallback sprite is loaded; a deferred one that is not starts loading. */
  private deferredTexture(
    kind: BuildingKind,
    level: number,
    texture: string,
    spellTowerWeapon?: string,
  ) {
    return (
      !this.deferrable(kind, level, texture) ||
      this.deferredArt.has(texture, this.textureUrl(kind, level, texture, spellTowerWeapon))
    );
  }
  /** Loads the deferred fallback sprites these buildings draw; resolves when they are in. */
  prefetchDeferredArt(buildings: readonly Building[]) {
    return Promise.all(
      buildings.flatMap((b) => {
        if (b.npc) return [];
        if (hasLateArt(b.kind)) {
          const weapon = b.spellMode ?? b.spellTowerWeapon;
          return [
            this.deferredArt.request(
              lateTexture(b.kind, b.level, weapon),
              lateAsset(b.kind, b.level, weapon),
            ),
          ];
        }
        // A higher level draws as its kind's Level 1 until its own sprite is in.
        return [...new Set([buildingTexture(b.kind, b.level), buildingTexture(b.kind, 1)])]
          .filter((texture, i) => this.deferrable(b.kind, i ? 1 : b.level, texture))
          .map((texture, i) =>
            this.deferredArt.request(texture, this.textureUrl(b.kind, i ? 1 : b.level, texture)),
          );
      }),
    ).then(() => undefined);
  }
  /** A transparent stand-in the size of the building, still pickable, until its art arrives. */
  private blankBuilding(im: Phaser.GameObjects.Image, kind: BuildingKind) {
    const width = BUILDINGS[kind].width;
    if (im.texture.key !== '__DEFAULT') im.setTexture('__DEFAULT');
    return im.setOrigin(0.5, 0.88).setFlipX(false).setDisplaySize(width, width);
  }
  private styleBuilding(
    im: Phaser.GameObjects.Image,
    kind: BuildingKind,
    level: number,
    appearance: BuildingAppearance = {},
  ): Phaser.GameObjects.Image {
    const {
      direction = 0,
      skeletonMode = 'ground',
      npc,
      xbowMode = 'ground',
      crafted,
      infernoMode = 'single',
      gearMode = 'long',
    } = appearance;
    const spellTowerWeapon = appearance.spellMode ?? appearance.spellTowerWeapon;
    const craftedTier = crafted ? craftedArtTier(crafted, appearance.craftedModules?.[crafted]) : 1;
    // The Crafting Station shows its chosen defense, drawn on the same 3x3 platform.
    if (kind === 'craftingstation') {
      const wanted = crafted ? craftedTexture(crafted, craftedTier) : 'craftingstation';
      // A defense or platform the boot did not load draws nothing until it arrives.
      const ready =
        wanted === 'craftingstation'
          ? this.deferredTexture(kind, 1, wanted)
          : this.deferredArt.has(wanted, craftedArt(crafted!, craftedTier));
      const texture = ready ? wanted : '__DEFAULT';
      if (im.texture.key !== texture) im.setTexture(texture);
      if (!ready)
        return im
          .setOrigin(0.5, 0.8)
          .setFlipX(false)
          .setDisplaySize(STATION_WIDTH, STATION_WIDTH * 0.8);
      if (crafted) {
        const registration = craftedRegistration(crafted, craftedTier);
        return im
          .setOrigin(registration.originX, registration.originY)
          .setFlipX(false)
          .setDisplaySize(registration.width, registration.height);
      }
      return im
        .setOrigin(0.5, 0.8)
        .setFlipX(false)
        .setDisplaySize(STATION_WIDTH, (STATION_WIDTH * im.height) / im.width);
    }
    // The client portrait at its source scale, anchored where its four tent poles meet the
    // ground: their tips frame the hut's footprint around (68, 78) of the 134×129 image.
    if (kind === 'helperhut') {
      const texture = this.deferredTexture(kind, 1, kind) ? kind : '__DEFAULT';
      if (im.texture.key !== texture) im.setTexture(texture);
      return im
        .setOrigin(68 / 134, 78 / 129)
        .setFlipX(false)
        .setDisplaySize(134, 129);
    }
    if (kind === 'skeletontrap') {
      const art = skeletonTrapArt(level);
      const atlas = this.textures.exists(art.texture);
      const fallback = skeletonTrapTexture(skeletonMode, level);
      const texture = atlas ? art.texture : this.textures.exists(fallback) ? fallback : '__DEFAULT';
      return im
        .setTexture(
          texture,
          atlas ? skeletonTrapFrame(level, skeletonMode, undefined, 0) : undefined,
        )
        .setOrigin(art.originX, art.originY)
        .setFlipX(false)
        .setDisplaySize(art.width, (art.width * art.frameHeight) / art.frameWidth);
    }
    const npcVisual = npc && npcArt(npc);
    // The frame-zero portrait covers the tutorial until the aimed turret pages arrive.
    if (npc === 'tutorial-cannon') {
      if (this.model.battle?.nativeTutorialCannon &&
          this.deferredArt.has('tutorial-cannon-idle', '/assets/payback/cannon-idle.webp')) {
        const art = TUTORIAL_CANNON_ART;
        return im.setTexture('tutorial-cannon-idle').setFlipX(false)
          .setOrigin((101 + art.anchorX) / 205, (25 + art.anchorY) / 173)
          .setDisplaySize(205 * art.scale, 173 * art.scale);
      }
      return this.styleBuilding(im, 'cannon', 1);
    }
    // A first offline raid can use the already loaded village portraits for Goblin targets.
    if (npcVisual && isGoblinBuilding(npc) && !this.textures.exists(npcVisual.texture))
      return this.styleBuilding(im, kind, 1);
    // Other deferred NPC sheets (Santa, Pumpkin) draw nothing until they arrive.
    if (npcVisual)
      return im
        .setTexture(this.textures.exists(npcVisual.texture) ? npcVisual.texture : '__DEFAULT')
        .setOrigin(npcVisual.originX, npcVisual.originY)
        .setFlipX(false)
        .setDisplaySize(npcVisual.width, (npcVisual.width * im.height) / im.width);
    let texture = buildingTexture(
      kind,
      level,
      direction,
      xbowMode,
      infernoMode,
      spellTowerWeapon,
      gearMode,
    );
    if (
      kind === 'multigeartower' &&
      !this.deferredArt.has(
        texture,
        asset(kind, level, skeletonMode, xbowMode, infernoMode, spellTowerWeapon, gearMode),
      )
    )
      return this.blankBuilding(im, kind);
    // A wall, camp, Cannon or tier-3 level the boot did not load draws as Level 1 until its
    // sprite arrives; a kind whose base sprite has not arrived yet draws nothing.
    if (!this.deferredTexture(kind, level, texture, spellTowerWeapon) && kind !== 'cannon') {
      if (
        !hasLateArt(kind) &&
        buildingTexture(kind, 1, direction, xbowMode, infernoMode, spellTowerWeapon, gearMode) !==
          texture
      )
        return this.styleBuilding(im, kind, 1, appearance);
      return this.blankBuilding(im, kind);
    }
    // Keep the mounted Cannon at its native ground anchor while the new level
    // loads. Replacing it with the small boot portrait makes a completed upgrade jump.
    if (kind === 'cannon' && !this.textures.exists(texture)) {
      const previous = im.texture.key;
      if (previous.startsWith('cannon-level-') && this.textures.exists(previous)) texture = previous;
      else if (this.textures.exists('cannon-level-1')) texture = 'cannon-level-1';
    }
    // Per-level cannon/X-Bow portraits arrive with deferred art. Keep a real boot texture
    // on screen until then, including placement previews and retries after a load failure.
    if ((kind === 'cannon' || kind === 'xbow') && !this.textures.exists(texture)) {
      if (!this.deferredTexture(kind, 1, kind)) return this.blankBuilding(im, kind);
      return im
        .setTexture(kind)
        .setOrigin(0.5, 0.88)
        .setFlipX(false)
        .setDisplaySize(BUILDINGS[kind].width, (BUILDINGS[kind].width * im.height) / im.width);
    }
    if (im.texture.key !== texture) im.setTexture(texture);
    if (kind === 'builder' && level >= 5) {
      const art = builderHutArt(level);
      return im
        .setOrigin(art.originX, art.originY)
        .setFlipX(false)
        .setDisplaySize(art.width, art.height);
    }
    if (hasLateArt(kind)) {
      const art = lateArt(kind);
      return im
        .setOrigin(art.originX, art.originY)
        .setFlipX(false)
        .setDisplaySize(art.width, art.height);
    }
    if (kind === 'inferno') {
      const art = infernoPortrait(level, infernoMode);
      return im
        .setOrigin(art.originX, art.originY + 64 / (art.height * 1.2))
        .setFlipX(false)
        .setDisplaySize(art.width * 1.2, art.height * 1.2);
    }
    if (kind === 'clancastle')
      return im
        .setOrigin(CASTLE_ART.originX, CASTLE_ART.originY)
        .setFlipX(false)
        .setDisplaySize(CASTLE_ART.width, CASTLE_ART.height);
    if (kind === 'darkstorage')
      return im
        .setOrigin(DARK_STORAGE_ART.originX, DARK_STORAGE_ART.originY)
        .setFlipX(false)
        .setDisplaySize(DARK_STORAGE_ART.width, DARK_STORAGE_ART.height);
    if (kind === 'xbow')
      return im
        .setOrigin(XBOW_ART.originX, XBOW_ART.originY)
        .setFlipX(false)
        .setDisplaySize(XBOW_ART.width, XBOW_ART.height);
    if (kind === 'tesla')
      return im
        .setOrigin(TESLA_ART.originX, TESLA_ART.originY)
        .setFlipX(false)
        .setDisplaySize(TESLA_ART.width, TESLA_ART.height)
        .setData('nativeTeslaRuin', false);
    if (kind === 'bombtower')
      return im
        .setOrigin(BOMB_TOWER_ART.originX, BOMB_TOWER_ART.originY)
        .setFlipX(false)
        .setDisplaySize(BOMB_TOWER_ART.width, BOMB_TOWER_ART.height)
        .setData('nativeBombTowerRuin', false);
    if (kind === 'seekingairmine')
      return im
        .setOrigin(SEEKING_MINE_ART.originX, SEEKING_MINE_ART.originY)
        .setFlipX(false)
        .setDisplaySize(SEEKING_MINE_ART.width, SEEKING_MINE_ART.height);
    if (kind === 'cannon')
      return im
        .setOrigin(CANNON_ART.originX, CANNON_ART.originY)
        .setFlipX(false)
        .setDisplaySize(CANNON_ART.width, CANNON_ART.height)
        .setData('nativeCannonRuin', false);
    if (kind === 'mortar')
      return im
        .setOrigin(MORTAR_ART.originX, MORTAR_ART.originY)
        .setFlipX(false)
        .setDisplaySize(MORTAR_ART.width, MORTAR_ART.height)
        .setData('nativeMortarRuin', false);
    if (kind === 'airsweeper')
      return im
        .setOrigin(SWEEPER_ART.originX, SWEEPER_ART.originY)
        .setFlipX(false)
        .setDisplaySize(SWEEPER_ART.width, SWEEPER_ART.height)
        .setData('nativeSweeperRuin', false);
    if (kind === 'wizardtower')
      return im
        .setOrigin(WIZARD_TOWER_ART.originX, WIZARD_TOWER_ART.originY)
        .setFlipX(false)
        .setDisplaySize(WIZARD_TOWER_ART.width, WIZARD_TOWER_ART.height)
        .setData('nativeWizardTowerRuin', false);
    const wall = kind === 'wall' ? wallArt(level) : undefined;
    const camp = kind === 'camp' ? campArt(level) : undefined;
    const scale = wall || camp ? 1 : 1 + Math.min(4, level - 1) * 0.035;
    const width = wall ? wall.height * 0.75 : camp ? camp.width : BUILDINGS[kind].width * scale;
    return im
      .setOrigin(camp?.originX ?? 0.5, camp?.originY ?? (wall ? 0.84 : 0.88))
      .setFlipX(false)
      .setDisplaySize(width, wall ? wall.height : (width * im.height) / im.width);
  }
  private syncCampUnits() {
    if (this.model.battle) {
      // Off the display list, not just hidden: a big army's camp sprites otherwise sit in
      // every battle frame's depth sort and visibility scan.
      for (const im of this.ambientUnits) {
        im.setVisible(false);
        if (im.displayList) im.removeFromDisplayList();
      }
      this.campShadows.clear();
      return;
    }
    const { army, buildings } = this.model.state;
    const obstacles = this.model.obstacles;
    const signature =
      TROOP_KEYS.map((k) => army[k]).join(',') +
      '|' +
      buildings
        .map((b) => `${b.id}:${b.kind}:${b.x}:${b.y}:${b.level}:${!!b.constructing}`)
        .join('|') +
      '|' +
      obstacles.map((o) => `${o.id}:${o.kind}:${o.x}:${o.y}`).join('|');
    if (signature !== this.campSignature) {
      this.campSignature = signature;
      this.campActors = campPlan(army, buildings, obstacles);
      const ids = new Set(this.campActors.map((a) => a.id));
      for (const [id, im] of this.campViews)
        if (!ids.has(id)) {
          im.destroy();
          this.campViews.delete(id);
        }
      this.ambientUnits = this.campActors.map((actor) => {
        let im = this.campViews.get(actor.id);
        if (!im) {
          const art = troopArt(actor.kind),
            size = TROOPS[actor.kind].width * art.displayScale * 0.7;
          const walkKey = `${actor.kind}-walk`,
            walk = this.walkSheet(actor.kind);
          const texKey = walk ? walkKey : 'troop-fallback';
          const frame = walk ? art.idleFrame : undefined;
          im = this.add
            .image(0, 0, texKey, frame)
            .setOrigin(0.5, 122 / 128)
            .setDisplaySize(size, size)
            .setData('campActor', actor.id)
            .setData('kind', actor.kind)
            .setData('isFallback', texKey === 'troop-fallback');
          this.campViews.set(actor.id, im);
        }
        return im.setData('campId', actor.campId);
      });
    }
    this.drawCampUnits();
  }
  private drawCampUnits() {
    this.campShadows.clear();
    if (this.model.battle) return;
    const reduced = this.model.reducedMotion;
    this.campShadows.fillStyle(0x1f2a16, 0.26);
    for (let i = 0; i < this.campActors.length; i++) {
      const actor = this.campActors[i],
        im = this.ambientUnits[i];
      const pose = campPose(actor, this.campTime);
      const px = WORLD.ox + (pose.x - pose.y) * TILE_HALF_WIDTH,
        py = WORLD.oy + (pose.x + pose.y) * TILE_HALF_HEIGHT;
      const art = troopArt(actor.kind),
        flying = !!TROOPS[actor.kind].flying;
      // A walk sheet that arrived after the actor was made replaces its stand-in.
      if (im.getData('isFallback') && this.walkSheet(actor.kind)) {
        const size = TROOPS[actor.kind].width * art.displayScale * 0.7;
        im.setTexture(`${actor.kind}-walk`, art.idleFrame)
          .setDisplaySize(size, size)
          .setData('isFallback', false);
      }
      const previousFacing = im.getData('facing');
      const facing = pose.facing || previousFacing || art.nativeFacing;
      const moving = pose.moving && !reduced;
      const bob = !reduced && flying ? Math.sin(this.campTime * 1.7 + actor.phase) * 2 : 0;
      const depth = flying ? 6500 : py + 1;
      const frame =
        moving || (flying && !reduced)
          ? Math.floor((this.campTime * 550) / art.frameMs + actor.phase * 4) % 4
          : art.idleFrame;
      if (!im.displayList) im.addToDisplayList();
      im.setVisible(true).setPosition(px, py - (flying ? AIR_LIFT : 0) + bob);
      if (im.depth !== depth) im.setDepth(depth);
      // Avoid rebuilding identical frame geometry and dispatching data events each frame.
      if (Number(im.frame.name) !== frame && im.texture.has(String(frame))) im.setFrame(frame);
      if (previousFacing !== facing)
        im.setFlipX(art.nativeFacing > 0 ? facing < 0 : facing > 0).setData('facing', facing);
      if (flying) this.campShadows.fillEllipse(px, py, 22, 11);
      if (im.getData('isFallback')) {
        // Transparent fallback + marker reads as a unit, never a roster card.
        this.campShadows.fillEllipse(px, py, 20, 10);
        this.campShadows.fillStyle(0xf3e9d2, 0.9);
        this.campShadows.fillCircle(px, py - 10, 3.5);
        this.campShadows.fillStyle(0x1f2a16, 0.26);
      }
    }
  }
  private tutorialCannonRubble() {
    const { bounds: [left, top, right, bottom], scale } = paybackArt.cannon.rubble;
    return this.deferredArt.has('tutorial-cannon-rubble', '/assets/payback/cannon-rubble.webp', {
      frameWidth: (right - left) * scale, frameHeight: (bottom - top) * scale,
    });
  }
  private renderRuin(b: Building, im: Phaser.GameObjects.Image) {
    const p = iso(b.x + BUILDINGS[b.kind].size / 2, b.y + BUILDINGS[b.kind].size / 2);
    if (b.npc === 'tutorial-cannon' && this.model.battle?.nativeTutorialCannon && this.tutorialCannonRubble()) {
      const { bounds: [left, top, right, bottom], frames } = paybackArt.cannon.rubble;
      const width = right - left, height = bottom - top;
      im.setTexture('tutorial-cannon-rubble', b.id % frames).setCrop().setPosition(p.x, p.y)
        .setOrigin((TUTORIAL_CANNON_ART.anchorX - left) / width, (TUTORIAL_CANNON_ART.anchorY - top) / height)
        .setDisplaySize(width * TUTORIAL_CANNON_ART.scale, height * TUTORIAL_CANNON_ART.scale)
        .clearTint().setFlipX(false).setAlpha(1).setDepth(p.y - 2);
      return;
    }
    // Keep the local rubble visible when the same Cannon pages used by the intact body
    // are unavailable. The normal art revision pass restyles it when those pages arrive.
    if (b.kind === 'cannon' && !b.npc && this.cannonPresentation.drawsLevel(b.level)) {
      im.setCrop().setPosition(p.x, p.y).setAlpha(0).setData('nativeCannonRuin', true);
      return;
    }
    if (b.kind === 'mortar' && this.familyArtReady(b)) {
      im.setCrop().setPosition(p.x, p.y).setAlpha(0).setData('nativeMortarRuin', true);
      return;
    }
    if (b.kind === 'airsweeper') {
      im.setCrop().setPosition(p.x, p.y).setAlpha(0).setData('nativeSweeperRuin', true);
      return;
    }
    if (b.kind === 'seekingairmine') {
      im.setCrop().setPosition(p.x, p.y).setAlpha(0);
      return;
    }
    if (
      b.kind === 'tesla' ||
      (b.kind === 'bombtower' && this.bombTowerPresentation.drawsRuin(b.level)) ||
      (b.kind === 'wizardtower' && this.wizardTowerPresentation.drawsRuin(b.level))
    ) {
      im.setCrop()
        .setPosition(p.x, p.y)
        .setAlpha(0)
        .setData(
          b.kind === 'tesla'
            ? 'nativeTeslaRuin'
            : b.kind === 'wizardtower'
              ? 'nativeWizardTowerRuin'
              : 'nativeBombTowerRuin',
          true,
        );
      return;
    }
    const width =
      (b.kind === 'camp' ? campArt(b.level).width : BUILDINGS[b.kind].width) *
      (b.kind === 'wall' ? 0.9 : 0.98);
    im.setTexture(
      WOOD_RUINS.has(b.kind) && !(b.kind === 'camp' && b.level >= 7) ? 'ruins-wood' : 'ruins-stone',
    )
      .setCrop()
      .setPosition(p.x, p.y)
      .setOrigin(0.5, 0.58)
      .setFlipX(b.id % 2 === 0)
      .clearTint()
      .setAlpha(1)
      .setDisplaySize(width, (width * im.height) / im.width)
      .setDepth(im.y - 2);
  }
  private ruinDecals?: Phaser.GameObjects.RenderTexture;
  /** Ruins already stamped into `ruinDecals`. */
  private ruinStamped = new Set<number>();
  /**
   * Scorched ground under ruins. The ellipses are stamped into one half-resolution render
   * texture as buildings fall (a new ruin stamps only itself), so the whole layer is a single
   * quad per frame instead of two re-triangulated Graphics ellipses per ruin (walls included).
   */
  private drawRuinGround() {
    const wanted: Building[] = [];
    for (const b of this.model.buildings) {
      if (
        b.hp > 0 ||
        isTrap(b.kind) ||
        b.kind === 'tesla' ||
        b.kind === 'bombtower' ||
        b.kind === 'wizardtower' ||
        b.kind === 'airsweeper' ||
        b.kind === 'mortar' ||
        usesNativeCannon(b, this.model.battle) ||
        // Late campaign families draw their own native rubble.
        this.lateCampaign.handles(b)
      )
        continue;
      wanted.push(b);
    }
    if (!wanted.length) {
      this.clearRuinGround();
      return;
    }
    let rebuild = !this.ruinDecals?.scene || this.ruinDecalsLost;
    if (!rebuild) {
      // Ruins only accumulate within one battle; anything else (a seek backwards, a restyle)
      // redraws the layer from scratch.
      const ids = new Set(wanted.map((b) => b.id));
      for (const id of this.ruinStamped)
        if (!ids.has(id)) {
          rebuild = true;
          break;
        }
    }
    const rt = rebuild ? this.resetRuinDecals() : this.ruinDecals!;
    const ellipse = this.ellipseShape();
    const frameWidth = 64 * ellipse.resolution,
      frameHeight = 32 * ellipse.resolution;
    let stamped = false;
    for (const b of wanted) {
      if (this.ruinStamped.has(b.id)) continue;
      this.ruinStamped.add(b.id);
      stamped = true;
      const d = BUILDINGS[b.kind];
      const x = (WORLD.ox + (b.x - b.y) * TILE_HALF_WIDTH - rt.x) * RUIN_DECAL_SCALE,
        y = (WORLD.oy + (b.x + b.y + d.size) * TILE_HALF_HEIGHT - rt.y) * RUIN_DECAL_SCALE;
      const width =
        (b.kind === 'camp' ? campArt(b.level).width : d.width) * 1.12 * RUIN_DECAL_SCALE;
      rt.stamp(ellipse.key, ellipse.frame, x, y + 4 * RUIN_DECAL_SCALE, {
        scaleX: width / frameWidth,
        scaleY: (width * 0.46) / frameHeight,
        originX: ellipse.originX,
        originY: ellipse.originY,
        tint: 0x40331e,
        alpha: 0.3,
      });
      rt.stamp(ellipse.key, ellipse.frame, x, y, {
        scaleX: (width * 0.76) / frameWidth,
        scaleY: (width * 0.33) / frameHeight,
        originX: ellipse.originX,
        originY: ellipse.originY,
        tint: 0x302719,
        alpha: 0.24,
      });
    }
    if (stamped || rebuild) rt.render();
    rt.setVisible(true);
  }
  private ruinDecalsLost = false;
  private ruinLayoutBattle?: Battle | null;
  private resetRuinDecals() {
    this.ruinStamped.clear();
    this.ruinDecalsLost = false;
    let rt = this.ruinDecals;
    let layout: ReturnType<typeof ruinDecalBounds> | undefined;
    if (!rt?.scene || this.ruinLayoutBattle !== this.model.battle) {
      const ellipse = this.ellipseShape();
      const frame = this.textures.getFrame(ellipse.key, ellipse.frame);
      // Include intact buildings too: no texture growth on the first destruction. Cover all
      // families, including art that has not loaded yet, while keeping the original pixel grid.
      layout = ruinDecalBounds(this.model.buildings, this.worldBounds, RUIN_DECAL_SCALE, {
        ...ellipse,
        width: frame.width,
        height: frame.height,
      });
    }
    if (!rt?.scene) {
      rt = this.ruinDecals = createUnmaskedRenderTexture(this, layout!.width, layout!.height)
        .setScale(1 / RUIN_DECAL_SCALE)
        .setDepth(-875);
      this.add.existing(rt);
      // A lost context drops the texture's pixels: stamp everything again when restored.
      const renderer = this.game.renderer;
      const restore = () => {
        this.ruinDecalsLost = true;
        this.lastRevision = -1;
      };
      renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, restore);
      rt.once(Phaser.GameObjects.Events.DESTROY, () =>
        renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, restore),
      );
    }
    if (layout) {
      if (rt.width !== layout.width || rt.height !== layout.height)
        rt.resize(layout.width, layout.height);
      rt.setPosition(this.worldBounds.left + layout.left / RUIN_DECAL_SCALE, layout.top / RUIN_DECAL_SCALE);
      this.ruinLayoutBattle = this.model.battle;
    }
    rt.clear();
    return rt;
  }
  private clearRuinGround() {
    this.ruinStamped.clear();
    if (this.ruinDecals?.scene && this.ruinDecals.visible) {
      this.ruinDecals.clear().render();
      this.ruinDecals.setVisible(false);
    }
  }
  private removeBubble(id: number) {
    const bubble = this.bubbles.get(id);
    if (!bubble) return;
    this.tweens.killTweensOf(bubble);
    bubble.destroy();
    this.bubbles.delete(id);
  }
  syncWalls() {
    const moving = this.model.wallMove
      ? new Set(this.model.wallMove.source.map((w) => w.id))
      : undefined;
    // Tile index replaces the O(walls) find per wall; links persist across calls
    // so a wall death only rebuilds its own adjacencies instead of every link.
    const tiles = new Map<number, Building>();
    for (const b of this.model.buildings)
      if (b.kind === 'wall' && b.hp > 0 && !moving?.has(b.id)) tiles.set(b.x * 4096 + b.y, b);
    const preview = this.model.wallPreview;
    const previewTiles = new Set(preview.map(w => w.x * 4096 + w.y));
    const valid = !!preview.length && !this.model.wallPlacementIssue;
    // A legal preview connects to its destination. An occupied tile still belongs to the
    // stationary wall, and the blocked row keeps its own internal connections.
    const occupied = valid ? new Set([...tiles.keys(), ...previewTiles]) : tiles;
    this.wallNeighbors.clear();
    for (const w of preview)
      this.wallNeighbors.set(wallPreviewId(w.id), wallNeighborMask(valid ? occupied : previewTiles, w.x, w.y));
    const seen = new Set<string>();
    for (const b of tiles.values()) {
      this.wallNeighbors.set(b.id, wallNeighborMask(occupied, b.x, b.y));
      for (let axis = 0; axis < 2; axis++) {
        const next = tiles.get((b.x + (axis === 0 ? 1 : 0)) * 4096 + b.y + (axis === 1 ? 1 : 0));
        if (!next) continue;
        const key = b.id < next.id ? `${b.id}-${next.id}` : `${next.id}-${b.id}`;
        seen.add(key);
        const existing = this.wallLinks.get(key);
        const nativeLevel = next.npc || next.constructing || next.upgradeEnd ? undefined : next.level;
        // Moves, undo/redo and preset loads rewrite x/y in place with ids and
        // levels intact, so positions are part of the reuse check too.
        if (
          existing?.image?.scene &&
          existing.a === b.level &&
          existing.b === next.level &&
          existing.nativeLevel === nativeLevel &&
          existing.ax === b.x &&
          existing.ay === b.y &&
          existing.bx === next.x &&
          existing.by === next.y
        )
          continue;
        const p = iso(b.x + 0.5, b.y + 0.5),
          q = iso(next.x + 0.5, next.y + 0.5);
        const shape = this.wallLinkShape(q.x > p.x ? 1 : -1, b.level, next.level);
        // Every link between tiles with the same x + y shares one exact depth, just behind the
        // nearer of its two walls, so links sort correctly against units and buildings in the
        // neighbouring rows. One container per such row keeps the row's quads in one batch.
        const row = this.wallLinkRow(b.x + b.y, (p.y + q.y) / 2 - 0.5);
        let image = existing?.image;
        if (!image?.scene || image.parentContainer !== row) {
          image?.destroy();
          image = new Phaser.GameObjects.Image(this, p.x, p.y, shape.key, shape.frame);
          row.add(image);
        }
        applyShape(image, shape).setPosition(p.x, p.y)
          .setVisible(!nativeLevel || !this.villageNativePresentation.wallJoinsReady(nativeLevel));
        this.wallLinks.set(key, {
          a: b.level,
          b: next.level,
          ax: b.x,
          ay: b.y,
          bx: next.x,
          by: next.y,
          px: p.x,
          py: p.y,
          qx: q.x,
          qy: q.y,
          nativeLevel,
          image,
        });
      }
    }
    for (const [key, link] of this.wallLinks) {
      if (!seen.has(key)) {
        link.image?.destroy();
        this.wallLinks.delete(key);
      }
    }
    for (const [row, container] of this.wallLinkRows)
      if (!container.length) {
        container.destroy();
        this.wallLinkRows.delete(row);
      }
  }
  /** Wall link rows by x + y of their nearer wall. */
  private wallLinkRows = new Map<number, Phaser.GameObjects.Container>();
  private wallLinkRow(row: number, depth: number) {
    let container = this.wallLinkRows.get(row);
    if (!container?.scene) {
      container = this.add.container(0, 0).setDepth(depth);
      this.wallLinkRows.set(row, container);
    }
    return container;
  }
  private clearWallLinks() {
    for (const container of this.wallLinkRows.values()) container.destroy();
    this.wallLinkRows.clear();
    this.wallLinks.clear();
  }
  /**
   * One baked texture per link direction and level pair: every link on the map is a quad
   * from a shared page, instead of Graphics paths re-triangulated every frame.
   */
  private wallLinkShape(direction: 1 | -1, fromLevel: number, toLevel: number): BakedShape {
    const height = Math.max(wallArt(fromLevel).linkHeight, wallArt(toLevel).linkHeight);
    return this.shapes.shape(
      `wall-link:${direction}:${fromLevel}:${toLevel}`,
      direction > 0 ? -4 : -36,
      -height - 10,
      40,
      height + 10 + TILE_HALF_HEIGHT + 4,
      (g) =>
        this.paintWallLink(
          g,
          new Phaser.Math.Vector2(0, 0),
          new Phaser.Math.Vector2(direction * TILE_HALF_WIDTH, TILE_HALF_HEIGHT),
          fromLevel,
          toLevel,
        ),
    );
  }
  /** Two material halves meet at the seam, including when neighbouring walls differ in level. */
  private paintWallLink(
    g: Phaser.GameObjects.Graphics,
    p: Phaser.Math.Vector2,
    q: Phaser.Math.Vector2,
    fromLevel: number,
    toLevel: number,
    blocked = false,
  ) {
    const a = wallArt(fromLevel),
      b = wallArt(toLevel);
    const mid = new Phaser.Math.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2);
    const midHeight = (a.linkHeight + b.linkHeight) / 2;
    const halves = [
      { p, q: mid, art: a, h0: a.linkHeight, h1: midHeight },
      { p: mid, q, art: b, h0: midHeight, h1: b.linkHeight },
    ];
    for (const half of halves) {
      const { p, q, art, h0, h1 } = half;
      const top0 = new Phaser.Math.Vector2(p.x, p.y - h0),
        top1 = new Phaser.Math.Vector2(q.x, q.y - h1);
      const bottom0 = new Phaser.Math.Vector2(p.x, p.y - 2),
        bottom1 = new Phaser.Math.Vector2(q.x, q.y - 2);
      const mx = (p.x + q.x) / 2,
        my = (p.y + q.y) / 2,
        mh = (h0 + h1) / 2;
      const jagged =
        art.material === 'crystal' || art.material === 'obsidian' || art.material === 'wood';
      const peak = new Phaser.Math.Vector2(mx, my - mh - (art.material === 'crystal' ? 5 : 3));
      const pts = jagged ? [bottom0, bottom1, top1, peak, top0] : [bottom0, bottom1, top1, top0];
      g.fillStyle(blocked ? 0xc94e4e : q.x > p.x ? art.face : art.shade, 0.98).fillPoints(
        pts,
        true,
      );
      g.lineStyle(1, art.edge, 0.8).strokePoints(pts, true);
      if (jagged) {
        g.fillStyle(blocked ? 0xe77575 : art.top, 0.45).fillTriangle(
          mx,
          my - 2,
          peak.x,
          peak.y,
          top1.x,
          top1.y,
        );
        g.lineStyle(1, art.edge, 0.6).lineBetween(mx, my - 2, peak.x, peak.y);
      } else {
        g.lineStyle(3, blocked ? 0xe77575 : art.top, 1).lineBetween(top0.x, top0.y, top1.x, top1.y);
        if (art.material === 'rubble' || art.material === 'stone') {
          g.lineStyle(1, art.edge, 0.55).lineBetween(p.x, p.y - h0 / 2, q.x, q.y - h1 / 2);
          g.lineBetween(mx, my - 2, mx, my - mh / 2);
        } else {
          g.lineStyle(1, art.top, 0.5).lineBetween(mx, my - 3, mx, my - mh + 3);
        }
      }
      if (art.material === 'wood') {
        g.lineStyle(2, 0xd9b76f, 0.9).lineBetween(p.x, p.y - h0 * 0.35, q.x, q.y - h1 * 0.35);
        g.lineBetween(p.x, p.y - h0 * 0.7, q.x, q.y - h1 * 0.7);
      }
    }
  }
  private syncWallPreview() {
    const preview = this.model.wallPreview;
    const ids = new Set(preview.map((b) => b.id));
    for (const [id, im] of this.wallGhosts)
      if (!ids.has(id)) {
        im.destroy();
        this.wallGhosts.delete(id);
      }
    this.wallGhostLinks?.clear();
    if (!preview.length) {
      this.wallRowPreview = undefined;
      this.wallGhostLinks?.destroy();
      this.wallGhostLinks = undefined;
      return;
    }
    const blocked = !!this.model.wallPlacementIssue;
    const color = blocked ? 0xff7272 : 0xffffff;
    // Previews sit above home flying camp units (6500), like the placement ghost.
    const g = (this.wallGhostLinks ??= this.add.graphics().setDepth(6600));
    const buildings = this.buildingMap(this.model.state.buildings);
    const row: Building[] = [];
    this.wallRowPreview = { buildings: row, valid: !blocked };
    for (const w of preview) {
      const p = iso(w.x + 0.5, w.y + 0.5);
      let im = this.wallGhosts.get(w.id);
      if (!im) {
        im = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0.88);
        this.wallGhosts.set(w.id, im);
      }
      const source = buildings.get(w.id)!;
      row.push({ ...source, ...w, id: wallPreviewId(w.id) });
      const owned = source.level,
        level = this.deferredTexture('wall', owned, wallTexture(owned)) ? owned : 1,
        art = wallArt(level);
      im.setTexture(wallTexture(level))
        .setOrigin(0.5, 0.84)
        .setPosition(p.x, p.y)
        .setDisplaySize(art.height * 0.75, art.height)
        .setDepth(6601 + p.y / 10000)
        .setVisible(!this.villageNativePresentation.wallJoinsReady(owned))
        .setTint(color)
        .setAlpha(0.85);
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const next = preview.find((v) => v.x === w.x + dx && v.y === w.y + dy);
        if (!next) continue;
        const q = iso(next.x + 0.5, next.y + 0.5);
        const nextLevel = buildings.get(next.id)!.level;
        if (!this.villageNativePresentation.wallJoinsReady(nextLevel))
          this.paintWallLink(g, p, q, level, nextLevel, blocked);
      }
    }
  }
  /** Register the cropped source art like a native building of the same footprint. */
  private styleObstacle(im: Phaser.GameObjects.Image, def: (typeof OBSTACLES)[string]) {
    const { art, texture } = def;
    const ready = this.deferredArt.has(texture, '/' + art.path);
    if (ready && im.texture.key !== texture) im.setTexture(texture);
    const { width, height, originX, originY } = obstacleArtPlacement(def);
    return im.setOrigin(originX, originY).setDisplaySize(width, height).setVisible(ready);
  }
  /**
   * A decoration's client portrait at the native buildings' scale, its footprint centre
   * DECORATION_GROUND source pixels below the export's origin. A kind not loaded yet stays
   * blank until its portrait arrives.
   */
  private styleDecoration(im: Phaser.GameObjects.Image, kind: DecorationKind) {
    const d = DECORATIONS[kind],
      { art } = d;
    const ready = this.deferredArt.has(d.texture, '/' + art.path);
    if (ready && im.texture.key !== d.texture) im.setTexture(d.texture);
    return im
      .setOrigin(art.originX, (art.originY * art.height + DECORATION_GROUND) / art.height)
      .setDisplaySize(art.width * DECORATION_SCALE, art.height * DECORATION_SCALE)
      .setVisible(ready);
  }
  private syncDecorations() {
    const placed = this.model.decorations;
    const ids = new Set(placed.map((d) => d.id));
    for (const [id, im] of this.decorationSprites)
      if (!ids.has(id)) {
        im.destroy();
        this.decorationSprites.delete(id);
      }
    for (const v of placed) {
      const size = DECORATIONS[v.kind].size,
        p = iso(v.x + size / 2, v.y + size / 2);
      let im = this.decorationSprites.get(v.id);
      if (!im) {
        im = this.add.image(p.x, p.y, '__DEFAULT');
        this.decorationSprites.set(v.id, im);
      }
      this.styleDecoration(im, v.kind).setPosition(p.x, p.y).setDepth(p.y);
      // Home only; the one being moved shows faintly where it stood.
      if (this.model.battle) im.setVisible(false);
      im.setAlpha(this.model.movingDecoration === v.id ? 0.4 : 1);
    }
  }
  /**
   * The village objects a home village of this Town Hall shows, at their client positions and
   * source scale; the Super Troop building glows while a boost runs. Each loads when first
   * shown and keeps its last loaded state until the next one arrives.
   */
  private syncVillageObjects() {
    const shown = this.model.battle ? [] : villageObjects(this.model.townhallLevel);
    const ids = new Set(shown.map((o) => o.id));
    for (const [id, im] of this.villageObjectSprites)
      if (!ids.has(id)) {
        im.destroy();
        this.villageObjectSprites.delete(id);
      }
    const boosted = Object.values(this.model.state.superBoosts ?? {}).some(
      (end) => end! > this.model.clock,
    );
    for (const o of shown) {
      const want = (boosted && o.art.active) || o.art.idle,
        p = iso(o.x, o.y);
      let im = this.villageObjectSprites.get(o.id);
      if (!im) {
        im = this.add.image(p.x, p.y, '__DEFAULT');
        this.villageObjectSprites.set(o.id, im);
      }
      if (this.deferredArt.has(want.texture, '/' + want.path) && im.texture.key !== want.texture)
        im.setTexture(want.texture);
      const art: VillageObjectArt | undefined = Object.values(o.art).find(
        (a) => a.texture === im.texture.key,
      );
      im.setPosition(p.x, p.y).setDepth(p.y).setVisible(!!art);
      if (art)
        im.setOrigin(art.originX, art.originY).setDisplaySize(
          art.width * VILLAGE_OBJECT_SCALE,
          art.height * VILLAGE_OBJECT_SCALE,
        );
    }
  }
  /** The front-most village object drawn under a world point. */
  private villageObjectAt(x: number, y: number) {
    let found: [string, Phaser.GameObjects.Image] | undefined;
    for (const entry of this.villageObjectSprites)
      if (
        entry[1].visible &&
        (!found || entry[1].depth > found[1].depth) &&
        entry[1].getBounds().contains(x, y)
      )
        found = entry;
    return found && villageObjects(this.model.townhallLevel).find((o) => o.id === found[0]);
  }
  /** Places the decoration ghost on the tile under the pointer (or key cursor). */
  private updateDecorationGhost(p: { x: number; y: number }) {
    const kind = this.model.decorationPlacement;
    if (!this.decorationGhost || !kind) return;
    const point = this.cameras.main.getWorldPoint(p.x, p.y),
      grid = this.keyCursor ?? uniso(point.x, point.y),
      size = DECORATIONS[kind].size,
      x = Math.floor(grid.x),
      y = Math.floor(grid.y),
      screen = iso(x + size / 2, y + size / 2),
      valid = this.model.canPlaceDecoration(kind, x, y, this.model.movingDecoration ?? undefined);
    this.styleDecoration(this.decorationGhost, kind)
      .setPosition(screen.x, screen.y)
      .setAlpha(0.8)
      .setTint(valid ? 0xffffff : 0xff7272);
    return { x, y, size, valid };
  }
  /** Places a moved obstacle's ghost on the tile under the pointer (or key cursor). */
  private updateObstacleGhost(p: { x: number; y: number }) {
    const o = this.model.obstacles.find((v) => v.id === this.model.movingObstacle);
    if (!this.obstacleGhost || !o) return;
    const point = this.cameras.main.getWorldPoint(p.x, p.y),
      grid = this.keyCursor ?? uniso(point.x, point.y),
      size = OBSTACLES[o.kind].size,
      x = Math.floor(grid.x),
      y = Math.floor(grid.y),
      screen = iso(x + size / 2, y + size / 2),
      valid = this.model.canPlaceObstacle(o.id, x, y);
    this.obstacleGhost
      .setPosition(screen.x, screen.y)
      .setAlpha(0.8)
      .setTint(valid ? 0xffffff : 0xff7272);
    return { x, y, size, valid };
  }
  updateGhost(p: { x: number; y: number }) {
    if (this.obstacleGhost) return this.updateObstacleGhost(p);
    if (this.decorationGhost) return this.updateDecorationGhost(p);
    if (!this.ghost || !this.model.placement) return;
    const point = this.cameras.main.getWorldPoint(p.x, p.y),
      grid = this.model.openingPlacementPreview ?? (this.ghostPoint ? null : this.keyCursor) ?? uniso(point.x, point.y),
      x = Math.floor(grid.x),
      y = Math.floor(grid.y),
      s = BUILDINGS[this.model.placement].size,
      screen = iso(x + s / 2, y + s / 2),
      valid =
        (!!this.model.openingPlacementPreview || !this.ghostPoint || this.pointerOverCanvas(p)) &&
        this.model.canPlace(this.model.placement, x, y, this.model.moving ?? undefined);
    this.ghost.setPosition(screen.x, screen.y);
    if (this.model.placement !== 'darkdrill') this.darkDrillPresentation.preview(undefined);
    if (this.model.placement !== 'archertower') this.villageArcherTowers.preview(undefined);
    if (hasVillageNativeArt(this.model.placement)) {
      const original = this.model.state.buildings.find((b) => b.id === this.model.moving);
      const building = original
        ? { ...original, x, y }
        : makeBuilding(-1, this.model.placement, x, y, 1);
      this.ghost.setAlpha(this.villageNativePresentation.preview(building, valid) ? 0 : 0.72);
    } else if (this.model.placement === 'darkdrill') {
      this.ghost.setAlpha(0);
      const building =
        this.model.state.buildings.find((b) => b.id === this.model.moving) ??
        makeBuilding(-1, 'darkdrill', x, y, 1);
      this.darkDrillPresentation.preview(building, screen.x, screen.y, valid);
    } else if (this.model.placement === 'archertower') {
      const building =
        this.model.state.buildings.find((b) => b.id === this.model.moving) ??
        makeBuilding(-1, 'archertower', x, y, 1);
      this.ghost.setAlpha(
        this.villageArcherTowers.preview(building, screen.x, screen.y, valid) ? 0 : 0.72,
      );
    } else {
      this.ghost.setAlpha(this.model.openingPlacementPreview ? 1 : 0.72);
      this.darkDrillPresentation.preview(undefined);
    }
    this.ghost.setTint(
      valid
        ? this.model.placement === 'wall' ||
          this.model.placement === 'mortar' ||
          this.model.placement === 'cannon' ||
          this.model.placement === 'camp' ||
          this.model.placement === 'wizardtower' ||
          this.model.placement === 'airsweeper'
          ? 0xffffff
          : 0xd9ffb0
        : 0xff7272,
    );
    return { x, y, size: s, valid };
  }
  /**
   * Draws one presentation frame from the current simulation state. Direct calls (tests and
   * tools) always redraw everything, uninterpolated; the game loop goes through `present`,
   * which interpolates units between ticks and skips elapsed-driven work that cannot change.
   */
  drawOverlay(time: number) {
    // Events wait for the game loop's drain; a direct draw handles them first, so pickups,
    // placements and combat events raised since the last frame show (and sound) in it.
    this.drainEffects();
    this.present(time, false);
  }
  private troopArtSeen = -1;
  private present(_time: number, live: boolean) {
    // Culling (here and in every presentation) reads worldView: refresh it for this frame's
    // scroll and zoom instead of using the one left by the previous render.
    const battle = this.model.battle;
    if (battle?.finished && this.model.replay?.finishedBySeek) settlePresentation(battle);
    this.cameras.main.preRender();
    if (battle) this.effectTimeline.update(this.effectClock(battle, true));
    // Units draw between the last two ticks; the simulation itself is never touched.
    if (live) this.interpolation.prepare(battle, this.tick / TICK);
    else this.interpolation.disable();
    const unchanged = live && !!battle && this.sameBattleFrame(battle);
    this.fxDrained = false;
    if (unchanged) this.renderSanta(this.lastCues);
    else this.drawWorld();
    this.updateBoundaryOpacity(battle);
    const subTick = live && !this.model.replay && !this.model.practiceGuide ? Math.min(this.tick, TICK) : 0;
    this.deploymentFeedbackView.render(this.model.goblinRaid || this.model.replay?.seeking ? null : battle,
      (battle?.elapsed ?? 0) + subTick, this.model.reducedMotion, iso, this.project, AIR_LIFT);
    this.drawPaybackGuide();
    this.paybackTorches.render(this.renderClock, this.model.replay ? battle?.elapsed : undefined, this.model.reducedMotion);
    if (battle && this.model.paybackField)
      this.paybackResidents.render(this.model.paybackPatrolSeconds, battle.started ? battle.elapsed : undefined,
        this.model.reducedMotion, battle.finished || !battle.buildings.some(b => b.npc === 'goblin-townhall' && b.hp > 0));
    const troopArt = this.troopNativePresentation.artRevision;
    if (!unchanged || !live || this.interpolation.moved || this.troopArtSeen !== troopArt) {
      this.troopArtSeen = troopArt;
      this.drawUnits();
    }
  }
  /**
   * `iso` for moving things: a unit's or defender's simulated position maps to the screen
   * point of its interpolated position; any other point projects exactly like `iso`.
   */
  private project = (x: number, y: number) =>
    this.interpolation.projectInto(new Phaser.Math.Vector2(), x, y);
  /** `project` into a caller-owned point: no allocation per unit per frame. */
  private projectInto = (out: { x: number; y: number }, x: number, y: number) => {
    this.interpolation.projectInto(out, x, y);
  };
  /** Inputs of the last full battle frame; see `sameBattleFrame`. */
  private frameKey = {
    battle: null as GameModel['battle'],
    elapsed: NaN,
    finished: false,
    grace: false,
    revision: -1,
    synced: -1,
    selected: null as number | null,
    reduced: false,
    scrollX: NaN,
    scrollY: NaN,
    zoomX: NaN,
    zoomY: NaN,
    width: 0,
    height: 0,
    art: '',
  };
  /**
   * True when nothing that drives buildings, defenses, traps, projectiles and effects changed
   * since the last full frame: the battle clock did not advance (two of three frames at 60 Hz,
   * and every frame of a paused replay), no event drained, and the camera did not move (the
   * presentations cull and pick buffer density by it). Units draw separately every frame.
   */
  private sameBattleFrame(battle: NonNullable<GameModel['battle']>) {
    const key = this.frameKey,
      cam = this.cameras.main,
      grace = battle.finished && presentationLive(battle);
    const art = `${this.heavyArtReady}:${this.deferredArtSettled}:${this.lateAssetsReady}:${this.cannonPresentation.artRevision}:${this.villageArcherTowers.artRevision}:${this.archerTowerProjectiles.artReady}:${this.villageNativePresentation.artRevision}:${this.nativeEffectPacks.revision}:${this.nativeProjectiles?.artRevision ?? 0}`;
    const same =
      !this.fxDrained &&
      // The grace window after the finish animates on the presentation clock, not elapsed.
      !grace &&
      key.battle === battle &&
      key.elapsed === battle.elapsed &&
      key.finished === battle.finished &&
      // Draw once when grace expires, retiring transient views before the idle memo resumes.
      key.grace === grace &&
      key.revision === this.model.revision &&
      key.synced === this.syncCount &&
      key.selected === this.model.selected &&
      key.reduced === this.model.reducedMotion &&
      key.scrollX === cam.scrollX &&
      key.scrollY === cam.scrollY &&
      key.zoomX === cam.zoomX &&
      key.zoomY === cam.zoomY &&
      key.width === cam.width &&
      key.height === cam.height &&
      key.art === art;
    key.battle = battle;
    key.elapsed = battle.elapsed;
    key.finished = battle.finished;
    key.grace = grace;
    key.revision = this.model.revision;
    key.synced = this.syncCount;
    key.selected = this.model.selected;
    key.reduced = this.model.reducedMotion;
    key.scrollX = cam.scrollX;
    key.scrollY = cam.scrollY;
    key.zoomX = cam.zoomX;
    key.zoomY = cam.zoomY;
    key.width = cam.width;
    key.height = cam.height;
    key.art = art;
    return same;
  }
  /**
   * Effect timeline clock: battle time, then the shared presentation clock's grace window after
   * the battle ends (presentation-clock.ts), so final explosions finish with the building
   * effects instead of snapping to their end state. Past the window, updates settle everything.
   */
  private effectClock(battle: NonNullable<GameModel['battle']>, forUpdate: boolean) {
    if (!battle.finished) return battle.elapsed;
    if (forUpdate && !presentationLive(battle)) return Infinity;
    return presentationTime(battle);
  }
  private lastCues: SampleCue[] = [];
  /** Troop attacks and destroyed buildings, recorded as their events arrive (see troop-sounds). */
  private battleSounds = new BattleSoundLog();
  private troopSoundLoader = new TroopSoundLoader((name, data) =>
    this.audio.samples.register(name, data),
  );
  private troopSoundBattle: Battle | null = null;
  private troopSoundUnits = -1;
  private troopSoundDefenders = -1;
  private troopSoundCasts = -1;
  private troopSoundRoots = -1;
  private troopSoundOvergrowthCasts = -1;
  private troopSoundFreezeCasts = -1;
  private troopSoundSpellHistory = -1;
  private troopSoundRecallHistory = -1;
  /**
   * Fetches the sounds of the army and its spells, of every unit kind on the field and of every
   * spell cast, once each.
   */
  private needTroopSounds(battle: Battle) {
    const casts = battle.nativeSpells?.length ?? 0,
      roots = battle.nativeOvergrowthRoots?.length ?? 0,
      overgrowthCasts = battle.nativeOvergrowthCasts?.length ?? 0,
      freezeCasts = battle.nativeFreezeCasts?.length ?? 0,
      history = battle.nativeSpellCastHistory?.length ?? 0,
      recallHistory = battle.nativeRecallEvents?.length ?? 0;
    if (
      battle === this.troopSoundBattle &&
      battle.units.length === this.troopSoundUnits &&
      (battle.nativeGarrisonSounds ? (battle.defenders?.length ?? 0) : 0) ===
        this.troopSoundDefenders &&
      casts === this.troopSoundCasts &&
      roots === this.troopSoundRoots &&
      overgrowthCasts === this.troopSoundOvergrowthCasts &&
      freezeCasts === this.troopSoundFreezeCasts &&
      history === this.troopSoundSpellHistory &&
      recallHistory === this.troopSoundRecallHistory
    )
      return;
    const kinds = new Set<string>(battle.units.map((u) => u.kind));
    const spells = new Set<string>(
      battle.nativeSpells
        ?.filter((cast) => spellSoundEnabled(battle, cast.name))
        .map((cast) => cast.name),
    );
    if (battle.nativeSpellArt?.includes(METEOR_STAFF_SPELL)) spells.add(METEOR_STAFF_SPELL);
    if (roots || overgrowthCasts) spells.add('Overgrowth');
    if (freezeCasts) spells.add('Freeze');
    for (const cast of battle.nativeSpellCastHistory ?? [])
      if (spellSoundEnabled(battle, cast.name)) spells.add(cast.name);
    for (const hero of battle.nativeHeroes ?? []) {
      kinds.add(heroUnitKind(hero.kind));
      if (hero.pet) {
        kinds.add(petUnitKind(hero.pet.kind));
        if (battle.nativePhoenixResurrection && hero.pet.kind === 'phoenix')
          kinds.add('phoenixegg');
        if (battle.nativeSneezyController && hero.pet.kind === 'sneezy') kinds.add('booger');
        if (battle.nativeFrostmites && hero.pet.kind === 'frosty') kinds.add('frostmite');
      }
    }
    for (const [kind, count] of Object.entries(battle.remaining)) if (count) kinds.add(kind);
    for (const child of carriedMiteArt(battle)) kinds.add(child);
    if (battle.nativeSuperHogSplit) {
      kinds.add('superhog');
      kinds.add('superrider');
    }
    const soundRoots = heroSummonLevels(battle.nativeHeroes ?? [], (kind) =>
      this.model.troopLevel(kind as TroopKind),
    );
    for (const [kind, count] of Object.entries(battle.carriedArmy ?? {}))
      if (count)
        soundRoots.set(kind, [
          ...(soundRoots.get(kind) ?? []),
          this.model.troopLevel(kind as TroopKind),
        ]);
    for (const { kind, level } of battle.siegeCargo?.troops ?? [])
      soundRoots.set(kind, [...(soundRoots.get(kind) ?? []), level]);
    for (const kind of spawnedTroopArtLevels(soundRoots, {
      researchedLevel: (kind) => this.model.troopLevel(kind),
      siegeBarracksTroops: !!battle.nativeSiegeBarracksTroops,
    }).keys())
      kinds.add(kind);
    for (const [kind, count] of Object.entries(battle.spells))
      if (count) spells.add(SPELL_SOURCE[kind as SpellKind]);
    this.troopSoundBattle = battle;
    this.troopSoundUnits = battle.units.length;
    this.troopSoundDefenders = battle.nativeGarrisonSounds ? (battle.defenders?.length ?? 0) : 0;
    this.troopSoundCasts = casts;
    this.troopSoundRoots = roots;
    this.troopSoundOvergrowthCasts = overgrowthCasts;
    this.troopSoundFreezeCasts = freezeCasts;
    this.troopSoundSpellHistory = history;
    this.troopSoundRecallHistory = recallHistory;
    this.troopSoundLoader.need(
      kinds,
      spells,
      [
        ...garrisonSoundEffects(battle),
        ...(needsRecallPresentation(battle) ? ['RecallRedeployAuraTop'] : []),
        ...(battle.nativeWardenFireball ? ['FireballActivationEffect'] : []),
        ...(battle.nativeFrostFlake ? frostFlakeSoundEffects : []),
        ...(battle.nativeElectroBootsPresentation
          ? [ELECTRO_BOOTS_PRESENTATION.ActivationEffect]
          : []),
        ...(battle.nativeSpikyBall ? [SPIKY_BALL_PRESENTATION.impact] : []),
        ...(battle.nativeDarkOrb ? [DARK_ORB_PRESENTATION.ActivationEffect] : []),
        ...(battle.nativeSeekingShield ? [SEEKING_SHIELD_PRESENTATION.destroyed] : []),
      ],
      !!battle.nativeBowlerImpactSounds,
      !!battle.nativeBowlerPreAttack,
    );
  }
  /** Whether a spell's falling bottle is decoded, so it replaces the generated tones. */
  private spellReady(kind: SpellKind) {
    const name = SPELL_SOURCE[kind],
      effect = spellSoundEffect(name, this.model.spellLevel(kind), 'preDeploy');
    return this.cueReady(effect ? effectCue(effect, 'ready', 0) : undefined);
  }
  /** A cast's own sounds play through the battle cues once decoded; the tone stands in. */
  private castFeedback() {
    const kind = this.model.activeSpell;
    if (kind && this.spellReady(kind)) this.audio.feedback('deploy');
    else this.audio.play('deploy');
  }
  /** Whether a cue's sample is decoded, so it replaces the generated tone. */
  private cueReady(cue: SampleCue | undefined) {
    return !!cue && this.audible() && this.audio.samples.has(cue.sample);
  }
  /** A troop's deploy sound plays through the battle cues once decoded; the tone stands in. */
  private deployFeedback() {
    const battle = this.model.battle,
      u = battle?.units.at(-1),
      // Input feedback runs before the next frame drains queued battle effects.
      deployment = this.pendingFx.at(-1),
      activation =
        deployment && (deployment.type === 'spawn' || deployment.type === 'recall-unit')
          ? heroAbilityActivation(battle, deployment.abilityCastId)
          : undefined;
    if (
      (activation && this.cueReady(effectCue(activation.effect, activation.key, activation.at))) ||
      (battle && u && this.cueReady(troopCue(battle, u, 'deploy', `troop:${u.id}:deploy`, 0)))
    )
      this.audio.feedback('deploy');
    else this.audio.play('deploy');
  }
  /** Set while an event's own troop or ruin sound covers it, so no generated tone doubles it. */
  private fxSounded = false;
  private recordBattleSound(fx: FX) {
    this.fxSounded = false;
    const battle = this.model.battle;
    if (!battle || !this.audible()) return;
    if (battle.nativeWallBreakerSounds && fx.type === 'blast' && fx.sourceId !== undefined) {
      const unit = battle.units.find((u) => u.id === fx.sourceId);
      if (
        unit &&
        (unit.kind === 'wallbreaker' || unit.kind === 'superwallbreaker') &&
        unit.defeatedAt !== undefined
      ) {
        this.fxSounded = this.cueReady(troopCue(battle, unit, 'die', 'ready', unit.defeatedAt));
        return;
      }
    }
    if (battle.nativeBowlerImpactSounds && fx.type === 'impact') {
      const impact = battle.nativeBowlerImpacts?.find((event) => event.id === fx.projectileId);
      if (impact) {
        this.fxSounded = this.cueReady(
          troopCue(
            battle,
            { id: impact.sourceId, kind: 'bowler', level: impact.level },
            impact.bounce === 0 ? 'bounce' : 'projectileHit',
            'ready',
            impact.at,
          ),
        );
        return;
      }
    }
    if (battle.nativeSuperBowlerImpactSounds && fx.type === 'impact') {
      const impact = battle.nativeSuperBowlerImpacts?.find((event) => event.id === fx.projectileId);
      if (impact) {
        this.fxSounded = this.cueReady(
          troopCue(
            battle,
            { id: impact.sourceId, kind: 'superbowler', level: impact.level },
            impact.bounce < 2 ? 'bounce' : 'projectileHit',
            'ready',
            impact.at,
          ),
        );
        return;
      }
    }
    const activation = heroAbilityActivation(battle, fx.abilityCastId);
    if (activation) {
      this.fxSounded = this.cueReady(effectCue(activation.effect, activation.key, activation.at));
      return;
    }
    if (
      (fx.type === 'projectile' || fx.type === 'impact') &&
      (battle.nativeFireballs?.some((shot) => shot.id === fx.projectileId) ||
        battle.nativeGiantArrows?.some((shot) => shot.id === fx.projectileId) ||
        battle.nativeDarkOrbs?.some((shot) => shot.id === fx.projectileId) ||
        battle.nativeSeekingShieldCasts?.some((cast) =>
          cast.shots.some((shot) => shot.id === fx.projectileId),
        ) ||
        battle.nativeSpikyBallCasts?.some((cast) =>
          cast.shots.some((shot) => shot.id === fx.projectileId),
        ) ||
        battle.nativeFrostFlakeCasts?.some((cast) =>
          cast.shots.some((shot) => shot.id === fx.projectileId),
        ))
    ) {
      // Equipment shots use their declared source cues rather than an ordinary Hero attack sound.
      this.fxSounded = true;
      return;
    }
    if (fx.type === 'spell' && fx.spell) {
      this.battleSounds.spell(
        battle,
        SPELL_SOURCE[fx.spell],
        this.model.spellLevel(fx.spell),
        fx.x,
        fx.y,
      );
      this.fxSounded = this.spellReady(fx.spell);
      return;
    }
    if (fx.type === 'destroy') {
      this.battleSounds.destroyed(battle, fx.x, fx.y);
      this.fxSounded = this.cueReady(effectCue(DESTROYED_EFFECT, 'ready', 0));
      return;
    }
    if (
      (fx.type === 'hit' ||
        fx.type === 'projectile' ||
        fx.type === 'impact' ||
        fx.type === 'breath' ||
        (fx.type === 'blast' && fx.nativeValkyrieSweep)) &&
      fx.sourceId !== undefined &&
      (fx.targetBuilding ||
        fx.targetDefender ||
        fx.targetFriendly ||
        fx.weapon === 'healing' ||
        fx.nativeValkyrieSweep)
    ) {
      const u = fx.sourceKind
        ? { id: fx.sourceId, kind: fx.sourceKind, level: fx.sourceLevel }
        : battle.units.find((v) => v.id === fx.sourceId);
      if (!u) return;
      // A melee blow is the swing and the impact at once; a shot swings at its launch and
      // lands at its impact.
      const events: ('attack' | 'hit' | 'projectileHit')[] =
        fx.type === 'hit' || fx.nativeValkyrieSweep
          ? ['attack', 'hit']
          : fx.type === 'impact'
            ? battle.nativeMeteorThrows && fx.sourceKind === 'meteorgolem'
              ? ['projectileHit']
              : ['hit']
            : fx.targetFriendly && (fx.projectileBounce ?? 0) > 0
              ? []
              : ['attack'];
      for (const event of events) this.battleSounds.attack(battle, u, event, fx.at);
      this.fxSounded = events.some((event) =>
        this.cueReady(troopCue(battle, u, event, 'ready', 0)),
      );
    }
  }
  /** Sound cues only matter while the sample player can actually play. */
  private audible() {
    return (
      this.audio.enabled && this.audio.effectsVolume > 0 && this.audio.context?.state === 'running'
    );
  }
  private openingReplayAudio?: {
    replay: NonNullable<GameModel['replay']>;
    cues: SampleCue[];
  };
  private openingReplaySerial = 0;
  private recordOpeningDeployment(fx: FX) {
    const { battle, replay } = this.model;
    if (
      fx.type !== 'spawn' ||
      fx.sourceId === undefined ||
      !battle ||
      !replay ||
      replay.time !== 0 ||
      replay.seekRevision ||
      !this.audio.enabled ||
      this.audio.effectsVolume <= 0
    )
      return;
    const unit = battle.units.find((u) => u.id === fx.sourceId);
    // Actors with their own birth time already reach troopSoundCues directly.
    if (!unit || unit.spawnedAt !== undefined) return;
    const cue = troopCue(battle, unit, 'deploy', `troop:${unit.id}:deploy`, battle.elapsed);
    if (!cue) return;
    if (this.openingReplayAudio?.replay !== replay) this.openingReplayAudio = { replay, cues: [] };
    this.openingReplayAudio.cues.push({
      ...cue,
      key: `replay-opening:${++this.openingReplaySerial}:${cue.key}`,
      opening: {},
    });
  }
  private renderSanta(cues: SampleCue[]) {
    if (this.model.battle && this.audible()) {
      this.needTroopSounds(this.model.battle);
      this.troopSoundLoader.retry();
    }
    const opening = this.openingReplayAudio;
    if (opening) {
      const { replay } = this.model;
      // Bound late decoding to the opening and discard pending sound on seek,
      // mute or session change, including when a seek finishes synchronously.
      if (
        replay !== opening.replay ||
        replay.seekRevision ||
        !this.audio.enabled ||
        this.audio.effectsVolume <= 0
      )
        this.openingReplayAudio = undefined;
      else {
        opening.cues = opening.cues.filter((cue) =>
          cue.opening?.startedAt === undefined
            ? replay.time <= cue.at + 2
            : cueAudible(cue.opening.startedAt, replay.time),
        );
        if (opening.cues.length) cues = [...cues, ...opening.cues];
        else this.openingReplayAudio = undefined;
      }
    }
    this.santaPresentation.render(
      this.model.battle,
      this.model.reducedMotion,
      !document.hidden && !this.paused && !this.model.replay?.paused && !this.model.replay?.seeking,
      this.model.replay?.speed ?? 1,
      iso,
      cues,
      this.renderClock / 1000,
    );
  }
  private visibleScratch: Building[] = [];
  private villageBodyScratch: Building[] = [];
  /** Buildings, defenses, traps, projectiles, selection and effects: everything but units. */
  private spellFallbacks = new Map<
    Phaser.GameObjects.Ellipse | Phaser.GameObjects.Graphics,
    string
  >();
  private spellArtReady(name: string | undefined) {
    name = fieldSpellPresentationName(name);
    const battle = this.model.battle,
      reduced = this.model.reducedMotion;
    return name === 'Overgrowth'
      ? this.overgrowthPresentation.hasCastArt(battle, reduced)
      : name === 'Freeze'
        ? this.freezeSpellPresentation.hasArt(battle, reduced)
        : name === 'Jump'
          ? this.jumpSpellPresentation.hasArt(battle, reduced)
          : name !== undefined &&
            (this.fieldSpellPresentations.get(name)?.hasArt(battle, reduced) ?? false);
  }
  private trackSpellFallback(
    ring: Phaser.GameObjects.Ellipse | Phaser.GameObjects.Graphics,
    name: string | undefined,
  ) {
    name = fieldSpellPresentationName(name);
    if (
      (name === 'Overgrowth' && this.model.battle?.nativeOvergrowthCastPresentation) ||
      (name === 'Freeze' && this.model.battle?.nativeFreezeCastPresentation) ||
      (name !== undefined && this.model.battle?.nativeSpellArt?.includes(name))
    ) {
      ring.setData('nativeSpellFallback', name);
      if (name === 'Overgrowth') ring.setData('overgrowthFallback', true);
      this.spellFallbacks.set(ring, name);
    }
  }
  private drawWorld() {
    const battle = this.model.battle;
    const reduced = this.model.reducedMotion;
    const clock = battle?.elapsed ?? this.renderClock / 1000;
    this.decorationNativePresentation.render(
      battle ? [] : this.model.decorations,
      clock,
      reduced,
      this.model.movingDecoration,
      iso,
      this.decorationSprites,
    );
    if (!this.model.placement || !hasVillageNativeArt(this.model.placement))
      this.villageNativePresentation.preview();
    this.drawProjectiles();
    this.overgrowthPresentation.render(battle ?? null, reduced, iso);
    this.freezeSpellPresentation.render(battle ?? null, reduced, iso);
    this.jumpSpellPresentation.render(battle ?? null, reduced, iso);
    for (const view of this.fieldSpellPresentations.values())
      view.render(battle ?? null, reduced, iso, AIR_LIFT, this.project);
    this.recallPresentation.render(battle ?? null, reduced, iso);
    this.reviveTargets.render(battle ?? null, reduced, iso);
    for (const [ring, name] of this.spellFallbacks) {
      if (!battle || this.spellArtReady(name)) {
        ring.destroy();
        this.spellFallbacks.delete(ring);
      }
    }
    // One visible-building pass per frame; every presentation below filters by kind.
    const visible = this.visibleScratch;
    visible.length = 0;
    for (const v of this.model.buildings) if (this.model.visibleBuilding(v)) visible.push(v);
    const bombTowerCues = this.drawBombTowers(visible);
    const wizardTowerCues = this.wizardTowerPresentation.render(
      visible,
      battle,
      clock,
      reduced,
      iso,
      AIR_LIFT,
    );
    this.drawSelection();
    this.drawGroundMarks(battle);
    this.drawBuildingDetail(battle, reduced);
    this.drawGuardianRoof(visible, clock, reduced);
    const teslaCues = this.teslaPresentation.render(visible, battle, clock, reduced, iso, AIR_LIFT);
    this.goblinBuildingPresentation.render(this.model.buildings, clock, reduced, iso, this.model.paybackField);
    this.darkStoragePresentation.render(
      this.model.buildings,
      battle,
      this.model.state.dark,
      this.darkCap(),
      reduced,
      iso,
    );
    const xbowCues = this.xbowPresentation.render(visible, battle, clock, reduced, iso, AIR_LIFT);
    const mineCues = this.seekingMinePresentation.render(
      visible,
      battle,
      clock,
      reduced,
      iso,
      AIR_LIFT,
    );
    const archerTowerCues = this.villageArcherTowers.render(
      battle && !battle.nativeArcherTowers ? [] : visible,
      reduced ? 0 : clock,
      iso,
      clock,
      reduced,
      battle,
      AIR_LIFT,
    );
    // Armed huts render their activation and aimed roof through the late presentation.
    // Retaining the idle village body underneath also retained its sleeping roof and markers.
    const villageBodies = this.villageBodyScratch;
    villageBodies.length = 0;
    for (const b of visible) {
      // Placed Eagles have their own presentation, including the active turret in battle.
      // The shared village pack supplies only the placement preview.
      if (b.kind === 'eagleartillery') continue;
      if (b.kind === 'builder' && this.lateCampaign.handles(b)) continue;
      if (this.model.wallMove?.source.some((wall) => wall.id === b.id)) continue;
      villageBodies.push(b);
    }
    const fieldSelection = this.lastSelectedId !== null && !this.model.editing && !this.model.placement
      ? this.buildingMap(this.model.buildings).get(this.lastSelectedId) : undefined;
    const elapsed = Math.max(0, performance.now() - this.selectAt);
    this.villageNativePresentation.render(
      villageBodies,
      battle,
      reduced ? 0 : clock,
      iso,
      this.sprites,
      isoInto,
      this.homeBusyBuilders,
      this.wallNeighbors,
      this.wallRowPreview,
      this.model.state.tutorial && !battle ? {
        selectedBuilding: fieldSelection && usesHomeFieldFrame(fieldSelection.kind) ? fieldSelection.id : null,
        shade: reduced ? .75 : .5 + Math.abs((elapsed % 1000) / 1000 - .5),
        researchingLab: this.model.state.research ? this.model.laboratory?.id : undefined,
      } : undefined,
    );
    // A wall page can arrive between model changes. Retire its fallback join on the
    // same render, and restore that fallback if the native texture needs reloading.
    const wallArtRevision = this.villageNativePresentation.loadedRevision;
    if (this.wallLinkArtRevision !== wallArtRevision) {
      this.wallLinkArtRevision = wallArtRevision;
      if (this.wallRowPreview) this.syncWallPreview();
      for (const link of this.wallLinks.values())
        link.image?.setVisible(!link.nativeLevel || !this.villageNativePresentation.wallJoinsReady(link.nativeLevel));
    }
    this.nativeDefenses.render(visible, battle, clock, reduced, iso, AIR_LIFT);
    const drillCues = this.darkDrillPresentation.render(
      visible,
      reduced ? 0 : clock,
      iso,
      clock,
      reduced,
      battle?.drillDestructions,
    );
    this.infernoPresentation.render(visible, reduced ? 0 : clock, battle ?? null, reduced, iso);
    // The locked Castle is scenery in the opening defense and cannot be targeted.
    const lockedCastle =
      this.model.openingDefense && this.model.state.buildings.find((b) => b.locked);
    this.castlePresentation.render(lockedCastle ? [...visible, lockedCastle] : visible, iso);
    const cannonCues = this.cannonPresentation.render(visible, battle, clock, reduced, iso);
    const mortarCues = this.mortarPresentation.render(visible, battle, clock, reduced, iso);
    const sweeperCues = this.sweeperPresentation.render(visible, battle, clock, reduced, iso);
    const lateCues = this.lateCampaign.render({
      buildings: visible,
      battle,
      elapsed: clock,
      reduced,
      iso,
      airLift: AIR_LIFT,
    });
    const shrinkCues = this.shrinkTrapPresentation.render(visible, battle, reduced, iso);
    // Presentations still produce their cues; only the merge is skipped while silent.
    const cues = this.audible()
      ? [
          ...xbowCues,
          ...teslaCues,
          ...bombTowerCues,
          ...mineCues,
          ...wizardTowerCues,
          ...shrinkCues,
          ...sweeperCues,
          ...mortarCues,
          ...drillCues,
          ...archerTowerCues,
          ...cannonCues,
          ...garrisonSoundCues(battle),
          ...troopSoundCues(battle, this.battleSounds),
          ...infernoSoundCues(battle),
          ...infernoDragonSoundCues(battle),
          ...lateCues,
        ]
      : NO_CUES;
    this.lastCues = cues;
    this.renderSanta(cues);
    this.drawGusts(battle, reduced);
    this.drawTraps(battle, reduced);
  }
  private diamondPoints = [0, 1, 2, 3].map(() => new Phaser.Math.Vector2());
  private diamond(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    s: number,
    color: number,
    alpha = 0.14,
    stroke = color,
  ) {
    const pts = this.diamondPoints;
    isoInto(pts[0], x, y);
    isoInto(pts[1], x + s, y);
    isoInto(pts[2], x + s, y + s);
    isoInto(pts[3], x, y + s);
    g.fillStyle(color, alpha);
    g.fillPoints(pts, true);
    g.lineStyle(2, stroke, 0.85);
    g.strokePoints(pts, true);
  }
  /** Selection, ranges, the edit grid and the placement footprint on the overlay layer. */
  private drawSelection() {
    this.homeRange?.setVisible(false);
    this.mortarBlindSpot?.setVisible(false);
    const g = this.overlay;
    g.clear();
    this.syncTacticalOverview();
    const tactical = this.model.tacticalTargets.length > 0;
    const task = this.model.openingTask;
    const construction = task === 'finish';
    const b = construction
      ? this.model.state.buildings.find(building => building.kind === 'cannon')
      : this.model.selected === null ? undefined : this.buildingMap(this.model.buildings).get(this.model.selected);
    const selectedWall = b?.kind === 'wall' && !this.model.battle && !this.model.wallMove;
    const wallGroup = selectedWall && (this.model.wallBatch || this.model.wallAxis);
    const selectedHomeCommands = b && (hasFieldCommands(b.kind) || selectedWall || (b.kind === 'townhall' && this.model.state.tutorial)) && !construction && this.model.selected === b.id && !this.model.battle && !this.model.editing && !this.model.placement;
    this.selectedWallTiles?.clear();
    if (wallGroup) {
      const ground = this.selectedWallTiles ??= this.add.graphics().setDepth(-795);
      for (const wall of this.model.selectedWalls)
        this.diamond(ground, wall.x, wall.y, 1, 0x32ed0b, 0.78, 0x39ff13);
    }
    const obstacle = this.model.selectedObstacle;
    if (obstacle) this.diamond(g, obstacle.x, obstacle.y, OBSTACLES[obstacle.kind].size, 0xffe8a0);
    const decoration = this.model.selectedDecoration;
    if (decoration)
      this.diamond(g, decoration.x, decoration.y, DECORATIONS[decoration.kind].size, 0xffe8a0);
    if (b && !tactical && !construction && task !== 'defend' && !this.model.wallMove && b.hp > 0 && this.model.visibleBuilding(b)) {
      const now = performance.now();
      if (b.id !== this.lastSelectedId) {
        this.lastSelectedId = b.id;
        this.selectAt = this.model.reducedMotion ? 0 : now;
      }
      const d = BUILDINGS[b.kind];
      if (!selectedHomeCommands && !wallGroup) {
        const pulse = this.model.reducedMotion ? 0.18 : 0.14 + Math.sin(now / 220) * 0.06;
        this.diamond(g, b.x, b.y, d.size, 0xffe8a0, pulse);
        g.lineStyle(4, 0xffd654, 0.28);
        g.strokePoints(this.diamondPoints, true);
        g.lineStyle(2, 0xfff7c7, 0.94);
        g.strokePoints(this.diamondPoints, true);
        if (this.selectAt > 0 && !this.model.reducedMotion) {
          const t = (now - this.selectAt) / 280;
          if (t >= 0 && t < 1) {
            const pad = t * 0.22 * d.size;
            const ring = [
              iso(b.x - pad, b.y - pad),
              iso(b.x + d.size + pad, b.y - pad),
              iso(b.x + d.size + pad, b.y + d.size + pad),
              iso(b.x - pad, b.y + d.size + pad),
            ];
            g.lineStyle(3 * (1 - t * 0.5), 0xfff08a, 0.85 * (1 - t));
            g.strokePoints(ring, true);
          }
        }
      }
      const range = d.trap?.trigger ?? buildingRange(b);
      if (range) {
        const p = iso(b.x + d.size / 2, b.y + d.size / 2);
        g.lineStyle(1, 0xffffff, 0.35);
        if (!this.drawRangeCone(g, b, range)) {
          if ((b.kind === 'mortar' || (!this.model.battle && isDefense(b.kind) && !d.minRange)) && this.textures.exists('home-defense-range')) {
            this.showFieldRange(p.x, p.y, range, b.kind === 'mortar');
          } else {
            g.fillStyle(0xffffff, 0.07);
            g.fillEllipse(p.x, p.y, range * TILE_WIDTH * Math.SQRT2, range * TILE_HEIGHT * Math.SQRT2);
            g.lineStyle(2, 0xffffff, 0.78);
            g.strokeEllipse(p.x, p.y, range * TILE_WIDTH * Math.SQRT2, range * TILE_HEIGHT * Math.SQRT2);
          }
        }
        if (b.kind === 'mortar' && d.minRange && this.textures.exists('mortar-range')) {
          const inner = this.mortarBlindSpot ??= this.add.image(0, 0, 'mortar-range').setDepth(6598).setTint(0xd73402).setAlpha(.65);
          inner.setPosition(p.x, p.y)
            .setDisplaySize(d.minRange * TILE_WIDTH * Math.SQRT2, d.minRange * TILE_HEIGHT * Math.SQRT2)
            .setVisible(true);
        } else if (d.minRange) {
          g.fillStyle(0xff9f40, 0.1);
          g.fillEllipse(p.x, p.y, d.minRange * TILE_WIDTH * Math.SQRT2, d.minRange * TILE_HEIGHT * Math.SQRT2);
          g.lineStyle(2, 0xffc864, 0.85);
          g.strokeEllipse(p.x, p.y, d.minRange * TILE_WIDTH * Math.SQRT2, d.minRange * TILE_HEIGHT * Math.SQRT2);
        }
      }
    } else if (!b) {
      this.lastSelectedId = null;
      this.selectAt = 0;
    }
    const grid =
      !!this.model.wallMove ||
      !!this.model.placement ||
      !!this.model.decorationPlacement ||
      this.model.movingObstacle !== null ||
      (this.model.editing && !this.model.placement && !this.model.wallMove);
    this.showGrid(grid && !this.model.openingPlacementPreview);
    if (this.model.wallMove) {
      const color = this.model.wallPlacementIssue ? 0xff6464 : 0x8fff73;
      for (const w of this.model.wallMove.source) this.diamond(g, w.x, w.y, 1, 0xffe8a0, 0.06);
      for (const w of this.model.wallPreview) this.diamond(g, w.x, w.y, 1, color, 0.3);
    }
    if (
      this.model.placement ||
      this.model.decorationPlacement ||
      this.model.movingObstacle !== null
    ) {
      // Camera motion and DOM drags can change the tile without a Phaser pointer event.
      // Resolve it once per frame for both the sprite and its placement footprint.
      const ptr = this.pointerScreen();
      const preview = this.updateGhost(ptr);
      if (preview) {
        if (this.model.openingPlacementPreview || this.keyCursor || this.pointerOverCanvas(ptr)) this.lastGhostTile = preview;
        const color = preview.valid ? 0x8fff73 : 0xff6464;
        if (this.model.openingPlacementPreview) {
          for (let dx = 0; dx < preview.size; dx++)
            for (let dy = 0; dy < preview.size; dy++)
              this.diamond(g, preview.x + dx, preview.y + dy, 1, preview.valid ? 0x00d000 : 0xef3521, .89,
                preview.valid ? 0x48ec12 : 0xff7956);
          this.drawNativeMoveArrows(preview);
        } else {
          this.diamond(g, preview.x, preview.y, preview.size, color, 0.28);
          this.drawPlacementArrows(g, preview.x, preview.y, preview.size, color);
        }
      }
      this.notifyGhostScreen();
    } else {
      this.lastGhostTile = undefined;
      this.notifyGhostScreen();
    }
    const hallArrows = b?.kind === 'townhall' && (b.level > 2 || !!b.upgradeEnd);
    if (selectedHomeCommands && (b.kind !== 'townhall' || hallArrows) && !wallGroup) {
      this.drawNativeMoveArrows({ x: b.x, y: b.y, size: BUILDINGS[b.kind].size }, !!selectedWall || hallArrows || b.kind === 'laboratory');
    } else if (!this.model.openingPlacementPreview && this.nativeMoveArrows.length) {
      this.nativeMoveArrows.forEach(sprite => sprite.destroy());
      this.nativeMoveArrows = [];
    }
    this.drawDragSwapHighlight(g);
    this.drawInvalidDrop(g);
    this.drawDeployRipples(g);
    this.drawSpellTargetPreview(g);
    this.drawOpeningBuilder(construction ? b : undefined);
    this.syncSelectedNameplate(tactical ? undefined : b);
  }
  private drawRangeCone(g: Phaser.GameObjects.Graphics, b: Building, range: number, tactical = false) {
    const d = BUILDINGS[b.kind];
    const p = iso(b.x + d.size / 2, b.y + d.size / 2);
    const cone =
      b.kind === 'airsweeper'
        ? SWEEPER.cone
        : b.kind === 'firespitter'
          ? ((nativeWeapon('firespitter', b.level)?.cone ?? 0) * Math.PI) / 180
          : 0;
    if (!cone) return false;

    const angle =
      b.kind === 'airsweeper'
        ? sweeperAngle(b.direction)
        : (firespitterFacing(b.direction) * Math.PI) / 2;
    const x = b.x + d.size / 2,
      y = b.y + d.size / 2;
    const points = this.selectionArc;
    for (let i = 0; i < 98; i++) {
      // Outer arc out, inner arc back.
      const outer = i < 49,
        step = outer ? i : 97 - i,
        radius = outer
          ? range
          : b.kind === 'airsweeper'
            ? SWEEPER.minRange
            : (d.minRange ?? 0);
      const a = angle + cone * (step / 48 - 0.5);
      isoInto(points[i], x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    }
    if (tactical) {
      g.fillStyle(0xffffff, .12).fillPoints(points, true);
      g.lineStyle(3, 0xffffff, .85).strokePoints(points, true);
      return true;
    }
    g.fillStyle(0xcaf8ff, 0.1).fillPoints(points, true);
    g.lineStyle(2, 0xe1fbff, 0.8).strokePoints(points, true);
    const arrow = iso(x + Math.cos(angle) * 3, y + Math.sin(angle) * 3);
    g.lineStyle(3, 0xffffff, 0.9).lineBetween(p.x, p.y, arrow.x, arrow.y);
    return true;
  }

  private syncTacticalOverview() {
    const targets = this.model.tacticalTargets;
    if (targets === this.drawnTacticalTargets) return;
    this.drawnTacticalTargets = targets;
    this.tacticalRings?.removeAll(true);
    this.tacticalLabels?.replaceChildren();
    if (!targets.length) return;
    const rings = this.tacticalRings ??= this.add.container().setName('Tactical ranges').setDepth(6598);
    if (!this.tacticalLabels) {
      const layer = document.createElement('div');
      layer.className = 'tactical-field-labels';
      layer.setAttribute('aria-hidden', 'true'); // The HUD announces the selected group once.
      this.game.canvas.parentElement!.append(layer);
      this.tacticalLabels = layer;
      this.game.events.on(Phaser.Core.Events.POST_RENDER, this.alignTacticalLabels, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.game.events.off(Phaser.Core.Events.POST_RENDER, this.alignTacticalLabels, this);
        layer.remove();
        this.tacticalLabels = undefined;
        this.drawnTacticalTargets = undefined;
        this.tacticalRings = undefined;
        this.tacticalTransform = '';
      });
    }
    const labels = document.createDocumentFragment();
    const cones = this.add.graphics();
    rings.add(cones);
    for (const {building, name, detail, configuration, range, minRange} of targets) {
      const half = BUILDINGS[building.kind].size / 2;
      const p = iso(building.x + half, building.y + half);
      const rim = (radius: number, inner: boolean) => {
        const mortar = building.kind === 'mortar';
        const image = this.add.image(p.x, p.y, mortar ? 'mortar-range' : 'tactical-range')
          .setDisplaySize(radius * TILE_WIDTH * Math.SQRT2, radius * TILE_HEIGHT * Math.SQRT2)
          .setName(String(building.id));
        if (inner) image.setTint(mortar ? 0xd73402 : 0xffa647).setAlpha(.65);
        else if (mortar) image.setAlpha(.5);
        rings.add(image);
      };
      if (range && !this.drawRangeCone(cones, building, range, true)) {
        rim(range, false);
        if (minRange) rim(minRange, true);
      }
      const sprite = this.sprites.get(building.id);
      const roof = this.nativeBuildingBounds(building)?.[1] ?? this.villageNativePresentation.buildingRoof(building);
      const baseline = roof !== undefined ? p.y + roof : sprite?.visible
        ? sprite.y - sprite.displayHeight * sprite.originY : p.y - half * TILE_HEIGHT;
      const label = document.createElement('div');
      label.className = 'tactical-field-target';
      label.dataset.building = String(building.id);
      label.style.left = p.x + 'px';
      label.style.top = baseline + 'px';
      for (const line of [name, detail, configuration]) {
        if (!line) continue;
        const row = document.createElement('span');
        row.textContent = line;
        label.append(row);
      }
      labels.append(label);
    }
    this.tacticalLabels.append(labels);
  }

  /** Project the group as one layer after Phaser applies camera motion and adaptive backbuffer resizing. */
  private alignTacticalLabels() {
    if (!this.tacticalLabels || !this.model.tacticalTargets.length) return;
    const m = this.cameras.main.matrixCombined;
    const {x, y} = this.scale.displayScale;
    const transform = `matrix(${m.a / x},${m.b / y},${m.c / x},${m.d / y},${m.e / x},${m.f / y})`;
    if (transform !== this.tacticalTransform) {
      this.tacticalLabels.style.transform = transform;
      this.tacticalTransform = transform;
    }
  }

  private showFieldRange(x: number, y: number, radius: number, mortar = false) {
    const texture = mortar ? 'mortar-range' : 'home-defense-range';
    const rim = this.homeRange ??= this.add.image(0, 0, texture).setDepth(6598);
    rim.setTexture(texture).setAlpha(mortar ? .5 : 1).setPosition(x, y)
      .setDisplaySize(radius * TILE_WIDTH * Math.SQRT2, radius * TILE_HEIGHT * Math.SQRT2).setVisible(true);
  }

  private hitsRoofGuardian(x: number, y: number, building?: Building) {
    const sprite = this.roofGuardian;
    if (!sprite?.visible || !sprite.getBounds().contains(x, y)) return false;
    // A nearer building can cover the Guardian. Transparent space around the current pose belongs to the field.
    if (building && building !== this.model.townhall && (this.sprites.get(building.id)?.depth ?? -Infinity) > sprite.depth) return false;
    const local = sprite.getLocalPoint(x, y);
    return (this.textures.getPixelAlpha(Math.floor(local.x), Math.floor(local.y), sprite.texture.key, sprite.frame.name) ?? 0) >= 16;
  }

  private roofGuardian?: Phaser.GameObjects.Image;
  private drawGuardianRoof(visible: readonly Building[], clock: number, reduced: boolean) {
    const battle = this.model.battle;
    const hall = visible.find(b => b.kind === 'townhall' && b.level >= 18 && !b.npc);
    const kind = hall?.guardian ?? 'longshot';
    if (!hall || hall.hp <= 0 || hall.constructing || hall.guardianUnavailable || this.model.hasBuildingDrag ||
        (battle ? battle.guardiansPlaced || !battle.nativeRoster : this.model.guardianProgress(kind).upgradeEnd) ||
        !this.textures.exists('guardian-roof')) {
      this.roofGuardian?.setVisible(false);
      return;
    }
    const roof = guardianUI.roof, pose = roof.poses[kind];
    const frame = pose.first + (reduced ? 0 : Math.floor(clock * pose.fps) % pose.count);
    const pos = iso(hall.x + BUILDINGS.townhall.size / 2, hall.y + BUILDINGS.townhall.size / 2);
    const sprite = this.roofGuardian ??= this.add.image(0, 0, 'guardian-roof')
      .setOrigin(roof.anchorX / roof.frameWidth, roof.anchorY / roof.frameHeight).setScale(.6);
    sprite.setFrame(frame).setPosition(pos.x, pos.y - guardianRoofLift())
      .setDepth(pos.y + 4).setVisible(true).setData('guardian', kind);
    if (!battle && this.model.guardianPatrol === kind && this.textures.exists('home-defense-range')) {
      this.showFieldRange(pos.x, pos.y, guardianPatrolRadius(kind, this.model.guardianProgress(kind).level));
    }
  }
  private openingBuilder?: Phaser.GameObjects.Image;
  private drawOpeningBuilder(cannon?: Building) {
    if (!cannon?.constructing) {
      this.openingBuilder?.setVisible(false);
      return;
    }
    const ground = iso(cannon.x + 1.5, cannon.y + 1.5);
    const worker = this.openingBuilder ??= this.makeWorkingBuilder();
    this.poseWorkingBuilder(worker, cannon, ground.x + 36, ground.y - 32, ground.y + 1);
  }
  private makeWorkingBuilder() {
    return this.add.image(0, 0, 'opening-builder').setOrigin(.5, 52 / 64).setScale(.7).setFlipX(true);
  }
  private poseWorkingBuilder(worker: Phaser.GameObjects.Image, b: Building, x: number, y: number, depth: number) {
    const age = Math.max(0, Date.now() - (b.upgradeStart ?? this.model.clock));
    const master = b.improving === 'gearup' ? resourceJobs.faces.masterBuilder : undefined;
    const frame = this.model.reducedMotion ? 9 : Math.floor(age * (master?.fps ?? 24) / 1000) % (master?.frames ?? 18);
    const texture = master ? 'master-builder-work' : 'opening-builder';
    if (worker.texture.key !== texture) worker.setTexture(texture);
    worker.setOrigin(master ? -master.origin[0] / master.width : .5, master ? -master.origin[1] / master.height : 52 / 64);
    worker.setFrame(frame).setPosition(x, y).setDepth(depth).setVisible(true);
  }
  private nativeMoveArrows: Phaser.GameObjects.Image[] = [];
  private drawNativeMoveArrows(tile: { x: number; y: number; size: number }, behindNeighbor = false) {
    const mid = tile.size / 2;
    const edges = [[-.48, mid], [mid, -.48], [mid, tile.size + .48], [tile.size + .48, mid]];
    const faces = ['up_left', 'up_right', 'down_left', 'down_right'];
    edges.forEach(([dx, dy], index) => {
      const pt = iso(tile.x + dx, tile.y + dy);
      const arrow = this.nativeMoveArrows[index] ??= this.add.image(0, 0, 'place-' + faces[index]);
      arrow.setPosition(pt.x, pt.y).setDisplaySize(36, 31).setDepth(behindNeighbor ? pt.y : 6599);
    });
  }
  private drawPlacementArrows(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    s: number,
    color: number,
  ) {
    const mid = s / 2;
    const edges: [number, number, number, number][] = [
      [x + mid, y, 0, -1],
      [x + s, y + mid, 1, 0],
      [x + mid, y + s, 0, 1],
      [x, y + mid, -1, 0],
    ];
    for (const [ex, ey, dx, dy] of edges) {
      const base = iso(ex + dx * 0.14, ey + dy * 0.14);
      const tip = iso(ex + dx * 0.62, ey + dy * 0.62);
      const left = iso(ex + dx * 0.14 - dy * 0.24, ey + dy * 0.14 + dx * 0.24);
      const right = iso(ex + dx * 0.14 + dy * 0.24, ey + dy * 0.14 - dx * 0.24);
      g.fillStyle(0x162211, 0.65);
      g.fillTriangle(tip.x, tip.y + 2, left.x, left.y + 2, right.x, right.y + 2);
      g.fillStyle(color, 0.96);
      g.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
      g.lineStyle(1.5, 0xffffff, 0.85);
      g.strokeTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
      void base;
    }
  }
  private selectionArc = Array.from({ length: 98 }, () => new Phaser.Math.Vector2());
  private gridLayer?: Phaser.GameObjects.Graphics;
  /** The edit grid never changes: record it once and toggle it. */
  private showGrid(visible: boolean) {
    if (!visible) {
      if (this.gridLayer?.visible) this.gridLayer.setVisible(false);
      return;
    }
    if (!this.gridLayer) {
      // Just below the overlay so footprints and selections draw over the lines.
      const g = (this.gridLayer = this.add.graphics().setDepth(6599.5));
      g.lineStyle(1, 0xffffff, 0.15);
      for (let x = BUILD_MIN; x <= BUILD_MAX; x++) {
        const p = iso(x, BUILD_MIN),
          q = iso(x, BUILD_MAX);
        g.lineBetween(p.x, p.y, q.x, q.y);
        const r = iso(BUILD_MIN, x),
          s = iso(BUILD_MAX, x);
        g.lineBetween(r.x, r.y, s.x, s.y);
      }
    }
    if (!this.gridLayer.visible) this.gridLayer.setVisible(true);
  }
  /** Shade the same half-tile union as the outline, above the dirt pads and below the actors. */
  private fillDeploymentArea(g: Phaser.GameObjects.Graphics, mapSize: number, color: number, alpha: number) {
    const cells = DEPLOY_CELLS_PER_TILE;
    const stride = mapSize * cells;
    const limit = stride - cells;
    g.fillStyle(color, alpha);
    for (let row = cells; row < limit; row++) {
      let col = cells;
      while (col < limit) {
        while (col < limit && !this.blockedGrid[row * stride + col]) col++;
        const start = col;
        while (col < limit && this.blockedGrid[row * stride + col]) col++;
        if (col > start) {
          const top = row / cells, bottom = (row + 1) / cells;
          g.fillPoints([
            iso(start / cells, top), iso(col / cells, top),
            iso(col / cells, bottom), iso(start / cells, bottom),
          ], true);
        }
      }
    }
  }
  private boundarySignature = NaN;
  /**
   * The red deploy boundary, painted on the grass under the base. It is re-recorded only when
   * its geometry changes. Fading the artwork does not recalculate the exclusion grid.
   * Spell rings share the frame's aura pass.
   */
  private drawGroundMarks(battle: GameModel['battle']) {
    const now = performance.now();
    const changedBattle = battle !== this.boundaryBattle;
    if (changedBattle) {
      this.boundaryBattle = battle;
      this.boundaryShownAt = now;
      this.boundary.signature = NaN;
      this.invalidDrop = undefined;
    }
    const active = battle && !battle.finished && !this.model.openingDefense;
    const homeZone = active && battle.fixedHomeDeployment;
    const scoutEdit = !battle && this.model.editing && this.model.editScoutView;
    const edges = active ? this.battleBoundary() : scoutEdit ? this.homeScoutBoundary() : undefined;
    const signature = active
      ? this.boundary.signature
      : scoutEdit
        ? this.scoutBoundary.signature
        : NaN;
    if (changedBattle || !Object.is(signature, this.boundarySignature)) {
      this.boundarySignature = signature;
      const g = this.groundMarks.clear();
      if (edges) {
        // Clash translucent red danger band beneath a crisp red perimeter line.
        const payback = this.model.paybackField;
        g.setDepth(payback ? -797 : -850);
        const mapSize = battle ? battleMapSize(battle) : MAP_SIZE;
        if (payback) this.fillDeploymentArea(g, mapSize, 0xff4328, 0.14);
        else if (homeZone) this.fillDeploymentArea(g, mapSize, 0xff8843, 0.23);
        const segments = edges.map(([x0, y0, x1, y1]) => {
          const a = iso(x0, y0), b = iso(x1, y1);
          if (payback) {
            // Sample the half-cell on the positive side of this edge to point the paint
            // into the restricted area. The deployment boundary itself stays on its tile.
            const fixedX = x0 === x1;
            const col = Math.floor(((x0 + x1) / 2 + (fixedX ? 0.25 : 0)) * DEPLOY_CELLS_PER_TILE);
            const row = Math.floor(((y0 + y1) / 2 + (fixedX ? 0 : 0.25)) * DEPLOY_CELLS_PER_TILE);
            const side = this.blockedGrid[row * mapSize * DEPLOY_CELLS_PER_TILE + col] ? 1 : -1;
            // Unit normals to our 4:3 projected diamond are (±0.6, 0.8).
            const dx = 0.95 * side * (fixedX ? 0.6 : -0.6), dy = 0.95 * side * 0.8;
            a.x += dx; a.y += dy;
            b.x += dx; b.y += dy;
          }
          return [a, b] as const;
        });
        const bands = payback ? PAYBACK_BOUNDARY_BANDS : homeZone ? HOME_BOUNDARY_BANDS : BATTLE_BOUNDARY_BANDS;
        for (const [width, color, alpha] of bands) {
          g.lineStyle(width, color, alpha);
          for (const [a, b] of segments) g.lineBetween(a.x, a.y, b.x, b.y);
        }
      }
    }
    this.drawAuras(active ? battle : null);
  }
  /** Arming a card or waiting out the guide can change its opacity on a stationary scout. */
  private updateBoundaryOpacity(battle: GameModel['battle']) {
    let alpha = 1;
    if (battle && !battle.finished && !battle.started && !this.model.deploymentSelected && !this.model.openingCampaignRaid &&
        !this.model.replay && !battle.fixedArmy && goblinField(battle)) alpha = 0;
    else if (battle?.fixedHomeDeployment && !battle.finished && !this.model.openingDefense) {
      const age = performance.now() - this.boundaryShownAt;
      if (this.model.replay) alpha = 0;
      else if (age > 3200) alpha = this.model.reducedMotion ? 0 : Math.max(0, 1 - (age - 3200) / 400);
    }
    if (this.groundMarks.alpha !== alpha) this.groundMarks.setAlpha(alpha);
  }
  /** Fallback spell rings keep the gameplay radius fixed and pulse only in opacity. */
  private drawAuras(active: GameModel['battle']) {
    const fills = this.auraFills;
    fills.begin();
    if (active) {
      const g = this.overlay;
      const ellipse = this.ellipseShape();
      const reduced = this.model.reducedMotion;
      const p = this.auraPoint;
      for (const cast of active.nativeSpells ?? []) {
        if (this.spellArtReady(cast.name)) continue;
        if (cast.firstHit - 0.9 > active.elapsed) continue;
        const row = nativeRow('spells', cast.name, cast.level);
        const radius = nativeTiles(row, 'Radius') || nativeTiles(row, 'TargetingRadius');
        if (radius <= 0.2) continue;
        const color =
          NATIVE_SPELL_COLOR[cast.name] ?? (cast.side === 'defense' ? 0xff6a5c : 0xfff0c2);
        isoInto(p, cast.x, cast.y);
        const aura = cast.follow !== undefined;
        const pulse = reduced ? 1 : 1 + Math.sin((active.elapsed - cast.castAt) / 0.22) * 0.03;
        const w = radius * TILE_WIDTH * Math.SQRT2,
          h = radius * TILE_HEIGHT * Math.SQRT2;
        fills.put(ellipse, p.x, p.y, w / 64, h / 32, color, (aura ? 0.06 : 0.15) * pulse);
        g.lineStyle(aura ? 1.5 : 2, color, (aura ? 0.35 : 0.75) * pulse);
        g.strokeEllipse(p.x, p.y, w, h);
      }
      for (const aura of active.auras) {
        isoInto(p, aura.x, aura.y);
        const radius = SPELLS[aura.kind].radius,
          color = SPELL_COLOR[aura.kind],
          pulse = reduced ? 1 : 1 + Math.sin(active.elapsed / 0.22) * 0.03;
        const w = radius * TILE_WIDTH * Math.SQRT2,
          h = radius * TILE_HEIGHT * Math.SQRT2;
        fills.put(ellipse, p.x, p.y, w / 64, h / 32, color, 0.17 * pulse);
        g.lineStyle(2, color, 0.75 * pulse);
        g.strokeEllipse(p.x, p.y, w, h);
      }
      this.drawGuide(g, fills, ellipse, reduced);
    }
    fills.end();
  }
  /**
   * Practice Mode's guide: a pulsing gold ring where the step's unit goes, and another round
   * the building a step points out or waits for.
   */
  private drawGuide(
    g: Phaser.GameObjects.Graphics,
    fills: ShapePool,
    ellipse: ReturnType<VillageScene['ellipseShape']>,
    reduced: boolean,
  ) {
    const guide = this.model.practiceGuide,
      step = this.model.guideStep;
    if (!guide || !step) return;
    const p = this.auraPoint;
    const pulse = reduced ? 1 : 1 + Math.sin(performance.now() / 180) * 0.06;
    const ring = (x: number, y: number, radius: number, alpha: number) => {
      isoInto(p, x, y);
      const w = radius * TILE_WIDTH * Math.SQRT2 * pulse,
        h = radius * TILE_HEIGHT * Math.SQRT2 * pulse;
      fills.put(ellipse, p.x, p.y, w / 64, h / 32, GUIDE_COLOR, alpha);
      g.lineStyle(3, GUIDE_COLOR, 0.95);
      g.strokeEllipse(p.x, p.y, w, h);
    };
    const deployment = step.unit && !step.ability ? guide.spot : undefined;
    const deploymentRadius = Math.max(0.8, step.radius);
    if (deployment) ring(deployment.x, deployment.y, deploymentRadius, 0.14);
    const target = step.show ?? step.waitFor;
    const v = target && this.model.guideBuilding(target);
    let indicated: { x: number; y: number; radius: number } | undefined;
    if (v && v.hp > 0) {
      const size = BUILDINGS[v.kind].size;
      indicated = { x: v.x + size / 2, y: v.y + size / 2, radius: Math.max(1, size * 0.75) };
      ring(indicated.x, indicated.y, indicated.radius, 0.08);
    }
    // Frame instructional targets as well as deployment spots. Passive waits
    // still highlight their building without taking over the player's camera.
    const marker = deployment
      ? { ...deployment, radius: deploymentRadius }
      : step.show
        ? indicated
        : undefined;
    if (!marker) return;
    const key = `${guide.index}:${marker.x},${marker.y}:${this.scale.width},${this.scale.height}`;
    if (key === this.guideFocus) return;
    this.guideFocus = key;
    const at = iso(marker.x, marker.y),
      view = this.cameras.main.worldView,
      inset = Math.min(view.width, view.height) * 0.18;
    if (
      at.x < view.x + inset ||
      at.x > view.right - inset ||
      at.y < view.y + inset ||
      at.y > view.bottom - inset
    ) {
      this.cameras.main.centerOn(at.x, at.y);
      this.clampCamera();
    }
    requestAnimationFrame(() => {
      if (
        !this.down &&
        this.guideFocus === key &&
        this.model.practiceGuide === guide &&
        this.model.guideStep === step
      )
        this.keepGuideSpotClear(marker);
    });
  }
  /** Frame a new guide spot outside the DOM HUD, while leaving manual panning intact. */
  private keepGuideSpotClear(spot: { x: number; y: number; radius: number }) {
    if (this.placeGuideSpot(spot) || this.viewZoom >= this.baseZoom) return;
    // At fit-to-board zoom an edge tile may sit under the troop tray at every
    // permitted pan position. Frame that instruction at the regular battle zoom.
    this.setZoom(this.baseZoom);
    const target = iso(spot.x, spot.y);
    this.cameras.main.centerOn(target.x, target.y);
    this.clampCamera();
    this.placeGuideSpot(spot);
  }
  private placeGuideSpot(spot: { x: number; y: number; radius: number }) {
    const canvas = this.game.canvas.getBoundingClientRect();
    const blockers = Array.from(
      document.querySelectorAll(
        '.practice-guide,.battle-enemy,.raid-wallet,.battle-clock,.destruction,.battle-bottom > button,.deploy-label,.army-tray',
      ),
      (element) => element.getBoundingClientRect(),
    ).filter((rect) => rect.width && rect.height);
    const point = this.screenFor(spot.x, spot.y);
    const camera = this.cameras.main;
    const { scrollX, scrollY } = camera;
    // Allow for the ring's largest pulse and its stroke. When the whole
    // ring cannot fit, keep the center reachable using the usual margins.
    const extent = spot.radius * TILE_HEIGHT * Math.SQRT2 * 1.06 + 1.5;
    const gaps = [
      {
        x: Math.max(14, (extent * camera.zoomX) / this.scale.displayScale.x + 1),
        y: Math.max(14, (extent * camera.zoomY) / (2 * this.scale.displayScale.y) + 1),
      },
      { x: 14, y: 14 },
      { x: 6, y: 6 },
    ];
    for (const { x: padX, y: padY } of gaps) {
      const clear = (x: number, y: number) =>
        x >= canvas.left + padX &&
        x <= canvas.right - padX &&
        y >= canvas.top + padY &&
        y <= canvas.bottom - padY &&
        !blockers.some(
          (r) => x > r.left - padX && x < r.right + padX && y > r.top - padY && y < r.bottom + padY,
        );
      const tappable = ({ x, y }: { x: number; y: number }) =>
        clear(x, y) && document.elementFromPoint(x, y) === this.game.canvas;
      if (tappable(point)) return true;
      const xs = [
        point.x,
        canvas.left + padX + 1,
        canvas.right - padX - 1,
        ...blockers.flatMap((r) => [r.left - padX - 1, r.right + padX + 1]),
      ];
      const ys = [
        point.y,
        canvas.top + padY + 1,
        canvas.bottom - padY - 1,
        ...blockers.flatMap((r) => [r.top - padY - 1, r.bottom + padY + 1]),
      ];
      const candidates = xs
        .flatMap((x) => ys.map((y) => ({ x, y })))
        .filter(({ x, y }) => clear(x, y))
        .sort(
          (a, b) =>
            Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y),
        );
      for (const target of candidates) {
        camera.scrollX =
          scrollX + ((point.x - target.x) * this.scale.displayScale.x) / camera.zoomX;
        camera.scrollY =
          scrollY + ((point.y - target.y) * this.scale.displayScale.y) / camera.zoomY;
        this.clampCamera();
        if (tappable(this.screenFor(spot.x, spot.y))) return true;
      }
      camera.scrollX = scrollX;
      camera.scrollY = scrollY;
    }
    return false;
  }
  private auraPoint = { x: 0, y: 0 };
  /** The guide step whose spot the camera last brought into view. */
  private guideFocus = '';
  private researchSite?: {
    meter: Phaser.GameObjects.Image; portrait: Phaser.GameObjects.Image; time: Phaser.GameObjects.Text;
  };
  private drawLaboratoryResearch(battle: GameModel['battle']) {
    const job = this.model.state.research;
    const lab = job && !battle && !this.model.editPhotoMode ? this.model.laboratory : undefined;
    const sprite = lab && this.sprites.get(lab.id);
    const roof = lab && this.villageNativePresentation.buildingRoof(lab);
    if (!job || !lab || !sprite || roof === undefined || !this.model.visibleBuilding(lab)) {
      if (this.researchSite) {
        this.researchSite.meter.destroy();
        this.researchSite.portrait.destroy();
        this.researchSite.time.destroy();
        this.researchSite = undefined;
      }
      return;
    }
    const face = laboratoryMenu.progress;
    const meter = 'laboratory-research-progress', portrait = 'research-unit-' + job.kind;
    if (!this.deferredArt.has(meter, '/assets/hud-native/laboratory-progress.webp', {frameWidth: face.width, frameHeight: face.height})) return;
    const portraitReady = this.deferredArt.has(portrait, rosterIcon(job.kind) ?? asset(job.kind));
    const site = this.researchSite ??= {
      meter: this.add.image(0, 0, meter).setOrigin(face.origin[0] / face.width, 1).setScale(FIELD_ART_SCALE).setDepth(8949),
      portrait: this.add.image(0, 0, '__DEFAULT').setDepth(8950),
      time: this.add.text(0, 0, '', {fontFamily: HEADING_FONT, fontSize: '21px', fontStyle: 'bold',
        color: '#fff', stroke: '#21170b', strokeThickness: 4}).setOrigin(.5, 1).setDepth(8950),
    };
    const left = Math.max(0, job.end - this.model.clock);
    const progress = 1 - left / Math.max(1, this.model.researchSeconds(job.kind) * 1000);
    const frame = Math.round(Phaser.Math.Clamp(progress, 0, 1) * (face.frames - 1));
    const bottom = sprite.y + roof + (lab.upgradeEnd ? -40 : 10);
    site.meter.setPosition(sprite.x, bottom).setFrame(frame);
    site.time.setText(shieldTime(left)).setPosition(sprite.x, bottom - 19 * FIELD_ART_SCALE);
    site.portrait.setVisible(portraitReady);
    if (portraitReady) site.portrait.setTexture(portrait).setDisplaySize(26 * FIELD_ART_SCALE, 26 * FIELD_ART_SCALE)
      .setPosition(sprite.x + (15 - face.origin[0]) * FIELD_ART_SCALE, bottom - 15 * FIELD_ART_SCALE);
  }
  /** Health and upgrade bars, skeleton coffins, and frozen or rooted footprints. */
  private drawBuildingDetail(battle: GameModel['battle'], reduced: boolean) {
    this.detail.clear();
    if (this.model.state.research || this.researchSite) this.drawLaboratoryResearch(battle);
    // The source particles start before the first pulse and outlive the open route.
    const jumpPassages =
      battle?.nativeRoster && !battle.finished && battle.nativeSpellArt?.includes('Jump')
        ? jumpWalls(battle)
        : undefined;
    for (const v of this.model.buildings) {
      const shown = this.model.visibleBuilding(v);
      if (v.kind === 'skeletontrap') this.sprites.get(v.id)?.setVisible(shown);
      if (v.hp <= 0 || !shown) continue;
      const im = this.sprites.get(v.id);
      if (!im) continue;
      if (jumpPassages?.has(v.id))
        this.diamond(this.detail, v.x, v.y, 1, NATIVE_SPELL_COLOR.Jump, 0.18);
      if (v.kind === 'skeletontrap') {
        const state = battle?.traps[v.id];
        if (im.texture.key === skeletonTrapArt(v.level).texture)
          im.setFrame(
            skeletonTrapFrame(
              v.level,
              v.skeletonMode ?? 'ground',
              state,
              battle?.elapsed ?? 0,
              reduced,
            ),
          );
        im.setCrop();
        // Same construction / spent fades `sync` applies to every building.
        const alpha = state?.resolved ? 0.35 : v.constructing ? 0.58 : 1;
        if (im.alpha !== alpha) im.setAlpha(alpha);
      }
      const needsBar = !!v.upgradeEnd || (!!battle && v.hp < v.maxHp);
      if (!needsBar) continue;
      // Bounds need the full pose (Archer Towers especially); only bars pay for them.
      const nativeBounds = this.nativeBuildingBounds(v);
      if (v.upgradeEnd) {
        const start = v.upgradeStart ?? v.upgradeEnd - 15000,
          duration = Math.max(1, v.upgradeEnd - start),
          progress = (this.model.clock - start) / duration,
          barY = nativeBounds
            ? im.y + nativeBounds[1] - 6
            : im.y -
              im.displayHeight *
                (['camp', 'xbow', 'darkstorage'].includes(v.kind) ? im.originY : 0.87);
        const openingCannon = v.kind === 'cannon' && this.model.openingTask === 'finish';
        const hallJob = !battle && this.model.state.tutorial && v.kind === 'townhall';
        const fieldJob = !battle && !openingCannon && (hasFieldCommands(v.kind) || hallJob);
        const roof = fieldJob ? this.villageNativePresentation.buildingRoof(v) : undefined;
        const meterY = roof === undefined ? barY : im.y + roof + (hallJob ? 10 : -5);
        if (fieldJob && !this.model.editPhotoMode) {
          let site = this.buildingSites.get(v.id);
          if (!site) {
            site = { meter: this.add.image(0, 0, 'producer-job-progress').setOrigin(.5, 1).setDepth(8949),
              builder: this.makeWorkingBuilder() };
            this.buildingSites.set(v.id, site);
            if (hallJob) site.meter.setScale(FIELD_ART_SCALE);
          }
          this.poseWorkingBuilder(site.builder, v, im.x + 31, im.y + 24, im.y + 25);
          const frame = Math.round(Phaser.Math.Clamp(progress, 0, 1) * (resourceJobs.faces.progress.frames - 1));
          site.meter.setFrame(frame).setPosition(im.x, meterY);
        } else if (!fieldJob) this.bar(im.x, barY, openingCannon ? 105 : 56, progress, openingCannon ? 0x9eea36 : 0x46d8ff);
        if (!battle && !this.model.editPhotoMode) {
          const left = Math.max(0, Math.ceil((v.upgradeEnd - this.model.clock) / 1000));
          this.syncUpgradeTimer(v.id, im.x, fieldJob ? meterY - (hallJob ? 17 : 12) : barY - 12, fieldJob ? shieldTime(left * 1000) : formatTime(left), fieldJob, hallJob);
          if (!fieldJob && !reduced && this.detailLevel === 0) {
            // Subtle warm wooden-gold builder hammer sparks pulsing over active build sites.
            const phase = (((performance.now() * 0.0024 + v.id * 0.37) % 1) + 1) % 1;
            const sparkAlpha = Math.sin(phase * Math.PI) * 0.85;
            if (sparkAlpha > 0.08) {
              const drift = phase * 14;
              const sx = im.x + Math.sin(v.id * 2.1 + phase * 3.1) * 10;
              const sy = barY + 14 - drift;
              this.detail.fillStyle(0xffe788, sparkAlpha);
              this.detail.fillCircle(sx, sy, 2.4 * (1 - phase * 0.45));
              this.detail.fillStyle(0xfff7d4, sparkAlpha * 0.8);
              this.detail.fillCircle(sx - 5 + phase * 8, sy + 4, 1.7 * (1 - phase * 0.4));
            }
          }
        }
        if (!nativeBounds && !(usesHomeFieldFrame(v.kind) && roof !== undefined)) {
          const s = BUILDINGS[v.kind].size;
          this.diamond(this.detail, v.x, v.y, s, 0xe8b54f, 0.12);
          const p = iso(v.x, v.y);
          this.detail.lineStyle(3, 0x6f4318, 0.9);
          this.detail.lineBetween(p.x - 13, p.y - 8, p.x - 13, p.y - 58);
          this.detail.lineStyle(2.5, 0xf2c864, 0.95);
          this.detail.lineBetween(p.x - 12, p.y - 10, p.x - 12, p.y - 60);
          this.detail.lineBetween(p.x - 12, p.y - 50, p.x + 22, p.y - 65);
        }
      } else {
        const ratio = v.hp / v.maxHp;
        const hpColor = ratio >= 0.55 ? 0x6ce03b : ratio >= 0.25 ? 0xf5b82e : 0xea4e3d;
        this.bar(
          im.x,
          nativeBounds
            ? im.y + nativeBounds[1] - 6
            : im.y -
                im.displayHeight *
                  (['camp', 'xbow', 'darkstorage'].includes(v.kind) || isGoblinBuilding(v.npc)
                    ? im.originY
                    : 0.88),
          44,
          ratio,
          hpColor,
        );
      }
    }
    this.pruneUpgradeTimers(battle);
    this.drawCombatLootPopups(battle, reduced);
    if (battle?.buildingEffects && !battle.finished)
      for (const v of this.model.buildings) {
        const e = battle.buildingEffects[v.id];
        if (!e || v.hp <= 0) continue;
        const frozen = (e.frozenUntil ?? 0) > battle.elapsed;
        const rooted =
          (e.overgrownUntil ?? 0) >
            battle.elapsed + (battle.nativeOvergrowthPresentation ? 1e-9 : 0) &&
          !this.overgrowthPresentation.covers(v.id);
        if (!frozen && !rooted) continue;
        const size = BUILDINGS[v.kind].size;
        const pts = this.diamondPoints;
        isoInto(pts[0], v.x, v.y);
        isoInto(pts[1], v.x + size, v.y);
        isoInto(pts[2], v.x + size, v.y + size);
        isoInto(pts[3], v.x, v.y + size);
        this.detail.fillStyle(rooted ? 0x3f9f45 : 0xa8e6ff, rooted ? 0.35 : 0.3);
        this.detail.fillPoints(pts, true);
        this.detail.lineStyle(2, rooted ? 0x2f7a33 : 0xe6f8ff, 0.9);
        this.detail.strokePoints(pts, true);
      }
  }
  private gustPoints = Array.from({ length: 21 }, () => new Phaser.Math.Vector2());
  private drawGusts(battle: GameModel['battle'], reduced: boolean) {
    if (!battle || battle.finished) return;
    const points = this.gustPoints;
    for (const gust of battle.gusts ?? []) {
      if (reduced) {
        // Mark the shot direction without moving the indicator with the gust.
        const { x, y, directionX: dx, directionY: dy } = gust;
        const tail = isoInto(points[0], x + dx * 1.2, y + dy * 1.2);
        const tip = isoInto(points[1], x + dx * 3, y + dy * 3);
        const left = isoInto(points[2], x + dx * 2.3 - dy * 0.45, y + dy * 2.3 + dx * 0.45);
        const right = isoInto(points[3], x + dx * 2.3 + dy * 0.45, y + dy * 2.3 - dx * 0.45);
        this.detail.lineStyle(3, 0xe4fbff, 0.85);
        this.detail.lineBetween(tail.x, tail.y - AIR_LIFT, tip.x, tip.y - AIR_LIFT);
        this.detail.lineBetween(left.x, left.y - AIR_LIFT, tip.x, tip.y - AIR_LIFT);
        this.detail.lineBetween(right.x, right.y - AIR_LIFT, tip.x, tip.y - AIR_LIFT);
        continue;
      }
      const half = Math.min(
        SWEEPER.waveCone / 2,
        Math.asin(Math.min(1, SWEEPER.halfWidth / gust.radius)),
      );
      const alpha = 0.9 * Math.min(1, (SWEEPER.range - gust.radius) / 2);
      const baseAngle = Math.atan2(gust.directionY, gust.directionX);
      for (let trail = 0; trail < 3; trail++) {
        const radius = Math.max(1, gust.radius - trail * 0.24);
        for (let i = 0; i < 21; i++) {
          const a = baseAngle + half * (i / 10 - 1);
          isoInto(points[i], gust.x + Math.cos(a) * radius, gust.y + Math.sin(a) * radius).y -=
            AIR_LIFT;
        }
        this.detail.lineStyle(
          trail ? 2 : 4,
          trail ? 0x91dbe9 : 0xe4fbff,
          alpha * (1 - trail * 0.25),
        );
        this.detail.strokePoints(points, false);
      }
    }
  }
  /** Arming trap rings; Santa and Pumpkin traps advance their sprite frames here. */
  private drawTraps(battle: GameModel['battle'], reduced: boolean) {
    const dots = this.detailMarks;
    dots.begin();
    if (battle && !battle.finished) {
      const dot = this.dotShape();
      const p = this.auraPoint;
      for (const trap of battle.buildings) {
        const state = battle.traps[trap.id];
        // The cheap state lookup gates the stats derivation (most buildings are not traps).
        if (!state) continue;
        const def = battleTrapStats(trap);
        if (!def) continue;
        // Late campaign traps draw their own trigger and effect states.
        if (trap.npc === 'shrink-trap' || isLateBuilding(trap)) continue;
        if (trap.npc === 'santa-trap') {
          this.sprites
            .get(trap.id)
            ?.setFrame(santaTrapFrame(state, battle.elapsed, reduced))
            .setAlpha(1);
          continue;
        }
        if (trap.npc === 'pumpkin-bomb') {
          const im = this.sprites.get(trap.id);
          if (im?.texture.key === PUMPKIN_ART.texture)
            im.setFrame(pumpkinFrame(state, battle.elapsed, reduced));
          continue;
        }
        if (trap.kind === 'seekingairmine') continue;
        if (state.resolved || trap.kind === 'skeletontrap') continue;
        isoInto(p, state.x, state.y);
        const progress = Math.min(
          1,
          (battle.elapsed - state.activatedAt) / Math.max(0.01, def.delay),
        );
        const lift = def.targets === 'air' ? AIR_LIFT * progress : 0;
        this.detail.lineStyle(2, def.targets === 'air' ? 0xff746c : 0xffd175, 0.9);
        this.detail.strokeEllipse(p.x, p.y - lift, 20, 10);
        dots.put(dot, p.x, p.y - lift - 5, (3 + progress * 3) / DOT_RADIUS, undefined, 0xffdc85, 1);
      }
    }
    dots.end();
  }
  /** Units, their shadows, markers and bars; defenders; native troop and hero models. */
  private drawUnits() {
    const battle = this.model.battle;
    const reduced = this.model.reducedMotion;
    this.unitMarks.begin();
    this.unitBars.clear();
    this.fallbackMarks.length = 0;
    this.visibleBalloons.length = 0;
    if (battle) this.drawBattleUnits(battle, reduced);
    this.troopNativePresentation.render(
      battle,
      reduced,
      this.project,
      AIR_LIFT,
      this.unitSprites,
      battle ? this.buildingMap(battle.buildings) : undefined,
      this.projectInto,
      this.detailLevel,
      this.model.replay?.paused,
    );
    // The walk sheet needs a ground mark only until the source art takes over this frame.
    for (const u of this.visibleBalloons) {
      const im = this.unitSprites.get(u.id)!;
      this.interpolation.projectInto(this.unitPoint, u.x, u.y);
      const { x, y } = this.unitPoint;
      if (!this.troopNativePresentation.hasView(u.id)) {
        const s = im.getData('shrinkScale');
        this.unitMarks.put(this.ellipseShape(), x, y, 26 * s / 64, 13 * s / 32, 0x1f2a16, 0.28);
      }
      if (u.hp < u.maxHp) {
        const life = phoenixLifeFraction(u, battle!.elapsed);
        const top = this.troopNativePresentation.balloonTop(u.id);
        this.bar(x, top === undefined ? y - AIR_LIFT - im.displayHeight : top - 10, 22,
          life ?? u.hp / u.maxHp, life === undefined ? 0x8dea68 : 0xfff2bf, this.unitBars);
      }
    }
    this.drawDefenders();
    this.heroNativePresentation.render(
      battle,
      reduced,
      this.project,
      AIR_LIFT,
      this.unitSprites,
      this.defenderSprites,
    );
    this.infernoPresentation.renderTroops(battle, reduced, this.project, AIR_LIFT, (id, locator) =>
      this.troopNativePresentation.attachment(id, locator),
    );
    // Troops without a walk sheet (and pets) have an invisible fallback sprite. The marker
    // stands in only while no native model draws them; it used to cover every real model.
    const marks = this.fallbackMarks;
    if (marks.length) {
      const ellipse = this.ellipseShape(),
        dot = this.dotShape();
      for (let i = 0; i < marks.length; i += 4) {
        if (this.nativelyDrawn(marks[i])) continue;
        const x = marks[i + 1],
          y = marks[i + 2],
          s = marks[i + 3];
        this.unitMarks.put(ellipse, x, y, (22 * s) / 64, (11 * s) / 32, 0x1f2a16, 0.32);
        this.unitMarks.put(dot, x, y - 10, (4 * s) / DOT_RADIUS, undefined, 0xf3e9d2, 0.9);
      }
    }
    this.unitMarks.end();
  }
  /** Flat [id, x, y, scale] entries for fallback units drawn this frame. */
  private fallbackMarks: number[] = [];
  private visibleBalloons: Battle['units'] = [];
  /** Whether a native troop mesh or baked hero/pet sprite drew this unit this frame. */
  private nativelyDrawn(id: number) {
    return this.troopNativePresentation.drewUnit(id) || this.heroNativePresentation.drewUnit(id);
  }
  private unitPoint = { x: 0, y: 0 };
  /** Units by id, shared with the native presentations and rebuilt once per sim step. */
  private unitMap(battle: NonNullable<GameModel['battle']>) {
    return unitIndex(battle);
  }
  private drawBattleUnits(battle: NonNullable<GameModel['battle']>, reduced: boolean) {
    const buildingById = this.buildingMap(battle.buildings);
    const defenderById = defenderIndex(battle);
    const unitById = this.unitMap(battle);
    const worldView = this.cameras.main.worldView;
    const cullMargin = 80;
    const marks = this.unitMarks;
    const shadow = this.ellipseShape();
    const p = this.unitPoint;
    for (const u of battle.units) {
      // Recalled units leave the battle at once; drop their sprite here instead
      // of waiting for a mode change, or a frozen frame is left behind.
      // (The mesh presentations skip/prune them in their own passes below.)
      if (u.native?.recalled || u.native?.phoenixWaiting) {
        const recalled = this.unitSprites.get(u.id);
        if (recalled) {
          recalled.destroy();
          this.unitSprites.delete(u.id);
        }
        continue;
      }
      const art = troopArt(u.kind);
      const phoenixLife = phoenixLifeFraction(u, battle.elapsed);
      const flying = !!TROOPS[u.kind].flying;
      this.interpolation.projectInto(p, u.x, u.y);
      let im = this.unitSprites.get(u.id);
      if (!im) {
        const d = TROOPS[u.kind];
        const walkKey = `${u.kind}-walk`;
        const hasWalk = !!u.hero || this.walkSheet(u.kind);
        // Legacy battles animate the procedural King; native heroes fall back to their own
        // roster portrait until (and unless) the baked atlas arrives.
        const legacyKing = !!u.hero && !!battle.hero;
        // A hero portrait the boot did not load starts loading; the invisible stand-in holds
        // its place meanwhile (see heroPortrait below).
        const portrait =
          u.hero && !legacyKing && this.deferredArt.has(heroKey(u.hero), heroPortraitImage(u.hero));
        const texKey = legacyKing
          ? kingTexture('front-left')
          : u.hero
            ? portrait
              ? heroKey(u.hero)
              : 'troop-fallback'
            : hasWalk
              ? walkKey
              : 'troop-fallback';
        const frame = legacyKing || (!u.hero && hasWalk) ? 0 : undefined;
        im = this.add
          .image(0, 0, texKey, frame)
          .setOrigin(0.5, u.hero ? KING_ART.baseline / KING_ART.cell : 122 / 128);
        if (u.hero) im.setDisplaySize(KING_ART.width, KING_ART.width);
        else im.setDisplaySize(d.width * art.displayScale, d.width * art.displayScale);
        im.setData('isFallback', !hasWalk && !u.hero);
        im.setData('nativeTroop', u.id);
        this.unitSprites.set(u.id, im);
        im.setPosition(p.x, p.y - (flying ? AIR_LIFT : 0));
      }
      // Viewport cull: skip off-screen units entirely (mesh layer culls itself).
      // Cull against sprite extents, not the feet: flyers ride AIR_LIFT above
      // their position, and tall sprites otherwise pop at the bottom edge.
      {
        const marginX = cullMargin + im.displayWidth / 2;
        const marginY = cullMargin + (u.kind === 'balloon'
          ? 170 * FIELD_ART_SCALE
          : im.displayHeight / 2 + (flying ? AIR_LIFT : 0));
        if (
          Math.abs(p.x - worldView.centerX) > worldView.width / 2 + marginX ||
          Math.abs(p.y - worldView.centerY) > worldView.height / 2 + marginY
        ) {
          if (im.visible) im.setVisible(false);
          continue;
        }
        // A culled sprite stays hidden until restored: the mesh layer hides it
        // again below whenever it draws a mesh, so this cannot over-show.
        if (!im.visible) im.setVisible(true);
      }
      const statusTime = u.hp <= 0 ? (u.defeatedAt ?? battle.elapsed) : battle.elapsed;
      // Local visual half-scale; health, collision space and projectile speed are unchanged.
      const shrinkScale = isShrunk(u, statusTime) ? 0.5 : 1;
      const bodyScale = shrinkScale * heroGrowthScale(battle, u);
      const width = (u.hero ? KING_ART.width : TROOPS[u.kind].width * art.displayScale) * bodyScale;
      if (im.displayWidth !== width || im.displayHeight !== width) im.setDisplaySize(width, width);
      if (im.getData('shrinkScale') !== shrinkScale) im.setData('shrinkScale', shrinkScale);
      if (u.hp > 0) {
        if (u.kind === 'balloon') this.visibleBalloons.push(u);
        else if (flying || (u.springUntil ?? 0) > battle.elapsed)
          marks.put(shadow, p.x, p.y, (26 * shrinkScale) / 64, (13 * shrinkScale) / 32, 0x1f2a16, 0.28);
      }
      // A native view stands in for this unit and hides its sprite every frame: only the
      // shadow, the health bar (which the sprite pass owns) and the sprite's status tint
      // (read as the unit's status by tools and specs) are kept up while it lasts.
      if (!u.hero && u.hp > 0 && this.troopNativePresentation.hasView(u.id)) {
        const status = unitStatusTint(u, battle);
        const tint = status?.color ?? 0xffffff;
        if (im.tintTopLeft !== tint || im.tintTopRight !== tint) {
          if (tint === 0xffffff) im.clearTint();
          else im.setTint(tint);
        }
        const tintMode = (status?.mode ?? Phaser.TintModes.MULTIPLY) as Phaser.TintModes;
        if (im.tintMode !== tintMode) im.setTintMode(tintMode);
        const sprung = (u.springUntil ?? 0) > battle.elapsed;
        const lift = flying
          ? AIR_LIFT
          : sprung && !reduced
            ? Math.sin(
                (1 -
                  Math.min(SPRING_AIRTIME, Math.max(0, (u.springUntil ?? 0) - battle.elapsed)) /
                    SPRING_AIRTIME) *
                  Math.PI,
              ) * 45
            : 0;
        if (u.kind !== 'balloon' && u.hp < u.maxHp)
          this.bar(
            p.x,
            p.y - lift - width,
            22,
            phoenixLife ?? u.hp / u.maxHp,
            phoenixLife === undefined ? 0x8dea68 : 0xfff2bf,
            this.unitBars,
          );
        continue;
      }
      const defenderTarget =
        u.defenderTarget !== undefined ? defenderById.get(u.defenderTarget) : undefined;
      const liveDefender = defenderTarget && defenderTarget.hp > 0 ? defenderTarget : undefined;
      const wallTarget = buildingById.get(u.native?.wallTarget ?? -1);
      const target = TROOPS[u.kind].healer
        ? unitById.get(u.healTarget ?? -1)
        : (wallTarget ?? liveDefender ?? buildingById.get(u.target ?? -1));
      // Fallback sprites are invisible by design; a ground marker stands in (after the
      // native pass, only if no mesh drew the unit).
      // A walk sheet that arrived after the unit was made replaces its stand-in.
      if (!u.hero && im.getData('isFallback') && this.walkSheet(u.kind))
        im.setTexture(`${u.kind}-walk`, 0)
          .setDisplaySize(width, width)
          .setData('isFallback', false);
      if (
        u.kind === 'giantgiant' &&
        im.getData('isFallback') &&
        this.deferredArt.has(
          'giant-giant-portrait',
          '/assets/catalog-native/roster/troop-giant-giant.png',
        )
      )
        im.setTexture('giant-giant-portrait')
          .setDisplaySize(width, width)
          .setData('isFallback', false);
      const isFallback = !!im.getData('isFallback');
      if (u.hero && !battle.hero && im.texture.key === 'troop-fallback') {
        if (this.deferredArt.has(heroKey(u.hero), heroPortraitImage(u.hero)))
          im.setTexture(heroKey(u.hero)).setDisplaySize(width, width);
      }
      if (u.hero && battle.hero) {
        const king = kingPose(
          u,
          target,
          statusTime - (u.shrink?.timeLost ?? 0) - lateUnitTimeLost(u, statusTime),
          heroStats(battle.hero.level, battle.hero.townhall).rate,
          reduced,
          im.getData('kingDirection'),
        );
        im.setTexture(kingTexture(king.direction), king.frame)
          .setFlipX(false)
          .setData('kingDirection', king.direction)
          .setData('facing', king.facing);
      }
      if (u.hp <= 0) {
        const at = u.defeatedAt ?? im.getData('defeatedAt') ?? battle.elapsed;
        const fadeAt = u.defeatedAt === undefined ? at : heroKnockoutFadeAt(battle, u);
        const gauntletKnockout = fadeAt > at + 1e-9;
        const pose = defeatPose(
          gauntletKnockout
            ? Math.max(0, battle.elapsed - fadeAt)
            : battle.finished
              ? Infinity
              : battle.elapsed - at,
          u.ejected ? 'spring' : flying ? 'air' : 'ground',
          im.getData('facing') ?? -1,
          reduced,
          AIR_LIFT,
        );
        if (gauntletKnockout) {
          pose.angle = (im.getData('facing') ?? -1) < 0 ? -70 : 70;
          const fadeAge = Math.max(0, battle.elapsed - fadeAt);
          pose.visible = fadeAge < 1.5;
          pose.alpha = Math.max(0, 1 - fadeAge / 1.5);
        }
        // One-time death styling; the animated fade values below are guarded so
        // a settled corpse writes nothing (any depth write re-sorts Phaser's
        // whole display list).
        const freshCorpse = !im.getData('dying');
        if (freshCorpse) {
          im.setData('dying', true).setData('defeatedAt', at);
          im.setTint(u.ejected ? 0xffe9ae : 0xa09482).setTintMode(Phaser.TintModes.MULTIPLY);
        }
        const corpseX = p.x + pose.x,
          corpseY = p.y - (flying ? AIR_LIFT : 0) + pose.y,
          corpseDepth = unitDepth(p.y, u.id, flying || !!u.ejected, 1);
        if (im.x !== corpseX || im.y !== corpseY) im.setPosition(corpseX, corpseY);
        if (im.depth !== corpseDepth) im.setDepth(corpseDepth);
        if (im.angle !== pose.angle) im.setAngle(pose.angle);
        if (im.alpha !== pose.alpha) im.setAlpha(pose.alpha);
        if (im.visible !== pose.visible) im.setVisible(pose.visible);
        continue;
      }
      const sprung = (u.springUntil ?? 0) > battle.elapsed;
      const springProgress =
        1 -
        Math.min(SPRING_AIRTIME, Math.max(0, (u.springUntil ?? 0) - battle.elapsed)) /
          SPRING_AIRTIME;
      const springLift = sprung && !reduced ? Math.sin(springProgress * Math.PI) * 45 : 0;
      const pose = unitPose(u, target, im.getData('facing') ?? -1);
      if (!u.hero) {
        if (im.getData('facing') !== pose.facing) im.setData('facing', pose.facing);
        if (im.flipX !== pose.flipX) im.setFlipX(pose.flipX);
      }
      // Presentation shares battle time, so pause, playback speed and seeking agree.
      // Frozen late campaign attackers hold their current frame and hover phase.
      const animationTime =
        (battle.elapsed - (u.shrink?.timeLost ?? 0) - lateUnitTimeLost(u, battle.elapsed)) * 1000;
      // Guard every frame selection with a texture lookup: a miss would
      // otherwise draw the entire baked atlas page / portrait card.
      if (!u.hero && !isFallback && im.texture.frameTotal > 2) {
        const frame = String(
          sprung || (!pose.moving && !flying) || reduced
            ? art.idleFrame
            : Math.floor(animationTime / art.frameMs + u.id) % 4,
        );
        if (im.frame.name !== frame && im.texture.has(frame)) im.setFrame(frame);
      }
      // Shared status tint order with the native meshes (unit-status-tint.ts).
      const status = unitStatusTint(u, battle);
      const tint = status?.color ?? 0xffffff;
      if (im.tintTopLeft !== tint || im.tintTopRight !== tint) {
        if (tint === 0xffffff) im.clearTint();
        else im.setTint(tint);
      }
      // Frozen late campaign attackers brighten toward ice (SCREEN); other tints multiply.
      const tintMode = (status?.mode ?? Phaser.TintModes.MULTIPLY) as Phaser.TintModes;
      if (im.tintMode !== tintMode) im.setTintMode(tintMode);
      // The death fade above takes alpha to zero; a revived unit must restore
      // it here (the cull above already restores visibility).
      if (im.getData('dying')) im.setData('dying', false);
      const alpha = (u.native?.effects?.invisibleUntil ?? 0) > battle.elapsed ? 0.35 : 1;
      if (im.alpha !== alpha) im.setAlpha(alpha);
      const motion =
        sprung || u.hero || reduced
          ? 0
          : flying
            ? Math.sin(animationTime / 600 + u.id) * 2.2
            : pose.moving
              ? Math.sin(animationTime / 80 + u.id) * art.bob
              : 0;
      const lift = flying ? AIR_LIFT : springLift;
      // Air troops draw above every rooftop, with a shadow left on the ground.
      // Guard depth writes: Phaser queues a full display-list sort on any assignment.
      const wantDepth = unitDepth(p.y, u.id, flying || sprung, 1);
      if (im.depth !== wantDepth) im.setDepth(wantDepth);
      if (im.getData('springLift') !== springLift) im.setData('springLift', springLift);
      if (isFallback) this.fallbackMarks.push(u.id, p.x, p.y, shrinkScale);
      const rate =
        u.hero && battle.hero
          ? heroStats(battle.hero.level, battle.hero.townhall).rate
          : TROOPS[u.kind].rate;
      const phase = 1 - Math.max(0, u.cooldown) / rate;
      const impulse =
        !u.hero && u.attacking && phase < 0.28 && !reduced ? Math.sin((phase / 0.28) * Math.PI) : 0;
      const facing = pose.facing;
      const x = p.x + facing * impulse * 4,
        y = p.y + motion - lift;
      if (im.x !== x || im.y !== y) im.setPosition(x, y);
      const angle = flying ? impulse * 4 : facing * impulse * 9;
      if (im.angle !== angle) im.setAngle(angle);
      if (u.kind !== 'balloon' && u.hp < u.maxHp)
        this.bar(
          p.x,
          p.y - lift - (u.hero ? KING_ART.healthHeight * bodyScale : im.displayHeight),
          22,
          phoenixLife ?? u.hp / u.maxHp,
          phoenixLife === undefined ? 0x8dea68 : 0xfff2bf,
          this.unitBars,
        );
    }
    // Units that left the battle (recall removes them outright) must not leave a frozen sprite.
    if (this.unitSprites.size > unitById.size)
      for (const [id, im] of this.unitSprites)
        if (!unitById.has(id)) {
          im.destroy();
          this.unitSprites.delete(id);
        }
  }
  private drawDefenders() {
    const markers = this.defenderMarkers.clear();
    const dots = this.defenderDots;
    dots.begin();
    const battle = this.model.battle,
      reduced = this.model.reducedMotion;
    this.garrisonPresentation.render(battle, reduced, this.project, AIR_LIFT);
    const defenders = battle?.defenders ?? [];
    if (!battle || (!defenders.length && !this.defenderSprites.size)) {
      dots.end();
      return;
    }
    const units = this.unitMap(battle);
    const live = this.defenderIds;
    live.clear();
    for (const d of defenders) live.add(d.id);
    for (const [id, sprite] of this.defenderSprites)
      if (!live.has(id)) {
        sprite.destroy();
        this.defenderSprites.delete(id);
      }
    // Wall tiles for the skeleton jump check, only built when a skeleton walks.
    let wallTiles: Set<number> | undefined;
    const shadow = this.ellipseShape(),
      dot = this.dotShape();
    const p = this.unitPoint;
    for (const d of defenders) {
      if (isGarrisonDefender(d)) {
        if (battle.elapsed >= d.spawnedAt && d.hp > 0) {
          this.interpolation.projectInto(p, d.x, d.y);
          // Garrison families: source-graph bar height; air lift only for flying troops.
          const stats = garrisonStats(d.kind, d.level);
          this.bar(
            p.x,
            p.y - (d.kind === 'balloon'
              ? characterBarHeight(stats.animation, FIELD_ART_SCALE)
              : (stats.flying ? AIR_LIFT : 0) + characterBarHeight(stats.animation)),
            28,
            d.hp / d.maxHp,
            0xea654d,
            markers,
          );
        }
        continue;
      }
      const flying = d.mode === 'air',
        width = flying ? 68 : 40,
        stats = skeletonStats(d.mode, d.kind === 'skeleton' ? d.spawnLevel : undefined);
      this.interpolation.projectInto(p, d.x, d.y);
      let sprite = this.defenderSprites.get(d.id);
      if (!sprite) {
        sprite = this.add
          .image(0, 0, `skeleton-${d.mode}`, 0)
          .setOrigin(0.5, 0.875)
          .setDisplaySize(width, width)
          .setData('defender', d.id);
        this.defenderSprites.set(d.id, sprite);
      }
      const candidate = d.target == null ? undefined : units.get(d.target);
      const target = candidate && candidate.hp > 0 ? candidate : undefined,
        waypoint = d.path[0];
      const heading = d.avoidingPoison
        ? waypoint
        : d.attacking || flying
          ? target
          : (waypoint ?? target);
      const dx = heading ? heading.x - d.x - (heading.y - d.y) : 0,
        facing = Math.abs(dx) > 0.03 ? Math.sign(dx) : (sprite.getData('facing') ?? -1);
      // Guarded writes: any depth write re-sorts the whole display list, so a
      // settled skeleton must cost nothing.
      if ((sprite.getData('facing') ?? -1) !== facing)
        sprite.setData('facing', facing).setFlipX(facing > 0);
      if (sprite.angle !== 0) sprite.setAngle(0);
      const alpha = defenderOpacity(battle, d);
      if (sprite.alpha !== alpha) sprite.setAlpha(alpha);
      if (!sprite.visible) sprite.setVisible(true);
      const defenderDepth = unitDepth(p.y, d.id, flying, 1.1);
      if (sprite.depth !== defenderDepth) sprite.setDepth(defenderDepth);
      const status = defenderStatusTint(d, battle.elapsed);
      if (status) {
        if (sprite.tintTopLeft !== status.color) sprite.setTint(status.color);
        if (sprite.tintMode !== status.mode) sprite.setTintMode(status.mode);
      } else if (sprite.tintTopLeft !== 0xffffff) sprite.clearTint();
      if (d.hp <= 0) {
        const pose = defeatPose(
          battle.finished ? Infinity : battle.elapsed - (d.defeatedAt ?? battle.elapsed),
          flying ? 'air' : 'ground',
          facing,
          reduced,
          AIR_LIFT,
        );
        const x = p.x + pose.x,
          y = p.y - (flying ? AIR_LIFT : 0) + pose.y;
        if (sprite.x !== x || sprite.y !== y) sprite.setPosition(x, y);
        if (sprite.angle !== pose.angle) sprite.setAngle(pose.angle);
        if (sprite.alpha !== pose.alpha) sprite.setAlpha(pose.alpha);
        if (sprite.visible !== pose.visible) sprite.setVisible(pose.visible);
        if (sprite.tintTopLeft !== 0xa09482) sprite.setTint(0xa09482);
        continue;
      }
      const moving = !!target && !d.attacking && battle.elapsed >= d.spawnedAt + 0.5;
      const phase = stats.rate - d.cooldown;
      const frame =
        reduced || battle.finished
          ? 1
          : d.attacking && phase < 0.15
            ? 5
            : d.attacking && d.cooldown < 0.14
              ? 4
              : moving
                ? Math.floor(battle.elapsed / 0.11 + Math.abs(d.id)) % 4
                : 1;
      if (!flying && !wallTiles) {
        wallTiles = new Set<number>();
        for (const v of battle.buildings)
          if (v.kind === 'wall' && v.hp > 0) wallTiles.add(v.x * 4096 + v.y);
      }
      const jumping = !flying && wallTiles!.has(Math.floor(d.x) * 4096 + Math.floor(d.y));
      const lift = flying ? AIR_LIFT : jumping && !reduced ? 9 : 0;
      if (Number(sprite.frame.name) !== frame && sprite.texture.has(String(frame)))
        sprite.setFrame(frame);
      if (sprite.x !== p.x || sprite.y !== p.y - lift) sprite.setPosition(p.x, p.y - lift);
      if (flying) this.unitMarks.put(shadow, p.x, p.y, 16 / 64, 8 / 32, 0x1f2a16, 0.25);
      this.bar(p.x, p.y - lift - width * 0.9, 22, d.hp / d.maxHp, 0xea654d, markers);
      const sy = p.y - lift - width * 0.9;
      // Skull badge: baked dots instead of three triangulated circles per skeleton.
      dots.put(dot, p.x - 17, sy - 1, 3 / DOT_RADIUS, undefined, 0xfff0d0, 1);
      markers.fillStyle(0xfff0d0).fillRect(p.x - 19, sy + 1, 4, 3);
      dots.put(dot, p.x - 18, sy - 1, 0.7 / DOT_RADIUS, undefined, 0x594739, 1);
      dots.put(dot, p.x - 16, sy - 1, 0.7 / DOT_RADIUS, undefined, 0x594739, 1);
    }
    dots.end();
  }
  private defenderIds = new Set<number>();
  /** White filled ellipse, 64 x 32 world pixels, anchored at its center; tint and scale per use. */
  private ellipseShape() {
    return this.shapes.shape('ellipse', -32, -16, 64, 32, (g) =>
      g.fillStyle(0xffffff, 1).fillEllipse(0, 0, 64, 32, 48),
    );
  }
  /** White filled circle of radius `DOT_RADIUS`, anchored at its center. */
  private dotShape() {
    return this.shapes.shape('dot', -DOT_RADIUS, -DOT_RADIUS, DOT_RADIUS * 2, DOT_RADIUS * 2, (g) =>
      g.fillStyle(0xffffff, 1).fillCircle(0, 0, DOT_RADIUS),
    );
  }
  bar(x: number, y: number, w: number, p: number, color: number, graphics = this.detail) {
    // Plain rects: rounded rects expand to arcs + earcut triangulation every frame.
    const fw = Math.max(0, w * Math.max(0, Math.min(1, p)));
    // Soft Clash drop shadow + dark bevel rim.
    graphics.fillStyle(0x000000, 0.45);
    graphics.fillRect(x - w / 2 - 2, y - 1, w + 4, 10);
    graphics.fillStyle(0x141710, 0.94);
    graphics.fillRect(x - w / 2 - 2, y - 2, w + 4, 9);
    graphics.fillStyle(0x2d2b22, 0.96);
    graphics.fillRect(x - w / 2, y, w, 5);
    if (fw > 0) {
      graphics.fillStyle(color, 1);
      graphics.fillRect(x - w / 2, y, fw, 5);
      // Top glossy bevel highlight + bottom inner shade.
      graphics.fillStyle(0xffffff, 0.42);
      graphics.fillRect(x - w / 2, y, fw, 1.5);
      graphics.fillStyle(0x000000, 0.22);
      graphics.fillRect(x - w / 2, y + 3.5, fw, 1.5);
    }
  }
  private animateEffect(config: EffectTween) {
    if (this.model.reducedMotion) {
      // Phaser treats present-but-undefined properties as tween definitions.
      const { x, y, scale, scaleX, scaleY, ...stationary } = config;
      config = { ...stationary, delay: 0 };
    }
    if (this.model.battle)
      this.effectTimeline.add(config, this.effectClock(this.model.battle, false));
    else this.tweens.add(config);
  }
  effect(fx: FX) {
    if (!this.ready) return;
    this.recordOpeningDeployment(fx);
    if (this.pendingFxBattle !== this.model.battle) {
      this.pendingFx.length = 0;
      this.pendingFxBattle = this.model.battle;
    }
    // Queued and drained once per frame: hundreds of combat events share one
    // building lookup instead of scanning per event inside the sim tick.
    if (this.pendingFx.length < 4000) this.pendingFx.push(fx);
    // At home, events come one at a time from the player's own actions (a pickup, a placement,
    // a collection): handle them as they happen, so their effects start at that moment.
    if (!this.model.battle) this.drainEffects();
  }
  /** Buildings by id (battle buildings in battle), shared by every effect in one drain. */
  private fxBuildings: Map<number, Building> = new Map();
  /** Set when a drain handled any event this frame; the overlay memo must then redraw. */
  private fxDrained = false;
  private drainEffects() {
    if (!this.pendingFx.length) return;
    if (this.pendingFxBattle !== this.model.battle) {
      this.pendingFx.length = 0;
      return;
    }
    // The opening actions can emit effects before the replay has rebuilt its scene.
    if (this.model.battle && this.renderedBattle !== this.model.battle) return;
    // Deployment and impact particles cull against worldView. A camera move or
    // replay transition can precede this drain in the same frame.
    this.cameras.main.preRender();
    this.fxBuildings = this.buildingMap(this.model.buildings);
    this.fxDrained = true;
    for (const fx of this.pendingFx) this.renderEffect(fx);
    this.pendingFx.length = 0;
  }
  private renderEffect(fx: FX) {
    this.recordBattleSound(fx);
    if (
      this.model.battle?.nativeBowlerImpactArt &&
      fx.type === 'impact' &&
      this.model.battle.nativeBowlerImpacts?.some(
        (impact) => impact.id === fx.projectileId && impact.bounce === 0,
      )
    )
      return;
    const bowlerContact = garrisonBowlerContactEffect(this.model.battle, fx);
    if (
      bowlerContact &&
      this.nativeProjectiles.coversEffect(bowlerContact, this.model.reducedMotion)
    )
      return;
    // Native defense effects carry their own geometry; record them before the drawn fallbacks.
    if (fx.type === 'defense-zap' || fx.type === 'impact' || fx.type === 'blast')
      this.nativeDefenses.note(fx, this.model.battle, iso, AIR_LIFT);
    if (
      fx.type === 'defense-zap' &&
      this.nativeDefenses.coversZap(
        this.model.battle && fx.sourceId !== undefined
          ? this.fxBuildings.get(fx.sourceId)
          : undefined,
        fx.text === 'chain',
      )
    )
      return;
    if (fx.weapon === 'native' && (fx.type === 'projectile' || fx.type === 'impact')) {
      // No eager drawProjectiles() here: fx drain every frame before the
      // overlay pass, which draws the whole projectile layer once.
      if (
        fx.type === 'impact'
          ? this.nativeProjectiles.coversImpact(fx.projectileId)
          : this.nativeProjectiles.covers(fx.projectileId)
      )
        return;
    }
    if (
      fx.type === 'seekingairmine-pickup' ||
      fx.type === 'seekingairmine-place' ||
      fx.type === 'seekingairmine-cancel'
    ) {
      if (this.model.battle) return;
      this.seekingMinePresentation.handling(
        fx.sourceId!,
        fx.type === 'seekingairmine-pickup'
          ? 'pickup'
          : fx.type === 'seekingairmine-place'
            ? 'place'
            : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'seekingairmine-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (
      (fx.type === 'trap' || fx.type === 'blast') &&
      (this.model.battle && fx.sourceId !== undefined
        ? this.fxBuildings.get(fx.sourceId)
        : undefined
      )?.kind === 'seekingairmine'
    )
      return;
    if (
      fx.type === 'destroy' &&
      fx.sourceId !== undefined &&
      (this.model.battle?.drillDestructions?.[fx.sourceId] ||
        this.model.battle?.archerTowerDestructions?.[fx.sourceId])
    ) {
      this.ruinsDirty = true;
      return;
    }
    if (
      fx.type === 'archertower-pickup' ||
      fx.type === 'archertower-place' ||
      fx.type === 'archertower-cancel'
    ) {
      if (this.model.battle) return;
      this.villageArcherTowers.handling(
        fx.sourceId!,
        fx.type === 'archertower-pickup'
          ? 'pickup'
          : fx.type === 'archertower-place'
            ? 'place'
            : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'archertower-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (
      fx.type === 'darkdrill-pickup' ||
      fx.type === 'darkdrill-place' ||
      fx.type === 'darkdrill-cancel'
    ) {
      if (this.model.battle) return;
      this.darkDrillPresentation.handling(
        fx.sourceId!,
        fx.type === 'darkdrill-pickup'
          ? 'pickup'
          : fx.type === 'darkdrill-place'
            ? 'place'
            : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'darkdrill-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (fx.type === 'tesla-pickup' || fx.type === 'tesla-place' || fx.type === 'tesla-cancel') {
      if (this.model.battle) return;
      this.teslaPresentation.handling(
        fx.sourceId!,
        fx.type === 'tesla-pickup' ? 'pickup' : fx.type === 'tesla-place' ? 'place' : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'tesla-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (
      fx.type === 'bombtower-pickup' ||
      fx.type === 'bombtower-place' ||
      fx.type === 'bombtower-cancel'
    ) {
      if (this.model.battle) return;
      this.bombTowerPresentation.handling(
        fx.sourceId!,
        fx.type === 'bombtower-pickup'
          ? 'pickup'
          : fx.type === 'bombtower-place'
            ? 'place'
            : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'bombtower-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (
      (fx.weapon === 'towerbomb' || fx.weapon === 'arcane') &&
      ['projectile', 'impact', 'blast', 'destroy'].includes(fx.type)
    ) {
      if (fx.type === 'destroy') this.ruinsDirty = true;
      return;
    }
    if (
      fx.type === 'wizardtower-pickup' ||
      fx.type === 'wizardtower-place' ||
      fx.type === 'wizardtower-cancel'
    ) {
      if (this.model.battle) return;
      this.wizardTowerPresentation.handling(
        fx.sourceId!,
        fx.type === 'wizardtower-pickup'
          ? 'pickup'
          : fx.type === 'wizardtower-place'
            ? 'place'
            : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'wizardtower-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (
      fx.type === 'airsweeper-pickup' ||
      fx.type === 'airsweeper-place' ||
      fx.type === 'airsweeper-cancel'
    ) {
      if (this.model.battle) return;
      this.sweeperPresentation.handling(
        fx.sourceId!,
        fx.type === 'airsweeper-pickup'
          ? 'pickup'
          : fx.type === 'airsweeper-place'
            ? 'place'
            : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'airsweeper-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (
      fx.type === 'xbow-pickup' ||
      fx.type === 'xbow-place' ||
      fx.type === 'xbow-cancel' ||
      fx.type === 'xbow-mode'
    ) {
      if (this.model.battle) return;
      this.xbowPresentation.handling(
        fx.sourceId!,
        fx.type === 'xbow-pickup'
          ? 'pickup'
          : fx.type === 'xbow-place'
            ? 'place'
            : fx.type === 'xbow-mode'
              ? 'mode'
              : 'cancel',
        this.renderClock / 1000,
      );
      if (fx.type !== 'xbow-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (fx.type === 'cannon-pickup' || fx.type === 'cannon-place' || fx.type === 'cannon-cancel') {
      if (this.model.battle) return;
      this.cannonPresentation.handling(
        fx.sourceId!,
        fx.type === 'cannon-pickup' ? 'pickup' : fx.type === 'cannon-place' ? 'place' : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'cannon-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (fx.type === 'mortar-pickup' || fx.type === 'mortar-place' || fx.type === 'mortar-cancel') {
      if (this.model.battle) return;
      this.mortarPresentation.handling(
        fx.sourceId!,
        fx.type === 'mortar-pickup' ? 'pickup' : fx.type === 'mortar-place' ? 'place' : 'cancel',
        this.renderClock / 1000,
        fx.x,
        fx.y,
      );
      if (fx.type !== 'mortar-cancel' && this.audio.enabled) this.audio.unlock();
      return;
    }
    if (fx.type === 'destroy' && fx.sourceId !== undefined) {
      const source = this.fxBuildings.get(fx.sourceId);
      if (
        source &&
        (source.kind === 'townhall' ||
          source.npc === 'goblin-hall' ||
          source.npc === 'goblin-townhall')
      ) {
        this.showTownHallDestroyed(iso(fx.x, fx.y));
      }
      // Player Cannons draw their native destruction only once the deferred art is in.
      if (
        source &&
        (source.kind === 'airsweeper' ||
          source.kind === 'mortar' ||
          (usesNativeCannon(source, this.model.battle) &&
            this.cannonPresentation.drawsLevel(source.level)))
      ) {
        this.ruinsDirty = true;
        return;
      }
    }
    const p = iso(fx.x, fx.y);
    if (fx.type === 'recall-unit') {
      if (!this.recallPresentation.hasArt(this.model.battle, this.model.reducedMotion))
        this.sparks(p.x, p.y - 8, 0xefffc5, 5);
      return;
    }
    if (fx.type === 'quake') {
      this.combatEffects.quake(p, fx.radius ?? 8, this.model.reducedMotion);
      this.audio.play('hit');
      return;
    }
    if (fx.type === 'tesla-zap' || fx.type === 'tesla-reveal') return;
    if (fx.type === 'gust') return;
    if (fx.type === 'trap' || fx.type === 'spring') {
      const reduced = this.model.reducedMotion;
      const original = this.nativeProjectiles.coversAbilityActivation(
        this.model.battle,
        fx.abilityCastId,
        reduced,
      );
      const label = this.add
        .text(p.x, p.y - 38, fx.text ?? 'SPRUNG!', {
          fontFamily: HEADING_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#ffe4a2',
          stroke: '#453521',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(8500);
      this.animateEffect({
        targets: label,
        y: p.y - (reduced ? 38 : 80),
        alpha: 0,
        duration: 950,
        onComplete: () => label.destroy(),
      });
      if (!this.fxSounded) this.audio.play('hit');
      if (!reduced && !original) this.sparks(p.x, p.y - 10, fx.color ?? 0xffd175, 8);
      return;
    }
    if (fx.type === 'upgrade') {
      const reduced = this.model.reducedMotion;
      this.sparks(p.x, p.y - 55, 0xd4f480, reduced ? 8 : 22);
      const ring = this.add
        .ellipse(p.x, p.y, 110, 55)
        .setStrokeStyle(3.5, 0xffe885, 0.9)
        .setDepth(7000);
      this.animateEffect({
        targets: ring,
        scale: 1.9,
        alpha: 0,
        duration: 820,
        onComplete: () => ring.destroy(),
      });
      if (fx.building || fx.finished) {
        const done = fx.sourceId !== undefined ? this.fxBuildings.get(fx.sourceId) : undefined;
        const badgeText =
          fx.finished === 'research'
            ? 'RESEARCH READY!'
            : fx.finished === 'hero'
              ? 'HERO READY!'
              : done && done.level > 1
                ? `LEVEL ${done.level}!`
                : 'BUILT!';
        const badge = this.add
          .text(p.x, p.y - 64, badgeText, {
            fontFamily: HEADING_FONT,
            fontStyle: 'bold',
            fontSize: fx.building === 'townhall' ? '26px' : '21px',
            color: fx.building === 'townhall' ? '#ffe678' : '#e4ff9c',
            stroke: '#271a08',
            strokeThickness: 5,
          })
          .setOrigin(0.5)
          .setDepth(8600);
        this.animateEffect({
          targets: badge,
          y: p.y - (reduced ? 72 : 112),
          alpha: 0,
          duration: reduced ? 900 : 1250,
          onComplete: () => badge.destroy(),
        });
        this.audio.duckMusic(fx.building === 'townhall' ? 0.3 : 0.45, 750, 550);
      }
      // The client's own sounds: its Town Hall jingle, Building Ready, or the gem reward of
      // a cleared obstacle.
      if (fx.finished === 'research') this.audio.effect('Troop Upgrade Finished', 'build');
      else if (fx.finished === 'hero') this.audio.effect('Hero Upgrade Finished', 'build');
      else if (fx.building === 'townhall') this.audio.effect('TH Upgrade Jingle', 'build');
      else if (fx.building) this.audio.effect('Building Ready', 'build');
      else if (fx.gems) this.audio.effect('Collect Diamonds', 'collect');
      else this.audio.play('build');
      return;
    }
    if (fx.type === 'collect') {
      if (!fx.resource) return;
      const { effect, color } = collectionResources[fx.resource];
      if (!this.model.reducedMotion) this.collectionEffects.emit(fx.resource, p, this.time.now / 1000);
      this.audio.effect(effect, 'collect');
      const text = this.add
        .text(p.x, p.y - 70, fx.text!, {
          fontFamily: HEADING_FONT,
          fontStyle: 'bold',
          fontSize: '23px',
          color,
          stroke: '#23190f',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(9000);
      this.animateEffect({
        targets: text,
        y: this.model.reducedMotion ? p.y - 70 : p.y - 145,
        alpha: 0,
        duration: 1200,
        onComplete: () => text.destroy(),
      });
      return;
    }
    if (fx.type === 'spell-native') {
      if (this.spellArtReady(fx.text)) return;
      if (this.model.reducedMotion) return;
      const color = NATIVE_SPELL_COLOR[fx.text ?? ''] ?? 0xfff0c2;
      const radius = Math.max(0.6, fx.radius ?? 1) * 64;
      const ring = this.add
        .ellipse(p.x, p.y, radius * 0.5, radius * 0.25)
        .setStrokeStyle(3, color, 0.9)
        .setDepth(7200);
      this.trackSpellFallback(ring, fx.text);
      this.animateEffect({
        targets: ring,
        scaleX: 4,
        scaleY: 4,
        alpha: 0,
        duration: 420,
        onComplete: () => {
          this.spellFallbacks.delete(ring);
          ring.destroy();
        },
      });
      return;
    }
    if (fx.type === 'spell') {
      const nativeName = fx.spell ? SPELL_SOURCE[fx.spell] : undefined;
      if (this.spellArtReady(nativeName)) {
        if (!this.fxSounded) this.audio.play('collect');
        return;
      }
      const color = SPELL_COLOR[fx.spell ?? 'rage'];
      const radius = (fx.radius ?? 3) * 64;
      const ring = this.add
        .ellipse(p.x, p.y, radius * 0.4, radius * 0.2)
        .setStrokeStyle(4, color, 0.95)
        .setDepth(7200);
      this.trackSpellFallback(ring, nativeName);
      this.animateEffect({
        targets: ring,
        scaleX: 5,
        scaleY: 5,
        alpha: 0,
        duration: 520,
        onComplete: () => {
          this.spellFallbacks.delete(ring);
          ring.destroy();
        },
      });
      if (fx.spell === 'lightning') {
        const bolt = this.add.graphics().setPosition(p.x, p.y).setDepth(7300);
        bolt.setData('spell', 'lightning');
        this.trackSpellFallback(bolt, nativeName);
        const paths = [
          [
            [-18, -310],
            [9, -251],
            [-10, -229],
            [21, -175],
            [-6, -146],
            [12, -93],
            [-9, -63],
            [0, 0],
          ],
          [
            [-10, -229],
            [-42, -199],
            [-25, -185],
            [-55, -150],
          ],
          [
            [12, -93],
            [40, -72],
            [27, -56],
            [48, -33],
          ],
        ];
        for (const [width, tint, alpha] of [
          [11, color, 0.16],
          [5, color, 0.9],
          [2, 0xffffff, 1],
        ]) {
          bolt.lineStyle(width, tint, alpha);
          for (const points of paths) {
            bolt.beginPath().moveTo(points[0][0], points[0][1]);
            for (const [x, y] of points.slice(1)) bolt.lineTo(x, y);
            bolt.strokePath();
          }
        }
        this.animateEffect({
          targets: bolt,
          alpha: 0,
          duration: 260,
          onComplete: () => {
            this.spellFallbacks.delete(bolt);
            bolt.destroy();
          },
        });
      }
      if (!ring.getData('nativeSpellFallback')) this.sparks(p.x, p.y - 20, color, 16);
      if (!this.fxSounded) this.audio.play(fx.spell === 'lightning' ? 'destroy' : 'collect');
      if (fx.spell === 'lightning' && !this.model.reducedMotion) this.shakeCamera(140, 0.0022);
      return;
    }
    if (fx.type === 'blast' && fx.weapon === 'cannonball') return;
    if (fx.type === 'blast') {
      const radius = (fx.radius ?? 1.5) * 64;
      const lift = fx.toAir ? AIR_LIFT : 0;
      const color = fx.color ?? 0xff9a3c;
      const ring = this.add
        .ellipse(p.x, p.y - 26 - lift, radius * 0.55, radius * 0.28)
        .setStrokeStyle(4, color, 0.95)
        .setDepth(7400);
      this.animateEffect({
        targets: ring,
        scaleX: 2.8,
        scaleY: 2.8,
        alpha: 0,
        duration: 380,
        onComplete: () => ring.destroy(),
      });
      this.sparks(p.x, p.y - 26 - lift, color, 14);
      const battle = this.model.battle,
        source =
          battle?.nativeWallBreakerSounds && fx.sourceId !== undefined
            ? battle.units.find((unit) => unit.id === fx.sourceId)
            : undefined;
      if (
        this.fxSounded &&
        source &&
        (source.kind === 'wallbreaker' || source.kind === 'superwallbreaker')
      )
        this.audio.feedback('destroy');
      else this.audio.play('destroy');
      if (!this.model.reducedMotion) this.shakeCamera(80, 0.0016);
      return;
    }
    if (fx.type === 'mortar-fire') return;
    // Player Cannon and X-Bow shots belong to their native presentations, but only once
    // the deferred heavy art has loaded; until then the drawn fallback shots stay visible.
    if (
      fx.weapon === 'cannonball' &&
      (fx.type === 'projectile' || fx.type === 'impact') &&
      fx.sourceId !== undefined
    ) {
      const cannon = this.fxBuildings.get(fx.sourceId);
      if (
        cannon && usesNativeCannon(cannon, this.model.battle) &&
        this.cannonPresentation.drawsLevel(cannon.level)
      )
        return;
    }
    if (fx.type === 'breath') {
      const { from, to } = this.projectileAnchors(fx);
      this.combatEffects.breath(from, to, this.model.reducedMotion);
      this.audio.play('hit');
      return;
    }
    if (
      fx.weapon === 'xbowbolt' &&
      (fx.type === 'projectile' || fx.type === 'impact') &&
      this.xbowPresentation.artReady
    )
      return;
    if (
      fx.type === 'impact' &&
      this.model.battle?.archerTowerHits?.some((hit) => hit.id === fx.projectileId)
    )
      return;
    if (fx.type === 'projectile' && fx.projectileId) {
      // The flight itself is posed by the overlay pass later this frame (effects drain
      // first); only the muzzle flash comes from the event, positioned from the event.
      if (!this.model.reducedMotion)
        this.combatEffects.muzzle(fx.weapon!, this.projectileAnchors(fx).from);
      return;
    }
    if (
      fx.type === 'hit' &&
      fx.abilityCastId &&
      this.nativeProjectiles.coversAbilityActivation(
        this.model.battle,
        fx.abilityCastId,
        this.model.reducedMotion,
      )
    ) {
      if (!this.fxSounded) this.audio.play('hit');
      return;
    }
    if (
      (fx.type === 'projectile' || fx.type === 'impact' || fx.type === 'hit') &&
      fx.toX !== undefined
    ) {
      const { from, to } = this.projectileAnchors(fx);
      const reduced = this.model.reducedMotion;
      if (fx.type === 'impact' && fx.weapon === 'bomb' && fx.radius)
        this.combatEffects.groundBlast(iso(fx.toX, fx.toY!), fx.radius, reduced, fx.weapon);
      else if (fx.type === 'impact') this.combatEffects.impact(fx.weapon!, to, reduced);
      else if (fx.type === 'hit') {
        const originalGarrison =
          fx.sourceDefender &&
          this.model.battle?.defenders?.some((d) => d.id === fx.sourceId && d.kind === 'balloon');
        if (!originalGarrison) this.combatEffects.impact('melee', to, reduced);
      } else
        this.combatEffects.projectile(
          fx.weapon ?? (fx.color === 0xff9c37 ? 'fireball' : 'cannonball'),
          from,
          to,
          reduced,
        );
      const nativeGarrison =
        fx.sourceDefender &&
        this.model.battle?.defenders?.some((d) => d.id === fx.sourceId && d.kind !== 'skeleton');
      if (
        !nativeGarrison &&
        !this.fxSounded &&
        fx.weapon !== 'healing' &&
        !fx.targetFriendly &&
        Math.random() < 0.2
      )
        this.audio.play('hit');
      return;
    }
    if (fx.type === 'destroy') {
      if (this.fxSounded) this.audio.feedback('destroy');
      else this.audio.play('destroy');
      this.ruinsDirty = true;
      // Keep the existing sound and ruin path. The retained effect supplies its
      // own smoke and debris once loaded, so avoid layering the generic burst.
      if (
        !this.model.reducedMotion &&
        fx.sourceId !== undefined &&
        this.model.battle?.darkStorageDestroyedAt?.[fx.sourceId] !== undefined &&
        this.darkStoragePresentation.coversDestruction()
      )
        return;
      this.sparks(p.x, p.y - 15, 0xd9be8a, fx.major ? 34 : 16);
      if (!this.model.reducedMotion)
        this.shakeCamera(fx.major ? 340 : 80, fx.major ? 0.006 : 0.001);
      const smoke = this.add.circle(p.x, p.y - 20, 18, 0xe4d3a8, 0.6).setDepth(8000);
      this.animateEffect({
        targets: smoke,
        scale: 2.4,
        y: p.y - 65,
        alpha: 0,
        duration: 650,
        onComplete: () => smoke.destroy(),
      });
    } else if (
      fx.type !== 'spawn' ||
      !this.nativeProjectiles.coversAbilityActivation(
        this.model.battle,
        fx.abilityCastId,
        this.model.reducedMotion,
      )
    ) {
      if (this.usesNativeDeploymentFeedback(fx)) return;
      this.sparks(p.x, p.y - 8, fx.type === 'spawn' ? 0xefffc5 : 0xffe1a0, 5);
      if (fx.type === 'spawn' && !this.model.reducedMotion) {
        const ring = this.add
          .ellipse(p.x, p.y, 26, 13)
          .setStrokeStyle(2.5, 0xefffc5, 0.85)
          .setDepth(7150);
        this.animateEffect({
          targets: ring,
          scaleX: 2.35,
          scaleY: 2.35,
          alpha: 0,
          duration: 280,
          onComplete: () => ring.destroy(),
        });
      }
    }
  }
  /**
   * Feedback shake. `intensity` keeps Phaser's `camera.shake` meaning on a 1x display at the
   * current zoom, but the offset is applied in world units, so it no longer grows with the
   * square of the device pixel ratio.
   */
  private shakeCamera(duration: number, intensity: number) {
    this.cameraShake.shake(duration, intensity * this.scale.canvasBounds.width * this.viewZoom);
  }
  sparks(x: number, y: number, color: number, count: number) {
    if (this.model.reducedMotion) return;
    // Off-screen impacts never need dots; the battle layer already culled them.
    const camView = this.cameras.main.worldView;
    if (
      camView &&
      (Math.abs(x - camView.centerX) > camView.width / 2 + 100 ||
        Math.abs(y - camView.centerY) > camView.height / 2 + 100)
    )
      return;
    // Timeline.clear() destroys live dots without running onComplete; prune the
    // dead handles here so the cap self-heals after battle/mode changes.
    for (const dot of this.liveSparks) if (!dot.active) this.liveSparks.delete(dot);
    const remaining = MAX_SPARKS - this.liveSparks.size;
    if (remaining <= 0) return;
    const n = Math.min(count, remaining);
    const shape = this.dotShape();
    for (let i = 0; i < n; i++) {
      const radius = 2 + Math.random() * 3;
      const scale = radius / (DOT_RADIUS * shape.resolution);
      let dot: Phaser.GameObjects.Image | undefined;
      while (this.sparkPool.length) {
        const candidate = this.sparkPool.pop()!;
        if ((candidate as unknown as { scene?: unknown }).scene) {
          dot = candidate;
          break;
        }
      }
      if (dot)
        dot
          .setScale(scale)
          .setTint(color)
          .setPosition(x, y)
          .setAlpha(0.9)
          .setVisible(true)
          .setActive(true);
      else
        dot = this.add
          .image(x, y, shape.key, shape.frame)
          .setOrigin(shape.originX, shape.originY)
          .setScale(scale)
          .setTint(color)
          .setAlpha(0.9)
          .setDepth(8100);
      if (dot.depth !== 8100) dot.setDepth(8100);
      this.liveSparks.add(dot);
      const target = dot;
      this.animateEffect({
        targets: target,
        x: x + (Math.random() - 0.5) * 75,
        y: y - 10 - Math.random() * 55,
        alpha: 0,
        duration: 300 + Math.random() * 400,
        onComplete: () => {
          this.liveSparks.delete(target);
          if (
            (target as unknown as { scene?: unknown }).scene &&
            this.sparkPool.length < MAX_SPARKS
          ) {
            target.setVisible(false).setActive(false);
            this.sparkPool.push(target);
          } else target.destroy();
        },
      });
    }
  }
  private projectileAnchors(fx: FX) {
    const p = iso(fx.x, fx.y),
      q = iso(fx.toX!, fx.toY!);
    if (fx.weapon === 'towerbomb') return { from: bombTowerMuzzle(p, q), to: { x: q.x, y: q.y } };
    const source =
      fx.sourceId == null
        ? undefined
        : fx.sourceDefender
          ? this.defenderSprites.get(fx.sourceId)
          : fx.targetBuilding || fx.targetDefender || fx.weapon === 'healing'
            ? this.unitSprites.get(fx.sourceId)
            : this.sprites.get(fx.sourceId);
    const target =
      fx.targetId == null
        ? undefined
        : fx.targetDefender
          ? this.defenderSprites.get(fx.targetId)
          : fx.targetBuilding
            ? this.sprites.get(fx.targetId)
            : this.unitSprites.get(fx.targetId);
    const fromY =
      p.y -
      (fx.fromAir
        ? AIR_LIFT + 6
        : source && !fx.targetBuilding && !fx.targetDefender && !fx.sourceDefender
          ? (source.getData('intactHeight') ?? source.displayHeight) * 0.7
          : 22);
    const toY =
      q.y -
      (fx.weapon === 'bomb'
        ? 3
        : (fx.toAir ? AIR_LIFT : 0) +
          (target
            ? fx.targetBuilding
              ? (target.getData('intactHeight') ?? target.displayHeight) * 0.38
              : target.displayHeight * (fx.targetDefender && fx.toAir ? 0.24 : 0.48)
            : 15));
    const bodyMuzzle =
      fx.type === 'breath'
        ? { forward: 0.32, height: 0.27 }
        : fx.weapon === 'healing'
          ? { forward: 0.25, height: 0.37 }
          : null;
    const facing = Math.sign(q.x - p.x) || source?.getData('facing') || 1;
    const from =
      source && bodyMuzzle
        ? {
            x: p.x + facing * source.displayWidth * bodyMuzzle.forward,
            y: p.y - AIR_LIFT - source.displayHeight * bodyMuzzle.height,
          }
        : { x: p.x, y: fromY };
    return { from, to: { x: q.x, y: toY } };
  }

  private drawProjectiles() {
    const b = this.model.battle;
    this.archerTowerProjectiles.render(
      b ?? null,
      this.model.reducedMotion,
      iso,
      (p) => iso(p.x, p.y).y - this.projectileAnchors(projectileEffect(p, 'projectile')).to.y,
    );
    // Original client flight art, trails and impact effects; drawn shots keep the fallback.
    const native = this.nativeProjectiles.render(
      b ?? null,
      this.model.reducedMotion,
      iso,
      AIR_LIFT,
      this.detailLevel,
      (id, name) => this.troopNativePresentation.attachment(id, name),
    );
    const retained = this.retainedShots;
    retained.clear();
    const shots = b && !this.model.reducedMotion ? presentationProjectiles(b) : [];
    if (b && shots.length) {
      const now = presentationTime(b);
      const buildings = this.buildingMap(b.buildings);
      // Deferred heavy art: fallback bolts and cannonballs fly until the native shots can.
      const xbowNative = this.xbowPresentation.artReady;
      for (const p of shots) {
        if (
          native.has(p.id) ||
          (p.weapon === 'xbowbolt' && xbowNative) ||
          p.weapon === 'towerbomb' ||
          p.weapon === 'arcane' ||
          this.archerTowerProjectiles.views.has(p.id)
        )
          continue;
        if (p.weapon === 'cannonball' && p.sourceId !== undefined) {
          const tower = buildings.get(p.sourceId);
          if (
            tower && usesNativeCannon(tower, b) &&
            this.cannonPresentation.drawsLevel(tower.level)
          )
            continue;
        }
        retained.add(p.id);
        const { from, to } = this.projectileAnchors(projectileEffect(p, 'projectile'));
        if (p.weapon === 'arrow' && p.variant !== undefined && p.flight) {
          const pose = archerTowerProjectilePose(p, now, iso, iso(p.x, p.y).y - to.y);
          this.combatEffects.poseProjectile(p.id, p.weapon, pose, to, 0);
          continue;
        }
        const motionAt = p.motionAt ?? p.launched;
        const progress = Phaser.Math.Clamp((now - motionAt) / (p.impact - motionAt), 0, 1);
        this.combatEffects.poseProjectile(p.id, p.weapon, from, to, progress);
      }
    }
    this.combatEffects.retainProjectiles(retained);
  }
  private retainedShots = new Set<string>();
  private buildingMaps = new WeakMap<
    Building[],
    { length: number; revision: number; map: Map<number, Building> }
  >();
  /**
   * Buildings by id, cached per array instead of rebuilt every frame. Battle building ids are
   * stable for the life of their array; home layouts also key on the model revision, and the
   * length check catches pushes and splices either way.
   */
  private buildingMap(buildings: Building[]) {
    const revision = buildings === this.model.state.buildings ? this.model.revision : -1;
    let entry = this.buildingMaps.get(buildings);
    if (!entry || entry.length !== buildings.length || entry.revision !== revision) {
      entry = { length: buildings.length, revision, map: new Map() };
      for (const v of buildings) entry.map.set(v.id, v);
      this.buildingMaps.set(buildings, entry);
    }
    return entry.map;
  }
  private drawBombTowers(visible?: Building[]) {
    return this.bombTowerPresentation.render(
      visible ?? this.model.buildings.filter((v) => this.model.visibleBuilding(v)),
      this.model.battle,
      this.model.battle?.elapsed ?? this.renderClock / 1000,
      this.model.reducedMotion,
      iso,
    );
  }

  private readonly framePacing = new FramePacing(performance.now());
  /** The desired frame cap, including any change queued outside this simulation step. */
  idleFrameRate = 0;
  private frameRateTimer: ReturnType<typeof setTimeout> | undefined;
  private batterySaver = false;
  /** Input restores the play rate immediately and cancels an older queued idle cap. */
  private wake = () => {
    clearTimeout(this.frameRateTimer);
    this.frameRateTimer = undefined;
    const rate = this.framePacing.wake(this.model, this.uiBlocked, performance.now());
    this.idleFrameRate = rate;
    if (this.game.loop.fpsLimit !== rate) this.setIdleFrameRate(rate);
  };
  private setIdleFrameRate(rate: number) {
    this.idleFrameRate = rate;
    this.game.loop.setFPSLimit(rate);
  }
  /** Apply policy outside Phaser's step; coalesce changes before the next timer runs. */
  private updateIdleRate() {
    const saver = !!this.model.state.settings.batterySaver;
    if (saver !== this.batterySaver) {
      this.batterySaver = saver;
      setTimeout(() => setMaxDensity(this.game, saver ? 2 : Infinity), 0);
    }
    const rate = this.framePacing.sample(this.model, this.uiBlocked, performance.now());
    if (rate === this.idleFrameRate) return;
    this.idleFrameRate = rate;
    if (this.frameRateTimer !== undefined) return;
    this.frameRateTimer = setTimeout(() => {
      this.frameRateTimer = undefined;
      this.setIdleFrameRate(this.idleFrameRate);
    }, 0);
  }
  /** Moves the camera along a touch pan's glide; anything else moving it ends the glide. */
  private stepFling() {
    const camera = this.cameras.main;
    const at = this.flingCamera;
    if (
      this.uiBlocked ||
      this.model.reducedMotion ||
      !at ||
      camera.scrollX !== at.x ||
      camera.scrollY !== at.y ||
      camera.zoomX !== at.zoom
    ) {
      this.fling.stop();
      return;
    }
    const now = performance.now();
    const moved = this.fling.step(now - at.t);
    camera.scrollX -= (moved.x * this.scale.displayScale.x) / camera.zoomX;
    camera.scrollY -= (moved.y * this.scale.displayScale.y) / camera.zoomY;
    this.clampCamera();
    // Against the map's edge in both directions there is nothing left to glide.
    if (camera.scrollX === at.x && camera.scrollY === at.y) this.fling.stop();
    this.flingCamera = { x: camera.scrollX, y: camera.scrollY, zoom: camera.zoomX, t: now };
  }
  /**
   * Whether the WebGL context is gone. Its loss event arrives a frame or more after the loss:
   * a frame drawn meanwhile that creates a render texture (a battle's ruin decals) throws, and
   * since Phaser schedules the next frame after this one, the game would stop for good.
   */
  private contextGone() {
    const gl = (this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl;
    return !!gl?.isContextLost?.();
  }
  update(time: number, delta: number) {
    if (!this.ready) return;
    this.syncTerrain();
    if (this.paused || this.contextGone()) return;
    this.updateIdleRate();
    this.renderClock = time;
    this.collectionEffects.update(this.time.now / 1000);
    this.detailLevel = this.detailGovernor.sample(
      this.lastBusyMs,
      this.model.battle && !this.model.battle.finished ? this.model.battle.units.length : 0,
      delta,
      1000 / (this.game.loop.fpsLimit || 60),
    );
    // At most a quarter second per frame: a device drawing 4 FPS stays in step with the clock,
    // while battles still advance in fixed TICK steps (five at most here) and a long stall
    // cannot fast-forward the game.
    const dt = Math.min(delta / 1000, 0.25);
    if (this.down && this.model.battle) this.stepHoldDeploy(performance.now());
    // With the map cursor on, the same keys move the cursor (the camera follows it).
    if (!this.uiBlocked && !typingTarget(document.activeElement) && !this.keyCursor) {
      let x = 0,
        y = 0;
      const k = this.focusKeys;
      if (k.A.isDown || k.LEFT.isDown) x--;
      if (k.D.isDown || k.RIGHT.isDown) x++;
      if (k.W.isDown || k.UP.isDown) y--;
      if (k.S.isDown || k.DOWN.isDown) y++;
      if (x || y) {
        this.cameras.main.scrollX += x * 500 * dt;
        this.cameras.main.scrollY += y * 500 * dt;
        this.clampCamera();
      }
    }
    if (this.fling.active) this.stepFling();
    // A battle waiting for late campaign or deferred art keeps its clock, replay and deployments
    // on hold.
    // Keep scouting at normal speed. Once combat starts, recordings still see fixed steps.
    const liveBattle = this.model.battle;
    const speed = liveBattle?.started && !liveBattle.finished ? this.model.battleSpeed : 1;
    this.tick = this.battleArtPending() ? 0 : this.tick + dt * speed;
    // Battles trigger the deferred heavy art immediately so scout time covers it.
    if (this.model.battle && !this.heavyArtReady) void this.loadHeavyArt();
    this.releaseLateAssetsWhenIdle(time);
    this.releaseIdleFamilies(time);
    if (time >= this.artRetryCheckAt) {
      this.artRetryCheckAt = time + 1000;
      this.retryFailedArt();
    }
    const deadline = performance.now() + MAX_STEP_MS;
    while (this.tick >= TICK) {
      // Positions before the step: the draw interpolates from here toward the result.
      this.interpolation.capture(this.model.battle);
      this.model.step(TICK);
      this.tick -= TICK;
      // A phone that cannot keep up at 4× slows the battle down rather than stalling a frame.
      if (speed > 1 && performance.now() > deadline) {
        this.tick = Math.min(this.tick, TICK);
        break;
      }
    }
    const battle = this.model.battle;
    // A Cannon or Archer Tower level's pages arrived: restyle so its fallback sprite gives way
    // to native art.
    const pages =
      this.cannonPresentation.artRevision +
      this.villageArcherTowers.artRevision +
      this.deferredArt.revision;
    if (this.cannonArtSeen !== pages) {
      this.cannonArtSeen = pages;
      this.lastRevision = -1;
      this.showScenery();
    }
    if (this.lastRevision !== this.model.revision) {
      if (this.passiveOnly()) this.passiveSync();
      else if (this.battlePassiveOnly()) this.syncTraps();
      else this.sync();
    }
    if (this.fadingScenery.length) {
      // IsFadedAndPassableInCombat applies when the first deployment starts the fight.
      const fade = !this.model.openingPayback && (battle?.started || !goblinField(battle));
      const alpha = fade ? .5 : 1;
      if (this.fadingScenery[0].alpha !== alpha)
        for (const image of this.fadingScenery) image.setAlpha(alpha);
    }
    this.drainEffects();
    if (
      battle &&
      (this.ruinsDirty ||
        this.ruinScan.battle !== battle ||
        this.ruinScan.elapsed !== battle.elapsed)
    )
      this.syncRuins(battle);
    if (!battle && !this.model.reducedMotion) this.campTime += dt;
    this.drawCampUnits();
    this.present(time, true);
  }
  /** Current floating world-space building nameplate text (empty when hidden). */
  get selectedNameplateText() {
    return this.nameplate?.visible ? this.nameplateText : '';
  }
  /** Viewport screen coordinates directly below the active placement ghost footprint. */
  ghostScreenPoint(): { x: number; y: number; valid: boolean } | null {
    const ghost = this.lastGhostTile;
    if (
      !ghost ||
      (!this.model.placement &&
        !this.model.decorationPlacement &&
        this.model.movingObstacle === null)
    )
      return null;
    // The guided actions sit above the upper corner. Other purchases use the lower edge.
    const corner = this.model.openingPlacementPreview ? 0 : ghost.size;
    const pt = this.screenFor(ghost.x + corner, ghost.y + corner);
    return { x: pt.x, y: pt.y, valid: ghost.valid };
  }
  private notifyGhostScreen() {
    const next = this.ghostScreenPoint();
    const prev = this.lastGhostScreen;
    if (
      prev === next ||
      (prev &&
        next &&
        prev.valid === next.valid &&
        Math.abs(prev.x - next.x) < 0.75 &&
        Math.abs(prev.y - next.y) < 0.75)
    )
      return;
    this.lastGhostScreen = next;
    this.onGhostScreen(next);
  }
  private usesNativeDeploymentFeedback(fx?: FX) {
    return (
      !this.model.goblinRaid &&
      (fx?.nativeDeployment === 'sound-only' ||
        (fx?.nativeDeployment === 'ring' && this.deploymentFeedbackView.ringReady()))
    );
  }
  private recordDeployRipple(x: number, y: number) {
    this.boundaryShownAt = performance.now();
    this.invalidDrop = undefined;
    if (this.model.reducedMotion || this.usesNativeDeploymentFeedback(this.pendingFx.at(-1))) return;
    const isHero = !!this.model.activeHero || !!this.model.activeHeroKind;
    this.deployRipples.push({
      x,
      y,
      at: performance.now(),
      color: isHero ? 0xffd654 : 0x8fff73,
    });
    if (this.deployRipples.length > 14) this.deployRipples.shift();
  }
  /** Home village Edit Mode Scout View no-deploy outline (traps and Hidden Teslas excluded). */
  private homeScoutBoundary() {
    let signature = 0x5c07 ^ MAP_SIZE;
    const footprints: { x: number; y: number; size: number }[] = [];
    for (const v of this.model.buildings) {
      if (!blocksHomeDeployment(v.kind)) continue;
      signature = ((signature * 31 + v.id * 17 + v.x * 3 + v.y) | 0) ^ (v.level << 2);
      footprints.push({ x: v.x, y: v.y, size: BUILDINGS[v.kind].size });
    }
    if (signature === this.scoutBoundary.signature) return this.scoutBoundary.edges;
    const edges = deploymentBoundary(footprints, MAP_SIZE, this.blockedGrid, 1);
    this.scoutBoundary = { signature, edges };
    return edges;
  }
  private drawDragSwapHighlight(g: Phaser.GameObjects.Graphics) {
    if (!this.model.editing || this.model.dragSwapTarget === null) return;
    const byId = this.buildingMap(this.model.buildings);
    const target = byId.get(this.model.dragSwapTarget);
    const active = this.model.activeDragId !== null ? byId.get(this.model.activeDragId) : undefined;
    const pulse = this.model.reducedMotion ? 0.24 : 0.18 + Math.sin(performance.now() / 160) * 0.08;
    for (const v of [target, active]) {
      if (!v) continue;
      const s = BUILDINGS[v.kind].size;
      this.diamond(g, v.x, v.y, s, 0x4ae8ff, pulse);
      g.lineStyle(3, 0xa8f6ff, 0.96);
      g.strokePoints(this.diamondPoints, true);
    }
  }
  private drawInvalidDrop(g: Phaser.GameObjects.Graphics) {
    const drop = this.invalidDrop;
    if (!drop) return;
    const age = performance.now() - drop.at;
    if (age > 560) {
      this.invalidDrop = undefined;
      return;
    }
    const t = age / 560;
    const alpha = 1 - t;
    const p = iso(drop.x, drop.y);
    const grow = this.model.reducedMotion ? 1 : 0.85 + t * 0.45;
    g.lineStyle(3, 0xff4c42, 0.85 * alpha);
    g.strokeEllipse(p.x, p.y, 44 * grow, 22 * grow);
    const r = 10 * (this.model.reducedMotion ? 1 : 1 + t * 0.15);
    g.lineStyle(5, 0x3b0907, 0.9 * alpha);
    g.lineBetween(p.x - r, p.y - r, p.x + r, p.y + r);
    g.lineBetween(p.x + r, p.y - r, p.x - r, p.y + r);
    g.lineStyle(3, 0xff6259, alpha);
    g.lineBetween(p.x - r, p.y - r, p.x + r, p.y + r);
    g.lineBetween(p.x + r, p.y - r, p.x - r, p.y + r);
  }
  private drawDeployRipples(g: Phaser.GameObjects.Graphics) {
    if (!this.deployRipples.length) return;
    const now = performance.now();
    let keep = 0;
    for (let i = 0; i < this.deployRipples.length; i++) {
      const r = this.deployRipples[i];
      const age = now - r.at;
      if (age > 340) continue;
      this.deployRipples[keep++] = r;
      const t = age / 340;
      const alpha = 1 - t;
      const p = iso(r.x, r.y);
      const scale = 0.55 + t * 1.15;
      g.lineStyle(2.5, r.color, 0.88 * alpha);
      g.strokeEllipse(p.x, p.y, 38 * scale, 19 * scale);
      const lift = 6 + t * 14;
      g.lineStyle(2.5, 0xffffff, 0.8 * alpha);
      g.lineBetween(p.x - 6, p.y - lift + 4, p.x, p.y - lift);
      g.lineBetween(p.x, p.y - lift, p.x + 6, p.y - lift + 4);
    }
    this.deployRipples.length = keep;
  }
  private drawSpellTargetPreview(g: Phaser.GameObjects.Graphics) {
    const battle = this.model.battle;
    const spell = this.model.activeSpell;
    if (!battle || battle.finished || this.model.replay || !spell) return;
    if ((battle.spells[spell] ?? 0) <= 0) return;
    const ptr = this.pointerScreen();
    if (!this.keyCursor && !this.pointerOverCanvas(ptr)) return;
    const grid = this.keyCursor
      ? { x: this.keyCursor.x + 0.5, y: this.keyCursor.y + 0.5 }
      : this.gridAtPointer(ptr);
    const maxCoord = battleMapSize(battle);
    if (grid.x < 0 || grid.y < 0 || grid.x > maxCoord || grid.y > maxCoord) return;
    const source = SPELL_SOURCE[spell];
    const row = source ? nativeRow('spells', source, this.model.spellLevel(spell)) : undefined;
    const radius =
      (row ? nativeTiles(row, 'Radius') || nativeTiles(row, 'TargetingRadius') : 0) ||
      SPELLS[spell]?.radius ||
      3.5;
    const color =
      (source ? NATIVE_SPELL_COLOR[source] : undefined) ?? SPELL_COLOR[spell] ?? 0x9fe3ff;
    const p = iso(grid.x, grid.y);
    const pulse = this.model.reducedMotion ? 1 : 1 + Math.sin(performance.now() / 190) * 0.03;
    const w = radius * TILE_WIDTH * Math.SQRT2 * pulse;
    const h = radius * TILE_HEIGHT * Math.SQRT2 * pulse;
    g.fillStyle(color, 0.12);
    g.fillEllipse(p.x, p.y, w, h);
    g.lineStyle(2.5, color, 0.9);
    g.strokeEllipse(p.x, p.y, w, h);
    g.lineStyle(1.5, 0xffffff, 0.82);
    g.lineBetween(p.x - 8, p.y, p.x + 8, p.y);
    g.lineBetween(p.x, p.y - 4, p.x, p.y + 4);
  }
  private syncSelectedNameplate(b: Building | undefined) {
    const wall = b?.kind === 'wall' && !this.model.battle;
    const fieldLabel = b && (hasFieldCommands(b.kind) || wall || (b.kind === 'townhall' && this.model.state.tutorial)) && !this.model.battle && !this.model.editing &&
      !(b.kind === 'cannon' && (!b.upgradeEnd || this.model.openingTask === 'finish'));
    const im = b && this.sprites.get(b.id);
    const roof = fieldLabel && b ? this.villageNativePresentation.buildingRoof(b) ?? this.nativeBuildingBounds(b)?.[1] : undefined;
    // The renderer hides a building's fallback image once its native geometry is ready.
    const hide = !b || b.hp <= 0 || !this.model.visibleBuilding(b) || this.model.wallMove ||
      (wall && (this.model.wallBatch || this.model.wallAxis)) ||
      this.model.hasBuildingDrag || this.model.editPhotoMode || !im || (!im.visible && roof === undefined);
    if (hide || !fieldLabel) {
      this.producerLevelLabel?.setVisible(false);
      this.producerChargeMarks.forEach(mark => mark.setVisible(false));
    }
    if (hide) {
      this.nameplate?.setVisible(false);
      return;
    }
    const def = BUILDINGS[b.kind];
    const text = (b.kind === 'cannon' || fieldLabel) && !this.model.battle
      ? `${def.name}\nLevel ${b.level}` : `${def.name} (Level ${b.level})`;
    const heading = fieldLabel ? def.name : text;
    if (!this.nameplate) {
      this.nameplate = this.add
        .text(0, 0, heading, {
          fontFamily: HEADING_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          align: 'center',
          color: '#fff8dc',
          stroke: '#241406',
          strokeThickness: 4,
          shadow: { offsetX: 0, offsetY: 2, color: '#000000', blur: 2, fill: true, stroke: true },
        })
        .setOrigin(0.5, 1)
        .setDepth(9100);
      this.nameplateText = text;
    } else if (this.nameplateText !== text) {
      this.nameplate.setText(heading);
      this.nameplateText = text;
    }
    const mortarField = fieldLabel && b.kind === 'mortar';
    const measuredLabel = fieldLabel && usesHomeFieldFrame(b.kind);
    const headingSize = measuredLabel ? '24px' : mortarField ? '25px' : '15px';
    if (this.nameplate.style.fontSize !== headingSize) this.nameplate.setFontSize(headingSize);
    const nativeBounds = this.nativeBuildingBounds(b);
    const topY = roof !== undefined ? im.y + roof - 5 : nativeBounds
      ? im.y + nativeBounds[1] - 10
      : im.y -
        im.displayHeight * (['camp', 'xbow', 'darkstorage'].includes(b.kind) ? im.originY : 0.88) -
        8;
    const bounce =
      this.selectAt > 0 && !this.model.reducedMotion
        ? Math.sin(Math.min(1, (performance.now() - this.selectAt) / 180) * Math.PI) * 7
        : 0;
    let y = topY - bounce - (b.upgradeEnd ? (measuredLabel ? 69 : fieldLabel ? 33 : 18) : 0);
    if (fieldLabel) {
      if (measuredLabel) y += 10;
      if (b.kind === 'laboratory' && this.model.state.research) y -= 72;
      // The Mortar's visible barrel sits below its full rotating mesh bounds.
      if (mortarField) y += 23;
      const total = b.supercharge ? superchargeCount(b.kind) : 0;
      for (let i = 0; i < Math.max(total, this.producerChargeMarks.length); i++) {
        if (i >= total) { this.producerChargeMarks[i].setVisible(false); continue; }
        const key = i < (b.supercharge ?? 0) ? 'producer-charge-on' : 'producer-charge-off';
        const mark = this.producerChargeMarks[i] ??= this.add.image(0, 0, key).setOrigin(.5, 1).setDepth(9100);
        mark.setTexture(key).setDisplaySize(10, 14).setPosition(im.x + (i - (total - 1) / 2) * 12, y).setVisible(true);
      }
      if (total) y -= 14;
      const level = this.producerLevelLabel ??= this.add.text(0, 0, '', {
        fontFamily: HEADING_FONT, fontSize: '15px', fontStyle: 'bold',
        color: '#e2ff89', stroke: '#241406', strokeThickness: 4,
        shadow: { offsetX: 0, offsetY: 2, color: '#000000', fill: true },
      }).setOrigin(.5, 1).setDepth(9100);
      const levelSize = measuredLabel ? '20px' : mortarField ? '23px' : '15px';
      if (level.style.fontSize !== levelSize) level.setFontSize(levelSize);
      level.setText(`Level ${b.level}`).setPosition(im.x, y).setVisible(true);
      y -= level.height + (measuredLabel ? 0 : mortarField ? 4 : -3);
    }
    this.nameplate.setPosition(im.x, y).setVisible(true);
  }
  private syncUpgradeTimer(id: number, x: number, y: number, label: string, producer: boolean, hall = false) {
    let text = this.upgradeTimers.get(id);
    if (!text) {
      text = this.add
        .text(x, y, label, {
          fontFamily: HEADING_FONT,
          fontSize: hall ? '21px' : producer ? '14px' : '13px',
          fontStyle: 'bold',
          color: producer ? '#fff' : '#e6f9ff',
          stroke: producer ? '#261909' : '#0d2638',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 1)
        .setDepth(8950);
      this.upgradeTimers.set(id, text);
    } else {
      if (text.text !== label) text.setText(label);
      text.setPosition(x, y).setVisible(true);
    }
  }
  /** Dramatic golden-crimson shockwave & world banner when the enemy Town Hall falls. */
  private showTownHallDestroyed(p: { x: number; y: number }) {
    const reduced = this.model.reducedMotion;
    this.audio.duckMusic(0.32, 950, 600);
    if (!reduced) {
      this.cameras.main.shake(220, 0.0045);
      this.sparks(p.x, p.y - 36, 0xffd654, 24);
      const outer = this.add
        .ellipse(p.x, p.y, 130, 65)
        .setStrokeStyle(5, 0xffd654, 0.95)
        .setDepth(8400);
      this.animateEffect({
        targets: outer,
        scale: 2.35,
        alpha: 0,
        duration: 720,
        onComplete: () => outer.destroy(),
      });
      const inner = this.add
        .ellipse(p.x, p.y, 88, 44)
        .setStrokeStyle(4, 0xff5a3d, 0.9)
        .setDepth(8401);
      this.animateEffect({
        targets: inner,
        scale: 1.9,
        alpha: 0,
        duration: 540,
        onComplete: () => inner.destroy(),
      });
    }
    const callout = this.add
      .text(p.x, p.y - 78, 'TOWN HALL DESTROYED!', {
        fontFamily: HEADING_FONT,
        fontStyle: 'bold',
        fontSize: '22px',
        color: '#ffe878',
        stroke: '#3d1408',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(8800);
    this.animateEffect({
      targets: callout,
      y: p.y - (reduced ? 84 : 124),
      alpha: 0,
      duration: reduced ? 1050 : 1450,
      onComplete: () => callout.destroy(),
    });
  }
  private pruneUpgradeTimers(battle: GameModel['battle']) {
    if (!this.upgradeTimers.size && !this.buildingSites.size) return;
    const active = new Set<number>();
    if (!battle && !this.model.editPhotoMode) {
      for (const v of this.model.buildings) if (v.upgradeEnd && v.hp > 0 && this.model.visibleBuilding(v)) active.add(v.id);
    }
    for (const [id, site] of this.buildingSites) {
      if (!active.has(id)) {
        site.meter.destroy();
        site.builder.destroy();
        this.buildingSites.delete(id);
      }
    }
    for (const [id, text] of this.upgradeTimers) {
      if (!active.has(id)) {
        text.destroy();
        this.upgradeTimers.delete(id);
      }
    }
  }
  private drawCombatLootPopups(battle: GameModel['battle'], reduced: boolean) {
    const loot = battle?.lootTaken;
    if (!battle || battle.finished || battle.practice || !loot) {
      if (this.battleLootSeen && this.battleLootSeen.battle !== battle)
        this.battleLootSeen = undefined;
      return;
    }
    const curDark = loot.dark ?? 0;
    const seen = this.battleLootSeen;
    if (!seen || seen.battle !== battle) {
      this.battleLootSeen = {
        battle,
        gold: loot.gold,
        elixir: loot.elixir,
        dark: curDark,
        lastAt: performance.now(),
      };
      return;
    }
    const now = performance.now();
    if (now - seen.lastAt < 240) return;
    const dGold = loot.gold - seen.gold;
    const dElixir = loot.elixir - seen.elixir;
    const dDark = curDark - seen.dark;
    if (dGold <= 0 && dElixir <= 0 && dDark <= 0) return;
    seen.gold = loot.gold;
    seen.elixir = loot.elixir;
    seen.dark = curDark;
    seen.lastAt = now;

    const findAnchor = (kinds: BuildingKind[]) => {
      let best: Building | undefined;
      for (const v of battle.buildings) {
        if (v.hp >= v.maxHp) continue;
        if (kinds.includes(v.kind) && (!best || v.hp / v.maxHp < best.hp / best.maxHp)) best = v;
      }
      if (!best) {
        for (const v of battle.buildings) {
          if (v.hp < v.maxHp) {
            best = v;
            break;
          }
        }
      }
      return best;
    };
    const emit = (
      delta: number,
      resource: 'gold' | 'elixir' | 'dark',
      kinds: BuildingKind[],
      yOffset: number,
    ) => {
      if (delta <= 0) return;
      const target = findAnchor(kinds);
      if (!target) return;
      const s = BUILDINGS[target.kind].size;
      const p = iso(target.x + s / 2, target.y + s / 2);
      const text = this.add
        .text(p.x, p.y - 54 - yOffset, `+${delta.toLocaleString()}`, {
          fontFamily: HEADING_FONT,
          fontStyle: 'bold',
          fontSize: '18px',
          color: resource === 'gold' ? '#ffdf66' : resource === 'dark' ? '#cfa8ff' : '#ffb5ff',
          stroke: resource === 'gold' ? '#3d2808' : resource === 'dark' ? '#231138' : '#42124d',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(9020);
      this.animateEffect({
        targets: text,
        y: p.y - (reduced ? 54 + yOffset : 112 + yOffset),
        alpha: 0,
        duration: 950,
        onComplete: () => text.destroy(),
      });
    };
    emit(dGold, 'gold', ['goldstorage', 'goldmine', 'townhall'], 0);
    emit(dElixir, 'elixir', ['elixirstorage', 'collector', 'townhall'], dGold > 0 ? 20 : 0);
    emit(
      dDark,
      'dark',
      ['darkstorage', 'darkdrill', 'townhall'],
      (dGold > 0 ? 20 : 0) + (dElixir > 0 ? 20 : 0),
    );
  }
  screenFor(x: number, y: number) {
    const p = iso(x, y),
      c = this.cameras.main,
      rect = this.scale.canvasBounds;
    // Refresh after programmatic pan/zoom and use the same shaken transform as picking.
    c.preRender();
    const projected = c.matrixCombined.transformPoint(p.x, p.y);
    return {
      x: rect.left + projected.x / this.scale.displayScale.x,
      y: rect.top + projected.y / this.scale.displayScale.y,
    };
  }
}
