import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Command,
  Download,
  ExternalLink,
  FileDown,
  FileJson,
  Globe,
  Monitor,
  Package,
  Pencil,
  Plus,
  Redo2,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { DataSheetEditor, type SheetTab } from './components/DataSheetEditor';
import { PortfolioPreview } from './components/PortfolioPreview';
import { QuickStartBar, type QuickStartState } from './components/QuickStartBar';
import { ACCENT_PRESETS, SAMPLE_PORTFOLIO, emptyPortfolio } from './data/samplePortfolio';
import { useFavorites } from './hooks/useFavorites';
import { useFocusTrap } from './hooks/useFocusTrap';
import type { PortfolioData, ThemeId } from './types/portfolio';
import { generateStandaloneHtml } from './utils/exportHtml';
import { downloadBlob, generateSiteBundle } from './utils/exportBundle';
import { openPrintableResume } from './utils/exportResumePdf';
import { applyStudioCustomFonts } from './utils/fonts';
import { buildSvgFaviconDataUrl } from './utils/image';
import type { PaletteCommand } from './components/CommandPalette';

const DeployModal = lazy(() =>
  import('./components/DeployModal').then((m) => ({ default: m.DeployModal }))
);
const PasteResumeModal = lazy(() =>
  import('./components/PasteResumeModal').then((m) => ({ default: m.PasteResumeModal }))
);
const TemplateSwitcher = lazy(() =>
  import('./components/TemplateSwitcher').then((m) => ({ default: m.TemplateSwitcher }))
);
const TemplatePortfolioView = lazy(() =>
  import('./templates/TemplatePortfolioView').then((m) => ({ default: m.TemplatePortfolioView }))
);
const GuideModal = lazy(() =>
  import('./components/GuideModal').then((m) => ({ default: m.GuideModal }))
);
const GuidedTour = lazy(() =>
  import('./components/GuidedTour').then((m) => ({ default: m.GuidedTour }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
import { getTemplateBySlug } from './templates/registry';
import { computePortfolioReadiness, downloadVCard } from './utils/portfolioAudit';

const STORAGE_KEY = 'foliosheet_data_v1';
const PROFILES_STORAGE_KEY = 'foliosheet_profiles_v1';
const QUICKSTART_STORAGE_KEY = 'foliosheet_quickstart_v1';
const TEMPLATE_STORAGE_KEY = 'foliosheet_template_v1';
const SPLIT_STORAGE_KEY = 'foliosheet_split_v1';
const MAX_HISTORY = 40;

function loadInitialSplitRatio(): number {
  try {
    const raw = localStorage.getItem(SPLIT_STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 28 && n <= 68) return n;
    }
  } catch {
    // Ignore storage error
  }
  return 44;
}

function loadInitialTemplateSlug(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('template');
    if (fromUrl) return getTemplateBySlug(fromUrl).slug;
  } catch {
    // Ignore URL parse error
  }
  try {
    const saved = localStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (saved) return getTemplateBySlug(saved).slug;
  } catch {
    // Ignore storage error
  }
  return 'broadsheet-ribbons';
}

interface LocalProfile {
  id: string;
  name: string;
  data: PortfolioData;
}

interface ProfilesStore {
  activeId: string;
  profiles: LocalProfile[];
}

function loadInitialProfiles(): ProfilesStore {
  try {
    const rawProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (rawProfiles) {
      const parsed = JSON.parse(rawProfiles) as ProfilesStore;
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to legacy single-profile key
  }
  let initialData: PortfolioData = SAMPLE_PORTFOLIO;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) initialData = JSON.parse(saved) as PortfolioData;
  } catch {
    // Ignore storage parse errors
  }
  return {
    activeId: 'default',
    profiles: [{ id: 'default', name: 'Default', data: initialData }],
  };
}

const DEFAULT_QUICKSTART: QuickStartState = {
  dismissed: false,
  stepsDone: {
    editSheet: false,
    customizeTheme: false,
    exportSite: false,
  },
};

const GUIDE_SEEN_KEY = 'folioforge_guide_seen_v1';

function isFirstVisitGuide(): boolean {
  try {
    return localStorage.getItem(GUIDE_SEEN_KEY) !== '1';
  } catch {
    return false;
  }
}

