import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Binds Lenis smooth scrolling + GSAP ScrollTrigger to a scrollable container
 * and cleanly destroys both instances when the active template unmounts or switches.
 */
export function useLenisScrollTrigger(
  containerRef: React.RefObject<HTMLElement | null>,
  templateSlug: string,
  reducedMotion: boolean
): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setProgress(0);

    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!reducedMotion) {
      lenis = new Lenis({
        wrapper: el,
        content: el.firstElementChild as HTMLElement | undefined,
        duration: 1.05,
        smoothWheel: true,
      });

      lenis.on('scroll', () => {
        ScrollTrigger.update();
      });

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    const trigger = ScrollTrigger.create({
      scroller: el,
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        setProgress(self.progress);
      },
    });

    const onScrollFallback = () => {
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      setProgress(Math.min(1, Math.max(0, el.scrollTop / max)));
    };
    el.addEventListener('scroll', onScrollFallback, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', onScrollFallback);
      trigger.kill();
      lenis?.destroy();
    };
  }, [containerRef, templateSlug, reducedMotion]);

  return progress;
}
