import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Columns2,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileJson,
  HelpCircle,
  Monitor,
  Palette,
  Rocket,
  Smartphone,
  Table2,
  Upload,
} from 'lucide-react';
import { DataSheetEditor, type SheetTab } from './components/DataSheetEditor';
import { PortfolioPreview } from './components/PortfolioPreview';
import { QuickStartBar, type QuickStartState } from './components/QuickStartBar';
import { ACCENT_PRESETS, SAMPLE_PORTFOLIO, emptyPortfolio } from './data/samplePortfolio';
import { useFocusTrap } from './hooks/useFocusTrap';
import type { PortfolioData, ThemeId } from './types/portfolio';
import { generateStandaloneHtml } from './utils/exportHtml';
import { openPrintableResume } from './utils/exportResumePdf';
import { buildSvgFaviconDataUrl } from './utils/image';

const DeployModal = lazy(() =>
  import('./components/DeployModal').then((m) => ({ default: m.DeployModal }))
);
const PasteResumeModal = lazy(() =>
  import('./components/PasteResumeModal').then((m) => ({ default: m.PasteResumeModal }))
);
import { getContrastForeground } from './utils/color';

const STORAGE_KEY = 'foliosheet_data_v1';
const QUICKSTART_STORAGE_KEY = 'foliosheet_quickstart_v1';

const DEFAULT_QUICKSTART: QuickStartState = {
  dismissed: false,
  stepsDone: {
    editSheet: false,
    customizeTheme: false,
    exportSite: false,
  },
};

function loadQuickStartState(): QuickStartState {
  try {
    const raw = localStorage.getItem(QUICKSTART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QuickStartState>;
      return {
        dismissed: Boolean(parsed.dismissed),
        stepsDone: {
          editSheet: Boolean(parsed.stepsDone?.editSheet),
          customizeTheme: Boolean(parsed.stepsDone?.customizeTheme),
          exportSite: Boolean(parsed.stepsDone?.exportSite),
        },
      };
    }
  } catch {
    // In-memory fallback
  }
  return DEFAULT_QUICKSTART;
}

const THEMES: { id: ThemeId; label: string }[] = [
  { id: 'obsidian', label: 'Obsidian' },
  { id: 'swiss', label: 'Swiss Paper' },
  { id: 'terminal', label: 'Terminal' },
];

