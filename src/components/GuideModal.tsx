import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Columns2,
  Compass,
  Download,
  Eye,
  FileText,
  Layers,
  LayoutGrid,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { ThemeId } from '../types/portfolio';

export interface GuideQuickSetup {
  name: string;
  role: string;
  theme: ThemeId;
  accentColor: string;
}

interface GuideModalProps {
  open: boolean;
  isFirstVisit?: boolean;
  initialName?: string;
  initialRole?: string;
  initialTheme?: ThemeId;
  initialAccent?: string;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onOpenTemplates: () => void;
  onStartTour: () => void;
  onOpenPaste?: () => void;
  onSelectLayout?: (mode: 'sheet' | 'split' | 'preview') => void;
  onApplyQuickSetup?: (setup: GuideQuickSetup) => void;
}

const GUIDE_TABS = [
  { id: 'overview', num: '01', label: 'How it works' },
  { id: 'try', num: '02', label: 'Try it live' },
  { id: 'views', num: '03', label: 'Views & shortcuts' },
  { id: 'publish', num: '04', label: 'Publish free' },
] as const;

type GuideTabId = (typeof GUIDE_TABS)[number]['id'];

const THEME_SAMPLES: {
  id: ThemeId;
  label: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  accent: string;
  mono?: boolean;
}[] = [
  {
    id: 'swiss',
    label: 'Warm paper',
    bg: '#F4F0E8',
    surface: '#FBF8F2',
    ink: '#1B1915',
    muted: '#665F52',
    border: '#D8D0C0',
    accent: '#B33A1B',
  },
  {
    id: 'obsidian',
    label: 'Studio dark',
    bg: '#101214',
    surface: '#171A1E',
    ink: '#F2EFE9',
    muted: '#9AA1A9',
    border: '#2A2F36',
    accent: '#D97248',
  },
  {
    id: 'terminal',
    label: 'Mono slate',
    bg: '#0E1210',
    surface: '#141B17',
    ink: '#E7F0EA',
    muted: '#8DA396',
    border: '#25332B',
    accent: '#4FB477',
    mono: true,
  },
];

