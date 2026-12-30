'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { FadeContent } from '@/components/motion/FadeContent';
import { SpotlightCard } from '@/components/motion/SpotlightCard';
import { BrandMark } from '@/components/shared/SiteHeader';
import type { School } from '@/types/domain';

const FALLBACK_SCHOOLS = [
  { id: 'fallon-middle', name: 'Fallon Middle School' },
  { id: 'wells-middle', name: 'Wells Middle School' },
  { id: 'emerald-high', name: 'Emerald High School' },
  { id: 'dublin-high', name: 'Dublin High School' },
  { id: 'cottonwood-creek', name: 'Cottonwood Creek K-8' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [schools, setSchools] = useState<{ id: string; name: string }[]>(FALLBACK_SCHOOLS);
  const [selectedSchoolId, setSelectedSchoolId] = useState('fallon-middle');
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/schools')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.schools) || data.schools.length === 0) return;
        const mapped = (data.schools as School[]).map((s) => ({ id: s.id, name: s.name }));
        setSchools(mapped);
        if (!mapped.some((s) => s.id === 'fallon-middle')) {
          setSelectedSchoolId(mapped[0].id);
        }
      })
      .catch(() => {
        // Keep fallback school list silently
      });
    return () => {
      active = false;
    };
  }, []);

  const emailInvalid =
    (touched.email || submitted) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordInvalid = (touched.password || submitted) && password.length < 1;

  const selectedSchoolName =
    schools.find((s) => s.id === selectedSchoolId)?.name ?? 'Fallon Middle School';

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 1) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Incorrect email or password.');
        return;
      }
      router.replace('/admin');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(schoolId: string) {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Demo sign-in is unavailable right now.');
        return;
      }
      router.replace('/admin');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setDemoLoading(false);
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
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Student feed</span>
        </Link>
      </header>

      <main className="flex-1 flex items-start justify-center px-5 pt-4 pb-16 sm:pt-10">
        <FadeContent durationMs={380} className="w-full max-w-[440px] space-y-5">
          <div className="card-elevated rounded-xl p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Office staff sign in
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Manage found items, claims, and hallway posters for your school.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} noValidate suppressHydrationWarning className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[var(--ink-primary)]"
                >
                  School email
                </label>
                <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                  Use your school office email address.
                </p>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  data-invalid={emailInvalid ? 'true' : undefined}
                  placeholder="office@fallon.dublinusd.demo"
                  suppressHydrationWarning
                  className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
                />
                {emailInvalid && (
                  <p className="field-error-text">Enter a valid email address.</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[13px] text-[var(--accent)] hover:text-[var(--accent-hover)] font-normal"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                    data-invalid={passwordInvalid ? 'true' : undefined}
                    suppressHydrationWarning
                    className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] pl-3.5 pr-12 text-sm text-[var(--ink-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 top-0 flex h-[44px] w-[44px] items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {passwordInvalid && (
                  <p className="field-error-text">Enter your password.</p>
                )}
              </div>

              <label className="flex min-h-[44px] items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-[#1B6B4A] rounded cursor-pointer"
                />
                <span className="text-sm text-[var(--ink-secondary)]">
                  Keep me signed in on this office computer
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || demoLoading}
                suppressHydrationWarning
                className="w-full min-h-[44px] rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
              New school?{' '}
              <Link
                href="/signup"
                className="font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
              >
                Request school access
              </Link>
            </p>
          </div>

          {/* Clearly separated one-click demo block */}
          <SpotlightCard className="rounded-xl border hairline-border bg-[var(--bg-muted)]">
            <section
              aria-labelledby="demo-access-heading"
              className="relative z-20 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2
                  id="demo-access-heading"
                  className="text-sm font-semibold text-[var(--ink-primary)]"
                >
                  Try the demo
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  Explore the office dashboard with sample items and student claims. No password required.
                </p>
              </div>

              <button
                type="button"
                disabled={demoLoading || submitting}
                suppressHydrationWarning
                onClick={() => void handleDemoLogin('fallon-middle')}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--accent)]/25 bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                <span>
                  {demoLoading
                    ? 'Opening demo…'
                    : 'Demo Office Login — Fallon Middle School'}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <div className="pt-1 border-t hairline-border">
                <label
                  htmlFor="demo-school-select"
                  className="block text-[13px] text-[var(--ink-secondary)] mb-1.5"
                >
                  Or open another Dublin school
                </label>
                <div className="flex gap-2">
                  <select
                    id="demo-school-select"
                    value={selectedSchoolId}
                    suppressHydrationWarning
                    onChange={(e) => setSelectedSchoolId(e.target.value)}
                    className="field-input flex-1 min-w-0 min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
                  >
                    {schools.map((school) => (
                      <option key={school.id} value={school.id}>
                        {school.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={demoLoading || submitting}
                    suppressHydrationWarning
                    onClick={() => void handleDemoLogin(selectedSchoolId)}
                    aria-label={`Open demo for ${selectedSchoolName}`}
                    className="min-h-[44px] shrink-0 rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-ground)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  >
                    Open
                  </button>
                </div>
              </div>
            </section>
          </SpotlightCard>
        </FadeContent>
      </main>
    </div>
  );
}
