'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';
import { BrandMark } from '@/components/shared/SiteHeader';
import type { School } from '@/types/domain';

interface QrPosterCardProps {
  school: School;
}

const emptySubscribe = () => () => {};

export function QrPosterCard({ school }: QrPosterCardProps) {
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ''
  );
  const [qrSvg, setQrSvg] = useState<string>('');
  const [qrError, setQrError] = useState(false);

  const targetUrl = origin
    ? `${origin}/?school=${encodeURIComponent(school.id)}`
    : `/?school=${encodeURIComponent(school.id)}`;

  useEffect(() => {
    let active = true;
    QRCode.toString(targetUrl, {
      type: 'svg',
      margin: 1,
      width: 240,
      color: {
        dark: '#161A1D',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((svg) => {
        if (active) {
          setQrSvg(svg);
          setQrError(false);
        }
      })
      .catch(() => {
        if (active) setQrError(true);
      });

    return () => {
      active = false;
    };
  }, [targetUrl]);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            Printable hallway poster
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
            Post near the front office, gym, or cafeteria so students can check found items from their phone.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print poster</span>
        </button>
      </div>

      {/* Print-ready hallway poster (always paper-white even inside dark mode) */}
      <div className="print-poster rounded-xl border border-[var(--border-strong)] bg-white p-8 sm:p-10 text-center max-w-lg mx-auto shadow-lg">
        <div className="inline-flex items-center gap-2 text-[#1B6B4A] font-semibold text-sm mb-5">
          <BrandMark />
          <span>{school.district}</span>
        </div>

        <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#161A1D] leading-tight">
          {`Lost something at ${school.name.trim()}?`}
        </h3>

        <p className="mt-3 text-base text-[#525A62] max-w-sm mx-auto">
          Scan to check the Lost &amp; Found — no account needed.
        </p>

        <div className="mt-7 flex justify-center">
          <div className="rounded-xl border-2 border-[#161A1D] bg-white p-3.5 w-[220px] h-[220px] flex items-center justify-center">
            {qrError ? (
              <p className="text-xs text-[#B91C1C] px-2">
                Could not generate QR code.
              </p>
            ) : qrSvg ? (
              <div
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                aria-label={`QR code linking to ${school.name} Lost and Found`}
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="w-full h-full rounded-lg bg-[#F1EFEA]" aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="mt-7 border-t border-[#161A1D]/12 pt-5 space-y-1.5 text-sm text-[#161A1D]">
          <p className="font-semibold">{school.officeLocation}</p>
          <p className="text-[#525A62] tabular-nums">{school.officeHours}</p>
          <p className="text-[12px] text-[#525A62] pt-2 break-all">
            {targetUrl}
          </p>
        </div>
      </div>
    </div>
  );
}
