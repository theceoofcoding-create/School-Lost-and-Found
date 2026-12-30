'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import type { ItemMode, School } from '@/types/domain';
import { useAdmin } from '@/components/admin/AdminContext';
import { QrPosterCard } from '@/components/admin/QrPosterCard';

function OfficeSettingsForm({
  school,
  onSavedSchool,
}: {
  school: School;
  onSavedSchool: (updated: School) => void;
}) {
  const [officeLocation, setOfficeLocation] = useState(school.officeLocation);
  const [officeHours, setOfficeHours] = useState(school.officeHours);
  const [autoArchiveDays, setAutoArchiveDays] = useState(String(school.autoArchiveDays));
  const [defaultPickupMode, setDefaultPickupMode] = useState<ItemMode>(
    school.defaultPickupMode ?? 'claimable'
  );
  const [contactEmail, setContactEmail] = useState(school.contactEmail);

  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedDays = Number(autoArchiveDays);
  const daysInvalid =
    submitted && (!Number.isFinite(parsedDays) || parsedDays < 7 || parsedDays > 365);
  const emailInvalid =
    submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim());
  const locationInvalid = submitted && officeLocation.trim().length < 2;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setSaved(false);
    setError(null);

    if (
      officeLocation.trim().length < 2 ||
      !Number.isFinite(parsedDays) ||
      parsedDays < 7 ||
      parsedDays > 365 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
    ) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/schools/${encodeURIComponent(school.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officeLocation: officeLocation.trim(),
          officeHours: officeHours.trim(),
          autoArchiveDays: Math.round(parsedDays),
          defaultPickupMode,
          contactEmail: contactEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save office settings.');
        return;
      }
      onSavedSchool(data.school as School);
      setSaved(true);
    } catch {
      setError('Network error while saving settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="no-print card-elevated rounded-xl p-5 sm:p-6 space-y-5 w-full">
      <div>
        <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
          Office information
        </h2>
        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
          Shown to students on claim confirmations and your printable poster.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {saved && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[var(--accent-text)]/25 bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent-text)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Office settings saved.</span>
        </div>
      )}

      <form onSubmit={handleSave} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="settings-location"
            className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
          >
            Office location
          </label>
          <input
            id="settings-location"
            type="text"
            required
            value={officeLocation}
            onChange={(e) => {
              setOfficeLocation(e.target.value);
              setSaved(false);
            }}
            data-invalid={locationInvalid ? 'true' : undefined}
            placeholder="Main Office — Room A1"
            className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
          />
          {locationInvalid && (
            <p className="field-error-text">Enter where students should pick up items.</p>
          )}
        </div>

        <div>
          <label
            htmlFor="settings-hours"
            className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
          >
            Office hours
          </label>
          <input
            id="settings-hours"
            type="text"
            value={officeHours}
            onChange={(e) => {
              setOfficeHours(e.target.value);
              setSaved(false);
            }}
            placeholder="Mon–Fri, 7:45 AM – 3:45 PM"
            className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-archive-days"
              className="block text-sm font-semibold text-[var(--ink-primary)]"
            >
              Auto-archive after (days)
            </label>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
              Between 7 and 365 days.
            </p>
            <input
              id="settings-archive-days"
              type="number"
              min={7}
              max={365}
              value={autoArchiveDays}
              onChange={(e) => {
                setAutoArchiveDays(e.target.value);
                setSaved(false);
              }}
              data-invalid={daysInvalid ? 'true' : undefined}
              className="field-input tabular-nums w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
            />
            {daysInvalid && (
              <p className="field-error-text">Enter a number between 7 and 365.</p>
            )}
          </div>

          <div>
            <label
              htmlFor="settings-email"
              className="block text-sm font-semibold text-[var(--ink-primary)]"
            >
              Contact email
            </label>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
              Used for parent questions.
            </p>
            <input
              id="settings-email"
              type="email"
              value={contactEmail}
              onChange={(e) => {
                setContactEmail(e.target.value);
                setSaved(false);
              }}
              data-invalid={emailInvalid ? 'true' : undefined}
              placeholder="office@school.edu"
              className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
            />
            {emailInvalid && (
              <p className="field-error-text">Enter a valid email address.</p>
            )}
          </div>
        </div>

        <div>
          <span className="block text-sm font-semibold text-[var(--ink-primary)]">
            Default pickup mode
          </span>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-2">
            Pre-selected when staff post a new item. Students follow your office&apos;s mode automatically.
          </p>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--bg-muted)] p-1 max-w-sm">
            <button
              type="button"
              aria-pressed={defaultPickupMode === 'claimable'}
              onClick={() => {
                setDefaultPickupMode('claimable');
                setSaved(false);
              }}
              className={`min-h-[42px] rounded-md text-sm transition-colors cursor-pointer ${
                defaultPickupMode === 'claimable'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Allow Claim
            </button>
            <button
              type="button"
              aria-pressed={defaultPickupMode === 'info_only'}
              onClick={() => {
                setDefaultPickupMode('info_only');
                setSaved(false);
              }}
              className={`min-h-[42px] rounded-md text-sm transition-colors cursor-pointer ${
                defaultPickupMode === 'info_only'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Info Only
            </button>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function AdminSettingsPage() {
  const { school, setSchool } = useAdmin();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="no-print">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Office hours, pickup mode, retention policy, exports, and your printable hallway QR poster.
        </p>
      </header>

      {school ? (
        <OfficeSettingsForm key={school.id} school={school} onSavedSchool={setSchool} />
      ) : (
        <div className="no-print h-80 w-full rounded-xl skeleton-shimmer" aria-hidden="true" />
      )}

      {/* Export school data */}
      <section className="no-print card-elevated rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            Export school data
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Download your school&apos;s items and claims records anytime.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <a
            href="/api/admin/export?format=json"
            download
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <Download className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span>Download JSON</span>
          </a>
          <a
            href="/api/admin/export?format=csv"
            download
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <Download className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span>Download CSV</span>
          </a>
        </div>
      </section>

      {/* Printable hallway QR poster */}
      {school && (
        <section className="pt-4 border-t hairline-border print:!border-0 print:!pt-0 w-full">
          <QrPosterCard school={school} />
        </section>
      )}
    </div>
  );
}
