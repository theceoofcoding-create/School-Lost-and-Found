'use client';

import type { ReactNode } from 'react';
import { AdminProvider, useAdmin } from '@/components/admin/AdminContext';
import { AdminNav } from '@/components/admin/AdminNav';

function AdminShell({ children }: { children: ReactNode }) {
  const { admin, loading } = useAdmin();

  if (loading || !admin) {
    return (
      <div className="min-h-screen bg-[var(--bg-ground)] flex">
        <div className="hidden md:flex md:w-60 md:flex-col border-r hairline-border bg-[var(--bg-surface)] p-5 space-y-6">
          <div className="h-8 w-36 rounded-lg skeleton-shimmer" />
          <div className="space-y-2.5">
            <div className="h-10 w-full rounded-lg skeleton-shimmer" />
            <div className="h-10 w-full rounded-lg skeleton-shimmer" />
            <div className="h-10 w-full rounded-lg skeleton-shimmer" />
            <div className="h-10 w-full rounded-lg skeleton-shimmer" />
          </div>
        </div>
        <div className="flex-1 p-6 md:p-10 max-w-5xl space-y-6">
          <div className="h-9 w-48 rounded-lg skeleton-shimmer" />
          <div className="h-12 w-full max-w-md rounded-lg skeleton-shimmer" />
          <div className="space-y-3">
            <div className="h-24 w-full rounded-xl skeleton-shimmer" />
            <div className="h-24 w-full rounded-xl skeleton-shimmer" />
            <div className="h-24 w-full rounded-xl skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] overflow-x-hidden">
      <AdminNav />
      <main className="md:pl-60 print:!pl-0 print:!m-0 min-h-screen">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-8 print:!p-0 print:!max-w-none">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
