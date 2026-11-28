import {
  CollectibleBlueprint,
  DifficultyTier,
  EnemyId,
  EnemySpawnBlueprint,
  HazardZoneBlueprint,
  InteractiveBlueprint,
  LevelBlueprint,
  PlatformBlueprint,
  PowerUpType,
} from '../types';
import { WORLDS } from './worlds';

type ChunkKind =
  | 'meadow_intro'
  | 'canopy_bridge'
  | 'vine_gorge'
  | 'waterfall_climb'
  | 'underground_cave'
  | 'elevator_tower'
  | 'secret_switch_vault'
  | 'crate_puzzle'
  | 'gauntlet_run'
  | 'wind_chasm'
  | 'temple_ruins'
  | 'sunken_aqueduct'
  | 'twin_path_canopy'
  | 'guardian_gauntlet'
  | 'boss_arena';

interface LevelMeta {
  name: string;
  subtitle: string;
  difficulty: DifficultyTier;
  chunks: ChunkKind[];
  powerUps: PowerUpType[];
}

interface WorldEnemyTiers {
  early: EnemyId[];
  mid: EnemyId[];
  elite: EnemyId[];
}

const WORLD_ENEMY_TIERS: Record<number, WorldEnemyTiers> = {
  1: {
    early: ['jungle_crawler', 'flying_bat'],
    mid: ['poison_plant', 'armored_beetle', 'giant_spider'],
    elite: ['forest_troll', 'armored_beetle', 'poison_plant'],
  },
  2: {
    early: ['jungle_crawler', 'flying_dinosaur'],
    mid: ['armored_beetle', 'flying_dinosaur', 'stone_guardian'],
    elite: ['giant_dinosaur', 'stone_guardian', 'flying_dinosaur'],
  },
  3: {
    early: ['flying_bat', 'crystal_creature'],
    mid: ['crystal_creature', 'stone_guardian', 'giant_spider'],
    elite: ['ancient_guardian', 'crystal_creature', 'stone_guardian'],
  },
  4: {
    early: ['sand_scorpion', 'flying_bat'],
    mid: ['sand_scorpion', 'poison_plant', 'stone_guardian'],
    elite: ['desert_guardian', 'sand_scorpion', 'stone_guardian'],
  },
  5: {
    early: ['flying_bat', 'ice_creature'],
    mid: ['ice_creature', 'crystal_creature', 'stone_guardian'],
    elite: ['frost_yeti', 'ice_creature', 'crystal_creature'],
  },
  6: {
    early: ['flying_dinosaur', 'sky_guardian'],
    mid: ['sky_guardian', 'crystal_creature', 'ancient_guardian'],
    elite: ['giant_flying', 'sky_guardian', 'ancient_guardian'],
  },
  7: {
    early: ['fire_creature', 'dark_fiend'],
    mid: ['fire_creature', 'shadow_monster', 'lava_beast'],
    elite: ['dark_knight', 'lava_beast', 'shadow_monster'],
  },
};

