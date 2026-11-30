class DisplayManagerImpl {
  private fullscreenActive = false;
  private listeners = new Set<() => void>();
  private initialized = false;
  private onViewportResizeCallbacks = new Set<() => void>();
  private lastW = 0;
  private lastH = 0;
  private lastStateSig = '';
  private pendingResizeRaf: number | null = null;

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    this.syncViewportMetrics();
    this.updateFullscreenFlag();
    this.lastStateSig = `${this.fullscreenActive}|${this.isMobilePortrait()}|${this.isTouchDevice()}`;

    const emitIfStateChanged = () => {
      this.updateFullscreenFlag();
      const sig = `${this.fullscreenActive}|${this.isMobilePortrait()}|${this.isTouchDevice()}`;
      if (sig !== this.lastStateSig) {
        this.lastStateSig = sig;
        this.notify();
      }
    };

    const handleViewportChange = () => {
      const changed = this.syncViewportMetrics();
      emitIfStateChanged();
      if (!changed) return;
      if (this.pendingResizeRaf === null && typeof requestAnimationFrame !== 'undefined') {
        this.pendingResizeRaf = requestAnimationFrame(() => {
          this.pendingResizeRaf = null;
          this.onViewportResizeCallbacks.forEach((cb) => cb());
        });
      }
    };

    const handleFullscreenChange = () => {
      this.updateFullscreenFlag();
      this.syncViewportMetrics();
      this.onViewportResizeCallbacks.forEach((cb) => cb());
      this.lastStateSig = `${this.fullscreenActive}|${this.isMobilePortrait()}|${this.isTouchDevice()}`;
      this.notify();
    };

    window.addEventListener('resize', handleViewportChange, { passive: true });
    window.addEventListener('orientationchange', () => {
      handleViewportChange();
      window.setTimeout(handleViewportChange, 140);
      window.setTimeout(handleViewportChange, 340);
    }, { passive: true });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportChange, { passive: true });
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
  }

  public syncViewportMetrics(): boolean {
    if (typeof window === 'undefined') return false;
    const h = Math.round(window.visualViewport?.height ?? window.innerHeight);
    const w = Math.round(window.visualViewport?.width ?? window.innerWidth);
    if (Math.abs(w - this.lastW) < 2 && Math.abs(h - this.lastH) < 2) {
      return false;
    }
    this.lastW = w;
    this.lastH = h;
    const root = document.documentElement;
    root.style.setProperty('--app-height', `${h}px`);
    root.style.setProperty('--app-width', `${w}px`);
    return true;
  }

  private updateFullscreenFlag(): void {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    this.fullscreenActive = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  public isFullscreen(): boolean {
    this.updateFullscreenFlag();
    return this.fullscreenActive;
  }

  public isPortrait(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window.visualViewport?.width ?? window.innerWidth;
    const h = window.visualViewport?.height ?? window.innerHeight;
    return h > w;
  }

  public isTouchDevice(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  public isMobilePortrait(): boolean {
    return this.isTouchDevice() && this.isPortrait();
  }

  public async requestGameFullscreenAndLandscape(): Promise<void> {
    if (typeof document === 'undefined') return;
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    if (!this.isFullscreen()) {
      try {
        if (root.requestFullscreen) {
          await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        }
      } catch {
        // Browsers/iframes may block fullscreen depending on sandbox permissions
      }
    }

    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: 'landscape' | 'landscape-primary' | 'landscape-secondary') => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
      }
    } catch {
      // Orientation lock requires fullscreen on Android Chrome and is unsupported on iOS Safari
    }

    this.updateFullscreenFlag();
    this.syncViewportMetrics();
    this.notify();
  }

  public async exitFullscreen(): Promise<void> {
    if (typeof document === 'undefined' || !this.isFullscreen()) return;
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
    try {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit errors
    }
    this.updateFullscreenFlag();
    this.syncViewportMetrics();
    this.notify();
  }

  public async toggleFullscreen(): Promise<void> {
    if (this.isFullscreen()) {
      await this.exitFullscreen();
    } else {
      await this.requestGameFullscreenAndLandscape();
    }
  }

  public onViewportResize(cb: () => void): () => void {
    this.onViewportResizeCallbacks.add(cb);
    return () => this.onViewportResizeCallbacks.delete(cb);
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }
}

export const DisplayManager = new DisplayManagerImpl();
