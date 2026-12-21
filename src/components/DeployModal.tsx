import React, { useEffect, useRef, useState } from 'react';
import { Check, Cloud, Download, ExternalLink, Github, ShieldAlert, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { publishToCloudflarePages, publishToGitHubPages } from '../utils/directPublish';

interface DeployModalProps {
  open: boolean;
  onClose: () => void;
  onDownloadHtml: () => void;
  includeWorldSnapshot?: boolean;
  onToggleWorldSnapshot?: (next: boolean) => void;
  includeLiveShaderHero?: boolean;
  onToggleLiveShaderHero?: (next: boolean) => void;
  buildHtml?: () => string;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

const inputClass =
  'w-full rounded-[2px] border border-line-strong bg-surface px-3 py-2 text-xs text-ink placeholder:text-faint focus:border-ink focus:outline-none';
const labelClass = 'mb-1 block text-[11px] font-medium text-ink-soft';

export const DeployModal: React.FC<DeployModalProps> = ({
  open,
  onClose,
  onDownloadHtml,
  includeWorldSnapshot = false,
  onToggleWorldSnapshot,
  includeLiveShaderHero = false,
  onToggleLiveShaderHero,
  buildHtml,
  triggerRef,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<'guides' | 'direct'>('guides');
  const [provider, setProvider] = useState<'github' | 'cloudflare'>('github');

  // Secrets stay strictly in component memory and clear on close.
  const [ghOwner, setGhOwner] = useState('');
  const [ghRepo, setGhRepo] = useState('');
  const [ghBranch, setGhBranch] = useState('main');
  const [ghPath, setGhPath] = useState('index.html');
  const [ghToken, setGhToken] = useState('');

  const [cfAccountId, setCfAccountId] = useState('');
  const [cfProject, setCfProject] = useState('');
  const [cfToken, setCfToken] = useState('');

  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{ ok: boolean; url?: string; error?: string } | null>(null);

  useEffect(() => {
    if (!open) {
      setGhToken('');
      setCfToken('');
      setPublishResult(null);
      setPublishing(false);
    }
  }, [open]);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    onClose,
    triggerRef,
  });

  if (!open) return null;

  const handleDirectPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buildHtml) return;
    setPublishing(true);
    setPublishResult(null);
    try {
      const html = buildHtml();
      const result =
        provider === 'github'
          ? await publishToGitHubPages({
              owner: ghOwner,
              repo: ghRepo,
              branch: ghBranch,
              path: ghPath,
              token: ghToken,
              html,
            })
          : await publishToCloudflarePages({
              accountId: cfAccountId,
              projectName: cfProject,
              token: cfToken,
              html,
            });
      setPublishResult(result);
    } finally {
      setPublishing(false);
    }
  };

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
              Export the HTML file for manual hosting, or publish directly using your own token.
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

        <div className="flex items-center justify-between gap-4 border-b border-line px-5 sm:px-7">
          <div role="tablist" aria-label="Publish mode" className="flex items-center gap-6">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'guides'}
              onClick={() => setTab('guides')}
              className={`min-h-[42px] cursor-pointer border-b-2 text-xs font-medium transition-colors ${
                tab === 'guides'
                  ? 'border-ink text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Manual guides
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'direct'}
              onClick={() => setTab('direct')}
              className={`min-h-[42px] cursor-pointer border-b-2 text-xs font-medium transition-colors ${
                tab === 'direct'
                  ? 'border-ink text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Direct publish
            </button>
          </div>

          {(onToggleWorldSnapshot || onToggleLiveShaderHero) && (
            <div className="flex flex-wrap items-center gap-4 py-2">
              {onToggleWorldSnapshot && (
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-ink-soft">
                  <input
                    type="checkbox"
                    checked={includeWorldSnapshot}
                    onChange={(e) => onToggleWorldSnapshot(e.target.checked)}
                    className="h-3.5 w-3.5 accent-accent"
                  />
                  <span>3D snapshot</span>
                </label>
              )}
              {onToggleLiveShaderHero && (
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-ink-soft">
                  <input
                    type="checkbox"
                    checked={includeLiveShaderHero}
                    onChange={(e) => onToggleLiveShaderHero(e.target.checked)}
                    className="h-3.5 w-3.5 accent-accent"
                  />
                  <span>Live shader hero</span>
                </label>
              )}
            </div>
          )}
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {tab === 'guides' ? (
            <>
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
                The exported file has no backend and never bundles Three.js. When{' '}
                <strong className="font-medium text-ink">Include 3D snapshot</strong> is enabled,
                a static image of your active 3D stage is embedded in the hero instead.
              </p>
            </>
          ) : (
            <form onSubmit={handleDirectPublish} className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-[2px] border border-line bg-paper p-3 text-xs leading-relaxed text-ink-soft">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  Tokens stay in memory only for this dialog session. They are never saved to{' '}
                  <code className="font-mono text-[11px]">localStorage</code>, never written into
                  exported HTML, and cleared when you close this modal.
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProvider('github');
                    setPublishResult(null);
                  }}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] border px-3 text-xs font-medium ${
                    provider === 'github'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line bg-surface text-ink-soft hover:border-line-strong'
                  }`}
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  GitHub Pages
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProvider('cloudflare');
                    setPublishResult(null);
                  }}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] border px-3 text-xs font-medium ${
                    provider === 'cloudflare'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line bg-surface text-ink-soft hover:border-line-strong'
                  }`}
                >
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  Cloudflare Pages
                </button>
              </div>

              {provider === 'github' ? (
                <div className="space-y-3">
                  <p className="text-[11px] text-muted">
                    Required scope: Fine-grained PAT with <strong className="font-medium text-ink">Contents: Read and write</strong> on the target repository.
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="gh-owner" className={labelClass}>Owner / org</label>
                      <input id="gh-owner" className={inputClass} value={ghOwner} onChange={(e) => setGhOwner(e.target.value)} placeholder="your-username" autoComplete="off" />
                    </div>
                    <div>
                      <label htmlFor="gh-repo" className={labelClass}>Repository</label>
                      <input id="gh-repo" className={inputClass} value={ghRepo} onChange={(e) => setGhRepo(e.target.value)} placeholder="your-username.github.io" autoComplete="off" />
                    </div>
                    <div>
                      <label htmlFor="gh-branch" className={labelClass}>Branch</label>
                      <input id="gh-branch" className={inputClass} value={ghBranch} onChange={(e) => setGhBranch(e.target.value)} placeholder="main" autoComplete="off" />
                    </div>
                    <div>
                      <label htmlFor="gh-path" className={labelClass}>File path</label>
                      <input id="gh-path" className={inputClass} value={ghPath} onChange={(e) => setGhPath(e.target.value)} placeholder="index.html" autoComplete="off" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="gh-token" className={labelClass}>Fine-grained GitHub token</label>
                    <input id="gh-token" type="password" className={inputClass} value={ghToken} onChange={(e) => setGhToken(e.target.value)} placeholder="github_pat_..." autoComplete="off" />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-muted">
                    Required scope: Cloudflare API token with <strong className="font-medium text-ink">Account · Cloudflare Pages: Edit</strong>.
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="cf-account" className={labelClass}>Account ID</label>
                      <input id="cf-account" className={inputClass} value={cfAccountId} onChange={(e) => setCfAccountId(e.target.value)} placeholder="32-char hex account ID" autoComplete="off" />
                    </div>
                    <div>
                      <label htmlFor="cf-project" className={labelClass}>Project name</label>
                      <input id="cf-project" className={inputClass} value={cfProject} onChange={(e) => setCfProject(e.target.value)} placeholder="my-portfolio" autoComplete="off" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cf-token" className={labelClass}>Cloudflare API token</label>
                    <input id="cf-token" type="password" className={inputClass} value={cfToken} onChange={(e) => setCfToken(e.target.value)} placeholder="Paste token..." autoComplete="off" />
                  </div>
                </div>
              )}

              {publishResult && (
                <div
                  role="status"
                  className={`rounded-[2px] border px-3 py-2.5 text-xs ${
                    publishResult.ok
                      ? 'border-ink bg-paper text-ink'
                      : 'border-accent bg-accent-soft text-accent'
                  }`}
                >
                  {publishResult.ok ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Published successfully.</span>
                      {publishResult.url && (
                        <a
                          href={publishResult.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline underline-offset-2"
                        >
                          Open site
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </span>
                  ) : (
                    <span>{publishResult.error}</span>
                  )}
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={publishing || !buildHtml}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[2px] bg-accent px-4 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {publishing ? 'Publishing…' : provider === 'github' ? 'Publish to GitHub Pages' : 'Publish to Cloudflare Pages'}
                </button>
              </div>
            </form>
          )}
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
