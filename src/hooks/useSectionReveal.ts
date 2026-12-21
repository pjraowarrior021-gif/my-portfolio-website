import { useEffect } from 'react';

interface SectionRevealOptions {
  enabled?: boolean;
  root?: HTMLElement | null;
}

export function useSectionReveal(
  rootRef: React.RefObject<HTMLElement | null>,
  refreshKey: string,
  { enabled = true, root = null }: SectionRevealOptions = {}
): void {
  useEffect(() => {
    if (!enabled) return;
    const container = rootRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const nodes = Array.from(container.querySelectorAll<HTMLElement>('.reveal'));
    if (nodes.length === 0) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }

    nodes.forEach((node) => {
      if (!node.classList.contains('is-visible')) node.classList.add('reveal-ready');
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { root, rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );

    nodes.forEach((node) => {
      if (!node.classList.contains('is-visible')) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [rootRef, refreshKey, enabled, root]);
}
