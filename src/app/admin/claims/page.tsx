'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Check, ClipboardList, ShieldCheck, X } from 'lucide-react';
import type { ClaimRequest, ClaimStatus } from '@/types/domain';
import { useAdmin } from '@/components/admin/AdminContext';
import { formatShortDate } from '@/components/admin/imageUtils';
import { FadeContent } from '@/components/motion/FadeContent';
import { fireCampusConfetti } from '@/components/motion/confetti';

const CLAIM_TABS: { key: ClaimStatus; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Set Aside' },
  { key: 'completed', label: 'Completed' },
  { key: 'declined', label: 'Declined' },
];

export default function AdminClaimsPage() {
  const { refreshPendingClaims } = useAdmin();
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ClaimStatus>('pending');
  const [notice, setNotice] = useState<{ tone: 'accent' | 'danger'; text: string } | null>(null);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [exitingIds, setExitingIds] = useState<Record<string, boolean>>({});
  const [bumpedTab, setBumpedTab] = useState<ClaimStatus | null>(null);
  const bumpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current);
    };
  }, []);

  const triggerTabBump = (tab: ClaimStatus) => {
    setBumpedTab(tab);
    if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current);
    bumpTimerRef.current = window.setTimeout(() => setBumpedTab(null), 420);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/claims', { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('Could not load claims');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setClaims(Array.isArray(data.claims) ? (data.claims as ClaimRequest[]) : []);
      })
      .catch(() => {
        if (!active) return;
        setNotice({ tone: 'danger', text: 'Could not load claims right now. Please refresh.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    return {
      pending: claims.filter((c) => c.status === 'pending').length,
      approved: claims.filter((c) => c.status === 'approved').length,
      completed: claims.filter((c) => c.status === 'completed').length,
      declined: claims.filter((c) => c.status === 'declined').length,
    };
  }, [claims]);

  const visibleClaims = useMemo(
    () => claims.filter((claim) => claim.status === activeTab),
    [claims, activeTab]
  );

  async function updateClaimStatus(
    claim: ClaimRequest,
    nextStatus: ClaimStatus,
    originEl?: HTMLElement | null
  ) {
    setNotice(null);
    setBusyIds((prev) => ({ ...prev, [claim.id]: true }));
    if (nextStatus === 'completed') {
      fireCampusConfetti(originEl);
    }
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claim.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.error || 'Could not update claim.' });
        return;
      }
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        setExitingIds((prev) => ({ ...prev, [claim.id]: true }));
        await new Promise((resolve) => window.setTimeout(resolve, 300));
      }
      const updated = data.claim as ClaimRequest;
      setClaims((prev) =>
        prev.map((entry) =>
          entry.id === claim.id
            ? {
                ...entry,
                ...updated,
                itemTitle: updated.itemTitle ?? entry.itemTitle,
                itemPhotoUrl: updated.itemPhotoUrl ?? entry.itemPhotoUrl,
                itemHighValue: updated.itemHighValue ?? entry.itemHighValue,
              }
            : entry
        )
      );
      setExitingIds((prev) => {
        if (!prev[claim.id]) return prev;
        const copy = { ...prev };
        delete copy[claim.id];
        return copy;
      });
      triggerTabBump(nextStatus);
      void refreshPendingClaims();
      setNotice({
        tone: 'accent',
        text:
          nextStatus === 'approved'
            ? `Claim ${claim.confirmationCode} moved to Set Aside.`
            : nextStatus === 'completed'
              ? `Pickup confirmed for ${claim.confirmationCode}. Item marked returned and student contact info erased.`
              : `Claim ${claim.confirmationCode} declined.`,
      });
    } catch {
      setNotice({ tone: 'danger', text: 'Network error while updating claim.' });
    } finally {
      setBusyIds((prev) => ({ ...prev, [claim.id]: false }));
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
          Claims
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Review pickup requests and verify ownership before handing over items.
        </p>
      </header>

      {notice && (
        <div
          role={notice.tone === 'danger' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            notice.tone === 'danger'
              ? 'border-[var(--danger)]/25 bg-[var(--danger-soft)] text-[var(--danger)]'
              : 'border-[var(--accent-text)]/25 bg-[var(--accent-soft)] text-[var(--accent-text)]'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[13px] font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="Filter claims by status"
        className="flex items-center gap-1 border-b hairline-border overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CLAIM_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 text-sm transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[var(--accent)] text-[var(--ink-primary)] font-semibold'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`tabular-nums rounded-full px-2 py-0.5 text-[12px] font-semibold inline-flex items-center justify-center ${
                  bumpedTab === tab.key ? 'count-bump' : ''
                } ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-muted)] text-[var(--ink-secondary)]'
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading claims">
          <div className="h-36 w-full rounded-xl skeleton-shimmer" />
          <div className="h-36 w-full rounded-xl skeleton-shimmer" />
        </div>
      ) : visibleClaims.length === 0 ? (
        <div className="card-elevated rounded-xl p-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink-secondary)]">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[var(--ink-primary)]">
            {activeTab === 'pending'
              ? 'No pending claims'
              : activeTab === 'approved'
                ? 'Nothing set aside yet'
                : activeTab === 'completed'
                  ? 'No completed pickups yet'
                  : 'No declined claims'}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)] max-w-sm mx-auto">
            {activeTab === 'pending'
              ? 'New student or parent pickup requests will show up here.'
              : activeTab === 'approved'
                ? 'Claims you set aside wait here until the student picks up the item.'
                : activeTab === 'completed'
                  ? 'Completed pickups automatically erase student contact details.'
                  : 'Claims declined by office staff appear here for record keeping.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {visibleClaims.map((claim, idx) => {
            const busy = Boolean(busyIds[claim.id]);
            const exiting = Boolean(exitingIds[claim.id]);
            const contactLabel =
              claim.contactType === 'student_id' ? 'Student ID' : 'Parent Email';

            return (
              <li key={claim.id} className={exiting ? 'row-exit-collapse' : ''}>
                <FadeContent
                  delayMs={Math.min(idx * 40, 240)}
                  durationMs={320}
                  className="card-elevated card-elevated-hover rounded-xl p-5 space-y-4"
                >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border hairline-border bg-[var(--bg-muted)]">
                      {claim.itemPhotoUrl ? (
                        <Image
                          src={claim.itemPhotoUrl}
                          alt={claim.itemTitle || 'Claimed item'}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--ink-secondary)]">
                          <ClipboardList className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h2 className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">
                        {claim.itemTitle || 'Found item'}
                      </h2>
                      <p className="mt-1 text-[13px] text-[var(--ink-secondary)] tabular-nums">
                        Code{' '}
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {claim.confirmationCode}
                        </span>{' '}
                        · Requested {formatShortDate(claim.createdAt)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--ink-primary)]">
                        {claim.piiRedacted ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-muted)] px-2.5 py-1 text-[12px] font-semibold text-[var(--ink-secondary)]">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Picked up · Contact info erased
                          </span>
                        ) : (
                          <>
                            <span>
                              Student:{' '}
                              <span className="font-semibold">
                                {claim.firstName} {claim.lastInitial}.
                              </span>
                            </span>
                            <span className="text-[var(--ink-secondary)] tabular-nums">
                              {contactLabel}:{' '}
                              <span className="text-[var(--ink-primary)] font-semibold">
                                {claim.contactValue}
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Highlighted Proof of Ownership for High-Value items */}
                {!claim.piiRedacted && claim.itemHighValue && claim.proofOfOwnership && (
                  <div className="rounded-lg border border-[var(--warn)]/30 bg-[var(--warn-soft)]/70 px-4 py-3">
                    <p className="text-[12px] font-semibold text-[var(--warn)]">
                      Proof of ownership (high-value item)
                    </p>
                    <p className="mt-1 text-sm text-[var(--ink-primary)] leading-relaxed">
                      {claim.proofOfOwnership}
                    </p>
                  </div>
                )}

                {!claim.piiRedacted && claim.note && (
                  <div className="rounded-lg bg-[var(--bg-ground)] border hairline-border px-4 py-3">
                    <p className="text-[12px] font-semibold text-[var(--ink-secondary)]">
                      Note from student or parent
                    </p>
                    <p className="mt-1 text-sm text-[var(--ink-primary)] leading-relaxed">
                      {claim.note}
                    </p>
                  </div>
                )}

                {/* Actions */}
                {(claim.status === 'pending' || claim.status === 'approved') && (
                  <div className="pt-3 border-t hairline-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {claim.status === 'approved' ? (
                      <p className="text-[13px] text-[var(--ink-secondary)] leading-snug">
                        Confirming pickup marks the item returned and erases student contact info.
                      </p>
                    ) : (
                      <span className="text-[13px] text-[var(--ink-secondary)]">
                        Verify details before setting aside.
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {claim.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={(e) => void updateClaimStatus(claim, 'approved', e.currentTarget)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Set aside</span>
                        </button>
                      )}

                      {claim.status === 'approved' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={(e) => void updateClaimStatus(claim, 'completed', e.currentTarget)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                        >
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          <span>Confirm picked up</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={(e) => void updateClaimStatus(claim, 'declined', e.currentTarget)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] hover:border-[var(--danger)]/30 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                )}
                </FadeContent>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
