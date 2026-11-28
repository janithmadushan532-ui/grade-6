import React, { useState } from 'react';
import { ArrowLeft, Trash2, Volume2, VolumeX } from 'lucide-react';
import { AudioManager } from '../game/systems/AudioManager';
import { SaveManager } from '../game/systems/SaveManager';
import { QualityMode, SaveData, TouchControlMode } from '../game/types';

interface SettingsModalProps {
  save: SaveData;
  onBack: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ save, onBack }) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const s = save.settings;

  return (
    <div className="fixed inset-0 z-50 bg-[#091c13]/95 flex flex-col p-4 md:p-7 overflow-y-auto pointer-events-auto">
      <div className="max-w-xl w-full mx-auto flex flex-col gap-5">
        <div className="flex items-center gap-3 pb-4 border-b border-emerald-400/15">
          <button
            onClick={() => {
              AudioManager.playClick();
              onBack();
            }}
            className="btn-adventure flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-950 border border-emerald-400/25 text-emerald-50 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="font-display font-bold text-2xl text-amber-300">Settings &amp; Audio</h1>
        </div>

        {/* Audio Controls */}
        <div className="bg-[#0e2419] border border-emerald-400/20 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-display font-bold text-base text-white">Master Audio</div>
              <div className="text-xs text-emerald-100/70">Toggle all music and sound effects</div>
            </div>
            <button
              onClick={() => {
                SaveManager.updateSettings({ muted: !s.muted });
                AudioManager.playClick();
              }}
              className={`btn-adventure px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer ${
                s.muted ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {s.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{s.muted ? 'Muted' : 'Enabled'}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-emerald-100">
              <span>Music Volume</span>
              <span className="font-mono-num text-amber-300">{Math.round(s.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.musicVolume}
              onChange={(e) => SaveManager.updateSettings({ musicVolume: Number(e.target.value) })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-emerald-100">
              <span>Sound Effects Volume</span>
              <span className="font-mono-num text-amber-300">{Math.round(s.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.sfxVolume}
              onChange={(e) => {
                SaveManager.updateSettings({ sfxVolume: Number(e.target.value) });
                AudioManager.playClick();
              }}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Touch Controls & Quality */}
        <div className="bg-[#0e2419] border border-emerald-400/20 rounded-2xl p-5 space-y-4">
          <div className="space-y-2">
            <div className="font-display font-bold text-sm text-white">On-Screen Touch Controls</div>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'always', 'off'] as TouchControlMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    AudioManager.playClick();
                    SaveManager.updateSettings({ touchControls: mode });
                  }}
                  className={`py-2 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    s.touchControls === mode
                      ? 'bg-amber-400 text-[#1c1006]'
                      : 'bg-emerald-950 text-emerald-100/75'
                  }`}
                >
                  {mode === 'auto' ? 'Auto Detect' : mode === 'always' ? 'Always Show' : 'Desktop Off'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-display font-bold text-sm text-white">Graphics Quality</div>
            <div className="grid grid-cols-2 gap-2">
              {(['high', 'performance'] as QualityMode[]).map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    AudioManager.playClick();
                    SaveManager.updateSettings({ quality: q });
                  }}
                  className={`py-2 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    s.quality === q
                      ? 'bg-amber-400 text-[#1c1006]'
                      : 'bg-emerald-950 text-emerald-100/75'
                  }`}
                >
                  {q === 'high' ? 'High Detail' : 'Mobile Performance'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reset Save Data */}
        <div className="bg-[#1b0d10] border border-rose-500/25 rounded-2xl p-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-display font-bold text-sm text-rose-200">Reset Save Progress</div>
            <div className="text-xs text-rose-100/65">Clears unlocked worlds, heroes, and gems</div>
          </div>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="btn-adventure px-3.5 py-2 rounded-xl bg-rose-900/70 border border-rose-400/35 text-rose-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  SaveManager.resetAll();
                  setConfirmReset(false);
                }}
                className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
