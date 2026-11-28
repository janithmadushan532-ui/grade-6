import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Sparkles, XCircle, Zap } from 'lucide-react';
import { POWERUP_MAP } from '../game/data/powerups';
import { AudioManager } from '../game/systems/AudioManager';
import { ActiveMcqPrompt, PowerUpType } from '../game/types';

interface McqModalProps {
  prompt: ActiveMcqPrompt;
  onContinue: (correct: boolean, powerUp: PowerUpType) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export const McqModal: React.FC<McqModalProps> = ({ prompt, onContinue }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { unit, question: mcq, rewardPowerUp, questionNumberInCycle, totalInUnit } = prompt;
  const answered = selectedIndex !== null;
  const isCorrect = selectedIndex === mcq.correctIndex;
  const powerDef = POWERUP_MAP[rewardPowerUp];

  const handleSelectOption = (idx: number) => {
    if (answered) return;
    setSelectedIndex(idx);
    if (idx === mcq.correctIndex) {
      AudioManager.playPowerUp();
    } else {
      AudioManager.playHurt();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!answered) {
        if (e.key === '1') handleSelectOption(0);
        else if (e.key === '2') handleSelectOption(1);
        else if (e.key === '3') handleSelectOption(2);
        else if (e.key === '4') handleSelectOption(3);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        AudioManager.playClick();
        onContinue(isCorrect, rewardPowerUp);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[94dvh] flex flex-col rounded-2xl bg-gradient-to-b from-[#0f291c] to-[#081710] border-2 border-amber-400/55 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Top Unit Header */}
        <div className="px-4 sm:px-6 py-3 bg-[#091c12]/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: unit.color }}
            />
            <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-amber-300">
              {unit.unitNumberLabel} · {unit.titleSi}
            </span>
          </div>
          <span className="text-xs font-mono-num font-bold px-2.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/30 text-emerald-200">
            ප්‍රශ්නය {questionNumberInCycle} / {totalInUnit}
          </span>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-4">
          {/* Question Prompt */}
          <div className="rounded-xl bg-[#07150e]/85 border border-white/10 p-4">
            <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
              {mcq.question}
            </p>
          </div>

          {/* 4 Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {mcq.options.map((opt, idx) => {
              const isThisSelected = selectedIndex === idx;
              const isThisCorrect = idx === mcq.correctIndex;

              let cardCls =
                'bg-[#102d1e]/90 border-emerald-400/25 hover:border-amber-300/75 hover:bg-[#153b27] text-emerald-50 cursor-pointer';
              let badgeCls = 'bg-black/40 border-white/15 text-amber-300';

              if (answered) {
                if (isThisCorrect) {
                  cardCls =
                    'bg-emerald-900/75 border-emerald-400 text-white shadow-[0_0_16px_rgba(52,211,153,0.28)] cursor-default';
                  badgeCls = 'bg-emerald-400 border-emerald-200 text-[#052010]';
                } else if (isThisSelected && !isThisCorrect) {
                  cardCls =
                    'bg-rose-950/80 border-rose-400 text-rose-100 cursor-default';
                  badgeCls = 'bg-rose-500 border-rose-200 text-white';
                } else {
                  cardCls = 'bg-[#091810]/60 border-white/10 text-white/45 cursor-default';
                  badgeCls = 'bg-black/30 border-white/10 text-white/40';
                }
              }

              return (
                <button
                  key={idx}
                  disabled={answered}
                  onClick={() => handleSelectOption(idx)}
                  className={`btn-adventure text-left p-3 sm:p-3.5 rounded-xl border-2 flex items-start gap-3 transition-all ${cardCls}`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center font-mono-num font-bold text-xs shrink-0 mt-0.5 ${badgeCls}`}
                  >
                    {OPTION_LABELS[idx]}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug flex-1">
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Feedback, Explanation & Power-Up Reward */}
          {answered && (
            <div className="space-y-3 pt-1 animate-fade-in">
              <div
                className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                  isCorrect
                    ? 'bg-emerald-950/80 border-emerald-400/60'
                    : 'bg-rose-950/75 border-rose-400/55'
                }`}
              >
                {isCorrect ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 flex-1">
                  <div
                    className={`font-display font-extrabold text-base ${
                      isCorrect ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {isCorrect ? 'නිවැරදියි! (Correct Answer!)' : 'වැරදියි! (Incorrect Answer)'}
                  </div>
                  <div className="text-xs sm:text-sm text-emerald-50/95 leading-relaxed">
                    <span className="font-bold text-amber-300">පැහැදිලි කිරීම: </span>
                    {mcq.explanation}
                  </div>
                </div>
              </div>

              {isCorrect ? (
                <div
                  className="rounded-xl border-2 p-3.5 flex items-center gap-3.5 bg-[#112d1d]/90"
                  style={{ borderColor: powerDef.color }}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
                    style={{
                      backgroundColor: powerDef.color,
                      boxShadow: `0 0 18px ${powerDef.glowColor}66`,
                    }}
                  >
                    <Zap className="w-6 h-6 text-white fill-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Power-Up Reward Unlocked!</span>
                    </div>
                    <div className="font-display font-bold text-base text-white">
                      {powerDef.name} ({powerDef.durationSec}s)
                    </div>
                    <div className="text-xs text-emerald-100/80 leading-snug">
                      {powerDef.description}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs text-amber-100/80">
                  බලගැන්වීමක් (Power-Up) හිමි නොවීය. ඊළඟ ප්‍රශ්න පෙට්ටියේදී නිවැරදි පිළිතුර ලබා දී බලගැන්වීමක් දිනා ගන්න!
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Continue Action */}
        {answered && (
          <div className="px-4 sm:px-6 py-3 bg-[#08160f]/95 border-t border-white/10 flex justify-end">
            <button
              onClick={() => {
                AudioManager.playClick();
                onContinue(isCorrect, rewardPowerUp);
              }}
              className="btn-adventure w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] font-display font-extrabold text-base flex items-center justify-center gap-2 shadow-[0_5px_0_#78350f] cursor-pointer"
            >
              <span>Continue Adventure · දිගටම ක්‍රීඩා කරන්න</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
