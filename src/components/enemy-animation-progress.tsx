"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { PoGoAPI } from "../../lib/PoGoAPI";

type EnemyAnimationProgressProps = {
  hitAtRealTime: number;
  durationMs: number;
  running: boolean;
  typeClass: string;
  className?: string;
};

// Updates the DOM directly on each frame, so the parent page does not re-render
export function EnemyAnimationProgress({
  hitAtRealTime,
  durationMs,
  running,
  typeClass,
  className,
}: EnemyAnimationProgressProps) {
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const remaining = ((hitAtRealTime - PoGoAPI.getTimeSeconds()) / (durationMs / 1000)) * 100;
      const value = Math.min(100, Math.max(0, remaining));
      if (fillRef.current) fillRef.current.style.transform = `translateX(-${100 - value}%)`;
    };

    update();
    if (!running) return;

    let frame = 0;
    const tick = () => {
      update();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [hitAtRealTime, durationMs, running]);

  return (
    <div
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20 dark:bg-primary/80 transition-none",
        className
      )}
      style={{ color: typeClass }}
    >
      <div
        ref={fillRef}
        className={`h-full w-full flex-1 ${typeClass}`}
      />
    </div>
  );
}