const LEVEL_CATALOG: Record<number, LevelMeta[]> = {
  1: [
    { name: 'Sunlit Canopy Trail', subtitle: 'First steps into the Enchanted Jungle', difficulty: 'Intro', chunks: ['meadow_intro', 'temple_ruins', 'canopy_bridge', 'crate_puzzle', 'twin_path_canopy', 'waterfall_climb', 'sunken_aqueduct'], powerUps: ['super_jump', 'gem_magnet'] },
    { name: 'Whispering Vines', subtitle: 'Swing across emerald river gorges', difficulty: 'Intro', chunks: ['meadow_intro', 'vine_gorge', 'temple_ruins', 'canopy_bridge', 'twin_path_canopy', 'secret_switch_vault', 'waterfall_climb'], powerUps: ['gem_magnet', 'super_jump'] },
    { name: 'Emerald Cascade', subtitle: 'Scale the twin temple waterfalls', difficulty: 'Adventure', chunks: ['meadow_intro', 'canopy_bridge', 'waterfall_climb', 'temple_ruins', 'vine_gorge', 'crate_puzzle', 'sunken_aqueduct'], powerUps: ['speed_boost', 'super_jump'] },
    { name: 'Mossy Hollow Caves', subtitle: 'Subterranean glowing mushroom tunnels', difficulty: 'Adventure', chunks: ['meadow_intro', 'underground_cave', 'temple_ruins', 'secret_switch_vault', 'twin_path_canopy', 'canopy_bridge', 'guardian_gauntlet'], powerUps: ['magic_shield', 'gem_magnet'] },
    { name: 'Ruins of the Sunstone', subtitle: 'Ancient lifts and hidden chambers', difficulty: 'Adventure', chunks: ['canopy_bridge', 'temple_ruins', 'elevator_tower', 'crate_puzzle', 'sunken_aqueduct', 'vine_gorge', 'twin_path_canopy'], powerUps: ['double_dash', 'gem_magnet'] },
    { name: 'Spiderweb Ravine', subtitle: 'High canopy leaps over deep waters', difficulty: 'Challenge', chunks: ['twin_path_canopy', 'vine_gorge', 'underground_cave', 'waterfall_climb', 'temple_ruins', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['temp_flight', 'magic_shield'] },
    { name: 'Temple of Twin Rivers', subtitle: 'Unlock the sunken switch vault', difficulty: 'Challenge', chunks: ['canopy_bridge', 'sunken_aqueduct', 'secret_switch_vault', 'elevator_tower', 'temple_ruins', 'waterfall_climb', 'guardian_gauntlet'], powerUps: ['ground_smash', 'magic_shield'] },
    { name: 'Treetop Sprint', subtitle: 'Falling wooden bridges above the mist', difficulty: 'Challenge', chunks: ['twin_path_canopy', 'gauntlet_run', 'vine_gorge', 'crate_puzzle', 'sunken_aqueduct', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['speed_boost', 'invincibility'] },
    { name: 'Sanctum Approach', subtitle: 'Outsmart the forest trolls at the gate', difficulty: 'Gauntlet', chunks: ['temple_ruins', 'underground_cave', 'elevator_tower', 'secret_switch_vault', 'twin_path_canopy', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['invincibility', 'ground_smash'] },
    { name: 'Heartwood Shrine', subtitle: 'Face Grootak, Ancient Jungle Guardian', difficulty: 'Boss', chunks: ['meadow_intro', 'temple_ruins', 'canopy_bridge', 'twin_path_canopy', 'guardian_gauntlet', 'boss_arena'], powerUps: ['magic_shield', 'super_jump', 'ground_smash'] },
  ],
  2: [
    { name: 'Fern Valley Outskirts', subtitle: 'Enter the primordial canyon floor', difficulty: 'Intro', chunks: ['meadow_intro', 'temple_ruins', 'canopy_bridge', 'waterfall_climb', 'twin_path_canopy', 'crate_puzzle', 'sunken_aqueduct'], powerUps: ['speed_boost', 'super_jump'] },
    { name: 'Amber Nest Ridge', subtitle: 'Watch overhead for diving pterosaurs', difficulty: 'Adventure', chunks: ['meadow_intro', 'canopy_bridge', 'vine_gorge', 'temple_ruins', 'waterfall_climb', 'secret_switch_vault', 'sunken_aqueduct'], powerUps: ['super_jump', 'magic_shield'] },
    { name: 'Fossil Spine Crossing', subtitle: 'Cross towering prehistoric rib bridges', difficulty: 'Adventure', chunks: ['temple_ruins', 'gauntlet_run', 'canopy_bridge', 'twin_path_canopy', 'crate_puzzle', 'vine_gorge', 'guardian_gauntlet'], powerUps: ['gem_magnet', 'speed_boost'] },
    { name: 'Rumble Cavern', subtitle: 'Dodging falling boulders underground', difficulty: 'Adventure', chunks: ['meadow_intro', 'underground_cave', 'elevator_tower', 'temple_ruins', 'underground_cave', 'canopy_bridge', 'guardian_gauntlet'], powerUps: ['magic_shield', 'double_dash'] },
    { name: 'Raptor Gorge', subtitle: 'Fast sprints through terraced valleys', difficulty: 'Challenge', chunks: ['twin_path_canopy', 'gauntlet_run', 'vine_gorge', 'sunken_aqueduct', 'secret_switch_vault', 'waterfall_climb', 'guardian_gauntlet'], powerUps: ['double_dash', 'speed_boost'] },
    { name: 'Tar Pit Catwalks', subtitle: 'Precision swinging above canyon streams', difficulty: 'Challenge', chunks: ['temple_ruins', 'vine_gorge', 'elevator_tower', 'sunken_aqueduct', 'gauntlet_run', 'crate_puzzle', 'guardian_gauntlet'], powerUps: ['temp_flight', 'magic_shield'] },
    { name: 'Sunken Bone Temple', subtitle: 'Ancient mechanisms sealed by stone', difficulty: 'Challenge', chunks: ['underground_cave', 'secret_switch_vault', 'temple_ruins', 'crate_puzzle', 'elevator_tower', 'twin_path_canopy', 'guardian_gauntlet'], powerUps: ['ground_smash', 'super_jump'] },
    { name: 'Stampede Basin', subtitle: 'Outpace giant valley titans', difficulty: 'Gauntlet', chunks: ['gauntlet_run', 'waterfall_climb', 'sunken_aqueduct', 'gauntlet_run', 'twin_path_canopy', 'vine_gorge', 'guardian_gauntlet'], powerUps: ['invincibility', 'speed_boost'] },
    { name: 'Volcanic Rim Ascent', subtitle: 'Climb the prehistoric cliffside', difficulty: 'Gauntlet', chunks: ['temple_ruins', 'elevator_tower', 'underground_cave', 'gauntlet_run', 'secret_switch_vault', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['super_jump', 'magic_shield'] },
    { name: 'Throne of the Titan', subtitle: 'Defeat Rexaroth, The Ancient Titan', difficulty: 'Boss', chunks: ['temple_ruins', 'vine_gorge', 'sunken_aqueduct', 'gauntlet_run', 'guardian_gauntlet', 'boss_arena'], powerUps: ['magic_shield', 'double_dash', 'invincibility'] },
  ],
  3: [
    { name: 'Sapphire Foothills', subtitle: 'Gleaming prism ledges and crisp air', difficulty: 'Intro', chunks: ['meadow_intro', 'temple_ruins', 'waterfall_climb', 'crate_puzzle', 'twin_path_canopy', 'canopy_bridge', 'sunken_aqueduct'], powerUps: ['super_jump', 'gem_magnet'] },
    { name: 'Resonance Caverns', subtitle: 'Glowing crystal switches unlock vaults', difficulty: 'Adventure', chunks: ['meadow_intro', 'underground_cave', 'secret_switch_vault', 'temple_ruins', 'elevator_tower', 'canopy_bridge', 'guardian_gauntlet'], powerUps: ['magic_shield', 'super_jump'] },
    { name: 'Glacier Mirror Shelf', subtitle: 'Master momentum on slick crystal paths', difficulty: 'Adventure', chunks: ['twin_path_canopy', 'gauntlet_run', 'canopy_bridge', 'sunken_aqueduct', 'vine_gorge', 'crate_puzzle', 'temple_ruins'], powerUps: ['gem_magnet', 'double_dash'] },
    { name: 'Amethyst Shafts', subtitle: 'Ascend multi-tier crystal elevators', difficulty: 'Challenge', chunks: ['temple_ruins', 'elevator_tower', 'underground_cave', 'sunken_aqueduct', 'secret_switch_vault', 'waterfall_climb', 'guardian_gauntlet'], powerUps: ['temp_flight', 'magic_shield'] },
    { name: 'Prismatic Chasm', subtitle: 'Swing between radiant crystal pillars', difficulty: 'Challenge', chunks: ['vine_gorge', 'wind_chasm', 'temple_ruins', 'crate_puzzle', 'twin_path_canopy', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['double_dash', 'temp_flight'] },
    { name: 'Shattered Spire', subtitle: 'Beware falling shards from above', difficulty: 'Challenge', chunks: ['waterfall_climb', 'underground_cave', 'sunken_aqueduct', 'gauntlet_run', 'elevator_tower', 'temple_ruins', 'guardian_gauntlet'], powerUps: ['ground_smash', 'magic_shield'] },
    { name: 'Echoing Vaults', subtitle: 'Hidden doors deep beneath the peak', difficulty: 'Gauntlet', chunks: ['secret_switch_vault', 'underground_cave', 'twin_path_canopy', 'crate_puzzle', 'sunken_aqueduct', 'secret_switch_vault', 'guardian_gauntlet'], powerUps: ['invincibility', 'ground_smash'] },
    { name: 'Aurora Ridge', subtitle: 'High-altitude leaps across ice crystals', difficulty: 'Gauntlet', chunks: ['wind_chasm', 'gauntlet_run', 'temple_ruins', 'vine_gorge', 'elevator_tower', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['temp_flight', 'speed_boost'] },
    { name: 'Overlord’s Bastion', subtitle: 'Final climb to the crystal crown', difficulty: 'Gauntlet', chunks: ['elevator_tower', 'gauntlet_run', 'underground_cave', 'twin_path_canopy', 'secret_switch_vault', 'wind_chasm', 'guardian_gauntlet'], powerUps: ['magic_shield', 'double_dash'] },
    { name: 'Prism Throne Room', subtitle: 'Confront Vaelor, Crystal Overlord', difficulty: 'Boss', chunks: ['temple_ruins', 'underground_cave', 'wind_chasm', 'elevator_tower', 'guardian_gauntlet', 'boss_arena'], powerUps: ['magic_shield', 'temp_flight', 'invincibility'] },
  ],
  4: [
    { name: 'Golden Dune Gates', subtitle: 'Warm winds over ancient sandstone', difficulty: 'Intro', chunks: ['meadow_intro', 'temple_ruins', 'canopy_bridge', 'crate_puzzle', 'twin_path_canopy', 'secret_switch_vault', 'sunken_aqueduct'], powerUps: ['speed_boost', 'gem_magnet'] },
    { name: 'Sinking Causeway', subtitle: 'Keep moving across crumbling sand spans', difficulty: 'Adventure', chunks: ['meadow_intro', 'gauntlet_run', 'canopy_bridge', 'sunken_aqueduct', 'vine_gorge', 'crate_puzzle', 'temple_ruins'], powerUps: ['super_jump', 'speed_boost'] },
    { name: 'Pyramid Vestibule', subtitle: 'Unlock buried pharaoh treasure doors', difficulty: 'Adventure', chunks: ['temple_ruins', 'underground_cave', 'secret_switch_vault', 'twin_path_canopy', 'crate_puzzle', 'elevator_tower', 'guardian_gauntlet'], powerUps: ['gem_magnet', 'magic_shield'] },
    { name: 'Sunburst Oasis', subtitle: 'Desert palms and rushing canyon canals', difficulty: 'Challenge', chunks: ['waterfall_climb', 'vine_gorge', 'sunken_aqueduct', 'canopy_bridge', 'temple_ruins', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['double_dash', 'super_jump'] },
    { name: 'Scorpion Catacombs', subtitle: 'Navigate ancient traps beneath the dunes', difficulty: 'Challenge', chunks: ['underground_cave', 'crate_puzzle', 'temple_ruins', 'underground_cave', 'twin_path_canopy', 'secret_switch_vault', 'guardian_gauntlet'], powerUps: ['magic_shield', 'ground_smash'] },
    { name: 'Sandstorm Crossing', subtitle: 'Fierce desert gusts challenge every jump', difficulty: 'Challenge', chunks: ['wind_chasm', 'gauntlet_run', 'sunken_aqueduct', 'vine_gorge', 'waterfall_climb', 'temple_ruins', 'guardian_gauntlet'], powerUps: ['temp_flight', 'speed_boost'] },
    { name: 'Obelisk Elevators', subtitle: 'Vertical sandstone lifts in twin towers', difficulty: 'Gauntlet', chunks: ['elevator_tower', 'secret_switch_vault', 'twin_path_canopy', 'gauntlet_run', 'crate_puzzle', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['ground_smash', 'magic_shield'] },
    { name: 'Mirage Aqueduct', subtitle: 'Long-distance leaps across crumbling arches', difficulty: 'Gauntlet', chunks: ['sunken_aqueduct', 'gauntlet_run', 'wind_chasm', 'vine_gorge', 'temple_ruins', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['invincibility', 'double_dash'] },
    { name: 'Pharaoh’s Inner Seal', subtitle: 'Break the final vault before the Emperor', difficulty: 'Gauntlet', chunks: ['underground_cave', 'elevator_tower', 'secret_switch_vault', 'twin_path_canopy', 'gauntlet_run', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['magic_shield', 'ground_smash'] },
    { name: 'Golden Pyramid Apex', subtitle: 'Challenge Kheprios, The Sand Emperor', difficulty: 'Boss', chunks: ['temple_ruins', 'sunken_aqueduct', 'wind_chasm', 'gauntlet_run', 'guardian_gauntlet', 'boss_arena'], powerUps: ['magic_shield', 'speed_boost', 'invincibility'] },
  ],
  5: [
    { name: 'Frostpine Woods', subtitle: 'Snow-dusted pines and icy brooks', difficulty: 'Intro', chunks: ['meadow_intro', 'temple_ruins', 'canopy_bridge', 'waterfall_climb', 'twin_path_canopy', 'crate_puzzle', 'sunken_aqueduct'], powerUps: ['super_jump', 'magic_shield'] },
    { name: 'Icicle Gorge', subtitle: 'Time your dash beneath hanging icicles', difficulty: 'Adventure', chunks: ['meadow_intro', 'underground_cave', 'vine_gorge', 'temple_ruins', 'canopy_bridge', 'secret_switch_vault', 'guardian_gauntlet'], powerUps: ['magic_shield', 'double_dash'] },
    { name: 'Permafrost Bridges', subtitle: 'Breaking ice slabs over glacial waters', difficulty: 'Adventure', chunks: ['gauntlet_run', 'waterfall_climb', 'sunken_aqueduct', 'crate_puzzle', 'twin_path_canopy', 'vine_gorge', 'temple_ruins'], powerUps: ['double_dash', 'super_jump'] },
    { name: 'Frozen Watchtower', subtitle: 'Scale icy castle elevators and battlements', difficulty: 'Challenge', chunks: ['elevator_tower', 'secret_switch_vault', 'temple_ruins', 'underground_cave', 'canopy_bridge', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['gem_magnet', 'magic_shield'] },
    { name: 'Snowdrift Pass', subtitle: 'Blizzard winds across mountain ridges', difficulty: 'Challenge', chunks: ['wind_chasm', 'gauntlet_run', 'twin_path_canopy', 'vine_gorge', 'waterfall_climb', 'temple_ruins', 'guardian_gauntlet'], powerUps: ['temp_flight', 'speed_boost'] },
    { name: 'Glacier Vaults', subtitle: 'Push frozen blocks to uncover relics', difficulty: 'Challenge', chunks: ['crate_puzzle', 'underground_cave', 'sunken_aqueduct', 'secret_switch_vault', 'elevator_tower', 'twin_path_canopy', 'guardian_gauntlet'], powerUps: ['ground_smash', 'magic_shield'] },
    { name: 'Yeti’s Ravine', subtitle: 'Fend off leaping frost beasts on ice', difficulty: 'Gauntlet', chunks: ['gauntlet_run', 'vine_gorge', 'underground_cave', 'temple_ruins', 'sunken_aqueduct', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['invincibility', 'speed_boost'] },
    { name: 'Citadel Drawbridge', subtitle: 'Shattering ice spans at full sprint', difficulty: 'Gauntlet', chunks: ['gauntlet_run', 'elevator_tower', 'wind_chasm', 'twin_path_canopy', 'secret_switch_vault', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['double_dash', 'magic_shield'] },
    { name: 'Heart of the Blizzard', subtitle: 'Final corridor of the Frozen Castle', difficulty: 'Gauntlet', chunks: ['underground_cave', 'gauntlet_run', 'elevator_tower', 'wind_chasm', 'temple_ruins', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['temp_flight', 'invincibility'] },
    { name: 'Glacier Throne', subtitle: 'Battle Glacimaw, The Frozen Beast', difficulty: 'Boss', chunks: ['temple_ruins', 'underground_cave', 'wind_chasm', 'gauntlet_run', 'guardian_gauntlet', 'boss_arena'], powerUps: ['magic_shield', 'super_jump', 'ground_smash'] },
  ],
  6: [
    { name: 'Cloudspire Landing', subtitle: 'Step onto sunlit floating meadows', difficulty: 'Intro', chunks: ['meadow_intro', 'wind_chasm', 'temple_ruins', 'canopy_bridge', 'twin_path_canopy', 'crate_puzzle', 'sunken_aqueduct'], powerUps: ['temp_flight', 'super_jump'] },
    { name: 'Zephyr Falls', subtitle: 'Waterfalls pouring into endless sky', difficulty: 'Adventure', chunks: ['waterfall_climb', 'wind_chasm', 'temple_ruins', 'vine_gorge', 'sunken_aqueduct', 'secret_switch_vault', 'twin_path_canopy'], powerUps: ['super_jump', 'temp_flight'] },
    { name: 'Skyvine Archipelago', subtitle: 'Swing from island to floating island', difficulty: 'Adventure', chunks: ['vine_gorge', 'wind_chasm', 'canopy_bridge', 'twin_path_canopy', 'vine_gorge', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['gem_magnet', 'double_dash'] },
    { name: 'Nimbus Temple', subtitle: 'Cloud elevators and aerial switches', difficulty: 'Challenge', chunks: ['elevator_tower', 'secret_switch_vault', 'wind_chasm', 'temple_ruins', 'crate_puzzle', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['double_dash', 'temp_flight'] },
    { name: 'Gale Canyon', subtitle: 'Chain wind updrafts over bottomless blue', difficulty: 'Challenge', chunks: ['wind_chasm', 'gauntlet_run', 'vine_gorge', 'temple_ruins', 'wind_chasm', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['temp_flight', 'speed_boost'] },
    { name: 'Wyvern Roost', subtitle: 'Dodge soaring sky dragons between cliffs', difficulty: 'Challenge', chunks: ['waterfall_climb', 'vine_gorge', 'twin_path_canopy', 'elevator_tower', 'gauntlet_run', 'wind_chasm', 'guardian_gauntlet'], powerUps: ['magic_shield', 'temp_flight'] },
    { name: 'Celestial Aqueduct', subtitle: 'Ancient stone arches high in the clouds', difficulty: 'Gauntlet', chunks: ['sunken_aqueduct', 'canopy_bridge', 'secret_switch_vault', 'wind_chasm', 'temple_ruins', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['invincibility', 'temp_flight'] },
    { name: 'Starlight Pillars', subtitle: 'High-speed island hopping through tailwinds', difficulty: 'Gauntlet', chunks: ['gauntlet_run', 'wind_chasm', 'vine_gorge', 'twin_path_canopy', 'elevator_tower', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['double_dash', 'temp_flight'] },
    { name: 'Dragon’s Aerie Gate', subtitle: 'Ascend to the highest floating citadel', difficulty: 'Gauntlet', chunks: ['wind_chasm', 'elevator_tower', 'gauntlet_run', 'temple_ruins', 'secret_switch_vault', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['magic_shield', 'ground_smash'] },
    { name: 'Storm Peak Sanctuary', subtitle: 'Tame Zephyrus, The Sky Dragon', difficulty: 'Boss', chunks: ['temple_ruins', 'vine_gorge', 'wind_chasm', 'elevator_tower', 'guardian_gauntlet', 'boss_arena'], powerUps: ['temp_flight', 'magic_shield', 'invincibility'] },
  ],
  7: [
    { name: 'Ashwood Border', subtitle: 'Enter the shadowed monster frontier', difficulty: 'Intro', chunks: ['meadow_intro', 'temple_ruins', 'canopy_bridge', 'underground_cave', 'twin_path_canopy', 'secret_switch_vault', 'sunken_aqueduct'], powerUps: ['magic_shield', 'super_jump'] },
    { name: 'Obsidian Drawbridge', subtitle: 'Cross magma rivers on moving iron spans', difficulty: 'Adventure', chunks: ['gauntlet_run', 'vine_gorge', 'sunken_aqueduct', 'crate_puzzle', 'elevator_tower', 'temple_ruins', 'guardian_gauntlet'], powerUps: ['super_jump', 'double_dash'] },
    { name: 'Cinder Cavern', subtitle: 'Subterranean lava vents and falling stone', difficulty: 'Challenge', chunks: ['underground_cave', 'secret_switch_vault', 'temple_ruins', 'underground_cave', 'twin_path_canopy', 'gauntlet_run', 'guardian_gauntlet'], powerUps: ['double_dash', 'magic_shield'] },
    { name: 'Gargoyle Battlements', subtitle: 'Ascend the outer fortress walls', difficulty: 'Challenge', chunks: ['elevator_tower', 'waterfall_climb', 'vine_gorge', 'sunken_aqueduct', 'secret_switch_vault', 'temple_ruins', 'guardian_gauntlet'], powerUps: ['temp_flight', 'ground_smash'] },
    { name: 'Clockwork Bastion', subtitle: 'Mechanical castle lifts and switch gates', difficulty: 'Challenge', chunks: ['crate_puzzle', 'elevator_tower', 'secret_switch_vault', 'twin_path_canopy', 'gauntlet_run', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['ground_smash', 'magic_shield'] },
    { name: 'Shadow Wraith Hall', subtitle: 'Teleporting phantoms ambush in the dark', difficulty: 'Gauntlet', chunks: ['underground_cave', 'gauntlet_run', 'secret_switch_vault', 'temple_ruins', 'vine_gorge', 'twin_path_canopy', 'guardian_gauntlet'], powerUps: ['invincibility', 'magic_shield'] },
    { name: 'Magma Forge', subtitle: 'Precision leaps above roaring lava pools', difficulty: 'Gauntlet', chunks: ['wind_chasm', 'gauntlet_run', 'sunken_aqueduct', 'elevator_tower', 'crate_puzzle', 'temple_ruins', 'guardian_gauntlet'], powerUps: ['temp_flight', 'double_dash'] },
    { name: 'Dark Knight Gauntlet', subtitle: 'Break through the royal obsidian guard', difficulty: 'Gauntlet', chunks: ['gauntlet_run', 'secret_switch_vault', 'underground_cave', 'twin_path_canopy', 'gauntlet_run', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['ground_smash', 'invincibility'] },
    { name: 'Throne Keep Ascent', subtitle: 'Every mechanic tested on the final climb', difficulty: 'Gauntlet', chunks: ['elevator_tower', 'wind_chasm', 'vine_gorge', 'temple_ruins', 'gauntlet_run', 'sunken_aqueduct', 'guardian_gauntlet'], powerUps: ['temp_flight', 'magic_shield', 'invincibility'] },
    { name: 'The Obsidian Throne', subtitle: 'Final Showdown with Malakor, The Dark King', difficulty: 'Boss', chunks: ['temple_ruins', 'underground_cave', 'sunken_aqueduct', 'gauntlet_run', 'guardian_gauntlet', 'boss_arena'], powerUps: ['magic_shield', 'invincibility', 'ground_smash'] },
  ],
};

function mergeContiguousSolids(platforms: PlatformBlueprint[]): PlatformBlueprint[] {
  const solids = platforms
    .filter((p) => p.kind === 'solid')
    .sort((a, b) => a.y - b.y || a.h - b.h || a.x - b.x);
  const others = platforms.filter((p) => p.kind !== 'solid');

  const merged: PlatformBlueprint[] = [];
  for (const s of solids) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.y === s.y &&
      prev.h === s.h &&
      s.x <= prev.x + prev.w + 2 &&
      s.x + s.w >= prev.x
    ) {
      const right = Math.max(prev.x + prev.w, s.x + s.w);
      prev.x = Math.min(prev.x, s.x);
      prev.w = right - prev.x;
    } else {
      merged.push({ ...s });
    }
  }
  return [...merged, ...others];
}

function buildLevelBlueprint(worldId: number, levelNum: number, meta: LevelMeta): LevelBlueprint {
  const world = WORLDS[worldId - 1];
  const height = 1040;
  const groundY = 780;
  const solidBottomH = 300;

  const platforms: PlatformBlueprint[] = [];
  const interactives: InteractiveBlueprint[] = [];
  const enemies: EnemySpawnBlueprint[] = [];
  const collectibles: CollectibleBlueprint[] = [];
  const hazards: HazardZoneBlueprint[] = [];
  const decorations: { x: number; y: number; kind: string; scale?: number }[] = [];

  let cursorX = 0;
  let crystalPlaced = 0;
  let enemySeed = worldId * 13 + levelNum * 7;
  let switchCounter = 0;
  let powerUpCursor = 0;

  const nextPowerUp = (): PowerUpType => {
    const p = meta.powerUps[powerUpCursor % meta.powerUps.length] || 'super_jump';
    powerUpCursor++;
    return p;
  };

  const hazardKind: 'water' | 'lava' | 'sandstorm' =
    worldId === 7 ? 'lava' : worldId === 4 ? 'sandstorm' : 'water';

  // SECTION A: Safe Starting Sanctuary with First Introductory Question Box
  platforms.push({ x: 0, y: groundY, w: 540, h: solidBottomH, kind: 'solid' });
  decorations.push({ x: 120, y: groundY, kind: 'tree', scale: 1.1 });
  decorations.push({ x: 350, y: groundY, kind: 'ancient_pillar', scale: 1.0 });
  collectibles.push({ x: 220, y: groundY - 46, kind: 'gem' });
  collectibles.push({ x: 280, y: groundY - 46, kind: 'gem' });
  interactives.push({
    x: 410,
    y: groundY - 118,
    kind: 'question_box',
    powerUp: nextPowerUp(),
  });

  cursorX = 540;

  const totalChunks = meta.chunks.length;
  const isBossLevel = levelNum === 10 || meta.difficulty === 'Boss';

  // Dual checkpoints for extended normal levels (~33% and ~67%), plus 1 mid-approach checkpoint on Boss levels
  const checkpointAfterIndices = new Set<number>();
  if (!isBossLevel) {
    checkpointAfterIndices.add(Math.max(1, Math.floor(totalChunks / 3) - 1));
    checkpointAfterIndices.add(Math.max(2, Math.floor((totalChunks * 2) / 3) - 1));
  } else {
    checkpointAfterIndices.add(Math.max(1, Math.floor((totalChunks - 1) / 2) - 1));
  }

  const tiers = WORLD_ENEMY_TIERS[worldId] || WORLD_ENEMY_TIERS[1];

  const spawnTieredEnemy = (
    x: number,
    y: number,
    chunkIdx: number,
    patrolRange: number,
    forceSupport = false
  ) => {
    const progress = totalChunks > 1 ? chunkIdx / (totalChunks - 1) : 0;
    let tier: 1 | 2 | 3 = 1;
    let pool = tiers.early;
    if (progress >= 0.66) {
      tier = 3;
      pool = forceSupport ? tiers.mid : tiers.elite;
    } else if (progress >= 0.33) {
      tier = 2;
      pool = tiers.mid;
    }
    const enemyId = pool[enemySeed++ % pool.length];
    enemies.push({ x, y, enemyId, patrolRange, difficultyTier: tier });
  };

  meta.chunks.forEach((chunk, chunkIdx) => {
    const placeCheckpointAfter = checkpointAfterIndices.has(chunkIdx);

    if (chunk === 'meadow_intro') {
      const w = 860;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 120, y: groundY - 95, w: 190, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 395, y: groundY - 155, w: 210, h: 24, kind: worldId === 3 || worldId === 5 ? 'ice' : 'oneway' });
      platforms.push({ x: cursorX + 660, y: groundY - 90, w: 165, h: 24, kind: 'oneway' });

      collectibles.push({ x: cursorX + 190, y: groundY - 135, kind: 'gem' });
      collectibles.push({ x: cursorX + 245, y: groundY - 135, kind: 'gem' });
      collectibles.push({ x: cursorX + 500, y: groundY - 198, kind: 'rare_gem' });
      spawnTieredEnemy(cursorX + 560, groundY - 46, chunkIdx, 130);
      decorations.push({ x: cursorX + 110, y: groundY, kind: 'flower_patch' });
      decorations.push({ x: cursorX + 740, y: groundY, kind: 'tree', scale: 1.05 });
      cursorX += w;
    } else if (chunk === 'canopy_bridge') {
      const w = 980;
      platforms.push({ x: cursorX, y: groundY, w: 200, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 200, y: groundY - 10, w: 210, h: 24, kind: 'bridge' });
      platforms.push({ x: cursorX + 410, y: groundY, w: 140, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 575, y: groundY - 35, w: 165, h: 24, kind: 'moving', moveDx: 55, moveDy: 0, moveSpeed: 1.0 });
      platforms.push({ x: cursorX + 780, y: groundY, w: 200, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 245, y: groundY - 135, w: 185, h: 24, kind: 'oneway' });

      hazards.push({ x: cursorX + 200, y: groundY + 55, w: 210, h: solidBottomH, kind: hazardKind });
      hazards.push({ x: cursorX + 550, y: groundY + 55, w: 230, h: solidBottomH, kind: hazardKind });

      collectibles.push({ x: cursorX + 275, y: groundY - 52, kind: 'gem' });
      collectibles.push({ x: cursorX + 330, y: groundY - 52, kind: 'gem' });
      collectibles.push({ x: cursorX + 645, y: groundY - 82, kind: 'rare_gem' });
      if (crystalPlaced < 3) {
        collectibles.push({ x: cursorX + 335, y: groundY - 180, kind: 'crystal' });
        crystalPlaced++;
      }
      interactives.push({ x: cursorX + 875, y: groundY - 118, kind: 'question_box', powerUp: nextPowerUp() });
      spawnTieredEnemy(cursorX + 480, groundY - 46, chunkIdx, 45);
      spawnTieredEnemy(cursorX + 885, groundY - 46, chunkIdx, 70, true);
      decorations.push({ x: cursorX + 95, y: groundY, kind: 'waterfall', scale: 1.0 });
      cursorX += w;
    } else if (chunk === 'vine_gorge') {
      const w = 1000;
      platforms.push({ x: cursorX, y: groundY, w: 210, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 285, y: groundY - 15, w: 165, h: 24, kind: worldId === 4 ? 'sand_crumble' : 'oneway' });
      platforms.push({ x: cursorX + 525, y: groundY - 25, w: 165, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 360, y: groundY - 315, kind: 'rope', length: 185 });
      interactives.push({ x: cursorX + 600, y: groundY - 315, kind: 'rope', length: 185 });
      platforms.push({ x: cursorX + 765, y: groundY, w: 235, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 405, y: groundY - 165, w: 165, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 485, y: groundY - 190, kind: 'chest', rewardGems: 25 });

      hazards.push({ x: cursorX + 210, y: groundY + 55, w: 555, h: solidBottomH, kind: hazardKind });
      collectibles.push({ x: cursorX + 360, y: groundY - 62, kind: 'gem' });
      collectibles.push({ x: cursorX + 600, y: groundY - 72, kind: 'gem' });
      collectibles.push({ x: cursorX + 875, y: groundY - 46, kind: 'rare_gem' });
      spawnTieredEnemy(cursorX + 485, groundY - 210, chunkIdx, 55);
      spawnTieredEnemy(cursorX + 875, groundY - 46, chunkIdx, 75, true);
      decorations.push({ x: cursorX + 890, y: groundY, kind: 'tree', scale: 1.15 });
      cursorX += w;
    } else if (chunk === 'waterfall_climb') {
      const w = 980;
      platforms.push({ x: cursorX, y: groundY, w: 225, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 250, y: groundY - 80, w: 200, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 470, y: groundY - 155, w: 215, h: 24, kind: worldId === 5 ? 'ice' : 'oneway' });
      platforms.push({ x: cursorX + 555, y: groundY - 45, w: 155, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 730, y: groundY, w: 250, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 145, y: groundY - 190, w: 160, h: 24, kind: 'oneway' });

      hazards.push({ x: cursorX + 225, y: groundY + 55, w: 505, h: solidBottomH, kind: hazardKind });

      if (crystalPlaced < 3) {
        collectibles.push({ x: cursorX + 225, y: groundY - 235, kind: 'crystal' });
        crystalPlaced++;
      } else {
        collectibles.push({ x: cursorX + 225, y: groundY - 235, kind: 'rare_gem' });
      }
      decorations.push({ x: cursorX + 565, y: groundY - 155, kind: 'waterfall', scale: 1.25 });
      collectibles.push({ x: cursorX + 350, y: groundY - 122, kind: 'gem' });
      collectibles.push({ x: cursorX + 575, y: groundY - 200, kind: 'powerup', powerUp: nextPowerUp() });
      collectibles.push({ x: cursorX + 845, y: groundY - 46, kind: 'gem' });
      spawnTieredEnemy(cursorX + 575, groundY - 200, chunkIdx, 80);
      spawnTieredEnemy(cursorX + 855, groundY - 46, chunkIdx, 85, true);
      cursorX += w;
    } else if (chunk === 'underground_cave') {
      const w = 1000;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 80, y: groundY - 375, w: 840, h: 80, kind: 'solid' });
      platforms.push({ x: cursorX + 255, y: groundY - 95, w: 220, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 545, y: groundY - 150, w: 215, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 170, y: groundY, kind: 'break_crate', rewardGems: 10 });
      interactives.push({ x: cursorX + 475, y: groundY, kind: 'spikes' });
      interactives.push({ x: cursorX + 515, y: groundY, kind: 'spikes' });
      if (worldId === 5 || worldId === 3) {
        interactives.push({ x: cursorX + 365, y: groundY - 295, kind: 'icicle' });
        interactives.push({ x: cursorX + 645, y: groundY - 295, kind: 'icicle' });
      } else if (worldId === 2 || worldId === 7) {
        interactives.push({ x: cursorX + 425, y: groundY - 295, kind: 'falling_rock' });
      }
      interactives.push({ x: cursorX + 830, y: groundY, kind: 'cave_entrance' });
      collectibles.push({ x: cursorX + 365, y: groundY - 140, kind: 'gem' });
      collectibles.push({ x: cursorX + 650, y: groundY - 195, kind: 'heart' });
      spawnTieredEnemy(cursorX + 335, groundY - 46, chunkIdx, 100);
      spawnTieredEnemy(cursorX + 650, groundY - 195, chunkIdx, 85, true);
      decorations.push({ x: cursorX + 240, y: groundY, kind: 'glow_mushroom' });
      decorations.push({ x: cursorX + 710, y: groundY, kind: 'crystal_cluster' });
      cursorX += w;
    } else if (chunk === 'elevator_tower') {
      const w = 940;
      platforms.push({ x: cursorX, y: groundY, w: 240, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 290, y: groundY - 30, w: 165, h: 24, kind: 'elevator', moveDx: 0, moveDy: -165, moveSpeed: 0.95 });
      platforms.push({ x: cursorX + 510, y: groundY - 195, w: 215, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 490, y: groundY, w: 450, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 700, y: groundY - 100, w: 170, h: 24, kind: 'rotating' });
      platforms.push({ x: cursorX + 240, y: groundY, w: 250, h: 24, kind: 'bridge' });
      hazards.push({ x: cursorX + 240, y: groundY + 55, w: 250, h: solidBottomH, kind: hazardKind });

      collectibles.push({ x: cursorX + 370, y: groundY - 195, kind: 'gem' });
      collectibles.push({ x: cursorX + 615, y: groundY - 240, kind: 'rare_gem' });
      interactives.push({ x: cursorX + 615, y: groundY - 313, kind: 'question_box', powerUp: nextPowerUp() });
      spawnTieredEnemy(cursorX + 670, groundY - 46, chunkIdx, 130);
      spawnTieredEnemy(cursorX + 615, groundY - 240, chunkIdx, 70, true);
      decorations.push({ x: cursorX + 120, y: groundY, kind: 'ancient_pillar' });
      cursorX += w;
    } else if (chunk === 'secret_switch_vault') {
      const w = 960;
      const linkId = `door_${worldId}_${levelNum}_${switchCounter++}`;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 130, y: groundY - 105, w: 195, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 375, y: groundY - 190, w: 205, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 475, y: groundY - 190, kind: 'switch', linkId });
      platforms.push({ x: cursorX + 645, y: groundY - 200, w: 250, h: 32, kind: 'solid' });
      interactives.push({ x: cursorX + 663, y: groundY, kind: 'hidden_door', linkId });
      interactives.push({ x: cursorX + 795, y: groundY, kind: 'chest', rewardGems: 35 });
      interactives.push({ x: cursorX + 225, y: groundY - 223, kind: 'question_box', powerUp: nextPowerUp() });
      if (crystalPlaced < 3) {
        collectibles.push({ x: cursorX + 735, y: groundY - 45, kind: 'crystal' });
        crystalPlaced++;
      } else {
        collectibles.push({ x: cursorX + 735, y: groundY - 45, kind: 'rare_gem' });
      }
      collectibles.push({ x: cursorX + 225, y: groundY - 148, kind: 'gem' });
      collectibles.push({ x: cursorX + 515, y: groundY - 46, kind: 'gem' });
      spawnTieredEnemy(cursorX + 425, groundY - 46, chunkIdx, 130);
      spawnTieredEnemy(cursorX + 580, groundY - 46, chunkIdx, 60, true);
      decorations.push({ x: cursorX + 875, y: groundY - 200, kind: 'ancient_pillar' });
      cursorX += w;
    } else if (chunk === 'crate_puzzle') {
      const w = 900;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 485, y: groundY - 125, w: 245, h: 26, kind: 'oneway' });
      interactives.push({ x: cursorX + 260, y: groundY, kind: 'push_box' });
      interactives.push({ x: cursorX + 365, y: groundY, kind: 'break_crate', rewardGems: 15 });
      interactives.push({ x: cursorX + 605, y: groundY - 125, kind: 'chest', rewardGems: 30, powerUp: nextPowerUp() });
      interactives.push({ x: cursorX + 410, y: groundY - 118, kind: 'question_box', powerUp: nextPowerUp() });
      collectibles.push({ x: cursorX + 545, y: groundY - 170, kind: 'rare_gem' });
      collectibles.push({ x: cursorX + 180, y: groundY - 45, kind: 'gem' });
      spawnTieredEnemy(cursorX + 785, groundY - 46, chunkIdx, 95);
      decorations.push({ x: cursorX + 120, y: groundY, kind: 'tree', scale: 0.95 });
      cursorX += w;
    } else if (chunk === 'gauntlet_run') {
      const w = 1060;
      const slabKind: PlatformBlueprint['kind'] =
        worldId === 4 ? 'sand_crumble' : worldId === 5 ? 'ice' : 'falling';
      platforms.push({ x: cursorX, y: groundY, w: 190, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 250, y: groundY - 35, w: 165, h: 24, kind: slabKind });
      platforms.push({ x: cursorX + 470, y: groundY - 65, w: 165, h: 24, kind: slabKind });
      platforms.push({ x: cursorX + 685, y: groundY - 40, w: 165, h: 24, kind: 'moving', moveDx: 45, moveDy: 0, moveSpeed: 1.15 });
      platforms.push({ x: cursorX + 895, y: groundY, w: 165, h: solidBottomH, kind: 'solid' });

      hazards.push({ x: cursorX + 190, y: groundY + 55, w: 705, h: solidBottomH, kind: hazardKind });
      collectibles.push({ x: cursorX + 105, y: groundY - 52, kind: 'powerup', powerUp: nextPowerUp() });
      collectibles.push({ x: cursorX + 330, y: groundY - 82, kind: 'gem' });
      collectibles.push({ x: cursorX + 550, y: groundY - 112, kind: 'gem' });
      collectibles.push({ x: cursorX + 765, y: groundY - 90, kind: 'rare_gem' });
      enemies.push({
        x: cursorX + 510,
        y: groundY - 190,
        enemyId: worldId === 2 || worldId === 6 ? 'flying_dinosaur' : 'flying_bat',
        patrolRange: 145,
        difficultyTier: chunkIdx >= totalChunks - 2 ? 3 : 2,
      });
      spawnTieredEnemy(cursorX + 975, groundY - 46, chunkIdx, 55);
      cursorX += w;
    } else if (chunk === 'wind_chasm') {
      const w = 1020;
      platforms.push({ x: cursorX, y: groundY, w: 195, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 265, y: groundY - 65, w: 155, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 325, y: groundY - 10, kind: 'wind_up' });
      platforms.push({ x: cursorX + 470, y: groundY - 135, w: 170, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 685, y: groundY - 10, kind: 'wind_up' });
      platforms.push({ x: cursorX + 645, y: groundY - 65, w: 145, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 810, y: groundY, w: 210, h: solidBottomH, kind: 'solid' });

      hazards.push({ x: cursorX + 195, y: groundY + 55, w: 615, h: solidBottomH, kind: hazardKind });
      collectibles.push({ x: cursorX + 335, y: groundY - 145, kind: 'gem' });
      collectibles.push({ x: cursorX + 555, y: groundY - 180, kind: crystalPlaced < 3 ? 'crystal' : 'rare_gem' });
      if (crystalPlaced < 3) crystalPlaced++;
      collectibles.push({ x: cursorX + 710, y: groundY - 145, kind: 'gem' });
      enemies.push({
        x: cursorX + 550,
        y: groundY - 220,
        enemyId: worldId === 6 ? 'giant_flying' : worldId === 2 ? 'flying_dinosaur' : 'flying_bat',
        patrolRange: 135,
        difficultyTier: chunkIdx >= totalChunks - 2 ? 3 : 2,
      });
      spawnTieredEnemy(cursorX + 910, groundY - 46, chunkIdx, 65, true);
      decorations.push({ x: cursorX + 905, y: groundY, kind: 'waterfall', scale: 1.0 });
      cursorX += w;
    } else if (chunk === 'temple_ruins') {
      // NEW CHUNK 1: Stepped ancient temple terraces with upper Question Box & twin-tier combat
      const w = 980;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 140, y: groundY - 85, w: 190, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 385, y: groundY - 165, w: 220, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 660, y: groundY - 90, w: 190, h: 24, kind: 'oneway' });

      interactives.push({ x: cursorX + 495, y: groundY - 283, kind: 'question_box', powerUp: nextPowerUp() });
      interactives.push({ x: cursorX + 755, y: groundY, kind: 'break_crate', rewardGems: 15 });
      collectibles.push({ x: cursorX + 235, y: groundY - 130, kind: 'gem' });
      collectibles.push({ x: cursorX + 455, y: groundY - 210, kind: 'rare_gem' });
      collectibles.push({ x: cursorX + 755, y: groundY - 135, kind: 'gem' });
      spawnTieredEnemy(cursorX + 480, groundY - 46, chunkIdx, 130);
      spawnTieredEnemy(cursorX + 505, groundY - 210, chunkIdx, 75, true);
      decorations.push({ x: cursorX + 110, y: groundY, kind: 'ancient_pillar', scale: 1.1 });
      decorations.push({ x: cursorX + 885, y: groundY, kind: 'ancient_pillar', scale: 1.1 });
      cursorX += w;
    } else if (chunk === 'sunken_aqueduct') {
      // NEW CHUNK 2: Wooden bridge, central ruin island with Question Box, and moving span over hazard pool
      const w = 1020;
      platforms.push({ x: cursorX, y: groundY, w: 200, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 200, y: groundY - 10, w: 200, h: 24, kind: 'bridge' });
      platforms.push({ x: cursorX + 400, y: groundY, w: 220, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 650, y: groundY - 30, w: 155, h: 24, kind: 'moving', moveDx: 40, moveDy: 0, moveSpeed: 1.05 });
      platforms.push({ x: cursorX + 830, y: groundY, w: 190, h: solidBottomH, kind: 'solid' });

      hazards.push({ x: cursorX + 200, y: groundY + 55, w: 200, h: solidBottomH, kind: hazardKind });
      hazards.push({ x: cursorX + 620, y: groundY + 55, w: 210, h: solidBottomH, kind: hazardKind });

      interactives.push({ x: cursorX + 510, y: groundY - 118, kind: 'question_box', powerUp: nextPowerUp() });
      collectibles.push({ x: cursorX + 280, y: groundY - 52, kind: 'gem' });
      collectibles.push({ x: cursorX + 340, y: groundY - 52, kind: 'gem' });
      collectibles.push({ x: cursorX + 725, y: groundY - 78, kind: 'rare_gem' });
      spawnTieredEnemy(cursorX + 510, groundY - 46, chunkIdx, 80);
      spawnTieredEnemy(cursorX + 920, groundY - 46, chunkIdx, 65, true);
      decorations.push({ x: cursorX + 440, y: groundY, kind: 'waterfall', scale: 0.95 });
      cursorX += w;
    } else if (chunk === 'twin_path_canopy') {
      // NEW CHUNK 3: Dual high/low exploration route with upper canopy Question Box & lower crate lane
      const w = 1000;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 140, y: groundY - 90, w: 200, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 390, y: groundY - 170, w: 240, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 680, y: groundY - 95, w: 190, h: 24, kind: 'oneway' });

      interactives.push({ x: cursorX + 510, y: groundY - 288, kind: 'question_box', powerUp: nextPowerUp() });
      interactives.push({ x: cursorX + 320, y: groundY, kind: 'push_box' });
      interactives.push({ x: cursorX + 430, y: groundY, kind: 'break_crate', rewardGems: 15 });
      interactives.push({ x: cursorX + 775, y: groundY - 95, kind: 'chest', rewardGems: 25 });
      collectibles.push({ x: cursorX + 240, y: groundY - 135, kind: 'gem' });
      collectibles.push({ x: cursorX + 575, y: groundY - 46, kind: 'heart' });
      spawnTieredEnemy(cursorX + 510, groundY - 215, chunkIdx, 95);
      spawnTieredEnemy(cursorX + 690, groundY - 46, chunkIdx, 120, true);
      decorations.push({ x: cursorX + 120, y: groundY, kind: 'tree', scale: 1.2 });
      decorations.push({ x: cursorX + 890, y: groundY, kind: 'tree', scale: 1.1 });
      cursorX += w;
    } else if (chunk === 'guardian_gauntlet') {
      // NEW CHUNK 4: High-stakes late-level sequence with crumbling spans, central spike island, Question Box & elite guards
      const w = 1060;
      const slabKind: PlatformBlueprint['kind'] =
        worldId === 4 ? 'sand_crumble' : worldId === 5 ? 'ice' : 'falling';
      platforms.push({ x: cursorX, y: groundY, w: 190, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 245, y: groundY - 35, w: 150, h: 24, kind: slabKind });
      platforms.push({ x: cursorX + 440, y: groundY, w: 220, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 700, y: groundY - 45, w: 150, h: 24, kind: 'moving', moveDx: 35, moveDy: 0, moveSpeed: 1.2 });
      platforms.push({ x: cursorX + 870, y: groundY, w: 190, h: solidBottomH, kind: 'solid' });

      hazards.push({ x: cursorX + 190, y: groundY + 55, w: 250, h: solidBottomH, kind: hazardKind });
      hazards.push({ x: cursorX + 660, y: groundY + 55, w: 210, h: solidBottomH, kind: hazardKind });

      interactives.push({ x: cursorX + 550, y: groundY - 118, kind: 'question_box', powerUp: nextPowerUp() });
      interactives.push({ x: cursorX + 465, y: groundY, kind: 'spikes' });
      collectibles.push({ x: cursorX + 320, y: groundY - 80, kind: 'gem' });
      collectibles.push({ x: cursorX + 775, y: groundY - 92, kind: 'rare_gem' });
      spawnTieredEnemy(cursorX + 565, groundY - 46, chunkIdx, 60);
      spawnTieredEnemy(cursorX + 960, groundY - 46, chunkIdx, 65, true);
      enemies.push({
        x: cursorX + 340,
        y: groundY - 195,
        enemyId: worldId === 6 ? 'giant_flying' : worldId === 2 ? 'flying_dinosaur' : 'flying_bat',
        patrolRange: 130,
        difficultyTier: 3,
      });
      cursorX += w;
    } else if (chunk === 'boss_arena') {
      const w = 1120;
      platforms.push({ x: cursorX, y: groundY, w, h: solidBottomH, kind: 'solid' });
      platforms.push({ x: cursorX + 120, y: groundY - 115, w: 190, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 465, y: groundY - 185, w: 190, h: 24, kind: 'oneway' });
      platforms.push({ x: cursorX + 810, y: groundY - 115, w: 190, h: 24, kind: 'oneway' });
      interactives.push({ x: cursorX + 65, y: groundY, kind: 'checkpoint' });
      interactives.push({ x: cursorX + 215, y: groundY - 233, kind: 'question_box', powerUp: meta.powerUps[0] || 'magic_shield' });
      collectibles.push({ x: cursorX + 215, y: groundY - 160, kind: 'powerup', powerUp: meta.powerUps[0] || 'magic_shield' });
      collectibles.push({ x: cursorX + 905, y: groundY - 160, kind: 'heart' });
      if (crystalPlaced < 3) {
        collectibles.push({ x: cursorX + 560, y: groundY - 230, kind: 'crystal' });
        crystalPlaced++;
      } else {
        collectibles.push({ x: cursorX + 560, y: groundY - 230, kind: 'rare_gem' });
      }
      decorations.push({ x: cursorX + 90, y: groundY, kind: 'ancient_pillar', scale: 1.3 });
      decorations.push({ x: cursorX + 1030, y: groundY, kind: 'ancient_pillar', scale: 1.3 });
      cursorX += w;
    }

    // SECTION G: Grounded Checkpoint Sanctuary Pad
    if (placeCheckpointAfter) {
      const cpPadW = 240;
      platforms.push({ x: cursorX, y: groundY, w: cpPadW, h: solidBottomH, kind: 'solid' });
      interactives.push({ x: cursorX + 120, y: groundY, kind: 'checkpoint' });
      collectibles.push({ x: cursorX + 65, y: groundY - 46, kind: 'gem' });
      collectibles.push({ x: cursorX + 175, y: groundY - 46, kind: 'gem' });
      decorations.push({ x: cursorX + 190, y: groundY, kind: 'tree', scale: 1.0 });
      cursorX += cpPadW;
    }
  });

  // Guarantee 3 crystals per level placed above safe reachable platforms
  while (crystalPlaced < 3) {
    const cx = 620 + crystalPlaced * Math.floor(Math.max(400, cursorX - 900) / 3);
    platforms.push({ x: cx - 75, y: groundY - 115, w: 150, h: 24, kind: 'oneway' });
    collectibles.push({ x: cx, y: groundY - 160, kind: 'crystal' });
    crystalPlaced++;
  }

  // SECTION H: Final Victory Sanctuary Pad
  let goalX = cursorX - 160;
  let goalY = groundY - 56;
  if (!isBossLevel) {
    platforms.push({ x: cursorX, y: groundY, w: 460, h: solidBottomH, kind: 'solid' });
    decorations.push({ x: cursorX + 340, y: groundY, kind: 'ancient_pillar', scale: 1.2 });
    collectibles.push({ x: cursorX + 95, y: groundY - 46, kind: 'gem' });
    collectibles.push({ x: cursorX + 150, y: groundY - 46, kind: 'gem' });
    goalX = cursorX + 250;
    goalY = groundY - 56;
    cursorX += 460;
  } else {
    goalX = cursorX - 160;
    goalY = groundY - 56;
  }

  const mergedPlatforms = mergeContiguousSolids(platforms);

  return {
    id: `${worldId}-${levelNum}`,
    worldId,
    levelNum,
    name: meta.name,
    subtitle: meta.subtitle,
    difficulty: meta.difficulty,
    width: cursorX,
    height,
    spawnX: 110,
    spawnY: groundY - 72,
    goalX,
    goalY,
    isBossLevel,
    bossId: isBossLevel ? world.bossId : undefined,
    hasSandstorm: worldId === 4 && levelNum >= 5,
    hasLowGravityWind: worldId === 6,
    platforms: mergedPlatforms,
    interactives,
    enemies,
    collectibles,
    hazards,
    decorations,
    parTimeSec: Math.round(cursorX / 48),
  };
}

export const ALL_LEVELS: LevelBlueprint[] = [];
export const LEVEL_MAP: Record<string, LevelBlueprint> = {};

for (let w = 1; w <= 7; w++) {
  const metas = LEVEL_CATALOG[w];
  for (let l = 1; l <= 10; l++) {
    const bp = buildLevelBlueprint(w, l, metas[l - 1]);
    ALL_LEVELS.push(bp);
    LEVEL_MAP[bp.id] = bp;
  }
}

export function getWorldLevels(worldId: number): LevelBlueprint[] {
  return ALL_LEVELS.filter((lvl) => lvl.worldId === worldId);
}
