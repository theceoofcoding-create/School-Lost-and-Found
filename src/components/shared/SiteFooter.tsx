'use client';

import Link from 'next/link';
import { useState } from 'react';
import { RequestSchoolModal } from './RequestSchoolModal';

interface SiteFooterProps {
  /** If provided, clicking "Request Your School" delegates to parent modal state. */
  onRequestSchool?: () => void;
}

export function SiteFooter({ onRequestSchool }: SiteFooterProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const handleRequestClick = () => {
    if (onRequestSchool) {
      onRequestSchool();
    } else {
      setModalOpen(true);
    }
  };

  return (
    <>
      <footer className="mt-16 border-t border-[var(--border-hairline)] bg-[var(--bg-ground)] no-print">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--ink-secondary)]"
          >
            <Link
              href="/privacy"
              className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--ink-primary)]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--ink-primary)]"
            >
              Terms
            </Link>
            <button
              type="button"
              onClick={handleRequestClick}
              className="inline-flex min-h-[36px] items-center text-left transition-colors hover:text-[var(--ink-primary)]"
            >
              Request Your School
            </button>
            <Link
              href="/login"
              className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--ink-primary)]"
            >
              Staff Sign In
            </Link>
          </nav>

          <p className="text-sm text-[var(--ink-secondary)]">
            Local storage only · No tracking cookies · Built with Tech Innovators of America
          </p>
        </div>
      </footer>

      {!onRequestSchool && (
        <RequestSchoolModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}
