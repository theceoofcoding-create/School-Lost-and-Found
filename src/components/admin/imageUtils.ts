/**
 * Compresses an uploaded image file client-side via Canvas to keep uploads
 * fast and reliable on congested school Wi-Fi networks.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 900,
  quality = 0.78
): Promise<string> {
  // Read file into a data URL first
  const sourceDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  // Load into an HTMLImageElement to measure dimensions and re-encode as JPEG
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported image format. Please choose a JPG, PNG, or WebP photo.'));
    el.src = sourceDataUrl;
  });

  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  const scale = naturalWidth > maxWidth ? maxWidth / naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return sourceDataUrl;
  }

  // Paint a warm neutral base so transparent PNGs flatten cleanly as JPEG
  ctx.fillStyle = '#F8F7F4';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Formats an ISO or YYYY-MM-DD date string into a concise human label.
 */
export function formatShortDate(dateValue: string): string {
  if (!dateValue) return '—';
  // Handle pure YYYY-MM-DD without timezone drift
  const datePart = dateValue.includes('T') ? dateValue : `${dateValue}T12:00:00`;
  const parsed = new Date(datePart);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Returns today's local date in YYYY-MM-DD format for <input type="date">.
 */
export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Calculates how many whole days ago a date occurred.
 */
export function daysSince(dateValue: string): number {
  const datePart = dateValue.includes('T') ? dateValue : `${dateValue}T12:00:00`;
  const parsed = new Date(datePart);
  if (Number.isNaN(parsed.getTime())) return 0;
  const diffMs = Date.now() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}
