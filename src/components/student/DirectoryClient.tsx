'use client';

import {
  AlertCircle,
  ArrowUpDown,
  Bookmark,
  Check,
  Clock,
  LayoutGrid,
  MapPin,
  Rows3,
  School as SchoolIcon,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import {
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { BlurText } from '@/components/motion/BlurText';
import { FadeContent } from '@/components/motion/FadeContent';
import { RequestSchoolModal } from '@/components/shared/RequestSchoolModal';
import {
  ITEM_CATEGORY_LABELS,
  type ItemCategory,
  type PublicLostItem,
  type School,
} from '@/types/domain';
import { ItemCard } from './ItemCard';
import { QuickLookModal } from './QuickLookModal';
import { useSavedItemIds } from './savedStore';

const SCHOOL_STORAGE_KEY = 'lf_selected_school_id';
const DENSITY_STORAGE_KEY = 'lf_grid_density';
const QUICK_SEARCH_CHIPS = [
  'water bottle with Joe',
  'white earbud',
  'black glasses',
  'house keys',
];
type SortOrder = 'newest' | 'oldest';
const densityListeners = new Set<() => void>();

function subscribeDensity(callback: () => void) {
  densityListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DENSITY_STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    densityListeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function getDensitySnapshot(): 'comfortable' | 'compact' {
  try {
    return window.localStorage.getItem(DENSITY_STORAGE_KEY) === 'compact'
      ? 'compact'
      : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

function getDensityServerSnapshot(): 'comfortable' | 'compact' {
  return 'comfortable';
}

function setStoredDensity(value: 'comfortable' | 'compact') {
  try {
    window.localStorage.setItem(DENSITY_STORAGE_KEY, value);
  } catch {
    // Ignore storage write errors.
  }
  for (const listener of densityListeners) listener();
}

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

const SEARCH_EXAMPLES = [
  'blue water bottle with the name Joe',
  'single white wireless earbud',
  'navy zip-up hoodie near quad bench',
  'black eyeglasses in cafeteria',
  'silver house keys on green lanyard',
];

/** Smoothly types out example lost-item searches when the input is idle. */
function useTypedPlaceholder(active: boolean): string {
  const [text, setText] = useState(SEARCH_EXAMPLES[0]);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let exampleIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timer = 0;

    const tick = () => {
      const target = SEARCH_EXAMPLES[exampleIdx];
      if (!deleting) {
        charIdx += 1;
        setText(target.slice(0, charIdx));
        if (charIdx >= target.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1800);
          return;
        }
        timer = window.setTimeout(tick, 38);
      } else {
        charIdx -= 1;
        setText(target.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          exampleIdx = (exampleIdx + 1) % SEARCH_EXAMPLES.length;
          timer = window.setTimeout(tick, 280);
          return;
        }
        timer = window.setTimeout(tick, 20);
      }
    };

    timer = window.setTimeout(tick, 900);
    return () => window.clearTimeout(timer);
  }, [active]);

  return text ? `Describe it — e.g. ${text}` : 'Describe your lost item…';
}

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fade-content relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 pt-3 shadow-2xl sm:rounded-2xl sm:pt-6"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)] sm:hidden"
        />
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
  const [searchFocused, setSearchFocused] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const typedPlaceholder = useTypedPlaceholder(
    Boolean(selectedSchoolId) && !searchInput && !searchFocused
  );

  const [items, setItems] = useState<PublicLostItem[]>([]);
  const [total, setTotal] = useState(0);
  const [resolvedItemsKey, setResolvedItemsKey] = useState<string | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [quickLookItem, setQuickLookItem] = useState<PublicLostItem | null>(
    null
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [savedOnly, setSavedOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const savedIds = useSavedItemIds();
  const chipTypingTimerRef = useRef<number | null>(null);
  const [requestModalOverride, setRequestModalOverride] = useState<
    boolean | null
  >(null);
  const [schoolsRetryToken, setSchoolsRetryToken] = useState(0);
  const [itemsRetryToken, setItemsRetryToken] = useState(0);

  useEffect(() => {
    return () => {
      if (chipTypingTimerRef.current) {
        window.clearInterval(chipTypingTimerRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1900);
  };

  const requestModalOpen =
    requestModalOverride ?? searchParams.get('request-school') === '1';

  const density = useSyncExternalStore(
    subscribeDensity,
    getDensitySnapshot,
    getDensityServerSnapshot
  );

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
        } else if (list.length > 0) {
          // Smart default: show the pilot school's live catalog immediately
          const pilot =
            list.find((s) => s.isPilot) ??
            list.find((s) => s.id === 'fallon-middle') ??
            list[0];
          setSelectedSchoolId(pilot.id);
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
    if (chipTypingTimerRef.current) {
      window.clearInterval(chipTypingTimerRef.current);
      chipTypingTimerRef.current = null;
    }
    setSelectedSchoolId(school.id);
    setCategory('all');
    setSavedOnly(false);
    setSearchInput('');
    setDebouncedQuery('');
    try {
      window.localStorage.setItem(SCHOOL_STORAGE_KEY, school.id);
    } catch {
      // Ignore storage write errors.
    }
  };

  const applySearchChip = (prompt: string) => {
    if (chipTypingTimerRef.current) {
      window.clearInterval(chipTypingTimerRef.current);
      chipTypingTimerRef.current = null;
    }
    setSavedOnly(false);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setSearchInput(prompt);
      setDebouncedQuery(prompt);
      searchInputRef.current?.focus();
      return;
    }
    let idx = 0;
    setSearchInput('');
    chipTypingTimerRef.current = window.setInterval(() => {
      idx += 2;
      if (idx >= prompt.length) {
        setSearchInput(prompt);
        setDebouncedQuery(prompt);
        if (chipTypingTimerRef.current) {
          window.clearInterval(chipTypingTimerRef.current);
          chipTypingTimerRef.current = null;
        }
      } else {
        setSearchInput(prompt.slice(0, idx));
      }
    }, 24);
  };

  const clearFilters = () => {
    if (chipTypingTimerRef.current) {
      window.clearInterval(chipTypingTimerRef.current);
      chipTypingTimerRef.current = null;
    }
    setCategory('all');
    setSavedOnly(false);
    setSearchInput('');
    setDebouncedQuery('');
    searchInputRef.current?.focus();
  };

  const selectedSchool =
    schools.find((s) => s.id === selectedSchoolId) ?? null;

  const savedInSchoolCount = useMemo(
    () => items.filter((item) => savedIds.includes(item.id)).length,
    [items, savedIds]
  );

  const displayedItems = useMemo(() => {
    const list = savedOnly
      ? items.filter((item) => savedIds.includes(item.id))
      : items;
    if (sortOrder === 'oldest') {
      return [...list].sort(
        (a, b) => new Date(a.foundDate).getTime() - new Date(b.foundDate).getTime()
      );
    }
    return list;
  }, [items, savedOnly, savedIds, sortOrder]);

  const hasActiveFilters =
    category !== 'all' || debouncedQuery.length > 0 || savedOnly;
  const gridColsClass =
    density === 'compact'
      ? 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 pt-8 pb-8 sm:px-6 sm:pt-10">
      {/* Calm editorial hero: 16 words total */}
      <section className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          <BlurText text="Find what you lost at school." />
        </h1>
        <FadeContent delayMs={160} durationMs={400}>
          <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-secondary)]">
            Search items turned in to your school office. No account needed.
          </p>
        </FadeContent>
      </section>

      {/* Initial loading state before schools resolve */}
      {schoolsLoading && !schoolReady ? (
        <section className="mt-8 space-y-5">
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-10 w-36 shrink-0 rounded-full" />
            ))}
          </div>
          <div className="skeleton-shimmer h-[52px] w-full rounded-xl" />
          <ItemGridSkeleton />
        </section>
      ) : schoolsError ? (
        <section className="mt-8 max-w-xl">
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
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-hover)] active:scale-[0.99] cursor-pointer"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : !selectedSchool ? (
        <section className="mt-8 max-w-xl rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            No schools listed yet
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Request your school to start tracking lost items.
          </p>
          <button
            type="button"
            onClick={() => setRequestModalOverride(true)}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            Request your school
          </button>
        </section>
      ) : (
        /* Active School Feed — shown immediately */
        <div className="mt-7 space-y-5">
          {/* Interactive 1-tap School Switcher Strip */}
          <section aria-label="Choose your school" className="space-y-3">
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
              <div
                role="tablist"
                aria-label="Schools"
                className="flex w-max items-center gap-2 sm:w-auto sm:flex-wrap"
              >
                {schools.map((school) => {
                  const active = school.id === selectedSchool.id;
                  return (
                    <button
                      key={school.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => selectSchool(school)}
                      className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-all cursor-pointer active:scale-[0.98] ${
                        active
                          ? 'bg-[var(--accent)] text-white shadow-sm'
                          : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <span>{school.name.replace(/ School$/, '')}</span>
                      {school.isPilot && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          }`}
                        >
                          Pilot
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setRequestModalOverride(true)}
                  className="inline-flex min-h-[42px] shrink-0 items-center whitespace-nowrap rounded-full border border-dashed border-[var(--border-strong)] px-3.5 text-sm font-normal text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-text)]/50 hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  + Request school
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {selectedSchool.officeLocation}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {selectedSchool.officeHours}
              </span>
            </div>
          </section>

          {/* Natural-Language Search + One-Tap Prompt Chips */}
          <section aria-label="Search and filter items" className="space-y-3.5">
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
                onChange={(e) => {
                  if (chipTypingTimerRef.current) {
                    window.clearInterval(chipTypingTimerRef.current);
                    chipTypingTimerRef.current = null;
                  }
                  setSearchInput(e.target.value);
                }}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder={typedPlaceholder}
                suppressHydrationWarning
                className="min-h-[54px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 pr-12 pl-12 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/85 transition-colors focus:border-[var(--accent-text)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    if (chipTypingTimerRef.current) {
                      window.clearInterval(chipTypingTimerRef.current);
                      chipTypingTimerRef.current = null;
                    }
                    setSearchInput('');
                    setDebouncedQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {!searchInput && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                  Try:
                </span>
                {QUICK_SEARCH_CHIPS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => applySearchChip(prompt)}
                    className="inline-flex min-h-[30px] items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-normal text-[var(--ink-secondary)] transition-all hover:border-[var(--accent-text)]/45 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] active:scale-[0.97] cursor-pointer"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            )}

            {/* Category Pills + Saved Filter */}
            <div className="-mx-4 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
              <div
                role="group"
                aria-label="Item categories"
                className="flex w-max gap-2 sm:w-auto sm:flex-wrap"
              >
                {CATEGORY_ORDER.map((cat) => {
                  const active = category === cat && !savedOnly;
                  const label =
                    cat === 'all' ? 'All' : ITEM_CATEGORY_LABELS[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSavedOnly(false);
                        setCategory(cat);
                      }}
                      aria-pressed={active}
                      className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-all cursor-pointer active:scale-[0.97] ${
                        active
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-ground)]'
                          : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSavedOnly((prev) => !prev)}
                  aria-pressed={savedOnly}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-all cursor-pointer active:scale-[0.97] ${
                    savedOnly
                      ? 'bg-[var(--accent)] text-white'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    fill={savedOnly ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                  <span>Saved</span>
                  {savedInSchoolCount > 0 && (
                    <span
                      className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                        savedOnly
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      }`}
                    >
                      {savedInSchoolCount}
                    </span>
                  )}
                </button>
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
          ) : !itemsError && displayedItems.length === 0 ? (
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                {savedOnly ? 'No saved items yet' : 'No matching items'}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                {savedOnly
                  ? 'Tap the bookmark icon on any item to keep it here. Saved in this browser only — no account needed.'
                  : hasActiveFilters
                    ? 'Try a shorter description or clear your filters.'
                    : `Nothing has been posted for ${selectedSchool.name} yet. Check back soon or ask at ${selectedSchool.officeLocation}.`}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </section>
          ) : (
            <section aria-label="Lost items" className="space-y-4">
              {/* Interactive Count + Mode Filter + Sort + Grid Density Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[var(--ink-secondary)] tabular-nums">
                  {displayedItems.length}{' '}
                  {displayedItems.length === 1 ? 'item' : 'items'}
                  {total !== displayedItems.length ? ` of ${total}` : ''}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSortOrder((prev) =>
                        prev === 'newest' ? 'oldest' : 'newest'
                      )
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-muted)] cursor-pointer"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                    <span>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
                  </button>

                  {/* Adjustable grid density toggle (desktop) */}
                  <div
                    role="group"
                    aria-label="Grid layout density"
                    className="hidden lg:inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={density === 'comfortable'}
                      onClick={() => setStoredDensity('comfortable')}
                      title="Comfortable 3-column grid"
                      className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                        density === 'comfortable'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Rows3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Standard</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={density === 'compact'}
                      onClick={() => setStoredDensity('compact')}
                      title="Compact 4-column grid"
                      className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                        density === 'compact'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Compact</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className={`grid ${gridColsClass} transition-all duration-200`}>
                {displayedItems.map((item, idx) => (
                  <FadeContent
                    key={`${activeItemsKey}-${sortOrder}-${item.id}`}
                    delayMs={Math.min(idx * 35, 260)}
                    durationMs={320}
                    className="h-full"
                  >
                    <ItemCard
                      item={item}
                      onQuickLook={setQuickLookItem}
                      onSavedChange={(savedNow) =>
                        showToast(
                          savedNow
                            ? 'Saved on this device · no account needed'
                            : 'Removed from saved'
                        )
                      }
                    />
                  </FadeContent>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <QuickLookModal
        item={quickLookItem}
        school={selectedSchool}
        onClose={() => setQuickLookItem(null)}
      />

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

      {/* Micro-toast confirmation for local bookmark saves */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="micro-toast pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] shadow-xl md:bottom-6"
        >
          {toast}
        </div>
      )}

      {/* Thumb-zone Mobile Student Bottom Navigation Bar */}
      {selectedSchool && (
        <nav
          aria-label="Mobile directory navigation"
          className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4 h-14 max-w-full">
            <button
              type="button"
              onClick={() => {
                setSavedOnly(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={!savedOnly && !switcherOpen ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 h-14 min-w-0 transition-colors cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-text)] ${
                !savedOnly && !switcherOpen
                  ? 'text-[var(--accent-text)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              {!savedOnly && !switcherOpen && (
                <span
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--accent-text)]"
                  aria-hidden="true"
                />
              )}
              <LayoutGrid
                className="h-5 w-5"
                strokeWidth={!savedOnly && !switcherOpen ? 2.3 : 1.75}
                aria-hidden="true"
              />
              <span
                className={`text-[12px] leading-none truncate ${
                  !savedOnly && !switcherOpen ? 'font-semibold' : 'font-normal'
                }`}
              >
                Browse
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSavedOnly(false);
                searchInputRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                });
                window.setTimeout(() => searchInputRef.current?.focus(), 220);
              }}
              className="relative flex flex-col items-center justify-center gap-0.5 h-14 min-w-0 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-text)]"
            >
              <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[12px] font-normal leading-none truncate">
                Search
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSavedOnly((prev) => !prev);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-pressed={savedOnly}
              className={`relative flex flex-col items-center justify-center gap-0.5 h-14 min-w-0 transition-colors cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-text)] ${
                savedOnly
                  ? 'text-[var(--accent-text)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              {savedOnly && (
                <span
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--accent-text)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative flex items-center justify-center">
                <Bookmark
                  className="h-5 w-5"
                  strokeWidth={savedOnly ? 2.3 : 1.75}
                  fill={savedOnly ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                {savedInSchoolCount > 0 && (
                  <span className="tabular-nums absolute -top-1.5 -right-2.5 flex min-w-[16px] h-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold text-white leading-none">
                    {savedInSchoolCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[12px] leading-none truncate ${
                  savedOnly ? 'font-semibold' : 'font-normal'
                }`}
              >
                Saved
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              aria-expanded={switcherOpen}
              className={`relative flex flex-col items-center justify-center gap-0.5 h-14 min-w-0 transition-colors cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-text)] ${
                switcherOpen
                  ? 'text-[var(--accent-text)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <SchoolIcon
                className="h-5 w-5"
                strokeWidth={switcherOpen ? 2.3 : 1.75}
                aria-hidden="true"
              />
              <span
                className={`text-[12px] leading-none truncate ${
                  switcherOpen ? 'font-semibold' : 'font-normal'
                }`}
              >
                Schools
              </span>
            </button>
          </div>
        </nav>
      )}
    </main>
  );
}

export function DirectoryClient() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto min-h-[calc(100vh-12rem)] max-w-[1160px] px-4 pt-8 pb-8 sm:px-6 sm:pt-10">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Find what you lost at school.
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-secondary)]">
              Search items turned in to your school office. No account needed.
            </p>
          </div>
          <div className="mt-8 space-y-5">
            <div className="skeleton-shimmer h-[54px] w-full rounded-xl" />
            <ItemGridSkeleton />
          </div>
        </main>
      }
    >
      <DirectoryContent />
    </Suspense>
  );
}
