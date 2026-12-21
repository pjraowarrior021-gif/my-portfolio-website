import React, { useRef } from 'react';
import { Cloud, Download, Github, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deploy-modal-title"
        className="my-auto flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[4px] border border-line-strong bg-surface text-ink shadow-[0_28px_70px_-24px_rgba(27,25,21,0.4)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <h2 id="deploy-modal-title" className="font-display text-3xl leading-none text-ink">
              Put your site online
            </h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">
              Export the HTML file, then upload it to a static host. Both options below have free
              tiers and support a custom domain.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hosting guide"
            className="-mr-1 inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="border-t border-line-strong pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Cloud className="h-4 w-4 text-accent" aria-hidden="true" />
                Cloudflare Pages
              </h3>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-[13px] leading-relaxed text-ink-soft">
                <li>
                  Click <strong className="font-medium text-ink">Download index.html</strong> below
                  and place the file in a new folder.
                </li>
                <li>
                  In the Cloudflare dashboard, open <strong className="font-medium text-ink">Workers &amp; Pages</strong>,
                  choose <strong className="font-medium text-ink">Create</strong>, then{' '}
                  <strong className="font-medium text-ink">Pages</strong> and{' '}
                  <strong className="font-medium text-ink">Direct Upload</strong>.
                </li>
                <li>Upload the folder and deploy. Cloudflare assigns a public address.</li>
              </ol>
              <p className="mt-3 border-t border-line pt-2.5 text-xs leading-relaxed text-muted">
                Check Cloudflare's current free-tier limits and terms before relying on them.
              </p>
            </div>

            <div className="border-t border-line-strong pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Github className="h-4 w-4 text-accent" aria-hidden="true" />
                GitHub Pages
              </h3>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-[13px] leading-relaxed text-ink-soft">
                <li>
                  Create a public repository named{' '}
                  <code className="rounded-[2px] bg-paper px-1 py-0.5 font-mono text-[11px] text-ink">
                    yourusername.github.io
                  </code>
                  .
                </li>
                <li>
                  Upload the exported{' '}
                  <code className="rounded-[2px] bg-paper px-1 py-0.5 font-mono text-[11px] text-ink">
                    index.html
                  </code>{' '}
                  to the repository root.
                </li>
                <li>
                  Open <strong className="font-medium text-ink">Settings</strong>, then{' '}
                  <strong className="font-medium text-ink">Pages</strong>, and set the branch to{' '}
                  <code className="rounded-[2px] bg-paper px-1 py-0.5 font-mono text-[11px] text-ink">
                    main
                  </code>
                  .
                </li>
              </ol>
              <p className="mt-3 border-t border-line pt-2.5 text-xs leading-relaxed text-muted">
                A free GitHub account includes Pages for public repositories. Review GitHub's current
                limits for your account.
              </p>
            </div>
          </div>

          <p className="border-t border-line pt-4 text-xs leading-relaxed text-muted">
            The exported file has no backend and no external scripts or stylesheets. If you add
            photos or custom fonts later, serve those files from the same folder and update the
            paths in the HTML.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-paper px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[2px] px-3 text-sm text-ink-soft transition-colors hover:bg-surface hover:text-ink"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onDownloadHtml();
              onClose();
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[2px] bg-accent px-4 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download index.html
          </button>
        </div>
      </div>
    </div>
  );
};
