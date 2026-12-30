'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  ITEM_CATEGORY_LABELS,
  type AIAnalysisResult,
  type ItemCategory,
  type ItemMode,
  type LostItem,
} from '@/types/domain';
import { useAdmin } from '@/components/admin/AdminContext';
import { compressImageFile, getTodayDateInput } from '@/components/admin/imageUtils';
import { CheckmarkDraw } from '@/components/motion/CheckmarkDraw';
import { FadeContent } from '@/components/motion/FadeContent';
import { fireCampusConfetti } from '@/components/motion/confetti';

const emptySubscribe = () => () => {};

interface DemoPreset {
  presetKey: string;
  photoUrl: string;
  label: string;
}

const DEMO_PRESETS: DemoPreset[] = [
  {
    presetKey: 'hydroflask-joe',
    photoUrl: '/items/hydroflask-joe.svg',
    label: "Water bottle ('Joe')",
  },
  {
    presetKey: 'airpod-single',
    photoUrl: '/items/airpod-single.svg',
    label: 'Single earbud',
  },
  {
    presetKey: 'navy-hoodie',
    photoUrl: '/items/navy-hoodie.svg',
    label: 'Navy hoodie',
  },
  {
    presetKey: 'id-card-warning',
    photoUrl: '/items/id-card-warning.svg',
    label: 'ID card (privacy alert)',
  },
];

const CATEGORY_OPTIONS = Object.entries(ITEM_CATEGORY_LABELS) as [ItemCategory, string][];

