import { WORLD_MAP } from '../data/worlds';
import { SaveManager } from './SaveManager';

export type MusicTheme = 'menu' | 'boss' | `world_${number}`;

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTheme: MusicTheme | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private unlocked = false;
  private lastToneAtMs = 0;
  private burstTonesInWindow = 0;

  constructor() {
    SaveManager.subscribe(() => this.applyVolumes());
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          if (this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else if (this.unlocked && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public applyVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const s = SaveManager.getReadOnlyData().settings;
    const now = this.ctx.currentTime;
    const mVol = s.muted ? 0 : s.musicVolume * 0.22;
    const sVol = s.muted ? 0 : s.sfxVolume * 0.4;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.04);
  }

  public playMusic(theme: MusicTheme): void {
    if (this.currentTheme === theme && this.musicTimer !== null) return;
    this.stopMusic();
    this.currentTheme = theme;
    this.stepIdx = 0;

    let tempo = 112;
    let scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let wave: OscillatorType = 'triangle';

    if (theme === 'menu') {
      tempo = 98;
      scale = [261.63, 329.63, 392.0, 440.0, 523.25, 587.33];
      wave = 'sine';
    } else if (theme === 'boss') {
      tempo = 152;
      scale = [196.0, 207.65, 246.94, 293.66, 311.13, 392.0];
      wave = 'sawtooth';
    } else if (theme.startsWith('world_')) {
      const worldId = Number(theme.split('_')[1]);
      const world = WORLD_MAP[worldId];
      if (world) {
        tempo = world.musicTempo;
        scale = world.musicScale;
        wave = worldId === 7 || worldId === 2 ? 'sawtooth' : worldId === 3 || worldId === 5 ? 'sine' : 'triangle';
      }
    }

    const stepMs = Math.round((60 / tempo / 2) * 1000);
    const melodyPattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 4, 5, 4, 2, 3, 0];
    const bassPattern = [0, 0, 2, 2, 3, 3, 1, 1];

    this.musicTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!this.unlocked || !this.ctx || !this.musicGain) return;
      if (this.ctx.state === 'suspended') return;
      const settings = SaveManager.getReadOnlyData().settings;
      if (settings.muted || settings.musicVolume <= 0.01) return;

      const now = this.ctx.currentTime;
      const mNote = scale[melodyPattern[this.stepIdx % melodyPattern.length] % scale.length];

      // Gentle melodic pluck
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(mNote, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(theme === 'boss' ? 0.11 : 0.08, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.9);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + stepMs / 1000);

      // Warm bass every 2 steps
      if (this.stepIdx % 2 === 0) {
        const bNote = scale[bassPattern[(this.stepIdx / 2) % bassPattern.length] % scale.length] * 0.5;
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bNote, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.14, now + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + (stepMs * 1.8) / 1000);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + (stepMs * 1.85) / 1000);
      }

      this.stepIdx++;
    }, stepMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentTheme = null;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    delay = 0
  ): void {
    if (typeof document !== 'undefined' && document.hidden) return;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (delay === 0) {
      if (nowPerf - this.lastToneAtMs < 35) {
        this.burstTonesInWindow++;
        if (this.burstTonesInWindow > 4) return;
      } else {
        this.lastToneAtMs = nowPerf;
        this.burstTonesInWindow = 1;
      }
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state === 'suspended') return;
    const s = SaveManager.getReadOnlyData().settings;
    if (s.muted || s.sfxVolume <= 0.01) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 720, 0.06, 'triangle', 0.16);
  }

  public playJump(isDouble = false): void {
    if (isDouble) {
      this.playTone(420, 820, 0.14, 'triangle', 0.22);
    } else {
      this.playTone(280, 560, 0.12, 'triangle', 0.22);
    }
  }

  public playLand(): void {
    this.playTone(130, 70, 0.07, 'sine', 0.14);
  }

  public playGem(rare = false): void {
    if (rare) {
      this.playTone(740, 988, 0.09, 'sine', 0.22, 0);
      this.playTone(988, 1318, 0.14, 'sine', 0.24, 0.06);
    } else {
      this.playTone(660, 990, 0.1, 'sine', 0.18);
    }
  }

  public playCrystal(): void {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.24, 0);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.24, 0.07);
    this.playTone(783.99, 1046.5, 0.2, 'sine', 0.26, 0.14);
  }

  public playChest(): void {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.playTone(f, f * 1.04, 0.14, 'triangle', 0.24, idx * 0.07);
    });
  }

  public playPowerUp(): void {
    [392, 493.88, 587.33, 783.99].forEach((f, idx) => {
      this.playTone(f, f * 1.1, 0.12, 'sine', 0.25, idx * 0.055);
    });
  }

  public playAttack(): void {
    this.playTone(340, 140, 0.1, 'sawtooth', 0.18);
  }

  public playSmash(): void {
    this.playTone(140, 42, 0.24, 'sawtooth', 0.34);
    this.playTone(220, 65, 0.18, 'triangle', 0.25);
  }

  public playEnemyHit(): void {
    this.playTone(280, 160, 0.11, 'square', 0.18);
  }

  public playEnemyDefeat(): void {
    this.playTone(340, 680, 0.14, 'triangle', 0.22);
  }

  public playHurt(): void {
    this.playTone(240, 95, 0.22, 'sawtooth', 0.28);
  }

  public playCheckpoint(): void {
    this.playTone(523.25, 659.25, 0.14, 'sine', 0.22, 0);
    this.playTone(783.99, 1046.5, 0.18, 'sine', 0.24, 0.09);
  }

  public playSwitch(): void {
    this.playTone(300, 480, 0.12, 'square', 0.18);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.22, 'triangle', 0.26, i * 0.11);
    });
  }
}

export const AudioManager = new AudioManagerImpl();
