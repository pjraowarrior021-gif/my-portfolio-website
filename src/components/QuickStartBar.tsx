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

const textButton =
  'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] px-1.5 text-xs text-ink-soft transition-colors hover:text-accent';
const quietButton =
  'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] border border-line bg-surface px-2.5 text-xs text-ink-soft transition-colors hover:border-line-strong hover:text-ink';
const primaryButton =
  'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover';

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
      label: 'Fill in your sheet',
      done: state.stepsDone.editSheet,
      onClick: onStepEditSheet,
    },
    {
      num: 2,
      label: 'Choose a template',
      done: state.stepsDone.customizeTheme,
      onClick: onStepCustomizeTheme,
    },
    {
      num: 3,
      label: 'Export your site',
      done: state.stepsDone.exportSite,
      onClick: onStepExportHost,
    },
  ];

  return (
    <div
      role="region"
      aria-label="Getting started"
      className="shrink-0 border-b border-line bg-paper-deep/70 px-4 py-1.5 text-xs text-ink md:px-5"
    >
      {confirmingReplace ? (
        <div className="flex min-h-[40px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <p className="text-xs text-ink-soft">
            Replace the sample content with a blank sheet?
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onExportJsonFirst} className={quietButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON first
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmReplaceSample();
                setConfirmingReplace(false);
              }}
              className={primaryButton}
            >
              Replace sample
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReplace(false)}
              className={textButton}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[40px] flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
            <span className="hidden text-[11px] text-muted lg:inline">Get started</span>
            {steps.map((step) => (
              <button
                key={step.num}
                type="button"
                onClick={step.onClick}
                aria-label={`Step ${step.num}: ${step.label}${step.done ? ' (done)' : ''}`}
                className={`group inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs transition-colors ${
                  step.done ? 'text-muted hover:text-ink' : 'text-ink-soft hover:text-accent'
                }`}
              >
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    step.done ? 'text-muted' : 'text-accent'
                  }`}
                  aria-hidden="true"
                >
                  {step.num}
                </span>
                <span className={step.done ? 'underline decoration-line-strong underline-offset-2' : ''}>
                  {step.label}
                </span>
                {step.done && <Check className="h-3 w-3 text-accent" aria-hidden="true" />}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button type="button" onClick={onPasteResume} className={textButton}>
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Paste résumé
            </button>

            {canUndoReplace ? (
              <button type="button" onClick={onUndoReplace} className={textButton}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Undo replace
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReplace(true)}
                className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[2px] text-xs text-muted underline decoration-line-strong underline-offset-[3px] transition-colors hover:text-ink"
              >
                Start with a blank sheet
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss getting started bar"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
