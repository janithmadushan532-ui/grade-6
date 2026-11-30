import { SaveManager } from './SaveManager';

export type QualityTier = 'high' | 'medium' | 'low';

class PerformanceMonitorImpl {
  private emaDeltaMs = 16.67;
  private lowFpsDurationSec = 0;
  private highFpsDurationSec = 0;
  private dynamicTier: QualityTier = 'high';

  public isLowEndDevice(): boolean {
    if (typeof navigator === 'undefined') return false;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency ?? 4;
    const mem = nav.deviceMemory ?? 4;
    return cores <= 4 || mem <= 3;
  }

  public isMobileBrowser(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  private getMaxAllowedTier(): QualityTier {
    const quality = SaveManager.getReadOnlyData().settings.quality;
    if (quality === 'performance') return 'low';
    return 'high';
  }

  public getRecommendedResolution(): number {
    const quality = SaveManager.getReadOnlyData().settings.quality;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (quality === 'performance' || this.isLowEndDevice()) {
      return Math.min(dpr, 1.25);
    }
    if (this.isMobileBrowser()) {
      return Math.min(dpr, 1.5);
    }
    return Math.min(dpr, 2);
  }

  public getParticlePoolSize(): number {
    const quality = SaveManager.getReadOnlyData().settings.quality;
    if (quality === 'performance' || this.isLowEndDevice()) return 52;
    if (this.isMobileBrowser()) return 74;
    return 104;
  }

  public getWeatherParticleCount(): number {
    const quality = SaveManager.getReadOnlyData().settings.quality;
    if (quality === 'performance' || this.isLowEndDevice()) return 14;
    if (this.isMobileBrowser()) return 22;
    return 30;
  }

  public resetRuntimeMetrics(): void {
    this.emaDeltaMs = 16.67;
    this.lowFpsDurationSec = 0;
    this.highFpsDurationSec = 0;
    const quality = SaveManager.getReadOnlyData().settings.quality;
    if (quality === 'performance') {
      this.dynamicTier = 'low';
    } else if (this.isLowEndDevice()) {
      this.dynamicTier = 'medium';
    } else {
      this.dynamicTier = 'high';
    }
  }

  public sampleFrame(deltaMs: number): void {
    // Ignore huge pause/tab-switch jumps
    if (deltaMs <= 0 || deltaMs > 120) return;

    this.emaDeltaMs = this.emaDeltaMs * 0.9 + deltaMs * 0.1;
    const dtSec = deltaMs * 0.001;
    const maxTier = this.getMaxAllowedTier();

    if (this.emaDeltaMs > 22.5) {
      // Sustained < ~44 FPS: step down one visual-effect tier cleanly
      this.lowFpsDurationSec += dtSec;
      this.highFpsDurationSec = 0;
      if (this.lowFpsDurationSec >= 1.5) {
        this.lowFpsDurationSec = 0;
        if (this.dynamicTier === 'high') this.dynamicTier = 'medium';
        else if (this.dynamicTier === 'medium') this.dynamicTier = 'low';
      }
    } else if (this.emaDeltaMs < 18.2) {
      // Sustained > ~55 FPS: smoothly restore optional visual effects
      this.highFpsDurationSec += dtSec;
      this.lowFpsDurationSec = 0;
      if (this.highFpsDurationSec >= 3.2) {
        this.highFpsDurationSec = 0;
        if (this.dynamicTier === 'low' && maxTier !== 'low') {
          this.dynamicTier = 'medium';
        } else if (this.dynamicTier === 'medium' && maxTier === 'high') {
          this.dynamicTier = 'high';
        }
      }
    } else {
      this.lowFpsDurationSec = Math.max(0, this.lowFpsDurationSec - dtSec * 0.5);
      this.highFpsDurationSec = Math.max(0, this.highFpsDurationSec - dtSec * 0.5);
    }
  }

  public getQualityTier(): QualityTier {
    const maxTier = this.getMaxAllowedTier();
    if (maxTier === 'low') return 'low';
    if (maxTier === 'medium' && this.dynamicTier === 'high') return 'medium';
    return this.dynamicTier;
  }

  public shouldUseReducedEffects(): boolean {
    return this.getQualityTier() === 'low';
  }

  public shouldShowContactShadows(): boolean {
    return this.getQualityTier() !== 'low';
  }

  public shouldShowGlowHalos(): boolean {
    return this.getQualityTier() !== 'low';
  }

  public shouldEmitFootstepDust(): boolean {
    return this.getQualityTier() === 'high';
  }
}

export const PerformanceMonitor = new PerformanceMonitorImpl();
