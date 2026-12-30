'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { PublicAdminUser } from '@/types/domain';
import { ThemeToggle } from './ThemeToggle';

interface SiteHeaderProps {
  /** Optional selected school name shown on wider screens as quiet context. */
  schoolName?: string | null;
  onChangeSchool?: () => void;
}

export function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="128" height="128" rx="28" fill="#1B6B4A" />
      <rect
        x="26"
        y="38"
        width="76"
        height="58"
        rx="12"
        stroke="#F8F7F4"
        strokeWidth="8"
        fill="none"
      />
      <path
        d="M46 38V30C46 25.5817 49.5817 22 54 22H74C78.4183 22 82 25.5817 82 30V38"
        stroke="#F8F7F4"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle
        cx="64"
        cy="65"
        r="13"
        stroke="#E8F3EE"
        strokeWidth="7"
        fill="none"
      />
      <path
        d="M74 75L84 85"
        stroke="#E8F3EE"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SiteHeader({ schoolName, onChangeSchool }: SiteHeaderProps) {
  const [admin, setAdmin] = useState<PublicAdminUser | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { admin?: PublicAdminUser | null } | null) => {
        if (active && data?.admin) {
          setAdmin(data.admin);
        }
      })
      .catch(() => {
        // Silently stay signed-out on network error.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-md no-print">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg pr-1 text-[var(--ink-primary)] transition-opacity hover:opacity-85"
          >
            <BrandMark />
            <span className="truncate text-base font-semibold tracking-tight sm:hidden">
              Lost &amp; Found
            </span>
            <span className="hidden truncate text-base font-semibold tracking-tight sm:inline">
              School Lost &amp; Found
            </span>
          </Link>

          {schoolName && onChangeSchool && (
            <>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-[var(--border-hairline)] md:block"
              />
              <button
                type="button"
                onClick={onChangeSchool}
                className="hidden min-h-[36px] max-w-[240px] truncate rounded-md px-2 text-sm font-normal text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] md:inline-flex md:items-center"
                title="Change school"
              >
                {schoolName}
              </button>
            </>
          )}
        </div>

        <nav aria-label="Primary" className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {admin ? (
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent-soft)]"
            >
              Admin Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-normal text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]"
            >
              Staff Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
