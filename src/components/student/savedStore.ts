'use client';

import { useSyncExternalStore } from 'react';

const SAVED_ITEMS_KEY = 'lf_saved_item_ids';
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedParsed: string[] = [];

function parseIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === 'string')
      : [];
  } catch {
    return [];
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SAVED_ITEMS_KEY) {
      cachedRaw = undefined;
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function getClientSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_ITEMS_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedParsed = parseIds(raw);
    }
    return cachedParsed;
  } catch {
    return [];
  }
}

const EMPTY_IDS: string[] = [];

function getServerSnapshot(): string[] {
  return EMPTY_IDS;
}

export function useSavedItemIds(): string[] {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

export function toggleSavedItem(itemId: string): boolean {
  const current = getClientSnapshot();
  const exists = current.includes(itemId);
  const next = exists
    ? current.filter((id) => id !== itemId)
    : [...current, itemId];
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(SAVED_ITEMS_KEY, serialized);
  } catch {
    // Ignore storage write errors.
  }
  cachedRaw = serialized;
  cachedParsed = next;
  for (const listener of listeners) listener();
  return !exists;
}
