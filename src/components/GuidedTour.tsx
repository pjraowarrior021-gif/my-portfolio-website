import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

export interface TourStep {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

interface GuidedTourProps {
  open: boolean;
  steps: TourStep[];
  onClose: () => void;
}

export const GuidedTour: React.FC<GuidedTourProps> = ({ open, steps, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    open,
    containerRef: cardRef,
    onClose,
  });

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open]);

  if (!open || steps.length === 0) return null;

  const current = steps[Math.min(stepIdx, steps.length - 1)];
  const isLast = stepIdx >= steps.length - 1;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm"
      role="dialog"
      aria-modal="false"
      aria-labelledby="guided-tour-title"
    >
      <div
        ref={cardRef}
        className="rounded-[4px] border border-line-strong bg-surface p-5 text-ink shadow-[0_24px_60px_-20px_rgba(27,25,21,0.38)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] tabular-nums text-muted">
            Step {stepIdx + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided tour"
            className="-mr-1.5 -mt-1.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 h-[2px] w-full bg-line" aria-hidden="true">
          <div
            className="h-full bg-accent"
            style={{ width: `${((stepIdx + 1) / steps.length) * 100}%` }}
          />
        </div>

        <div aria-live="polite">
          <h3 id="guided-tour-title" className="mt-4 font-display text-2xl leading-tight text-ink">
            {current.title}
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{current.description}</p>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={current.onAction}
            className="inline-flex min-h-[36px] cursor-pointer items-center text-xs font-medium text-accent underline decoration-accent/35 underline-offset-4 transition-colors hover:decoration-accent"
          >
            {current.actionLabel}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] px-1.5 text-xs text-ink-soft transition-colors hover:text-ink disabled:cursor-default disabled:text-faint"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3.5 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Finish
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3.5 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              Next
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
