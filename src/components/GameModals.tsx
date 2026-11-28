import React from 'react';
import {
  ArrowRight,
  Compass,
  Gem,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { BOSS_MAP } from '../game/data/bosses';
import { HERO_MAP } from '../game/data/characters';
import { AudioManager } from '../game/systems/AudioManager';
import { LevelResultSummary } from '../game/types';

interface PauseModalProps {
  levelLabel: string;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onWorldMap: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelLabel,
  onResume,
  onRestart,
  onSettings,
  onWorldMap,
}) => {
  const click = (fn: () => void) => {
    AudioManager.playClick();
    fn();
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4 pointer-events-auto">
      <div className="w-full max-w-sm bg-[#0b2116] border border-amber-400/35 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="text-center">
          <div className="text-xs text-emerald-300 font-semibold">{levelLabel}</div>
          <h2 className="font-display font-extrabold text-2xl text-amber-300 mt-0.5">
            Game Paused
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => click(onResume)}
            className="btn-adventure w-full py-3 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_4px_0_#78350f] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume Adventure</span>
          </button>

          <button
            onClick={() => click(onRestart)}
            className="btn-adventure w-full py-2.5 rounded-xl bg-emerald-900/70 border border-emerald-400/25 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Level</span>
          </button>

          <button
            onClick={() => click(onSettings)}
            className="btn-adventure w-full py-2.5 rounded-xl bg-emerald-900/70 border border-emerald-400/25 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>

          <button
            onClick={() => click(onWorldMap)}
            className="btn-adventure w-full py-2.5 rounded-xl bg-slate-900/80 border border-white/15 text-emerald-100 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Return to World Map</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  result: LevelResultSummary;
  onNextLevel: () => void;
  onReplay: () => void;
  onWorldMap: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  result,
  onNextLevel,
  onReplay,
  onWorldMap,
}) => {
  const hasNext = result.worldId < 7 || result.levelNum < 10;
  const boss = result.bossDefeated ? BOSS_MAP[result.bossDefeated] : null;
  const unlockedHero = result.newlyUnlockedCharacter
    ? HERO_MAP[result.newlyUnlockedCharacter]
    : null;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4 pointer-events-auto">
      <div className="w-full max-w-md bg-[#0b2217] border border-amber-400/50 rounded-2xl p-6 shadow-2xl space-y-5 text-center">
        <div>
          <div className="text-xs font-semibold text-emerald-300">
            World {result.worldId} · Level {result.levelNum}
          </div>
          <h2 className="font-display font-extrabold text-3xl text-amber-300 mt-1">
            Level Complete!
          </h2>
          <p className="text-xs text-emerald-100/75 mt-1">{result.levelName}</p>
        </div>

        {/* 3 Stars Display */}
        <div className="flex items-center justify-center gap-3 py-1">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-10 h-10 transition-transform ${
                s <= result.stars
                  ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                  : 'text-slate-700 fill-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2.5 bg-black/35 border border-white/10 rounded-xl p-3 text-xs tabular-nums">
          <div>
            <div className="text-emerald-200/65">Gems</div>
            <div className="font-mono-num font-bold text-base text-emerald-300 flex items-center justify-center gap-1 mt-0.5">
              <Gem className="w-4 h-4" /> +{result.gemsEarned}
            </div>
          </div>
          <div>
            <div className="text-emerald-200/65">Crystals</div>
            <div className="font-mono-num font-bold text-base text-sky-300 flex items-center justify-center gap-1 mt-0.5">
              <Sparkles className="w-4 h-4" /> {result.crystalsFound}/{result.totalCrystals}
            </div>
          </div>
          <div>
            <div className="text-emerald-200/65">Time</div>
            <div className="font-mono-num font-bold text-base text-amber-200 mt-0.5">
              {result.elapsedSec}s
            </div>
          </div>
        </div>

        {/* Unlock Celebrations */}
        {(boss || result.newlyUnlockedWorld || unlockedHero) && (
          <div className="bg-amber-950/50 border border-amber-400/40 rounded-xl p-3 space-y-1 text-xs text-amber-200">
            {boss && (
              <div className="flex items-center justify-center gap-1.5 font-bold">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Relic Claimed: {boss.relicName}</span>
              </div>
            )}
            {result.newlyUnlockedWorld && (
              <div>World 0{result.newlyUnlockedWorld} is now unlocked!</div>
            )}
            {unlockedHero && (
              <div>New Hero Unlocked: {unlockedHero.name} ({unlockedHero.title})!</div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {hasNext && (
            <button
              onClick={() => {
                AudioManager.playClick();
                onNextLevel();
              }}
              className="btn-adventure w-full py-3 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_4px_0_#78350f] cursor-pointer"
            >
              <span>Next Level</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                AudioManager.playClick();
                onReplay();
              }}
              className="btn-adventure py-2.5 rounded-xl bg-emerald-900/75 border border-emerald-400/25 text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>

            <button
              onClick={() => {
                AudioManager.playClick();
                onWorldMap();
              }}
              className="btn-adventure py-2.5 rounded-xl bg-slate-900/80 border border-white/15 text-emerald-100 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>World Map</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  gemsKept: number;
  onRetry: () => void;
  onWorldMap: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  gemsKept,
  onRetry,
  onWorldMap,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4 pointer-events-auto">
      <div className="w-full max-w-sm bg-[#1b0c10] border border-rose-500/40 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
        <h2 className="font-display font-extrabold text-3xl text-rose-400">Defeated!</h2>
        <p className="text-xs text-rose-100/75">
          Your hero fell in battle, but you salvaged{' '}
          <span className="font-mono-num font-bold text-emerald-300">
            +{Math.floor(gemsKept * 0.5)} Gems
          </span>{' '}
          from the expedition.
        </p>

        <div className="flex flex-col gap-2.5 pt-2">
          <button
            onClick={() => {
              AudioManager.playClick();
              onRetry();
            }}
            className="btn-adventure w-full py-3 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_4px_0_#78350f] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>

          <button
            onClick={() => {
              AudioManager.playClick();
              onWorldMap();
            }}
            className="btn-adventure w-full py-2.5 rounded-xl bg-slate-900/80 border border-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Return to World Map</span>
          </button>
        </div>
      </div>
    </div>
  );
};
