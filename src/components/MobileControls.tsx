import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, ChevronsUp, Sparkles, Sword } from 'lucide-react';
import { GameBridge } from '../game/systems/InputBridge';

interface MobileControlsProps {
  visible: boolean;
  specialLabel: string;
}

type ButtonKey = 'jump' | 'doubleJump' | 'special' | 'attack';
type JoyDirection = 'idle' | 'center' | 'left' | 'right';

export const MobileControls: React.FC<MobileControlsProps> = ({ visible, specialLabel }) => {
  const [pressed, setPressed] = useState<Record<ButtonKey, boolean>>({
    jump: false,
    doubleJump: false,
    special: false,
    attack: false,
  });
  const [joyDir, setJoyDir] = useState<JoyDirection>('idle');

  const joystickRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const joyDirRef = useRef<JoyDirection>('idle');
  const joyRectRef = useRef<{ cx: number; cy: number; maxR: number } | null>(null);
  const btnPointerIdsRef = useRef<Partial<Record<ButtonKey, number>>>({});

  const applyKnobTransform = (kx: number, ky: number) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }
  };

  // Clear all touch states cleanly on blur, tab switch, or unmount
  useEffect(() => {
    const resetAll = () => {
      joyPointerIdRef.current = null;
      joyRectRef.current = null;
      joyDirRef.current = 'idle';
      btnPointerIdsRef.current = {};
      applyKnobTransform(0, 0);
      setJoyDir('idle');
      setPressed({ jump: false, doubleJump: false, special: false, attack: false });
      GameBridge.clearAllTouch();
    };
    const onVisibility = () => {
      if (document.hidden) resetAll();
    };
    window.addEventListener('blur', resetAll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', resetAll);
      document.removeEventListener('visibilitychange', onVisibility);
      resetAll();
    };
  }, [visible]);

  if (!visible) return null;

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    let metrics = joyRectRef.current;
    if (!metrics) {
      const el = joystickRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      metrics = {
        cx: rect.left + rect.width * 0.5,
        cy: rect.top + rect.height * 0.5,
        maxR: Math.max(28, rect.width * 0.36),
      };
      joyRectRef.current = metrics;
    }

    const rawDx = clientX - metrics.cx;
    const rawDy = clientY - metrics.cy;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, metrics.maxR);

    let kx = 0;
    let ky = 0;
    if (dist > 0.001) {
      const scale = clampedDist / dist;
      kx = rawDx * scale;
      ky = rawDy * scale * 0.45;
    }

    GameBridge.setJoystickAxis(rawDx / metrics.maxR);
    applyKnobTransform(kx, ky);

    const nextDir: JoyDirection = kx < -8 ? 'left' : kx > 8 ? 'right' : 'center';
    if (joyDirRef.current !== nextDir) {
      joyDirRef.current = nextDir;
      setJoyDir(nextDir);
    }
  };

  const releaseJoystick = (pointerId?: number) => {
    if (pointerId !== undefined && joyPointerIdRef.current !== pointerId) return;
    joyPointerIdRef.current = null;
    joyRectRef.current = null;
    GameBridge.setJoystickAxis(0);
    applyKnobTransform(0, 0);
    if (joyDirRef.current !== 'idle') {
      joyDirRef.current = 'idle';
      setJoyDir('idle');
    }
  };

  const bindBtn = (btn: ButtonKey) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (btnPointerIdsRef.current[btn] !== undefined) return;
      btnPointerIdsRef.current[btn] = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if synthetic event cannot capture
      }
      GameBridge.setTouchButton(btn, true);
      setPressed((p) => (p[btn] ? p : { ...p, [btn]: true }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (btnPointerIdsRef.current[btn] !== e.pointerId) return;
      delete btnPointerIdsRef.current[btn];
      GameBridge.setTouchButton(btn, false);
      setPressed((p) => (!p[btn] ? p : { ...p, [btn]: false }));
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (btnPointerIdsRef.current[btn] !== e.pointerId) return;
      delete btnPointerIdsRef.current[btn];
      GameBridge.setTouchButton(btn, false);
      setPressed((p) => (!p[btn] ? p : { ...p, [btn]: false }));
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (btnPointerIdsRef.current[btn] !== e.pointerId) return;
      delete btnPointerIdsRef.current[btn];
      GameBridge.setTouchButton(btn, false);
      setPressed((p) => (!p[btn] ? p : { ...p, [btn]: false }));
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const joyActive = joyDir !== 'idle';
  const movingLeft = joyDir === 'left';
  const movingRight = joyDir === 'right';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between safe-pad-controls sm:px-6 sm:pb-5 select-none touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* LEFT SIDE: Zero-lag Virtual Directional Joystick */}
      <div
        ref={joystickRef}
        role="slider"
        aria-label="Movement Joystick"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={movingLeft ? -100 : movingRight ? 100 : 0}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (joyPointerIdRef.current !== null) return;
          joyPointerIdRef.current = e.pointerId;
          joyRectRef.current = null;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors
          }
          updateJoystickFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyPointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          updateJoystickFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          releaseJoystick(e.pointerId);
        }}
        onPointerCancel={(e) => releaseJoystick(e.pointerId)}
        onLostPointerCapture={(e) => releaseJoystick(e.pointerId)}
        className="pointer-events-auto relative w-28 h-28 sm:w-34 sm:h-34 md:w-36 md:h-36 rounded-full bg-[#071910]/70 border-2 border-emerald-300/45 shadow-[0_8px_24px_rgba(0,0,0,0.55)] flex items-center justify-center touch-none select-none"
      >
        <div className="absolute inset-3 rounded-full border border-emerald-200/20 pointer-events-none" />

        <ArrowLeft
          className={`absolute left-3 w-5 h-5 pointer-events-none transition-colors ${
            movingLeft ? 'text-amber-300 scale-110' : 'text-emerald-200/55'
          }`}
        />
        <ArrowRight
          className={`absolute right-3 w-5 h-5 pointer-events-none transition-colors ${
            movingRight ? 'text-amber-300 scale-110' : 'text-emerald-200/55'
          }`}
        />

        <div
          ref={knobRef}
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 shadow-lg pointer-events-none flex items-center justify-center will-change-transform ${
            joyActive
              ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-white text-[#1c1006]'
              : 'bg-gradient-to-b from-emerald-600/90 to-emerald-900/90 border-amber-300/75 text-amber-100'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-white/30" />
        </div>
      </div>

      {/* RIGHT SIDE: Ergonomic Landscape Action Arc (Attack, Special, Double Jump, Jump) */}
      <div className="pointer-events-auto relative flex items-end gap-2 sm:gap-3.5 touch-none select-none">
        <button
          type="button"
          aria-label="Attack"
          {...bindBtn('attack')}
          className={`w-13 h-13 sm:w-15 sm:h-15 rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none shadow-lg ${
            pressed.attack
              ? 'bg-rose-400 border-white text-[#1c1006] scale-92'
              : 'bg-[#091c12]/80 border-rose-300/60 text-rose-100'
          }`}
        >
          <Sword className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase tracking-wide mt-0.5">Atk</span>
        </button>

        <button
          type="button"
          aria-label={specialLabel}
          {...bindBtn('special')}
          className={`w-14 h-14 sm:w-16 sm:h-16 mb-2.5 sm:mb-3 rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none shadow-lg ${
            pressed.special
              ? 'bg-cyan-400 border-white text-[#082f49] scale-92'
              : 'bg-[#091c12]/80 border-cyan-300/65 text-cyan-100'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase tracking-wide mt-0.5">Skill</span>
        </button>

        <button
          type="button"
          aria-label="Double Jump"
          {...bindBtn('doubleJump')}
          className={`w-15 h-15 sm:w-18 sm:h-18 mb-5 sm:mb-6 rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none shadow-lg ${
            pressed.doubleJump
              ? 'bg-lime-300 border-white text-[#052e16] scale-92'
              : 'bg-emerald-800/85 border-lime-300/75 text-lime-100'
          }`}
        >
          <ChevronsUp className="w-6 h-6 stroke-[2.6]" />
          <span className="text-[9px] font-bold uppercase tracking-wide leading-none">2X Jump</span>
        </button>

        <button
          type="button"
          aria-label="Jump"
          {...bindBtn('jump')}
          className={`w-17 h-17 sm:w-21 sm:h-21 rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none shadow-[0_6px_18px_rgba(0,0,0,0.5)] ${
            pressed.jump
              ? 'bg-amber-400 border-white text-[#1c1006] scale-92'
              : 'bg-gradient-to-b from-emerald-600/90 to-emerald-800/90 border-amber-300/85 text-amber-100'
          }`}
        >
          <ArrowUp className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.8]" />
          <span className="text-[10px] font-bold uppercase tracking-wide leading-none">Jump</span>
        </button>
      </div>
    </div>
  );
};
