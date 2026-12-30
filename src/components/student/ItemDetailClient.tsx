'use client';

import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useId, useState } from 'react';
import { CheckmarkDraw } from '@/components/motion/CheckmarkDraw';
import { FadeContent } from '@/components/motion/FadeContent';
import { fireCampusConfetti } from '@/components/motion/confetti';
import {
  ITEM_CATEGORY_LABELS,
  type ClaimContactType,
  type PublicLostItem,
  type School,
} from '@/types/domain';
import { formatShortDate } from './dateUtils';
import { ItemModeBadge } from './ItemCard';

interface ItemDetailClientProps {
  itemId: string;
}

interface ClaimConfirmation {
  id: string;
  confirmationCode: string;
  status: string;
  createdAt: string;
}

interface ClaimFormErrors {
  firstName?: string;
  lastInitial?: string;
  contactValue?: string;
  proofOfOwnership?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ItemDetailClient({ itemId }: ItemDetailClientProps) {
  const firstNameId = useId();
  const lastInitialId = useId();
  const contactValueId = useId();
  const proofId = useId();
  const noteId = useId();

  const [item, setItem] = useState<PublicLostItem | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  // Claim form state
  const [firstName, setFirstName] = useState('');
  const [lastInitial, setLastInitial] = useState('');
  const [contactType, setContactType] =
    useState<ClaimContactType>('student_id');
  const [contactValue, setContactValue] = useState('');
  const [proofOfOwnership, setProofOfOwnership] = useState('');
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ClaimConfirmation | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetch(`/api/items/${encodeURIComponent(itemId)}`),
      fetch('/api/schools'),
    ])
      .then(async ([itemRes, schoolsRes]) => {
        if (cancelled) return;
        if (itemRes.status === 404) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        if (!itemRes.ok) {
          throw new Error('Could not load this item right now.');
        }

        const itemData = (await itemRes.json()) as { item?: PublicLostItem };
        if (cancelled) return;
        if (!itemData.item) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setItem(itemData.item);

        if (schoolsRes.ok) {
          const schoolsData = (await schoolsRes.json()) as {
            schools?: School[];
          };
          if (cancelled) return;
          const matched = schoolsData.schools?.find(
            (s) => s.id === itemData.item?.schoolId
          );
          setSchool(matched ?? null);
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load this item. Please try again.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [itemId, retryToken]);

  const retryLoadItem = () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setRetryToken((t) => t + 1);
  };

  const validate = (): ClaimFormErrors => {
    const errors: ClaimFormErrors = {};
    if (firstName.trim().length < 2) {
      errors.firstName = 'Enter your first name.';
    }
    if (!/^[A-Za-z]$/.test(lastInitial.trim())) {
      errors.lastInitial = 'Enter a single letter for your last initial.';
    }
    if (contactType === 'student_id') {
      if (contactValue.trim().length < 3) {
        errors.contactValue = 'Enter your student ID number.';
      }
    } else if (!EMAIL_RE.test(contactValue.trim())) {
      errors.contactValue = 'Enter a valid parent email address.';
    }
    if (item?.highValue && proofOfOwnership.trim().length < 5) {
      errors.proofOfOwnership =
        'Describe a unique detail so the office can verify this item is yours.';
    }
    return errors;
  };

  const allErrors = validate();
  const showErr = (field: keyof ClaimFormErrors) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;

    setSubmitted(true);
    setSubmitError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        itemId: item.id,
        firstName: firstName.trim(),
        lastInitial: lastInitial.trim().toUpperCase(),
        contactType,
        contactValue: contactValue.trim(),
        note: note.trim() || undefined,
        proofOfOwnership: item.highValue ? proofOfOwnership.trim() : undefined,
      };

      const res = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || 'Could not submit your claim.');
      }

      const data = (await res.json()) as { claim: ClaimConfirmation };
      setConfirmation(data.claim);
      fireCampusConfetti();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not submit your claim. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 py-8 sm:px-6 sm:py-10">
        <div className="skeleton-shimmer h-5 w-40 rounded" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="skeleton-shimmer aspect-[4/3] w-full rounded-xl" />
          <div className="space-y-4">
            <div className="skeleton-shimmer h-6 w-28 rounded" />
            <div className="skeleton-shimmer h-10 w-3/4 rounded" />
            <div className="skeleton-shimmer h-20 w-full rounded" />
            <div className="skeleton-shimmer h-28 w-full rounded-xl" />
          </div>
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 py-12 sm:px-6">
        <div className="card-elevated mx-auto max-w-lg rounded-xl p-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Item not found
          </h1>
          <p className="mt-3 text-base text-[var(--ink-secondary)]">
            This item may have been removed or already returned to its owner.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Back to directory
          </Link>
        </div>
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 py-12 sm:px-6">
        <div
          role="alert"
          className="card-elevated mx-auto max-w-lg rounded-xl border-[var(--danger)]/25 p-8"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]"
              aria-hidden="true"
            />
            <div>
              <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
                Could not load item
              </h1>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {error || 'Please try again in a moment.'}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={retryLoadItem}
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
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isBlurred = item.photoBlurred || item.highValue;
  const officeLocation = school?.officeLocation || 'the school main office';
  const officeHours = school?.officeHours || 'posted office hours';

  return (
    <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg pr-3 text-sm font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to lost &amp; found
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
        {/* Left: Item photo */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-muted)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.photoUrl}
            alt={isBlurred ? 'Blurred photo of high-value item' : item.title}
            className={
              isBlurred
                ? 'h-full w-full scale-110 object-cover blur-xl'
                : 'item-photo-img h-full w-full object-cover'
            }
          />
          {isBlurred && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0F1114]/35 p-6">
              <div className="max-w-xs rounded-xl bg-[#0F1114]/84 px-5 py-4 text-center text-white backdrop-blur-sm">
                <Lock
                  className="mx-auto h-5 w-5 text-white"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm leading-relaxed">
                  Photo blurred to protect the owner. Verify details when
                  picking up.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Details + Pickup / Claim */}
        <div className="space-y-6">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-semibold text-[var(--ink-secondary)]">
                {ITEM_CATEGORY_LABELS[item.category]}
              </span>
              <ItemModeBadge mode={item.mode} highValue={item.highValue} />
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
              {item.title}
            </h1>

            {item.description && (
              <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
                {item.description}
              </p>
            )}
          </header>

          {/* Key facts & Pickup office card */}
          <section
            aria-label="Pickup details"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
          >
            <dl className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-semibold text-[var(--ink-primary)]">
                    Found at
                  </dt>
                  <dd className="text-[var(--ink-secondary)]">
                    {item.foundLocation}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-semibold text-[var(--ink-primary)]">
                    Turned in
                  </dt>
                  <dd className="text-[var(--ink-secondary)] tabular-nums">
                    {formatShortDate(item.foundDate)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-semibold text-[var(--ink-primary)]">
                    Pickup office{school ? ` — ${school.name}` : ''}
                  </dt>
                  <dd className="text-[var(--ink-secondary)]">
                    {officeLocation} · {officeHours}
                  </dd>
                </div>
              </div>
            </dl>

            <p className="mt-4 border-t border-[var(--border-hairline)] pt-3 text-sm text-[var(--ink-secondary)]">
              Items are held on a first-verified basis.
            </p>
          </section>

          {/* High-value privacy callout */}
          {item.highValue && item.status === 'active' && (
            <div className="flex items-start gap-3 rounded-xl bg-[var(--warn-soft)] p-4 text-sm leading-relaxed text-[var(--warn)]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                Unique markings are hidden from public view so only the real
                owner can identify this item.
              </p>
            </div>
          )}

          {/* Status / Pickup / Claim flow */}
          {item.status === 'returned' ? (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-muted)] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                    Already returned
                  </h2>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    This item has already been returned to its owner.
                  </p>
                </div>
              </div>
            </section>
          ) : item.status === 'archived' ? (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-muted)] p-5">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                No longer listed
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                This item has been archived. Please ask at {officeLocation} if
                you think it might be yours.
              </p>
            </section>
          ) : item.mode === 'info_only' ? (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                Pick up at the office
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                No online claim needed — visit {officeLocation} during{' '}
                {officeHours}.
              </p>
            </section>
          ) : confirmation ? (
            /* Peak-End confirmation state */
            <FadeContent durationMs={380}>
              <section
                aria-live="polite"
                className="rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-6"
              >
                <div className="flex items-start gap-3">
                  <CheckmarkDraw className="mt-0.5 h-7 w-7 shrink-0 text-[var(--accent-text)]" />
                  <div className="min-w-0 flex-1 space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                        Claim request sent
                      </h2>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        Show this code when you visit {officeLocation} during{' '}
                        {officeHours}.
                      </p>
                    </div>

                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
                      <p className="text-sm text-[var(--ink-secondary)]">
                        Confirmation code
                      </p>
                      <p className="mt-0.5 text-3xl font-semibold tracking-wider text-[var(--ink-primary)] tabular-nums">
                        {confirmation.confirmationCode}
                      </p>
                    </div>

                    <p className="text-sm text-[var(--ink-secondary)]">
                      Your contact info is only visible to the school office and
                      is deleted once picked up.
                    </p>

                    <Link
                      href="/"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-hover)] active:scale-[0.99]"
                    >
                      Back to directory
                    </Link>
                  </div>
                </div>
              </section>
            </FadeContent>
          ) : (
            /* Zero-account claim form */
            <section className="card-elevated rounded-xl p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Claim this item
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                No account needed. The office will review your request and set
                the item aside if it matches.
              </p>

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-5 space-y-4"
              >
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
                  >
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={firstNameId}
                      className="block text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      First name
                    </label>
                    <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                      Required
                    </p>
                    <input
                      id={firstNameId}
                      type="text"
                      required
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      onBlur={() =>
                        setTouched((t) => ({ ...t, firstName: true }))
                      }
                      data-invalid={Boolean(showErr('firstName'))}
                      className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                    />
                    {showErr('firstName') && (
                      <p className="field-error-text">{showErr('firstName')}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={lastInitialId}
                      className="block text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      Last initial
                    </label>
                    <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                      One letter
                    </p>
                    <input
                      id={lastInitialId}
                      type="text"
                      required
                      maxLength={1}
                      value={lastInitial}
                      onChange={(e) =>
                        setLastInitial(e.target.value.slice(0, 1))
                      }
                      onBlur={() =>
                        setTouched((t) => ({ ...t, lastInitial: true }))
                      }
                      data-invalid={Boolean(showErr('lastInitial'))}
                      className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base uppercase text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                    />
                    {showErr('lastInitial') && (
                      <p className="field-error-text">
                        {showErr('lastInitial')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Contact Type Segmented Toggle */}
                <div>
                  <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                    How should the office verify you?
                  </span>
                  <div
                    role="group"
                    aria-label="Verification contact type"
                    className="mt-2 grid grid-cols-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-muted)] p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={contactType === 'student_id'}
                      onClick={() => {
                        setContactType('student_id');
                        setContactValue('');
                        setTouched((t) => ({ ...t, contactValue: false }));
                      }}
                      className={`min-h-[44px] rounded-md px-3 text-sm font-semibold transition-colors ${
                        contactType === 'student_id'
                          ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      Student ID
                    </button>
                    <button
                      type="button"
                      aria-pressed={contactType === 'parent_email'}
                      onClick={() => {
                        setContactType('parent_email');
                        setContactValue('');
                        setTouched((t) => ({ ...t, contactValue: false }));
                      }}
                      className={`min-h-[44px] rounded-md px-3 text-sm font-semibold transition-colors ${
                        contactType === 'parent_email'
                          ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      Parent Email
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={contactValueId}
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    {contactType === 'student_id'
                      ? 'Student ID number'
                      : 'Parent or guardian email'}
                  </label>
                  <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                    {contactType === 'student_id'
                      ? 'Example: 482910'
                      : 'Example: parent@example.com'}
                  </p>
                  <input
                    id={contactValueId}
                    type={contactType === 'student_id' ? 'text' : 'email'}
                    inputMode={
                      contactType === 'student_id' ? 'numeric' : 'email'
                    }
                    required
                    value={contactValue}
                    onChange={(e) => setContactValue(e.target.value)}
                    onBlur={() =>
                      setTouched((t) => ({ ...t, contactValue: true }))
                    }
                    data-invalid={Boolean(showErr('contactValue'))}
                    className="field-input mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                  />
                  {showErr('contactValue') && (
                    <p className="field-error-text">
                      {showErr('contactValue')}
                    </p>
                  )}
                </div>

                {item.highValue && (
                  <div>
                    <label
                      htmlFor={proofId}
                      className="block text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      Prove it&apos;s yours
                    </label>
                    <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                      Describe a unique mark, sticker, engraving, or bring the
                      matching AirPod/case to pair at the office.
                    </p>
                    <textarea
                      id={proofId}
                      required
                      rows={3}
                      value={proofOfOwnership}
                      onChange={(e) => setProofOfOwnership(e.target.value)}
                      onBlur={() =>
                        setTouched((t) => ({ ...t, proofOfOwnership: true }))
                      }
                      data-invalid={Boolean(showErr('proofOfOwnership'))}
                      className="field-input mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                    />
                    {showErr('proofOfOwnership') && (
                      <p className="field-error-text">
                        {showErr('proofOfOwnership')}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor={noteId}
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    Optional note
                  </label>
                  <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                    Anything helpful about when or where you lost it
                  </p>
                  <textarea
                    id={noteId}
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--ink-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Your contact info is only visible to the school office and is
                  deleted once picked up.
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-base font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {submitting ? 'Sending request…' : 'Submit claim request'}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
