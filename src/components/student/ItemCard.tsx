'use client';

import { Bookmark, Eye, Lock } from 'lucide-react';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { SpotlightCard } from '@/components/motion/SpotlightCard';
import type { PublicLostItem } from '@/types/domain';
import { formatRelativeDate, formatShortDate } from './dateUtils';
import { toggleSavedItem, useSavedItemIds } from './savedStore';

interface ItemCardProps {
  item: PublicLostItem;
  onQuickLook?: (item: PublicLostItem) => void;
  onSavedChange?: (saved: boolean, itemTitle: string) => void;
}

export function ItemModeBadge({
  mode,
  highValue,
}: {
  mode: PublicLostItem['mode'];
  highValue: boolean;
}) {
  if (highValue) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--warn-soft)] px-2.5 py-1 text-sm font-semibold text-[var(--warn)]">
        High-Value
      </span>
    );
  }
  if (mode === 'claimable') {
    return (
      <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-semibold text-[var(--accent-text)]">
        Claim Online
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--bg-muted)] px-2.5 py-1 text-sm font-semibold text-[var(--ink-secondary)]">
      Office Pickup
    </span>
  );
}

const subscribeNoop = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export function ItemCard({ item, onQuickLook, onSavedChange }: ItemCardProps) {
  const isBlurred = item.photoBlurred || item.highValue;
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientHydrated,
    getServerHydrated
  );
  const savedIds = useSavedItemIds();
  const isSaved = savedIds.includes(item.id);
  const [popping, setPopping] = useState(false);

  const dateLabel = isClient
    ? formatRelativeDate(item.foundDate)
    : formatShortDate(item.foundDate);

  const handleSaveClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const savedNow = toggleSavedItem(item.id);
    onSavedChange?.(savedNow, item.title);
    setPopping(false);
    window.requestAnimationFrame(() => setPopping(true));
  };

  const handleQuickLookClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickLook?.(item);
  };

  return (
    <SpotlightCard className="card-elevated card-elevated-hover h-full rounded-xl">
      <div className="relative flex h-full flex-col">
        {/* Bookmark toggle floating cleanly in top-right of photo */}
        <button
          type="button"
          onClick={handleSaveClick}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
          title={isSaved ? 'Saved' : 'Save item'}
          className={`absolute top-2.5 right-2.5 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-all cursor-pointer active:scale-[0.94] ${
            isSaved
              ? 'border-[var(--accent-text)]/40 bg-[#0F1114]/82 text-[var(--accent-text)]'
              : 'border-white/15 bg-[#0F1114]/55 text-white hover:bg-[#0F1114]/80'
          }`}
        >
          <Bookmark
            className={`h-4 w-4 ${popping ? 'bookmark-pop' : ''}`}
            fill={isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>

        <Link
          href={`/items/${item.id}`}
          className="group flex h-full flex-col overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-text)]"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-muted)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.photoUrl}
              alt={isBlurred ? 'Blurred photo of high-value item' : item.title}
              loading="lazy"
              className={
                isBlurred
                  ? 'h-full w-full scale-110 object-cover blur-xl'
                  : 'item-photo-img h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]'
              }
            />

            {isBlurred && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0F1114]/32">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1114]/82 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Photo hidden
                </span>
              </div>
            )}
          </div>

          <div className="relative z-20 flex flex-1 flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-base font-semibold leading-snug text-[var(--ink-primary)]">
                {item.title}
              </h3>
            </div>

            <div className="mt-auto flex flex-col gap-3 pt-1">
              <div className="flex items-center justify-between gap-2 text-sm text-[var(--ink-secondary)]">
                <span className="truncate">{item.foundLocation}</span>
                <span className="shrink-0 tabular-nums">{dateLabel}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <ItemModeBadge mode={item.mode} highValue={item.highValue} />
                {onQuickLook && (
                  <button
                    type="button"
                    onClick={handleQuickLookClick}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Quick peek</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </Link>
      </div>
    </SpotlightCard>
  );
}
