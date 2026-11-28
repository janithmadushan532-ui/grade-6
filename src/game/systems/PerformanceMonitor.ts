import { SaveManager } from './SaveManager';

class PerformanceMonitorImpl {
  private emaDeltaMs = 16.67;
  private lowFpsDurationSec = 0;
  private highFpsDurationSec = 0;
  private dynamicThrottleActive = false;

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
    if (quality === 'performance' || this.isLowEndDevice()) return 48;
    if (this.isMobileBrowser()) return 68;
    return 96;
  }

  public getWeatherParticleCount(): number {
    const quality = SaveManager.getReadOnlyData().settings.quality;
    if (quality === 'performance' || this.isLowEndDevice()) return 14;
    if (this.isMobileBrowser()) return 20;
    return 28;
  }

  public resetRuntimeMetrics(): void {
    this.emaDeltaMs = 16.67;
    this.lowFpsDurationSec = 0;
    this.highFpsDurationSec = 0;
    this.dynamicThrottleActive = false;
  }

  public sampleFrame(deltaMs: number): void {
    // Ignore huge pause/tab-switch jumps
    if (deltaMs <= 0 || deltaMs > 120) return;

    this.emaDeltaMs = this.emaDeltaMs * 0.92 + deltaMs * 0.08;
    const dtSec = deltaMs * 0.001;

    if (this.emaDeltaMs > 23.5) {
      // Sustained < ~42.5 FPS
      this.lowFpsDurationSec += dtSec;
      this.highFpsDurationSec = 0;
      if (this.lowFpsDurationSec >= 1.8) {
        this.dynamicThrottleActive = true;
      }
    } else if (this.emaDeltaMs < 19.0) {
      // Sustained > ~52.6 FPS
      this.highFpsDurationSec += dtSec;
      this.lowFpsDurationSec = 0;
      if (this.highFpsDurationSec >= 3.0) {
        this.dynamicThrottleActive = false;
      }
    }
  }

  public shouldUseReducedEffects(): boolean {
    return (
      SaveManager.getReadOnlyData().settings.quality === 'performance' ||
      this.dynamicThrottleActive
    );
  }
}

export const PerformanceMonitor = new PerformanceMonitorImpl();
