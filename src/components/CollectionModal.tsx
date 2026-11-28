import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Lock, Sparkles, Trophy } from 'lucide-react';
import { BOSSES } from '../game/data/bosses';
import { ENEMIES } from '../game/data/enemies';
import { POWERUPS } from '../game/data/powerups';
import { renderEnemyToCanvas } from '../game/graphics/EnemySpriteGenerator';
import { AudioManager } from '../game/systems/AudioManager';
import { EnemyId, SaveData } from '../game/types';

interface CollectionModalProps {
  save: SaveData;
  onBack: () => void;
}

const EnemySpriteThumb: React.FC<{ enemyId: EnemyId }> = ({ enemyId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let frame = 0;
    const id = window.setInterval(() => {
      if (ref.current) renderEnemyToCanvas(ref.current, enemyId, frame % 3);
      frame++;
    }, 240);
    return () => clearInterval(id);
  }, [enemyId]);

  return <canvas ref={ref} width={68} height={68} className="w-16 h-16 shrink-0" />;
};

export const CollectionModal: React.FC<CollectionModalProps> = ({ save, onBack }) => {
  const [tab, setTab] = useState<'monsters' | 'relics' | 'powers'>('monsters');

  return (
    <div className="relative w-full h-full bg-[#091c13]/95 flex flex-col p-4 md:p-7 overflow-hidden pointer-events-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-emerald-400/15">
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
              Explorer’s Collection
            </h1>
            <p className="text-xs text-emerald-100/70">
              {save.discoveredEnemies.length}/{ENEMIES.length} Monsters · {save.unlockedRelics.length}/7 Boss Relics
            </p>
          </div>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#06130c] border border-white/10 rounded-xl">
          <button
            onClick={() => setTab('monsters')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'monsters' ? 'bg-amber-400 text-[#1c1006]' : 'text-emerald-100/75 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Monsters ({ENEMIES.length})</span>
          </button>
          <button
            onClick={() => setTab('relics')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'relics' ? 'bg-amber-400 text-[#1c1006]' : 'text-emerald-100/75 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>World Relics (7)</span>
          </button>
          <button
            onClick={() => setTab('powers')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'powers' ? 'bg-amber-400 text-[#1c1006]' : 'text-emerald-100/75 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>8 Powers</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll pt-4">
        {tab === 'monsters' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ENEMIES.map((e) => {
              const seen = save.discoveredEnemies.includes(e.id);
              return (
                <div
                  key={e.id}
                  className="p-3.5 rounded-xl bg-[#0e2419] border border-emerald-400/20 flex items-center gap-3.5"
                >
                  <div className="w-16 h-16 rounded-xl bg-black/35 border border-white/10 flex items-center justify-center shrink-0">
                    <EnemySpriteThumb enemyId={e.id} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-num text-amber-300/85">
                      World 0{e.worldId} · {seen ? 'Encountered' : 'Field Guide'}
                    </div>
                    <h3 className="font-display font-bold text-sm text-white truncate">{e.name}</h3>
                    <p className="text-[11px] text-emerald-100/70 line-clamp-2 mt-0.5">
                      {e.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'relics' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {BOSSES.map((b) => {
              const owned = save.unlockedRelics.includes(b.id);
              return (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl border flex flex-col gap-2 ${
                    owned
                      ? 'bg-amber-950/35 border-amber-400/45'
                      : 'bg-[#0c1e15] border-white/10 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-num text-amber-300">
                      World 0{b.worldId} Boss Relic
                    </span>
                    {owned ? (
                      <Trophy className="w-5 h-5 text-amber-400" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <h3 className="font-display font-bold text-base text-white">{b.relicName}</h3>
                  <p className="text-xs text-emerald-100/75">{b.relicDescription}</p>
                  <div className="text-[11px] text-amber-200/70 pt-1">
                    Guardian: {b.name} ({b.title})
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'powers' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {POWERUPS.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-xl bg-[#0e2419] border border-emerald-400/20 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-4 h-4 rounded-full border border-white/40"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-xs font-mono-num text-amber-300">{p.durationSec}s</span>
                </div>
                <h3 className="font-display font-bold text-base text-white">{p.name}</h3>
                <p className="text-xs text-emerald-100/75 leading-relaxed">{p.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
