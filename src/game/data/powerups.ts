import { PowerUpDefinition, PowerUpType } from '../types';

export const POWERUPS: PowerUpDefinition[] = [
  {
    id: 'super_jump',
    name: 'Super Jump',
    description: 'Boosts jump height by 45% to reach lofty canopy ledges and hidden shrines.',
    durationSec: 12,
    color: '#22c55e',
    glowColor: '#86efac',
    iconKey: 'power_super_jump',
  },
  {
    id: 'temp_flight',
    name: 'Temporary Flight',
    description: 'Hold Jump to soar gracefully through the air on shimmering golden wings.',
    durationSec: 10,
    color: '#38bdf8',
    glowColor: '#bae6fd',
    iconKey: 'power_temp_flight',
  },
  {
    id: 'magic_shield',
    name: 'Magic Shield',
    description: 'Surrounds your hero with a crystal barrier that absorbs the next hit.',
    durationSec: 16,
    color: '#a855f7',
    glowColor: '#d8b4fe',
    iconKey: 'power_magic_shield',
  },
  {
    id: 'gem_magnet',
    name: 'Gem Magnet',
    description: 'Pulls nearby gems and rare crystals directly toward your hero.',
    durationSec: 15,
    color: '#f59e0b',
    glowColor: '#fde68a',
    iconKey: 'power_gem_magnet',
  },
  {
    id: 'speed_boost',
    name: 'Speed Boost',
    description: 'Charges movement speed by 40% with golden wind trails.',
    durationSec: 12,
    color: '#f97316',
    glowColor: '#fed7aa',
    iconKey: 'power_speed_boost',
  },
  {
    id: 'double_dash',
    name: 'Double Dash',
    description: 'Halves dash cooldown and lets you chain two blazing mid-air dashes.',
    durationSec: 14,
    color: '#ec4899',
    glowColor: '#fbcfe8',
    iconKey: 'power_double_dash',
  },
  {
    id: 'invincibility',
    name: 'Invincibility',
    description: 'Radiant starlight aura makes you immune to damage and defeats enemies on touch.',
    durationSec: 9,
    color: '#eab308',
    glowColor: '#fef08a',
    iconKey: 'power_invincibility',
  },
  {
    id: 'ground_smash',
    name: 'Ground Smash',
    description: 'Empowers every landing and special move with an earth-shaking shockwave.',
    durationSec: 14,
    color: '#ef4444',
    glowColor: '#fca5a5',
    iconKey: 'power_ground_smash',
  },
];

export const POWERUP_MAP: Record<PowerUpType, PowerUpDefinition> = POWERUPS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<PowerUpType, PowerUpDefinition>
);
