import { useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';

interface TouchControlsProps {
  onControl: (control: 'left' | 'right' | 'jump' | 'dash', pressed: boolean) => void;
}

export function TouchControls({ onControl }: TouchControlsProps) {
  const [active, setActive] = useState({
    left: false,
    right: false,
    jump: false,
    dash: false,
  });

  const bind = (control: 'left' | 'right' | 'jump' | 'dash') => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setActive((prev) => ({ ...prev, [control]: true }));
      onControl(control, true);
      if (navigator.vibrate) navigator.vibrate(10);
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setActive((prev) => ({ ...prev, [control]: false }));
      onControl(control, false);
    },
    onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setActive((prev) => ({ ...prev, [control]: false }));
      onControl(control, false);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between safe-bottom safe-x pb-4">
      {/* Left thumb zone: Directional movement */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          aria-label="Jalan ke kiri"
          {...bind('left')}
          className={`touch-btn flex h-16 w-16 sm:h-[70px] sm:w-[70px] items-center justify-center rounded-2xl border transition-transform duration-75 ${
            active.left
              ? 'scale-95 bg-white/90 text-[#122620] border-white'
              : 'bg-[#0e1f1a]/65 text-white border-white/25'
          }`}
        >
          <ArrowLeft className="h-8 w-8" strokeWidth={2.6} />
        </button>
        <button
          type="button"
          aria-label="Jalan ke kanan"
          {...bind('right')}
          className={`touch-btn flex h-16 w-16 sm:h-[70px] sm:w-[70px] items-center justify-center rounded-2xl border transition-transform duration-75 ${
            active.right
              ? 'scale-95 bg-white/90 text-[#122620] border-white'
              : 'bg-[#0e1f1a]/65 text-white border-white/25'
          }`}
        >
          <ArrowRight className="h-8 w-8" strokeWidth={2.6} />
        </button>
      </div>

      {/* Right thumb zone: Dash & Jump */}
      <div className="pointer-events-auto flex items-end gap-3">
        <button
          type="button"
          aria-label="Lari cepat"
          {...bind('dash')}
          className={`touch-btn flex h-14 w-14 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-2xl border transition-transform duration-75 ${
            active.dash
              ? 'scale-95 bg-[#f59e0b] text-[#1f1302] border-[#fde68a]'
              : 'bg-[#0e1f1a]/65 text-[#fcd34d] border-white/25'
          }`}
        >
          <Zap className="h-6 w-6" strokeWidth={2.4} />
          <span className="text-[10px] font-semibold leading-none mt-0.5">Lari</span>
        </button>
        <button
          type="button"
          aria-label="Lompat"
          {...bind('jump')}
          className={`touch-btn flex h-[74px] w-[74px] sm:h-20 sm:w-20 flex-col items-center justify-center rounded-full border-2 transition-transform duration-75 ${
            active.jump
              ? 'scale-95 bg-[#10b981] text-[#052e1e] border-[#a7f3d0]'
              : 'bg-[#d95030]/90 text-white border-[#ffd0b8]'
          }`}
        >
          <ArrowUp className="h-8 w-8" strokeWidth={2.8} />
          <span className="text-[10px] font-bold leading-none">Lompat</span>
        </button>
      </div>
    </div>
  );
}
