import type { LogoArtwork } from './logo-paths';
import { LOGO_FULL, LOGO_MARK } from './logo-paths';

export type LogoVariant = 'full' | 'mark';

interface LogoProps {
  /** `full` = complete lockup (calligraphic sneaker + KHUTWA + tagline); `mark` = sneaker mark only */
  variant?: LogoVariant;
  /** Rendered height in px; width follows the artwork's aspect ratio */
  height?: number;
  className?: string;
  /** Accessible name when the logo stands alone (defaults to "KHUTWA — خطوة") */
  title?: string;
  /** Hide from assistive tech when the surrounding control already names the brand */
  decorative?: boolean;
}

const ARTWORK: Record<LogoVariant, LogoArtwork> = {
  full: LOGO_FULL,
  mark: LOGO_MARK,
};

/**
 * KHUTWA logo — the calligraphic sneaker lockup traced as pure SVG
 * paths. It carries no colours of its own: ink and accent come from the
 * identity tokens (charcoal ink + bronze sole), so the logo is part of the
 * identity system and carries no private colours.
 */
export function Logo({
  variant = 'full',
  height = 48,
  className,
  title,
  decorative = false,
}: LogoProps) {
  const art = ARTWORK[variant];
  const width = Math.round((height * art.width * 100) / art.height) / 100;
  const classes = ['logo', `logo--${variant}`, className].filter(Boolean).join(' ');

  return (
    <svg
      viewBox={art.viewBox}
      width={width}
      height={height}
      className={classes}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : (title ?? 'KHUTWA — خطوة')}
      focusable="false"
    >
      <path className="logo-ink" d={art.inkD} fillRule="evenodd" />
      <path className="logo-sole" d={art.soleD} fillRule="evenodd" />
    </svg>
  );
}
