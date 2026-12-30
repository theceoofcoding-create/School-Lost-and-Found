'use client';

import { ArrowRight, Bookmark, Calendar, Clock, Lock, MapPin, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { ITEM_CATEGORY_LABELS, type PublicLostItem, type School } from '@/types/domain';
import { formatRelativeDate, formatShortDate } from './dateUtils';
import { ItemModeBadge } from './ItemCard';
import { toggleSavedItem, useSavedItemIds } from './savedStore';

interface QuickLookModalProps {
  item: PublicLostItem | null;
  school: School | null;
  onClose: () => void;
}

export function QuickLookModal({ item, school, onClose }: QuickLookModalProps) {
  const titleId = useId();
  const savedIds = useSavedItemIds();
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const isBlurred = item.photoBlurred || item.highValue;
  const isSaved = savedIds.includes(item.id);
  const actionLabel =
    item.mode === 'claimable' ? 'Claim this item' : 'View pickup details';

  const handleToggleSave = () => {
    toggleSavedItem(item.id);
    setPopping(false);
    window.requestAnimationFrame(() => setPopping(true));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fade-content relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl sm:rounded-2xl"
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 mb-1 h-1 w-10 rounded-full bg-[var(--border-strong)] sm:hidden"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick preview"
          className="absolute top-3 right-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0F1114]/75 text-white backdrop-blur-sm transition-colors hover:bg-[#0F1114] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2">
          {/* Photo */}
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-muted)] sm:aspect-auto sm:min-h-[340px]">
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
              <div className="absolute inset-0 flex items-center justify-center bg-[#0F1114]/35 p-4">
                <div className="rounded-xl bg-[#0F1114]/82 px-4 py-3 text-center text-white backdrop-blur-sm">
                  <Lock className="mx-auto h-4 w-4" aria-hidden="true" />
                  <p className="mt-1.5 text-sm font-semibold">Photo hidden</p>
                  <p className="mt-0.5 text-xs text-white/80">
                    Verify details at pickup
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="space-y-2 pr-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                  {ITEM_CATEGORY_LABELS[item.category]}
                </span>
                <ItemModeBadge mode={item.mode} highValue={item.highValue} />
              </div>
              <h2
                id={titleId}
                className="text-xl font-semibold leading-snug tracking-tight text-[var(--ink-primary)]"
              >
                {item.title}
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {item.description}
            </p>

            <dl className="space-y-2 border-y border-[var(--border-hairline)] py-3.5 text-sm">
              <div className="flex items-center gap-2.5 text-[var(--ink-primary)]">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span>{item.foundLocation}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[var(--ink-primary)] tabular-nums">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span>
                  {formatRelativeDate(item.foundDate)} ({formatShortDate(item.foundDate)})
                </span>
              </div>
              {school && (
                <div className="flex items-start gap-2.5 text-[var(--ink-secondary)]">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {school.officeLocation} · {school.officeHours}
                  </span>
                </div>
              )}
            </dl>

            {!item.highValue && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.tags.slice(0, 5).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-auto flex items-center gap-2.5 pt-2">
              <Link
                href={`/items/${item.id}`}
                onClick={onClose}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-hover)] active:scale-[0.98]"
              >
                <span>{actionLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={handleToggleSave}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from saved items' : 'Save item'}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition-all cursor-pointer ${
                  isSaved
                    ? 'border-[var(--accent-text)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-muted)]'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${popping ? 'bookmark-pop' : ''}`}
                  fill={isSaved ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
