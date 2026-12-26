import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/src/lib/utils';

export function BootScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const exitingRef = useRef(false);
  const exitTimerRef = useRef<number | undefined>(undefined);
  const rafRef = useRef<number>(0);

  const triggerExit = useCallback(
    (delayMs: number) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      cancelAnimationFrame(rafRef.current);
      setExiting(true);
      exitTimerRef.current = window.setTimeout(onDone, delayMs);
    },
    [onDone]
  );

  useEffect(() => {
    const start = performance.now();
    const duration = 760;

    const tick = (now: number) => {
      if (exitingRef.current) return;
      const t = Math.min(1, (now - start) / duration);
      // Brutalist crisp ease-out-expo curve
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        triggerExit(560);
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit(220);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [triggerExit]);

  return (
    <div
      role="status"
      aria-label="Loading LiteX Visual SoC Builder"
      onClick={() => triggerExit(220)}
      className={cn(
        'fixed inset-0 z-[100] flex flex-col justify-between bg-foreground text-background p-8 sm:p-14 cursor-pointer select-none',
        exiting && 'animate-boot-exit pointer-events-none'
      )}
    >
      {/* Top quiet metadata bar */}
      <div className="flex items-center justify-between font-mono text-[11px] tracking-tight opacity-60 animate-boot-text">
        <span>LiteX Visual SoC Studio</span>
        <span>GW1NR-9C · Tang Nano 9K</span>
      </div>

      {/* Central monolithic typography */}
      <div className="space-y-6">
        <div className="overflow-hidden">
          <h1 className="font-sans text-[clamp(2.75rem,8.5vw,7rem)] font-bold leading-[0.92] tracking-[-0.045em] animate-boot-text">
            Silicon, composed.
          </h1>
        </div>

        <div className="max-w-md space-y-2 animate-boot-text stagger-2">
          <div className="h-[2px] w-full bg-background/15 overflow-hidden">
            <div
              className="h-full bg-background origin-left transition-transform duration-75 ease-linear"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums opacity-65">
            <span>
              {progress < 35
                ? 'Mounting device profile'
                : progress < 72
                  ? 'Indexing RISC-V catalog'
                  : 'Initializing workspace'}
            </span>
            <span>{String(progress).padStart(3, '0')}%</span>
          </div>
        </div>
      </div>

      {/* Bottom quiet affordance */}
      <div className="flex items-center justify-between font-mono text-[11px] opacity-45">
        <span>Client-side EDA environment</span>
        <span>Click to skip</span>
      </div>
    </div>
  );
}
