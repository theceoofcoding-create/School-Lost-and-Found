import Link from 'next/link';
import { SiteFooter } from '@/components/shared/SiteFooter';
import { SiteHeader } from '@/components/shared/SiteHeader';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-ground)]">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1160px] flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <section className="card-elevated w-full max-w-md rounded-xl p-8 text-center">
          <p className="text-sm font-semibold text-[var(--ink-secondary)] tabular-nums">
            404
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Page not found
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            We couldn&apos;t find that page. The link may be outdated or the
            item may have been removed.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Back to directory
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
