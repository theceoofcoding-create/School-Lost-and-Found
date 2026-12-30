'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

interface AnimatedListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
  itemClassName?: string;
  staggerMs?: number;
  ariaLabel?: string;
}

/**
 * React Bits–inspired list with staggered entrance, smooth hover highlight,
 * and ArrowUp / ArrowDown / Home / End keyboard navigation across row buttons.
 */
export function AnimatedList<T>({
  items,
  getKey,
  renderItem,
  className = '',
  itemClassName = '',
  staggerMs = 45,
  ariaLabel,
}: AnimatedListProps<T>) {
  const listRef = useRef<HTMLUListElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const container = listRef.current;
    if (!container) return;
    const focusables = Array.from(
      container.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')
    );
    if (focusables.length === 0) return;

    const currentIndex = focusables.indexOf(
      document.activeElement as HTMLElement
    );
    if (currentIndex === -1 && e.key !== 'ArrowDown' && e.key !== 'Home') return;

    e.preventDefault();
    let nextIndex = 0;
    if (e.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % focusables.length;
    } else if (e.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + focusables.length) % focusables.length;
    } else if (e.key === 'End') {
      nextIndex = focusables.length - 1;
    }
    focusables[nextIndex]?.focus();
  };

  return (
    <ul
      ref={listRef}
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={className}
    >
      {items.map((item, index) => (
        <li
          key={getKey(item)}
          className={`fade-content ${itemClassName}`}
          style={{
            animationDelay: `${Math.min(index * staggerMs, 320)}ms`,
            animationDuration: '320ms',
          }}
        >
          {renderItem(item, index)}
        </li>
      ))}
    </ul>
  );
}
