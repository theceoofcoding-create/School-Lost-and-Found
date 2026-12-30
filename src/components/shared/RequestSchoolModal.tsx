'use client';

import { CheckCircle2, X } from 'lucide-react';
import { FormEvent, useEffect, useId, useRef, useState } from 'react';

interface RequestSchoolModalProps {
  open: boolean;
  onClose: () => void;
}

interface FieldErrors {
  schoolName?: string;
  district?: string;
  contactName?: string;
  email?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RequestSchoolModal({ open, onClose }: RequestSchoolModalProps) {
  const titleId = useId();
  const schoolNameId = useId();
  const districtId = useId();
  const contactNameId = useId();
  const emailId = useId();
  const firstInputRef = useRef<HTMLInputElement>(null);

  const [schoolName, setSchoolName] = useState('');
  const [district, setDistrict] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [successName, setSuccessName] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const timer = window.setTimeout(() => {
      firstInputRef.current?.focus();
    }, 30);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (schoolName.trim().length < 2) {
      errors.schoolName = 'Enter the full school name.';
    }
    if (district.trim().length < 2) {
      errors.district = 'Enter the school district.';
    }
    if (contactName.trim().length < 2) {
      errors.contactName = 'Enter your name.';
    }
    if (!EMAIL_RE.test(email.trim())) {
      errors.email = 'Enter a valid school email address.';
    }
    return errors;
  };

  const allErrors = validate();
  const showErr = (field: keyof FieldErrors) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  const resetAndClose = () => {
    setSchoolName('');
    setDistrict('');
    setContactName('');
    setEmail('');
    setTouched({});
    setSubmitted(false);
    setServerError('');
    setSuccessName(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError('');

    const errors = validate();
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/schools/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName: schoolName.trim(),
          district: district.trim(),
          contactName: contactName.trim(),
          email: email.trim(),
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || 'Could not send your request.');
      }

      setSuccessName(schoolName.trim());
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Could not send your request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161A1D]/45 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="card-elevated relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl p-6 sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]"
          >
            {successName ? 'Request received' : 'Request your school'}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close dialog"
            className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {successName ? (
          <div className="mt-4">
            <div className="rounded-xl bg-[var(--accent-soft)] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <div className="space-y-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                  <p className="font-semibold">
                    We&apos;ve logged your request for {successName}.
                  </p>
                  <p className="text-[var(--ink-secondary)]">
                    Tech Innovators of America sets up new school lost &amp;
                    found directories for free. We&apos;ll reach out to verify
                    your front office details.
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={resetAndClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              Tell us which school you&apos;d like added. Free for middle and
              high schools.
            </p>

            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
              >
                {serverError}
              </div>
            )}

            <div>
              <label
                htmlFor={schoolNameId}
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                School name
              </label>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Example: Amador Valley High School
              </p>
              <input
                ref={firstInputRef}
                id={schoolNameId}
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, schoolName: true }))}
                data-invalid={Boolean(showErr('schoolName'))}
                className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
              {showErr('schoolName') && (
                <p className="field-error-text">{showErr('schoolName')}</p>
              )}
            </div>

            <div>
              <label
                htmlFor={districtId}
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                School district
              </label>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Example: Dublin Unified or Pleasanton Unified
              </p>
              <input
                id={districtId}
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, district: true }))}
                data-invalid={Boolean(showErr('district'))}
                className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
              {showErr('district') && (
                <p className="field-error-text">{showErr('district')}</p>
              )}
            </div>

            <div>
              <label
                htmlFor={contactNameId}
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Your name
              </label>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Staff member, parent, or student contact
              </p>
              <input
                id={contactNameId}
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, contactName: true }))}
                data-invalid={Boolean(showErr('contactName'))}
                className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
              {showErr('contactName') && (
                <p className="field-error-text">{showErr('contactName')}</p>
              )}
            </div>

            <div>
              <label
                htmlFor={emailId}
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Email address
              </label>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Used only to follow up about adding your school
              </p>
              <input
                id={emailId}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                data-invalid={Boolean(showErr('email'))}
                className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
              {showErr('email') && (
                <p className="field-error-text">{showErr('email')}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-normal text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
