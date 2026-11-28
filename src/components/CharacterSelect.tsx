import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Gem, Lock, Sparkles, Zap } from 'lucide-react';
import { HEROES } from '../game/data/characters';
import { HERO_ANIM_RANGES, renderHeroToCanvas } from '../game/graphics/HeroSpriteGenerator';
import { AudioManager } from '../game/systems/AudioManager';
import { SaveManager } from '../game/systems/SaveManager';
import { HeroAnimState, HeroDefinition, SaveData } from '../game/types';

interface CharacterSelectProps {
  save: SaveData;
  onBack: () => void;
}

const PREVIEW_STATES: { id: HeroAnimState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'run', label: 'Run' },
  { id: 'jump', label: 'Jump' },
  { id: 'attack', label: 'Attack' },
  { id: 'special', label: 'Special' },
  { id: 'victory', label: 'Victory' },
];

export const CharacterSelect: React.FC<CharacterSelectProps> = ({ save, onBack }) => {
  const [focusedId, setFocusedId] = useState(save.selectedCharacter);
  const [previewAnim, setPreviewAnim] = useState<HeroAnimState>('idle');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const focusedHero: HeroDefinition =
    HEROES.find((h) => h.id === focusedId) || HEROES[0];
  const isUnlocked = save.unlockedCharacters.includes(focusedHero.id);
  const isSelected = save.selectedCharacter === focusedHero.id;

  useEffect(() => {
    let frameOffset = 0;
    const range = HERO_ANIM_RANGES[previewAnim];
    const interval = window.setInterval(() => {
      if (!canvasRef.current) return;
      const span = range.end - range.start + 1;
      const frame = range.start + (frameOffset % span);
      renderHeroToCanvas(canvasRef.current, focusedHero.id, frame);
      frameOffset++;
    }, Math.max(90, Math.round(1000 / Math.max(4, range.frameRate))));
    return () => clearInterval(interval);
  }, [focusedHero.id, previewAnim]);

  const handleSelectOrUnlock = () => {
    AudioManager.playClick();
    if (isUnlocked) {
      SaveManager.selectCharacter(focusedHero.id);
      AudioManager.playPowerUp();
    } else if (save.gems >= focusedHero.unlockGems) {
      if (SaveManager.unlockCharacterWithGems(focusedHero.id)) {
        AudioManager.playVictory();
      }
    }
  };

  return (
    <div className="relative w-full h-full bg-[#091c13]/95 flex flex-col p-4 md:p-7 overflow-hidden pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              AudioManager.playClick();
              onBack();
            }}
            className="btn-adventure flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-950/90 border border-emerald-400/25 text-emerald-50 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="font-display font-bold text-xl md:text-2xl text-amber-300">
              Hero Roster
            </h1>
            <p className="text-xs text-emerald-100/70">
              Choose your champion or unlock new legends with Gems &amp; World Milestones
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm font-bold text-emerald-300 tabular-nums">
          <Gem className="w-4 h-4" />
          <span className="font-mono-num">{save.gems} Gems</span>
        </div>
      </div>

      {/* Main Split: Left 6-hero selector grid, Right live animated preview & ability detail */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto custom-scroll pr-1 content-start">
          {HEROES.map((hero) => {
            const unlocked = save.unlockedCharacters.includes(hero.id);
            const selected = save.selectedCharacter === hero.id;
            const focused = focusedHero.id === hero.id;

            return (
              <button
                key={hero.id}
                onClick={() => {
                  AudioManager.playClick();
                  setFocusedId(hero.id);
                }}
                className={`btn-adventure text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col gap-2 ${
                  focused
                    ? 'bg-emerald-900/70 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                    : 'bg-[#0e2419] border-emerald-400/20 hover:border-emerald-300/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="w-4 h-4 rounded-full border border-black/40 shrink-0"
                    style={{ backgroundColor: hero.primaryColor }}
                  />
                  {selected ? (
                    <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Active
                    </span>
                  ) : !unlocked ? (
                    <span className="text-[11px] font-semibold text-amber-200/80 flex items-center gap-1 font-mono-num">
                      <Lock className="w-3 h-3" /> {hero.unlockGems}
                    </span>
                  ) : (
                    <span className="text-[11px] text-emerald-300/80">Unlocked</span>
                  )}
                </div>

                <div>
                  <div className="font-display font-bold text-base text-white truncate">
                    {hero.name}
                  </div>
                  <div className="text-xs text-emerald-200/75 truncate">{hero.title}</div>
                </div>

                <div className="text-[11px] text-amber-300/90 font-semibold truncate">
                  {hero.specialName}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Preview Panel */}
        <div className="lg:col-span-5 bg-[#0c2016] border border-emerald-400/20 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-4">
            <div className="relative w-40 h-40 rounded-2xl bg-gradient-to-b from-emerald-950 to-[#06130c] border border-emerald-400/25 flex items-center justify-center shrink-0">
              <canvas ref={canvasRef} width={160} height={160} className="w-36 h-36" />
            </div>

            <div className="flex-1 w-full text-center sm:text-left lg:text-center">
              <div className="text-xs text-emerald-300 font-semibold">{focusedHero.title}</div>
              <h2 className="font-display font-extrabold text-2xl text-amber-300">
                {focusedHero.name}
              </h2>
              <p className="text-xs text-emerald-100/75 mt-1 leading-relaxed">
                {focusedHero.personality}
              </p>
            </div>
          </div>

          {/* Animation state preview buttons */}
          <div className="flex flex-wrap justify-center gap-1.5">
            {PREVIEW_STATES.map((st) => (
              <button
                key={st.id}
                onClick={() => setPreviewAnim(st.id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  previewAnim === st.id
                    ? 'bg-amber-400 text-[#1c1006]'
                    : 'bg-emerald-950 text-emerald-200/80 hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Special Ability & Stats */}
          <div className="bg-emerald-950/70 border border-emerald-400/15 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Sparkles className="w-4 h-4" />
              <span>Special: {focusedHero.specialName}</span>
            </div>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              {focusedHero.specialDescription}
            </p>
            <div className="flex items-center justify-between pt-1 text-xs text-emerald-200/80 font-mono-num">
              <span>Speed: {Math.round(focusedHero.speedMultiplier * 100)}%</span>
              <span>Jump: {Math.round(focusedHero.jumpMultiplier * 100)}%</span>
              <span>Hearts: {4 + focusedHero.maxHealthBonus}</span>
            </div>
          </div>

          {/* Action Button */}
          <div>
            {isUnlocked ? (
              <button
                onClick={handleSelectOrUnlock}
                disabled={isSelected}
                className={`btn-adventure w-full py-3 rounded-xl font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-800/60 text-emerald-200 cursor-default'
                    : 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] shadow-[0_5px_0_#78350f]'
                }`}
              >
                <Check className="w-5 h-5" />
                <span>{isSelected ? 'Currently Selected' : `Select ${focusedHero.name}`}</span>
              </button>
            ) : (
              <button
                onClick={handleSelectOrUnlock}
                disabled={save.gems < focusedHero.unlockGems}
                className={`btn-adventure w-full py-3 rounded-xl font-display font-bold text-base flex items-center justify-center gap-2 ${
                  save.gems >= focusedHero.unlockGems
                    ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#052e16] shadow-[0_5px_0_#064e3b] cursor-pointer'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>
                  Unlock for {focusedHero.unlockGems} Gems
                  {focusedHero.unlockWorld ? ` (or Reach World ${focusedHero.unlockWorld})` : ''}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
