import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, GraduationCap, Lock, Star } from 'lucide-react';
import { WORLDS } from '../game/data/worlds';
import { AudioManager } from '../game/systems/AudioManager';
import { SaveData } from '../game/types';

interface WorldSelectProps {
  save: SaveData;
  onBack: () => void;
  onOpenUnits: () => void;
  onSelectWorld: (worldId: number) => void;
}

export const WorldSelect: React.FC<WorldSelectProps> = ({ save, onBack, onOpenUnits, onSelectWorld }) => {
  const [hoveredWorldId, setHoveredWorldId] = useState<number>(
    save.unlockedWorlds[save.unlockedWorlds.length - 1] || 1
  );

  const focusedWorld = WORLDS.find((w) => w.id === hoveredWorldId) || WORLDS[0];

  const getWorldProgress = (worldId: number) => {
    let completed = 0;
    let stars = 0;
    for (let l = 1; l <= 10; l++) {
      const rec = save.completedLevels[`${worldId}-${l}`];
      if (rec?.completed) {
        completed++;
        stars += rec.stars;
      }
    }
    return { completed, stars };
  };

  return (
    <div className="relative w-full h-full bg-[#091810] flex flex-col overflow-hidden pointer-events-auto">
      {/* Illustrated 7-Biome World Map Backdrop */}
      <img
        src="/src/assets/images/world_map_backdrop_1795873823013.jpg"
        alt="Seven Lost Worlds Map"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-85"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(7,20,14,0.82) 0%, rgba(7,20,14,0.18) 26%, rgba(7,20,14,0.18) 68%, rgba(7,20,14,0.92) 100%)',
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              AudioManager.playClick();
              onBack();
            }}
            className="btn-adventure flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0d2419]/90 border border-emerald-400/30 text-emerald-50 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <h1 className="font-display font-bold text-xl md:text-2xl text-amber-300 drop-shadow">
            World Map — Seven Lost Realms
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              AudioManager.playClick();
              onOpenUnits();
            }}
            className="btn-adventure flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d2419]/90 border border-amber-400/45 text-amber-200 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Science Units ({save.mcqState.selectedUnits.length}/11)</span>
          </button>
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300 tabular-nums">
            <Star className="w-4 h-4 fill-amber-400" />
            <span className="font-mono-num">{save.totalStars} / 210 Stars</span>
          </div>
        </div>
      </div>

      {/* Interactive Biome Landmarks */}
      <div className="relative z-10 flex-1 min-h-0">
        {WORLDS.map((w) => {
          const unlocked = save.unlockedWorlds.includes(w.id);
          const prog = getWorldProgress(w.id);
          const isFocused = hoveredWorldId === w.id;

          return (
            <button
              key={w.id}
              onMouseEnter={() => setHoveredWorldId(w.id)}
              onClick={() => {
                AudioManager.playClick();
                setHoveredWorldId(w.id);
                if (unlocked) onSelectWorld(w.id);
              }}
              style={{ left: `${w.mapX}%`, top: `${w.mapY}%` }}
              className={`btn-adventure absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer group`}
            >
              <div
                className={`w-12 h-12 md:w-14 md:h-14 rounded-full border-3 flex items-center justify-center font-display font-extrabold text-lg shadow-[0_6px_16px_rgba(0,0,0,0.6)] transition-transform ${
                  unlocked
                    ? isFocused
                      ? 'bg-amber-400 text-[#1c1006] border-white scale-110'
                      : 'bg-emerald-600 text-white border-amber-300'
                    : 'bg-slate-900/90 text-slate-400 border-slate-600'
                }`}
              >
                {unlocked ? w.id : <Lock className="w-5 h-5" />}
              </div>
              <div className="px-2.5 py-0.5 rounded bg-[#07140e]/90 border border-white/15 text-[11px] font-bold text-white whitespace-nowrap shadow">
                {w.id}. {w.name.replace('The ', '')}
                {unlocked && (
                  <span className="text-amber-300 ml-1.5 font-mono-num">{prog.completed}/10</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Selected World Info Strip */}
      <div className="relative z-10 px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/10 bg-[#07150e]/90">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <span>World 0{focusedWorld.id}</span>
            <span aria-hidden="true">·</span>
            <span>{focusedWorld.subtitle}</span>
          </div>
          <h2 className="font-display font-bold text-lg md:text-xl text-amber-300">
            {focusedWorld.name}
          </h2>
          <p className="text-xs text-emerald-100/80 mt-0.5">{focusedWorld.description}</p>
        </div>

        <button
          disabled={!save.unlockedWorlds.includes(focusedWorld.id)}
          onClick={() => {
            AudioManager.playClick();
            onSelectWorld(focusedWorld.id);
          }}
          className={`btn-adventure px-5 py-3 rounded-xl font-display font-bold text-sm flex items-center gap-2 shrink-0 whitespace-nowrap ${
            save.unlockedWorlds.includes(focusedWorld.id)
              ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] shadow-[0_4px_0_#78350f] cursor-pointer'
              : 'bg-slate-800 text-slate-400 cursor-not-allowed'
          }`}
        >
          {save.unlockedWorlds.includes(focusedWorld.id) ? (
            <>
              <span>Explore Levels</span>
              <ChevronRight className="w-4 h-4" />
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Defeat World {focusedWorld.id - 1} Boss to Unlock</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
