import type { CSSProperties } from 'react';

interface BlurTextProps {
  text: string;
  className?: string;
  wordDelayMs?: number;
  startDelayMs?: number;
}

/**
 * React Bits–inspired soft-focus word reveal.
 * Uses pure CSS keyframes with deterministic delays for zero SSR hydration mismatch.
 */
export function BlurText({
  text,
  className = '',
  wordDelayMs = 55,
  startDelayMs = 0,
}: BlurTextProps) {
  const words = text.split(' ');

  return (
    <span className={className} aria-label={text}>
      {words.map((word, index) => {
        const style: CSSProperties = {
          animationDelay: `${startDelayMs + index * wordDelayMs}ms`,
        };
        return (
          <span
            key={`${word}-${index}`}
            aria-hidden="true"
            className="blur-text-word inline-block will-change-[transform,opacity,filter]"
            style={style}
          >
            {word}
            {index < words.length - 1 ? '\u00A0' : ''}
          </span>
        );
      })}
    </span>
  );
}
