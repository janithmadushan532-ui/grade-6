export type ScreenState =
  | 'BOOT'
  | 'MENU'
  | 'UNIT_SELECT'
  | 'WORLD_SELECT'
  | 'LEVEL_SELECT'
  | 'CHARACTER_SELECT'
  | 'SHOP'
  | 'COLLECTION'
  | 'SETTINGS'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type HeroId =
  | 'jungle_explorer'
  | 'forest_warrior'
  | 'sky_princess'
  | 'shadow_ninja'
  | 'crystal_hero'
  | 'wild_guardian';

export type HeroAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'doubleJump'
  | 'fall'
  | 'land'
  | 'attack'
  | 'special'
  | 'hurt'
  | 'victory';

export type HeroSpecialType =
  | 'double_jump'
  | 'ground_smash'
  | 'temp_flight'
  | 'quick_dash'
  | 'magic_shield'
  | 'super_strength';

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  specialName: string;
  specialType: HeroSpecialType;
  specialDescription: string;
  personality: string;
  unlockGems: number;
  unlockWorld?: number;
  speedMultiplier: number;
  jumpMultiplier: number;
  maxHealthBonus: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
}

export type PowerUpType =
  | 'super_jump'
  | 'temp_flight'
  | 'magic_shield'
  | 'gem_magnet'
  | 'speed_boost'
  | 'double_dash'
  | 'invincibility'
  | 'ground_smash';

export interface PowerUpDefinition {
  id: PowerUpType;
  name: string;
  description: string;
  durationSec: number;
  color: string;
  glowColor: string;
  iconKey: string;
}

export type EnemyId =
  | 'jungle_crawler'
  | 'flying_bat'
  | 'stone_guardian'
  | 'poison_plant'
  | 'armored_beetle'
  | 'giant_spider'
  | 'fire_creature'
  | 'ice_creature'
  | 'crystal_creature'
  | 'desert_guardian'
  | 'flying_dinosaur'
  | 'giant_dinosaur'
  | 'shadow_monster'
  | 'forest_troll'
  | 'lava_beast'
  | 'sky_guardian'
  | 'dark_knight'
  | 'giant_flying'
  | 'ancient_guardian'
  | 'dark_fiend'
  | 'sand_scorpion'
  | 'frost_yeti';

export type EnemyAIArchetype =
  | 'patrol'
  | 'fly_swoop'
  | 'turret_spit'
  | 'armored_charge'
  | 'ceiling_drop'
  | 'leap_chase'
  | 'shield_guard'
  | 'teleport_ambush';

export interface EnemyDefinition {
  id: EnemyId;
  name: string;
  worldId: number;
  ai: EnemyAIArchetype;
  hp: number;
  speed: number;
  damage: number;
  size: { w: number; h: number };
  scoreValue: number;
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
  description: string;
}

export type BossId =
  | 'jungle_guardian'
  | 'ancient_titan'
  | 'crystal_overlord'
  | 'sand_emperor'
  | 'frozen_beast'
  | 'sky_dragon'
  | 'dark_king';

export interface BossDefinition {
  id: BossId;
  name: string;
  title: string;
  worldId: number;
  maxHp: number;
  introQuote: string;
  relicName: string;
  relicDescription: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  attackPatterns: string[];
}

export interface WorldThemePalette {
  skyTop: string;
  skyBottom: string;
  farMountains: string;
  midFoliage: string;
  nearFoliage: string;
  groundTop: string;
  groundBody: string;
  groundTrim: string;
  platformWood: string;
  waterColor: string;
  ambientLight: string;
  particleColor: string;
  weather: 'fireflies' | 'embers' | 'sparkles' | 'sand' | 'snow' | 'clouds' | 'ash';
}

export interface WorldDefinition {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  mechanics: string[];
  bossId: BossId;
  mapX: number; // Percentage on World Map backdrop
  mapY: number;
  palette: WorldThemePalette;
  musicTempo: number;
  musicScale: number[];
}

export type DifficultyTier = 'Intro' | 'Adventure' | 'Challenge' | 'Gauntlet' | 'Boss';

export interface PlatformBlueprint {
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'solid'
    | 'oneway'
    | 'moving'
    | 'falling'
    | 'ice'
    | 'sand_crumble'
    | 'rotating'
    | 'elevator'
    | 'bridge';
  moveDx?: number;
  moveDy?: number;
  moveSpeed?: number;
}