export default function AdminPostItemPage() {
  const { school } = useAdmin();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string>(DEMO_PRESETS[0].photoUrl);
  const [presetKey, setPresetKey] = useState<string | undefined>(DEMO_PRESETS[0].presetKey);
  const [uploadFilename, setUploadFilename] = useState<string | undefined>(undefined);
  const [uploadMimeType, setUploadMimeType] = useState<string | undefined>(undefined);
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | undefined>(undefined);
  const [compressing, setCompressing] = useState(false);

  const [hintText, setHintText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [privacyWarning, setPrivacyWarning] = useState<string | null>(null);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('water_bottles');
  const [description, setDescription] = useState('');
  const [distinctiveMarks, setDistinctiveMarks] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [foundLocation, setFoundLocation] = useState('Main Office');
  const defaultTodayDate = useSyncExternalStore(
    emptySubscribe,
    getTodayDateInput,
    () => ''
  );
  const [customFoundDate, setCustomFoundDate] = useState<string | null>(null);
  const foundDate = customFoundDate ?? defaultTodayDate;
  const [customMode, setCustomMode] = useState<ItemMode | null>(null);
  const mode: ItemMode = customMode ?? school?.defaultPickupMode ?? 'claimable';
  const [highValue, setHighValue] = useState(false);

  const [streamingAi, setStreamingAi] = useState(false);
  const streamCancelRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      streamCancelRef.current += 1;
    };
  }, []);

  const cancelAiStream = () => {
    streamCancelRef.current += 1;
    setStreamingAi(false);
  };

  /** Smoothly types out AI suggestions so auto-fill feels alive without slowing staff down. */
  async function streamAnalysisIntoForm(analysis: AIAnalysisResult) {
    const runId = ++streamCancelRef.current;
    const isCancelled = () => streamCancelRef.current !== runId;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    setCategory(analysis.category || 'other');
    setHighValue(Boolean(analysis.suggestedHighValue));
    setPrivacyWarning(analysis.privacyWarning ?? null);
    setAiGenerated(true);

    const nextTitle = analysis.title || '';
    const nextDesc = analysis.description || '';
    const nextMarks = analysis.distinctiveMarks || '';
    const nextTags = Array.isArray(analysis.tags) ? analysis.tags : [];

    if (reduced) {
      setTitle(nextTitle);
      setDescription(nextDesc);
      setDistinctiveMarks(nextMarks);
      setTags(nextTags);
      setStreamingAi(false);
      setAiNotice('Draft filled in. Review the details below and tap Publish item.');
      return;
    }

    setStreamingAi(true);
    setAiNotice('Drafting details…');
    setTitle('');
    setDescription('');
    setDistinctiveMarks('');
    setTags([]);

    const typeField = async (
      fullText: string,
      setter: (val: string) => void,
      stepChars: number,
      intervalMs: number
    ) => {
      if (!fullText) return;
      for (let i = stepChars; i < fullText.length + stepChars; i += stepChars) {
        if (isCancelled()) return;
        setter(fullText.slice(0, Math.min(i, fullText.length)));
        await new Promise((r) => window.setTimeout(r, intervalMs));
      }
    };

    await typeField(nextTitle, setTitle, 2, 22);
    if (isCancelled()) return;
    await typeField(nextDesc, setDescription, 3, 18);
    if (isCancelled()) return;
    await typeField(nextMarks, setDistinctiveMarks, 3, 18);
    if (isCancelled()) return;

    for (let i = 0; i < nextTags.length; i += 1) {
      if (isCancelled()) return;
      setTags((prev) => (prev.includes(nextTags[i]) ? prev : [...prev, nextTags[i]]));
      await new Promise((r) => window.setTimeout(r, 75));
    }

    if (!isCancelled()) {
      setStreamingAi(false);
      setAiNotice('Draft typed in. Review the details below and tap Publish item.');
    }
  }

  const [submitted, setSubmitted] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedItem, setPublishedItem] = useState<LostItem | null>(null);

  const titleInvalid = submitted && title.trim().length < 2;
  const locationInvalid = submitted && foundLocation.trim().length < 2;

  function selectDemoPreset(preset: DemoPreset) {
    cancelAiStream();
    setPhotoUrl(preset.photoUrl);
    setPresetKey(preset.presetKey);
    setUploadedDataUrl(undefined);
    setUploadFilename(`${preset.presetKey}.svg`);
    setUploadMimeType('image/svg+xml');
    setPrivacyWarning(null);
    setAiNotice(null);
    setError(null);
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    cancelAiStream();
    setError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.78);
      setPhotoUrl(compressed);
      setUploadedDataUrl(compressed);
      setPresetKey(undefined);
      setUploadFilename(file.name);
      setUploadMimeType('image/jpeg');
      setPrivacyWarning(null);
      setAiNotice('Photo ready — tap Auto-fill with AI to draft the details.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process that photo.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleAnalyze() {
    setError(null);
    setAiNotice(null);
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presetKey,
          filename: uploadFilename,
          mimeType: uploadMimeType,
          hintText: hintText.trim() || undefined,
          imageDataUrl: uploadedDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not analyze the photo right now.');
        return;
      }
      const analysis = data.analysis as AIAnalysisResult;
      void streamAnalysisIntoForm(analysis);
    } catch {
      setError('Could not reach the server to auto-fill details.');
    } finally {
      setAnalyzing(false);
    }
  }

  function addTagFromDraft() {
    const cleaned = tagDraft.trim().toLowerCase().replace(/^#+/, '');
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagDraft('');
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTagFromDraft();
    }
  }

  function removeTag(target: string) {
    setTags((prev) => prev.filter((t) => t !== target));
  }

  function resetForm() {
    cancelAiStream();
    setPublishedItem(null);
    setTitle('');
    setDescription('');
    setDistinctiveMarks('');
    setTags([]);
    setTagDraft('');
    setHintText('');
    setPrivacyWarning(null);
    setAiNotice(null);
    setAiGenerated(false);
    setHighValue(false);
    setCustomMode(null);
    setCategory('water_bottles');
    setFoundLocation('Main Office');
    setCustomFoundDate(null);
    setSubmitted(false);
    setError(null);
    selectDemoPreset(DEMO_PRESETS[0]);
  }

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);

    if (title.trim().length < 2 || foundLocation.trim().length < 2) {
      return;
    }

    const pendingTag = tagDraft.trim().toLowerCase().replace(/^#+/, '');
    const finalTags = pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;

    setPublishing(true);
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          distinctiveMarks: distinctiveMarks.trim(),
          category,
          tags: finalTags,
          photoUrl,
          mode,
          highValue,
          foundLocation: foundLocation.trim(),
          foundDate,
          aiGenerated,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not publish this item.');
        return;
      }
      setPublishedItem(data.item as LostItem);
      fireCampusConfetti();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Network error while publishing item. Please try again.');
    } finally {
      setPublishing(false);
    }
  }

  const studentFeedHref = school ? `/?school=${encodeURIComponent(school.id)}` : '/';

  if (publishedItem) {
    return (
      <FadeContent durationMs={380} className="max-w-xl mx-auto">
        <div
          role="status"
          className="card-elevated rounded-xl p-6 sm:p-8 text-center space-y-5"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <CheckmarkDraw className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Item published
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink-primary)]">
                {publishedItem.title}
              </span>{' '}
              is now visible in {school?.name ?? 'your school'}&apos;s student catalog
              {publishedItem.highValue ? ' with its photo blurred for safety.' : '.'}
            </p>
          </div>

          <div className="relative mx-auto h-40 w-52 overflow-hidden rounded-lg border hairline-border bg-[var(--bg-muted)]">
            <Image
              src={publishedItem.photoUrl}
              alt={publishedItem.title}
              fill
              unoptimized
              className="object-cover"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="w-full sm:w-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Post another item</span>
            </button>
            <Link
              href={studentFeedHref}
              className="w-full sm:w-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border hairline-border bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <span>View in student feed</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </FadeContent>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
          Post found item
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Pick a photo, tap Auto-fill with AI, verify the details, and publish.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {privacyWarning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--warn)]/30 bg-[var(--warn-soft)] px-4 py-3.5 text-sm text-[var(--warn)]"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Privacy check</p>
            <p className="mt-0.5 text-[13px] leading-relaxed">{privacyWarning}</p>
          </div>
        </div>
      )}

      <form onSubmit={handlePublish} noValidate className="space-y-6">
        {/* Step 1: Photo & AI Auto-Fill */}
        <section className="card-elevated rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="relative h-48 sm:h-44 sm:w-56 shrink-0 overflow-hidden rounded-xl border hairline-border bg-[var(--bg-muted)]">
              <Image
                src={photoUrl}
                alt="Selected item preview"
                fill
                unoptimized
                className="object-cover"
              />
            </div>

            <div className="flex-1 flex flex-col justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Item photo
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  Keep faces, full ID numbers, and phone numbers out of frame.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  ref={fileInputRef}
                  id="item-photo-input"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                />
                <label
                  htmlFor="item-photo-input"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                >
                  <Camera className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>{compressing ? 'Resizing photo…' : 'Take or upload photo'}</span>
                </label>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="sr-only"
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Sample Demo Photos strip */}
          <div className="pt-4 border-t hairline-border">
            <p className="text-[13px] font-semibold text-[var(--ink-primary)] mb-2.5">
              Or try a sample photo
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DEMO_PRESETS.map((preset) => {
                const selected = presetKey === preset.presetKey && !uploadedDataUrl;
                return (
                  <button
                    key={preset.presetKey}
                    type="button"
                    onClick={() => selectDemoPreset(preset)}
                    className={`rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'hairline-border bg-[var(--bg-ground)] hover:bg-[var(--bg-muted)]'
                    }`}
                  >
                    <div className="relative h-16 w-full overflow-hidden rounded-md bg-[var(--bg-surface)] mb-1.5">
                      <Image
                        src={preset.photoUrl}
                        alt={preset.label}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <span
                      className={`block text-[12px] leading-snug ${
                        selected
                          ? 'font-semibold text-[var(--accent)]'
                          : 'font-normal text-[var(--ink-primary)]'
                      }`}
                    >
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional AI hint + Auto-fill CTA */}
          <div className="pt-4 border-t hairline-border space-y-3">
            <div>
              <label
                htmlFor="ai-hint"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Optional note for AI
              </label>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                Example: blue bottle found near gym.
              </p>
              <input
                id="ai-hint"
                type="text"
                value={hintText}
                onChange={(e) => setHintText(e.target.value)}
                placeholder="Optional note for AI — e.g. blue bottle found near gym"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={analyzing || compressing || streamingAi}
                onClick={() => void handleAnalyze()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-text)]/30 px-5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {analyzing
                    ? 'Analyzing photo…'
                    : streamingAi
                      ? 'Typing suggestions…'
                      : 'Auto-fill with AI'}
                </span>
              </button>
              {aiNotice && (
                <p className="text-[13px] text-[var(--ink-secondary)]">{aiNotice}</p>
              )}
            </div>
          </div>
        </section>

        {/* Step 2: Editable Item Details */}
        <section className="card-elevated rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Item details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="post-title"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Title
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => {
                  if (streamingAi) cancelAiStream();
                  setTitle(e.target.value);
                }}
                data-invalid={titleInvalid ? 'true' : undefined}
                placeholder="Blue Insulated Water Bottle"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
              {titleInvalid && (
                <p className="field-error-text">Please enter a short item title.</p>
              )}
            </div>

            <div>
              <label
                htmlFor="post-category"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Category
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
              >
                {CATEGORY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-date"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Found date
              </label>
              <input
                id="post-date"
                type="date"
                value={foundDate}
                onChange={(e) => setCustomFoundDate(e.target.value)}
                className="field-input tabular-nums w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-location"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Where it was found
              </label>
              <input
                id="post-location"
                type="text"
                required
                value={foundLocation}
                onChange={(e) => setFoundLocation(e.target.value)}
                data-invalid={locationInvalid ? 'true' : undefined}
                placeholder="Main Office"
                className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
              {locationInvalid && (
                <p className="field-error-text">Please enter where this item was found.</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-description"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Public description
              </label>
              <textarea
                id="post-description"
                rows={2}
                value={description}
                onChange={(e) => {
                  if (streamingAi) cancelAiStream();
                  setDescription(e.target.value);
                }}
                placeholder="Color, size, or general condition"
                className="field-input w-full rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-marks"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Distinctive marks
              </label>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                Stickers, initials, or scratches. Hidden from students when High-Value Item is on.
              </p>
              <textarea
                id="post-marks"
                rows={2}
                value={distinctiveMarks}
                onChange={(e) => {
                  if (streamingAi) cancelAiStream();
                  setDistinctiveMarks(e.target.value);
                }}
                placeholder="Handwritten name, sticker, or small scratch"
                className="field-input w-full rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="post-tag-input"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Search tags
              </label>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
                Press Enter after each tag to help students find this item.
              </p>
              <div className="flex gap-2">
                <input
                  id="post-tag-input"
                  type="text"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="Add tag (e.g. blue, hydro flask)"
                  className="field-input flex-1 min-w-0 min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
                />
                <button
                  type="button"
                  onClick={addTagFromDraft}
                  className="min-h-[44px] shrink-0 rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                >
                  Add
                </button>
              </div>
              {tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="fade-content inline-flex items-center gap-1 rounded-full bg-[var(--bg-muted)] px-3 py-1 text-[13px] text-[var(--ink-primary)]"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="flex h-5 w-5 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--ink-primary)]/10 hover:text-[var(--ink-primary)] cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Step 3: Pickup & Privacy Controls */}
        <section className="card-elevated rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <span className="block text-sm font-semibold text-[var(--ink-primary)] mb-2">
              Pickup mode
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--bg-muted)] p-1 max-w-sm">
              <button
                type="button"
                aria-pressed={mode === 'info_only'}
                onClick={() => setCustomMode('info_only')}
                className={`min-h-[42px] rounded-md text-sm transition-colors cursor-pointer ${
                  mode === 'info_only'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Info Only
              </button>
              <button
                type="button"
                aria-pressed={mode === 'claimable'}
                onClick={() => setCustomMode('claimable')}
                className={`min-h-[42px] rounded-md text-sm transition-colors cursor-pointer ${
                  mode === 'claimable'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Allow Claim
              </button>
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-xl border hairline-border bg-[var(--bg-ground)] p-4">
            <div className="min-w-0">
              <label
                htmlFor="high-value-toggle"
                className="block text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                High-Value Item
              </label>
              <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                Blurs photo and hides distinctive marks from public search. Claimant must prove ownership at pickup.
              </p>
            </div>
            <button
              id="high-value-toggle"
              type="button"
              role="switch"
              aria-checked={highValue}
              onClick={() => setHighValue((prev) => !prev)}
              className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                highValue ? 'bg-[var(--accent)]' : 'bg-[var(--ink-secondary)]/30'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  highValue ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <button
            type="submit"
            disabled={publishing}
            className="w-full min-h-[50px] rounded-xl bg-[var(--accent)] px-6 text-base font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
          >
            {publishing ? 'Publishing…' : 'Publish item'}
          </button>
        </section>
      </form>
    </div>
  );
}