function markGuideSeen(): void {
  try {
    localStorage.setItem(GUIDE_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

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

const panelButtonClass =
  'inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-line bg-paper px-2 text-[11px] font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink';
const panelIconButtonClass =
  'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink disabled:cursor-default disabled:opacity-30';

function layoutTabClass(active: boolean): string {
  return `inline-flex min-h-[36px] cursor-pointer items-center border-b-2 px-0.5 pt-0.5 text-[13px] transition-colors ${
    active
      ? 'border-accent font-medium text-ink'
      : 'border-transparent text-muted hover:border-line-strong hover:text-ink'
  }`;
}

export function App() {
  const [profilesStore, setProfilesStore] = useState<ProfilesStore>(loadInitialProfiles);
  const activeProfile =
    profilesStore.profiles.find((p) => p.id === profilesStore.activeId) ?? profilesStore.profiles[0];
  const data = activeProfile.data;

  const [history, setHistory] = useState<{ past: PortfolioData[]; future: PortfolioData[] }>({
    past: [],
    future: [],
  });

  const setData = (next: PortfolioData) => {
    setHistory((h) => ({
      past: [...h.past.slice(-(MAX_HISTORY - 1)), data],
      future: [],
    }));
    setProfilesStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? { ...p, data: next } : p)),
    }));
  };

  const handleUndo = () => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      setProfilesStore((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? { ...p, data: previous } : p)),
      }));
      return { past: h.past.slice(0, -1), future: [data, ...h.future.slice(0, MAX_HISTORY - 1)] };
    });
  };

  const handleRedo = () => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      setProfilesStore((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? { ...p, data: next } : p)),
      }));
      return { past: [...h.past.slice(-(MAX_HISTORY - 1)), data], future: h.future.slice(1) };
    });
  };

  const handleSwitchProfile = (id: string) => {
    setProfilesStore((prev) => ({ ...prev, activeId: id }));
    setHistory({ past: [], future: [] });
  };

  const handleCreateProfile = () => {
    const newId = `prof-${Date.now().toString(36)}`;
    const newName = `Profile ${profilesStore.profiles.length + 1}`;
    const newProfile: LocalProfile = {
      id: newId,
      name: newName,
      data: JSON.parse(JSON.stringify(data)) as PortfolioData,
    };
    setProfilesStore((prev) => ({
      activeId: newId,
      profiles: [...prev.profiles, newProfile],
    }));
    setHistory({ past: [], future: [] });
    setLiveAnnouncement(`Created and switched to ${newName}`);
  };

  const handleDeleteProfile = () => {
    if (profilesStore.profiles.length <= 1) return;
    const remaining = profilesStore.profiles.filter((p) => p.id !== activeProfile.id);
    setProfilesStore({ activeId: remaining[0].id, profiles: remaining });
    setHistory({ past: [], future: [] });
    setLiveAnnouncement(`Deleted profile ${activeProfile.name}`);
  };

  const handleRenameProfile = (newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setProfilesStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? { ...p, name: trimmed } : p)),
    }));
    setLiveAnnouncement(`Renamed profile to ${trimmed}`);
  };

  const { favorites, toggleFavorite } = useFavorites();
  const [viewMode, setViewMode] = useState<'split' | 'sheet' | 'preview'>('split');
  const [splitRatio, setSplitRatio] = useState<number>(loadInitialSplitRatio);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [deployOpen, setDeployOpen] = useState(false);
  const [includeWorldSnapshot, setIncludeWorldSnapshot] = useState(false);
  const [includeLiveShaderHero, setIncludeLiveShaderHero] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isFirstVisit] = useState<boolean>(isFirstVisitGuide);
  const [guideOpen, setGuideOpen] = useState<boolean>(isFirstVisitGuide);
  const closeGuide = () => {
    markGuideSeen();
    setGuideOpen(false);
  };
  const [tourOpen, setTourOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [renamingProfile, setRenamingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState('');
  const [activeTemplateSlug, setActiveTemplateSlug] = useState<string>(loadInitialTemplateSlug);
  const [previewEngine, setPreviewEngine] = useState<'templates' | 'classic'>('templates');
  const [pendingExportAction, setPendingExportAction] = useState<'html' | 'pdf' | 'deploy' | null>(null);
  const [sheetTab, setSheetTab] = useState<SheetTab>('profile');
  const [quickStart, setQuickStart] = useState<QuickStartState>(loadQuickStartState);
  const [undoSnapshot, setUndoSnapshot] = useState<PortfolioData | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const mainRef = useRef<HTMLElement | null>(null);
  const firstTabRef = useRef<HTMLButtonElement | null>(null);
  const firstThemeBtnRef = useRef<HTMLButtonElement | null>(null);
  const pasteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const deployTriggerRef = useRef<HTMLButtonElement | null>(null);
  const templateTriggerRef = useRef<HTMLButtonElement | null>(null);
  const paletteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const guideTriggerRef = useRef<HTMLButtonElement | null>(null);
  const sampleWarnDialogRef = useRef<HTMLDivElement | null>(null);
  const toolsPopoverRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    open: pendingExportAction !== null,
    containerRef: sampleWarnDialogRef,
    onClose: () => setPendingExportAction(null),
  });

  useEffect(() => {
    if (!toolsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!toolsPopoverRef.current?.contains(event.target as Node)) {
        setToolsOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setToolsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, [toolsOpen]);

  const isSampleData =
    JSON.stringify({ ...data, theme: SAMPLE_PORTFOLIO.theme, accentColor: SAMPLE_PORTFOLIO.accentColor }) ===
    JSON.stringify(SAMPLE_PORTFOLIO);
  const anyStudioModalOpen =
    deployOpen || pasteModalOpen || switcherOpen || paletteOpen || guideOpen || pendingExportAction !== null;
  const activeTemplateMeta = getTemplateBySlug(activeTemplateSlug);
  const readiness = computePortfolioReadiness(data);
  const incompleteChecks = readiness.checks.filter((check) => !check.passed);
  const tourSteps = [
    {
      id: 'templates',
      title: 'Pick a layout',
      description:
        'All 32 templates read from the same sheet. Try a few; your content and photo stay where you left them.',
      actionLabel: 'Open templates',
      onAction: () => setSwitcherOpen(true),
    },
    {
      id: 'inline-edit',
      title: 'Edit in place',
      description:
        'Click highlighted text in the preview to rewrite it on the spot, or add a portrait from the stage controls.',
      actionLabel: 'Focus the preview',
      onAction: () => {
        if (viewMode === 'sheet') setViewMode('split');
        setPreviewEngine('templates');
      },
    },
    {
      id: 'paste-resume',
      title: 'Paste a resume',
      description:
        'Drop in a CV or professional bio. The parser fills the fields it recognizes; review them before exporting.',
      actionLabel: 'Open paste resume',
      onAction: () => setPasteModalOpen(true),
    },
    {
      id: 'responsive',
      title: 'Check both widths',
      description:
        'Switch between desktop and phone widths to see how the layout and 3D stage adapt.',
      actionLabel: previewViewport === 'desktop' ? 'Switch to mobile' : 'Switch to desktop',
      onAction: () => {
        if (viewMode === 'sheet') setViewMode('preview');
        setPreviewViewport((v) => (v === 'desktop' ? 'mobile' : 'desktop'));
      },
    },
    {
      id: 'readiness',
      title: `Readiness is ${readiness.score}%`,
      description:
        'The checklist covers the details visitors and recruiters look for. Open the studio panel to add what is missing.',
      actionLabel: 'Open the studio panel',
      onAction: () => setToolsOpen(true),
    },
    {
      id: 'deploy',
      title: 'Export and publish',
      description:
        'Export one self-contained HTML file or a zip bundle, then upload it to a static host. The guide walks through two free options.',
      actionLabel: 'Open hosting guide',
      onAction: () => setDeployOpen(true),
    },
  ];

  useEffect(() => {
    try {
      localStorage.setItem(TEMPLATE_STORAGE_KEY, activeTemplateSlug);
      const url = new URL(window.location.href);
      url.searchParams.set('template', activeTemplateSlug);
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore URL or storage errors
    }
  }, [activeTemplateSlug]);

  useEffect(() => {
    try {
      localStorage.setItem(SPLIT_STORAGE_KEY, String(splitRatio));
    } catch {
      // Ignore storage error
    }
  }, [splitRatio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (!isEditing && !anyStudioModalOpen && e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }

      if (!isEditing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (!isEditing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profilesStore));
    } catch {
      // Ignore storage quota errors
    }
  }, [data, profilesStore]);

  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (link) {
      link.href = buildSvgFaviconDataUrl(data.profile.name || 'F', data.accentColor || '#B33A1B');
    }
  }, [data.profile.name, data.accentColor]);

  useEffect(() => {
    void applyStudioCustomFonts(data.customFonts);
  }, [data.customFonts]);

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

  const captureWorldSnapshot = (): string | null => {
    if (typeof document === 'undefined') return null;
    const canvas = document.querySelector<HTMLCanvasElement>('[data-world-stage="true"] canvas');
    if (!canvas) return null;
    try {
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  };

  const buildCurrentHtml = (): string => {
    const worldSnapshotDataUrl = includeWorldSnapshot ? captureWorldSnapshot() : null;
    return generateStandaloneHtml(data, {
      includeWorldSnapshot: Boolean(includeWorldSnapshot && worldSnapshotDataUrl),
      worldSnapshotDataUrl,
      includeLiveShaderHero,
      templateSlug: activeTemplateSlug,
    });
  };

  const handleDownloadHtml = () => {
    markQuickStartStep('exportSite');
    const html = buildCurrentHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBundle = async () => {
    markQuickStartStep('exportSite');
    const worldSnapshotDataUrl = includeWorldSnapshot ? captureWorldSnapshot() : null;
    const bundle = await generateSiteBundle(data, {
      includeWorldSnapshot: Boolean(includeWorldSnapshot && worldSnapshotDataUrl),
      worldSnapshotDataUrl,
      includeLiveShaderHero,
      templateSlug: activeTemplateSlug,
    });
    downloadBlob(bundle.blob, bundle.filename);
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
    setTimeout(() => URL.revokeObjectURL(url), 60000);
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
          setImportError('That file is missing a profile or a projects list.');
        }
      } catch {
        setImportError('That file could not be read as portfolio JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const paletteCommands = useMemo<PaletteCommand[]>(
    () => [
      { id: 'cmd-templates', group: 'Action', label: 'Browse templates', hint: 'Open the gallery', onRun: () => setSwitcherOpen(true) },
      { id: 'cmd-paste', group: 'Action', label: 'Paste a resume or bio', hint: 'Fill the sheet from a PDF or plain text', onRun: () => setPasteModalOpen(true) },
      { id: 'cmd-export-html', group: 'Action', label: 'Export index.html', hint: 'One self-contained file', onRun: () => requestExportAction('html') },
      { id: 'cmd-export-bundle', group: 'Action', label: 'Export site bundle (.zip)', hint: 'Case studies, sitemap, robots, 404, icon', onRun: () => { void handleDownloadBundle(); } },
      { id: 'cmd-export-pdf', group: 'Action', label: 'Export PDF resume', hint: 'Printable, text-based layout', onRun: () => requestExportAction('pdf') },
      { id: 'cmd-export-vcard', group: 'Action', label: 'Save contact card (.vcf)', hint: 'Adds your details to any address book', onRun: () => downloadVCard(data) },
      { id: 'cmd-export-json', group: 'Action', label: 'Download sheet JSON', hint: 'A backup you can re-import', onRun: handleExportJson },
      { id: 'cmd-deploy', group: 'Action', label: 'Open hosting guide', hint: 'Cloudflare Pages and GitHub Pages', onRun: () => requestExportAction('deploy') },
      { id: 'cmd-view-split', group: 'Action', label: 'Layout: split', onRun: () => setViewMode('split') },
      { id: 'cmd-view-sheet', group: 'Action', label: 'Layout: sheet only', onRun: () => setViewMode('sheet') },
      { id: 'cmd-view-preview', group: 'Action', label: 'Layout: preview only', onRun: () => setViewMode('preview') },
      { id: 'cmd-viewport-toggle', group: 'Action', label: `Preview at ${previewViewport === 'desktop' ? 'phone' : 'desktop'} width`, onRun: () => setPreviewViewport((v) => (v === 'desktop' ? 'mobile' : 'desktop')) },
      { id: 'cmd-undo', group: 'Action', label: 'Undo last edit', hint: 'Ctrl Z', onRun: handleUndo },
      { id: 'cmd-redo', group: 'Action', label: 'Redo edit', hint: 'Ctrl Shift Z', onRun: handleRedo },
      { id: 'cmd-new-profile', group: 'Action', label: 'Duplicate into a new profile', hint: 'Keep separate versions in this browser', onRun: handleCreateProfile },
      { id: 'cmd-guide', group: 'Action', label: 'Open the studio guide', onRun: () => setGuideOpen(true) },
      { id: 'cmd-tour', group: 'Action', label: 'Start the tour', onRun: () => setTourOpen(true) },
      { id: 'tab-profile', group: 'Tab', label: 'Go to profile and links', onRun: () => { setSheetTab('profile'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-projects', group: 'Tab', label: 'Go to projects', onRun: () => { setSheetTab('projects'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-proof', group: 'Tab', label: 'Go to clients and press', onRun: () => { setSheetTab('proof'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-experience', group: 'Tab', label: 'Go to experience and education', onRun: () => { setSheetTab('experience'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-skills', group: 'Tab', label: 'Go to skills and stats', onRun: () => { setSheetTab('skills'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-extras', group: 'Tab', label: 'Go to sections, SEO and certificates', onRun: () => { setSheetTab('extras'); if (viewMode === 'preview') setViewMode('split'); } },
      ...THEMES.map((t) => ({
        id: `theme-${t.id}`,
        group: 'Theme' as const,
        label: `Classic theme: ${t.label}`,
        onRun: () => {
          setPreviewEngine('classic');
          setData({ ...data, theme: t.id });
          markQuickStartStep('customizeTheme');
        },
      })),
    ],
    [data, previewViewport, viewMode]
  );

  const startSplitResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const container = mainRef.current;
    if (!container) return;
    const onMove = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setSplitRatio(Math.min(68, Math.max(28, Math.round(pct))));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-paper text-ink">
      <a
        href="#studio-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[2px] focus:bg-ink focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-paper"
      >
        Skip to the studio
      </a>
      <div aria-hidden={anyStudioModalOpen || undefined} className="flex min-h-0 flex-1 flex-col">
        <header className="relative z-40 shrink-0 border-b border-line bg-paper">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 md:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <h1 className="flex shrink-0 items-baseline font-display text-[22px] leading-none tracking-[-0.02em] text-ink">
                FolioForge
                <span className="ml-1 font-mono text-[10px] font-medium tracking-normal text-accent">3D</span>
                <span className="sr-only">: portfolio studio</span>
              </h1>

              <button
                ref={templateTriggerRef}
                type="button"
                onClick={() => setSwitcherOpen(true)}
                className="group inline-flex min-h-[36px] min-w-0 cursor-pointer items-center gap-1.5 rounded-[2px] px-1 text-xs transition-colors hover:text-accent"
                aria-label={`Browse templates. Current layout: ${activeTemplateMeta.name}`}
                aria-haspopup="dialog"
                title="Browse templates"
              >
                <span className="hidden text-muted lg:inline">Template</span>
                <span className="max-w-[150px] truncate font-medium text-ink underline decoration-line-strong underline-offset-[3px] transition-colors group-hover:decoration-accent">
                  {activeTemplateMeta.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              </button>

              <button
                ref={paletteTriggerRef}
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] px-2 text-xs text-muted transition-colors hover:bg-paper-deep hover:text-ink"
                aria-label="Open command palette (Ctrl+K)"
                title="Command palette (Ctrl+K or /)"
              >
                <Command className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">Commands</span>
                <kbd className="hidden items-center rounded-[2px] border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted xl:inline-flex">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-5">
              <div role="tablist" aria-label="Studio layout" className="flex items-center gap-5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'sheet'}
                  onClick={() => setViewMode('sheet')}
                  className={layoutTabClass(viewMode === 'sheet')}
                  aria-label="Data sheet only"
                >
                  Sheet
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'split'}
                  onClick={() => setViewMode('split')}
                  className={`hidden md:inline-flex ${layoutTabClass(viewMode === 'split')}`}
                  aria-label="Split view"
                >
                  Split
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'preview'}
                  onClick={() => setViewMode('preview')}
                  className={layoutTabClass(viewMode === 'preview')}
                  aria-label="Preview only"
                >
                  Preview
                </button>
              </div>

              {viewMode !== 'sheet' && (
                <div
                  role="group"
                  aria-label="Preview width"
                  className="hidden items-center border border-line bg-surface sm:flex"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    aria-pressed={previewViewport === 'desktop'}
                    aria-label="Desktop preview"
                    title="Desktop preview"
                    className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
                      previewViewport === 'desktop'
                        ? 'bg-paper-deep text-ink'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    aria-pressed={previewViewport === 'mobile'}
                    aria-label="Phone preview"
                    title="Phone preview"
                    className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
                      previewViewport === 'mobile'
                        ? 'bg-paper-deep text-ink'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                ref={guideTriggerRef}
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper-deep hover:text-ink"
                aria-label="Open studio guide"
                title="Guide"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="relative" ref={toolsPopoverRef}>
                <button
                  type="button"
                  onClick={() => setToolsOpen((v) => !v)}
                  aria-expanded={toolsOpen}
                  aria-controls="studio-tools-panel"
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 text-xs font-medium transition-colors ${
                    toolsOpen
                      ? 'bg-paper-deep text-ink'
                      : 'text-ink-soft hover:bg-paper-deep hover:text-ink'
                  }`}
                  aria-label="Studio panel and readiness"
                  title="Studio panel"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Studio</span>
                </button>

                {toolsOpen && (
                  <div
                    id="studio-tools-panel"
                    className="absolute right-0 top-full z-40 mt-2 max-h-[calc(100vh-5.5rem)] w-[320px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[4px] border border-line-strong bg-surface p-4 text-xs text-ink shadow-[0_24px_60px_-20px_rgba(27,25,21,0.38)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-2xl leading-none">Studio</span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={handleUndo}
                          disabled={history.past.length === 0}
                          aria-label="Undo last edit"
                          title="Undo"
                          className={panelIconButtonClass}
                        >
                          <Undo2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRedo}
                          disabled={history.future.length === 0}
                          aria-label="Redo edit"
                          title="Redo"
                          className={panelIconButtonClass}
                        >
                          <Redo2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <span className="block text-[11px] text-muted">Preview engine</span>
                      <div
                        role="group"
                        aria-label="Preview engine"
                        className="grid grid-cols-2 gap-0.5 border border-line bg-paper p-0.5"
                      >
                        <button
                          type="button"
                          aria-pressed={previewEngine === 'templates'}
                          onClick={() => setPreviewEngine('templates')}
                          className={`min-h-[32px] cursor-pointer rounded-[2px] text-xs transition-colors ${
                            previewEngine === 'templates'
                              ? 'bg-surface font-medium text-ink'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          Templates
                        </button>
                        <button
                          type="button"
                          aria-pressed={previewEngine === 'classic'}
                          onClick={() => setPreviewEngine('classic')}
                          className={`min-h-[32px] cursor-pointer rounded-[2px] text-xs transition-colors ${
                            previewEngine === 'classic'
                              ? 'bg-surface font-medium text-ink'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          Classic
                        </button>
                      </div>
                    </div>

                    {previewEngine === 'classic' ? (
                      <div className="mt-4 space-y-3 border-t border-line pt-3">
                        <div className="space-y-1.5">
                          <span className="block text-[11px] text-muted">Classic theme</span>
                          <div
                            role="tablist"
                            aria-label="Classic portfolio theme"
                            className="grid grid-cols-3 gap-1"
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
                                className={`min-h-[32px] cursor-pointer rounded-[2px] border px-2 text-[11px] transition-colors ${
                                  data.theme === t.id
                                    ? 'border-accent bg-accent-soft font-medium text-ink'
                                    : 'border-line bg-paper text-muted hover:border-line-strong hover:text-ink'
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="block text-[11px] text-muted">Accent color</span>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {ACCENT_PRESETS.map((preset) => (
                              <button
                                key={preset.hex}
                                type="button"
                                onClick={() => {
                                  setData({ ...data, accentColor: preset.hex });
                                  markQuickStartStep('customizeTheme');
                                }}
                                className={`h-[18px] w-[18px] cursor-pointer rounded-[2px] border transition-transform ${
                                  data.accentColor === preset.hex
                                    ? 'border-ink ring-2 ring-ink ring-offset-2 ring-offset-surface'
                                    : 'border-line-strong hover:scale-110'
                                }`}
                                style={{ backgroundColor: preset.hex }}
                                aria-label={`Set accent to ${preset.name}`}
                                title={preset.name}
                              />
                            ))}
                            <input
                              type="color"
                              value={data.accentColor}
                              onChange={(e) => setData({ ...data, accentColor: e.target.value })}
                              className="h-[22px] w-[22px] cursor-pointer rounded-[2px] border-0 bg-transparent p-0"
                              aria-label="Custom accent color"
                              title="Custom accent color"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex items-start justify-between gap-4 border-t border-line pt-3">
                        <p className="text-[11px] leading-relaxed text-muted">
                          Colors and type come from the active template.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setToolsOpen(false);
                            setSwitcherOpen(true);
                          }}
                          className="shrink-0 cursor-pointer text-[11px] font-medium text-accent underline decoration-accent/35 underline-offset-[3px] transition-colors hover:decoration-accent"
                        >
                          Change template
                        </button>
                      </div>
                    )}

                    <div className="mt-4 space-y-1.5 border-t border-line pt-3">
                      <span className="block text-[11px] text-muted">Profile in this browser</span>
                      <div className="flex items-center gap-1 border border-line bg-paper px-2 py-1">
                        {renamingProfile ? (
                          <form
                            className="flex w-full items-center gap-1"
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleRenameProfile(profileNameDraft);
                              setRenamingProfile(false);
                            }}
                          >
                            <input
                              autoFocus
                              aria-label="Profile name"
                              value={profileNameDraft}
                              onChange={(e) => setProfileNameDraft(e.target.value)}
                              className="min-w-0 flex-1 bg-transparent py-1 text-xs text-ink"
                            />
                            <button
                              type="submit"
                              aria-label="Save profile name"
                              className={panelIconButtonClass}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <select
                              aria-label="Active portfolio profile"
                              value={activeProfile.id}
                              onChange={(e) => handleSwitchProfile(e.target.value)}
                              className="min-w-0 flex-1 cursor-pointer bg-transparent py-1 text-xs text-ink"
                            >
                              {profilesStore.profiles.map((p) => (
                                <option key={p.id} value={p.id} className="bg-surface text-ink">
                                  {p.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileNameDraft(activeProfile.name);
                                setRenamingProfile(true);
                              }}
                              aria-label="Rename current profile"
                              title="Rename profile"
                              className={panelIconButtonClass}
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={handleCreateProfile}
                              aria-label="Duplicate into a new profile"
                              title="Duplicate into a new profile"
                              className={panelIconButtonClass}
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            {profilesStore.profiles.length > 1 && (
                              <button
                                type="button"
                                onClick={handleDeleteProfile}
                                aria-label="Delete current profile"
                                title="Delete profile"
                                className={`${panelIconButtonClass} hover:text-accent`}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-line pt-3">
                      <span className="block text-[11px] text-muted">Files</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={handleExportJson} className={panelButtonClass}>
                          <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                          Download JSON
                        </button>
                        <label className={panelButtonClass}>
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          Load JSON
                          <input
                            type="file"
                            accept=".json,application/json"
                            className="sr-only"
                            onChange={handleImportJson}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setToolsOpen(false);
                            requestExportAction('pdf');
                          }}
                          className={panelButtonClass}
                        >
                          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                          PDF resume
                        </button>
                        <button type="button" onClick={handleOpenInNewTab} className={panelButtonClass}>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open site
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadVCard(data)}
                          className={`${panelButtonClass} col-span-2`}
                        >
                          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Save contact card (.vcf)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setToolsOpen(false);
                            void handleDownloadBundle();
                          }}
                          className={`${panelButtonClass} col-span-2 border-accent/35 bg-accent-soft text-ink hover:border-accent`}
                        >
                          <Package className="h-3.5 w-3.5" aria-hidden="true" />
                          Download site bundle (.zip)
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-line pt-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-ink-soft">Readiness</span>
                        <span className="font-mono tabular-nums text-muted">{readiness.score}%</span>
                      </div>
                      <div className="h-[2px] w-full bg-line" aria-hidden="true">
                        <div className="h-full bg-accent" style={{ width: `${readiness.score}%` }} />
                      </div>
                      {incompleteChecks.length > 0 ? (
                        <ul className="space-y-1.5 pt-1.5">
                          {incompleteChecks.map((check) => {
                            const targetTab: SheetTab =
                              check.id === 'projects'
                                ? 'projects'
                                : check.id === 'experience'
                                  ? 'experience'
                                  : 'profile';
                            return (
                              <li key={check.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSheetTab(targetTab);
                                    if (viewMode === 'preview') setViewMode('split');
                                    setToolsOpen(false);
                                  }}
                                  className="w-full cursor-pointer text-left text-[11px] leading-snug text-ink-soft underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent hover:decoration-accent"
                                  title={check.hint}
                                >
                                  {check.label}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="pt-1.5 text-[11px] text-muted">Everything on the checklist is in place.</p>
                      )}
                    </div>

                    {quickStart.dismissed && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickStart((prev) => ({ ...prev, dismissed: false }));
                          setToolsOpen(false);
                        }}
                        className={`${panelButtonClass} mt-4 w-full`}
                      >
                        Show setup bar
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => requestExportAction('html')}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[3px] bg-accent px-3.5 text-[13px] font-medium text-accent-fg transition-colors hover:bg-accent-hover"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export HTML
              </button>

              <button
                ref={deployTriggerRef}
                type="button"
                onClick={() => requestExportAction('deploy')}
                aria-label="Open hosting guide"
                title="Deploy"
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[3px] border border-line-strong px-3 text-[13px] font-medium text-ink transition-colors hover:bg-paper-deep"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Deploy</span>
              </button>
            </div>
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
          if (previewEngine === 'templates') {
            setSwitcherOpen(true);
          } else {
            setToolsOpen(true);
            setTimeout(() => firstThemeBtnRef.current?.focus(), 0);
          }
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
          className="flex shrink-0 items-center justify-between gap-4 border-b border-accent/30 bg-accent-soft px-4 py-2 text-xs text-ink md:px-6"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="shrink-0 cursor-pointer px-1.5 py-1 text-xs font-medium text-accent underline decoration-accent/35 underline-offset-2 transition-colors hover:decoration-accent"
          >
            Dismiss
          </button>
        </div>
      )}

      <main ref={mainRef} id="studio-main" className="flex min-h-0 flex-1 overflow-hidden bg-paper">
        {(viewMode === 'split' || viewMode === 'sheet') && (
          <section
            aria-label="Portfolio Data Sheet Editor"
            style={viewMode === 'split' ? { flexBasis: `${splitRatio}%` } : undefined}
            className={`${
              viewMode === 'split' ? 'w-full md:w-auto md:shrink-0 md:grow-0' : 'w-full'
            } flex h-full min-h-0 flex-col border-r border-line`}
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
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
              onUndo={handleUndo}
              onRedo={handleRedo}
            />
          </section>
        )}

        {viewMode === 'split' && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize editor and preview panes"
            aria-valuemin={28}
            aria-valuemax={68}
            aria-valuenow={splitRatio}
            tabIndex={0}
            onPointerDown={startSplitResize}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setSplitRatio((r) => Math.max(28, r - 2));
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setSplitRatio((r) => Math.min(68, r + 2));
              }
            }}
            className="hidden w-px shrink-0 cursor-col-resize bg-line transition-colors hover:bg-accent focus-visible:bg-accent md:block"
            title="Drag or use Left/Right arrows to resize panes"
          />
        )}

        {(viewMode === 'split' || viewMode === 'preview') && (
          <section
            aria-label="Live 3D Portfolio Preview"
            className={`${
              viewMode === 'split' ? 'hidden md:block md:flex-1 md:min-w-0' : 'w-full'
            } h-full overflow-y-auto bg-paper`}
          >
            {previewEngine === 'templates' ? (
              <Suspense
                fallback={
                  <div className="flex h-full min-h-[480px] flex-col items-center justify-center gap-2 bg-paper">
                    <span className="font-display text-2xl text-ink">{activeTemplateMeta.name}</span>
                    <span className="text-xs text-muted">Loading preview</span>
                  </div>
                }
              >
                <TemplatePortfolioView
                  data={data}
                  templateSlug={activeTemplateSlug}
                  viewport={previewViewport}
                  onOpenSwitcher={() => setSwitcherOpen(true)}
                  onPhotoChange={(avatarUrl) =>
                    handleSheetDataChange({
                      ...data,
                      profile: { ...data.profile, avatarUrl },
                    })
                  }
                  onUpdateData={handleSheetDataChange}
                />
              </Suspense>
            ) : (
              <PortfolioPreview data={data} viewport={previewViewport} />
            )}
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
            includeWorldSnapshot={includeWorldSnapshot}
            onToggleWorldSnapshot={setIncludeWorldSnapshot}
            includeLiveShaderHero={includeLiveShaderHero}
            onToggleLiveShaderHero={setIncludeLiveShaderHero}
            buildHtml={buildCurrentHtml}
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

        {switcherOpen && (
          <TemplateSwitcher
            open={switcherOpen}
            activeSlug={activeTemplateSlug}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            triggerRef={templateTriggerRef}
            onClose={() => setSwitcherOpen(false)}
            onSelect={(slug) => {
              setActiveTemplateSlug(slug);
              setPreviewEngine('templates');
              markQuickStartStep('customizeTheme');
              setLiveAnnouncement(`Switched 3D portfolio template to ${getTemplateBySlug(slug).name}`);
            }}
          />
        )}

        {paletteOpen && (
          <CommandPalette
            open={paletteOpen}
            commands={paletteCommands}
            activeTemplateSlug={activeTemplateSlug}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onSelectTemplate={(slug) => {
              setActiveTemplateSlug(slug);
              setPreviewEngine('templates');
              markQuickStartStep('customizeTheme');
              setLiveAnnouncement(`Switched 3D portfolio template to ${getTemplateBySlug(slug).name}`);
            }}
            onClose={() => setPaletteOpen(false)}
            triggerRef={paletteTriggerRef}
          />
        )}

        {guideOpen && (
          <GuideModal
            open={guideOpen}
            isFirstVisit={isFirstVisit}
            initialName={data.profile.name}
            initialRole={data.profile.role}
            initialTheme={data.theme}
            initialAccent={data.accentColor}
            triggerRef={guideTriggerRef}
            onClose={closeGuide}
            onOpenTemplates={() => setSwitcherOpen(true)}
            onStartTour={() => setTourOpen(true)}
            onOpenPaste={() => setPasteModalOpen(true)}
            onSelectLayout={(mode) => setViewMode(mode)}
            onApplyQuickSetup={(setup) => {
              setData({
                ...data,
                theme: setup.theme,
                accentColor: setup.accentColor,
                profile: {
                  ...data.profile,
                  name: setup.name,
                  role: setup.role,
                },
              });
              markQuickStartStep('editSheet');
              markQuickStartStep('customizeTheme');
              setLiveAnnouncement(`Updated portfolio for ${setup.name}`);
            }}
          />
        )}

        {tourOpen && (
          <GuidedTour
            open={tourOpen}
            steps={tourSteps}
            onClose={() => setTourOpen(false)}
          />
        )}
      </Suspense>

      {pendingExportAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-[2px]"
          onClick={() => setPendingExportAction(null)}
        >
          <div
            ref={sampleWarnDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-export-warn-title"
            aria-describedby="sample-export-warn-body"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[4px] border border-line-strong bg-surface p-6 text-ink shadow-[0_28px_70px_-24px_rgba(27,25,21,0.4)]"
          >
            <h2 id="sample-export-warn-title" className="font-display text-3xl leading-[1.05] text-ink">
              This sheet still has sample details
            </h2>
            <p id="sample-export-warn-body" className="mt-3 text-sm leading-relaxed text-muted">
              The profile is still set to {SAMPLE_PORTFOLIO.profile.name}. Edit the sheet first, or
              export it as it is.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingExportAction(null);
                  setSheetTab('profile');
                  if (viewMode === 'preview') setViewMode('split');
                  setTimeout(() => firstTabRef.current?.focus(), 0);
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[3px] bg-accent px-4 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
              >
                Edit my details
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = pendingExportAction;
                  setPendingExportAction(null);
                  executeExportAction(act);
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-[3px] border border-line-strong px-4 text-xs font-medium text-ink transition-colors hover:bg-paper-deep"
              >
                Export sample anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
