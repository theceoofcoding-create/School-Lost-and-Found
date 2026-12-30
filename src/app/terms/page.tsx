import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/shared/SiteFooter';
import { SiteHeader } from '@/components/shared/SiteHeader';
import { StorageNotice } from '@/components/shared/StorageNotice';

export const metadata: Metadata = {
  title: 'Terms of Use — School Lost & Found',
  description:
    'Community guidelines, pickup policies, and demo notice for School Lost & Found.',
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-ground)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="mx-auto max-w-[68ch] space-y-8">
          <header className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Terms of Use
            </h1>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Plain-English guidelines for students, families, and school front
              office staff using this free community utility.
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Free non-profit community purpose
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              School Lost &amp; Found is a free community utility built with
              Tech Innovators of America to help students reunite with lost
              belongings quickly and respectfully. There are no ads, student
              subscriptions, or resale features.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              First-verified pickup policy
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Submitting an online claim request does not transfer ownership or
              guarantee a hold. All items are released by school front office
              staff on a first-verified basis during posted office hours. If an
              item is listed as &ldquo;Office Pickup,&rdquo; visit the office
              directly — no online claim is needed.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              High-value verification rules
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              For high-value items such as electronics, earbuds, keys, or
              wallets, the office may require extra proof before releasing the
              item — for example, describing hidden markings or stickers,
              unlocking a device, or pairing a matching AirPod case in person.
              False or misleading claim submissions may be declined.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Unclaimed items
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Each school sets its own holding period (typically 30 to 60 days)
              before archiving older unclaimed items according to district
              policy.
            </p>
          </section>

          <section className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Demo notice
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              This instance is a pilot demonstration featuring sample school
              entries and mock lost-item records. Please do not enter real
              sensitive personal information while exploring the demo.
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
