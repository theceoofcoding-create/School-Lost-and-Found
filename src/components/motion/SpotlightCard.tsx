'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * React Bits–inspired subtle pointer-tracking sheen tuned to Warm Paper & Campus Forest.
 * Updates CSS custom properties directly with zero React re-renders on mousemove.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(27, 107, 74, 0.085)',
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
    el.style.setProperty('--spot-opacity', '1');
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--spot-opacity', '0');
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`spotlight-card relative overflow-hidden ${className}`}
      style={
        {
          '--spot-color': spotlightColor,
        } as React.CSSProperties
      }
    >
      <span
        aria-hidden="true"
        className="spotlight-sheen pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
      />
      {children}
    </div>
  );
}
