import React, { useState } from 'react';
import { Check, Download, FileText, RotateCcw, X } from 'lucide-react';

export interface QuickStartState {
  dismissed: boolean;
  stepsDone: {
    editSheet: boolean;
    customizeTheme: boolean;
    exportSite: boolean;
  };
}

interface QuickStartBarProps {
  state: QuickStartState;
  canUndoReplace: boolean;
  onStepEditSheet: () => void;
  onStepCustomizeTheme: () => void;
  onStepExportHost: () => void;
  onPasteResume: () => void;
  onExportJsonFirst: () => void;
  onConfirmReplaceSample: () => void;
  onUndoReplace: () => void;
  onDismiss: () => void;
}

export const QuickStartBar: React.FC<QuickStartBarProps> = ({
  state,
  canUndoReplace,
  onStepEditSheet,
  onStepCustomizeTheme,
  onStepExportHost,
  onPasteResume,
  onExportJsonFirst,
  onConfirmReplaceSample,
  onUndoReplace,
  onDismiss,
}) => {
  const [confirmingReplace, setConfirmingReplace] = useState(false);

  if (state.dismissed) return null;

  const steps = [
    {
      num: 1,
      label: 'Edit Sheet',
      done: state.stepsDone.editSheet,
      onClick: onStepEditSheet,
    },
    {
      num: 2,
      label: 'Customize 3D Theme',
      done: state.stepsDone.customizeTheme,
      onClick: onStepCustomizeTheme,
    },
    {
      num: 3,
      label: 'Export & Host Free 24/7',
      done: state.stepsDone.exportSite,
      onClick: onStepExportHost,
    },
  ];

  return (
    <div
      role="region"
      aria-label="Quick start guide"
      className="shrink-0 border-b border-white/10 bg-[#0F1217] px-3 py-1.5 text-xs text-[#E8EAED] md:flex md:h-11 md:max-h-11 md:items-center md:justify-between md:py-0 md:px-4"
    >
      {confirmingReplace ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#F5F2EB]">
            Replace sample data with a blank sheet?
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onExportJsonFirst}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded border border-[#27272A] bg-[#141417] px-2.5 py-1 text-[11px] font-medium text-[#F5F2EB] hover:bg-[#1E1E24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px]"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
              Export JSON First
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmReplaceSample();
                setConfirmingReplace(false);
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded bg-[#2DD4BF] px-2.5 py-1 text-[11px] font-semibold text-[#04201C] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px]"
            >
              Confirm Replace
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReplace(false)}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded border border-[#27272A] px-2.5 py-1 text-[11px] text-[#B5B0A6] hover:text-[#F5F2EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px]"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {/* 3-Step Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((step) => (
              <button
                key={step.num}
                type="button"
                onClick={step.onClick}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px] ${
                  step.done
                    ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                    : 'border-[#27272A] bg-[#141417] text-[#F5F2EB] hover:bg-[#1E1E24]'
                }`}
              >
                <span
                  className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold tabular-nums ${
                    step.done
                      ? 'bg-[#2DD4BF] text-[#04201C]'
                      : 'bg-[#27272A] text-[#F5F2EB]'
                  }`}
                >
                  {step.done ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : step.num}
                </span>
                <span className="hidden sm:inline">{step.label}</span>
                <span className="sm:hidden">{step.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* Right Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onPasteResume}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px]"
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              Import Resume / Bio
            </button>

            {canUndoReplace ? (
              <button
                type="button"
                onClick={onUndoReplace}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Undo Replace
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReplace(true)}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[#27272A] bg-[#141417] px-2.5 py-1 text-[11px] font-medium text-[#B5B0A6] hover:text-[#F5F2EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px]"
              >
                Replace Sample With My Info
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss quick start bar"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md border border-transparent text-[#B5B0A6] hover:bg-[#1E1E24] hover:text-[#F5F2EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:min-h-[30px] md:min-w-[30px]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
