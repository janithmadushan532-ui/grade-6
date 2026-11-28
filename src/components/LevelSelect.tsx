import React from 'react';
import { ArrowLeft, CheckCircle2, GraduationCap, Lock, Play, Skull, Star } from 'lucide-react';
import { getWorldLevels } from '../game/data/levels';
import { WORLD_MAP } from '../game/data/worlds';
import { AudioManager } from '../game/systems/AudioManager';
import { SaveManager } from '../game/systems/SaveManager';
import { SaveData } from '../game/types';

interface LevelSelectProps {
  worldId: number;
  save: SaveData;
  onBack: () => void;
  onOpenUnits: () => void;
  onPlayLevel: (levelId: string) => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  worldId,
  save,
  onBack,
  onOpenUnits,
  onPlayLevel,
}) => {
  const world = WORLD_MAP[worldId];
  const levels = getWorldLevels(worldId);

  return (
    <div
      className="relative w-full h-full flex flex-col p-4 md:p-7 overflow-hidden pointer-events-auto"
      style={{
        background: `linear-gradient(180deg, ${world.palette.skyTop} 0%, #07140d 100%)`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/15">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              AudioManager.playClick();
              onBack();
            }}
            className="btn-adventure flex items-center gap-2 px-3.5 py-2 rounded-lg bg-black/45 border border-white/20 text-white text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>World Map</span>
          </button>
          <div>
            <div className="text-xs font-semibold text-amber-300/90">
              World 0{world.id} · {world.subtitle}
            </div>
            <h1 className="font-display font-bold text-xl md:text-2xl text-white">
              {world.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-3 text-xs text-white/80">
            {world.mechanics.slice(0, 3).map((m, idx) => (
              <React.Fragment key={m}>
                {idx > 0 && <span className="text-white/30">·</span>}
                <span>{m}</span>
              </React.Fragment>
            ))}
          </div>
          <button
            onClick={() => {
              AudioManager.playClick();
              onOpenUnits();
            }}
            className="btn-adventure flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/50 border border-amber-400/45 text-amber-200 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Units ({save.mcqState.selectedUnits.length}/11)</span>
          </button>
        </div>
      </div>

      {/* 10 Levels Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-4 overflow-y-auto custom-scroll content-start">
        {levels.map((lvl) => {
          const unlocked = SaveManager.isLevelUnlocked(worldId, lvl.levelNum);
          const rec = save.completedLevels[lvl.id];
          const completed = Boolean(rec?.completed);
          const stars = rec?.stars ?? 0;

          return (
            <button
              key={lvl.id}
              disabled={!unlocked}
              onClick={() => {
                if (!unlocked) return;
                AudioManager.playClick();
                onPlayLevel(lvl.id);
              }}
              className={`btn-adventure text-left p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                unlocked
                  ? lvl.isBossLevel
                    ? 'bg-gradient-to-b from-amber-950/90 to-red-950/90 border-amber-400/60 hover:border-amber-300 cursor-pointer'
                    : 'bg-black/45 border-white/20 hover:border-amber-300/70 cursor-pointer'
                  : 'bg-black/30 border-white/10 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num font-bold text-xs text-amber-300">
                  {lvl.worldId}-{lvl.levelNum} · {lvl.difficulty}
                </span>
                {completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : !unlocked ? (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                ) : lvl.isBossLevel ? (
                  <Skull className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Play className="w-4 h-4 text-amber-300 shrink-0" />
                )}
              </div>

              <div>
                <div className="font-display font-bold text-sm md:text-base text-white leading-tight">
                  {lvl.name}
                </div>
                <div className="text-[11px] text-white/65 mt-1 line-clamp-2">{lvl.subtitle}</div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-white/10">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= stars ? 'text-amber-400 fill-amber-400' : 'text-white/20'
                      }`}
                    />
                  ))}
                </div>
                {completed && rec?.bestTimeSec ? (
                  <span className="text-[11px] font-mono-num text-emerald-200/80">
                    {rec.bestTimeSec}s
                  </span>
                ) : (
                  <span className="text-[11px] text-white/50">
                    {unlocked ? 'Play' : 'Locked'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
