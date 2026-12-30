'use client';

import Link from 'next/link';
import { SiteFooter } from '@/components/shared/SiteFooter';
import { SiteHeader } from '@/components/shared/SiteHeader';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-ground)]">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1160px] flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <section
          role="alert"
          className="card-elevated w-full max-w-md rounded-xl p-8 text-center"
        >
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Something went wrong
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            We hit an unexpected error loading this page. You can try again or
            head back to the lost &amp; found directory.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              Back to directory
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
