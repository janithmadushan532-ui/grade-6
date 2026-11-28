import React from 'react';
import { ArrowLeft, BookCheck, Check, CheckCheck, Sparkles } from 'lucide-react';
import { MCQS_BY_UNIT, SCIENCE_UNITS, UNIT_MAP } from '../game/data/grade6ScienceMcqs';
import { AudioManager } from '../game/systems/AudioManager';
import { McqManager } from '../game/systems/McqManager';
import { SaveData } from '../game/types';

interface UnitSelectProps {
  save: SaveData;
  onBack: () => void;
}

export const UnitSelect: React.FC<UnitSelectProps> = ({ save, onBack }) => {
  const { mcqState } = save;
  const selectedSet = new Set(mcqState.selectedUnits);
  const allSelected = mcqState.selectedUnits.length === SCIENCE_UNITS.length;
  const activeUnit = UNIT_MAP[mcqState.currentUnitId] ?? SCIENCE_UNITS[0];

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#0a2316] via-[#081a11] to-[#05100a] flex flex-col p-4 md:p-6 overflow-hidden pointer-events-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-emerald-400/20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              AudioManager.playClick();
              onBack();
            }}
            className="btn-adventure flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#102b1d] border border-emerald-400/30 text-emerald-50 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90">
              Grade 6 Science · 6 ශ්‍රේණිය විද්‍යාව
            </div>
            <h1 className="font-display font-bold text-lg md:text-2xl text-white">
              Select Study Units ({mcqState.selectedUnits.length}/{SCIENCE_UNITS.length})
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {mcqState.totalAnswered > 0 && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/35 border border-white/10 text-xs text-emerald-100/90 tabular-nums">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>
                Score: <strong className="font-mono-num text-amber-300">{mcqState.totalCorrect}</strong>/{mcqState.totalAnswered}
              </span>
            </div>
          )}

          <button
            onClick={() => {
              AudioManager.playClick();
              McqManager.selectAllUnits();
            }}
            className={`btn-adventure flex items-center gap-2 px-4 py-2 rounded-xl font-display font-bold text-sm cursor-pointer whitespace-nowrap ${
              allSelected
                ? 'bg-emerald-500 text-[#052010] border border-emerald-200 shadow-[0_4px_0_#065f46]'
                : 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] shadow-[0_4px_0_#78350f]'
            }`}
          >
            <CheckCheck className="w-4 h-4" />
            <span>ALL ({SCIENCE_UNITS.length})</span>
          </button>
        </div>
      </div>

      {/* Active Selection Summary Bar */}
      <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#0e291b]/95 border border-emerald-400/25 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap text-emerald-100/90">
          <BookCheck className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-semibold text-amber-300">Selected:</span>
          <span className="font-medium text-white">
            {allSelected
              ? 'All 11 Units (සියලුම ඒකක 11)'
              : mcqState.selectedUnits
                  .map((id) => UNIT_MAP[id]?.unitNumberLabel ?? `ඒකකය ${id}`)
                  .join(' · ')}
          </span>
        </div>
        <div className="text-emerald-200/85">
          Next Box Unit:{' '}
          <strong className="text-amber-300 font-semibold">
            {activeUnit.unitNumberLabel} — {activeUnit.titleSi}
          </strong>
        </div>
      </div>

      {/* 11 Grade 6 Science Units Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pt-3.5 overflow-y-auto custom-scroll content-start pb-2">
        {SCIENCE_UNITS.map((unit) => {
          const isSelected = selectedSet.has(unit.id);
          const isCurrent = mcqState.currentUnitId === unit.id;
          const totalInUnit = (MCQS_BY_UNIT[unit.id] ?? []).length;
          const askedCount = (mcqState.askedByUnit[unit.id] ?? []).length;
          const isOnlySelected = isSelected && mcqState.selectedUnits.length === 1;

          return (
            <div
              key={unit.id}
              onClick={() => {
                if (isOnlySelected) return;
                AudioManager.playClick();
                McqManager.toggleUnitSelection(unit.id);
              }}
              className={`relative rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all select-none ${
                isOnlySelected ? 'cursor-default' : 'cursor-pointer'
              } ${
                isSelected
                  ? 'bg-gradient-to-b from-[#133824] to-[#0b2317] border-amber-400/80 shadow-[0_0_0_1px_rgba(251,191,36,0.35),0_8px_18px_rgba(0,0,0,0.35)]'
                  : 'bg-[#091c12]/80 border-white/12 hover:border-emerald-400/45'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-7 rounded-full shrink-0"
                    style={{ backgroundColor: unit.color }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-300">
                        {unit.unitNumberLabel}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/40">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-emerald-200/70">{unit.titleEn}</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isOnlySelected}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isOnlySelected) return;
                    AudioManager.playClick();
                    McqManager.toggleUnitSelection(unit.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 transition-colors ${
                    isSelected
                      ? isOnlySelected
                        ? 'bg-emerald-500/85 text-[#042010] cursor-default'
                        : 'bg-emerald-400 text-[#042010] hover:bg-emerald-300 cursor-pointer'
                      : 'bg-white/10 text-emerald-100 hover:bg-emerald-500/30 border border-white/15 cursor-pointer'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  <span>{isSelected ? 'SELECTED' : 'SELECT'}</span>
                </button>
              </div>

              <div>
                <h2 className="font-display font-bold text-base text-white leading-snug">
                  {unit.titleSi}
                </h2>
                <p className="text-[11px] text-emerald-100/75 mt-1 line-clamp-2 leading-relaxed">
                  {unit.subtitleSi}
                </p>
              </div>

              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-200/80">
                <span className="font-mono-num">
                  Cycle: <strong className="text-white">{askedCount}</strong>/{totalInUnit}
                </span>
                <span className="text-amber-200/90 font-semibold">{totalInUnit} MCQs</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
