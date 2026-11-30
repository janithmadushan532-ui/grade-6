import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCw } from 'lucide-react';
import { CharacterSelect } from './components/CharacterSelect';
import { CollectionModal } from './components/CollectionModal';
import { GameHUD } from './components/GameHUD';
import { GameOverModal, PauseModal, VictoryModal } from './components/GameModals';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';
import { McqModal } from './components/McqModal';
import { MobileControls } from './components/MobileControls';
import { SettingsModal } from './components/SettingsModal';
import { TreasureShop } from './components/TreasureShop';
import { UnitSelect } from './components/UnitSelect';
import { WorldSelect } from './components/WorldSelect';
import { HERO_MAP } from './game/data/characters';
import { ALL_LEVELS, LEVEL_MAP } from './game/data/levels';
import { PhaserController } from './game/PhaserGame';
import { AudioManager } from './game/systems/AudioManager';
import { DisplayManager } from './game/systems/DisplayManager';
import { GameBridge } from './game/systems/InputBridge';
import { McqManager } from './game/systems/McqManager';
import { SaveManager } from './game/systems/SaveManager';
import { ActiveMcqPrompt, HudSnapshot, LevelResultSummary, PowerUpType, SaveData, ScreenState } from './game/types';

export default function App() {
  const gameContainerRef = useRef<HTMLDivElement | null>(null);
  const [save, setSave] = useState<SaveData>(() => SaveManager.getData());
  const [screen, setScreen] = useState<ScreenState>('BOOT');
  const [returnScreen, setReturnScreen] = useState<ScreenState>('MENU');
  const [selectedWorldId, setSelectedWorldId] = useState<number>(1);
  const [activeLevelId, setActiveLevelId] = useState<string>('1-1');
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [assetError, setAssetError] = useState<string | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    worldId: 1,
    levelNum: 1,
    levelName: 'Sunlit Canopy Trail',
    heroId: save.selectedCharacter,
    hp: 4,
    maxHp: 4,
    gemsThisRun: 0,
    totalGems: save.gems,
    crystalsFound: 0,
    totalCrystals: 3,
    progressPct: 0,
    elapsedSec: 0,
    activePowerUp: null,
    powerUpRemainingSec: 0,
    powerUpDurationSec: 0,
    specialCooldownPct: 0,
    bossActive: false,
    bossName: '',
    bossTitle: '',
    bossHp: 0,
    bossMaxHp: 1,
    bossPhase: 1,
    bannerText: null,
  });

  const [victoryResult, setVictoryResult] = useState<LevelResultSummary | null>(null);
  const [gameOverGems, setGameOverGems] = useState<number>(0);
  const [activeMcq, setActiveMcq] = useState<ActiveMcqPrompt | null>(null);
  const activeMcqRef = useRef<ActiveMcqPrompt | null>(null);
  const screenRef = useRef<ScreenState>('BOOT');
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);
  const [portraitDismissed, setPortraitDismissed] = useState<boolean>(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const hasAttemptedFirstFullscreenRef = useRef<boolean>(false);

  useEffect(() => {
    activeMcqRef.current = activeMcq;
  }, [activeMcq]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  // Initialize DisplayManager (100dvh visualViewport sync, fullscreen events, orientation tracking)
  useEffect(() => {
    DisplayManager.init();
    let prevPortraitMob = DisplayManager.isMobilePortrait();
    const syncDisplayState = () => {
      const touch = DisplayManager.isTouchDevice();
      const portraitMob = DisplayManager.isMobilePortrait();
      const fs = DisplayManager.isFullscreen();
      setIsTouchDevice((prev) => (prev === touch ? prev : touch));
      setIsPortraitMobile((prev) => (prev === portraitMob ? prev : portraitMob));
      setIsFullscreen((prev) => (prev === fs ? prev : fs));
      if (portraitMob !== prevPortraitMob) {
        prevPortraitMob = portraitMob;
        if (!portraitMob) {
          setPortraitDismissed(false);
          if (screenRef.current === 'PLAYING' && !activeMcqRef.current) {
            PhaserController.resumeGameplay();
          }
        } else if (screenRef.current === 'PLAYING' && !activeMcqRef.current) {
          GameBridge.clearAllTouch();
          PhaserController.pauseGameplay();
        }
      }
    };

    syncDisplayState();
    const unsubDisplay = DisplayManager.subscribe(syncDisplayState);
    const unsubResize = DisplayManager.onViewportResize(() => {
      PhaserController.refreshScale();
    });

    // Prevent pinch/gesture zoom & unintended context menus during gameplay
    const preventGesture = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', preventGesture);
    document.addEventListener('gesturechange', preventGesture);

    return () => {
      unsubDisplay();
      unsubResize();
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
    };
  }, []);

  // Subscribe to SaveManager & GameBridge
  useEffect(() => {
    const unsubSave = SaveManager.subscribe((next) => setSave(next));
    const unsubProgress = GameBridge.onAssetProgress((p) => {
      setLoadProgress(p);
      if (p >= 1) {
        setTimeout(() => setScreen((curr) => (curr === 'BOOT' ? 'MENU' : curr)), 220);
      }
    });
    const unsubError = GameBridge.onAssetError((msg) => setAssetError(msg));
    const unsubHud = GameBridge.onHud((nextHud) => setHud(nextHud));
    const unsubVictory = GameBridge.onVictory((res) => {
      setVictoryResult(res);
      setScreen('VICTORY');
    });
    const unsubGameOver = GameBridge.onGameOver((gems) => {
      setGameOverGems(gems);
      setScreen('GAME_OVER');
    });
    const unsubPause = GameBridge.onPauseRequest(() => {
      if (activeMcqRef.current) return;
      setScreen((curr) => {
        if (curr === 'PLAYING') {
          PhaserController.pauseGameplay();
          return 'PAUSED';
        }
        if (curr === 'PAUSED') {
          PhaserController.resumeGameplay();
          return 'PLAYING';
        }
        return curr;
      });
    });
    const unsubMcq = GameBridge.onMcqPrompt((prompt) => {
      GameBridge.clearAllTouch();
      PhaserController.pauseGameplay();
      setActiveMcq(prompt);
    });

    return () => {
      unsubSave();
      unsubProgress();
      unsubError();
      unsubHud();
      unsubVictory();
      unsubGameOver();
      unsubPause();
      unsubMcq();
    };
  }, []);

  // Mount isolated Phaser 3/4 engine once
  useEffect(() => {
    if (!gameContainerRef.current) return;
    PhaserController.mount(gameContainerRef.current);
    return () => {
      PhaserController.destroy();
    };
  }, []);

  // Run MenuBackgroundScene only on MENU and stop idle GameScene behind menus/maps
  useEffect(() => {
    if (screen === 'MENU') {
      PhaserController.showMenuBackground();
    } else if (screen !== 'PLAYING' && screen !== 'PAUSED' && screen !== 'BOOT') {
      PhaserController.stopMenuBackground();
      if (!(screen === 'SETTINGS' && returnScreen === 'PAUSED') && screen !== 'VICTORY' && screen !== 'GAME_OVER') {
        PhaserController.stopGameplay();
      }
    }
  }, [screen, returnScreen]);

  const ensureInitialFullscreen = useCallback(() => {
    if (!hasAttemptedFirstFullscreenRef.current) {
      hasAttemptedFirstFullscreenRef.current = true;
      void DisplayManager.requestGameFullscreenAndLandscape();
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    void DisplayManager.toggleFullscreen();
  }, []);

  const handlePause = useCallback(() => {
    if (screenRef.current === 'PLAYING' && !activeMcqRef.current) {
      PhaserController.pauseGameplay();
      setScreen('PAUSED');
    }
  }, []);

  const startLevel = useCallback((levelId: string) => {
    AudioManager.unlock();
    ensureInitialFullscreen();
    setActiveLevelId(levelId);
    setVictoryResult(null);
    setActiveMcq(null);
    setScreen('PLAYING');
    PhaserController.startLevel(levelId);
  }, [ensureInitialFullscreen]);

  const handleQuickPlay = useCallback(() => {
    ensureInitialFullscreen();
    let targetId = '1-1';
    for (const lvl of ALL_LEVELS) {
      if (SaveManager.isLevelUnlocked(lvl.worldId, lvl.levelNum)) {
        targetId = lvl.id;
        if (!save.completedLevels[lvl.id]?.completed) break;
      }
    }
    startLevel(targetId);
  }, [save.completedLevels, startLevel, ensureInitialFullscreen]);

  // Enter / Space shortcut on Title Menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        AudioManager.unlock();
        AudioManager.playMusic('menu');
        handleQuickPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleQuickPlay]);

  // Unlock audio on first pointer interaction
  useEffect(() => {
    const unlock = () => {
      AudioManager.unlock();
      if (screen === 'MENU') AudioManager.playMusic('menu');
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, [screen]);

  const handleNextLevel = () => {
    if (!victoryResult) return;
    let nextW = victoryResult.worldId;
    let nextL = victoryResult.levelNum + 1;
    if (nextL > 10) {
      nextW += 1;
      nextL = 1;
    }
    const nextId = `${nextW}-${nextL}`;
    if (LEVEL_MAP[nextId]) {
      startLevel(nextId);
    } else {
      setScreen('WORLD_SELECT');
    }
  };

  const handleMcqContinue = (correct: boolean, powerUp: PowerUpType) => {
    McqManager.recordMcqResult(correct);
    setActiveMcq(null);
    GameBridge.clearAllTouch();
    PhaserController.resumeGameplay();
    GameBridge.emitMcqResolved({ correct, powerUp });
  };

  const showTouchControls =
    save.settings.touchControls === 'always' ||
    (save.settings.touchControls === 'auto' && isTouchDevice);

  const activeLevelMeta = LEVEL_MAP[activeLevelId];
  const currentHero = HERO_MAP[save.selectedCharacter];

  return (
    <div
      className="relative w-screen overflow-hidden bg-[#07160f]"
      style={{ height: 'var(--app-height, 100dvh)' }}
    >
      {/* Title Screen Key Art Backdrop (behind live animated Phaser MenuBackgroundScene) */}
      {screen === 'MENU' && (
        <img
          src="/src/assets/images/jungle_key_art_1795873822121.jpg"
          alt="Enchanted Jungle Temple"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover z-0"
        />
      )}

      {/* Isolated Phaser Canvas Container */}
      <div
        ref={gameContainerRef}
        className="absolute inset-0 w-full h-full z-10 overflow-hidden"
      />

      {/* Boot / Preloader Overlay */}
      {screen === 'BOOT' && (
        <div className="fixed inset-0 z-50 bg-[#07160f] flex flex-col items-center justify-center p-6 gap-5">
          <div className="text-center space-y-1">
            <h1 className="font-display font-extrabold text-3xl md:text-4xl text-amber-300 tracking-tight">
              JUNGLE LEGENDS
            </h1>
            <p className="text-xs tracking-[0.25em] uppercase text-emerald-200/80">
              The Lost Worlds
            </p>
          </div>
          {assetError ? (
            <div className="max-w-md rounded-xl border border-rose-400/40 bg-rose-950/70 p-4 text-center space-y-2">
              <div className="text-sm font-bold text-rose-200">Asset Loading Error</div>
              <p className="text-xs text-rose-100/85 break-words">{assetError}</p>
            </div>
          ) : (
            <>
              <div className="w-64 h-2.5 bg-emerald-950 rounded-full overflow-hidden border border-emerald-400/25">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-150"
                  style={{ width: `${Math.round(loadProgress * 100)}%` }}
                />
              </div>
              <div className="text-xs font-mono-num text-emerald-200/70">
                Loading Illustrated Worlds &amp; Heroes · {Math.round(loadProgress * 100)}%
              </div>
            </>
          )}
        </div>
      )}

      {/* Menu & Navigation Screens */}
      <div className="relative z-20 w-full h-full pointer-events-none">
        {screen === 'MENU' && (
          <MainMenu
            save={save}
            isFullscreen={isFullscreen}
            onQuickPlay={handleQuickPlay}
            onNavigate={(dest) => {
              ensureInitialFullscreen();
              if (dest === 'SETTINGS') setReturnScreen('MENU');
              setScreen(dest);
            }}
          />
        )}

        {screen === 'WORLD_SELECT' && (
          <WorldSelect
            save={save}
            onBack={() => setScreen('MENU')}
            onOpenUnits={() => {
              setReturnScreen('WORLD_SELECT');
              setScreen('UNIT_SELECT');
            }}
            onSelectWorld={(wId) => {
              setSelectedWorldId(wId);
              setScreen('LEVEL_SELECT');
            }}
          />
        )}

        {screen === 'LEVEL_SELECT' && (
          <LevelSelect
            worldId={selectedWorldId}
            save={save}
            onBack={() => setScreen('WORLD_SELECT')}
            onOpenUnits={() => {
              setReturnScreen('LEVEL_SELECT');
              setScreen('UNIT_SELECT');
            }}
            onPlayLevel={(lvlId) => startLevel(lvlId)}
          />
        )}

        {screen === 'UNIT_SELECT' && (
          <UnitSelect save={save} onBack={() => setScreen(returnScreen)} />
        )}

        {screen === 'CHARACTER_SELECT' && (
          <CharacterSelect save={save} onBack={() => setScreen('MENU')} />
        )}

        {screen === 'SHOP' && <TreasureShop save={save} onBack={() => setScreen('MENU')} />}

        {screen === 'COLLECTION' && (
          <CollectionModal save={save} onBack={() => setScreen('MENU')} />
        )}

        {screen === 'SETTINGS' && (
          <SettingsModal save={save} onBack={() => setScreen(returnScreen)} />
        )}
      </div>

      {/* Active Gameplay HUD & Touch Controls */}
      {(screen === 'PLAYING' || screen === 'PAUSED') && (
        <>
          <GameHUD
            hud={hud}
            muted={save.settings.muted}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onPause={handlePause}
          />
          {screen === 'PLAYING' && !activeMcq && (
            <MobileControls
              visible={showTouchControls}
              specialLabel={currentHero.specialName}
            />
          )}
        </>
      )}

      {/* Interactive Textbook MCQ Modal */}
      {screen === 'PLAYING' && activeMcq && (
        <McqModal prompt={activeMcq} onContinue={handleMcqContinue} />
      )}

      {/* Gameplay Modals */}
      {screen === 'PAUSED' && (
        <PauseModal
          levelLabel={
            activeLevelMeta
              ? `World ${activeLevelMeta.worldId}-${activeLevelMeta.levelNum} · ${activeLevelMeta.name}`
              : 'Adventure'
          }
          onResume={() => {
            PhaserController.resumeGameplay();
            setScreen('PLAYING');
          }}
          onRestart={() => startLevel(activeLevelId)}
          onSettings={() => {
            setReturnScreen('PAUSED');
            setScreen('SETTINGS');
          }}
          onWorldMap={() => {
            AudioManager.playMusic('menu');
            setScreen('WORLD_SELECT');
          }}
        />
      )}

      {screen === 'VICTORY' && victoryResult && (
        <VictoryModal
          result={victoryResult}
          onNextLevel={handleNextLevel}
          onReplay={() => startLevel(activeLevelId)}
          onWorldMap={() => {
            AudioManager.playMusic('menu');
            setScreen('WORLD_SELECT');
          }}
        />
      )}

      {screen === 'GAME_OVER' && (
        <GameOverModal
          gemsKept={gameOverGems}
          onRetry={() => startLevel(activeLevelId)}
          onWorldMap={() => {
            AudioManager.playMusic('menu');
            setScreen('WORLD_SELECT');
          }}
        />
      )}

      {/* Landscape Orientation Guidance on Portrait Mobile Devices */}
      {isPortraitMobile && !portraitDismissed && (
        <div className="fixed inset-0 z-50 bg-[#07160f]/95 flex flex-col items-center justify-center p-6 text-center gap-4">
          <RotateCw className="w-12 h-12 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
          <h2 className="font-display font-bold text-xl text-amber-300 leading-snug">
            ඔබගේ දුරකථනය අනික් පැත්තට හරවන්න
          </h2>
          <p className="text-sm font-semibold text-emerald-100/90 max-w-xs">
            Rotate your phone to Landscape Mode for full-screen adventure play.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
            <button
              onClick={() => void DisplayManager.requestGameFullscreenAndLandscape()}
              className="btn-adventure flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] text-xs font-extrabold shadow-[0_4px_0_#78350f] cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Fullscreen Landscape</span>
            </button>
            <button
              onClick={() => {
                setPortraitDismissed(true);
                if (screen === 'PLAYING' && !activeMcq) {
                  PhaserController.resumeGameplay();
                }
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-900/90 border border-emerald-400/30 text-xs font-semibold text-emerald-100 cursor-pointer"
            >
              Continue Anyway
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
