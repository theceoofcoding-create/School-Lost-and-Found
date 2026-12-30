import type { CSSProperties, ReactNode } from 'react';

interface FadeContentProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  durationMs?: number;
  blur?: boolean;
}

/**
 * React Bits–inspired mount/stagger reveal wrapper using pure CSS keyframes.
 */
export function FadeContent({
  children,
  className = '',
  delayMs = 0,
  durationMs = 360,
  blur = false,
}: FadeContentProps) {
  const style: CSSProperties = {
    animationDelay: `${delayMs}ms`,
    animationDuration: `${durationMs}ms`,
  };

  return (
    <div
      className={`${blur ? 'fade-content-blur' : 'fade-content'} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
