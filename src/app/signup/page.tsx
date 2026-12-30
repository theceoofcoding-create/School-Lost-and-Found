'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { FadeContent } from '@/components/motion/FadeContent';
import { BrandMark } from '@/components/shared/SiteHeader';

export default function SignupPage() {
  const router = useRouter();
  const [schoolName, setSchoolName] = useState('');
  const [district, setDistrict] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showErr = (field: string) => Boolean(touched[field] || submitted);

  const schoolNameInvalid = showErr('schoolName') && schoolName.trim().length < 2;
  const districtInvalid = showErr('district') && district.trim().length < 2;
  const contactNameInvalid = showErr('contactName') && contactName.trim().length < 2;
  const emailInvalid =
    showErr('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordInvalid = showErr('password') && password.length < 8;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);

    const hasError =
      schoolName.trim().length < 2 ||
      district.trim().length < 2 ||
      contactName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 8;

    if (hasError) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName: schoolName.trim(),
          district: district.trim(),
          contactName: contactName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create your staff account.');
        return;
      }
      router.replace('/admin');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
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

      <main className="flex-1 flex items-start justify-center px-5 pt-4 pb-16 sm:pt-8">
        <FadeContent durationMs={380} className="card-elevated w-full max-w-[460px] rounded-xl p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Request school access
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Set up a front-office account to start posting found items.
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
                htmlFor="signup-school"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                School name
              </label>
              <input
                id="signup-school"
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, schoolName: true }))}
                data-invalid={schoolNameInvalid ? 'true' : undefined}
                placeholder="Murray Elementary School"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
              {schoolNameInvalid && (
                <p className="field-error-text">Enter your school name.</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-district"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                School district
              </label>
              <input
                id="signup-district"
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, district: true }))}
                data-invalid={districtInvalid ? 'true' : undefined}
                placeholder="Dublin Unified School District"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
              {districtInvalid && (
                <p className="field-error-text">Enter your school district.</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-name"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Your name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, contactName: true }))}
                data-invalid={contactNameInvalid ? 'true' : undefined}
                placeholder="Jordan Rivera"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
              {contactNameInvalid && (
                <p className="field-error-text">Enter your full name.</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                School email
              </label>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                Use an official school or district email address.
              </p>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                data-invalid={emailInvalid ? 'true' : undefined}
                placeholder="office@school.edu"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
              {emailInvalid && (
                <p className="field-error-text">Enter a valid email address.</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Password
              </label>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                At least 8 characters.
              </p>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                data-invalid={passwordInvalid ? 'true' : undefined}
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
              />
              {passwordInvalid && (
                <p className="field-error-text">
                  Password must be at least 8 characters.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              suppressHydrationWarning
              className="w-full min-h-[44px] rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Creating account…' : 'Create staff account'}
            </button>

            <p className="text-[13px] text-center text-[var(--ink-secondary)] leading-relaxed pt-1">
              By creating an account, you agree to the{' '}
              <Link
                href="/terms"
                className="underline underline-offset-2 text-[var(--ink-primary)] hover:text-[var(--accent)]"
              >
                Terms of Use
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                className="underline underline-offset-2 text-[var(--ink-primary)] hover:text-[var(--accent)]"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
            Already have access?{' '}
            <Link
              href="/login"
              className="font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
            >
              Sign in
            </Link>
          </p>
        </FadeContent>
      </main>
    </div>
  );
}
