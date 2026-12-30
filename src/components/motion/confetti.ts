/**
 * Lightweight, dependency-free confetti burst in the Warm Paper & Campus Forest palette.
 * Respects `prefers-reduced-motion: reduce` and cleans up its overlay canvas automatically.
 */

const DARK_PALETTE = [
  '#2FA374', // Vibrant sage emerald
  '#4CC992', // Soft mint accent
  '#6EE7B7', // Light eucalyptus
  '#F59E0B', // Warm amber
  '#FCD34D', // Soft gold
  '#F2F4F7', // Crisp light ink
];

const LIGHT_PALETTE = [
  '#1B6B4A', // Campus Forest accent
  '#2E8B63', // Fresh sage green
  '#6EB694', // Soft mint sage
  '#D97706', // Warm amber
  '#F59E0B', // Soft gold
  '#161A1D', // Deep ink
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  width: number;
  height: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  shape: 'rect' | 'circle';
  alpha: number;
}

export function fireCampusConfetti(originEl?: HTMLElement | null): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let originX = vw / 2;
  let originY = vh * 0.28;
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.confetti = 'campus';
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  document.body.appendChild(canvas);

  const isLight = document.documentElement.dataset.theme === 'light';
  const palette = isLight ? LIGHT_PALETTE : DARK_PALETTE;
  const count = 48;
  const particles: Particle[] = Array.from({ length: count }, (_, i) => {
    const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
    const speed = 5 + Math.random() * 8.5;
    const isCircle = i % 3 === 0;
    return {
      x: originX + (Math.random() - 0.5) * 18,
      y: originY + (Math.random() - 0.5) * 10,
      vx: Math.cos(spreadAngle) * speed,
      vy: Math.sin(spreadAngle) * speed - 2.2,
      size: 4 + Math.random() * 3,
      width: 6 + Math.random() * 5,
      height: 3.5 + Math.random() * 3,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.28,
      color: palette[i % palette.length],
      shape: isCircle ? 'circle' : 'rect',
      alpha: 1,
    };
  });

  const durationMs = 1150;
  const start = performance.now();
  let rafId = 0;

  const frame = (now: number) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / durationMs, 1);

    ctx.clearRect(0, 0, vw, vh);

    for (const p of particles) {
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.24;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;
      p.alpha = progress > 0.62 ? Math.max(0, 1 - (progress - 0.62) / 0.38) : 1;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
      }
      ctx.restore();
    }

    if (progress < 1) {
      rafId = window.requestAnimationFrame(frame);
    } else {
      window.cancelAnimationFrame(rafId);
      canvas.remove();
    }
  };

  rafId = window.requestAnimationFrame(frame);
}
