'use client';

import {
  AlertCircle,
  Check,
  Clock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useRef, useState } from 'react';
import { RequestSchoolModal } from '@/components/shared/RequestSchoolModal';
import {
  ITEM_CATEGORY_LABELS,
  type ItemCategory,
  type PublicLostItem,
  type School,
} from '@/types/domain';
import { ItemCard } from './ItemCard';

const SCHOOL_STORAGE_KEY = 'lf_selected_school_id';

const CATEGORY_ORDER: Array<'all' | ItemCategory> = [
  'all',
  'water_bottles',
  'clothing',
  'electronics',
  'keys_id',
  'bags_lunch',
  'accessories',
  'other',
];

function ItemGridSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading items"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        >
          <div className="skeleton-shimmer aspect-[4/3] w-full" />
          <div className="space-y-3 p-4">
            <div className="skeleton-shimmer h-5 w-3/4 rounded" />
            <div className="flex justify-between gap-2">
              <div className="skeleton-shimmer h-4 w-1/2 rounded" />
              <div className="skeleton-shimmer h-4 w-1/4 rounded" />
            </div>
            <div className="skeleton-shimmer h-6 w-24 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SchoolPickerModal({
  open,
  schools,
  selectedSchoolId,
  onSelect,
  onClose,
  onRequestSchool,
}: {
  open: boolean;
  schools: School[];
  selectedSchoolId: string | null;
  onSelect: (school: School) => void;
  onClose: () => void;
  onRequestSchool: () => void;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161A1D]/45 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="card-elevated relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="text-lg font-semibold text-[var(--ink-primary)]"
          >
            Choose your school
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close school switcher"
            className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="mt-4 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)]">
          {schools.map((school) => {
            const isSelected = school.id === selectedSchoolId;
            return (
              <li key={school.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(school);
                    onClose();
                  }}
                  className={`flex min-h-[56px] w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-soft)]'
                      : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-[var(--ink-primary)]">
                        {school.name}
                      </span>
                      {school.isPilot && (
                        <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-sm font-semibold text-[var(--accent)]">
                          Pilot
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                      {school.officeLocation} · {school.officeHours}
                    </p>
                  </div>
                  {isSelected && (
                    <Check
                      className="mt-1 h-5 w-5 shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 pt-1 text-center">
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestSchool();
            }}
            className="inline-flex min-h-[44px] items-center px-3 text-sm font-normal text-[var(--ink-secondary)] underline underline-offset-4 transition-colors hover:text-[var(--ink-primary)]"
          >
            Don&apos;t see your school? Request it
          </button>
        </div>
      </div>
    </div>
  );
}

function DirectoryContent() {
  const searchParams = useSearchParams();
  const searchInputId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [schools, setSchools] = useState<School[]>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(true);
  const [schoolsError, setSchoolsError] = useState<string | null>(null);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [schoolReady, setSchoolReady] = useState(false);

  const [category, setCategory] = useState<'all' | ItemCategory>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  const [items, setItems] = useState<PublicLostItem[]>([]);
  const [total, setTotal] = useState(0);
  const [resolvedItemsKey, setResolvedItemsKey] = useState<string | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [requestModalOverride, setRequestModalOverride] = useState<
    boolean | null
  >(null);
  const [schoolsRetryToken, setSchoolsRetryToken] = useState(0);
  const [itemsRetryToken, setItemsRetryToken] = useState(0);

  const requestModalOpen =
    requestModalOverride ?? searchParams.get('request-school') === '1';

  // Fetch schools list once on mount (or on retry).
  useEffect(() => {
    let cancelled = false;
    const urlSchool = searchParams.get('school');

    fetch('/api/schools')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Could not load the list of schools.');
        }
        return (await res.json()) as { schools?: School[] };
      })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.schools) ? data.schools : [];
        setSchools(list);

        // Resolve initial school: ?school= query param takes precedence, then localStorage.
        let storedSchool: string | null = null;
        try {
          storedSchool = window.localStorage.getItem(SCHOOL_STORAGE_KEY);
        } catch {
          // Ignore storage read errors.
        }

        if (urlSchool && list.some((s) => s.id === urlSchool)) {
          setSelectedSchoolId(urlSchool);
          try {
            window.localStorage.setItem(SCHOOL_STORAGE_KEY, urlSchool);
          } catch {
            // Ignore storage write errors.
          }
        } else if (storedSchool && list.some((s) => s.id === storedSchool)) {
          setSelectedSchoolId(storedSchool);
        }
        setSchoolReady(true);
        setSchoolsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSchoolsError(
          err instanceof Error
            ? err.message
            : 'Could not load schools. Please try again.'
        );
        setSchoolReady(true);
        setSchoolsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, schoolsRetryToken]);

  // Debounce natural-language search query (~250ms).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeItemsKey = selectedSchoolId
    ? `${selectedSchoolId}|${category}|${debouncedQuery}|${itemsRetryToken}`
    : null;
  const itemsLoading =
    activeItemsKey !== null && resolvedItemsKey !== activeItemsKey;

  // Fetch active items for the selected school, category, and query.
  useEffect(() => {
    if (!selectedSchoolId || !activeItemsKey) return;

    const controller = new AbortController();
    const requestKey = activeItemsKey;
    const params = new URLSearchParams({
      schoolId: selectedSchoolId,
      status: 'active',
    });
    if (category !== 'all') {
      params.set('category', category);
    }
    if (debouncedQuery) {
      params.set('query', debouncedQuery);
    }

    fetch(`/api/items?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Could not load lost items right now.');
        }
        return (await res.json()) as {
          items?: PublicLostItem[];
          total?: number;
        };
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(data.items) ? data.items : [];
        setItems(list);
        setTotal(typeof data.total === 'number' ? data.total : list.length);
        setItemsError(null);
        setResolvedItemsKey(requestKey);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (controller.signal.aborted) return;
        setItemsError(
          err instanceof Error
            ? err.message
            : 'Could not load lost items. Please try again.'
        );
        setResolvedItemsKey(requestKey);
      });

    return () => controller.abort();
  }, [selectedSchoolId, category, debouncedQuery, activeItemsKey]);

  const retryLoadSchools = () => {
    setSchoolsLoading(true);
    setSchoolsError(null);
    setSchoolsRetryToken((t) => t + 1);
  };

  const retryLoadItems = () => {
    setItemsError(null);
    setItemsRetryToken((t) => t + 1);
  };

  const selectSchool = (school: School) => {
    setSelectedSchoolId(school.id);
    setCategory('all');
    setSearchInput('');
    setDebouncedQuery('');
    try {
      window.localStorage.setItem(SCHOOL_STORAGE_KEY, school.id);
    } catch {
      // Ignore storage write errors.
    }
  };

  const clearFilters = () => {
    setCategory('all');
    setSearchInput('');
    setDebouncedQuery('');
    searchInputRef.current?.focus();
  };

  const selectedSchool =
    schools.find((s) => s.id === selectedSchoolId) ?? null;

  const hasActiveFilters = category !== 'all' || debouncedQuery.length > 0;

  return (
    <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 pt-8 pb-8 sm:px-6 sm:pt-12">
      {/* Calm editorial hero: 17 words total */}
      <section className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Find what you lost at school.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
          Search items turned in to your school office. No account needed.
        </p>
      </section>

      {/* Initial loading state before schools resolve */}
      {schoolsLoading && !schoolReady ? (
        <section className="mt-10 max-w-2xl">
          <div className="card-elevated rounded-xl p-6">
            <div className="skeleton-shimmer h-6 w-48 rounded" />
            <div className="mt-5 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-shimmer h-16 w-full rounded-lg" />
              ))}
            </div>
          </div>
        </section>
      ) : schoolsError ? (
        <section className="mt-10 max-w-xl">
          <div
            role="alert"
            className="card-elevated rounded-xl border-[var(--danger)]/25 p-6"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Unable to load schools
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {schoolsError}
                </p>
                <button
                  type="button"
                  onClick={retryLoadSchools}
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : !selectedSchool ? (
        /* School Picker state */
        <section className="mt-10 max-w-2xl" aria-label="Select your school">
          <div className="card-elevated overflow-hidden rounded-xl">
            <div className="border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Select your school
              </h2>
            </div>

            <ul className="divide-y divide-[var(--border-hairline)]">
              {schools.map((school) => (
                <li key={school.id}>
                  <button
                    type="button"
                    onClick={() => selectSchool(school)}
                    className="flex min-h-[68px] w-full flex-col gap-1 px-5 py-4 text-left transition-colors hover:bg-[var(--bg-muted)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-[var(--ink-primary)]">
                          {school.name}
                        </span>
                        {school.isPilot && (
                          <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-sm font-semibold text-[var(--accent)]">
                            Pilot
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                        {school.officeLocation}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm text-[var(--ink-secondary)]">
                      {school.officeHours}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-ground)] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => setRequestModalOverride(true)}
                className="inline-flex min-h-[44px] items-center text-sm font-normal text-[var(--ink-secondary)] underline underline-offset-4 transition-colors hover:text-[var(--ink-primary)]"
              >
                Don&apos;t see your school? Request it
              </button>
            </div>
          </div>
        </section>
      ) : (
        /* Active School Feed state */
        <div className="mt-8 space-y-6">
          {/* Compact selected school bar */}
          <section
            aria-label="Selected school"
            className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  {selectedSchool.name}
                </h2>
                {selectedSchool.isPilot && (
                  <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-sm font-semibold text-[var(--accent)]">
                    Pilot
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {selectedSchool.officeLocation}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {selectedSchool.officeHours}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-ground)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              Change school
            </button>
          </section>

          {/* Search & Category Filters */}
          <section aria-label="Search and filter items" className="space-y-4">
            <div className="relative">
              <label htmlFor={searchInputId} className="sr-only">
                Describe the item you lost
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[var(--ink-secondary)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id={searchInputId}
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Describe it — e.g. blue water bottle with the name Joe"
                className="min-h-[52px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 pr-12 pl-12 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/85 transition-colors focus:border-[var(--accent)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
              <div
                role="group"
                aria-label="Item categories"
                className="flex w-max gap-2 sm:w-auto sm:flex-wrap"
              >
                {CATEGORY_ORDER.map((cat) => {
                  const active = category === cat;
                  const label =
                    cat === 'all' ? 'All' : ITEM_CATEGORY_LABELS[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-white'
                          : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Error Banner */}
          {itemsError && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5 text-sm text-[var(--danger)]">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{itemsError}</span>
              </div>
              <button
                type="button"
                onClick={retryLoadItems}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-muted)]"
              >
                Try again
              </button>
            </div>
          )}

          {/* Count + Grid */}
          {itemsLoading ? (
            <div className="space-y-4">
              <div className="skeleton-shimmer h-5 w-20 rounded" />
              <ItemGridSkeleton />
            </div>
          ) : !itemsError && items.length === 0 ? (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                No matching items
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                {hasActiveFilters
                  ? 'Try a shorter description or check another category.'
                  : `Nothing has been posted for ${selectedSchool.name} yet. Check back soon or ask at ${selectedSchool.officeLocation}.`}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Clear filters
                </button>
              )}
            </section>
          ) : (
            <section aria-label="Lost items" className="space-y-4">
              <p className="text-sm text-[var(--ink-secondary)] tabular-nums">
                {total} {total === 1 ? 'item' : 'items'}
              </p>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <SchoolPickerModal
        open={switcherOpen}
        schools={schools}
        selectedSchoolId={selectedSchoolId}
        onSelect={selectSchool}
        onClose={() => setSwitcherOpen(false)}
        onRequestSchool={() => setRequestModalOverride(true)}
      />

      <RequestSchoolModal
        open={requestModalOpen}
        onClose={() => setRequestModalOverride(false)}
      />
    </main>
  );
}

export function DirectoryClient() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 pt-8 pb-8 sm:px-6 sm:pt-12">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Find what you lost at school.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
              Search items turned in to your school office. No account needed.
            </p>
          </div>
          <div className="mt-10 max-w-2xl">
            <div className="skeleton-shimmer h-64 w-full rounded-xl" />
          </div>
        </main>
      }
    >
      <DirectoryContent />
    </Suspense>
  );
}
