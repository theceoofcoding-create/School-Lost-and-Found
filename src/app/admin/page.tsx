'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Archive,
  Check,
  Edit3,
  EyeOff,
  Package,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ITEM_CATEGORY_LABELS,
  type ItemStatus,
  type LostItem,
} from '@/types/domain';
import { useAdmin } from '@/components/admin/AdminContext';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { EditItemModal } from '@/components/admin/EditItemModal';
import { daysSince, formatShortDate } from '@/components/admin/imageUtils';
import { FadeContent } from '@/components/motion/FadeContent';
import { fireCampusConfetti } from '@/components/motion/confetti';

const emptySubscribe = () => () => {};

const TABS: { key: ItemStatus; label: string }[] = [
  { key: 'active', label: 'Active' },
  { key: 'returned', label: 'Returned' },
  { key: 'archived', label: 'Archived' },
];

export default function AdminItemsPage() {
  const { admin, school, refreshPendingClaims } = useAdmin();
  const [items, setItems] = useState<LostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ItemStatus>('active');
  const [notice, setNotice] = useState<{ tone: 'accent' | 'danger'; text: string } | null>(null);
  const [sweeping, setSweeping] = useState(false);

  const [editingItem, setEditingItem] = useState<LostItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<LostItem | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [busyItemIds, setBusyItemIds] = useState<Record<string, boolean>>({});
  const [exitingItemIds, setExitingItemIds] = useState<Record<string, boolean>>({});
  const [bumpedTab, setBumpedTab] = useState<ItemStatus | null>(null);
  const bumpTimerRef = useRef<number | null>(null);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    return () => {
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current);
    };
  }, []);

  const triggerTabBump = (tab: ItemStatus) => {
    setBumpedTab(tab);
    if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current);
    bumpTimerRef.current = window.setTimeout(() => setBumpedTab(null), 420);
  };

  const autoArchiveDays = school?.autoArchiveDays ?? 30;

  const loadItems = useCallback(async () => {
    if (!admin) return;
    try {
      const res = await fetch(
        `/api/items?schoolId=${encodeURIComponent(admin.schoolId)}&status=all`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw new Error('Could not load items');
      }
      const data = await res.json();
      setItems(Array.isArray(data.items) ? (data.items as LostItem[]) : []);
    } catch {
      setNotice({ tone: 'danger', text: 'Could not load items right now. Please refresh.' });
    } finally {
      setLoading(false);
    }
  }, [admin]);

  useEffect(() => {
    if (!admin) return;
    let active = true;
    fetch(`/api/items?schoolId=${encodeURIComponent(admin.schoolId)}&status=all`, {
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error('Could not load items');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data.items) ? (data.items as LostItem[]) : []);
      })
      .catch(() => {
        if (!active) return;
        setNotice({ tone: 'danger', text: 'Could not load items right now. Please refresh.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [admin]);

  const counts = useMemo(() => {
    return {
      active: items.filter((i) => i.status === 'active').length,
      returned: items.filter((i) => i.status === 'returned').length,
      archived: items.filter((i) => i.status === 'archived').length,
    };
  }, [items]);

  const visibleItems = useMemo(
    () => items.filter((item) => item.status === activeTab),
    [items, activeTab]
  );

  async function handleStatusChange(
    item: LostItem,
    nextStatus: ItemStatus,
    originEl?: HTMLElement | null
  ) {
    const previous = items;
    setNotice(null);
    setBusyItemIds((prev) => ({ ...prev, [item.id]: true }));

    // Celebrate returning an item immediately with Campus Forest confetti & smooth row exit
    if (nextStatus === 'returned') {
      fireCampusConfetti(originEl);
      setExitingItemIds((prev) => ({ ...prev, [item.id]: true }));
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        await new Promise((resolve) => window.setTimeout(resolve, 320));
      }
    }

    // Optimistic status update
    setItems((prev) =>
      prev.map((entry) => (entry.id === item.id ? { ...entry, status: nextStatus } : entry))
    );
    setExitingItemIds((prev) => {
      if (!prev[item.id]) return prev;
      const copy = { ...prev };
      delete copy[item.id];
      return copy;
    });
    triggerTabBump(nextStatus);

    try {
      const res = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setItems(previous);
        setNotice({ tone: 'danger', text: data.error || 'Could not update item status.' });
        return;
      }
      setItems((prev) =>
        prev.map((entry) => (entry.id === item.id ? (data.item as LostItem) : entry))
      );
      setNotice({
        tone: 'accent',
        text:
          nextStatus === 'returned'
            ? `"${item.title}" marked as returned.`
            : `"${item.title}" moved back to Active.`,
      });
      void refreshPendingClaims();
    } catch {
      setItems(previous);
      setNotice({ tone: 'danger', text: 'Network error while updating item.' });
    } finally {
      setBusyItemIds((prev) => ({ ...prev, [item.id]: false }));
    }
  }

  async function handleSweepExpired() {
    setSweeping(true);
    setNotice(null);
    try {
      const res = await fetch('/api/items/bulk-archive', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.error || 'Could not archive expired items.' });
        return;
      }
      const archivedCount = Number(data.archivedCount ?? 0);
      await loadItems();
      setNotice({
        tone: 'accent',
        text:
          archivedCount === 0
            ? `No active items are past ${autoArchiveDays} days.`
            : `Archived ${archivedCount} expired ${archivedCount === 1 ? 'item' : 'items'}.`,
      });
    } catch {
      setNotice({ tone: 'danger', text: 'Network error while archiving expired items.' });
    } finally {
      setSweeping(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return;
    setDeletingBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/items/${encodeURIComponent(deletingItem.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.error || 'Could not delete item.' });
        return;
      }
      const deletedTitle = deletingItem.title;
      setItems((prev) => prev.filter((entry) => entry.id !== deletingItem.id));
      setDeletingItem(null);
      setNotice({ tone: 'accent', text: `"${deletedTitle}" was deleted.` });
      void refreshPendingClaims();
    } catch {
      setNotice({ tone: 'danger', text: 'Network error while deleting item.' });
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Items
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {school?.name ?? admin?.schoolName ?? 'School Office'} catalog
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={sweeping}
            onClick={() => void handleSweepExpired()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer disabled:opacity-60 tabular-nums"
          >
            <Archive className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span>{sweeping ? 'Sweeping…' : `Sweep ${autoArchiveDays}+ day expired`}</span>
          </button>

          <Link
            href="/admin/post"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Post item</span>
          </Link>
        </div>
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

      {/* Status filter tabs */}
      <div
        role="tablist"
        aria-label="Filter items by status"
        className="flex items-center gap-1 border-b hairline-border overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((tab) => {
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

      {/* Item list */}
      {loading ? (
        <div className="space-y-3" aria-label="Loading items">
          <div className="h-28 w-full rounded-xl skeleton-shimmer" />
          <div className="h-28 w-full rounded-xl skeleton-shimmer" />
          <div className="h-28 w-full rounded-xl skeleton-shimmer" />
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="card-elevated rounded-xl p-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink-secondary)]">
            <Package className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[var(--ink-primary)]">
            {activeTab === 'active'
              ? 'No active items yet'
              : activeTab === 'returned'
                ? 'No returned items yet'
                : 'No archived items'}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)] max-w-sm mx-auto">
            {activeTab === 'active'
              ? 'Snap a photo and let auto-fill prepare a listing in under 10 seconds.'
              : activeTab === 'returned'
                ? 'Items marked as returned or picked up appear here.'
                : `Items older than ${autoArchiveDays} days move here when you sweep expired listings.`}
          </p>
          {activeTab === 'active' && (
            <Link
              href="/admin/post"
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Post item</span>
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleItems.map((item, idx) => {
            const ageDays = isClient ? daysSince(item.foundDate) : 0;
            const isPastExpiry =
              isClient && item.status === 'active' && ageDays >= autoArchiveDays;
            const busy = Boolean(busyItemIds[item.id]);
            const exiting = Boolean(exitingItemIds[item.id]);

            return (
              <li
                key={item.id}
                className={exiting ? 'row-exit-collapse' : ''}
              >
                <FadeContent
                  delayMs={Math.min(idx * 35, 240)}
                  durationMs={320}
                  className="card-elevated card-elevated-hover rounded-xl p-4 flex flex-col gap-4 sm:flex-row sm:items-center"
                >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-muted)] border hairline-border">
                    <Image
                      src={item.photoUrl}
                      alt={item.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h2 className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">
                        {item.title}
                      </h2>
                      {item.highValue && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--warn-soft)] px-2 py-0.5 text-[12px] font-semibold text-[var(--warn)]">
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                          High-value (blurred publicly)
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-[13px] text-[var(--ink-secondary)] tabular-nums">
                      {ITEM_CATEGORY_LABELS[item.category]} · {item.foundLocation} · Found{' '}
                      {formatShortDate(item.foundDate)}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 font-normal text-[var(--ink-primary)]">
                        {item.mode === 'claimable' ? 'Allow Claim' : 'Info Only'}
                      </span>

                      {Boolean(item.claimCount && item.claimCount > 0) && (
                        <Link
                          href="/admin/claims"
                          className="tabular-nums rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent-text)] hover:opacity-85 transition-opacity"
                        >
                          {item.claimCount} {item.claimCount === 1 ? 'claim' : 'claims'}
                        </Link>
                      )}

                      {isPastExpiry && (
                        <span className="tabular-nums rounded-md bg-[var(--warn-soft)] px-2 py-0.5 font-semibold text-[var(--warn)]">
                          {ageDays}d old
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick actions */}
                <div className="flex flex-wrap items-center gap-2 sm:justify-end shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 hairline-border">
                  {item.status === 'active' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={(e) => void handleStatusChange(item, 'returned', e.currentTarget)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3.5 text-[13px] font-semibold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Mark returned</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={(e) => void handleStatusChange(item, 'active', e.currentTarget)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setEditingItem(item)}
                    aria-label={`Edit ${item.title}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border hairline-border bg-[var(--bg-surface)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingItem(item)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border hairline-border bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--danger)]/40 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                </FadeContent>
              </li>
            );
          })}
        </ul>
      )}

      <EditItemModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSaved={(updated) => {
          setItems((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
          setEditingItem(null);
          setNotice({ tone: 'accent', text: `"${updated.title}" updated.` });
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="Delete this item?"
        description={
          deletingItem
            ? `"${deletingItem.title}" will be permanently removed from your school's catalog.`
            : ''
        }
        confirmLabel="Delete item"
        busy={deletingBusy}
        onCancel={() => {
          if (!deletingBusy) setDeletingItem(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