export function App() {
  const [data, setData] = useState<PortfolioData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as PortfolioData;
    } catch {
      // Ignore storage parse errors
    }
    return SAMPLE_PORTFOLIO;
  });

  const [viewMode, setViewMode] = useState<'split' | 'sheet' | 'preview'>('split');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [deployOpen, setDeployOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pendingExportAction, setPendingExportAction] = useState<'html' | 'pdf' | 'deploy' | null>(null);
  const [sheetTab, setSheetTab] = useState<SheetTab>('profile');
  const [quickStart, setQuickStart] = useState<QuickStartState>(loadQuickStartState);
  const [undoSnapshot, setUndoSnapshot] = useState<PortfolioData | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const firstTabRef = useRef<HTMLButtonElement | null>(null);
  const firstThemeBtnRef = useRef<HTMLButtonElement | null>(null);
  const pasteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const deployTriggerRef = useRef<HTMLButtonElement | null>(null);
  const sampleWarnDialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    open: pendingExportAction !== null,
    containerRef: sampleWarnDialogRef,
    onClose: () => setPendingExportAction(null),
  });

  const isSampleData =
    JSON.stringify({ ...data, theme: SAMPLE_PORTFOLIO.theme, accentColor: SAMPLE_PORTFOLIO.accentColor }) ===
    JSON.stringify(SAMPLE_PORTFOLIO);
  const anyStudioModalOpen = deployOpen || pasteModalOpen || pendingExportAction !== null;
  const accentFg = getContrastForeground(data.accentColor || '#D97706');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (link) {
      link.href = buildSvgFaviconDataUrl(data.profile.name || 'FS', data.accentColor || '#2563eb');
    }
  }, [data.profile.name, data.accentColor]);

  useEffect(() => {
    try {
      localStorage.setItem(QUICKSTART_STORAGE_KEY, JSON.stringify(quickStart));
    } catch {
      // In-memory fallback
    }
  }, [quickStart]);

  const markQuickStartStep = (step: keyof QuickStartState['stepsDone']) => {
    setQuickStart((prev) =>
      prev.stepsDone[step]
        ? prev
        : { ...prev, stepsDone: { ...prev.stepsDone, [step]: true } }
    );
  };

  const handleSheetDataChange = (next: PortfolioData) => {
    setData(next);
    markQuickStartStep('editSheet');
  };

  const handleDownloadHtml = () => {
    markQuickStartStep('exportSite');
    const html = generateStandaloneHtml(data);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const executeExportAction = (action: 'html' | 'pdf' | 'deploy') => {
    if (action === 'html') {
      handleDownloadHtml();
    } else if (action === 'pdf') {
      openPrintableResume(data);
    } else {
      markQuickStartStep('exportSite');
      setDeployOpen(true);
    }
  };

  const requestExportAction = (action: 'html' | 'pdf' | 'deploy') => {
    if (isSampleData) {
      setPendingExportAction(action);
      return;
    }
    executeExportAction(action);
  };

  const handleOpenInNewTab = () => {
    const html = generateStandaloneHtml(data);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleExportJson = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-datasheet.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as PortfolioData;
        if (parsed && parsed.profile && Array.isArray(parsed.projects)) {
          setData(parsed);
          setImportError(null);
        } else {
          setImportError('Invalid portfolio JSON: missing profile or projects array.');
        }
      } catch {
        setImportError('Could not parse JSON file. Please check the file format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0B0B0D] text-[#F5F2EB]">
      <a
        href="#studio-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#D97706] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to studio
      </a>
      <div aria-hidden={anyStudioModalOpen || undefined} className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#27272A] bg-[#0B0B0D] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="font-editorial flex h-8 w-8 items-center justify-center rounded-md border border-[#27272A] text-sm font-bold"
              style={{ backgroundColor: data.accentColor || '#D97706', color: accentFg }}
            >
              F
            </div>
            <div>
              <h1 className="font-editorial text-sm font-bold tracking-tight text-[#F5F2EB]">
                FolioForge 3D
              </h1>
              <p className="hidden text-[11px] text-[#B5B0A6] sm:block">
                Three.js WebGL &amp; Editorial Portfolio Studio
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Portfolio theme"
            className="flex items-center gap-1 rounded-md border border-[#27272A] bg-[#141417] p-0.5"
          >
            {THEMES.map((t, idx) => (
              <button
                key={t.id}
                ref={idx === 0 ? firstThemeBtnRef : undefined}
                type="button"
                role="tab"
                aria-selected={data.theme === t.id}
                onClick={() => {
                  setData({ ...data, theme: t.id });
                  markQuickStartStep('customizeTheme');
                }}
                className={`min-h-[44px] cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-[30px] ${
                  data.theme === t.id
                    ? 'bg-[#27272A] text-[#F5F2EB]'
                    : 'text-[#B5B0A6] hover:text-[#F5F2EB]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#141417] px-2.5 py-1.5">
            <Palette className="mr-0.5 h-3.5 w-3.5 text-[#B5B0A6]" aria-hidden="true" />
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                onClick={() => {
                  setData({ ...data, accentColor: preset.hex });
                  markQuickStartStep('customizeTheme');
                }}
                className={`h-4 w-4 cursor-pointer rounded-full transition-transform ${
                  data.accentColor === preset.hex
                    ? 'scale-125 ring-2 ring-[#F5F2EB]'
                    : 'hover:scale-110'
                }`}
                style={{ backgroundColor: preset.hex }}
                aria-label={`Set accent color to ${preset.name}`}
              />
            ))}
            <input
              type="color"
              value={data.accentColor}
              onChange={(e) => setData({ ...data, accentColor: e.target.value })}
              className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
              aria-label="Custom accent color"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Studio layout mode"
            className="flex items-center rounded-md border border-[#27272A] bg-[#141417] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'sheet'}
              onClick={() => setViewMode('sheet')}
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-medium sm:min-h-[30px] ${
                viewMode === 'sheet' ? 'bg-[#27272A] text-[#F5F2EB]' : 'text-[#B5B0A6] hover:text-[#F5F2EB]'
              }`}
              aria-label="Data Sheet Only"
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sheet</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'split'}
              onClick={() => setViewMode('split')}
              className={`hidden min-h-[28px] cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-medium md:inline-flex ${
                viewMode === 'split' ? 'bg-[#27272A] text-[#F5F2EB]' : 'text-[#B5B0A6] hover:text-[#F5F2EB]'
              }`}
              aria-label="Split View"
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              Split
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'preview'}
              onClick={() => setViewMode('preview')}
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-medium sm:min-h-[30px] ${
                viewMode === 'preview' ? 'bg-[#27272A] text-[#F5F2EB]' : 'text-[#B5B0A6] hover:text-[#F5F2EB]'
              }`}
              aria-label="Preview Only"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          </div>

          {viewMode !== 'sheet' && (
            <div className="hidden items-center rounded-md border border-[#27272A] bg-[#141417] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`cursor-pointer rounded p-1.5 ${
                  previewViewport === 'desktop'
                    ? 'bg-[#27272A] text-[#F5F2EB]'
                    : 'text-[#B5B0A6] hover:text-[#F5F2EB]'
                }`}
                aria-label="Desktop Preview"
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`cursor-pointer rounded p-1.5 ${
                  previewViewport === 'mobile'
                    ? 'bg-[#27272A] text-[#F5F2EB]'
                    : 'text-[#B5B0A6] hover:text-[#F5F2EB]'
                }`}
                aria-label="Mobile Preview"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            className="hidden cursor-pointer items-center gap-1 rounded-md border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] sm:inline-flex"
            aria-label="Download Data Sheet JSON"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            JSON
          </button>
          <label
            className="hidden cursor-pointer items-center gap-1 rounded-md border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] sm:inline-flex"
            aria-label="Import Data Sheet JSON"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Load
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={handleImportJson}
            />
          </label>

          <button
            type="button"
            onClick={() => requestExportAction('pdf')}
            className="hidden cursor-pointer items-center gap-1 rounded-md border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] sm:inline-flex"
            aria-label="Export PDF Resume"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            PDF
          </button>

          <button
            type="button"
            onClick={handleOpenInNewTab}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] sm:min-h-[30px]"
            aria-label="Open generated portfolio in new tab"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Open Site</span>
          </button>

          <button
            type="button"
            onClick={() => requestExportAction('html')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition hover:opacity-90 sm:min-h-[30px]"
            style={{ backgroundColor: data.accentColor || '#D97706', color: accentFg }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export HTML
          </button>

          <button
            ref={deployTriggerRef}
            type="button"
            onClick={() => requestExportAction('deploy')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#27272A] bg-[#141417] px-3 py-1.5 text-xs font-semibold text-[#F5F2EB] hover:bg-[#1E1E24] sm:min-h-[30px]"
          >
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Host Free 24/7</span>
          </button>

          {quickStart.dismissed && (
            <button
              type="button"
              onClick={() => setQuickStart((prev) => ({ ...prev, dismissed: false }))}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2.5 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20 sm:min-h-[30px]"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show quick start</span>
            </button>
          )}
        </div>
      </header>

      <QuickStartBar
        state={quickStart}
        canUndoReplace={undoSnapshot !== null}
        onStepEditSheet={() => {
          setSheetTab('profile');
          if (viewMode === 'preview') {
            setViewMode('split');
            setTimeout(() => firstTabRef.current?.focus(), 0);
          } else {
            firstTabRef.current?.focus();
          }
        }}
        onStepCustomizeTheme={() => {
          firstThemeBtnRef.current?.focus();
        }}
        onStepExportHost={() => {
          markQuickStartStep('exportSite');
          setDeployOpen(true);
        }}
        onPasteResume={() => setPasteModalOpen(true)}
        onExportJsonFirst={handleExportJson}
        onConfirmReplaceSample={() => {
          setUndoSnapshot(data);
          setData(emptyPortfolio());
          markQuickStartStep('editSheet');
          setLiveAnnouncement('Sample data cleared. Empty data sheet loaded.');
        }}
        onUndoReplace={() => {
          if (!undoSnapshot) return;
          setData(undoSnapshot);
          setUndoSnapshot(null);
          setLiveAnnouncement('Restored previous portfolio data.');
        }}
        onDismiss={() => setQuickStart((prev) => ({ ...prev, dismissed: true }))}
      />

      <div role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {importError && (
        <div
          role="alert"
          className="flex items-center justify-between border-b border-rose-500/40 bg-rose-950/60 px-4 py-2 text-xs text-rose-200"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="ml-4 cursor-pointer rounded px-2 py-0.5 font-semibold text-rose-100 hover:bg-rose-900/60"
          >
            Dismiss
          </button>
        </div>
      )}

      <main id="studio-main" className="flex min-h-0 flex-1 overflow-hidden">
        {(viewMode === 'split' || viewMode === 'sheet') && (
          <section
            aria-label="Portfolio Data Sheet Editor"
            className={`${
              viewMode === 'split' ? 'w-full border-r border-[#27272A] md:w-[44%]' : 'w-full'
            } flex h-full min-h-0 flex-col`}
          >
            <DataSheetEditor
              data={data}
              onChange={handleSheetDataChange}
              onLoadSample={() => {
                setUndoSnapshot(null);
                setData(SAMPLE_PORTFOLIO);
              }}
              onClearAll={() => {
                setUndoSnapshot(data);
                setData(emptyPortfolio());
              }}
              activeTab={sheetTab}
              onTabChange={setSheetTab}
              firstTabRef={firstTabRef}
              onOpenPasteResume={() => setPasteModalOpen(true)}
              pasteTriggerRef={pasteTriggerRef}
            />
          </section>
        )}

        {(viewMode === 'split' || viewMode === 'preview') && (
          <section
            aria-label="Live 3D Portfolio Preview"
            className={`${
              viewMode === 'split' ? 'hidden md:block md:w-[56%]' : 'w-full'
            } h-full overflow-y-auto bg-[#0B0B0D]`}
          >
            {data.profile.name === SAMPLE_PORTFOLIO.profile.name && (
              <div
                role="note"
                className="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-[11px] text-amber-200"
              >
                <span>
                  Showing <strong>Sample Demo Data</strong> ({SAMPLE_PORTFOLIO.profile.name}). Replace with your own details in the Data Sheet.
                </span>
              </div>
            )}
            <PortfolioPreview data={data} viewport={previewViewport} />
          </section>
        )}
      </main>
      </div>

      <Suspense fallback={null}>
        {deployOpen && (
          <DeployModal
            open={deployOpen}
            triggerRef={deployTriggerRef}
            onClose={() => setDeployOpen(false)}
            onDownloadHtml={handleDownloadHtml}
          />
        )}

        {pasteModalOpen && (
          <PasteResumeModal
            open={pasteModalOpen}
            currentData={data}
            triggerRef={pasteTriggerRef}
            onClose={() => setPasteModalOpen(false)}
            onApply={(nextData, firstTab, announcement) => {
              setData(nextData);
              markQuickStartStep('editSheet');
              if (viewMode === 'preview') setViewMode('split');
              setSheetTab(firstTab);
              setLiveAnnouncement(announcement);
              setTimeout(() => {
                const btn = document.querySelector<HTMLButtonElement>(
                  `[aria-label="Portfolio Data Sheet Editor"] button[data-tab="${firstTab}"]`
                );
                btn?.focus();
              }, 0);
            }}
          />
        )}
      </Suspense>

      {pendingExportAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPendingExportAction(null)}
        >
          <div
            ref={sampleWarnDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-export-warn-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-xl border border-[#27272A] bg-[#141417] p-5 text-[#F5F2EB] shadow-2xl"
          >
            <h2 id="sample-export-warn-title" className="text-sm font-bold text-[#F5F2EB]">
              You are exporting the sample demo data
            </h2>
            <p className="text-xs leading-relaxed text-[#B5B0A6]">
              Your portfolio still contains the default sample profile ({SAMPLE_PORTFOLIO.profile.name}). Would you like to edit your own details first or export anyway?
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPendingExportAction(null);
                  setSheetTab('profile');
                  if (viewMode === 'preview') setViewMode('split');
                  setTimeout(() => firstTabRef.current?.focus(), 0);
                }}
                className="min-h-[44px] cursor-pointer rounded-md bg-[#2DD4BF] px-3.5 py-1.5 text-xs font-semibold text-[#04201C] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[34px]"
              >
                Edit my info
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = pendingExportAction;
                  setPendingExportAction(null);
                  executeExportAction(act);
                }}
                className="min-h-[44px] cursor-pointer rounded-md border border-[#27272A] bg-[#0B0B0D] px-3.5 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#1E1E24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[34px]"
              >
                Export anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
