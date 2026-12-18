import { useRef, useState } from 'react';
import { OmnitrixLogo } from './AlienEmblem';

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onAbility: (slot: 'primary' | 'special' | 'ultimate' | 'evolved') => void;
  onJump: () => void;
  onDash: () => void;
  onDial: () => void;
  evolvedUnlocked: boolean;
}

export function TouchControls({
  onMove,
  onAbility,
  onJump,
  onDash,
  onDial,
  evolvedUnlocked,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxDist = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxDist, dy / maxDist);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex items-end justify-between px-4 sm:px-8 select-none touch-none">
      {/* Left: Virtual Analog Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#0a120e]/75 border-2 border-[#7cdb2e]/40 flex items-center justify-center"
      >
        <div
          className="w-12 h-12 rounded-full bg-[#7cdb2e]/85 border-2 border-[#eef6f1] shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right: Tactile Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2">
          <button
            onPointerDown={(e) => { e.preventDefault(); onDial(); }}
            className="w-12 h-12 rounded-full bg-[#0c1a13]/88 border border-[#7cdb2e] flex items-center justify-center active:scale-95"
            aria-label="Omnitrix Dial"
          >
            <OmnitrixLogo className="w-7 h-7" />
          </button>
          <button
            onPointerDown={(e) => { e.preventDefault(); onDash(); }}
            className="w-12 h-12 rounded-full bg-[#101c17]/88 border border-white/25 text-[11px] font-bold text-white active:scale-95"
          >
            Dash
          </button>
          <button
            onPointerDown={(e) => { e.preventDefault(); onJump(); }}
            className="w-12 h-12 rounded-full bg-[#101c17]/88 border border-white/25 text-[11px] font-bold text-white active:scale-95"
          >
            Jump
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={!evolvedUnlocked}
            onPointerDown={(e) => { e.preventDefault(); if (evolvedUnlocked) onAbility('evolved'); }}
            className="w-12 h-12 rounded-full bg-[#241335]/88 border border-purple-400/60 text-[11px] font-bold text-purple-200 disabled:opacity-35 active:scale-95"
          >
            R
          </button>
          <button
            onPointerDown={(e) => { e.preventDefault(); onAbility('ultimate'); }}
            className="w-12 h-12 rounded-full bg-[#332209]/90 border border-amber-400/80 text-xs font-bold text-amber-200 active:scale-95"
          >
            ULT
          </button>
          <button
            onPointerDown={(e) => { e.preventDefault(); onAbility('special'); }}
            className="w-14 h-14 rounded-full bg-[#122b26]/90 border-2 border-cyan-400/80 text-xs font-bold text-cyan-100 active:scale-95"
          >
            SPC
          </button>
          <button
            onPointerDown={(e) => { e.preventDefault(); onAbility('primary'); }}
            className="w-16 h-16 rounded-full bg-[#7cdb2e] border-2 border-[#eef6f1] text-sm font-extrabold text-[#07110a] shadow-lg active:scale-95"
          >
            ATK
          </button>
        </div>
      </div>
    </div>
  );
}