export const GuideModal: React.FC<GuideModalProps> = ({
  open,
  isFirstVisit = false,
  initialName = '',
  initialRole = '',
  initialTheme = 'swiss',
  initialAccent = '#B33A1B',
  triggerRef,
  onClose,
  onOpenTemplates,
  onStartTour,
  onOpenPaste,
  onSelectLayout,
  onApplyQuickSetup,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [draftName, setDraftName] = useState(initialName);
  const [draftRole, setDraftRole] = useState(initialRole);
  const [draftTheme, setDraftTheme] = useState<ThemeId>(initialTheme);
  const [appliedFlash, setAppliedFlash] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftName(initialName);
      setDraftRole(initialRole);
      setDraftTheme(initialTheme);
      setAppliedFlash(false);
    }
  }, [open, initialName, initialRole, initialTheme]);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    triggerRef,
    onClose,
  });

  if (!open) return null;

  const activeTab: GuideTabId = GUIDE_TABS[stepIndex].id;
  const activeStyle = THEME_SAMPLES.find((t) => t.id === draftTheme) ?? THEME_SAMPLES[0];
  const progressPct = ((stepIndex + 1) / GUIDE_TABS.length) * 100;

  const handleApply = () => {
    if (!onApplyQuickSetup) return;
    onApplyQuickSetup({
      name: draftName.trim() || initialName || 'Your Name',
      role: draftRole.trim() || initialRole || 'Designer & Engineer',
      theme: draftTheme,
      accentColor: activeStyle.accent || initialAccent,
    });
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[6px] border border-line-strong bg-surface text-ink shadow-[0_32px_80px_-24px_rgba(27,25,21,0.45)]"
      >
        {/* Header */}
        <div className="border-b border-line px-5 pt-5 pb-4 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-medium tracking-[0.04em] text-accent">
                {isFirstVisit ? 'First-time welcome' : 'Quick guide'} · Step {stepIndex + 1} of{' '}
                {GUIDE_TABS.length}
              </p>
              <h2
                id="studio-guide-title"
                className="font-display mt-1 text-3xl leading-[1.06] text-ink sm:text-[34px]"
              >
                {isFirstVisit ? (
                  <>
                    Build your site in <em>minutes</em>.
                  </>
                ) : (
                  <>
                    Inside the <em>studio</em>.
                  </>
                )}
              </h2>
              <p className="mt-1.5 text-[14px] text-muted">
                No account, no code, no tracking. Everything stays in your browser until you export.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="-mr-1 inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-paper hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive Step Tabs */}
          <div
            role="tablist"
            aria-label="Guide steps"
            className="mt-4 flex flex-wrap gap-1.5"
          >
            {GUIDE_TABS.map((tab, idx) => {
              const selected = idx === stepIndex;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStepIndex(idx)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-[4px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    selected
                      ? 'border-ink bg-ink text-surface'
                      : 'border-line bg-paper text-ink-soft hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      selected ? 'text-accent-soft' : 'text-muted'
                    }`}
                  >
                    {tab.num}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-accent transition-transform duration-300 ease-out origin-left"
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    num: '1',
                    title: 'Add your info',
                    body: 'Fill in the sheet on the left, or paste your resume and let the studio sort it out for you.',
                    action: () => {
                      if (onOpenPaste) {
                        onClose();
                        onOpenPaste();
                      } else {
                        setStepIndex(1);
                      }
                    },
                    actionLabel: onOpenPaste ? 'Paste resume' : 'Try it live',
                    icon: FileText,
                  },
                  {
                    num: '2',
                    title: 'Pick a look',
                    body: 'Switch between 32 layouts and custom colors anytime. Your words and photo never reset.',
                    action: () => {
                      onClose();
                      onOpenTemplates();
                    },
                    actionLabel: 'Browse 32 templates',
                    icon: LayoutGrid,
                  },
                  {
                    num: '3',
                    title: 'Export & publish',
                    body: 'Download one clean HTML file, a multi-page ZIP site, or a crisp printable PDF resume.',
                    action: () => setStepIndex(3),
                    actionLabel: 'See export options',
                    icon: Download,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.num}
                      className="flex flex-col justify-between rounded-[4px] border border-line bg-paper p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-medium tabular-nums text-accent">
                            Step {card.num}
                          </span>
                          <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
                        </div>
                        <h3 className="font-display mt-2 text-xl leading-tight text-ink">
                          {card.title}
                        </h3>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                          {card.body}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={card.action}
                        className="mt-4 inline-flex w-fit cursor-pointer items-center gap-1.5 text-[13px] font-medium text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
                      >
                        {card.actionLabel}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-line bg-paper-deep/60 px-4 py-3 text-[13px] text-ink-soft">
                <span>
                  Want to feel how instant it is? Jump to <strong>Try it live</strong> to customize
                  your name and theme right inside this guide.
                </span>
                <button
                  type="button"
                  onClick={() => setStepIndex(1)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-ink px-3 py-1.5 text-[12px] font-medium text-surface transition-opacity hover:opacity-90"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Try it now
                </button>
              </div>
            </div>
          )}

          {activeTab === 'try' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
              <div className="space-y-4 sm:col-span-5">
                <div>
                  <label
                    htmlFor="guide-name-input"
                    className="block font-mono text-[11px] font-medium text-muted"
                  >
                    Your name
                  </label>
                  <input
                    id="guide-name-input"
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g. Maya Patel"
                    className="mt-1.5 w-full rounded-[4px] border border-line-strong bg-paper px-3 py-2 text-[14px] text-ink placeholder:text-faint"
                  />
                </div>
                <div>
                  <label
                    htmlFor="guide-role-input"
                    className="block font-mono text-[11px] font-medium text-muted"
                  >
                    What you do
                  </label>
                  <input
                    id="guide-role-input"
                    type="text"
                    value={draftRole}
                    onChange={(e) => setDraftRole(e.target.value)}
                    placeholder="e.g. Product Designer"
                    className="mt-1.5 w-full rounded-[4px] border border-line-strong bg-paper px-3 py-2 text-[14px] text-ink placeholder:text-faint"
                  />
                </div>
                <div>
                  <span className="block font-mono text-[11px] font-medium text-muted">
                    Pick a mood
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {THEME_SAMPLES.map((sample) => {
                      const active = sample.id === draftTheme;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => setDraftTheme(sample.id)}
                          aria-pressed={active}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                            active
                              ? 'border-ink bg-ink text-surface'
                              : 'border-line bg-paper text-ink-soft hover:border-line-strong'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-[2px] border border-black/15"
                            style={{ backgroundColor: sample.bg }}
                            aria-hidden="true"
                          />
                          {sample.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {onApplyQuickSetup && (
                  <button
                    type="button"
                    onClick={handleApply}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-accent px-4 py-2.5 text-[13px] font-medium text-accent-fg transition-colors hover:bg-accent-hover"
                  >
                    {appliedFlash ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Applied to your sheet
                      </>
                    ) : (
                      'Apply to my portfolio'
                    )}
                  </button>
                )}
              </div>

              {/* Live Mini Portfolio Preview */}
              <div className="flex flex-col sm:col-span-7">
                <span className="mb-1.5 font-mono text-[11px] font-medium text-muted">
                  Live preview
                </span>
                <div
                  className="flex flex-1 flex-col justify-between rounded-[6px] border p-5 transition-colors duration-200"
                  style={{
                    backgroundColor: activeStyle.bg,
                    borderColor: activeStyle.border,
                    color: activeStyle.ink,
                    fontFamily: activeStyle.mono
                      ? 'var(--font-mono)'
                      : 'var(--font-sans)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]" style={{ color: activeStyle.muted }}>
                    <span className="font-medium" style={{ color: activeStyle.ink }}>
                      {draftName.trim() || 'Maya Patel'}
                    </span>
                    <span className="font-mono">Work · About · Contact</span>
                  </div>

                  <div className="my-6">
                    <p
                      className="font-mono text-[11px] font-medium"
                      style={{ color: activeStyle.accent }}
                    >
                      {draftRole.trim() || 'Product Designer'}
                    </p>
                    <p
                      className="mt-2 text-2xl leading-[1.08] sm:text-[28px]"
                      style={{
                        fontFamily: activeStyle.mono
                          ? 'var(--font-mono)'
                          : 'var(--font-display)',
                        fontWeight: 500,
                        letterSpacing: '-0.025em',
                        fontVariationSettings: activeStyle.mono ? 'normal' : '"opsz" 72, "SOFT" 45',
                      }}
                    >
                      Crafting clear, memorable work for the web.
                    </p>
                    <p className="mt-2.5 text-[12px] leading-relaxed" style={{ color: activeStyle.muted }}>
                      Selected case studies, writing notes, and a direct way to get in touch.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 border-t pt-3" style={{ borderColor: activeStyle.border }}>
                    <span
                      className="inline-flex items-center rounded-[3px] px-3 py-1 text-[11px] font-medium"
                      style={{
                        backgroundColor: activeStyle.accent,
                        color: '#FFF9F2',
                      }}
                    >
                      View work
                    </span>
                    <span className="text-[11px] underline underline-offset-4" style={{ color: activeStyle.muted }}>
                      Download resume
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'views' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-xl text-ink">Switch workspace views anytime</h3>
                <p className="mt-1 text-[13px] text-muted">
                  Click any layout below to jump straight into it.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      mode: 'sheet' as const,
                      label: 'Sheet only',
                      desc: 'Focus on typing projects, experience, and writing notes.',
                      icon: Table2,
                    },
                    {
                      mode: 'split' as const,
                      label: 'Split view',
                      desc: 'Edit on the left and watch your live site update on the right.',
                      icon: Columns2,
                    },
                    {
                      mode: 'preview' as const,
                      label: 'Full preview',
                      desc: 'Inspect desktop or phone layout, animations, and case studies.',
                      icon: Eye,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.mode}
                        type="button"
                        onClick={() => {
                          onSelectLayout?.(item.mode);
                          onClose();
                        }}
                        className="flex cursor-pointer flex-col items-start rounded-[4px] border border-line bg-paper p-4 text-left transition-colors hover:border-ink"
                      >
                        <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                        <span className="mt-2.5 text-[14px] font-semibold text-ink">
                          {item.label}
                        </span>
                        <span className="mt-1 text-[12px] leading-relaxed text-muted">
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 border-t border-line pt-4 sm:grid-cols-3">
                {[
                  { keys: 'Ctrl K', desc: 'Quick command & template search' },
                  { keys: 'Ctrl Z', desc: 'Undo your last sheet edit' },
                  { keys: 'Ctrl S', desc: 'Download standalone HTML' },
                ].map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center gap-2.5 rounded-[4px] border border-line bg-paper-deep/50 px-3 py-2"
                  >
                    <kbd className="shrink-0 rounded-[3px] border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink">
                      {s.keys}
                    </kbd>
                    <span className="text-[12px] text-ink-soft">{s.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'publish' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-[4px] border border-line bg-paper p-4">
                  <p className="font-mono text-[11px] font-medium text-accent">Single file</p>
                  <h3 className="font-display mt-1 text-xl text-ink">Export HTML</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                    One self-contained file with built-in dark mode, Cmd+K jump menu, and optional
                    live shader background.
                  </p>
                </div>
                <div className="rounded-[4px] border border-line bg-paper p-4">
                  <p className="font-mono text-[11px] font-medium text-accent">Full site</p>
                  <h3 className="font-display mt-1 text-xl text-ink">Multi-page ZIP</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                    Generates individual case study pages, smooth View Transitions, sitemap,
                    robots.txt, and social preview assets.
                  </p>
                </div>
                <div className="rounded-[4px] border border-line bg-paper p-4">
                  <p className="font-mono text-[11px] font-medium text-accent">Free hosting</p>
                  <h3 className="font-display mt-1 text-xl text-ink">Go live free</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                    Drag your ZIP onto Cloudflare Pages or publish straight to GitHub Pages with
                    zero lock-in.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-[4px] border border-line bg-paper-deep/60 p-4">
                <Layers className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <p className="flex-1 text-[13px] text-ink-soft">
                  Tip: Open the <strong>Guide</strong> button in the top bar anytime you want to
                  revisit this walkthrough.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-2">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:bg-paper-deep"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartTour();
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[4px] text-[13px] font-medium text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Take live tour
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[38px] cursor-pointer items-center rounded-[4px] px-3 text-[13px] text-muted transition-colors hover:text-ink"
            >
              Skip
            </button>
            {stepIndex < GUIDE_TABS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.min(GUIDE_TABS.length - 1, i + 1))}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[4px] bg-accent px-4 text-[13px] font-medium text-accent-fg transition-colors hover:bg-accent-hover"
              >
                Next step
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[4px] bg-accent px-4 text-[13px] font-medium text-accent-fg transition-colors hover:bg-accent-hover"
              >
                Start editing
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