export interface InteractiveBlueprint {
  x: number;
  y: number;
  kind:
    | 'push_box'
    | 'move_stone'
    | 'break_crate'
    | 'question_box'
    | 'rope'
    | 'swing_platform'
    | 'switch'
    | 'hidden_door'
    | 'chest'
    | 'checkpoint'
    | 'cave_entrance'
    | 'wind_up'
    | 'icicle'
    | 'falling_rock'
    | 'spikes';
  linkId?: string;
  length?: number;
  rewardGems?: number;
  powerUp?: PowerUpType;
  targetX?: number;
  targetY?: number;
}

export interface EnemySpawnBlueprint {
  x: number;
  y: number;
  enemyId: EnemyId;
  patrolRange?: number;
  difficultyTier?: 1 | 2 | 3;
}

export interface CollectibleBlueprint {
  x: number;
  y: number;
  kind: 'gem' | 'rare_gem' | 'crystal' | 'heart' | 'powerup';
  powerUp?: PowerUpType;
}

export interface HazardZoneBlueprint {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'water' | 'lava' | 'sandstorm';
}

export interface LevelBlueprint {
  id: string; // e.g. "1-1"
  worldId: number;
  levelNum: number; // 1..10
  name: string;
  subtitle: string;
  difficulty: DifficultyTier;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  isBossLevel: boolean;
  bossId?: BossId;
  hasSandstorm?: boolean;
  hasLowGravityWind?: boolean;
  platforms: PlatformBlueprint[];
  interactives: InteractiveBlueprint[];
  enemies: EnemySpawnBlueprint[];
  collectibles: CollectibleBlueprint[];
  hazards: HazardZoneBlueprint[];
  decorations: { x: number; y: number; kind: string; scale?: number }[];
  parTimeSec: number;
}

export interface LevelCompletionRecord {
  completed: boolean;
  stars: number; // 0..3
  bestTimeSec: number;
  bestGems: number;
}

export type TouchControlMode = 'auto' | 'always' | 'off';
export type QualityMode = 'high' | 'performance';

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  touchControls: TouchControlMode;
  quality: QualityMode;
}

export type ShopItemCategory = 'upgrade' | 'aura' | 'charm';

export interface ShopItemDefinition {
  id: string;
  name: string;
  description: string;
  cost: number;
  category: ShopItemCategory;
  color: string;
}

export interface ScienceUnitMeta {
  id: number;
  unitNumberLabel: string;
  titleSi: string;
  titleEn: string;
  subtitleSi: string;
  color: string;
}

export interface ScienceMcq {
  id: string;
  unitId: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface McqRotationState {
  selectedUnits: number[];
  currentUnitId: number;
  askedByUnit: Record<number, string[]>;
  totalAnswered: number;
  totalCorrect: number;
}

export interface ActiveMcqPrompt {
  question: ScienceMcq;
  unit: ScienceUnitMeta;
  questionNumberInCycle: number;
  totalInUnit: number;
  rewardPowerUp: PowerUpType;
}

export interface SaveData {
  version: number;
  gems: number;
  totalStars: number;
  unlockedWorlds: number[];
  unlockedCharacters: HeroId[];
  selectedCharacter: HeroId;
  completedLevels: Record<string, LevelCompletionRecord>;
  purchasedShopItems: string[];
  equippedAura: string | null;
  equippedCharm: string | null;
  discoveredEnemies: EnemyId[];
  unlockedRelics: BossId[];
  settings: GameSettings;
  mcqState: McqRotationState;
}

export interface HudSnapshot {
  worldId: number;
  levelNum: number;
  levelName: string;
  heroId: HeroId;
  hp: number;
  maxHp: number;
  gemsThisRun: number;
  totalGems: number;
  crystalsFound: number;
  totalCrystals: number;
  progressPct: number;
  elapsedSec: number;
  activePowerUp: PowerUpType | null;
  powerUpRemainingSec: number;
  powerUpDurationSec: number;
  specialCooldownPct: number; // 0 = ready, 1 = full cooldown
  bossActive: boolean;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  bannerText: string | null;
}

export interface LevelResultSummary {
  worldId: number;
  levelNum: number;
  levelName: string;
  won: boolean;
  stars: number;
  gemsEarned: number;
  crystalsFound: number;
  totalCrystals: number;
  elapsedSec: number;
  enemiesDefeated: number;
  bossDefeated?: BossId;
  newlyUnlockedWorld?: number;
  newlyUnlockedCharacter?: HeroId;
}

export interface TouchInputState {
  left: boolean;
  right: boolean;
  moveX: number;
  jump: boolean;
  jumpJustPressed: boolean;
  doubleJumpJustPressed: boolean;
  special: boolean;
  specialJustPressed: boolean;
  attackJustPressed: boolean;
}
