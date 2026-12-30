'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'lf_storage_notice_dismissed';
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function getClientSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'true';
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function StorageNotice() {
  const visible = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  if (!visible) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore storage write errors.
    }
    for (const listener of listeners) {
      listener();
    }
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] no-print"
    >
      <div className="mx-auto flex max-w-[1160px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm leading-snug text-[var(--ink-secondary)]">
          This site stores only your selected school in this browser. No
          tracking cookies or student accounts.
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/privacy"
            className="inline-flex min-h-[36px] items-center px-1 text-sm font-normal text-[var(--ink-secondary)] underline underline-offset-4 transition-colors hover:text-[var(--ink-primary)]"
          >
            Privacy
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Got it
          </button>
        </div>
      </div>
    </aside>
  );
}
