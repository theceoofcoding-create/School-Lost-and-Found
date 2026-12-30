'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  ITEM_CATEGORY_LABELS,
  type ItemCategory,
  type ItemMode,
  type LostItem,
} from '@/types/domain';

interface EditItemModalProps {
  item: LostItem | null;
  onClose: () => void;
  onSaved: (updated: LostItem) => void;
}

const CATEGORY_OPTIONS = Object.entries(ITEM_CATEGORY_LABELS) as [ItemCategory, string][];

function EditItemForm({
  item,
  onClose,
  onSaved,
}: {
  item: LostItem;
  onClose: () => void;
  onSaved: (updated: LostItem) => void;
}) {
  const [title, setTitle] = useState(item.title);
  const [category, setCategory] = useState<ItemCategory>(item.category);
  const [description, setDescription] = useState(item.description);
  const [distinctiveMarks, setDistinctiveMarks] = useState(item.distinctiveMarks);
  const [foundLocation, setFoundLocation] = useState(item.foundLocation);
  const [foundDate, setFoundDate] = useState(item.foundDate.slice(0, 10));
  const [tagsText, setTagsText] = useState(item.tags.join(', '));
  const [mode, setMode] = useState<ItemMode>(item.mode);
  const [highValue, setHighValue] = useState(item.highValue);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [saving, onClose]);

  const titleInvalid = submitted && title.trim().length < 2;
  const locationInvalid = submitted && foundLocation.trim().length < 2;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);

    if (title.trim().length < 2 || foundLocation.trim().length < 2) {
      return;
    }

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    setSaving(true);
    try {
      const res = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          description: description.trim(),
          distinctiveMarks: distinctiveMarks.trim(),
          foundLocation: foundLocation.trim(),
          foundDate,
          tags: Array.from(new Set(parsedTags)),
          mode,
          highValue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save item changes.');
        return;
      }
      onSaved(data.item as LostItem);
    } catch {
      setError('Network error while saving changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-item-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="card-elevated w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-xl">
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[var(--border-strong)] sm:hidden"
        />
        <div className="sticky top-0 z-10 flex items-center justify-between border-b hairline-border bg-[var(--bg-surface)] px-5 py-4">
          <h2 id="edit-item-title" className="text-lg font-semibold text-[var(--ink-primary)]">
            Edit item
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close edit drawer"
            className="flex h-11 w-11 -mr-2 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="edit-title"
              className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
            >
              Item title
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-invalid={titleInvalid ? 'true' : undefined}
              className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
            />
            {titleInvalid && (
              <p className="field-error-text">Please enter a short item title.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-category"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Category
              </label>
              <select
                id="edit-category"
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
                htmlFor="edit-found-date"
                className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
              >
                Found date
              </label>
              <input
                id="edit-found-date"
                type="date"
                value={foundDate}
                onChange={(e) => setFoundDate(e.target.value)}
                className="field-input tabular-nums w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-location"
              className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
            >
              Where it was found
            </label>
            <input
              id="edit-location"
              type="text"
              required
              value={foundLocation}
              onChange={(e) => setFoundLocation(e.target.value)}
              data-invalid={locationInvalid ? 'true' : undefined}
              className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
            />
            {locationInvalid && (
              <p className="field-error-text">Please enter where this item was found.</p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-description"
              className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5"
            >
              Public description
            </label>
            <textarea
              id="edit-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="field-input w-full rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="edit-marks"
              className="block text-sm font-semibold text-[var(--ink-primary)]"
            >
              Distinctive marks
            </label>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
              Hidden from public search when High-Value Item is turned on.
            </p>
            <textarea
              id="edit-marks"
              rows={2}
              value={distinctiveMarks}
              onChange={(e) => setDistinctiveMarks(e.target.value)}
              className="field-input w-full rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="edit-tags"
              className="block text-sm font-semibold text-[var(--ink-primary)]"
            >
              Search tags
            </label>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 mb-1.5">
              Separate words with commas.
            </p>
            <input
              id="edit-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="field-input w-full min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-[var(--ink-primary)] mb-2">
              Pickup mode
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
              <button
                type="button"
                onClick={() => setMode('info_only')}
                className={`min-h-[40px] rounded-md text-sm transition-colors cursor-pointer ${
                  mode === 'info_only'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Info Only
              </button>
              <button
                type="button"
                onClick={() => setMode('claimable')}
                className={`min-h-[40px] rounded-md text-sm transition-colors cursor-pointer ${
                  mode === 'claimable'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Allow Claim
              </button>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-lg border hairline-border bg-[var(--bg-ground)] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={highValue}
              onChange={(e) => setHighValue(e.target.checked)}
              className="mt-0.5 h-5 w-5 accent-[#1B6B4A] rounded cursor-pointer"
            />
            <span>
              <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                High-value item
              </span>
              <span className="block text-[13px] text-[var(--ink-secondary)] mt-0.5">
                Blurs photo and hides distinctive marks from public search. Claimant must prove ownership at pickup.
              </span>
            </span>
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t hairline-border">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] rounded-lg border hairline-border bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditItemModal({ item, onClose, onSaved }: EditItemModalProps) {
  if (!item) return null;
  return <EditItemForm key={item.id} item={item} onClose={onClose} onSaved={onSaved} />;
}
