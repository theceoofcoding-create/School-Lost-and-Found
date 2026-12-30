'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'lf_theme';
const themeListeners = new Set<() => void>();

function subscribeTheme(callback: () => void) {
  themeListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) {
      const next: ThemeMode = e.newValue === 'light' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    themeListeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function getClientTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light'
      ? 'light'
      : 'dark';
  } catch {
    return 'dark';
  }
}

function getServerTheme(): ThemeMode {
  return 'dark';
}

export function setThemeMode(next: ThemeMode) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage write errors.
  }
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.dataset.theme = next;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }
  for (const listener of themeListeners) listener();
}

interface ThemeToggleProps {
  /** Optional text label variant used inside the desktop admin sidebar. */
  showLabel?: boolean;
  className?: string;
}

export function ThemeToggle({ showLabel = false, className = '' }: ThemeToggleProps) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getClientTheme,
    getServerTheme
  );

  const isDark = theme === 'dark';
  const nextLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
      aria-label={nextLabel}
      title={nextLabel}
      suppressHydrationWarning
      className={
        showLabel
          ? `flex w-full min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer ${className}`
          : `inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] active:scale-[0.96] cursor-pointer ${className}`
      }
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
