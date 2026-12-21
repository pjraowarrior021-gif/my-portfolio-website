import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Sparkles, X } from 'lucide-react';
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
        className="rounded-2xl border border-[#2DD4BF]/50 bg-[#0B0D10]/95 p-4 text-[#F5F2EB] shadow-2xl backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#2DD4BF]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              STEP {stepIdx + 1} OF {steps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided tour"
            className="cursor-pointer rounded p-1 text-[#9AA3AF] hover:bg-[#1E1E24] hover:text-[#F5F2EB]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#27272A]">
          <div
            className="h-full bg-[#2DD4BF] transition-all duration-300"
            style={{ width: `${((stepIdx + 1) / steps.length) * 100}%` }}
          />
        </div>

        <h3 id="guided-tour-title" className="mt-3 text-sm font-bold text-[#F5F2EB]">
          {current.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#9AA3AF]">{current.description}</p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={current.onAction}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {current.actionLabel}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-md border border-[#27272A] bg-[#13161C] px-2.5 py-1 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-md bg-[#2DD4BF] px-3 py-1 text-xs font-semibold text-[#04201C] hover:opacity-90"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-md bg-[#2DD4BF] px-3 py-1 text-xs font-semibold text-[#04201C] hover:opacity-90"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
