'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CheckmarkDraw } from '@/components/motion/CheckmarkDraw';
import { FadeContent } from '@/components/motion/FadeContent';
import { BrandMark } from '@/components/shared/SiteHeader';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const emailInvalid =
    (touched || submitted) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function sendResetRequest() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not process your request right now.');
        return;
      }
      setSentMessage(
        data.message ||
          'If an office account matches that email, a password reset link is on the way.'
      );
      setCooldown(30);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    await sendResetRequest();
  }

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-5 py-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--ink-primary)] hover:opacity-85 transition-opacity"
        >
          <BrandMark />
          <span className="text-[15px] font-semibold tracking-tight">
            School Lost &amp; Found
          </span>
        </Link>

        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </header>

      <main className="flex-1 flex items-start justify-center px-5 pt-4 pb-16 sm:pt-12">
        <FadeContent durationMs={380} className="card-elevated w-full max-w-[440px] rounded-xl p-6 sm:p-8">
          {sentMessage ? (
            <div className="space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)]">
                <CheckmarkDraw className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                Check your inbox
              </h1>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                {sentMessage}
              </p>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                Sent to <span className="font-semibold text-[var(--ink-primary)]">{email.trim()}</span>.
                In this demo environment, no external email is sent.
              </p>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  disabled={cooldown > 0 || submitting}
                  onClick={() => void sendResetRequest()}
                  className="w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed tabular-nums"
                >
                  {submitting
                    ? 'Sending…'
                    : cooldown > 0
                      ? `Resend link in ${cooldown}s`
                      : 'Resend reset link'}
                </button>
                <Link
                  href="/login"
                  className="flex w-full min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Return to sign in
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                Reset password
              </h1>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Enter your office email and we will send a link to choose a new password.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate suppressHydrationWarning className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    School email
                  </label>
                  <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                    The email address you use for the staff dashboard.
                  </p>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setTouched(true)}
                    data-invalid={emailInvalid ? 'true' : undefined}
                    placeholder="office@fallon.dublinusd.demo"
                    suppressHydrationWarning
                    className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
                  />
                  {emailInvalid && (
                    <p className="field-error-text">Enter a valid email address.</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  suppressHydrationWarning
                  className="w-full min-h-[44px] rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Sending…' : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </FadeContent>
      </main>
    </div>
  );
}
