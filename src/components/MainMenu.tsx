import React from 'react';
import {
  BookOpen,
  Compass,
  GraduationCap,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  ShoppingBag,
  Star,
  Users,
  Gem,
} from 'lucide-react';
import { HERO_MAP } from '../game/data/characters';
import { AudioManager } from '../game/systems/AudioManager';
import { DisplayManager } from '../game/systems/DisplayManager';
import { SaveData, ScreenState } from '../game/types';

interface MainMenuProps {
  save: SaveData;
  isFullscreen: boolean;
  onNavigate: (screen: ScreenState) => void;
  onQuickPlay: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ save, isFullscreen, onNavigate, onQuickPlay }) => {
  const hero = HERO_MAP[save.selectedCharacter];
  const completedCount = Object.values(save.completedLevels).filter((l) => l.completed).length;

  const handleAction = (cb: () => void, requestFs = false) => {
    AudioManager.unlock();
    AudioManager.playClick();
    if (requestFs) {
      void DisplayManager.requestGameFullscreenAndLandscape();
    }
    cb();
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between safe-pad-screen md:p-10 pointer-events-auto overflow-y-auto custom-scroll">
      {/* Subtle contrast scrim on left side for crisp title legibility */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,22,14,0.86) 0%, rgba(7,22,14,0.52) 48%, rgba(7,22,14,0.12) 100%)',
        }}
      />

      {/* Top Bar: Quiet summary counts (no pills) */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 text-sm font-semibold text-amber-100/90">
          <div className="flex items-center gap-2 tabular-nums">
            <Gem className="w-4 h-4 text-emerald-400" />
            <span className="font-mono-num">{save.gems}</span>
            <span className="text-emerald-200/70 font-normal">Gems</span>
          </div>
          <span className="text-white/25" aria-hidden="true">/</span>
          <div className="flex items-center gap-2 tabular-nums">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span className="font-mono-num">{save.totalStars}</span>
            <span className="text-amber-100/70 font-normal">Stars</span>
          </div>
          <span className="text-white/25 hidden sm:inline" aria-hidden="true">/</span>
          <div className="hidden sm:flex items-center gap-2 tabular-nums text-emerald-100/80">
            <span className="font-mono-num">{completedCount}/70</span>
            <span className="text-emerald-100/60 font-normal">Levels</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs sm:text-sm text-amber-100/90">
            <span className="text-emerald-200/70 mr-2">Active Hero:</span>
            <span className="font-display font-bold text-amber-300">{hero.name}</span>
            <span className="text-emerald-200/70 ml-1.5 hidden sm:inline">· {hero.title}</span>
          </div>
          <button
            onClick={() => handleAction(() => void DisplayManager.toggleFullscreen())}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen landscape'}
            className="btn-adventure flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#102b1d]/90 border border-emerald-400/30 hover:border-amber-400/60 text-emerald-100 text-xs font-semibold cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-300" /> : <Maximize2 className="w-3.5 h-3.5 text-amber-300" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Center Left: Bespoke Inline SVG Title Lockup + 6 Adventure Menu Buttons */}
      <div className="relative z-10 max-w-xl my-auto flex flex-col gap-5">
        <div className="animate-float-slow">
          <svg
            viewBox="0 0 540 158"
            className="w-full max-w-[470px] drop-shadow-[0_10px_24px_rgba(0,0,0,0.7)]"
            role="img"
            aria-label="Jungle Legends: The Lost Worlds"
          >
            <defs>
              <linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="48%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <linearGradient id="leafAccent" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4ade80" />
                <stop offset="100%" stopColor="#15803d" />
              </linearGradient>
            </defs>
            {/* Decorative botanical leaf bracket */}
            <path
              d="M24 44 C10 28, 32 10, 52 24 C40 34, 34 44, 24 44 Z"
              fill="url(#leafAccent)"
              stroke="#052e16"
              strokeWidth="2.5"
            />
            <path
              d="M500 32 C518 16, 536 36, 514 48 C508 40, 504 36, 500 32 Z"
              fill="url(#leafAccent)"
              stroke="#052e16"
              strokeWidth="2.5"
            />
            <text
              x="16"
              y="74"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="60"
              letterSpacing="-1"
              fill="url(#goldTitle)"
              stroke="#1c1006"
              strokeWidth="8"
              paintOrder="stroke"
            >
              JUNGLE LEGENDS
            </text>
            <line x1="20" y1="94" x2="430" y2="94" stroke="#f59e0b" strokeOpacity="0.6" strokeWidth="2" />
            <text
              x="20"
              y="128"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="700"
              fontSize="27"
              letterSpacing="5"
              fill="#d1fae5"
              stroke="#052e16"
              strokeWidth="5"
              paintOrder="stroke"
            >
              THE LOST WORLDS
            </text>
          </svg>
        </div>

        {/* Primary CTA + Secondary Menu Grid */}
        <div className="flex flex-col gap-3 max-w-md">
          <button
            onClick={() => handleAction(onQuickPlay, true)}
            className="btn-adventure group relative overflow-hidden flex items-center justify-between px-6 py-3.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] font-display font-extrabold text-xl shadow-[0_8px_0_#78350f,0_14px_26px_rgba(0,0,0,0.45)] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3">
              <Play className="w-6 h-6 fill-current" />
              Play Adventure
            </span>
            <span className="text-xs font-sans font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#1c1006]/15">
              Enter
            </span>
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              onClick={() => handleAction(() => onNavigate('WORLD_SELECT'))}
              className="btn-adventure flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#102b1d]/95 border border-emerald-400/25 hover:border-amber-400/60 text-emerald-50 font-semibold text-sm shadow-md cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4 text-amber-400 shrink-0" />
              <span>World Map</span>
            </button>

            <button
              onClick={() => handleAction(() => onNavigate('CHARACTER_SELECT'))}
              className="btn-adventure flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#102b1d]/95 border border-emerald-400/25 hover:border-amber-400/60 text-emerald-50 font-semibold text-sm shadow-md cursor-pointer whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Heroes</span>
            </button>

            <button
              onClick={() => handleAction(() => onNavigate('SHOP'))}
              className="btn-adventure flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#102b1d]/95 border border-emerald-400/25 hover:border-amber-400/60 text-emerald-50 font-semibold text-sm shadow-md cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Shop</span>
            </button>

            <button
              onClick={() => handleAction(() => onNavigate('COLLECTION'))}
              className="btn-adventure flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#102b1d]/95 border border-emerald-400/25 hover:border-amber-400/60 text-emerald-50 font-semibold text-sm shadow-md cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Collection</span>
            </button>

            <button
              onClick={() => handleAction(() => onNavigate('UNIT_SELECT'))}
              className="btn-adventure flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#102b1d]/95 border border-amber-400/45 hover:border-amber-300 text-emerald-50 font-semibold text-sm shadow-md cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Science Units</span>
              </span>
              <span className="text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200">
                {save.mcqState.selectedUnits.length}/11
              </span>
            </button>

            <button
              onClick={() => handleAction(() => onNavigate('SETTINGS'))}
              className="btn-adventure flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#102b1d]/95 border border-emerald-400/25 hover:border-amber-400/60 text-emerald-50 font-semibold text-sm shadow-md cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-slate-300 shrink-0" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom single-line control hint */}
      <div className="relative z-10 flex items-center justify-between text-xs text-emerald-100/70">
        <span>WASD / Arrows Move · Space Jump · J Attack · Shift Special · Esc Pause</span>
        <span className="hidden md:inline text-amber-200/80">7 Worlds · 70 Levels · 6 Heroes</span>
      </div>
    </div>
  );
};
