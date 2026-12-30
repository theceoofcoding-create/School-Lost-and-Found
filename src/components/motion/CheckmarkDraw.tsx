interface CheckmarkDrawProps {
  className?: string;
}

/**
 * Animated SVG checkmark stroke draw-in for Peak-End confirmation states.
 */
export function CheckmarkDraw({ className = 'h-7 w-7' }: CheckmarkDrawProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`check-draw-icon ${className}`}
    >
      <circle
        cx="14"
        cy="14"
        r="12"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.22"
      />
      <path
        d="M8.5 14.5L12.2 18.2L19.8 10.4"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="check-draw-path"
      />
    </svg>
  );
}
