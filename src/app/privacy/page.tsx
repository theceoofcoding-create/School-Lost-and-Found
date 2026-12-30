import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/shared/SiteFooter';
import { SiteHeader } from '@/components/shared/SiteHeader';
import { StorageNotice } from '@/components/shared/StorageNotice';

export const metadata: Metadata = {
  title: 'Privacy Policy — School Lost & Found',
  description:
    'How School Lost & Found protects student privacy with zero-account browsing and minimal claim data.',
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-ground)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="mx-auto max-w-[68ch] space-y-8">
          <header className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Built for middle and high school communities with student privacy
              first. No accounts, no tracking cookies, and minimal data
              collection.
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Zero-account student browsing
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Students and families can search every lost item catalog without
              creating an account, entering an email address, or signing in.
              This helps keep the directory aligned with COPPA and FERPA
              principles for school-age users.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Browser storage and cookies
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              We do not use advertising trackers, analytics pixels, or
              third-party tracking cookies. For students, this site saves only
              your selected school ID and whether you dismissed the storage
              notice in your browser&apos;s local storage so you do not have to
              pick your school on every visit. School office staff receive a
              single session cookie strictly to stay signed into the admin
              dashboard.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Minimal claim information
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              When a school enables online claims for an item, we ask only for
              what the front office needs to verify pickup:
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-base leading-relaxed text-[var(--ink-secondary)]">
              <li>First name and last initial</li>
              <li>One verification contact: student ID number or parent email</li>
              <li>
                An optional note, or proof-of-ownership details for high-value
                items
              </li>
            </ul>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Claim details are visible only to signed-in front office staff at
              that school. They are never shown in the public directory.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Automatic deletion after pickup
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Once front office staff confirm an item has been picked up, the
              claimant&apos;s contact information is redacted and erased from
              the active claim record. Only the non-identifying completion log
              remains for school office bookkeeping.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Photo safety guidelines
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              School staff are asked to keep student faces, full ID numbers,
              addresses, and phone numbers out of item photos. High-value items
              such as electronics, AirPods, keys, and wallets have their public
              photos blurred and distinctive marks hidden so only the rightful
              owner can identify them during pickup.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Contact
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Questions about a listed item or claim should be directed to your
              school&apos;s front office. For general questions about this
              community project built with Tech Innovators of America, visit the{' '}
              <Link
                href="/?request-school=1"
                className="text-[var(--accent)] underline underline-offset-4 hover:text-[var(--accent-hover)]"
              >
                request your school
              </Link>{' '}
              form or speak with your school office.
            </p>
          </section>

          <div className="border-t border-[var(--border-hairline)] pt-6">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--accent)] underline underline-offset-4 hover:text-[var(--accent-hover)]"
            >
              Back to directory
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
      <StorageNotice />
    </div>
  );
}
