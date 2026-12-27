import { terrainUrl } from './terrain-art';
import { worldOrigin, worldPortrait, VILLAGE_SCALE, villageOffset } from './world-portraits';
import { ARMY_KEYS } from './army';
import { armyBodies } from './squads';
import { BuildingTimer, preloadBuildingTimer } from './building-timer';
import { assets as editorArt } from '../../reference/hud/editor-views-19.json' with { type: 'json' };
import indicators from '../../reference/hud/collection-19.json' with { type: 'json' };
import { collectionIndicator, isCollector } from './collector-production';
import { setStartupState, startupProgress, startupActions, startupReloadButton } from '../ui/startup-view';
import { isRecoverableBootImage, markRecoverableBootImage } from './image-decode';
import { HEADING_FONT } from '../ui/fonts';
import { FIELD_SPELL_PROFILES, fieldSpellPresentationName } from './field-spell-effects';
import { NativeSpellCastPresentation } from './native-spell-cast-scene';
import { NativeRecallPresentation } from './native-recall-scene';
import { needsRecallPresentation } from './native-recall';
import { ReviveTargetPresentation } from './revive-target-scene';
import { JumpSpellPresentation } from './jump-spell-scene';
import { drawBlizzard, prefetchBlizzard } from './blizzard-field';
import { drawHeroicField, prefetchHeroicField } from './heroic-field';
import { jumpWalls } from './native-spells';
import { FreezeSpellPresentation } from './freeze-spell-scene';
import { OvergrowthPresentation } from './overgrowth-scene';
import { bowlerImpactArtNeeded, garrisonBowlerContactEffect } from './bowler-impact-effects';
import { SUPER_ARCHER_EFFECTS } from './super-archer-effects';
import { SUPER_WIZARD_EFFECTS } from './super-wizard-effects';
import { ELECTRO_DRAGON_EFFECTS } from './electro-dragon-effects';
import { ELECTROMITE_EFFECTS } from './electromite-effects';
import { carriedMiteArt, MITE_SPAWN_PARENTS } from './native-mite-jumps';
import { expandedLevel } from './home-expansion';
import { builderHutArt } from './builder-hut-art';
import { phoenixLifeFraction } from './native-status';
import { defenderArtKey, HeroNativePresentation } from './hero-native-scene';
import { typingTarget } from '../ui/keyboard';
import {
  CRAFTED_PLATFORM_WIDTH,
  craftedArt,
  craftedArtTier,
  craftedRegistration,
  craftedTexture,
} from './crafted-defenses';
import { HERO_KINDS, heroPortraitImage, type HeroKind } from './native-hero-data';
import { heroOf, heroUnitKind, petUnitKind } from './native-heroes';
import { troopArtKey, troopArtKeys } from './laboratory-art';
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
  hasVillageNativeArt,
  prefetchVillageArt,
} from './village-native-scene';
import { NativeArtPacks, type NativeArtPack } from './native-art-pack';
import { NativeProjectilePresentation } from './native-projectile-scene';
import { airBombProjectileName, airDefenseProjectileName } from './native-projectile-poses';
import { nativeUnitStats, TROOP_SOURCE } from './native-units';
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
import { multiGearAsset } from './multi-gear-art';
import { hasLateArt, lateArt, lateAsset } from './late-campaign-art';
import { isLateBuilding, isLateCampaignBuilding, lateUnitTimeLost } from './late-campaign';
import { usesDrillBody } from './dark-drill-stats';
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
import { garrisonStats, isGarrisonKind, isPreviewGuard } from './garrison-kinds';
import { nativeMeshTexture } from './native-mesh';
import { characterBarHeight } from './character-poses';
import {
  characterArt,
  characterArtLoaded,
  commonDeathArt,
  loadCharacterArt,
} from './character-art';
import { preloadCastles, CastlePresentation, castleSleeping } from './castle-scene';
import { castleArtLoaded, castleBounds, loadCastleArt } from './castle-graph';
import { CANNON_ART } from './cannon-art';
import { preloadCannons, CannonPresentation } from './cannon-scene';
import { cannonBounds, loadCannonArt } from './cannon-poses';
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
import { nativeSceneryArt, sceneryAsset, sceneryArt, type ScenerySprite } from './campaign-scenery';
import { NATIVE_SCENERY } from './native-campaign';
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
import { battleDefenseInspection } from './battle-inspection';
import { firespitterFacing, nativeWeapon, spikeStats } from './native-defense-stats';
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
import { repeatItem } from '../ui/hero-activation';
import { HeroBar, heroBarReady } from './defender-bar';
import { defenderOpacity } from './defender-opacity';
import { TESLA_ART } from './tesla-art';
import { preloadTeslas, TeslaPresentation } from './tesla-scene';
import { loadTeslaArt, teslaArtLoaded, teslaBodyBounds } from './tesla-poses';
import { teslaRevealShake } from './tesla-shake';
import { concealedTesla } from './hidden-tesla';
import { CameraShakeLayer, combineShakes } from './camera-shake-layer';
import { SWEEPER_ART } from './air-control-art';
import { preloadSweepers, SweeperPresentation } from './air-sweeper-scene';
import { loadSweeperArt, sweeperArtLoaded, sweeperBounds } from './air-sweeper-poses';
import { SWEEPER, sweeperAngle } from './air-control-stats';
import { enableStagedUploads } from './staged-upload';
import { configureQuadRendering } from './quad-renderer';
import { CAMERA_KEYS, type SpellKind, type TroopKind } from './data';
import { campArt } from './camp-art';
import { MAP_SIZE, FULL_MAP_SIZE, battleMapSize, spellTargetInBounds, BUILD_MIN, BUILD_MAX } from './grid';
import { cameraBounds, guideArrowSize, guideFrame, GUIDE_PULSE, GUIDE_STROKE } from './practice-framing';
import { WORLD, FULL_MAP_WORLD, TERRAIN_SCALE, isoInto } from './village-projection';
export { WORLD, isoInto };
import { MORTAR_ART, MORTAR_ART_LEVELS, mortarTexture } from './mortar-art';
import { preloadMortars, MortarPresentation } from './mortar-scene';
import { loadMortarArt, mortarArtLoaded, mortarBounds } from './mortar-poses';
import { mortarShake } from './mortar-shake';
import { infernoShake } from './inferno-shake';
import { infernoDragonShake } from './inferno-dragon-effects';
import { SPRING_AIRTIME } from './trap-stats';
import { wallBodyFields } from './wall-art';
import bannerArt from '../../reference/hud/hero-banners-19.json' with { type: 'json' };
import { chargeTargets, type ChargeTarget } from './charge-effects';
import { SPARKY } from './sparky-stones';
import { ShieldBroochView } from './shield-brooch-view';
import { LazyTextures } from './lazy-textures';
import { OBSTACLES, obstacleArtPlacement } from './obstacles';
import {
  PLACED_OBJECTS,
  bannerKey,
  bannerRadius,
  BANNER_SIZE,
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
  isTrap,
  SPELLS,
  TROOPS,
  buildingTexture,
  asset,
  type BuildingKind,
} from './data';
import { DEPLOYMENT_BOUNDARY_WARNING, GameModel, makeBuilding, type Battle, type Building, type FX, type Unit } from './model';
import { cueAudible, registerCachedSample, type SampleCue } from './sample-audio';
import { BarBatcher, ShapeAtlas, ShapePool, applyShape, type BakedShape } from './shape-atlas';
import { RenderInterpolation } from './render-interpolation';
import { AudioManager } from './audio';
import { ResourceFlights } from '../ui/resource-flight';
import { CombatEffects } from './combat-effects';
import { projectileEffect } from './projectiles';
import { unitPose } from './unit-pose';
import { campSheet, unitSheet, type CampSheet } from './camp-sheets';
import { troopArt } from './troop-art';
import { heroPortraitLayout, heroRise, KING_ART, KING_DIRECTIONS, kingAtlas, kingTexture, kingPose } from './king-art';
import { campPlan, campPose, type CampActor } from './camp-presentation';
import { holdFilterContexts } from './native-group-color';
import { useFastDepthSort, useFastVisibleChildren } from './display-sort';
import { setMaxDensity } from './display';
import { PanFling } from './pan-fling';
import { thresholds } from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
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
function appearanceTexture(kind: BuildingKind, level: number, appearance: BuildingAppearance) {
  return buildingTexture(
    kind, level, appearance.direction, appearance.xbowMode, appearance.infernoMode,
    appearance.spellMode ?? appearance.spellTowerWeapon, appearance.gearMode,
  );
}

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
const LOADING_LATE_ART = 'Loading village…';
export const BATTLE_READY_RETRY = 'Battle ready. Tap the battlefield again.';
const OFFLINE_LATE_ART = 'Reconnect to load this village.';
/** Press and hold: the first troop drops after this still press, the stream then speeds up. */
const HOLD_DEPLOY_DELAY_MS = 260;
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
  'Blizzard Axe Aura': 0x85e8ff,
  ShieldBroochBurst: 0xff8833,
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
  'Heroic Spell': 0xffcd4e,
  'Electro Titan Aura': 0x8fd8ff,
  'Apprentice Aura': 0xffe07a,
  TreantWallDamageAura: 0x7cc46a,
  FireSpiritBurn: 0xff8a3c,
  ElectroDragonDie: 0x8fd8ff,
  IceGolemFreeze: 0x9fe3ff,
  IceGolemFreeze_DEF: 0x9fe3ff,
};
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
    (model.battle.garrisons?.some((reserve) => reserve.mode === 'guard') ||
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
    draws: (b) => b.kind === 'darkstorage' && !hasVillageNativeArt(b.kind, b.level),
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
    draws: (b) => b.kind === 'clancastle' && !hasVillageNativeArt(b.kind, b.level),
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
  const preparing = Promise.allSettled([
    ...ART_FAMILIES.filter((family) => family.prepare && buildings.some(family.draws)).map(
      (family) => family.prepare!(),
    ),
    // A village without a Cannon fetches the graph with the rest of the heavy art.
    ...(buildings.some((b) => b.kind === 'cannon') ? [loadCannonArt()] : []),
  ]);
  // The scene can start with portraits while a stalled graph finishes in the background.
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, HOME_ART_WAIT_MS);
    void preparing.then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}
export interface GhostScreenPoint {
  x: number;
  y: number;
  valid: boolean;
  footprint: { left: number; right: number; top: number; bottom: number };
}

export const iso = (x: number, y: number) =>
  new Phaser.Math.Vector2(WORLD.ox + (x - y) * 32, WORLD.oy + (x + y) * 16);
