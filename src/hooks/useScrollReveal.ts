import { useEffect, type DependencyList } from 'react';

/**
 * Foundation for the v7 staggered scroll reveal.
 *
 * Every element carrying `data-reveal` starts slightly lower and transparent
 * (see base.css) and receives `.is-revealed` the first time it enters the
 * viewport. `--reveal-i` on the element staggers the delay (60ms per step).
 *
 * Respects `prefers-reduced-motion` and degrades gracefully when
 * IntersectionObserver is unavailable — content is shown immediately.
 */
export function useScrollReveal(deps: DependencyList = []): void {
  // Stable single-element dep key prevents React warnings if a caller's deps array changes length.
  let depKey = '';
  try {
    depKey = JSON.stringify(deps);
  } catch {
    depKey = String(deps.length);
  }

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (elements.length === 0) return;

    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      for (const el of elements) el.classList.add('is-revealed');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );

    for (const el of elements) {
      if (el.classList.contains('is-revealed')) continue;
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [depKey]);
}
