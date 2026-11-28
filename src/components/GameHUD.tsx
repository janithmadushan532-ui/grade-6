import React, { useEffect, useRef } from 'react';
import { Maximize2, Minimize2, Pause, Volume2, VolumeX } from 'lucide-react';
import { HERO_MAP } from '../game/data/characters';
import { POWERUP_MAP } from '../game/data/powerups';
import { renderHeroToCanvas } from '../game/graphics/HeroSpriteGenerator';
import { AudioManager } from '../game/systems/AudioManager';
import { SaveManager } from '../game/systems/SaveManager';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  isFullscreen,
  onToggleFullscreen,
  onPause,
}) => {
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const hero = HERO_MAP[hud.heroId];
  const activePower = hud.activePowerUp ? POWERUP_MAP[hud.activePowerUp] : null;

  useEffect(() => {
    if (portraitRef.current) {
      renderHeroToCanvas(portraitRef.current, hud.heroId, 0);
    }
  }, [hud.heroId]);

  const toggleMute = () => {
    AudioManager.playClick();
    SaveManager.updateSettings({ muted: !muted });
  };

  const powerPct =
    activePower && hud.powerUpDurationSec > 0
      ? Math.max(0, Math.min(100, (hud.powerUpRemainingSec / hud.powerUpDurationSec) * 100))
      : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-pad-hud md:p-4">
      {/* Top Perimeter Adventure HUD (No backdrop-filter over canvas!) */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Ornate Portrait Medallion + Ruby Hearts + Gem & Crystal Pouch */}
        <div className="relative flex items-center gap-3 bg-gradient-to-b from-[#112c1d]/95 to-[#08170f]/95 border-2 border-amber-400/55 rounded-2xl px-3 py-2 shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
          {/* Portrait Medallion */}
          <div className="relative w-12 h-12 rounded-xl bg-gradient-to-b from-emerald-900 to-[#06140c] border-2 border-amber-300/80 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
            <canvas ref={portraitRef} width={56} height={56} className="w-12 h-12" />
          </div>

          <div className="flex flex-col gap-1.5">
            {/* Ruby Hearts Row */}
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, idx) => {
                const filled = idx < hud.hp;
                return (
                  <svg
                    key={idx}
                    viewBox="0 0 24 24"
                    className={`w-5 h-5 drop-shadow ${filled ? 'scale-100' : 'opacity-40 scale-90'}`}
                  >
                    <path
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                      fill={filled ? '#ef4444' : '#1e293b'}
                      stroke="#1c0d08"
                      strokeWidth="1.8"
                    />
                    {filled && (
                      <ellipse cx="8.2" cy="7.8" rx="2.1" ry="1.2" transform="rotate(-25 8.2 7.8)" fill="#fecdd3" />
                    )}
                  </svg>
                );
              })}
            </div>

            {/* Faceted Gem & Prism Crystal Readouts */}
            <div className="flex items-center gap-3.5 text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1.5 text-emerald-200 font-mono-num">
                <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0">
                  <polygon points="10,2 18,8 14,18 6,18 2,8" fill="#34d399" stroke="#064e3b" strokeWidth="1.6" />
                  <polygon points="10,4 14,8 10,13 6,8" fill="#a7f3d0" />
                </svg>
                {hud.gemsThisRun}
              </span>

              <span className="flex items-center gap-1.5 text-sky-200 font-mono-num">
                <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0">
                  <polygon points="10,1 16,7 13,18 7,18 4,7" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="1.5" />
                  <polygon points="10,3 13,7 10,15" fill="#e0f2fe" />
                </svg>
                {hud.crystalsFound}/{hud.totalCrystals}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Sculpted Level Progress Ribbon OR Boss Health Bar */}
        {hud.bossActive ? (
          <div className="flex-1 max-w-md mx-auto bg-gradient-to-b from-[#2b0b14]/95 to-[#160509]/95 border-2 border-amber-400/70 rounded-2xl px-4 py-2 shadow-[0_8px_22px_rgba(0,0,0,0.6)]">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="font-display text-amber-300 truncate tracking-wide">
                {hud.bossName} · {hud.bossTitle}
              </span>
              <span className="font-mono-num text-rose-200 shrink-0 ml-2">
                Phase {hud.bossPhase} · {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-3 bg-black/70 rounded-full overflow-hidden border border-rose-400/35 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="hidden sm:flex flex-col items-center bg-gradient-to-b from-[#112c1d]/95 to-[#08170f]/95 border-2 border-amber-400/40 rounded-2xl px-4 py-2 min-w-[230px] shadow-[0_6px_18px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between w-full text-xs font-bold text-amber-100 gap-4">
              <span className="font-display truncate">
                {hud.worldId}-{hud.levelNum} · {hud.levelName}
              </span>
              <span className="font-mono-num text-amber-300 shrink-0">{hud.progressPct}%</span>
            </div>
            <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-emerald-400/20 mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-lime-400 to-amber-400"
                style={{ width: `${hud.progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Right: Active Power Medallion + Hero Skill Readiness + Audio & Pause */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {activePower && (
            <div
              className="flex flex-col gap-1 px-3 py-1.5 rounded-2xl bg-[#0b1f14]/95 border-2 shadow-[0_6px_16px_rgba(0,0,0,0.5)] min-w-[116px]"
              style={{ borderColor: activePower.color }}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="text-white truncate">{activePower.name}</span>
                <span className="font-mono-num text-amber-300 shrink-0">
                  {Math.ceil(hud.powerUpRemainingSec)}s
                </span>
              </div>
              <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{ width: `${powerPct}%`, backgroundColor: activePower.color }}
                />
              </div>
            </div>
          )}

          <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#0d2418]/92 border border-amber-400/35 text-xs font-bold text-emerald-50 shadow-md">
            <span className="text-amber-300">{hero.specialName}:</span>
            <span className="font-mono-num">
              {hud.specialCooldownPct <= 0.01 ? 'Ready' : `${Math.ceil(hud.specialCooldownPct * 2.4)}s`}
            </span>
          </div>

          <button
            onClick={() => {
              AudioManager.playClick();
              onToggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="btn-adventure w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-b from-[#173a26] to-[#0b1f14] border-2 border-amber-400/50 flex items-center justify-center text-emerald-100 hover:border-amber-300 shadow-lg cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          <button
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="btn-adventure w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-b from-[#173a26] to-[#0b1f14] border-2 border-amber-400/50 flex items-center justify-center text-emerald-100 hover:border-amber-300 shadow-lg cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            onClick={() => {
              AudioManager.playClick();
              onPause();
            }}
            aria-label="Pause game"
            className="btn-adventure w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-[#1c1006] shadow-[0_4px_0_#78350f] cursor-pointer"
          >
            <Pause className="w-5 h-5 fill-current" />
          </button>
        </div>
      </div>

      {/* Transient Event Banner */}
      {hud.bannerText && (
        <div className="mx-auto mt-2 px-6 py-2 rounded-2xl bg-gradient-to-b from-[#133120]/95 to-[#091a10]/95 border-2 border-amber-400/70 text-amber-200 font-display font-bold text-sm md:text-base shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
          {hud.bannerText}
        </div>
      )}

      <div />
    </div>
  );
};
