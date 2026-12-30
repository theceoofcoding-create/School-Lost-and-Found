'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ClipboardList,
  ExternalLink,
  LogOut,
  Package,
  PlusCircle,
  Settings,
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { BrandMark } from '@/components/shared/SiteHeader';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  icon: typeof Package;
  exact?: boolean;
  showBadge?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'Items', mobileLabel: 'Items', icon: Package, exact: true },
  { href: '/admin/post', label: 'Post Item', mobileLabel: 'Post', icon: PlusCircle },
  {
    href: '/admin/claims',
    label: 'Claims',
    mobileLabel: 'Claims',
    icon: ClipboardList,
    showBadge: true,
  },
  { href: '/admin/settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

export function AdminNav() {
  const pathname = usePathname();
  const { admin, school, pendingClaimsCount, logout } = useAdmin();

  const schoolName = school?.name ?? admin?.schoolName ?? 'School Office';
  const studentFeedHref = school ? `/?school=${encodeURIComponent(school.id)}` : '/';

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <>
      {/* Desktop slim left sidebar */}
      <aside
        aria-label="Admin navigation"
        className="no-print hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-60 md:flex-col border-r hairline-border bg-[var(--bg-surface)] z-30"
      >
        <div className="px-5 pt-6 pb-5 border-b hairline-border">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2.5 text-[var(--ink-primary)] hover:opacity-85 transition-opacity"
          >
            <BrandMark />
            <span className="text-[15px] font-semibold tracking-tight">Lost &amp; Found</span>
          </Link>
          <p className="mt-3 text-[13px] font-semibold text-[var(--ink-primary)] leading-snug">
            {schoolName}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] leading-snug mt-0.5">
            {admin?.name ?? 'Office Staff'}
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                    : 'text-[var(--ink-secondary)] font-normal hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className="h-[18px] w-[18px] shrink-0"
                    strokeWidth={active ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.showBadge && pendingClaimsCount > 0 && (
                  <span
                    className={`tabular-nums inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[12px] font-semibold ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--warn-soft)] text-[var(--warn)]'
                    }`}
                    aria-label={`${pendingClaimsCount} pending claims`}
                  >
                    {pendingClaimsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t hairline-border space-y-1">
          <ThemeToggle showLabel />
          <Link
            href={studentFeedHref}
            className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] transition-colors"
          >
            <ExternalLink className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>View Student Feed</span>
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile compact top bar */}
      <header className="no-print md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b hairline-border bg-[var(--bg-surface)]/95 backdrop-blur-sm px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark />
          <span className="truncate text-[15px] font-semibold text-[var(--ink-primary)]">
            {schoolName}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <ThemeToggle className="border-0 bg-transparent" />
          <Link
            href={studentFeedHref}
            aria-label="View student feed"
            title="View student feed"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] transition-colors"
          >
            <ExternalLink className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Log out"
            title="Log out"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile bottom navigation bar: 56px tall above safe-area inset */}
      <nav
        aria-label="Mobile admin navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t hairline-border bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-14 max-w-full">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 h-14 min-w-0 transition-colors ${
                  active ? 'text-[var(--accent-text)]' : 'text-[var(--ink-secondary)]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--accent-text)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative flex items-center justify-center">
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={active ? 2.4 : 1.75}
                    aria-hidden="true"
                  />
                  {item.showBadge && pendingClaimsCount > 0 && (
                    <span
                      className="tabular-nums absolute -top-1.5 -right-2.5 flex min-w-[16px] h-4 items-center justify-center rounded-full bg-[var(--warn)] px-1 text-[10px] font-semibold text-white leading-none"
                      aria-label={`${pendingClaimsCount} pending`}
                    >
                      {pendingClaimsCount}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[12px] leading-none truncate ${
                    active ? 'font-semibold' : 'font-normal'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
