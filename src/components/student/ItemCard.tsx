'use client';

import { Lock } from 'lucide-react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { SpotlightCard } from '@/components/motion/SpotlightCard';
import type { PublicLostItem } from '@/types/domain';
import { formatRelativeDate, formatShortDate } from './dateUtils';

interface ItemCardProps {
  item: PublicLostItem;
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
      <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--warn-soft)] px-2.5 py-1 text-sm font-semibold text-[#92400E]">
        High-Value
      </span>
    );
  }
  if (mode === 'claimable') {
    return (
      <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-semibold text-[var(--accent)]">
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

export function ItemCard({ item }: ItemCardProps) {
  const isBlurred = item.photoBlurred || item.highValue;
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientHydrated,
    getServerHydrated
  );
  const dateLabel = isClient
    ? formatRelativeDate(item.foundDate)
    : formatShortDate(item.foundDate);

  return (
    <SpotlightCard className="card-elevated card-elevated-hover h-full rounded-xl">
      <Link
        href={`/items/${item.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]"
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
                : 'h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]'
            }
          />

          {isBlurred && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#161A1D]/20">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#161A1D]/78 px-3 py-1.5 text-sm font-semibold text-white">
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

            <div className="flex items-center">
              <ItemModeBadge mode={item.mode} highValue={item.highValue} />
            </div>
          </div>
        </div>
      </Link>
    </SpotlightCard>
  );
}
