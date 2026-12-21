export function preferReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function withViewTransition(update: () => void): void {
  if (typeof document === 'undefined') {
    update();
    return;
  }
  if (
    typeof document.startViewTransition !== 'function' ||
    preferReducedMotion() ||
    document.hidden
  ) {
    update();
    return;
  }
  try {
    document.startViewTransition(() => update());
  } catch {
    update();
  }
}
