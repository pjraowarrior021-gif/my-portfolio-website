import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Columns2,
  Command,
  Compass,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileJson,
  Globe,
  HelpCircle,
  Layers,
  Monitor,
  Package,
  Palette,
  Pencil,
  Plus,
  Redo2,
  SlidersHorizontal,
  Smartphone,
  Table2,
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
import { getContrastForeground } from './utils/color';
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
  return 'atrium-monolith';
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
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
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

  useFocusTrap({
    open: pendingExportAction !== null,
    containerRef: sampleWarnDialogRef,
    onClose: () => setPendingExportAction(null),
  });

  const isSampleData =
    JSON.stringify({ ...data, theme: SAMPLE_PORTFOLIO.theme, accentColor: SAMPLE_PORTFOLIO.accentColor }) ===
    JSON.stringify(SAMPLE_PORTFOLIO);
  const anyStudioModalOpen =
    deployOpen || pasteModalOpen || switcherOpen || paletteOpen || guideOpen || pendingExportAction !== null;
  const activeTemplateMeta = getTemplateBySlug(activeTemplateSlug);
  const readiness = computePortfolioReadiness(data);
  const tourSteps = [
    {
      id: 'templates',
      title: 'Pick from 32 Photo-Driven 3D Worlds',
      description: 'Each template animates your portrait with its own camera rig, GLSL shader, lighting, and typography.',
      actionLabel: 'Open 32 Templates',
      onAction: () => setSwitcherOpen(true),
    },
    {
      id: 'inline-edit',
      title: '1-Click Photo & Inline Text Editing',
      description: 'Click any text directly in the live preview to edit it, or click Add Photo under the 3D stage to animate your image.',
      actionLabel: 'Focus Preview',
      onAction: () => {
        if (viewMode === 'sheet') setViewMode('split');
        setPreviewEngine('templates');
      },
    },
    {
      id: 'paste-resume',
      title: 'Paste Resume / Bio Auto-Fill',
      description: 'Have an existing CV or LinkedIn bio? Paste it to auto-populate projects, experience, education, and skills locally.',
      actionLabel: 'Open Paste Resume',
      onAction: () => setPasteModalOpen(true),
    },
    {
      id: 'responsive',
      title: 'Check Desktop & Phone Aspect Ratios',
      description: 'Switch between Desktop and Mobile preview modes to verify your 3D stage and layout fit cleanly on every screen.',
      actionLabel: previewViewport === 'desktop' ? 'Test Mobile View' : 'Test Desktop View',
      onAction: () => {
        if (viewMode === 'sheet') setViewMode('preview');
        setPreviewViewport((v) => (v === 'desktop' ? 'mobile' : 'desktop'));
      },
    },
    {
      id: 'readiness',
      title: `ATS & Portfolio Readiness (${readiness.score}%)`,
      description: 'Track missing sections, export a printable PDF resume, or download a .vcf digital business card for instant sharing.',
      actionLabel: 'Open Tools & Score',
      onAction: () => setToolsOpen(true),
    },
    {
      id: 'deploy',
      title: 'Export Single-File HTML & Host Free 24/7',
      description: 'Download a self-contained HTML portfolio with zero backend fees, or follow the 1-click free hosting guide.',
      actionLabel: 'Open Host Guide',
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
  const accentFg = getContrastForeground(data.accentColor || '#D97706');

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

  const handleDownloadBundle = async () => {
    markQuickStartStep('exportSite');
    const bundle = await generateSiteBundle(data);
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
          setImportError('Invalid portfolio JSON: missing profile or projects array.');
        }
      } catch {
        setImportError('Could not parse JSON file. Please check the file format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const paletteCommands = useMemo<PaletteCommand[]>(
    () => [
      { id: 'cmd-templates', group: 'Action', label: 'Browse All 32 3D Templates', hint: 'Open template gallery', onRun: () => setSwitcherOpen(true) },
      { id: 'cmd-paste', group: 'Action', label: 'Import Resume / Bio (PDF or Text)', hint: 'Auto-fill Data Sheet locally', onRun: () => setPasteModalOpen(true) },
      { id: 'cmd-export-html', group: 'Action', label: 'Export Standalone index.html', hint: 'Zero-backend static site', onRun: () => requestExportAction('html') },
      { id: 'cmd-export-bundle', group: 'Action', label: 'Export Static Site Bundle (.zip)', hint: 'Case studies, sitemap, robots, OG images, 404', onRun: () => { void handleDownloadBundle(); } },
      { id: 'cmd-export-pdf', group: 'Action', label: 'Export Printable PDF Resume', hint: 'ATS-friendly layout', onRun: () => requestExportAction('pdf') },
      { id: 'cmd-export-vcard', group: 'Action', label: 'Save Contact Card (.vcf)', hint: 'Digital vCard 3.0', onRun: () => downloadVCard(data) },
      { id: 'cmd-export-json', group: 'Action', label: 'Download Data Sheet JSON', onRun: handleExportJson },
      { id: 'cmd-deploy', group: 'Action', label: 'Deploy Portfolio (Cloudflare / GitHub Pages)', onRun: () => requestExportAction('deploy') },
      { id: 'cmd-view-split', group: 'Action', label: 'Layout: Split View', onRun: () => setViewMode('split') },
      { id: 'cmd-view-sheet', group: 'Action', label: 'Layout: Data Sheet Only', onRun: () => setViewMode('sheet') },
      { id: 'cmd-view-preview', group: 'Action', label: 'Layout: Preview Only', onRun: () => setViewMode('preview') },
      { id: 'cmd-viewport-toggle', group: 'Action', label: `Switch to ${previewViewport === 'desktop' ? 'Mobile' : 'Desktop'} Preview`, onRun: () => setPreviewViewport((v) => (v === 'desktop' ? 'mobile' : 'desktop')) },
      { id: 'cmd-undo', group: 'Action', label: 'Undo Last Edit (Ctrl+Z)', onRun: handleUndo },
      { id: 'cmd-redo', group: 'Action', label: 'Redo Edit (Ctrl+Shift+Z)', onRun: handleRedo },
      { id: 'cmd-new-profile', group: 'Action', label: 'Duplicate Into New Local Profile', onRun: handleCreateProfile },
      { id: 'cmd-guide', group: 'Action', label: 'Open Studio User Guide', onRun: () => setGuideOpen(true) },
      { id: 'cmd-tour', group: 'Action', label: 'Start Interactive Tour', onRun: () => setTourOpen(true) },
      { id: 'tab-profile', group: 'Tab', label: 'Go to Profile & Socials', onRun: () => { setSheetTab('profile'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-projects', group: 'Tab', label: 'Go to Projects Sheet', onRun: () => { setSheetTab('projects'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-proof', group: 'Tab', label: 'Go to Clients & Press', onRun: () => { setSheetTab('proof'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-experience', group: 'Tab', label: 'Go to Experience & Education', onRun: () => { setSheetTab('experience'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-skills', group: 'Tab', label: 'Go to Skills & Stats', onRun: () => { setSheetTab('skills'); if (viewMode === 'preview') setViewMode('split'); } },
      { id: 'tab-extras', group: 'Tab', label: 'Go to Sections, SEO & Certs', onRun: () => { setSheetTab('extras'); if (viewMode === 'preview') setViewMode('split'); } },
      ...THEMES.map((t) => ({
        id: `theme-${t.id}`,
        group: 'Theme' as const,
        label: `Classic Theme: ${t.label}`,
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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0B0D10] text-[#E8EAED]">
      <a
        href="#studio-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#2DD4BF] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#04201C]"
      >
        Skip to studio
      </a>
      <div aria-hidden={anyStudioModalOpen || undefined} className="flex min-h-0 flex-1 flex-col">
      <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B0D10] px-4 py-2">
        {/* Left: Brand + Active 3D Template + Command Palette */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <div
              className="font-editorial flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-xs font-bold"
              style={{ backgroundColor: data.accentColor || '#2DD4BF', color: accentFg }}
            >
              F
            </div>
            <h1 className="font-editorial text-sm font-bold tracking-tight text-[#E8EAED]">
              FolioForge 3D
            </h1>
          </div>

          <button
            ref={templateTriggerRef}
            type="button"
            onClick={() => setSwitcherOpen(true)}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#13161C] px-2.5 py-1 text-xs font-medium text-[#E8EAED] hover:border-[#2DD4BF]/50 sm:min-h-[30px]"
            aria-label="Open 32 3D Templates Switcher"
            title="Switch 3D Photo Portfolio Template"
          >
            <Layers className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span className="max-w-[120px] truncate">{activeTemplateMeta.name}</span>
          </button>

          <button
            ref={paletteTriggerRef}
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#13161C] px-2.5 py-1 text-xs text-[#9AA3AF] hover:border-[#2DD4BF]/50 hover:text-[#E8EAED] md:inline-flex"
            aria-label="Open Command Palette (Ctrl+K)"
            title="Command Palette (Ctrl+K or /)"
          >
            <Command className="h-3 w-3" aria-hidden="true" />
            <span>Commands</span>
            <kbd className="rounded border border-white/10 bg-[#0B0D10] px-1 font-mono text-[10px]">
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Center: Layout & Viewport */}
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Studio layout mode"
            className="flex items-center rounded-md border border-white/10 bg-[#13161C] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'sheet'}
              onClick={() => setViewMode('sheet')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-medium sm:min-h-[28px] ${
                viewMode === 'sheet' ? 'bg-white/10 text-[#E8EAED]' : 'text-[#9AA3AF] hover:text-[#E8EAED]'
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
                viewMode === 'split' ? 'bg-white/10 text-[#E8EAED]' : 'text-[#9AA3AF] hover:text-[#E8EAED]'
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
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-medium sm:min-h-[28px] ${
                viewMode === 'preview' ? 'bg-white/10 text-[#E8EAED]' : 'text-[#9AA3AF] hover:text-[#E8EAED]'
              }`}
              aria-label="Preview Only"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          </div>

          {viewMode !== 'sheet' && (
            <div className="hidden items-center rounded-md border border-white/10 bg-[#13161C] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`cursor-pointer rounded p-1.5 ${
                  previewViewport === 'desktop'
                    ? 'bg-white/10 text-[#E8EAED]'
                    : 'text-[#9AA3AF] hover:text-[#E8EAED]'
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
                    ? 'bg-white/10 text-[#E8EAED]'
                    : 'text-[#9AA3AF] hover:text-[#E8EAED]'
                }`}
                aria-label="Mobile Preview"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Guide + Readiness + Tools Popover + Primary Export Actions */}
        <div className="flex items-center gap-2">
          <button
            ref={guideTriggerRef}
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#13161C] px-2.5 py-1 text-xs font-medium text-[#E8EAED] hover:border-white/20 sm:min-h-[30px]"
            aria-label="Open User Guide"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span className="hidden lg:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="hidden min-h-[30px] cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-[#13161C] px-2.5 py-1 text-xs font-medium text-[#E8EAED] hover:border-white/20 lg:inline-flex"
            aria-label="Start Step-by-Step Tour"
          >
            <Compass className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>Tour</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={toolsOpen}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#13161C] px-2.5 py-1 text-xs font-medium text-[#E8EAED] hover:border-white/20 sm:min-h-[30px]"
              aria-label="Studio Tools & Theme Settings"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tools</span>
              <span className="rounded bg-[#2DD4BF]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#2DD4BF]">
                {readiness.score}%
              </span>
            </button>

            {toolsOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-72 space-y-3 rounded-xl border border-[#27272A] bg-[#13161C] p-3.5 text-xs shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F5F2EB]">Studio Tools & Theme</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={history.past.length === 0}
                      aria-label="Undo"
                      title="Undo"
                      className="cursor-pointer rounded p-1 text-[#B5B0A6] hover:bg-[#27272A] hover:text-[#F5F2EB] disabled:opacity-35"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRedo}
                      disabled={history.future.length === 0}
                      aria-label="Redo"
                      title="Redo"
                      className="cursor-pointer rounded p-1 text-[#B5B0A6] hover:bg-[#27272A] hover:text-[#F5F2EB] disabled:opacity-35"
                    >
                      <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Preview Engine */}
                <div className="space-y-1">
                  <span className="text-[11px] text-[#9AA3AF]">Preview Engine</span>
                  <div className="grid grid-cols-2 gap-1 rounded-md border border-[#27272A] bg-[#0B0D10] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewEngine('templates')}
                      className={`cursor-pointer rounded py-1 text-[11px] font-medium ${
                        previewEngine === 'templates' ? 'bg-[#27272A] text-[#F5F2EB]' : 'text-[#9AA3AF]'
                      }`}
                    >
                      3D Worlds
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewEngine('classic')}
                      className={`cursor-pointer rounded py-1 text-[11px] font-medium ${
                        previewEngine === 'classic' ? 'bg-[#27272A] text-[#F5F2EB]' : 'text-[#9AA3AF]'
                      }`}
                    >
                      Classic
                    </button>
                  </div>
                </div>

                {/* Classic Theme & Accent */}
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[#9AA3AF]">Classic Theme & Accent</span>
                  <div role="tablist" aria-label="Portfolio theme" className="grid grid-cols-3 gap-1">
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
                        className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium ${
                          data.theme === t.id
                            ? 'border-[#2DD4BF] bg-[#27272A] text-[#F5F2EB]'
                            : 'border-[#27272A] bg-[#0B0D10] text-[#9AA3AF]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <Palette className="h-3.5 w-3.5 text-[#9AA3AF]" aria-hidden="true" />
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => {
                          setData({ ...data, accentColor: preset.hex });
                          markQuickStartStep('customizeTheme');
                        }}
                        className={`h-4 w-4 cursor-pointer rounded-full ${
                          data.accentColor === preset.hex ? 'scale-125 ring-2 ring-[#F5F2EB]' : ''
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

                {/* Local Profiles */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1 rounded-md border border-white/10 bg-[#0B0D10] px-2 py-1">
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
                          className="w-full bg-transparent text-xs text-[#E8EAED] focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save profile name"
                          className="cursor-pointer rounded p-1 text-[#2DD4BF] hover:bg-white/5"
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
                          className="w-full bg-transparent text-xs text-[#E8EAED] focus:outline-none"
                        >
                          {profilesStore.profiles.map((p) => (
                            <option key={p.id} value={p.id} className="bg-[#13161C] text-[#E8EAED]">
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
                          className="cursor-pointer rounded p-1 text-[#9AA3AF] hover:text-[#E8EAED]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={handleCreateProfile}
                          aria-label="New local profile"
                          title="Duplicate into new profile"
                          className="cursor-pointer rounded p-1 text-[#9AA3AF] hover:text-[#E8EAED]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {profilesStore.profiles.length > 1 && (
                          <button
                            type="button"
                            onClick={handleDeleteProfile}
                            aria-label="Delete current profile"
                            className="cursor-pointer rounded p-1 text-[#9AA3AF] hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* File & Export Utilities */}
                <div className="grid grid-cols-2 gap-1.5 border-t border-[#27272A] pt-2.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#0B0D10] px-2 py-1.5 text-[11px] font-medium text-[#F5F2EB] hover:bg-[#1E1E24]"
                  >
                    <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                    JSON
                  </button>
                  <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#0B0D10] px-2 py-1.5 text-[11px] font-medium text-[#F5F2EB] hover:bg-[#1E1E24]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Load JSON
                    <input type="file" accept=".json,application/json" className="sr-only" onChange={handleImportJson} />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      requestExportAction('pdf');
                    }}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#0B0D10] px-2 py-1.5 text-[11px] font-medium text-[#F5F2EB] hover:bg-[#1E1E24]"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    PDF Resume
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenInNewTab}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#0B0D10] px-2 py-1.5 text-[11px] font-medium text-[#F5F2EB] hover:bg-[#1E1E24]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Site
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadVCard(data)}
                    className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#0B0D10] px-2 py-1.5 text-[11px] font-medium text-[#2DD4BF] hover:bg-[#1E1E24]"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Save Contact Card (.vcf)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setToolsOpen(false);
                      void handleDownloadBundle();
                    }}
                    className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2 py-1.5 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                  >
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Site Bundle (.zip)
                  </button>
                </div>

                {/* ATS & Portfolio Readiness Score */}
                <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#E8EAED]">Portfolio Readiness</span>
                    <span className="font-mono font-bold tabular-nums text-[#2DD4BF]">{readiness.score}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B0D10]">
                    <div className="h-full bg-[#2DD4BF]" style={{ width: `${readiness.score}%` }} />
                  </div>
                  <ul className="space-y-1 pt-0.5 text-[10px]">
                    {readiness.checks.map((c) => {
                      const targetTab: SheetTab =
                        c.id === 'projects' ? 'projects' : c.id === 'experience' ? 'experience' : 'profile';
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSheetTab(targetTab);
                              if (viewMode === 'preview') setViewMode('split');
                              setToolsOpen(false);
                            }}
                            className={`w-full cursor-pointer text-left hover:underline ${
                              c.passed ? 'text-[#9AA3AF]' : 'text-amber-300'
                            }`}
                            title={c.hint}
                          >
                            {c.passed ? '✓' : '○'} {c.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {quickStart.dismissed && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickStart((prev) => ({ ...prev, dismissed: false }));
                      setToolsOpen(false);
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Show quick start
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => requestExportAction('html')}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md bg-[#2DD4BF] px-3 py-1 text-xs font-semibold text-[#04201C] transition hover:opacity-90 sm:min-h-[30px]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export HTML
          </button>

          <button
            ref={deployTriggerRef}
            type="button"
            onClick={() => requestExportAction('deploy')}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#13161C] px-3 py-1 text-xs font-semibold text-[#E8EAED] hover:border-white/20 sm:min-h-[30px]"
          >
            <Globe className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span className="hidden sm:inline">Deploy</span>
          </button>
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

      <main ref={mainRef} id="studio-main" className="flex min-h-0 flex-1 overflow-hidden">
        {(viewMode === 'split' || viewMode === 'sheet') && (
          <section
            aria-label="Portfolio Data Sheet Editor"
            style={viewMode === 'split' ? { flexBasis: `${splitRatio}%` } : undefined}
            className={`${
              viewMode === 'split' ? 'w-full md:w-auto md:shrink-0 md:grow-0' : 'w-full'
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
            className="hidden w-1.5 shrink-0 cursor-col-resize bg-white/[0.06] transition-colors hover:bg-[#2DD4BF]/60 focus-visible:bg-[#2DD4BF] md:block"
            title="Drag or use Left/Right arrows to resize panes"
          />
        )}

        {(viewMode === 'split' || viewMode === 'preview') && (
          <section
            aria-label="Live 3D Portfolio Preview"
            className={`${
              viewMode === 'split' ? 'hidden md:block md:flex-1 md:min-w-0' : 'w-full'
            } h-full overflow-y-auto bg-[#0B0D10]`}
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
            {previewEngine === 'templates' ? (
              <Suspense
                fallback={
                  <div className="flex h-full min-h-[480px] items-center justify-center bg-[#0B0B0D] text-xs font-mono text-[#B5B0A6]">
                    Loading 3D world: {activeTemplateMeta.name}...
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
            triggerRef={guideTriggerRef}
            onClose={() => setGuideOpen(false)}
            onOpenTemplates={() => setSwitcherOpen(true)}
            onStartTour={() => setTourOpen(true)}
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
