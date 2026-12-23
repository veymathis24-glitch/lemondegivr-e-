import React, { useMemo } from 'react';

interface Flake {
  id: number;
  left: string;
  size: string;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
}

export const SnowBackdrop: React.FC = () => {
  const flakes = useMemo<Flake[]>(() => {
    const count = 22;
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 11 + 29) % 233280) / 233280;
      const sizePx = 2 + r1 * 3.5;
      return {
        id: i,
        left: `${(i * (100 / count) + r2 * 4).toFixed(2)}%`,
        size: `${sizePx.toFixed(1)}px`,
        duration: `${(18 + r3 * 16).toFixed(1)}s`,
        delay: `-${(r1 * 28).toFixed(1)}s`,
        drift: `${(-24 + r2 * 48).toFixed(0)}px`,
        opacity: Number((0.18 + r3 * 0.28).toFixed(2)),
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="crystal-flake"
          style={
            {
              left: flake.left,
              width: flake.size,
              height: flake.size,
              '--flake-duration': flake.duration,
              '--flake-delay': flake.delay,
              '--flake-drift': flake.drift,
              '--flake-opacity': flake.opacity,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
