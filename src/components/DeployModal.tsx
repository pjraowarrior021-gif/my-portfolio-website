import React, { useRef } from 'react';
import { Cloud, Github, CheckCircle2, X, Download } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface DeployModalProps {
  open: boolean;
  onClose: () => void;
  onDownloadHtml: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export const DeployModal: React.FC<DeployModalProps> = ({ open, onClose, onDownloadHtml, triggerRef }) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    onClose,
    triggerRef,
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
        aria-labelledby="deploy-modal-title"
        className="w-full max-w-2xl space-y-5 rounded-xl border border-[#27272A] bg-[#141417] p-6 text-[#F5F2EB] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="deploy-modal-title" className="font-editorial text-lg font-bold text-[#F5F2EB]">
              Host Your Portfolio Free 24/7 ($0 Forever)
            </h3>
            <p className="mt-0.5 text-xs text-[#B5B0A6]">
              Your exported <code className="font-mono text-[#F5F2EB]">index.html</code> has zero backend and zero external dependencies; it never sleeps and costs nothing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deploy guide"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md text-[#B5B0A6] hover:bg-[#1E1E24] hover:text-[#F5F2EB] sm:min-h-[32px] sm:min-w-[32px]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-lg border border-[#27272A] bg-[#0B0B0D] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
              <Cloud className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              Option A: Cloudflare Pages (Fastest)
            </div>
            <ol className="list-inside list-decimal space-y-2 text-xs text-[#B5B0A6]">
              <li>Click <strong className="text-[#F5F2EB]">Export index.html</strong> below and put it inside a new folder.</li>
              <li>Go to <strong className="text-[#F5F2EB]">dash.cloudflare.com</strong> &rarr; Workers &amp; Pages &rarr; Create &rarr; Pages &rarr; <strong className="text-[#F5F2EB]">Direct Upload</strong>.</li>
              <li>Drag &amp; drop your folder and click <strong className="text-[#F5F2EB]">Deploy</strong>.</li>
            </ol>
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Unlimited bandwidth • Free HTTPS • Global CDN
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-[#27272A] bg-[#0B0B0D] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
              <Github className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              Option B: GitHub Pages
            </div>
            <ol className="list-inside list-decimal space-y-2 text-xs text-[#B5B0A6]">
              <li>Create a free public repo named <code className="font-mono text-[#F5F2EB]">yourusername.github.io</code>.</li>
              <li>Upload your exported <code className="font-mono text-[#F5F2EB]">index.html</code> to the repo root.</li>
              <li>Open <strong className="text-[#F5F2EB]">Settings &rarr; Pages</strong> and set Branch to <code className="font-mono text-[#F5F2EB]">main</code>.</li>
            </ol>
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Free 24/7 • Custom domain supported • Zero credit card
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer rounded-md border border-[#27272A] px-4 py-2 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] sm:min-h-[36px]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onDownloadHtml();
              onClose();
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold text-[#0B0B0D] hover:opacity-90 sm:min-h-[36px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export index.html Now
          </button>
        </div>
      </div>
    </div>
  );
};
