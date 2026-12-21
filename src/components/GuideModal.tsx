import React, { useRef } from 'react';
import { BookOpen, Compass, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface GuideModalProps {
  open: boolean;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onOpenTemplates: () => void;
  onStartTour: () => void;
}

const steps = [
  {
    num: '01',
    title: 'Put your details in',
    body: 'Work through the sheet on the left, or paste a resume and let the parser fill what it can. Every field can be edited afterwards.',
  },
  {
    num: '02',
    title: 'Choose a layout',
    body: 'Open the template gallery. Every layout uses the same sheet, so you can switch as often as you like without losing your work.',
  },
  {
    num: '03',
    title: 'Set the accent',
    body: 'Each template has its own palette. Adjust the accent in the Tools panel to make the layout yours.',
  },
  {
    num: '04',
    title: 'Export a file',
    body: 'Download a single HTML file with everything inline, or export a printable PDF resume. Host the HTML on any static server.',
  },
];

export const GuideModal: React.FC<GuideModalProps> = ({
  open,
  triggerRef,
  onClose,
  onOpenTemplates,
  onStartTour,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    triggerRef,
    onClose,
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[4px] border border-line-strong bg-surface text-ink shadow-[0_28px_70px_-24px_rgba(27,25,21,0.4)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <h2 id="studio-guide-title" className="font-display text-3xl leading-none text-ink">
              Using the studio
            </h2>
            <p className="mt-2 text-sm text-muted">Four things to know before you start.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="-mr-1 inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-5 py-5 text-sm text-ink-soft sm:px-7 sm:py-6">
          <p className="max-w-prose leading-relaxed">
            FolioForge is a single-page portfolio editor. Your edits are saved in this browser, and
            exports are plain files you own. Nothing is uploaded to a server.
          </p>

          <div className="grid grid-cols-1 gap-x-8 gap-y-5 border-t border-line pt-5 sm:grid-cols-2">
            {steps.map((step) => (
              <div key={step.num}>
                <span className="font-mono text-[11px] tabular-nums text-accent">{step.num}</span>
                <h3 className="mt-1 text-sm font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.body}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-line pt-5 text-[13px] leading-relaxed text-muted">
            <p>
              <kbd className="rounded-[2px] border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] text-ink-soft">
                Ctrl K
              </kbd>{' '}
              opens the command palette for actions, tabs, and templates.{' '}
              <kbd className="rounded-[2px] border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] text-ink-soft">
                Ctrl Z
              </kbd>{' '}
              undoes the last change and{' '}
              <kbd className="rounded-[2px] border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] text-ink-soft">
                Ctrl S
              </kbd>{' '}
              exports the current HTML.
            </p>
            <p className="mt-2">
              Motion in the 3D scenes follows your system's reduced-motion setting, and the preview
              can be paused at any time.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartTour();
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[2px] text-sm font-medium text-accent underline decoration-accent/35 underline-offset-4 transition-colors hover:decoration-accent"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              Take the tour
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTemplates();
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[2px] text-sm text-ink-soft underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Browse templates
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] bg-accent px-4 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