export { typingTarget } from '../ui/keyboard';
export const uniso = (x: number, y: number) => ({
  x: ((x - WORLD.ox) / 32 + (y - WORLD.oy) / 16) / 2,
  y: ((y - WORLD.oy) / 16 - (x - WORLD.ox) / 32) / 2,
});
export class VillageScene extends Phaser.Scene {
  model: GameModel;
  audio: AudioManager;
  readonly chargeEffects = new Map<number, Phaser.GameObjects.Image>();
  private chargeCandidates: ChargeTarget[] = [];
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
  private detail!: Phaser.GameObjects.Graphics;
  private detailBars?: BarBatcher;
  private defenderMarkers!: Phaser.GameObjects.Graphics;
  private defenderBarBatch?: BarBatcher;
  private unitBars!: Phaser.GameObjects.Graphics;
  private readonly brooch = new ShieldBroochView();
  private unitBarBatch?: BarBatcher;
  private ghost?: Phaser.GameObjects.Image;
  wallGhosts = new Map<number, Phaser.GameObjects.Image>();
  private readonly movingWalls: Building[] = [];
  private wallDragOffset?: { x: number; y: number };
  private mode = '';
  private homeCamera?: { x: number; y: number; zoom: number };
  // Only local practice has matching village scenery. Keep it out of simulation and recordings.
  get visibleObstacles() {
    return this.model.battle ? this.practiceObstacles : this.model.obstacles;
  }
  private practiceObstacles: GameModel['obstacles'] = [];
  private practiceDecorations: GameModel['decorations'] = [];
  private renderedBattle: GameModel['battle'] = null;
  private renderedReplay: GameModel['replay'] = null;
  private lastRevision = -1;
  private passiveCount = 0;
  private cannonArtSeen = 0;
  private down?: {
    x: number;
    y: number;
    cx: number;
    cy: number;
    t: number;
    building?: { id: number; offsetX: number; offsetY: number };
    boundaryWarned?: boolean;
    artBlocked: boolean;
    guideStep: GameModel['guideStep'];
    pointer: Phaser.Input.Pointer;
  };
  private dragged = false;
  /** Which role the current pointer gesture has committed to. */
  private gesture: 'none' | 'pan' | 'deploy' | 'drag-building' | 'drag-wall' = 'none';
  /**
   * Momentum after a touch pan, the camera it last left (other moves end the glide) and when.
   * The glide runs on wall-clock time like the finger it continues: Phaser substitutes and caps
   * frame deltas on slow or throttled frames.
   */
  private fling = new PanFling();
  private flingCamera?: { x: number; y: number; zoom: number; t: number };
  private lastDeploy = { x: -99, y: -99 };
  private lastTap?: { kind: GameModel['activeTroop'] | GameModel['activeSquad']; x: number; y: number; t: number };
  /** Press-and-hold deployment: when the next troop of the held stream drops. */
  private holdNext = 0;
  private boundary: { signature: number; edges: number[][] } = { signature: -1, edges: [] };
  /** Half-tile raster of the no-deploy zone, rebuilt with `boundary`. */
  private blockedGrid = new Uint8Array((FULL_MAP_SIZE * DEPLOY_CELLS_PER_TILE) ** 2);
  private terrain?: Phaser.GameObjects.Image;
  private terrainMapSize = MAP_SIZE;
  private get worldBounds() {
    return battleMapSize(this.model.battle) === FULL_MAP_SIZE ? FULL_MAP_WORLD : WORLD;
  }
  /** Presentation detail level for this frame (see RenderDetail); the simulation ignores it. */
  detailLevel = 0;
  private detailGovernor = new RenderDetail();
  private frameStartedAt = NaN;
  /**
   * CPU time of the previous frame's step and render submission, from the game loop events.
   * Both adaptive controls read it.
   */
  lastBusyMs = NaN;
  private pinch?: {
    first: Phaser.Input.Pointer;
    second: Phaser.Input.Pointer;
    distance: number;
    active: boolean;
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
    // A cancelled press breaks the sequence of consecutive deployment taps.
    this.lastTap = undefined;
    this.gesture = 'none';
    this.dragged = false;
    this.pinch = undefined;
  };
  /** The editor's Escape command cancels the held gesture, including its pending release. */
  cancelEditorGesture() {
    this.cancelMapGesture();
  }
  /** An explicit tray selection starts a new deployment gesture, including from a shortcut. */
  interruptDeploymentInput() {
    this.cancelMapGesture();
  }
  ready = false;
  onReady = () => {};
  onReveal = () => {};
  /** Download of the home village's native building art, started in `preload`. */
  private homeArt: Promise<void> = Promise.resolve();
  onSelect = () => {};
  /** CSS pixel bounds of the field between the scouting HUD and the roster. */
  equipmentViewport?: () => { x: number; y: number; width: number; height: number } | undefined;
  scoutViewport?: () => { top: number; bottom: number } | undefined;
  private scoutCamera?: { x: number; y: number; zoom: number };
  private get canFrameScout() {
    const b = this.model.battle;
    return !!b && (b.catalog === 'goblin-v1' || b.practice) && !b.started && !b.finished &&
      !this.model.replay && !this.model.practiceGuide;
  }
  private atOpeningView(x: number, y: number, zoom: number) {
    const view = this.scoutCamera;
    return (this.canFrameScout || !!this.model.replay?.preview) && view &&
      Math.abs(x - view.x) < 0.01 && Math.abs(y - view.y) < 0.01 &&
      Math.abs(zoom - view.zoom) < 0.0001;
  }
  /** Scene sync and HUD mount can run in either order on the first frame. */
  scoutHudReady() {
    if (this.renderedBattle !== this.model.battle) return;
    if (this.model.replay?.preview?.equipmentSlug) return this.resetCamera();
    if (!this.canFrameScout) return;
    const c = this.cameras.main;
    if (this.atOpeningView(c.scrollX + c.width / 2, c.scrollY + c.height / 2, this.viewZoom))
      this.resetCamera();
  }
  /** A tap on the Trader's camp or the Super Troop building, for the HUD to open what it opens. */
  onVillageObject: (opens: VillageObjectDef['opens']) => void = () => {};
  /** Notifies the HUD when the placement ghost's viewport anchor changes. */
  onGhostScreen: (point: GhostScreenPoint | null) => void = () => {};
  /** Called on changes to the illustrated Practice step or its camera. */
  onGuideScreen?: (point: { x: number; y: number } | null) => void;
  /** Pooled world-space nameplate centered above the selected building. */
  private nameplate?: Phaser.GameObjects.Text;
  private nameplateText = '';
  /** CSS pixels, supplied by the HUD on menu replacement and resize. */
  buildingMenuBounds: DOMRectReadOnly | null = null;
  private readonly nameplatePoint = new Phaser.Math.Vector2();
  /** Pooled world-space upgrade countdown labels keyed by building id. */
  private upgradeTimers = new Map<number, BuildingTimer>();
  /** Recent invalid-deploy world tap marker + timestamp for red X & border flash. */
  private invalidDrop?: { x: number; y: number; at: number };
  /** Short-lived expanding deploy chevrons/ripples on troop/hero drop. */
  private deployRipples: { x: number; y: number; at: number; color: number }[] = [];
  /** Last reported floating placement button screen coordinates (throttled). */
  private lastGhostScreen?: GhostScreenPoint | null;
  /** Per-battle loot delta tracker for floating combat loot popups. */
  private battleLootSeen?: {
    battle: Battle;
    gold: number;
    elixir: number;
    dark: number;
    lastAt: number;
  };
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
  /** Vector art baked once into shared texture pages (shadows, markers, effects). */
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
  private defenderBars = new Map<number, HeroBar>();
  private attackerBars = new Map<number, HeroBar>();
  private defenderSprites = new Map<number, Phaser.GameObjects.Image>();
  private ambientUnits: Phaser.GameObjects.Image[] = [];
  private campActors: CampActor[] = [];
  private campKinds = new Set<TroopKind>();
  private campSheets = new Map<TroopKind, CampSheet>();
  private pendingCampSheets = new Map<TroopKind, CampSheet>();
  private readonly campPoint = { x: 0, y: 0, facing: 0, moving: false };
  private campViews = new Map<string, Phaser.GameObjects.Image>();
  private campShadows!: Phaser.GameObjects.Graphics;
  private campSignature = '';
  private campTime = 0;
  private resourceFlights = new ResourceFlights();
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
  private effectImagePool: Phaser.GameObjects.Image[] = [];
  /**
   * Shared floating-text atlas + fixed-size scratch canvases per font:
   * - Never resizes scratch canvases so CanvasRenderingContext2D keeps its parsed font state
   *   (eliminating per-popup CSS font-family parsing in Phaser TextStyle.syncFont).
   * - Packs baked labels into one shared 512px ShapeAtlas uploaded via dirty-rect texSubImage2D,
   *   so simultaneous labels batch in one draw call and repeating strings ('SPRUNG!', etc.) hit O(1).
   */
  private floatingTextAtlas?: ShapeAtlas;
  private floatingTextScratch = new Map<
    string,
    { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }
  >();
  private floatingTextSpare: Phaser.GameObjects.Image[] = [];
  private floatingTextActive = 0;
  constructor(model: GameModel, audio: AudioManager) {
    super('village');
    this.model = model;
    this.audio = audio;
  }
  preload() {
    enableStagedUploads((this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl);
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
    preloadBuildingTimer(this);
    this.load.spritesheet('placement-arrows', '/' + editorArt['placement-arrows'].path, {
      frameWidth: 32,
      frameHeight: 28,
    });
    this.load.spritesheet('collection', '/' + indicators.path, {
      frameWidth: indicators.frameWidth,
      frameHeight: indicators.frameHeight,
    });
    this.load.image('cannon', '/assets/buildings/cannon.webp');
    preloadVillageArcherTowers(
      this,
      home.filter((b) => b.kind === 'archertower').map((b) => b.level),
    );
    for (const file of this.load.list)
      if (/^archer-tower-(body|resident):mesh:/.test(file.key))
        markRecoverableBootImage(file);
    this.deferBootSounds();
    // Per-level fallback sprites: Level 1 and the home village's own levels load now; any other
    // level loads when something first draws it (see deferredTexture), as Level 1 meanwhile.
    const owned = (kind: string) =>
      home.filter((b) => b.kind === kind && !b.npc).map((b) => b.level);
    // Wall rows also use the first post while a deferred level loads.
    this.load.image('wall', asset('wall'));
    // Hero portraits stand in until a hero's native atlas arrives: the village's own heroes'
    // load now, the rest when one is deployed. Campaign scenery loads when a battle shows it.
    for (const kind of HERO_KINDS)
      if (this.model.heroProgress(kind))
        this.load.image(`hero-fallback-${kind}`, heroPortraitImage(kind));
    this.load.image('terrain', terrainUrl);
    // Base sprites only for the kinds the village owns; the Shop's other kinds, and those a
    // battle brings, load when something first draws them (see deferredTexture).
    const ownedKinds = new Set(home.filter((b) => !b.npc).map((b) => b.kind as string));
    this.deferredBases = new Set();
    for (const k of Object.keys(BUILDINGS)) {
      // Late campaign kinds render from their own per-level art, loaded with the late families.
      if (hasLateArt(k) || k === 'multigeartower') continue;
      // The per-level wall preload already owns its shared Level 1/base texture.
      if (k !== 'mortar' && k !== 'cannon' && k !== 'wall') {
        if (ownedKinds.has(k)) this.load.image(k, asset(k));
        else this.deferredBases.add(k);
      }
      if (ownedKinds.has(k) && worldOrigin(k, 1)) {
        for (const level of new Set(owned(k))) {
          if (level <= 1) continue;
          const url = worldPortrait(k, level);
          if (url) this.load.image(buildingTexture(k as BuildingKind, level), url);
        }
      }
    }
    // The Crafting Station's defenses likewise: only those the village's stations show.
    for (const building of home) {
      if (!building.crafted) continue;
      const tier = craftedArtTier(building.crafted, building.craftedModules?.[building.crafted]);
      this.load.image(craftedTexture(building.crafted, tier), craftedArt(building.crafted, tier));
    }
    // The client's obstacle portraits for the kinds the village has; regrown kinds load later.
    for (const d of new Set(this.model.obstacles.map((o) => OBSTACLES[o.kind])))
      this.load.image(d.texture, '/' + d.art.path);
    // Likewise the decorations it has placed; one bought later loads when it first draws.
    for (const d of new Set(this.model.decorations.map((v) => PLACED_OBJECTS[v.kind])))
      this.load.image(d.texture, '/' + d.art.path);
    // LoaderPlugin survives scene restarts: drop prior handlers before re-adding.
    this.load.off('progress');
    this.load.off('loaderror');
    const onProgress = (p: number) => startupProgress(p);
    const terrainWaiting = setTimeout(() => {
      if (!this.textures.exists('terrain')) this.offerTerrainRetry(false);
    }, TERRAIN_RETRY_OFFER_MS);
    const terrainLoaded = () => {
      clearTimeout(terrainWaiting);
      const retry = document.querySelector('#retry-terrain');
      if (!retry) return;
      retry.remove();
      setStartupState('loading', 'Preparing your village…');
    };
    const onLoadError = (file: Phaser.Loader.File) => {
      if (file.key === 'terrain') {
        clearTimeout(terrainWaiting);
        this.offerTerrainRetry(true);
        return;
      }
      const retrying = this.deferFailedBootFamily(file) || isRecoverableBootImage(file);
      if (!document.querySelector('#retry-terrain')) {
        setStartupState(retrying ? 'asset-retry' : 'asset-error', retrying
          ? 'Some village art could not load. It will retry automatically.'
          : 'An asset could not load. You can wait or reload to retry.');
        if (!retrying && !document.querySelector('#retry-startup-art')) startupActions()?.append(startupReloadButton('retry-startup-art'));
      }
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
  /** Boot families' samples by loader key, waiting for the village to appear or for a retry. */
  private bootSounds = new Map<string, string>();
  /**
   * Browsers play nothing before the first tap, so a sample cannot be needed by the first frame.
   * Take them out of the boot queue, where each delays the village; they join the heavy art.
   */
  private deferBootSounds() {
    this.bootSounds.clear();
    for (const file of [...this.load.list]) {
      if (file.type !== 'binary') continue;
      this.bootSounds.set(file.key, file.url as string);
      this.load.list.delete(file);
      this.bootFamilyFiles.delete(file);
    }
  }
  private queueBootSounds() {
    for (const [key, url] of this.bootSounds) this.load.binary(key, url);
  }
  /** Binds the samples that arrived. The rest stay listed for the next attempt. */
  private bindBootSounds() {
    for (const key of [...this.bootSounds.keys()])
      if (registerCachedSample(this, this.audio.samples, key)) this.bootSounds.delete(key);
    this.bootSoundRetryAt = this.bootSounds.size
      ? performance.now() + artRetryDelay(++this.bootSoundAttempts)
      : undefined;
  }
  private bootSoundAttempts = 0;
  private bootSoundRetryAt: number | undefined;
  private retryBootSounds(now: number) {
    if (this.bootSoundRetryAt === undefined || this.bootSoundRetryAt > now) return;
    // Any batch using the loader finishes first; the next check comes a second later.
    if (this.load.isLoading()) return;
    this.bootSoundRetryAt = undefined;
    this.load.once(Phaser.Loader.Events.COMPLETE, () => this.bindBootSounds());
    this.queueBootSounds();
    this.load.start();
  }
  private offerTerrainRetry(failed: boolean) {
    const loading = document.querySelector('#loading');
    if (!loading) return;
    setStartupState(failed ? 'terrain-error' : 'terrain-wait', failed
      ? 'Your village terrain could not load. Try again when the connection is available.'
      : 'Your village terrain is taking longer to load. You can wait or try again.');
    if (loading.querySelector('#retry-terrain')) return;
    startupActions()?.append(startupReloadButton('retry-terrain'));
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
    // Transparent stand-in while artwork loads and for units without a sheet.
    if (!this.textures.exists('troop-fallback')) {
      const canvas = this.textures.createCanvas('troop-fallback', 2, 2);
      if (canvas) {
        const ctx = canvas.getContext();
        ctx.clearRect(0, 0, 2, 2);
        canvas.refresh();
      }
    }
    const world = this.worldBounds;
    this.terrainMapSize = battleMapSize(this.model.battle);
    this.terrain = this.add
      .image(world.ox, world.height / 2, 'terrain')
      .setDisplaySize(world.width * TERRAIN_SCALE, world.height * TERRAIN_SCALE)
      .setDepth(-1000);
    this.groundMarks = this.add.graphics().setDepth(-850);
    this.campShadows = this.add.graphics().setDepth(-840);
    this.detail = this.add.graphics().setDepth(5000);
    this.detailBars = new BarBatcher(this, 5000.01);
    // Attacker bars share the defender bar layer so flyers (7500 band) never cover them.
    this.defenderMarkers = this.add.graphics().setDepth(7600);
    this.defenderBarBatch = new BarBatcher(this, 7600.01);
    this.unitBars = this.add.graphics().setDepth(7600);
    this.unitBarBatch = new BarBatcher(this, 7600.02);
    // Selection, footprint and grid overlays sit above home flying camp units (6500).
    this.overlay = this.add.graphics().setDepth(6600);
    this.shapes = new ShapeAtlas(this, 'scene-shapes');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.shapes.destroy();
      this.detailBars?.destroy();
      this.defenderBarBatch?.destroy();
      this.unitBarBatch?.destroy();
      this.detailBars = this.defenderBarBatch = this.unitBarBatch = undefined;
      this.floatingTextAtlas?.destroy();
      this.floatingTextAtlas = undefined;
      this.floatingTextScratch.clear();
      this.floatingTextSpare.length = 0;
      this.floatingTextActive = 0;
      this.sparkPool.length = 0;
      this.effectImagePool.length = 0;
    });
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
      (id) => !!castleSleeping(this.model, id),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.villageNativePresentation.destroy());
    this.decorationNativePresentation = new DecorationNativePresentation(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.decorationNativePresentation.destroy(),
    );
    this.recallPresentation = new NativeRecallPresentation(this, this.nativeEffectPacks, this.deferredArt);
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
      replay: false,
      offset: { x: 0, y: 0 },
    };
    this.cameraShake = new CameraShakeLayer(this.cameras.main, () => {
      if (!this.model.screenShake) {
        this.cameraShake.clear();
        return ZERO;
      }
      const battle = this.model.battle,
        replay = !!this.model.replay;
      if (!battle) return ZERO;
      const elapsed = battle.finished ? this.effectClock(battle, true) : battle.elapsed;
      if (
        shakeMemo.battle !== battle ||
        shakeMemo.elapsed !== elapsed ||
        shakeMemo.replay !== replay
      ) {
        shakeMemo.battle = battle;
        shakeMemo.elapsed = elapsed;
        shakeMemo.replay = replay;
        combineShakes(
          [
            teslaRevealShake(battle, false, replay),
            bombTowerShake(battle, false, replay),
            seekingMineShake(battle, false, replay),
            mortarShake(battle, false, replay),
            infernoShake(battle, false, replay),
            infernoDragonShake(battle, false, replay),
            fireballShake(battle, false, replay, elapsed),
            electroBootsShake(battle, false, replay, elapsed),
            meteorStaffShake(battle, false, replay, elapsed),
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
      this.clearHeroBars();
      this.villageArcherTowers.clear();
      this.archerTowerProjectiles.clear();
      this.cannonPresentation.destroy();
      this.seekingMinePresentation.destroy();
      this.cameraShake.destroy();
    });
    this.drawField();
    this.cameras.main.setBackgroundColor('#50683d');
    this.resetCamera();
    const onResize = () => {
      this.resourceFlights.clear();
      this.resizeCamera();
    };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.resourceFlights.clear();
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
      // Phaser emits a separate press for every mouse button, even during a drag.
      if (!p.wasTouch && (p.button !== 0 || !p.primaryDown || this.pinch)) return;
      if (this.down && this.down.pointer.wasTouch !== p.wasTouch) return;
      // A finger on the map catches a gliding camera; a second one makes the gesture a pinch,
      // which clears the pan's samples so it ends without momentum.
      this.fling.stop();
      if (this.uiBlocked || this.contextGone()) return;
      const otherTouch = p.wasTouch
        ? this.input.manager.pointers.find((other) => other !== p && other.isDown && other.wasTouch)
        : undefined;
      if (otherTouch) {
        // Consume the tap and measure the spread before the first move samples it.
        cancelGesture();
        this.pinch = {
          first: otherTouch,
          second: p,
          distance: pinchDistance(otherTouch, p),
          active: false,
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
      const held =
        this.model.editing && !this.model.editErase && !this.model.editPhotoMode && !this.model.moveAll &&
        !this.model.placement &&
        !this.model.decorationPlacement &&
        this.model.movingObstacle === null &&
        !move
          ? this.pickBuilding(world.x, world.y, grid)
          : undefined;
      this.down = {
        x: p.x,
        y: p.y,
        cx: this.cameras.main.scrollX,
        cy: this.cameras.main.scrollY,
        t: performance.now(),
        building: held
          ? { id: held.id, offsetX: held.x - grid.x, offsetY: held.y - grid.y }
          : undefined,
        artBlocked: !!this.model.battle && this.battleArtPending(),
        guideStep: this.model.guideStep,
        pointer: p,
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
      if (this.uiBlocked || (this.down && p !== this.down.pointer)) return;
      const pinch = this.pinch;
      if (pinch) {
        const { first, second, distance } = pinch;
        if (p !== first && p !== second) return;
        const dist = pinchDistance(first, second);
        // Accumulate small movements from the original span until zoom engages.
        // Phaser can dispatch both pointers with the same updated coordinates.
        if (dist === distance) return;
        if (!pinch.active && Math.abs(dist - distance) < thresholds.PINCH_THRESHOLD) return;
        pinch.active = true;
        pinch.distance = dist;
        if (distance > 0)
          this.zoomAt(
            (this.viewZoom * dist) / distance,
            (first.x + second.x) / 2,
            (first.y + second.y) / 2,
          );
        return;
      }
      this.ghostPoint = undefined;
      if (p.isDown && this.down) {
        const dx = p.x - this.down.x,
          dy = p.y - this.down.y,
          travel = Math.hypot(dx / this.scale.displayScale.x, dy / this.scale.displayScale.y);
        if (this.gesture === 'none' && travel > 7) {
          const gesture = this.classifyDrag(p);
          if (gesture !== 'pan' || !p.wasTouch || travel >= thresholds.PAN_THRESHOLD)
            this.gesture = gesture;
        }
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
        else if (this.gesture === 'drag-wall' && this.wallDragOffset && this.pointerOverCanvas(p)) {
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
      if ((!p.wasTouch && p.button !== 0) || (this.down && p !== this.down.pointer)) return;
      this.pinch = undefined;
      const gesture = this.gesture;
      this.gesture = 'none';
      const down = this.down;
      const cancelled =
        this.uiBlocked ||
        !down ||
        p.downElement !== this.game.canvas ||
        p.event.type.includes('cancel');
      // Touch keeps the canvas as its event target even when released over the HUD.
      const needsMap =
        gesture === 'drag-building' ||
        (gesture === 'none' &&
          (!!this.model.battle ||
            !!this.model.placement ||
            !!this.model.decorationPlacement ||
            this.model.movingObstacle !== null ||
            !!this.model.wallMove));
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
      if (cancelled || !droppedOnMap) {
        this.lastTap = undefined;
        return;
      }
      // A new Practice objective can select a different unit while this pointer is down.
      if (down.guideStep !== this.model.guideStep) {
        this.lastTap = undefined;
        return;
      }
      if (this.dragged || gesture !== 'none') {
        this.lastTap = undefined;
        return;
      }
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
      const pointer = this.down?.pointer;
      if (!pointer?.wasTouch || !this.model.battle || this.model.replay || this.gesture === 'pan')
        return;
      for (let i = 0; i < event.changedTouches.length; i++) {
        const point = event.changedTouches.item(i);
        if (point?.identifier !== pointer.identifier) continue;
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
      if (passive) {
        this.passiveRevision = this.model.revision;
        this.passiveCount++;
      } else {
        this.passiveCount = 0;
      }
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
    this.retryBootSounds(now);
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
      if (building.npc) continue;
      if (building.kind === 'cannon') cannons.add(building.level);
      if (building.kind === 'archertower') towers.add(building.level);
    }
    const level = this.model.state.buildings.find((b) => b.id === this.model.moving)?.level ?? 1;
    if (this.model.placement === 'cannon') cannons.add(level);
    if (this.model.placement === 'archertower') towers.add(level);
    this.cannonPresentation?.retryPages(cannons, immediate);
    this.villageArcherTowers?.retryPages(towers, immediate);
    if (towers.size && !this.archerTowerProjectiles.artReady) this.archerTowerProjectiles.prefetch();
  }
  /** Back online: every failed request is due now. */
  private retryArtNow = () => {
    for (const failure of this.failedFamilies.values()) failure.retryAt = 0;
    if (this.heavyArtRetryAt !== undefined) this.heavyArtRetryAt = 0;
    if (this.bootSoundRetryAt !== undefined) this.bootSoundRetryAt = 0;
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
        // A missing sample is retried on its own and never holds back artwork.
        const failure = (file: Phaser.Loader.File) => {
          if (!this.bootSounds.has(file.key)) failed = true;
        };
        this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
        this.load.once(Phaser.Loader.Events.COMPLETE, () => {
          this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, failure);
          if (failed)
            this.model.notify('Some village art could not load. It will retry automatically.');
          this.bindBootSounds();
          void shopTower.then(() => done(failed));
        });
        this.queueBootSounds();
        // A tower bought from the Shop draws natively from its first frame.
        const shopTower = this.villageArcherTowers.prefetchLevels([1]);
        // The village's own Cannon levels load with the batch; others load as they first draw.
        preloadCannons(
          this,
          this.model.buildings.filter((b) => b.kind === 'cannon' && !b.npc).map((b) => b.level),
          (key) => this.deferredArt.loading(key),
        );
        this.load.start();
        // Desktop visual QA can keep every family resident. Phones and production only load
        // the families something draws.
        if (EAGER_FAMILIES) void this.loadFamilies(this.deferredFamilies);
      };
      // The late-campaign bundle may own the loader; wait for it first.
      const start = () => {
        if (shutdown) return done(true);
        if (this.load.isLoading()) this.load.once(Phaser.Loader.Events.COMPLETE, kick);
        else kick();
      };
      loadCannonArt().then(start, () => done(true));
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
      .tileSprite(center.x, center.y, side * 64, side * 32, 'field-checks')
      .setTint(0x23491d)
      .setAlpha(0.065);
    configureFieldTiles(turf);
    this.add.container(0, 0, [turf]).setDepth(-900);
  }
  private campaignScenery: Phaser.GameObjects.Image[] = [];
  private updateBaseZoom() {
    const { width, height } = this.scale.canvasBounds;
    this.baseZoom = Math.max(width / 1792, height / 1195) * 1.04;
    if (width < 700) this.baseZoom = Math.max(width / 1250, height / 1400);
  }
  get minZoom() {
    return Math.min(
      this.baseZoom * 0.78,
      Math.max(
        this.scale.canvasBounds.width / this.worldBounds.width,
        this.scale.canvasBounds.height / this.worldBounds.height,
      ) * 0.95,
    );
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
  /** True while the canvas has no visible area, so the camera cannot be framed yet. */
  private get viewportEmpty() {
    const { width, height } = this.scale.canvasBounds;
    return !(width > 0 && height > 0);
  }
  resetCamera() {
    if (!this.cameras) return;
    // A background tab or collapsed pane can boot with no area; framing it would divide by
    // zero and leave the camera at NaN. The first real resize frames the village instead.
    if (this.viewportEmpty) return;
    this.cameraFramed = true;
    this.updateBaseZoom();
    this.rememberViewport();
    this.setZoom(this.baseZoom);
    const battle = this.model.battle;
    this.scoutCamera = undefined;
    if (battle && this.model.replay?.preview) {
      // Use the source scale as a ceiling. Fit the actual roofs and deployment
      // points to the space between the clock and the transport on this screen.
      const { width, height } = this.scale.canvasBounds;
      const preview = this.model.replay.preview;
      const inset = preview.equipmentSlug ? this.equipmentViewport?.() : undefined;
      const fieldTop = inset?.y ?? (preview.family === 'defense' ? 68 : 52);
      const fieldBottom = inset ? inset.y + inset.height : height - (width < 540 ? 174 : 114);
      const fieldWidth = inset?.width ?? width;
      const offsetX = (width - fieldWidth) / 2 - (inset?.x ?? 0);
      const recording = this.model.replayRecording()!;
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      const include = (x: number, y: number, radius: number, rise: number) => {
        const p = iso(x, y);
        left = Math.min(left, p.x - radius);
        right = Math.max(right, p.x + radius);
        top = Math.min(top, p.y - rise);
        bottom = Math.max(bottom, p.y + radius / 2);
      };
      for (const b of battle.buildings) {
        const half = BUILDINGS[b.kind].size / 2;
        // The extended tower and its health bar rise above a normal 3×3 roof.
        const rise = b.kind === 'spikytower' ? this.spikeBarRise + 2 : b.kind === 'wall' ? 48 : 84 + half * 44;
        include(b.x + half, b.y + half, half * WORLD.tw, rise);
      }
      for (const action of recording.actions) {
        if (!('x' in action)) continue;
        const flying = action.type === 'troop' && TROOPS[action.kind].flying;
        include(action.x, action.y, 42, flying || action.type === 'hero' ? 118 : 62);
      }
      for (const hero of recording.initial.defendingHeroes ?? []) include(hero.x, hero.y, 44, 118);
      if (preview.petStart) include(preview.petStart.x, preview.petStart.y, 42, 96);
      if (inset) for (const guard of preview.guards ?? []) include(guard.x, guard.y, 42, 62);
      const ceiling = (preview.cameraScale ?? 1) * Math.min(width, height) / 190;
      const fit = Math.min(ceiling, (fieldWidth - 24) / (right - left), (fieldBottom - fieldTop) / (bottom - top));
      // Only the inset must fit, so the village's full-canvas minimum zoom does not apply.
      if (inset && fit > 0) this.cameras.main.setZoom(fit * this.scale.displayScale.x, fit * this.scale.displayScale.y);
      else this.setZoom(fit);
      this.cameras.main.centerOn((left + right) / 2 + offsetX / this.viewZoom,
        (top + bottom) / 2 + (height - fieldTop - fieldBottom) / (2 * this.viewZoom));
    } else if (battle && (battle.catalog === 'goblin-v1' || this.canFrameScout)) {
      // Concealed placements cannot influence the camera's center or scale.
      const points = battle.buildings
        .filter((b) => b.kind !== 'tesla' && !isTrap(b.kind))
        .flatMap((b) => {
          const size = BUILDINGS[b.kind].size;
          return [
            iso(b.x, b.y),
            iso(b.x + size, b.y),
            iso(b.x, b.y + size),
            iso(b.x + size, b.y + size),
          ];
        });
      if (!points.length) points.push(iso(MAP_SIZE / 2, MAP_SIZE / 2));
      const left = Math.min(...points.map((p) => p.x));
      const right = Math.max(...points.map((p) => p.x));
      const top = Math.min(...points.map((p) => p.y));
      const bottom = Math.max(...points.map((p) => p.y));
      const { width, height } = this.scale.canvasBounds;
      const field = this.canFrameScout ? this.scoutViewport?.() : undefined;
      const fitWidth = (width - 48) / (right - left + 64);
      // Leave room for the art above each footprint. Do not shrink a dense
      // village past the terrain limit enforced by setZoom.
      const fitHeight = field ? (field.bottom - field.top) / (bottom - top + 64) : this.baseZoom;
      this.setZoom(Math.min(this.baseZoom, fitWidth, fitHeight));
      const offset = field ? (height - field.top - field.bottom) / 2 : width < 700 ? -50 : 0;
      this.cameras.main.centerOn(
        (left + right) / 2,
        (top + bottom) / 2 - (field ? 24 : 45) + offset / this.viewZoom,
      );
    } else this.cameras.main.centerOn(896, 570);
    this.clampCamera();
    if (this.canFrameScout || this.model.replay?.preview) {
      const c = this.cameras.main;
      this.scoutCamera = {
        x: c.scrollX + c.width / 2,
        y: c.scrollY + c.height / 2,
        zoom: this.viewZoom,
      };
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
    const row = this.model.wallMove;
    this.keyCursor = this.cursorTile(Math.floor(row?.x ?? centre.x), Math.floor(row?.y ?? centre.y));
    this.afterCursorMove();
    return this.keyCursor;
  }
  moveKeyCursor(dx: number, dy: number) {
    if (!this.keyCursor) return null;
    this.keyCursor = this.cursorTile(this.keyCursor.x + dx, this.keyCursor.y + dy, this.keyCursor);
    this.afterCursorMove();
    return this.keyCursor;
  }
  private cursorTile(x: number, y: number, previous?: { x: number; y: number }) {
    const battle = this.model.battle;
    const size = battleMapSize(battle);
    if (battle?.spellCastMargin && this.model.activeSpell && !this.model.replay) {
      if (spellTargetInBounds(x + 0.5, y + 0.5, size, battle.spellCastMargin)) return { x, y };
      if (previous) return previous;
    }
    const clamp = (v: number) => Math.min(size - 1, Math.max(0, v));
    return { x: clamp(x), y: clamp(y) };
  }
  private afterCursorMove() {
    const cursor = this.keyCursor!;
    if (this.model.wallMove) this.model.previewWallMove(cursor.x, cursor.y);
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
    if (
      this.model.placement ||
      this.model.decorationPlacement ||
      this.model.movingObstacle !== null
    )
      this.updateGhost(this.pointerScreen());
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
  private buildingAt(x: number, y: number) {
    return this.model.buildings.find((b) => {
      const size = BUILDINGS[b.kind].size;
      return (
        this.model.visibleBuilding(b) && x >= b.x && x < b.x + size && y >= b.y && y < b.y + size
      );
    });
  }
  /** What stands on a tile: the building or obstacle covering it, if any. */
  private occupant(x: number, y: number) {
    const building = this.buildingAt(x, y);
    if (building) return { building };
    const obstacle = this.visibleObstacles.find((o) => {
      const size = OBSTACLES[o.kind].size;
      return x >= o.x && x < o.x + size && y >= o.y && y < o.y + size;
    });
    if (obstacle) return { obstacle };
    const decoration = this.visibleDecorations.find((d) => {
      const size = PLACED_OBJECTS[d.kind].size;
      return x >= d.x && x < d.x + size && y >= d.y && y < d.y + size;
    });
    return decoration ? { decoration } : {};
  }
  /** A short description of the cursor tile, for the HUD to announce. */
  describeKeyCursor() {
    const cursor = this.keyCursor;
    if (!cursor) return 'Map cursor off';
    if (this.model.wallMove)
      return `Tile ${cursor.x + 1}, ${cursor.y + 1}: ${this.model.wallPlacementIssue ?? 'wall row ready to place'}`;
    const target = this.placementTarget();
    if (target)
      return `Tile ${cursor.x + 1}, ${cursor.y + 1}: ${target.valid ? 'clear ground' : target.issue === 'edge' ? 'outside placement area' : 'blocked'}`;
    const battle = this.model.battle;
    const spell = battle && !this.model.replay && this.model.activeSpell;
    if (spell && !spellTargetInBounds(cursor.x + 0.5, cursor.y + 0.5, battleMapSize(battle)))
      return `${SPELLS[spell].name} target outside the battlefield at ${cursor.x + 0.5}, ${cursor.y + 0.5}`;
    const { building, obstacle, decoration } = this.occupant(cursor.x, cursor.y);
    const what = building
      ? `${BUILDINGS[building.kind].name} level ${building.level}`
      : obstacle
        ? OBSTACLES[obstacle.kind].name
        : decoration
          ? PLACED_OBJECTS[decoration.kind].name
          : spell
            ? `${SPELLS[spell].name} target`
            : battle && this.model.deployBlocked(cursor.x + 0.5, cursor.y + 0.5)
              ? 'no deploying here'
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
      this.placeBuilding(x, y);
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
      if (this.model.replay) {
        this.inspectReplayDefense(this.occupant(x, y).building);
        return;
      }
      if (this.model.activeSpell) {
        if (this.model.castSpell(x + 0.5, y + 0.5)) this.castFeedback();
        return;
      }
      if (
        !this.model.battle.started &&
        this.model.deployBlocked(x + 0.5, y + 0.5) &&
        this.inspectBattleDefense(this.occupant(x, y).building)
      )
        return;
      if (this.model.deploymentSelected && this.model.deploy(x + 0.5, y + 0.5))
        this.deployFeedback();
      return;
    }
    if (this.pickChargeTarget(x, y)) return;
    const { building, obstacle, decoration } = this.occupant(x, y);
    if (this.model.editErase) {
      if (building) this.model.storeBuildings(building.id);
      return;
    }
    if (decoration) this.model.selectDecoration(decoration.id);
    else this.model.selected = building?.id ?? (obstacle ? -obstacle.id : null);
    this.model.changed();
    this.onSelect();
  }
  // Replay inspection is independent of deployment zones and the recorded
  // player's selection. Empty ground dismisses the viewer's range overlay.
  private inspectReplayDefense(building?: Building) {
    if (this.model.replay?.seeking || this.model.goblinRaid) return;
    if (this.inspectBattleDefense(building) || this.model.selected === null) return;
    this.model.selected = null;
    this.model.changed();
  }
  private inspectBattleDefense(building?: Building) {
    const inspection = battleDefenseInspection(this.model, building);
    if (!inspection) return false;
    this.model.selected = inspection.id;
    this.model.changed();
    this.model.notify(inspection.message);
    return true;
  }
  /** Centres the camera on a building (keyboard and card navigation). */
  focusBuilding(id: number, alignCursor = false) {
    const b = this.model.buildings.find((v) => v.id === id);
    if (!b) return;
    const size = BUILDINGS[b.kind].size,
      p = iso(b.x + size / 2, b.y + size / 2);
    this.cameras.main.centerOn(p.x, p.y);
    this.clampCamera();
    if (alignCursor && this.keyCursor) {
      this.keyCursor = { x: b.x, y: b.y };
      this.drawKeyCursor();
    }
  }
  /** Centre the map on the exact obstacle selected from the inventory. */
  focusObstacle(id: number, alignCursor = false) {
    const obstacle = this.model.obstacles.find((o) => o.id === id);
    if (!obstacle) return;
    this.focusVillageObject(obstacle, OBSTACLES[obstacle.kind].size, alignCursor);
  }
  focusVillageObject(obstacle: { x: number; y: number }, size: number, alignCursor = false) {
    const p = iso(obstacle.x + size / 2, obstacle.y + size / 2);
    this.cameras.main.centerOn(p.x, p.y);
    this.clampCamera();
    if (alignCursor && this.keyCursor) {
      this.keyCursor = { x: obstacle.x, y: obstacle.y };
      this.drawKeyCursor();
    }
  }
  /** Restore the village view against the current viewport after a raid or replay. */
  private restoreHomeCamera() {
    const view = this.homeCamera;
    if (!view || this.viewportEmpty) return;
    this.homeCamera = undefined;
    this.updateBaseZoom();
    this.rememberViewport();
    this.setZoom(view.zoom);
    this.cameras.main.centerOn(view.x, view.y);
    this.clampCamera();
  }
  private resizeCamera() {
    // A new viewport invalidates both a held press and a pending rapid tap.
    this.cancelMapGesture();
    const c = this.cameras.main;
    // Phaser has resized the viewport, but scroll still refers to its previous size.
    const x = c.scrollX + this.cameraViewport.width / 2;
    const y = c.scrollY + this.cameraViewport.height / 2;
    const zoom = this.viewZoom;
    if (this.viewportEmpty) {
      // Nothing to frame yet; keep the last view.
    } else if (this.mode === 'home' && this.homeCamera) {
      this.restoreHomeCamera();
    } else if (this.atOpeningView(x, y, zoom)) {
      // Keep automatic framing through rotation only until the player moves the camera.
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
    const maxZoom = this.model.replay?.preview ? Math.max(2, this.baseZoom * 2) : this.baseZoom * 2;
    const zoom = Phaser.Math.Clamp(value, this.minZoom, maxZoom);
    this.cameras.main.setZoom(zoom * this.scale.displayScale.x, zoom * this.scale.displayScale.y);
    this.clampCamera();
  }
  /** Zooms so the world point under screen point (x, y), in canvas pixels, stays under it. */
  zoomAt(value: number, x: number, y: number) {
    const c = this.cameras.main;
    const worldX = c.scrollX + c.width / 2 + (x - c.width / 2) / c.zoomX,
      worldY = c.scrollY + c.height / 2 + (y - c.height / 2) / c.zoomY;
    this.setZoom(value);
    c.scrollX = worldX - c.width / 2 - (x - c.width / 2) / c.zoomX;
    c.scrollY = worldY - c.height / 2 - (y - c.height / 2) / c.zoomY;
    this.clampCamera();
  }
  zoomBy(delta: number) {
    this.setZoom(this.viewZoom * delta);
  }
  clampCamera() {
    // A fixed inset view can legitimately put the canvas center beyond the map.
    if (this.model.replay?.preview?.equipmentSlug) return;
    const c = this.cameras.main,
      vw = c.width / c.zoomX,
      vh = c.height / c.zoomY;
    // Practice layouts can reach the bottom corner behind the deployment tray.
    // Keep the same painted margin after the first drop to avoid a camera jump.
    const useSurround = !!this.model.practiceGuide || (!!this.model.battle?.practice && !this.model.replay);
    const bounds = cameraBounds(this.worldBounds, vw, vh, useSurround);
    c.centerOn(
      Phaser.Math.Clamp(c.scrollX + c.width / 2, bounds.left, bounds.right),
      Phaser.Math.Clamp(c.scrollY + c.height / 2, bounds.top, bounds.bottom),
    );
  }
  /** A touch may round a legal half-tile center onto the blocked side of
   * the line. Only recover that center if it projects to the same CSS pixel
   * and passes the unchanged placement check. Never move an already legal hit. */
  private deploymentPoint(pointer: Phaser.Input.Pointer, grid = this.gridAtPointer(pointer)) {
    const blocked = this.model.deployBlocked(grid.x, grid.y);
    if (!pointer.wasTouch || !blocked) return { ...grid, blocked };
    const x = Math.round(grid.x * 2) / 2;
    const y = Math.round(grid.y * 2) / 2;
    const dx = x - grid.x;
    const dy = y - grid.y;
    const screenX = Math.abs(dx - dy) * (WORLD.tw / 2) * this.viewZoom;
    const screenY = Math.abs(dx + dy) * (WORLD.th / 2) * this.viewZoom;
    return Math.max(screenX, screenY) <= 0.501 && !this.model.deployBlocked(x, y)
      ? { x, y, blocked: false }
      : { ...grid, blocked: true };
  }
  /** Decides once per gesture whether a drag pans, deploys, or moves a building. */
  private classifyDrag(p: Phaser.Input.Pointer): 'pan' | 'deploy' | 'drag-building' | 'drag-wall' {
    if (this.model.wallMove) return this.wallDragOffset ? 'drag-wall' : 'pan';
    if (this.model.editing && this.down?.building?.id != null) return 'drag-building';
    if (this.canHoldDeploy()) {
      // A deliberate press then drag paints troops; a quick flick still pans.
      const deliberate = performance.now() - (this.down?.t ?? 0) >= 160;
      if (deliberate && !this.deploymentPoint(p).blocked) return 'deploy';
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
      (this.model.activeSquad
        ? !!b.remaining[this.model.activeSquad]
        : this.model.troopSelected && this.model.troopRemaining(this.model.activeTroop) > 0) &&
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
    if (now - down.t < HOLD_DEPLOY_DELAY_MS || now < this.holdNext || !this.canHoldDeploy()) return;
    let pressed = 0;
    for (const pointer of this.input.manager.pointers) if (pointer.isDown) pressed++;
    if (pressed !== 1) return;
    if (this.gesture === 'none') {
      // The release must not also count as a tap.
      this.gesture = 'deploy';
      this.dragged = true;
      this.lastTap = undefined;
    }
    // activePointer can switch to a hovering mouse while a finger is still held.
    const pointer = down.pointer;
    const held = now - down.t - HOLD_DEPLOY_DELAY_MS;
    this.holdNext =
      now + Math.max(HOLD_DEPLOY_FASTEST_MS, HOLD_DEPLOY_FIRST_MS - held * HOLD_DEPLOY_RAMP);
    if (!this.pointerOverCanvas(pointer)) return;
    this.streamDeploy(pointer, false);
  }
  private dragDeploy(p: Phaser.Input.Pointer) {
    if (!this.canHoldDeploy() || !this.pointerOverCanvas(p)) return;
    this.streamDeploy(p, true);
  }
  private streamDeploy(p: Phaser.Input.Pointer, moving: boolean) {
    const down = this.down;
    if (!down) return;
    const { x, y, blocked } = this.deploymentPoint(p);
    if (blocked) {
      // One warning on entry. The finger can slide back onto open ground
      // without releasing, and a long hold must not repeat the sound.
      if (!down.boundaryWarned) {
        down.boundaryWarned = true;
        this.model.notify(DEPLOYMENT_BOUNDARY_WARNING);
        this.invalidDeployment(x, y);
      }
      return;
    }
    down.boundaryWarned = false;
    if (moving && Math.hypot(x - this.lastDeploy.x, y - this.lastDeploy.y) < 0.75) return;
    if (this.model.deploy(x, y)) {
      this.lastDeploy = { x, y };
      this.model.selected = null;
      this.recordDeployRipple(x, y);
      this.deployFeedback();
    }
  }
  private invalidDeployment(x: number, y: number) {
    this.lastTap = undefined;
    this.invalidDrop = { x, y, at: performance.now() };
    this.audio.playInvalid();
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
      !this.pointerOverCanvas(p),
    );
  }
  private tap(p: Phaser.Input.Pointer) {
    if (this.model.editPhotoMode || this.model.moveAll) return;
    const world = this.cameras.main.getWorldPoint(p.x, p.y);
    let grid = uniso(world.x, world.y);
    if (this.pickChargeTarget(grid.x, grid.y, world)) return;
    if (this.model.wallMove) {
      this.model.previewWallMove(Math.floor(grid.x), Math.floor(grid.y));
      return;
    }
    if (this.model.placement) {
      this.placeBuilding(Math.floor(grid.x), Math.floor(grid.y));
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
      if (this.model.replay) {
        this.inspectReplayDefense(this.pickBuilding(world.x, world.y, grid));
        return;
      }
      const reviveHero = this.reviveTargets.pick(world.x, world.y, this.cameras.main.zoom);
      if (reviveHero) {
        if (this.model.castReviveOnHero(reviveHero)) this.castFeedback();
        return;
      }
      if (this.model.activeSpell) {
        if (this.model.castSpell(grid.x, grid.y)) this.castFeedback();
        return;
      }
      const point = this.model.deploymentSelected
        ? this.deploymentPoint(p, grid)
        : { ...grid, blocked: this.model.deployBlocked(grid.x, grid.y) };
      grid = point;
      if (point.blocked && this.inspectBattleDefense(this.pickBuilding(world.x, world.y, grid))) {
        this.lastTap = undefined;
        return;
      }
      if (!this.model.deploymentSelected) return;
      // Rapid taps batch individual troops. A squad tap already deploys a full formation.
      const now = performance.now();
      const kind =
        this.model.activeHero || this.model.activeHeroKind ? null : this.model.activeSquad ?? this.model.activeTroop;
      const step = this.model.guideStep;
      const lastTap = this.lastTap;
      const repeat =
        !this.model.activeSquad &&
        lastTap?.kind === kind &&
        now - lastTap.t < 380 &&
        Math.hypot(grid.x - lastTap.x, grid.y - lastTap.y) < 1.4;
      const placed = repeat
        ? this.model.deployMany(grid.x, grid.y, 4)
        : Number(this.model.deploy(grid.x, grid.y));
      if (placed) {
        this.model.selected = null;
        this.lastTap = kind && step === this.model.guideStep
          ? { kind, x: grid.x, y: grid.y, t: now }
          : undefined;
        this.recordDeployRipple(grid.x, grid.y);
        this.deployFeedback();
      } else {
        this.lastTap = undefined;
        if (point.blocked) this.invalidDeployment(grid.x, grid.y);
      }
      return;
    }
    const hit = this.pickBuilding(world.x, world.y, grid);
    if (this.model.editErase) {
      if (hit && this.model.storeBuildings(hit.id)) this.audio.playBuilding(hit.kind, 'pickup');
      return;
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
  /** Shared mouse/touch placement feedback; native defense sounds come from model events. */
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
  /** Drives the placement ghost from a DOM drag that Phaser never sees. */
  trackGhost(clientX: number, clientY: number) {
    // A DOM drag owns the next target. Remove the old pair before hit
    // testing so its Cancel button cannot intercept the new drop point.
    if (!this.ghostPoint && this.lastGhostTile) {
      this.lastGhostTile = undefined;
      this.notifyGhostScreen();
    }
    this.ghostPoint = this.canvasPoint(clientX, clientY);
    this.updatePlacementPreview(this.ghostPoint);
  }
  releaseGhost() {
    this.ghostPoint = undefined;
  }
  private updatePlacementPreview(p: { x: number; y: number }) {
    const preview = this.updateGhost(p);
    if (preview && preview.issue !== 'hud') this.lastGhostTile = preview;
    this.notifyGhostScreen();
    return preview;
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
   * The outline of the structure exclusion zone. Cached until a structure falls or reveals.
   */
  private battleBoundary() {
    const b = this.model.battle;
    if (!b) return [];
    const mapSize = battleMapSize(b);
    // Numeric revision instead of joining every building id into a string per frame.
    // Stage index included: two stages can share building ids and building counts.
    let signature = ((b.index * 2654435761) ^ mapSize) | 0;
    for (const v of b.buildings) {
      if (v.hp <= 0 || v.kind === 'wall' || isTrap(v.kind)) continue;
      if (!this.model.visibleBuilding(v)) continue;
      // HP magnitude never changes the outline (only aliveness matters, covered
      // by the skip above); keying on it rebuilt the outline on every hit.
      // Concealment matters instead: deployBlocked excludes buried Teslas, and a
      // reveal changes the outline without any HP change.
      signature = ((signature * 31 + v.id) | 0) ^ (concealedTesla(b, v) ? 1 : 0);
    }
    for (const post of b.heroBanners ?? [])
      signature = (signature * 31 + post.x * mapSize + post.y) | 0;
    if (signature === this.boundary.signature) return this.boundary.edges;
    const footprints = b.buildings
      .filter((v) => v.hp > 0 && v.kind !== 'wall' && !isTrap(v.kind) && !concealedTesla(b, v))
      .map((v) => ({ x: v.x, y: v.y, size: BUILDINGS[v.kind].size }));
    for (const { x, y } of b.heroBanners ?? []) footprints.push({ x, y, size: BANNER_SIZE });
    const edges = deploymentBoundary(footprints, mapSize, this.blockedGrid);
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
    if (usesDrillBody(b))
      return darkDrillBounds(
        b,
        this.model.reducedMotion ? 0 : (this.model.battle?.elapsed ?? this.renderClock / 1000),
      );
    const sample =
      b.kind === 'inferno'
        ? infernoBounds
        : b.kind === 'clancastle'
          ? castleBounds
          : b.kind === 'cannon' && !b.npc
            ? cannonBounds
            : b.kind === 'mortar'
              ? mortarBounds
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
    const state =
      b.hp <= 0 ? 'ruin' : b.constructing ? 'constructing' : b.upgradeEnd ? 'upgrading' : 'setup';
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
    // In a dense layout a neighboring roof can extend over the center of
    // another building. Prefer the occupied tile in Edit and for ground traps.
    const ground = this.buildingAt(grid.x, grid.y);
    if (ground && (this.model.editing || isTrap(ground.kind))) return ground;
    const sorted = this.model.buildings
      .filter((b) => b.kind !== 'wall' && this.model.visibleBuilding(b))
      .sort((a, b) => b.x + b.y - (a.x + a.y));
    for (const b of sorted) {
      const im = this.sprites.get(b.id);
      const bounds = this.nativeBuildingBounds(b);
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
    return ground;
  }
  // Home presentation uses the next raid's boosted tiers. Once a raid starts,
  // keep its recorded levels even after a potion expires or during replay.
  private armyArtLevel(kind: TroopKind) {
    return this.model.battle || !Object.hasOwn(TROOP_SOURCE, kind)
      ? this.model.troopLevel(kind)
      : this.model.armyLevel(kind);
  }
  private heroSummonArt() {
    return heroSummonLevels(this.model.battle?.nativeHeroes ?? this.model.heroSetups(), (kind) =>
      this.armyArtLevel(kind as TroopKind),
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
      for (const kind of armyBodies(army)) wanted.add(kind);
    }
    if (
      this.model.battle?.nativeFrostmites &&
      this.model.battle.nativeHeroes?.some((hero) => hero.pet?.kind === 'frosty')
    )
      wanted.add('frostmite');
    for (const child of carriedMiteArt(this.model.battle)) wanted.add(child);
    if (
      (!this.model.battle || this.model.battle.nativeSuperHogSplit) &&
      (wanted.has('superhogrider') || summons.has('superhogrider'))
    ) {
      wanted.add('superhog');
      wanted.add('superrider');
    }
    // Include the carried tier even when the only copies are inside squads
    // and a Puppet or siege cargo supplies a different level of the same troop.
    for (const kind of wanted) {
      const parent =
        kind === 'superhog' || kind === 'superrider'
          ? 'superhogrider'
          : Object.hasOwn(MITE_SPAWN_PARENTS, kind)
            ? MITE_SPAWN_PARENTS[kind as keyof typeof MITE_SPAWN_PARENTS]
            : kind;
      const level = this.armyArtLevel(parent as TroopKind);
      const tiers = summons.get(kind);
      if (tiers) tiers.push(level);
      else summons.set(kind, [level]);
    }
    return spawnedTroopArtLevels(summons, {
      researchedLevel: (kind) => this.armyArtLevel(kind),
      siegeBarracksTroops: !this.model.battle || !!this.model.battle.nativeSiegeBarracksTroops,
    });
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
      if (defender.kind === 'hero' || defender.kind === 'guardian')
        wanted.add(defenderArtKey(defender));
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
        this.troopNativePresentation?.releaseExcept(troopArtKeys(demand));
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
    if (this.model.reducedMotion) this.resourceFlights.clear();
    const mode = this.model.battle ? 'battle' : 'home';
    if (mode !== this.mode || this.renderedBattle !== this.model.battle) {
      if (this.mode === 'home' && mode === 'battle' && this.cameraFramed && !this.homeCamera) {
        const c = this.cameras.main;
        this.homeCamera = {
          x: c.scrollX + this.cameraViewport.width / 2,
          y: c.scrollY + this.cameraViewport.height / 2,
          zoom: this.viewZoom,
        };
      }
      this.lastTap = undefined;
      // A retry starts on the same guide step, but its camera has been framed afresh.
      this.guideFocus = '';
      this.onGuideScreen?.(null);
      this.combatEffects.clear();
      this.clearBuildingPresentations();
      this.garrisonPresentation.clear();
      this.villageNativePresentation.releaseExcept([
        ...this.model.state.buildings,
        ...this.model.buildings,
      ], mode === 'battle');
      // Fetch every native pack the new village draws now, while scouting, rather than as each
      // building first scrolls into view (which swapped fallback sprites to native art in view).
      void prefetchVillageArt(this.model.buildings);
      if (mode === 'battle' && !reduced)
        this.nativeProjectiles.prefetch(
          this.model.buildings
            .flatMap((b) => {
              if (b.kind === 'airdefense') return [airDefenseProjectileName(b.level)];
              if (b.kind === 'airbomb' && !b.npc) return [airBombProjectileName(b.level)];
              if (b.kind === 'spikytower') return [spikeStats(b.level).projectile];
              if (b.kind === 'firecrackertower') return [nativeWeapon(b.kind, b.level)!.projectile];
              return [];
            }),
        );
      if (this.cannonPresentation.artReady)
        void this.cannonPresentation.prefetchLevels(
          this.model.buildings.filter((b) => b.kind === 'cannon' && !b.npc).map((b) => b.level),
        );
      void this.villageArcherTowers.prefetchLevels(
        this.model.buildings.filter((b) => b.kind === 'archertower').map((b) => b.level),
      );
      void this.prefetchDeferredArt(this.model.buildings);
      this.brooch.clear();
      for (const hero of this.model.battle?.nativeHeroes ?? []) {
        void this.deferredArt.request(heroKey(hero.kind), heroPortraitImage(hero.kind));
        if (hero.items.some((item) => item.slug === 'blizzard-axe'))
          prefetchBlizzard(this.deferredArt);
        if (hero.items.some((item) => item.slug === 'shield-brooch'))
          this.brooch.prefetch(this.deferredArt);
        if (hero.items.some((item) => item.slug === 'cosmic-portal'))
          this.recallPresentation.prefetchPortal();
      }
      if (this.model.battle?.carried.heroic) prefetchHeroicField(this.deferredArt);
      // Reuse village sheets. A replay or a supplied army may need other tiers.
      const scouting = this.model.battle;
      if (scouting) this.unitBarBatch?.prepareTroops();
      if (scouting?.nativeHeroes?.length || scouting?.hero) heroBarReady(this.deferredArt);
      if (scouting) for (const kind of armyBodies(scouting.remaining)) {
        const sheet = unitSheet(kind, scouting.troopLevels?.[kind as TroopKind] ?? 1);
        if (sheet) this.deferredArt.has(sheet.key, sheet.url, sheet.frames);
      }
      this.troopNativePresentation.clear();
      this.heroNativePresentation.clear();
      this.clearHeroBars();
      // Battle art accumulates forever otherwise: drop packs the new mode
      // cannot use (prefetch re-warms the rest before first deploy).
      {
        // The carried army and hero lineup stay warm too: the prefetch below would
        // otherwise fetch and decode them again right after they were dropped.
        const battle = mode === 'battle' ? this.model.battle : null;
        const keepTroops = troopArtKeys(this.wantedTroopArtLevels());
        if (battle) {
          for (const u of battle.units)
            keepTroops.add(troopArtKey(u.kind, u.level ?? battle.troopLevels?.[u.kind as TroopKind] ?? 1));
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
      this.effectTimeline.clear();
      this.resourceFlights.clear();
      const keepCamera = !!this.model.replay && this.renderedReplay === this.model.replay;
      this.renderedReplay = this.model.replay;
      this.renderedBattle = this.model.battle;
      const showScenery = this.renderedBattle?.practice && !this.renderedReplay &&
        this.model.state.settings.hideBattleDecorations === false;
      this.practiceObstacles = showScenery ? this.model.obstacles.map(o => ({ ...o })) : [];
      this.practiceDecorations = showScenery
        ? this.model.decorations.filter(d => !PLACED_OBJECTS[d.kind].defender).map(d => ({ ...d }))
        : [];
      this.cameraShake.clear();
      // Short-lived combat effects must not survive a jump to an earlier timeline.
      const troops = new Set(this.unitSprites.values());
      for (const object of [...this.children.list]) {
        const display = object as Phaser.GameObjects.Image;
        if (
          display.depth >= 7000 &&
          !troops.has(display) &&
          object !== this.defenderMarkers &&
          object !== this.unitBars &&
          object !== this.defenderBarBatch?.mesh &&
          object !== this.unitBarBatch?.mesh
        ) {
          this.tweens.killTweensOf(display);
          display.destroy();
        }
      }
      for (const im of this.campaignScenery) im.destroy();
      this.campaignScenery = [];
      for (const o of this.model.battle?.scenery ?? []) {
        const art = sceneryArt(o.data),
          p = iso(o.x + art.size / 2, o.y + art.size / 2);
        const im = this.add
          .image(p.x, p.y, '__DEFAULT')
          .setOrigin(0.5, 225 / 256)
          .setDepth(p.y)
          .setData('nativeScenery', o.data)
          .setAlpha(NATIVE_SCENERY[o.data].faded ? 0.5 : 1)
          .setVisible(false);
        this.campaignScenery.push(im);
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
      this.wallBodies.clear();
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
      else if (!keepCamera) this.resetCamera();
    }
    this.prefetchArmyArt();
    const obstacles = this.visibleObstacles;
    const obstacleIds = new Set(obstacles.map((o) => o.id));
    for (const [id, im] of this.obstacleSprites) {
      if (!obstacleIds.has(id)) {
        im.destroy();
        this.obstacleSprites.delete(id);
      }
    }
    for (const o of obstacles) {
      const d = OBSTACLES[o.kind],
        p = iso(o.x + d.size / 2, o.y + d.size / 2);
      let im = this.obstacleSprites.get(o.id);
      if (!im) {
        im = this.add.image(p.x, p.y, '__DEFAULT');
        this.obstacleSprites.set(o.id, im);
      }
      this.styleObstacle(im, d).setPosition(p.x, p.y).setDepth(p.y);
      im.setAlpha(o.removeEnd ? 0.65 : this.model.movingObstacle === o.id ? 0.4 : 1);
    }
    this.syncDecorations();
    this.syncChargeEffects();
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
      this.updateGhost(this.pointerScreen());
    } else {
      this.ghost?.destroy();
      this.ghost = undefined;
    }
    if (this.model.decorationPlacement) {
      this.decorationGhost ??= this.add.image(0, 0, '__DEFAULT').setDepth(6600);
      this.styleDecoration(this.decorationGhost, this.model.decorationPlacement);
      this.updateGhost(this.pointerScreen());
    } else {
      this.decorationGhost?.destroy();
      this.decorationGhost = undefined;
    }
    const moving = this.model.obstaclePreview;
    if (moving) {
      const d = OBSTACLES[moving.kind];
      this.obstacleGhost ??= this.add.image(0, 0, '__DEFAULT').setDepth(6600);
      this.styleObstacle(this.obstacleGhost, d);
      this.updateGhost(this.pointerScreen());
    } else {
      this.obstacleGhost?.destroy();
      this.obstacleGhost = undefined;
    }
    this.syncWalls();
    this.syncWallPreview();
    this.drawRuinGround();
    this.syncCampUnits();
    this.lastRevision = this.model.revision;
    this.passiveCount = 0;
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
    const deferredNative = b.kind === 'xbow' || (b.kind === 'cannon' && !b.npc);
    if (
      ((b.kind === 'clancastle' && !hasVillageNativeArt(b.kind, b.level)) ||
        b.kind === 'xbow' ||
        (b.kind === 'darkstorage' && !hasVillageNativeArt(b.kind, b.level)) ||
        b.kind === 'tesla' ||
        b.kind === 'bombtower' ||
        b.kind === 'wizardtower' ||
        b.kind === 'airsweeper' ||
        b.kind === 'mortar' ||
        (b.kind === 'cannon' && !b.npc) ||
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
    im.clearTint();
    if (b.hp <= 0) {
      this.renderRuin(b, im);
    }
    if ((b.kind === 'clancastle' && !hasVillageNativeArt(b.kind, b.level)) ||
        b.kind === 'inferno' || usesDrillBody(b)) im.setAlpha(0);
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
    if (
      this.model.battle ||
      this.model.editPhotoMode || this.model.editErase || this.model.editWallsOnly || this.model.moveAll ||
      b.id === this.model.moving ||
      !isCollector(b.kind) ||
      b.constructing ||
      b.upgradeEnd ||
      b.hp <= 0
    )
      return this.removeBubble(b.id);

    const state = collectionIndicator(b.kind, b.level, b.stored, b.supercharge);
    if (!state) return this.removeBubble(b.id);
    const frame = indicators.frames[b.kind][state === 'full' ? 1 : 0].index;
    let c = this.bubbles.get(b.id);
    if (!c) {
      c = this.add.image(p.x, p.y, 'collection', frame).setInteractive();
      c.on('pointerup', () => {
        if (this.dragged || this.uiBlocked || this.model.placement || this.model.editPhotoMode || this.model.moveAll) return;
        this.model.collect(b.id);
      });
      this.bubbles.set(b.id, c);
    } else if (Number(c.frame.name) !== frame) {
      c.setFrame(frame);
    }
    const y =
      usesDrillBody(b)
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
  }
  /** Standing height of a building's body, for projectile anchors; one bounds call per kind. */
  private intactHeight(b: Building, im: Phaser.GameObjects.Image) {
    const intact = { ...b, hp: 1, constructing: false, upgradeEnd: undefined };
    const span = (bounds: readonly number[]) => bounds[3] - bounds[1];
    if (b.kind === 'archertower' && (!this.model.battle || this.model.battle.nativeArcherTowers))
      return span(villageArcherTowerBounds(intact, 0));
    if (usesDrillBody(b)) return span(darkDrillBounds(intact, 0));
    if (b.kind === 'inferno') return span(infernoBounds(b.level, 'setup', 0, b.infernoMode));
    if (b.kind === 'clancastle') return span(castleBounds(b.level));
    if (b.kind === 'cannon' && !b.npc) return span(cannonBounds(b.level));
    if (b.kind === 'mortar') return span(mortarBounds(b.level));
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
      if (!isCollector(b.kind)) continue;
      const im = this.sprites.get(b.id);
      if (!im) continue;
      const d = BUILDINGS[b.kind];
      this.syncBubble(b, iso(b.x + d.size / 2, b.y + d.size / 2), im);
    }
    this.lastRevision = this.model.revision;
    this.passiveCount = 0;
    this.syncCount++;
  }
  /**
   * Whether every change since the last sync was a passive battle event: deploys (the sprite
   * pass creates unit sprites itself) or sprung traps. Only trap sprites need restyling then.
   */
  private battlePassiveOnly() {
    const delta = this.model.revision - this.lastRevision;
    return (
      !!this.model.battle &&
      this.mode === 'battle' &&
      this.passiveRevision === this.model.revision &&
      delta > 0 &&
      delta === this.passiveCount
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
    this.passiveCount = 0;
  }
  /** Whether every change since the last sync was a passive resource tick at home. */
  private passiveOnly() {
    const delta = this.model.revision - this.lastRevision;
    return (
      !this.model.battle &&
      this.mode === 'home' &&
      this.passiveRevision === this.model.revision &&
      delta > 0 &&
      delta === this.passiveCount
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
    for (const im of this.campaignScenery) {
      const data = im.getData('nativeScenery');
      const native = nativeSceneryArt(data);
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
      if (native && !this.textures.exists(art.texture) && !this.deferredArt.failed(native.texture)) {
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
   * walls, camps, Cannons and registered world portraits, and the base sprite of a kind the village lacks.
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
      kind === 'cannon' ||
      (kind === 'builder' && level >= 5) ||
      !!worldOrigin(kind, level);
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
    return worldPortrait(kind, level) ?? asset(kind, texture === kind ? 1 : level);
  }
  /** Late camp decodes and the first raid can both miss the boot timing list. */
  offlineArmyArt() {
    const urls: string[] = [];
    for (const kind of this.campKinds) {
      const current = campSheet(kind, this.armyArtLevel(kind)).url;
      urls.push(current);
      // A temporary boost can expire during offline play.
      const permanent = campSheet(kind, this.model.troopLevel(kind)).url;
      if (current !== permanent) urls.push(permanent);
    }
    return urls;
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
        const { kind, level, crafted } = b;
        if (kind === 'craftingstation' && crafted) {
          const tier = craftedArtTier(crafted, b.craftedModules?.[crafted]);
          return [this.deferredArt.request(craftedTexture(crafted, tier), craftedArt(crafted, tier))];
        }
        const wanted = appearanceTexture(kind, level, b);
        if (kind === 'multigeartower')
          return [this.deferredArt.request(wanted, multiGearAsset(level, b.gearMode))];
        const requests: Promise<void>[] = [];
        const request = (key: string, atLevel: number) => {
          if (this.deferrable(kind, atLevel, key))
            requests.push(this.deferredArt.request(
              key, this.textureUrl(kind, atLevel, key, b.spellMode ?? b.spellTowerWeapon),
            ));
        };
        request(wanted, level);
        // Keep the key and level paired even when the higher level was loaded at boot.
        if (!hasLateArt(kind) && level > 1) {
          const base = appearanceTexture(kind, 1, b);
          if (base !== wanted) request(base, 1);
        }
        return requests;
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
      skeletonMode = 'ground',
      npc,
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
    // Payback's NPC explicitly names the normal level-one body. Use its retained
    // frame-zero portrait without opting the NPC into normal Cannon animation or combat.
    if (npc === 'tutorial-cannon') return this.styleBuilding(im, 'cannon', 1);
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
    const texture = appearanceTexture(kind, level, appearance);
    if (kind === 'multigeartower' && !this.deferredArt.has(texture, multiGearAsset(level, gearMode)))
      return this.blankBuilding(im, kind);
    // A level the boot did not load draws as Level 1 until its
    // sprite arrives; a kind whose base sprite has not arrived yet draws nothing.
    if (!this.deferredTexture(kind, level, texture, spellTowerWeapon) && kind !== 'cannon') {
      if (
        !hasLateArt(kind) &&
        appearanceTexture(kind, 1, appearance) !== texture
      )
        return this.styleBuilding(im, kind, 1, appearance);
      return this.blankBuilding(im, kind);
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
    const origin = worldOrigin(kind, level);
    if (origin) {
      const dy = villageOffset(BUILDINGS[kind].size);
      return im
        .setOrigin(-origin[0] / im.width, (-origin[1] - dy / VILLAGE_SCALE) / im.height)
        .setFlipX(false)
        .setScale(VILLAGE_SCALE);
    }
    if (kind === 'builder' && level >= 5 && !expandedLevel(kind, level)) {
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
    const width = BUILDINGS[kind].width * (1 + Math.min(4, level - 1) * 0.035);
    return im
      .setOrigin(0.5, 0.88)
      .setFlipX(false)
      .setDisplaySize(width, (width * im.height) / im.width);
  }
  private syncCampUnits() {
    if (this.model.battle || this.model.editWallsOnly || this.model.moveAll) {
      // Off the display list, not just hidden: a big army's camp sprites otherwise sit in
      // every battle frame's depth sort and visibility scan.
      for (const im of this.ambientUnits) {
        im.setVisible(false);
        if (im.displayList) im.removeFromDisplayList();
      }
      this.campShadows.clear();
      return;
    }
    const { army } = this.model.state;
    const buildings = this.model.buildings;
    const obstacles = this.model.obstacles;
    const signature =
      ARMY_KEYS.map((k) => army[k]).join(',') +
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
      this.campKinds.clear();
      this.ambientUnits = this.campActors.map((actor) => {
        this.campKinds.add(actor.kind);
        let im = this.campViews.get(actor.id);
        if (!im) {
          im = this.add
            .image(0, 0, 'troop-fallback')
            .setData('campActor', actor.id)
            .setData('kind', actor.kind)
            .setData('isFallback', true);
          this.campViews.set(actor.id, im);
        }
        return im.setData('campId', actor.campId);
      });
    }
    // Research can change a costume without changing the roster or its routes.
    // A later revision supersedes any earlier request, including on a save import.
    this.pendingCampSheets.clear();
    for (const kind of this.campKinds) {
      const next = campSheet(kind, this.armyArtLevel(kind));
      if (this.campSheets.get(kind) !== next) this.pendingCampSheets.set(kind, next);
    }
    this.drawCampUnits();
  }
  private drawCampUnits() {
    this.campShadows.clear();
    if (this.model.battle || this.model.editWallsOnly || this.model.moveAll) return;
    // One request per kind, including retries. Keep the old pose until the new one decodes.
    if (this.pendingCampSheets.size) {
      for (const [kind, next] of this.pendingCampSheets) {
        if (!this.deferredArt.has(next.key, next.url, next.frames)) continue;
        this.campSheets.set(kind, next);
        this.pendingCampSheets.delete(kind);
      }
    }
    const reduced = this.model.reducedMotion;
    this.campShadows.fillStyle(0x1f2a16, 0.26);
    for (let i = 0; i < this.campActors.length; i++) {
      const actor = this.campActors[i],
        im = this.ambientUnits[i];
      const pose = campPose(actor, this.campTime, this.campPoint);
      const px = WORLD.ox + (pose.x - pose.y) * 32,
        py = WORLD.oy + (pose.x + pose.y) * 16;
      const art = this.campSheets.get(actor.kind);
      if (!im.displayList) im.addToDisplayList();
      if (!art) {
        im.setVisible(false);
        this.campShadows.fillEllipse(px, py, 20, 10);
        this.campShadows.fillStyle(0xf3e9d2, 0.9);
        this.campShadows.fillCircle(px, py - 10, 3.5);
        this.campShadows.fillStyle(0x1f2a16, 0.26);
        continue;
      }
      const frame = !reduced && pose.moving
        ? Math.floor((this.campTime * 550) / art.frameMs + actor.phase * art.walkFrames) % art.walkFrames
        : art.idleFrame;
      if (im.getData('campSheet') !== art) {
        im.setTexture(art.key, frame)
          .setData('campSheet', art)
          .setOrigin(0.5, art.origin)
          .setDisplaySize(art.size, art.size)
          .setData('isFallback', false);
      } else if (Number(im.frame.name) !== frame) im.setFrame(frame);
      // Flight height, shadows and any vertical movement are in the source pose.
      im.setVisible(true).setPosition(px, py);
      const depth = TROOPS[actor.kind].flying ? 6500 : py + 1;
      if (im.depth !== depth) im.setDepth(depth);
      if (pose.facing) im.setFlipX(pose.facing < 0);
    }
  }
  private renderRuin(b: Building, im: Phaser.GameObjects.Image) {
    const p = iso(b.x + BUILDINGS[b.kind].size / 2, b.y + BUILDINGS[b.kind].size / 2);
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
        (b.kind === 'cannon' && !b.npc) ||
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
      const x = (WORLD.ox + (b.x - b.y) * 32 - rt.x) * RUIN_DECAL_SCALE,
        y = (WORLD.oy + (b.x + b.y + d.size) * 16 - rt.y) * RUIN_DECAL_SCALE;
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
      layout = ruinDecalBounds(this.model.buildings, WORLD, RUIN_DECAL_SCALE, {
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
      rt.setPosition(WORLD.left + layout.left / RUIN_DECAL_SCALE, layout.top / RUIN_DECAL_SCALE);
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
  private wallBodies = new Map<number, readonly string[]>();
  private connectWalls(tiles: ReadonlyMap<number, Building>) {
    for (const [tile, b] of tiles) {
      this.wallBodies.set(b.id, wallBodyFields(
        tiles.has(tile - 4096), tiles.has(tile - 1), tiles.has(tile + 1), tiles.has(tile + 4096), b.level,
      ));
    }
  }
  syncWalls() {
    const moving = this.model.wallMove
      ? new Set(this.model.wallMove.source.map((w) => w.id))
      : undefined;
    const tiles = new Map<number, Building>();
    for (const b of this.model.buildings)
      if (b.kind === 'wall' && b.hp > 0 && b.id !== this.model.moving && !moving?.has(b.id))
        tiles.set(b.x * 4096 + b.y, b);
    this.wallBodies.clear();
    this.connectWalls(tiles);
  }
  private syncWallPreview() {
    const preview = this.model.wallPreview;
    const ids = new Set(preview.map((b) => b.id));
    for (const [id, im] of this.wallGhosts)
      if (!ids.has(id)) {
        im.destroy();
        this.wallGhosts.delete(id);
      }
    this.movingWalls.length = 0;
    if (!preview.length) return;
    const color = this.model.wallPlacementIssue ? 0xff7272 : 0xffffff;
    // Connect only the moving row. A blocked tile can overlap a stationary post.
    const tiles = new Map<number, Building>();
    const buildings = this.buildingMap(this.model.state.buildings);
    for (const w of preview) {
      const p = iso(w.x + 0.5, w.y + 0.5);
      let im = this.wallGhosts.get(w.id);
      if (!im) {
        im = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0.88);
        this.wallGhosts.set(w.id, im);
      }
      const wall = { ...buildings.get(w.id)!, x: w.x, y: w.y };
      this.movingWalls.push(wall);
      tiles.set(w.x * 4096 + w.y, wall);
      this.styleBuilding(im, 'wall', wall.level)
        .setVisible(true)
        .setPosition(p.x, p.y)
        .setDepth(6601 + p.y / 10000)
        .setTint(color)
        .setAlpha(0.85);
    }
    this.connectWalls(tiles);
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
    const d = PLACED_OBJECTS[kind],
      { art } = d;
    const ready = this.deferredArt.has(d.texture, '/' + art.path);
    if (ready && im.texture.key !== d.texture) im.setTexture(d.texture);
    return im
      .setOrigin(art.originX, (art.originY * art.height + DECORATION_GROUND) / art.height)
      .setDisplaySize(art.width * DECORATION_SCALE, art.height * DECORATION_SCALE)
      .setVisible(ready);
  }
  private syncChargeEffects() {
    const m = this.model;
    const targets = m.battle ? [] : chargeTargets(m);
    this.chargeCandidates = m.chargeSelection === 'pick'
      ? targets.filter(t => t.item.chargeEffect === undefined) : [];
    const active = new Set<number>();
    for (const { item, key, def } of targets) {
      if (!item.chargeEffect || key === m.movingDecoration || -key === m.movingObstacle) continue;
      if (!this.deferredArt.has('charge-effect', '/' + SPARKY.assets.effect.path, SPARKY.animation))
        break;
      active.add(key);
      let effect = this.chargeEffects.get(key);
      if (!effect) {
        effect = this.add.image(0, 0, 'charge-effect', 0);
        this.chargeEffects.set(key, effect);
      }
      const p = iso(item.x + def.size / 2, item.y + def.size / 2);
      const width = def.size * 68;
      effect.setOrigin(0.5, 0.49).setPosition(p.x, p.y).setDepth(p.y - 0.5)
        .setDisplaySize(width, width * SPARKY.animation.frameHeight / SPARKY.animation.frameWidth);
    }
    for (const [key, effect] of this.chargeEffects) {
      if (active.has(key)) continue;
      effect.destroy();
      this.chargeEffects.delete(key);
    }
  }
  private pickChargeTarget(x: number, y: number, world?: { x: number; y: number }) {
    if (this.model.chargeSelection !== 'pick') return false;
    let chosen: ChargeTarget | undefined;
    for (const target of this.chargeCandidates) {
      const { key, item, def } = target;
      if (x >= item.x && x < item.x + def.size && y >= item.y && y < item.y + def.size) {
        chosen = target;
        break;
      }
      const art = key > 0 ? this.decorationSprites.get(key) : this.obstacleSprites.get(-key);
      if (world && art?.visible && art.getBounds().contains(world.x, world.y)) chosen = target;
    }
    if (chosen && this.model.reviewChargeEffect(chosen.key)) {
      this.audio.play('click');
      this.onSelect();
    }
    return true;
  }
  private bannerSprites = new Map<Phaser.GameObjects.Image, keyof typeof bannerArt.heroes>();
  private get visibleDecorations() {
    const battle = this.model.battle;
    return battle
      ? [
          ...this.practiceDecorations,
          ...(battle.heroBanners ?? []).map(({ kind, x, y }, i) => ({
            id: -i - 1,
            kind: bannerKey(kind),
            x,
            y,
          })),
        ]
      : this.model.decorations;
  }
  private syncDecorations() {
    this.bannerSprites.clear();
    const placed = this.visibleDecorations;
    const ids = new Set(placed.map((d) => d.id));
    for (const [id, im] of this.decorationSprites)
      if (!ids.has(id)) {
        im.destroy();
        this.decorationSprites.delete(id);
      }
    for (const v of placed) {
      const size = PLACED_OBJECTS[v.kind].size,
        p = iso(v.x + size / 2, v.y + size / 2);
      let im = this.decorationSprites.get(v.id);
      if (!im) {
        im = this.add.image(p.x, p.y, '__DEFAULT');
        this.decorationSprites.set(v.id, im);
      }
      this.styleDecoration(im, v.kind).setPosition(p.x, p.y).setDepth(p.y);
      const hero = PLACED_OBJECTS[v.kind].defender;
      if (hero) this.bannerSprites.set(im, hero);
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
  /** Shared snapped footprint for the ghost, its grid highlight and the HUD status. */
  placementTarget(p = this.pointerScreen()) {
    const m = this.model;
    const obstacle = m.obstaclePreview;
    const building = m.placement;
    const decoration = m.decorationPlacement;
    if (!building && !obstacle && !decoration) return undefined;
    const cursor = this.ghostPoint ? null : this.keyCursor;
    const grid = cursor ?? this.gridAtPointer(p);
    const x = Math.floor(grid.x),
      y = Math.floor(grid.y);
    const size = building
      ? BUILDINGS[building].size
      : obstacle
        ? OBSTACLES[obstacle.kind].size
        : PLACED_OBJECTS[decoration!].size;
    const interior = building || (decoration && PLACED_OBJECTS[decoration].defender);
    const min = interior ? BUILD_MIN : 0,
      max = interior ? BUILD_MAX : MAP_SIZE;
    let issue: 'hud' | 'edge' | 'occupied' | null = null;
    if (!cursor && !this.pointerOverCanvas(p)) issue = 'hud';
    else if (x < min || y < min || x + size > max || y + size > max) issue = 'edge';
    else if (
      !(building
        ? m.canPlace(building, x, y, m.moving ?? undefined)
        : obstacle
          ? m.canPlaceObstacle(obstacle.id, x, y)
          : m.canPlaceDecoration(decoration!, x, y, m.movingDecoration ?? undefined))
    )
      issue = 'occupied';
    return { x, y, size, valid: issue === null, issue };
  }
  private nativePlacement() {
    const { placement, moving, state } = this.model;
    if (!placement) return false;
    if (placement === 'darkstorage' || hasVillageNativeArt(placement)) return true;
    return moving !== null && hasVillageNativeArt(
      placement, state.buildings.find((b) => b.id === moving)?.level,
    );
  }
  /** Places the decoration or obstacle ghost on the same snapped tile as a building. */
  updateGhost(p: { x: number; y: number }) {
    const target = this.placementTarget(p);
    if (!target) return;
    const { x, y, size: s, valid } = target;
    const screen = iso(x + s / 2, y + s / 2);
    if (this.obstacleGhost && this.model.movingObstacle !== null) {
      this.obstacleGhost
        .setPosition(screen.x, screen.y)
        .setAlpha(0.8)
        .setTint(valid ? 0xffffff : 0xff7272);
      return target;
    }
    if (this.decorationGhost && this.model.decorationPlacement) {
      this.styleDecoration(this.decorationGhost, this.model.decorationPlacement)
        .setPosition(screen.x, screen.y)
        .setAlpha(0.8)
        .setTint(valid ? 0xffffff : 0xff7272);
      return target;
    }
    if (!this.ghost || !this.model.placement) return;
    this.ghost.setPosition(screen.x, screen.y);
    if (this.model.placement !== 'darkdrill') this.darkDrillPresentation.preview(undefined);
    if (this.model.placement !== 'archertower') this.villageArcherTowers.preview(undefined);
    if (this.nativePlacement()) {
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
      this.ghost.setAlpha(0.72);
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
    return target;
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
    else {
      this.drawWorld();
      const spot = this.model.practiceGuide?.spot;
      if (spot && this.onGuideScreen) {
        this.onGuideScreen(this.projectScreen(spot.x, spot.y));
      } else if (battle?.fixedArmy) this.onGuideScreen?.(null);
    }
    const troopArt = this.troopNativePresentation.artRevision;
    if (!unchanged || !live || this.interpolation.moved || this.troopArtSeen !== troopArt) {
      const interpolatedOnly = unchanged && live && this.troopArtSeen === troopArt;
      this.troopArtSeen = troopArt;
      this.drawUnits(interpolatedOnly);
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
    guideBlocked: false,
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
      grace = battle.finished && presentationLive(battle),
      guideBlocked = !!this.model.practiceGuide && (this.uiBlocked || !!this.down);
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
      // A guided step can freeze the clock while a pending touch defers framing.
      key.guideBlocked === guideBlocked &&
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
    key.guideBlocked = guideBlocked;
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
    for (const kind of armyBodies(battle.remaining)) kinds.add(kind);
    for (const child of carriedMiteArt(battle)) kinds.add(child);
    if (battle.nativeSuperHogSplit) {
      kinds.add('superhog');
      kinds.add('superrider');
    }
    const soundRoots = heroSummonLevels(battle.nativeHeroes ?? [], (kind) =>
      this.model.troopLevel(kind as TroopKind),
    );
    for (const kind of new Set(armyBodies(battle.carriedArmy ?? {})))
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
    this.invalidDrop = undefined;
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
    this.invalidDrop = undefined;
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
    ) return;
    const unit = battle.units.find((u) => u.id === fx.sourceId);
    // Actors with their own birth time already reach troopSoundCues directly.
    if (!unit || unit.spawnedAt !== undefined) return;
    const cue = troopCue(battle, unit, 'deploy', `troop:${unit.id}:deploy`, battle.elapsed);
    if (!cue) return;
    if (this.openingReplayAudio?.replay !== replay)
      this.openingReplayAudio = { replay, cues: [] };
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
      ) this.openingReplayAudio = undefined;
      else {
        opening.cues = opening.cues.filter(
          (cue) =>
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
  private visibleByKind = new Map<BuildingKind, Building[]>();
  private allDarkStoragesScratch: Building[] = [];
  private allNpcBuildingsScratch: Building[] = [];
  private visibleShrinkTrapsScratch: Building[] = [];
  private readonly emptyBuildings: Building[] = [];
  private kindBucket(kind: BuildingKind) {
    return this.visibleByKind.get(kind) ?? this.emptyBuildings;
  }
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
  private trackedSpellFallbackName(name: string | undefined) {
    name = fieldSpellPresentationName(name);
    if (
      (name === 'Overgrowth' && this.model.battle?.nativeOvergrowthCastPresentation) ||
      (name === 'Freeze' && this.model.battle?.nativeFreezeCastPresentation) ||
      (name !== undefined && this.model.battle?.nativeSpellArt?.includes(name))
    )
      return name;
    return undefined;
  }
  private trackSpellFallback(
    ring: Phaser.GameObjects.Ellipse | Phaser.GameObjects.Graphics,
    name: string | undefined,
  ) {
    const tracked = this.trackedSpellFallbackName(name);
    if (tracked) {
      ring.setData('nativeSpellFallback', tracked);
      if (tracked === 'Overgrowth') ring.setData('overgrowthFallback', true);
      this.spellFallbacks.set(ring, tracked);
    }
  }
  private drawWorld() {
    const battle = this.model.battle;
    const reduced = this.model.reducedMotion;
    const clock = battle?.elapsed ?? this.renderClock / 1000;
    if (this.chargeEffects.size) {
      const { fps, count } = SPARKY.animation;
      const frame = reduced ? 0 : Math.floor(clock * fps) % count;
      for (const effect of this.chargeEffects.values())
        if (effect.frame.name !== String(frame)) effect.setFrame(frame);
    }
    if (!reduced) for (const [image, hero] of this.bannerSprites) {
      const { width, height, fps, frames } = bannerArt.heroes[hero];
      const key = bannerKey(hero) + '-motion';
      const asset = bannerArt.assets[`${hero}-motion` as const];
      if (this.deferredArt.has(key, '/' + asset.path, { frameWidth: width, frameHeight: height })) {
        const frame = Math.floor(clock * fps) % frames;
        if (image.texture.key !== key) image.setTexture(key, frame);
        else if (image.frame.name !== String(frame)) image.setFrame(frame);
      }
    }
    this.decorationNativePresentation.render(
      battle ? this.practiceDecorations : this.model.decorations,
      clock,
      reduced,
      this.model.movingDecoration,
      iso,
      this.decorationSprites,
    );
    if (!this.nativePlacement())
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
    // One visible-building pass per frame, bucketed by kind so each presentation
    // iterates only its own family instead of scanning every wall and structure.
    const visible = this.visibleScratch;
    visible.length = 0;
    for (const bucket of this.visibleByKind.values()) bucket.length = 0;
    const allDarkStorages = this.allDarkStoragesScratch;
    allDarkStorages.length = 0;
    const allNpcBuildings = this.allNpcBuildingsScratch;
    allNpcBuildings.length = 0;
    const visibleShrinkTraps = this.visibleShrinkTrapsScratch;
    visibleShrinkTraps.length = 0;
    const allBuildings = this.model.buildings;
    for (let i = 0; i < allBuildings.length; i++) {
      const v = allBuildings[i];
      if (v.kind === 'darkstorage') allDarkStorages.push(v);
      if (v.npc !== undefined) allNpcBuildings.push(v);
      if (!this.model.visibleBuilding(v)) continue;
      visible.push(v);
      if (v.kind !== 'wall') {
        let bucket = this.visibleByKind.get(v.kind);
        if (!bucket) this.visibleByKind.set(v.kind, (bucket = []));
        bucket.push(v);
      }
      if (v.npc === 'shrink-trap') visibleShrinkTraps.push(v);
    }
    const bombTowerCues = this.drawBombTowers(this.kindBucket('bombtower'));
    const wizardTowerCues = this.wizardTowerPresentation.render(
      this.kindBucket('wizardtower'),
      battle,
      clock,
      reduced,
      iso,
      AIR_LIFT,
    );
    this.drawSelection();
    this.drawGroundMarks(battle);
    this.drawBuildingDetail(battle, reduced);
    const teslaCues = this.teslaPresentation.render(
      this.kindBucket('tesla'),
      battle,
      clock,
      reduced,
      iso,
      AIR_LIFT,
      this.detailLevel,
    );
    this.goblinBuildingPresentation.render(allNpcBuildings, clock, reduced, iso);
    this.darkStoragePresentation.render(
      allDarkStorages,
      battle,
      this.model.state.dark,
      this.darkCap(),
      reduced,
      iso,
    );
    const xbowCues = this.xbowPresentation.render(
      this.kindBucket('xbow'),
      battle,
      clock,
      reduced,
      iso,
      AIR_LIFT,
    );
    const mineCues = this.seekingMinePresentation.render(
      this.kindBucket('seekingairmine'),
      battle,
      clock,
      reduced,
      iso,
      AIR_LIFT,
    );
    const archerTowerCues = this.villageArcherTowers.render(
      battle && !battle.nativeArcherTowers ? this.emptyBuildings : this.kindBucket('archertower'),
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
    for (let i = 0; i < visible.length; i++) {
      const b = visible[i];
      // Placed Eagles have their own presentation, including the active turret in battle.
      // The shared village pack supplies only the placement preview.
      if (b.kind === 'eagleartillery') continue;
      if (b.kind === 'builder' && this.lateCampaign.handles(b)) continue;
      if (this.wallGhosts.has(b.id)) continue;
      villageBodies.push(b);
    }
    for (const wall of this.movingWalls) villageBodies.push(wall);
    this.villageNativePresentation.render(
      villageBodies,
      battle,
      reduced ? 0 : clock,
      iso,
      this.sprites,
      isoInto,
      this.homeBusyBuilders,
      this.wallBodies,
      this.wallGhosts,
      this.detailLevel,
    );
    this.nativeDefenses.render(visible, battle, clock, reduced, iso, AIR_LIFT);
    const drillCues = this.darkDrillPresentation.render(
      this.kindBucket('darkdrill'),
      reduced ? 0 : clock,
      iso,
      clock,
      reduced,
      battle?.drillDestructions,
    );
    this.infernoPresentation.render(
      this.kindBucket('inferno'),
      reduced ? 0 : clock,
      battle ?? null,
      reduced,
      iso,
      this.detailLevel,
    );
    this.castlePresentation.render(this.kindBucket('clancastle'), iso, this.model);
    const cannonCues = this.cannonPresentation.render(
      this.kindBucket('cannon'),
      battle,
      clock,
      reduced,
      iso,
    );
    const mortarCues = this.mortarPresentation.render(
      this.kindBucket('mortar'),
      battle,
      clock,
      reduced,
      iso,
    );
    const sweeperCues = this.sweeperPresentation.render(
      this.kindBucket('airsweeper'),
      battle,
      clock,
      reduced,
      iso,
    );
    const lateCues = this.lateCampaign.render({
      buildings: visible,
      battle,
      elapsed: clock,
      reduced,
      iso,
      airLift: AIR_LIFT,
    });
    const shrinkCues = this.shrinkTrapPresentation.render(
      visibleShrinkTraps,
      battle,
      reduced,
      iso,
    );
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
  ) {
    const pts = this.diamondPoints;
    isoInto(pts[0], x, y);
    isoInto(pts[1], x + s, y);
    isoInto(pts[2], x + s, y + s);
    isoInto(pts[3], x, y + s);
    g.fillStyle(color, alpha);
    g.fillPoints(pts, true);
    g.lineStyle(2, color, 0.85);
    g.strokePoints(pts, true);
  }
  private readonly rangeCenter = new Phaser.Math.Vector2();

  private drawRadius(x: number, y: number, radius: number) {
    const width = radius * 64 * Math.SQRT2;
    this.overlay.fillStyle(0xffffff, 0.07).fillEllipse(x, y, width, width / 2);
    this.overlay.lineStyle(2, 0xffffff, 0.78).strokeEllipse(x, y, width, width / 2);
  }

  private drawBannerRadius(kind: DecorationKind, x: number, y: number) {
    const hero = PLACED_OBJECTS[kind].defender;
    if (!hero) return;
    const p = this.rangeCenter;
    isoInto(p, x + BANNER_SIZE / 2, y + BANNER_SIZE / 2);
    this.drawRadius(p.x, p.y, bannerRadius(hero));
  }

  /** Selection, ranges, the edit grid and the placement footprint on the overlay layer. */
  private drawSelection() {
    const g = this.overlay;
    g.clear();
    for (const { item, def } of this.chargeCandidates)
      this.diamond(g, item.x, item.y, def.size, 0x63eeff, 0.4);
    const b =
      this.model.selected === null
        ? undefined
        : this.buildingMap(this.model.buildings).get(this.model.selected);
    for (const wall of this.model.selectedWalls)
      if (wall.id !== b?.id) this.diamond(g, wall.x, wall.y, 1, 0xffe8a0);
    const obstacle = this.model.selectedObstacle;
    if (obstacle) this.diamond(g, obstacle.x, obstacle.y, OBSTACLES[obstacle.kind].size, 0xffe8a0);
    const decoration = this.model.selectedDecoration;
    if (decoration) {
      if (!this.model.decorationPlacement)
        this.drawBannerRadius(decoration.kind, decoration.x, decoration.y);
      this.diamond(g, decoration.x, decoration.y, PLACED_OBJECTS[decoration.kind].size, 0xffe8a0);
    }
    if (b && !this.model.wallMove && b.hp > 0 && this.model.visibleBuilding(b)) {
      const now = performance.now();
      if (b.id !== this.lastSelectedId) {
        this.lastSelectedId = b.id;
        this.selectAt = this.model.reducedMotion ? 0 : now;
      }
      const d = BUILDINGS[b.kind];
      const pulse = this.model.reducedMotion ? 0.18 : 0.14 + Math.sin(now / 220) * 0.06;
      this.diamond(g, b.x, b.y, d.size, 0xffe8a0, pulse);
      // Soft outer gold halo for authentic Clash selection emphasis.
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
      const range = d.trap?.trigger ?? buildingRange(b);
      if (range) {
        const p = this.rangeCenter;
        isoInto(p, b.x + d.size / 2, b.y + d.size / 2);
        g.lineStyle(1, 0xffffff, 0.35);
        const cone =
          b.kind === 'airsweeper'
            ? SWEEPER.cone
            : b.kind === 'firespitter'
              ? ((nativeWeapon('firespitter', b.level)?.cone ?? 0) * Math.PI) / 180
              : 0;
        if (cone) {
          const angle = b.kind === 'airsweeper' ? sweeperAngle(b.direction) : firespitterFacing(b.direction) * Math.PI / 2;
          const x = b.x + d.size / 2,
            y = b.y + d.size / 2;
          const points = this.selectionArc;
          for (let i = 0; i < 98; i++) {
            // Outer arc out, inner arc back.
            const outer = i < 49,
              step = outer ? i : 97 - i,
              radius = outer ? range : b.kind === 'airsweeper' ? SWEEPER.minRange : (d.minRange ?? 0);
            const a = angle + cone * (step / 48 - 0.5);
            isoInto(points[i], x + Math.cos(a) * radius, y + Math.sin(a) * radius);
          }
          g.fillStyle(0xcaf8ff, 0.1).fillPoints(points, true);
          g.lineStyle(2, 0xe1fbff, 0.8).strokePoints(points, true);
          const arrow = iso(x + Math.cos(angle) * 3, y + Math.sin(angle) * 3);
          g.lineStyle(3, 0xffffff, 0.9).lineBetween(p.x, p.y, arrow.x, arrow.y);
        } else {
          this.drawRadius(p.x, p.y, range);
        }
        if (d.minRange) {
          g.fillStyle(0xff9f40, 0.1);
          g.fillEllipse(p.x, p.y, d.minRange * 64 * Math.SQRT2, d.minRange * 32 * Math.SQRT2);
          g.lineStyle(2, 0xffc864, 0.85);
          g.strokeEllipse(p.x, p.y, d.minRange * 64 * Math.SQRT2, d.minRange * 32 * Math.SQRT2);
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
      (this.model.editing && !this.model.editPhotoMode && !this.model.placement && !this.model.wallMove);
    this.showGrid(grid);
    const drag = this.model.editDragPreview;
    if (drag && !this.model.battle && drag.issue !== 'hud')
      this.diamond(g, drag.x, drag.y, drag.size, drag.issue ? 0xff6464 : 0x8fff73, 0.28);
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
      const preview = this.updatePlacementPreview(this.pointerScreen());
      if (preview) {
        if (this.model.decorationPlacement && preview.issue !== 'hud')
          this.drawBannerRadius(this.model.decorationPlacement, preview.x, preview.y);
        const color = preview.valid ? 0x8fff73 : 0xff6464;
        this.diamond(g, preview.x, preview.y, preview.size, color, 0.28);
        this.drawPlacementArrows(preview.x, preview.y, preview.size, preview.valid);
      }
    } else {
      if (this.placementArrows?.[0].visible)
        for (const arrow of this.placementArrows) arrow.setVisible(false);
      this.lastGhostTile = undefined;
      this.notifyGhostScreen();
    }
    this.drawDragSwapHighlight(g);
    this.drawInvalidDrop(g);
    this.drawDeployRipples(g);
    this.drawSpellTargetPreview(g);
    this.syncSelectedNameplate(b);
  }
  private placementArrows?: Phaser.GameObjects.Image[];
  private drawPlacementArrows(x: number, y: number, size: number, valid: boolean) {
    if (!this.placementArrows) {
      if (!this.textures.exists('placement-arrows')) return;
      this.placementArrows = editorArt['placement-arrows'].source.map(({ bounds }, frame) =>
        this.add.image(0, 0, 'placement-arrows', frame)
          .setDisplayOrigin(-bounds[0], -bounds[1])
          .setDepth(this.overlay.depth + 1),
      );
    }
    // The clip origins sit on the edge midpoints, clockwise from the upper right.
    const center = iso(x + size / 2, y + size / 2);
    const scale = Math.max(1, 0.5 / this.viewZoom);
    for (const [i, arrow] of this.placementArrows.entries()) {
      const dx = i < 2 ? 1 : -1;
      const dy = i === 1 || i === 2 ? 1 : -1;
      arrow.setPosition(center.x + dx * 16 * size, center.y + dy * 8 * size)
        .setScale(scale)
        .setAlpha(valid ? 1 : 0.55)
        .setVisible(true);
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
  private drawnBoundary?: number[][];
  private markedGaps = false;
  /**
   * The red deploy boundary, painted on the grass under the base. It is re-recorded only when
   * its outline changes (a structure falls or a Tesla is revealed). Collinear edges are merged.
   * Spell rings share the frame's aura pass.
   */
  private drawGroundMarks(battle: GameModel['battle']) {
    const active = battle && !battle.finished;
    const scoutEdit =
      !battle && this.model.editing && this.model.editScoutView && !this.model.editPhotoMode;
    const preview = scoutEdit ? this.model.scoutBoundary : undefined;
    const edges = active && !this.model.replay?.preview ? this.battleBoundary() : preview?.edges;
    const markGaps = !!preview && this.model.editCheckGaps;
    if (edges !== this.drawnBoundary || markGaps !== this.markedGaps) {
      this.drawnBoundary = edges;
      this.markedGaps = markGaps;
      const g = this.groundMarks.clear();
      if (markGaps && preview) {
        for (const gap of preview.gaps)
          for (const { x, y } of gap)
            this.diamond(g, x, y, 1 / DEPLOY_CELLS_PER_TILE, 0xffdc42, 0.8);
      }
      if (edges) {
        // Clash translucent red danger band beneath a crisp red perimeter line.
        g.lineStyle(8, 0xff362e, 0.24);
        for (const [x0, y0, x1, y1] of edges) {
          g.lineBetween(
            WORLD.ox + (x0 - y0) * 32,
            WORLD.oy + (x0 + y0) * 16,
            WORLD.ox + (x1 - y1) * 32,
            WORLD.oy + (x1 + y1) * 16,
          );
        }
        g.lineStyle(2.5, 0xff5247, 0.96);
        for (const [x0, y0, x1, y1] of edges) {
          g.lineBetween(
            WORLD.ox + (x0 - y0) * 32,
            WORLD.oy + (x0 + y0) * 16,
            WORLD.ox + (x1 - y1) * 32,
            WORLD.oy + (x1 + y1) * 16,
          );
        }
      }
    }
    if (active && this.invalidDrop) {
      const age = performance.now() - this.invalidDrop.at;
      const flash = age < 420 && !this.model.reducedMotion ? 1 + Math.sin((age / 420) * Math.PI) * 0.4 : 1;
      this.groundMarks.setAlpha(Math.min(1, 0.85 * flash + 0.15));
    } else if (this.groundMarks.alpha !== 1) {
      this.groundMarks.setAlpha(1);
    }
    this.drawAuras(active ? battle : null);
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
        const w = radius * 64 * Math.SQRT2,
          h = radius * 32 * Math.SQRT2;
        if (cast.name === 'Blizzard Axe Aura' && drawBlizzard(
          this.deferredArt, fills, p.x, p.y, w, h, active.elapsed - cast.castAt, reduced,
        )) continue;
        if (cast.name === 'Heroic Spell' && drawHeroicField(
          this.deferredArt, fills, p.x, p.y, w, h, active.elapsed - cast.firstHit, reduced,
        )) {
          g.lineStyle(2, 0x5bfaff, 0.86);
          g.strokeEllipse(p.x, p.y, w, h);
          continue;
        }
        fills.put(ellipse, p.x, p.y, w / 64, h / 32, color, (aura ? 0.06 : 0.15) * pulse);
        g.lineStyle(aura ? 1.5 : 2, color, (aura ? 0.35 : 0.75) * pulse);
        g.strokeEllipse(p.x, p.y, w, h);
      }
      for (const aura of active.auras) {
        isoInto(p, aura.x, aura.y);
        const radius = SPELLS[aura.kind].radius,
          color = SPELL_COLOR[aura.kind],
          pulse = reduced ? 1 : 1 + Math.sin(active.elapsed / 0.22) * 0.03;
        const w = radius * 64 * Math.SQRT2,
          h = radius * 32 * Math.SQRT2;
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
    if (!guide || !step) {
      this.guideFocus = '';
      return;
    }
    const p = this.auraPoint;
    const pulse = reduced ? 1 : 1 + Math.sin(performance.now() / 180) * GUIDE_PULSE;
    const ring = (x: number, y: number, radius: number, alpha: number) => {
      isoInto(p, x, y);
      const w = radius * 64 * Math.SQRT2 * pulse,
        h = radius * 32 * Math.SQRT2 * pulse;
      fills.put(ellipse, p.x, p.y, w / 64, h / 32, GUIDE_COLOR, alpha);
      g.lineStyle(GUIDE_STROKE, GUIDE_COLOR, 0.95);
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
      : step.show ? indicated : undefined;
    if (!marker) return;
    const key = `${guide.index}:${marker.x},${marker.y}:${this.scale.width},${this.scale.height}`;
    if (key === this.guideFocus || this.uiBlocked) return;
    // A wait can finish under a held touch. Defer framing until release, but
    // respect an intentional pan instead of snapping back when it ends.
    if (this.down) {
      if (this.gesture === 'pan') this.guideFocus = key;
      return;
    }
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
      if (this.guideFocus !== key || this.model.practiceGuide !== guide || this.model.guideStep !== step) return;
      if (this.down || this.uiBlocked) {
        if (this.gesture !== 'pan') {
          this.guideFocus = '';
          // The press may start and end between two battle frames.
          this.frameKey.guideBlocked = true;
        }
        return;
      }
      this.keepGuideSpotClear(marker);
    });
  }
  /** Frame a new guide spot outside the DOM HUD, while leaving manual panning intact. */
  private keepGuideSpotClear(spot: { x: number; y: number; radius: number }) {
    const canvas = this.game.canvas.getBoundingClientRect();
    const blockers = Array.from(
      document.querySelectorAll(
        '.practice-guide,.battle-enemy,.battle-clock,.attack-wallet,.destruction,.battle-bottom > button,.deploy-label,.army-tray',
      ),
      (element) => element.getBoundingClientRect(),
    ).filter((rect) => rect.width && rect.height);
    const screen = this.screenFor(spot.x, spot.y);
    const target = iso(spot.x, spot.y);
    const frame = guideFrame({
      canvas, blockers, screen, target, radius: spot.radius,
      arrow: this.model.practiceGuide?.spot && !this.model.guideStep?.ability
        ? guideArrowSize(canvas.width, canvas.height) : undefined,
      world: this.worldBounds, zoom: this.viewZoom,
      minZoom: this.minZoom, maxZoom: this.baseZoom * 2,
    });
    if (!frame || (frame.x === screen.x && frame.y === screen.y && frame.zoom === this.viewZoom)) return;
    if (frame.zoom !== this.viewZoom) this.setZoom(frame.zoom);
    this.cameras.main.centerOn(
      target.x + (canvas.left + canvas.width / 2 - frame.x) / frame.zoom,
      target.y + (canvas.top + canvas.height / 2 - frame.y) / frame.zoom,
    );
    this.clampCamera();
  }
  private auraPoint = { x: 0, y: 0 };
  /** The guide step whose spot the camera last brought into view. */
  private guideFocus = '';
  // The first extended idle pose reaches 171 world pixels above the base.
  // Hold the bar above the gear through the rotating sparks and smoke.
  private readonly spikeBarRise = 171 + 14;

  private buildingHealthBarY(v: Building, im: Phaser.GameObjects.Image) {
    if (v.kind === 'spikytower') return im.y - this.spikeBarRise;
    const bounds = this.nativeBuildingBounds(v);
    if (bounds) return im.y + bounds[1] - 6;
    const anchored = ['camp', 'xbow', 'darkstorage'].includes(v.kind) || isGoblinBuilding(v.npc);
    return im.y - im.displayHeight * (anchored ? im.originY : 0.88);
  }

  /** Health and upgrade bars, skeleton coffins, and frozen or rooted footprints. */
  private drawBuildingDetail(battle: GameModel['battle'], reduced: boolean) {
    this.detail.clear();
    this.detailBars?.clear();
    // The source particles start before the first pulse and outlive the open route.
    const jumpPassages =
      battle?.nativeRoster && !battle.finished && battle.nativeSpellArt?.includes('Jump')
        ? jumpWalls(battle)
        : undefined;
    for (const v of this.model.buildings) {
      const shown = this.model.visibleBuilding(v);
      if (v.kind === 'skeletontrap' && !hasVillageNativeArt(v.kind, v.level))
        this.sprites.get(v.id)?.setVisible(shown);
      if (v.hp <= 0 || !shown) continue;
      const im = this.sprites.get(v.id);
      if (!im) continue;
      if (jumpPassages?.has(v.id))
        this.diamond(this.detail, v.x, v.y, 1, NATIVE_SPELL_COLOR.Jump, 0.18);
      if (v.kind === 'skeletontrap' && !hasVillageNativeArt(v.kind, v.level)) {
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
      if (v.upgradeEnd) {
        const nativeBounds = this.nativeBuildingBounds(v);
        const barY = nativeBounds
          ? im.y + nativeBounds[1] - 6
          : im.y - im.displayHeight *
            (['camp', 'xbow', 'darkstorage'].includes(v.kind) ? im.originY : 0.87);
        if (!battle && !this.model.editPhotoMode && !this.model.moveAll) {
          let timer = this.upgradeTimers.get(v.id);
          if (!timer) {
            timer = new BuildingTimer(this);
            this.upgradeTimers.set(v.id, timer);
          }
          timer.update(im.x, barY, this.model, v);
          if (!reduced && this.detailLevel === 0) {
            // Subtle warm wooden-gold builder hammer sparks pulsing over active build sites.
            const phase = ((performance.now() * 0.0024 + v.id * 0.37) % 1 + 1) % 1;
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
        if (!nativeBounds) {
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
          this.buildingHealthBarY(v, im),
          44,
          ratio,
          hpColor,
        );
      }
    }
    // Track the jobs we actually drew without rescanning every building.
    for (const [id, timer] of this.upgradeTimers) {
      if (!timer.seen) {
        timer.group.destroy();
        this.upgradeTimers.delete(id);
      } else timer.seen = false;
    }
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
  private drawUnits(interpolatedOnly = false) {
    const battle = this.model.battle;
    const reduced = this.model.reducedMotion;
    this.unitMarks.begin();
    this.unitBars.clear();
    this.brooch.hide();
    this.unitBarBatch?.clear();
    this.fallbackMarks.length = 0;
    if (battle) this.drawBattleUnits(battle, reduced, interpolatedOnly);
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
      interpolatedOnly,
    );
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
  /** Whether a native troop mesh or baked hero/pet sprite drew this unit this frame. */
  private nativelyDrawn(id: number) {
    return this.troopNativePresentation.drewUnit(id) || this.heroNativePresentation.drewUnit(id);
  }
  private unitPoint = { x: 0, y: 0 };
  /** Units by id, shared with the native presentations and rebuilt once per sim step. */
  private unitMap(battle: NonNullable<GameModel['battle']>) {
    return unitIndex(battle);
  }
  private drawBattleUnits(battle: NonNullable<GameModel['battle']>, reduced: boolean, interpolatedOnly: boolean) {
    const buildingById = this.buildingMap(battle.buildings);
    const defenderById = defenderIndex(battle);
    const unitById = this.unitMap(battle);
    const worldView = this.cameras.main.worldView;
    const cullMargin = 80;
    const marks = this.unitMarks;
    const shadow = this.ellipseShape();
    const p = this.unitPoint;
    for (const bar of this.attackerBars.values()) bar.seen = false;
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
      const hasNativeView = !u.hero && u.hp > 0 && this.troopNativePresentation.hasView(u.id);
      // Between simulation steps the native view follows the interpolated point.
      // A healthy unit needs no bar and its hidden sprite has no changes to apply.
      if (interpolatedOnly && hasNativeView && u.hp >= u.maxHp && !u.springUntil) continue;
      const art = troopArt(u.kind);
      const sheet = u.hero ? undefined :
        unitSheet(u.kind, u.level ?? battle.troopLevels?.[u.kind as TroopKind] ?? 1);
      const layout = u.hero && !battle.hero ? heroPortraitLayout(u.hero) : undefined;
      const size = u.hero
        ? layout?.width ?? KING_ART.width
        : sheet?.size ?? TROOPS[u.kind].width * art.displayScale;
      const phoenixLife = phoenixLifeFraction(u, battle.elapsed);
      const flying = !!TROOPS[u.kind].flying;
      this.interpolation.projectInto(p, u.x, u.y);
      let im = this.unitSprites.get(u.id);
      // Evolution can change the kind while keeping the same simulation id.
      if (im && im.data.list.battleSheet !== sheet) {
        im.destroy();
        this.unitSprites.delete(u.id);
        im = undefined;
      }
      if (!im) {
        const hasWalk = sheet && this.deferredArt.has(sheet.key, sheet.url, sheet.frames);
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
              ? sheet.key
              : 'troop-fallback';
        const frame = legacyKing ? 0 : hasWalk ? sheet.idleFrame : undefined;
        im = this.add
          .image(0, 0, texKey, frame)
          .setOrigin(0.5, u.hero ? KING_ART.baseline / KING_ART.cell : (sheet?.origin ?? 122 / 128));
        if (layout) im.setOrigin(layout.originX, layout.originY);
        im.setDisplaySize(size, layout?.height ?? size);
        im.setData('isFallback', !hasWalk && !u.hero);
        im.setData('nativeTroop', u.id);
        if (sheet) im.setData('battleSheet', sheet);
        this.unitSprites.set(u.id, im);
        im.setPosition(p.x, p.y - (flying && !sheet ? AIR_LIFT : 0));
      }
      // Viewport cull: skip off-screen units entirely (mesh layer culls itself).
      // Cull against sprite extents, not the feet: flyers ride AIR_LIFT above
      // their position, and tall sprites otherwise pop at the bottom edge.
      {
        const marginX = cullMargin + im.displayWidth / 2;
        const marginY = cullMargin + im.displayHeight / 2 + (flying ? AIR_LIFT : 0);
        if (
          Math.abs(p.x - worldView.centerX) > worldView.width / 2 + marginX ||
          Math.abs(p.y - worldView.centerY) > worldView.height / 2 + marginY
        ) {
          if (im.visible) im.setVisible(false);
          continue;
        }
        // Keep a unit backed by a live native view hidden so we don't toggle
        // visibility true -> false on every frame for every living troop.
        if (!hasNativeView && !im.visible) im.setVisible(true);
      }
      const statusTime = u.hp <= 0 ? (u.defeatedAt ?? battle.elapsed) : battle.elapsed;
      // Local visual half-scale; health, collision space and projectile speed are unchanged.
      const shrinkScale = isShrunk(u, statusTime) ? 0.5 : 1;
      const bodyScale = shrinkScale * heroGrowthScale(battle, u);
      const width = size * bodyScale;
      const height = layout ? layout.height * bodyScale : width;
      if (Math.abs(im.displayWidth - width) > 1e-4 || Math.abs(im.displayHeight - height) > 1e-4)
        im.setDisplaySize(width, height);
      const imData = im.data?.list as Record<string, unknown> | undefined;
      if (imData?.shrinkScale !== shrinkScale) im.setData('shrinkScale', shrinkScale);
      // Native views own their ground shadows. Keep the bar and inspectable status
      // on this pass, without drawing a second body or airborne shadow.
      if (hasNativeView) {
        if (im.visible) im.setVisible(false);
        const status = unitStatusTint(u, battle);
        const tint = status?.color ?? 0xffffff;
        if (im.tintTopLeft !== tint || im.tintTopRight !== tint) {
          if (tint === 0xffffff) im.clearTint();
          else im.setTint(tint);
        }
        const tintMode = (status?.mode ?? Phaser.TintModes.MULTIPLY) as Phaser.TintModes;
        if (im.tintMode !== tintMode) im.setTintMode(tintMode);
        const sprung = (u.springUntil ?? 0) > battle.elapsed;
        const lift =
          sprung && !reduced
            ? Math.sin(
                (1 -
                  Math.min(SPRING_AIRTIME, Math.max(0, (u.springUntil ?? 0) - battle.elapsed)) /
                    SPRING_AIRTIME) *
                  Math.PI,
              ) * 45
            : 0;
        if (sprung && !flying)
          marks.put(
            shadow,
            p.x,
            p.y,
            (26 * shrinkScale) / 64,
            (13 * shrinkScale) / 32,
            0x1f2a16,
            0.28,
          );
        if (u.hp < u.maxHp) {
          const bottom = p.y - lift - (this.troopNativePresentation.barHeight(u.id) ?? size) * bodyScale;
          this.attackerBar(u, p.x, bottom, phoenixLife);
        }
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
      if (sheet && imData?.isFallback && this.deferredArt.has(sheet.key, sheet.url, sheet.frames))
        im.setTexture(sheet.key, sheet.idleFrame)
          .setDisplaySize(width, width)
          .setData('isFallback', false);
      if (
        u.kind === 'giantgiant' &&
        imData?.isFallback &&
        this.deferredArt.has(
          'giant-giant-portrait',
          '/assets/catalog-native/roster/troop-giant-giant.png',
        )
      )
        im.setTexture('giant-giant-portrait').setDisplaySize(width, width).setData('isFallback', false);
      const isFallback = !!imData?.isFallback;
      if (u.hero && !battle.hero && im.texture.key === 'troop-fallback') {
        if (this.deferredArt.has(heroKey(u.hero), heroPortraitImage(u.hero)))
          im.setTexture(heroKey(u.hero)).setDisplaySize(width, height);
      }
      if (u.hero && battle.hero) {
        const king = kingPose(
          u,
          target,
          statusTime - (u.shrink?.timeLost ?? 0) - lateUnitTimeLost(u, statusTime),
          heroStats(battle.hero.level, battle.hero.townhall).rate,
          reduced,
          imData?.kingDirection as Parameters<typeof kingPose>[5],
        );
        im.setTexture(kingTexture(king.direction), king.frame)
          .setFlipX(false)
          .setData('kingDirection', king.direction)
          .setData('facing', king.facing);
      }
      if (u.hp <= 0) {
        const at = u.defeatedAt ?? (imData?.defeatedAt as number | undefined) ?? battle.elapsed;
        const fadeAt = u.defeatedAt === undefined ? at : heroKnockoutFadeAt(battle, u);
        const gauntletKnockout = fadeAt > at + 1e-9;
        const facing = (imData?.facing as number | undefined) ?? -1;
        const pose = defeatPose(
          gauntletKnockout
            ? Math.max(0, battle.elapsed - fadeAt)
            : battle.finished
              ? Infinity
              : battle.elapsed - at,
          u.ejected ? 'spring' : flying ? 'air' : 'ground',
          facing,
          reduced,
          AIR_LIFT,
        );
        if (gauntletKnockout) {
          pose.angle = facing < 0 ? -70 : 70;
          const fadeAge = Math.max(0, battle.elapsed - fadeAt);
          pose.visible = fadeAge < 1.5;
          pose.alpha = Math.max(0, 1 - fadeAge / 1.5);
        }
        // One-time death styling; the animated fade values below are guarded so
        // a settled corpse writes nothing (any depth write re-sorts Phaser's
        // whole display list).
        const freshCorpse = !imData?.dying;
        if (freshCorpse) {
          im.setData('dying', true).setData('defeatedAt', at);
          im.setTint(u.ejected ? 0xffe9ae : 0xa09482).setTintMode(Phaser.TintModes.MULTIPLY);
        }
        const corpseX = p.x + pose.x,
          corpseY = p.y - (flying && !sheet ? AIR_LIFT : 0) + pose.y,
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
      const pose = unitPose(u, target, im.getData('facing'));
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
      if (sheet && !isFallback) {
        const frame = sprung || !pose.moving || reduced
          ? sheet.idleFrame
          : Math.floor(animationTime / sheet.frameMs + u.id) % sheet.walkFrames;
        if (Number(im.frame.name) !== frame && im.texture.has(String(frame))) im.setFrame(frame);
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
        sprung || sheet || u.hero || reduced
          ? 0
          : flying
            ? Math.sin(animationTime / 600 + u.id) * 2.2
            : pose.moving
              ? Math.sin(animationTime / 80 + u.id) * art.bob
              : 0;
      const lift = flying && !sheet ? AIR_LIFT : springLift;
      // Air troops draw above every rooftop, with a shadow left on the ground.
      // Guard depth writes: Phaser queues a full display-list sort on any assignment.
      const wantDepth = unitDepth(p.y, u.id, flying || sprung, 1);
      if (im.depth !== wantDepth) im.setDepth(wantDepth);
      if (im.getData('springLift') !== springLift) im.setData('springLift', springLift);
      if ((flying && !sheet) || sprung)
        marks.put(
          shadow,
          p.x,
          p.y,
          (26 * shrinkScale) / 64,
          (13 * shrinkScale) / 32,
          0x1f2a16,
          0.28,
        );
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
      const barrier = u.native?.effects?.brooch;
      if (!u.hero && !barrier && u.hp >= u.maxHp) continue;
      const barHeight = (this.heroNativePresentation.attackerHeight(battle, u) ??
        (u.hero ? KING_ART.healthHeight : sheet ? sheet.top + 4 : size)) * bodyScale;
      const anchor = p.y - lift - barHeight;
      let bar: HeroBar | undefined;
      if (u.hero) {
        bar = this.attackerBars.get(u.id);
        const hero = heroOf(battle, u);
        if (!bar && heroBarReady(this.deferredArt)) {
          const item = hero && repeatItem(hero, battle.equipmentVersion);
          bar = new HeroBar(this, 'attacker', item?.uses);
          this.attackerBars.set(u.id, bar);
        }
        bar?.update(p.x, anchor, this.viewZoom, u.level ?? battle.hero?.level ?? 1,
          u.hp / u.maxHp, hero?.repeat?.remaining);
      }
      // Phoenix time and Shield Brooch protection are separate from the hero's HP.
      let extraY = bar ? anchor - (bar.charges ? 47 : 40) * bar.group.scaleY - 10 : anchor;
      if (bar && phoenixLife !== undefined) {
        this.bar(p.x, extraY, 22, phoenixLife, 0xfff2bf, this.unitBars);
        extraY -= 11;
      }
      if (barrier && u.hp > 0) {
        this.brooch.draw(this, this.deferredArt, p.x, y - 27, barrier, battle.elapsed, reduced);
        this.bar(p.x, bar ? extraY : anchor - 10, 22,
          barrier.remaining / barrier.capacity, 0xffbd38, this.unitBars);
      }
      if (!bar && u.hp < u.maxHp) this.attackerBar(u, p.x, anchor, phoenixLife);
    }
    for (const [id, bar] of this.attackerBars) {
      if (bar.seen) continue;
      if (!unitById.has(id)) {
        bar.group.destroy();
        this.attackerBars.delete(id);
      } else if (bar.group.visible) bar.group.setVisible(false);
    }
    // Units that left the battle (recall removes them outright) must not leave a frozen sprite.
    if (this.unitSprites.size > unitById.size)
      for (const [id, im] of this.unitSprites)
        if (!unitById.has(id)) {
          im.destroy();
          this.unitSprites.delete(id);
        }
  }
  private clearHeroBars() {
    for (const bar of this.attackerBars.values()) bar.group.destroy();
    this.attackerBars.clear();
    for (const bar of this.defenderBars.values()) bar.group.destroy();
    this.defenderBars.clear();
  }
  private drawDefenders() {
    const markers = this.defenderMarkers.clear();
    this.defenderBarBatch?.clear();
    const dots = this.defenderDots;
    dots.begin();
    const battle = this.model.battle,
      reduced = this.model.reducedMotion;
    this.garrisonPresentation.render(battle, reduced, this.project, AIR_LIFT);
    const defenders = battle?.defenders ?? [];
    if (!battle || (!defenders.length && !this.defenderSprites.size && !this.defenderBars.size)) {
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
    for (const [id, bar] of this.defenderBars)
      if (!live.has(id)) {
        bar.group.destroy();
        this.defenderBars.delete(id);
      }
    // Wall tiles for the skeleton jump check, only built when a skeleton walks.
    let wallTiles: Set<number> | undefined;
    const shadow = this.ellipseShape(),
      dot = this.dotShape();
    const p = this.unitPoint;
    for (const d of defenders) {
      if (isPreviewGuard(d.kind)) {
        let sprite = this.defenderSprites.get(d.id);
        const sheet = campSheet(d.kind, 'level' in d ? d.level : 1);
        if (d.hp <= 0 || battle.elapsed < d.spawnedAt ||
            !this.deferredArt.has(sheet.key, sheet.url, sheet.frames)) {
          sprite?.setVisible(false);
          continue;
        }
        if (!sprite) {
          sprite = this.add.image(0, 0, sheet.key, sheet.idleFrame)
            .setOrigin(0.5, sheet.origin).setDisplaySize(sheet.size, sheet.size).setData('defender', d.id);
          this.defenderSprites.set(d.id, sprite);
        }
        this.interpolation.projectInto(p, d.x, d.y);
        const target = d.path[0] ?? units.get(d.target ?? -1);
        const frame = reduced || battle.finished || !d.path.length ? sheet.idleFrame
          : Math.floor(battle.elapsed * 1000 / sheet.frameMs + Math.abs(d.id)) % sheet.walkFrames;
        if (target) sprite.setFlipX(target.x - d.x - target.y + d.y < 0);
        if (Number(sprite.frame.name) !== frame) sprite.setFrame(frame);
        sprite.setPosition(p.x, p.y).setVisible(true);
        if (sprite.depth !== p.y + 1) sprite.setDepth(p.y + 1);
        const status = defenderStatusTint(d, battle.elapsed);
        if (status) sprite.setTint(status.color);
        else if (sprite.tintTopLeft !== 0xffffff) sprite.clearTint();
        this.enemyTroopBar(p.x, p.y - sheet.top - 4, d.hp / d.maxHp, 28);
        continue;
      }
      if (isGarrisonDefender(d)) {
        if (battle.elapsed >= d.spawnedAt && d.hp > 0) {
          this.interpolation.projectInto(p, d.x, d.y);
          // The source graph includes the height of flight above the ground.
          const stats = garrisonStats(d.kind, d.level);
          this.enemyTroopBar(p.x, p.y - characterBarHeight(stats.animation), d.hp / d.maxHp, 28);
        }
        continue;
      }
      if (d.kind === 'hero' || d.kind === 'guardian') {
        let bar = this.defenderBars.get(d.id);
        let portrait = this.defenderSprites.get(d.id);
        if (d.hp <= 0 || battle.elapsed < d.spawnedAt) {
          bar?.group.setVisible(false);
          portrait?.setVisible(false);
          continue;
        }
        this.interpolation.projectInto(p, d.x, d.y);
        const flying = d.mode === 'air';
        const y = p.y - (flying ? AIR_LIFT : 0);
        const idleHeight = this.heroNativePresentation.defenderHeight(d);
        // Only request a portrait when the animated body is still loading.
        if (!portrait && idleHeight === undefined) {
          const key = d.kind === 'hero' ? heroKey(d.hero) : `guardian-fallback-${d.guardian}`;
          const url = d.kind === 'hero' ? heroPortraitImage(d.hero)
            : `/assets/hud-native/v19/roster/${d.guardian}.webp`;
          if (this.deferredArt.has(key, url)) {
            portrait = this.add.image(0, 0, key).setData('defender', d.id);
            if (d.kind === 'hero') {
              const layout = heroPortraitLayout(d.hero);
              portrait.setOrigin(layout.originX, layout.originY).setDisplaySize(layout.width, layout.height);
            } else portrait.setOrigin(0.5, 0.9).setDisplaySize(54, 54);
            this.defenderSprites.set(d.id, portrait);
          }
        }
        if (portrait) {
          portrait.setPosition(p.x, y).setVisible(true).setAlpha(defenderOpacity(battle, d));
          const depth = unitDepth(p.y, d.id, flying, 1.1);
          if (portrait.depth !== depth) portrait.setDepth(depth);
        }
        // Clear the entire banner at rest. Keep a constant offset as the defender moves.
        let height = idleHeight ?? (d.kind === 'hero' ? heroRise(d.hero) : KING_ART.healthHeight);
        if (d.kind === 'hero' && battle.heroBanners?.length) {
          const { art } = PLACED_OBJECTS[bannerKey(d.hero)];
          height = Math.max(height, (art.originY * art.height + DECORATION_GROUND) * DECORATION_SCALE);
        }
        if (!bar && heroBarReady(this.deferredArt)) {
          bar = new HeroBar(this, d.kind);
          this.defenderBars.set(d.id, bar);
        }
        if (bar) bar.update(p.x, y - height, this.viewZoom, d.level, d.hp / d.maxHp);
        else this.bar(p.x, y - height, 42, d.hp / d.maxHp, 0xac46dc, markers);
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
      this.enemyTroopBar(p.x, p.y - lift - width * 0.9, d.hp / d.maxHp, 22);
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
  /** White stroked ellipse ring baked into `ShapeAtlas` so rings batch as textured quads. */
  private ringShape(key: string, width: number, height: number, stroke: number) {
    const pad = Math.ceil(stroke) + 2;
    return this.shapes.shape(
      `ring:${key}`,
      -width / 2 - pad,
      -height / 2 - pad,
      width + pad * 2,
      height + pad * 2,
      (g) => g.lineStyle(stroke, 0xffffff, 1).strokeEllipse(0, 0, width, height, 64),
    );
  }
  private acquireEffectImage(
    shape: BakedShape,
    x: number,
    y: number,
    tint: number,
    alpha: number,
    depth: number,
    scaleX = 1,
    scaleY = scaleX,
  ) {
    let image: Phaser.GameObjects.Image | undefined;
    while (this.effectImagePool.length) {
      const candidate = this.effectImagePool.pop()!;
      if ((candidate as unknown as { scene?: unknown }).scene) {
        image = candidate;
        break;
      }
    }
    if (!image) image = this.add.image(x, y, shape.key, shape.frame);
    applyShape(image, shape, scaleX, scaleY)
      .setPosition(x, y)
      .setTint(tint)
      .setAlpha(alpha)
      .setVisible(true)
      .setActive(true);
    if (image.depth !== depth) image.setDepth(depth);
    return image;
  }
  private releaseEffectImage(image: Phaser.GameObjects.Image) {
    if (
      (image as unknown as { scene?: unknown }).scene &&
      this.effectImagePool.length < 128
    ) {
      image.setVisible(false).setActive(false);
      this.effectImagePool.push(image);
    } else image.destroy();
  }
  /**
   * Pools short-lived floating combat/upgrade/loot labels backed by a shared 512px ShapeAtlas
   * and fixed-size per-font scratch canvases (zero per-popup syncFont / CanvasPool / WebGL texture).
   */
  private acquireFloatingText(
    x: number,
    y: number,
    content: string,
    styleKey: string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
    depth: number,
  ): Phaser.GameObjects.Image | Phaser.GameObjects.Text {
    const exactKey = `${styleKey}|${content}`;
    const atlas = (this.floatingTextAtlas ??= new ShapeAtlas(this, 'floating-text', 512, 1));
    let shape: BakedShape | undefined;
    if (atlas.has(exactKey)) {
      shape = atlas.canvasRegion(exactKey, undefined as unknown as HTMLCanvasElement, 1, 1);
    } else {
      const sizeStr =
        typeof style.fontSize === 'number' ? `${style.fontSize}px` : (style.fontSize ?? '18px');
      const fontPx = parseFloat(sizeStr) || 18;
      const font = `${style.fontStyle ? `${style.fontStyle} ` : ''}${sizeStr} ${style.fontFamily ?? 'sans-serif'}`;
      let scratch = this.floatingTextScratch.get(font);
      if (!scratch) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (!ctx) return this.add.text(x, y, content, style).setOrigin(0.5).setDepth(depth);
        ctx.font = font;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        scratch = { canvas, ctx };
        this.floatingTextScratch.set(font, scratch);
      }
      const ctx = scratch.ctx;
      const stroke = style.strokeThickness ?? 0;
      const measured = Math.ceil(ctx.measureText(content).width);
      const w = Math.min(510, Math.max(4, measured + stroke * 2 + 8));
      const h = Math.min(62, Math.max(4, Math.ceil(fontPx * 1.45 + stroke * 2 + 6)));
      if (stroke > 0 && style.stroke) {
        ctx.strokeStyle = style.stroke as string;
        ctx.lineWidth = stroke;
        ctx.strokeText(content, w * 0.5, h * 0.5);
      }
      ctx.fillStyle = (style.color as string) ?? '#ffffff';
      ctx.fillText(content, w * 0.5, h * 0.5);
      shape = atlas.canvasRegion(exactKey, scratch.canvas, w, h);
      ctx.clearRect(0, 0, w, h);
    }
    let label: Phaser.GameObjects.Image | undefined;
    while (this.floatingTextSpare.length) {
      const candidate = this.floatingTextSpare.pop()!;
      if ((candidate as unknown as { scene?: unknown }).scene) {
        label = candidate;
        break;
      }
    }
    if (label) {
      this.children.add(label);
      if (label.texture.key !== shape.key || label.frame.name !== shape.frame)
        label.setTexture(shape.key, shape.frame);
      label.setPosition(x, y).setAlpha(1).setVisible(true).setActive(true);
      if (label.depth !== depth) label.setDepth(depth);
    } else {
      label = this.add.image(x, y, shape.key, shape.frame).setOrigin(0.5).setDepth(depth);
    }
    // Preserve Phaser Text identity/content properties queried by scene tests.
    const meta = label as unknown as { type: string; text: string };
    meta.type = 'Text';
    meta.text = content;
    this.floatingTextActive++;
    return label;
  }
  private releaseFloatingText(label: Phaser.GameObjects.Image | Phaser.GameObjects.Text) {
    if (!(label as unknown as { scene?: unknown }).scene) return;
    if (label instanceof Phaser.GameObjects.Text) {
      label.destroy();
      return;
    }
    this.floatingTextActive = Math.max(0, this.floatingTextActive - 1);
    if (
      this.floatingTextActive === 0 &&
      this.floatingTextAtlas &&
      this.floatingTextAtlas.pageCount > 2
    ) {
      label.destroy();
      for (const spare of this.floatingTextSpare) spare.destroy();
      this.floatingTextSpare.length = 0;
      this.floatingTextAtlas.destroy();
      this.floatingTextAtlas = undefined;
      return;
    }
    if (this.floatingTextSpare.length < 32) {
      this.children.remove(label);
      label.setVisible(false).setActive(false);
      this.floatingTextSpare.push(label);
      return;
    }
    label.destroy();
  }
  private attackerBar(u: Unit, x: number, bottom: number, life: number | undefined) {
    const fraction = life ?? u.hp / u.maxHp;
    if (!u.hero && life === undefined && this.unitBarBatch?.addTroop(x, bottom, fraction, false)) return;
    this.bar(x, bottom, 22, fraction, life === undefined ? 0x8dea68 : 0xfff2bf, this.unitBars);
  }

  private enemyTroopBar(x: number, bottom: number, fraction: number, width: number) {
    if (!this.defenderBarBatch?.addTroop(x, bottom, fraction, true))
      this.bar(x, bottom, width, fraction, 0xea654d, this.defenderMarkers);
  }

  bar(x: number, y: number, w: number, p: number, color: number, graphics = this.detail) {
    const batch =
      graphics === this.detail
        ? this.detailBars
        : graphics === this.unitBars
          ? this.unitBarBatch
          : graphics === this.defenderMarkers
            ? this.defenderBarBatch
            : undefined;
    if (batch?.add(x, y, w, p, color)) return;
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
          (source.kind === 'cannon' &&
            !source.npc &&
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
      const label = this.acquireFloatingText(
        p.x,
        p.y - 38,
        fx.text ?? 'SPRUNG!',
        'trap',
        {
          fontFamily: HEADING_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#ffe4a2',
          stroke: '#453521',
          strokeThickness: 4,
        },
        8500,
      );
      this.animateEffect({
        targets: label,
        y: p.y - (reduced ? 38 : 80),
        alpha: 0,
        duration: 950,
        onComplete: () => this.releaseFloatingText(label),
      });
      if (!this.fxSounded) this.audio.play('hit');
      if (!reduced && !original) this.sparks(p.x, p.y - 10, fx.color ?? 0xffd175, 8);
      return;
    }
    if (fx.type === 'upgrade') {
      const reduced = this.model.reducedMotion;
      this.sparks(p.x, p.y - 55, 0xd4f480, reduced ? 8 : 22);
      const ring = this.acquireEffectImage(
        this.ringShape('upgrade', 110, 55, 3.5),
        p.x,
        p.y,
        0xffe885,
        0.9,
        7000,
      );
      this.animateEffect({
        targets: ring,
        scaleX: ring.scaleX * 1.9,
        scaleY: ring.scaleY * 1.9,
        alpha: 0,
        duration: 820,
        onComplete: () => this.releaseEffectImage(ring),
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
        const isTh = fx.building === 'townhall';
        const badge = this.acquireFloatingText(
          p.x,
          p.y - 64,
          badgeText,
          isTh ? 'upgrade-th' : 'upgrade',
          {
            fontFamily: HEADING_FONT,
            fontStyle: 'bold',
            fontSize: isTh ? '26px' : '21px',
            color: isTh ? '#ffe678' : '#e4ff9c',
            stroke: '#271a08',
            strokeThickness: 5,
          },
          8600,
        );
        this.animateEffect({
          targets: badge,
          y: p.y - (reduced ? 72 : 112),
          alpha: 0,
          duration: reduced ? 900 : 1250,
          onComplete: () => this.releaseFloatingText(badge),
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
      const resource = fx.resource!;
      if (!this.model.reducedMotion) {
        // A resize or zoom can precede collection in the same frame.
        if (!this.resourceFlights.collecting) this.cameras.main.preRender();
        this.resourceFlights.emit(this.projectWorld(p.x, p.y - 40), resource);
      }
      this.audio.effect(
        resource === 'gold'
          ? 'Collect Gold'
          : resource === 'dark'
            ? 'Collect Dark Elixir'
            : 'Collect Elixir',
        'collect',
      );
      const text = this.acquireFloatingText(
        p.x,
        p.y - 70,
        fx.text!,
        `collect-${resource}`,
        {
          fontFamily: HEADING_FONT,
          fontStyle: 'bold',
          fontSize: '23px',
          color: resource === 'gold' ? '#ffdf66' : resource === 'dark' ? '#cfa8ff' : '#ffb5ff',
          stroke: resource === 'gold' ? '#3d2808' : resource === 'dark' ? '#231138' : '#42124d',
          strokeThickness: 4,
        },
        9000,
      );
      this.animateEffect({
        targets: text,
        y: p.y - 145,
        alpha: 0,
        duration: 1200,
        onComplete: () => this.releaseFloatingText(text),
      });
      return;
    }
    if (fx.type === 'spell-native') {
      if (this.spellArtReady(fx.text)) return;
      if (this.model.reducedMotion) return;
      const color = NATIVE_SPELL_COLOR[fx.text ?? ''] ?? 0xfff0c2;
      const radius = Math.max(0.6, fx.radius ?? 1) * 64;
      if (this.trackedSpellFallbackName(fx.text)) {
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
      } else {
        const width = radius * 0.5;
        const height = radius * 0.25;
        const normStroke = Math.max(2, Math.min(12, Math.round((3 * 128) / Math.max(16, width))));
        const ring = this.acquireEffectImage(
          this.ringShape(`spell:${normStroke}`, 128, 64, normStroke),
          p.x,
          p.y,
          color,
          0.9,
          7200,
          width / 128,
          height / 64,
        );
        this.animateEffect({
          targets: ring,
          scaleX: ring.scaleX * 4,
          scaleY: ring.scaleY * 4,
          alpha: 0,
          duration: 420,
          onComplete: () => this.releaseEffectImage(ring),
        });
      }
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
      const tracked = this.trackedSpellFallbackName(nativeName);
      if (tracked) {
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
      } else {
        const width = radius * 0.4;
        const height = radius * 0.2;
        const normStroke = Math.max(2, Math.min(14, Math.round((4 * 128) / Math.max(16, width))));
        const ring = this.acquireEffectImage(
          this.ringShape(`spell:${normStroke}`, 128, 64, normStroke),
          p.x,
          p.y,
          color,
          0.95,
          7200,
          width / 128,
          height / 64,
        );
        this.animateEffect({
          targets: ring,
          scaleX: ring.scaleX * 5,
          scaleY: ring.scaleY * 5,
          alpha: 0,
          duration: 520,
          onComplete: () => this.releaseEffectImage(ring),
        });
      }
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
      if (!tracked) this.sparks(p.x, p.y - 20, color, 16);
      if (!this.fxSounded) this.audio.play(fx.spell === 'lightning' ? 'destroy' : 'collect');
      if (fx.spell === 'lightning') this.shakeCamera(140, 0.0022);
      return;
    }
    if (fx.type === 'blast' && fx.weapon === 'cannonball') return;
    if (fx.type === 'blast') {
      const radius = (fx.radius ?? 1.5) * 64;
      const lift = fx.toAir ? AIR_LIFT : 0;
      const color = fx.color ?? 0xff9a3c;
      const width = radius * 0.55;
      const height = radius * 0.28;
      const normStroke = Math.max(2, Math.min(14, Math.round((4 * 128) / Math.max(16, width))));
      const ring = this.acquireEffectImage(
        this.ringShape(`blast:${normStroke}`, 128, 64, normStroke),
        p.x,
        p.y - 26 - lift,
        color,
        0.95,
        7400,
        width / 128,
        height / 64,
      );
      this.animateEffect({
        targets: ring,
        scaleX: ring.scaleX * 2.8,
        scaleY: ring.scaleY * 2.8,
        alpha: 0,
        duration: 380,
        onComplete: () => this.releaseEffectImage(ring),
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
      this.shakeCamera(80, 0.0016);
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
        cannon?.kind === 'cannon' &&
        !cannon.npc &&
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
      ) return;
      this.sparks(p.x, p.y - 15, 0xd9be8a, fx.major ? 34 : 16);
      if (!this.model.reducedMotion)
        this.shakeCamera(fx.major ? 340 : 80, fx.major ? 0.006 : 0.001);
      const smoke = this.acquireEffectImage(
        this.dotShape(),
        p.x,
        p.y - 20,
        0xe4d3a8,
        0.6,
        8000,
        18 / DOT_RADIUS,
      );
      this.animateEffect({
        targets: smoke,
        scale: smoke.scaleX * 2.4,
        y: p.y - 65,
        alpha: 0,
        duration: 650,
        onComplete: () => this.releaseEffectImage(smoke),
      });
    } else if (
      fx.type !== 'spawn' ||
      !this.nativeProjectiles.coversAbilityActivation(
        this.model.battle,
        fx.abilityCastId,
        this.model.reducedMotion,
      )
    ) {
      // Keep the deployment flash on the ground. In the first frame the five
      // particles coincide and would cover a Barbarian's face above the mesh.
      if (fx.type === 'spawn') this.sparks(p.x, p.y, 0xefffc5, 5, p.y);
      else this.sparks(p.x, p.y - 8, 0xffe1a0, 5);
      if (fx.type === 'spawn' && !this.model.reducedMotion) {
        const ring = this.acquireEffectImage(
          this.ringShape('spawn', 26, 13, 2.5),
          p.x,
          p.y,
          0xefffc5,
          0.85,
          p.y,
        );
        this.animateEffect({
          targets: ring,
          scaleX: ring.scaleX * 2.35,
          scaleY: ring.scaleY * 2.35,
          alpha: 0,
          duration: 280,
          onComplete: () => this.releaseEffectImage(ring),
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
    if (!this.model.screenShake) return;
    this.cameraShake.shake(duration, intensity * this.scale.canvasBounds.width * this.viewZoom);
  }

  sparks(x: number, y: number, color: number, count: number, depth = 8100) {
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
          .setDepth(depth);
      if (dot.depth !== depth) dot.setDepth(depth);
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
    // Walk cells and the native bodies they stand in for share a registration.
    // Anchor effects to that body even when its fallback image is hidden.
    const targetSheet = target && !fx.targetBuilding && !fx.targetDefender
      ? target.getData('battleSheet') as CampSheet | undefined
      : undefined;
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
        : target && targetSheet
          ? targetSheet.center * target.displayHeight / targetSheet.size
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
    const sheet = source?.getData('battleSheet') as CampSheet | undefined;
    const scale = source && sheet ? source.displayHeight / sheet.size : 1;
    const from =
      source && bodyMuzzle
        ? {
            x: p.x + facing * (sheet ? sheet.bodyWidth * scale : source.displayWidth) * bodyMuzzle.forward,
            y: p.y - (sheet
              ? (sheet.bottom + (sheet.top - sheet.bottom) * bodyMuzzle.height) * scale
              : AIR_LIFT + source.displayHeight * bodyMuzzle.height),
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
            tower?.kind === 'cannon' &&
            !tower.npc &&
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
    const mapSize = battleMapSize(this.model.battle);
    if (this.terrain && mapSize !== this.terrainMapSize) {
      this.terrainMapSize = mapSize;
      const world = this.worldBounds;
      this.terrain
        .setPosition(world.ox, world.height / 2)
        .setDisplaySize(world.width * TERRAIN_SCALE, world.height * TERRAIN_SCALE);
    }
    if (this.paused || this.contextGone()) return;
    this.updateIdleRate();
    this.renderClock = time;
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
  ghostScreenPoint(): GhostScreenPoint | null {
    const ghost = this.lastGhostTile;
    if (
      !ghost ||
      (!this.model.placement &&
        !this.model.decorationPlacement &&
        this.model.movingObstacle === null)
    )
      return null;
    const pt = this.screenFor(ghost.x + ghost.size, ghost.y + ghost.size);
    // Keep the footprint and all four arrow tips clear when the pair moves
    // away from its preferred position near a screen edge or the HUD.
    const radius = ghost.size * 32 * this.viewZoom;
    const scale = Math.max(this.viewZoom, 0.5);
    const halfWidth = Math.max(radius, radius / 2 + 30 * scale);
    const centerY = pt.y - radius / 2;
    const halfHeight = Math.max(radius / 2, radius / 4 + 27 * scale);
    return {
      ...pt, valid: ghost.valid,
      footprint: {
        left: pt.x - halfWidth, right: pt.x + halfWidth,
        top: centerY - halfHeight, bottom: centerY + halfHeight,
      },
    };
  }
  private notifyGhostScreen() {
    const next = this.ghostScreenPoint();
    const prev = this.lastGhostScreen;
    if (
      prev === next ||
      (prev &&
        next &&
        prev.valid === next.valid &&
        Math.abs(prev.footprint.top - next.footprint.top) < 0.75 &&
        Math.abs(prev.x - next.x) < 0.75 &&
        Math.abs(prev.y - next.y) < 0.75)
    )
      return;
    this.lastGhostScreen = next;
    this.onGhostScreen(next);
  }
  private recordDeployRipple(x: number, y: number) {
    if (this.model.reducedMotion) return;
    const isHero = !!this.model.activeHero || !!this.model.activeHeroKind;
    this.deployRipples.push({
      x,
      y,
      at: performance.now(),
      color: isHero ? 0xffd654 : 0x8fff73,
    });
    if (this.deployRipples.length > 14) this.deployRipples.shift();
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
    if (!spellTargetInBounds(grid.x, grid.y, battleMapSize(battle), battle.spellCastMargin)) return;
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
    const w = radius * 64 * Math.SQRT2 * pulse;
    const h = radius * 32 * Math.SQRT2 * pulse;
    g.fillStyle(color, 0.12);
    g.fillEllipse(p.x, p.y, w, h);
    g.lineStyle(2.5, color, 0.9);
    g.strokeEllipse(p.x, p.y, w, h);
    g.lineStyle(1.5, 0xffffff, 0.82);
    g.lineBetween(p.x - 8, p.y, p.x + 8, p.y);
    g.lineBetween(p.x, p.y - 4, p.x, p.y + 4);
  }
  private syncSelectedNameplate(b: Building | undefined) {
    const hide =
      !b ||
      b.hp <= 0 ||
      !this.model.visibleBuilding(b) ||
      this.model.wallMove ||
      this.model.hasBuildingDrag ||
      this.model.editPhotoMode;
    if (hide) {
      if (this.nameplate?.visible) this.nameplate.setVisible(false);
      return;
    }
    const im = this.sprites.get(b.id);
    if (!im || !im.visible) {
      if (this.nameplate?.visible) this.nameplate.setVisible(false);
      return;
    }
    const def = BUILDINGS[b.kind];
    const text = `${def.name} (Level ${b.level})`;
    if (!this.nameplate) {
      this.nameplate = this.add
        .text(0, 0, text, {
          fontFamily: HEADING_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fff8dc',
          stroke: '#241406',
          strokeThickness: 4,
          shadow: { offsetX: 0, offsetY: 2, color: '#000000', blur: 2, fill: true, stroke: true },
        })
        .setOrigin(0.5, 1)
        .setDepth(9100);
      this.nameplateText = text;
    } else if (this.nameplateText !== text) {
      this.nameplate.setText(text);
      this.nameplateText = text;
    }
    // Keep the caption above the sleep marks without extending the hitbox.
    const nativeBounds = b.kind === 'clancastle' && !b.npc && !b.upgradeEnd && castleSleeping(this.model, b.id)
      ? castleBounds(b.level, 'sleep')
      : this.nativeBuildingBounds(b);
    const topY = nativeBounds
      ? im.y + nativeBounds[1] - 10
      : im.y - im.displayHeight * (['camp', 'xbow', 'darkstorage'].includes(b.kind) ? im.originY : 0.88) - 8;
    const bounce =
      this.selectAt > 0 && !this.model.reducedMotion
        ? Math.sin(Math.min(1, (performance.now() - this.selectAt) / 180) * Math.PI) * 7
        : 0;
    const timer = this.upgradeTimers.get(b.id);
    const plate = this.nameplate.setPosition(im.x, topY - bounce - (timer?.height ?? 0));
    const menu = this.buildingMenuBounds;
    if (!menu) {
      plate.setVisible(true);
      return;
    }
    // The fixed strip already carries the title. Avoid a second title showing
    // through its translucent faces while panning the building underneath.
    const camera = this.cameras.main;
    const p = camera.matrixCombined.transformPoint(plate.x, plate.y, this.nameplatePoint);
    const { canvasBounds, displayScale } = this.scale;
    const x = canvasBounds.left + p.x / displayScale.x;
    const y = canvasBounds.top + p.y / displayScale.y;
    const w = plate.displayWidth * camera.zoomX / displayScale.x / 2;
    const h = plate.displayHeight * camera.zoomY / displayScale.y;
    plate.setVisible(y <= menu.top || y - h >= menu.bottom || x + w <= menu.left || x - w >= menu.right);
  }
  /** Dramatic golden-crimson shockwave & world banner when the enemy Town Hall falls. */
  private showTownHallDestroyed(p: { x: number; y: number }) {
    const reduced = this.model.reducedMotion;
    this.audio.duckMusic(0.32, 950, 600);
    if (!reduced) {
      this.shakeCamera(220, 0.0045);
      this.sparks(p.x, p.y - 36, 0xffd654, 24);
      const outer = this.acquireEffectImage(
        this.ringShape('th-outer', 130, 65, 5),
        p.x,
        p.y,
        0xffd654,
        0.95,
        8400,
      );
      this.animateEffect({
        targets: outer,
        scaleX: outer.scaleX * 2.35,
        scaleY: outer.scaleY * 2.35,
        alpha: 0,
        duration: 720,
        onComplete: () => this.releaseEffectImage(outer),
      });
      const inner = this.acquireEffectImage(
        this.ringShape('th-inner', 88, 44, 4),
        p.x,
        p.y,
        0xff5a3d,
        0.9,
        8401,
      );
      this.animateEffect({
        targets: inner,
        scaleX: inner.scaleX * 1.9,
        scaleY: inner.scaleY * 1.9,
        alpha: 0,
        duration: 540,
        onComplete: () => this.releaseEffectImage(inner),
      });
    }
    const callout = this.acquireFloatingText(
      p.x,
      p.y - 78,
      'TOWN HALL DESTROYED!',
      'th-destroyed',
      {
        fontFamily: HEADING_FONT,
        fontStyle: 'bold',
        fontSize: '22px',
        color: '#ffe878',
        stroke: '#3d1408',
        strokeThickness: 6,
      },
      8800,
    );
    this.animateEffect({
      targets: callout,
      y: p.y - (reduced ? 84 : 124),
      alpha: 0,
      duration: reduced ? 1050 : 1450,
      onComplete: () => this.releaseFloatingText(callout),
    });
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
      const worldView = this.cameras.main.worldView;
      if (
        worldView.width > 0 &&
        (Math.abs(p.x - worldView.centerX) > worldView.width / 2 + 160 ||
          Math.abs(p.y - worldView.centerY) > worldView.height / 2 + 160)
      )
        return;
      const label = delta >= 1000 ? `+${String(Math.floor(delta)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}` : `+${delta}`;
      const text = this.acquireFloatingText(
        p.x,
        p.y - 54 - yOffset,
        label,
        `loot-${resource}`,
        {
          fontFamily: HEADING_FONT,
          fontStyle: 'bold',
          fontSize: '18px',
          color: resource === 'gold' ? '#ffdf66' : resource === 'dark' ? '#cfa8ff' : '#ffb5ff',
          stroke: resource === 'gold' ? '#3d2808' : resource === 'dark' ? '#231138' : '#42124d',
          strokeThickness: 4,
        },
        9020,
      );
      this.animateEffect({
        targets: text,
        y: p.y - (reduced ? 54 + yOffset : 112 + yOffset),
        alpha: 0,
        duration: 950,
        onComplete: () => this.releaseFloatingText(text),
      });
    };
    emit(dGold, 'gold', ['goldstorage', 'goldmine', 'townhall'], 0);
    emit(dElixir, 'elixir', ['elixirstorage', 'collector', 'townhall'], dGold > 0 ? 20 : 0);
    emit(dDark, 'dark', ['darkstorage', 'darkdrill', 'townhall'], (dGold > 0 ? 20 : 0) + (dElixir > 0 ? 20 : 0));
  }
  screenFor(x: number, y: number) {
    // Refresh after programmatic pan/zoom and use the same shaken transform as picking.
    this.cameras.main.preRender();
    return this.projectScreen(x, y);
  }
  private projectScreen(x: number, y: number) {
    const p = iso(x, y);
    return this.projectWorld(p.x, p.y);
  }
  private projectWorld(x: number, y: number) {
    const rect = this.scale.canvasBounds;
    const projected = this.cameras.main.matrixCombined.transformPoint(x, y);
    return {
      x: rect.left + projected.x / this.scale.displayScale.x,
      y: rect.top + projected.y / this.scale.displayScale.y,
    };
  }
}
