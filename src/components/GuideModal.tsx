import React, { useRef } from 'react';
import { BookOpen, Camera, Compass, Download, Layers, Rocket, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface GuideModalProps {
  open: boolean;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onOpenTemplates: () => void;
  onStartTour: () => void;
}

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#27272A] bg-[#0B0D10] text-[#F5F2EB] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#27272A] bg-[#13161C] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h2 id="studio-guide-title" className="text-sm font-bold text-[#F5F2EB]">
              How to Use FolioForge 3D
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md text-[#9AA3AF] hover:bg-[#1E1E24] hover:text-[#F5F2EB] sm:min-h-[32px] sm:min-w-[32px]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5 text-xs leading-relaxed text-[#D4D4D8]">
          <div className="rounded-xl border border-[#27272A] bg-[#13161C] p-4">
            <p className="font-semibold text-[#F5F2EB]">Why this studio is built for you</p>
            <p className="mt-1 text-[#9AA3AF]">
              FolioForge 3D turns a single structured data sheet and your photo into 32 distinct,
              interactive 3D portfolio worlds. Everything runs 100% locally in your browser with zero
              subscription fees, zero account lock-in, and one-click export to host free 24/7.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#27272A] bg-[#13161C] p-4">
              <div className="flex items-center gap-2 font-semibold text-[#F5F2EB]">
                <Camera className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>1. Add Your Photo & Info</span>
              </div>
              <p className="mt-1.5 text-[#9AA3AF]">
                Click <strong>Add Photo</strong> directly under the 3D stage (or in the Profile tab)
                to animate your portrait inside every template. Use <strong>Paste Resume / Bio</strong> to
                auto-fill your sheet in seconds.
              </p>
            </div>

            <div className="rounded-xl border border-[#27272A] bg-[#13161C] p-4">
              <div className="flex items-center gap-2 font-semibold text-[#F5F2EB]">
                <Layers className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>2. Pick a Photo 3D World</span>
              </div>
              <p className="mt-1.5 text-[#9AA3AF]">
                Press <kbd className="rounded border border-[#27272A] px-1 py-0.5 font-mono text-[10px]">Ctrl+K</kbd> or
                click the template button in the header to browse 32 unique photo animations, each with
                its own lighting, shader, and interactive toggle.
              </p>
            </div>

            <div className="rounded-xl border border-[#27272A] bg-[#13161C] p-4">
              <div className="flex items-center gap-2 font-semibold text-[#F5F2EB]">
                <Download className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>3. Export HTML or PDF</span>
              </div>
              <p className="mt-1.5 text-[#9AA3AF]">
                Click <strong>Export HTML</strong> for a single self-contained website file with zero
                external dependencies, or open the <strong>Tools</strong> menu for a printable PDF
                resume and JSON backup.
              </p>
            </div>

            <div className="rounded-xl border border-[#27272A] bg-[#13161C] p-4">
              <div className="flex items-center gap-2 font-semibold text-[#F5F2EB]">
                <Rocket className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>4. Host Free 24/7</span>
              </div>
              <p className="mt-1.5 text-[#9AA3AF]">
                Click <strong>Host Free 24/7</strong> for step-by-step free deployment to Cloudflare
                Pages, Vercel, GitHub Pages, or Netlify with custom domain support.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/5 p-3.5 text-[11px] text-[#B5B0A6]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            <p>
              <strong>Privacy & Speed:</strong> Your data stays in your browser&apos;s local storage,
              3D physics/wave math runs in a 1.6 KB Rust WebAssembly kernel, and reduced-motion
              preferences are respected automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#27272A] bg-[#13161C] px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartTour();
              }}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Start Step-by-Step Tour
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTemplates();
              }}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0B0D10] px-3 py-1.5 text-xs font-semibold text-[#F5F2EB] hover:bg-[#1E1E24]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              Browse 32 Templates
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] cursor-pointer rounded-md bg-[#2DD4BF] px-4 py-1.5 text-xs font-semibold text-[#04201C] hover:opacity-90"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
