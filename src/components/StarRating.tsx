import type { CSSProperties } from 'react';

/**
 * KHUTWA star rating (v7) — five vector stars, half-steps supported.
 * Pure CSS fractional fill: an overlay row of filled stars clips to the rating.
 */
interface StarRatingProps {
  value: number; // 0 .. 5 (half stars supported)
  size?: number;
  label?: string;
}

const STAR_PATH =
  'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';

export function StarRating({ value, size = 14, label }: StarRatingProps) {
  const filled = Math.max(0, Math.min(5, value));
  const fillPercent = Math.round((filled / 5) * 100);
  const starStyle: CSSProperties = { width: size, height: size };

  return (
    <span className="star-rating" aria-label={label ?? `${value} / 5`} aria-hidden={!label ? 'true' : undefined}>
      <span className="star-row star-row-base" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <svg key={i} className="star" style={starStyle} viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d={STAR_PATH} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ))}
      </span>
      <span
        className="star-row star-row-fill"
        style={{ width: `${fillPercent}%` } as CSSProperties}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <svg key={i} className="star" style={starStyle} viewBox="0 0 24 24" fill="currentColor">
            <path d={STAR_PATH} />
          </svg>
        ))}
      </span>
    </span>
  );
}
