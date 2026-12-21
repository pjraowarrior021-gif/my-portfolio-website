import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
  Upload,
  Download,
  User,
  FolderKanban,
  Briefcase,
  Cpu,
  Award,
  RotateCcw,
  Undo2,
  Redo2,
  History,
  Type,
  ImagePlus,
  Newspaper,
  X,
  FileText,
} from 'lucide-react';
import { compressImageFile } from '../utils/image';
import type {
  CaseStudyLayoutStyle,
  NoteItem,
  PortfolioData,
  PortfolioSectionId,
  ProjectItem,
  ProjectMetric,
  ProjectGalleryItem,
  ClientItem,
  PressItem,
  ExperienceItem,
  EducationItem,
  SkillGroup,
  StatItem,
  TestimonialItem,
  CertificationItem,
} from '../types/portfolio';
import { parseCsv, toCsv } from '../utils/csv';
import { readWoff2AsCustomFont } from '../utils/fonts';
import {
  createSnapshotRecord,
  loadNamedSnapshots,
  saveNamedSnapshots,
  type NamedSnapshot,
} from '../utils/portfolioSnapshots';
import { safeImageUrl } from '../utils/sanitize';

export type SheetTab = 'profile' | 'projects' | 'proof' | 'experience' | 'skills' | 'extras';

interface DataSheetEditorProps {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  activeTab?: SheetTab;
  onTabChange?: (tab: SheetTab) => void;
  firstTabRef?: React.RefObject<HTMLButtonElement | null>;
  onOpenPasteResume?: () => void;
  pasteTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

const TABS: { id: SheetTab; label: string; icon: React.ReactNode }[] = [
  { id: 'profile', label: 'Profile', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'projects', label: 'Projects', icon: <FolderKanban className="w-3.5 h-3.5" /> },
  { id: 'proof', label: 'Clients & Press', icon: <Newspaper className="w-3.5 h-3.5" /> },
  { id: 'experience', label: 'Experience', icon: <Briefcase className="w-3.5 h-3.5" /> },
  { id: 'skills', label: 'Skills & Stats', icon: <Cpu className="w-3.5 h-3.5" /> },
  { id: 'extras', label: 'Quotes & Certs', icon: <Award className="w-3.5 h-3.5" /> },
];

export const DataSheetEditor: React.FC<DataSheetEditorProps> = ({
  data,
  onChange,
  onLoadSample,
  onClearAll,
  activeTab: controlledTab,
  onTabChange,
  firstTabRef,
  onOpenPasteResume,
  pasteTriggerRef,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}) => {
  const [fontError, setFontError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<NamedSnapshot[]>(() => loadNamedSnapshots());
  const [snapshotName, setSnapshotName] = useState('');
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  const handleFontUpload = async (slot: 'display' | 'body', file: File | undefined) => {
    if (!file) return;
    setFontError(null);
    const { asset, error } = await readWoff2AsCustomFont(file, slot);
    if (error || !asset) {
      setFontError(error || 'Could not load font file.');
      return;
    }
    onChange({
      ...data,
      customFonts: {
        ...(data.customFonts ?? {}),
        [slot]: asset,
      },
    });
  };

  const handleRemoveFont = (slot: 'display' | 'body') => {
    const next = { ...(data.customFonts ?? {}) };
    delete next[slot];
    onChange({
      ...data,
      customFonts: Object.keys(next).length > 0 ? next : undefined,
    });
  };

  const handleSaveSnapshot = () => {
    setSnapshotError(null);
    setSnapshotNotice(null);
    const record = createSnapshotRecord(snapshotName, data);
    const next = [record, ...snapshots];
    const res = saveNamedSnapshots(next);
    if (!res.ok) {
      setSnapshotError(res.error || 'Could not save snapshot.');
      return;
    }
    setSnapshots(next);
    setSnapshotName('');
    setSnapshotNotice(`Saved "${record.name}".`);
  };

  const handleDeleteSnapshot = (id: string) => {
    setSnapshotError(null);
    setSnapshotNotice(null);
    const next = snapshots.filter((s) => s.id !== id);
    const res = saveNamedSnapshots(next);
    if (!res.ok) {
      setSnapshotError(res.error || 'Could not update snapshots.');
      return;
    }
    setSnapshots(next);
  };

  const handleExportSnapshotsBackup = () => {
    const blob = new Blob([JSON.stringify(snapshots, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'folioforge-snapshots.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  const [internalTab, setInternalTab] = useState<SheetTab>('profile');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: SheetTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };
  const [csvModal, setCsvModal] = useState<{ open: boolean; target: 'projects' | 'experience' | 'skills' }>({
    open: false,
    target: 'projects',
  });
  const [csvInput, setCsvInput] = useState('');
  const [csvStatus, setCsvStatus] = useState('');

  const updateProfile = (field: keyof PortfolioData['profile'], value: string) => {
    onChange({ ...data, profile: { ...data.profile, [field]: value } });
  };

  const updateSocial = (field: keyof PortfolioData['socials'], value: string) => {
    onChange({ ...data, socials: { ...data.socials, [field]: value } });
  };

  // Generic array helpers
  const updateRow = <T extends { id: string }>(
    key: 'projects' | 'experience' | 'education' | 'skills' | 'stats' | 'testimonials' | 'certifications',
    id: string,
    patch: Partial<T>
  ) => {
    const list = data[key] as unknown as T[];
    onChange({
      ...data,
      [key]: list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const removeRow = <T extends { id: string }>(
    key: 'projects' | 'experience' | 'education' | 'skills' | 'stats' | 'testimonials' | 'certifications',
    id: string
  ) => {
    const list = data[key] as unknown as T[];
    onChange({
      ...data,
      [key]: list.filter((item) => item.id !== id),
    });
  };

  const moveRow = <T extends { id: string }>(
    key: 'projects' | 'experience' | 'education' | 'skills' | 'stats' | 'testimonials' | 'certifications',
    index: number,
    delta: -1 | 1
  ) => {
    const list = [...(data[key] as unknown as T[])];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    onChange({ ...data, [key]: list });
  };

  const toggleSection = (sectionId: PortfolioSectionId) => {
    const current = new Set<PortfolioSectionId>(data.hiddenSections ?? []);
    if (current.has(sectionId)) current.delete(sectionId);
    else current.add(sectionId);
    onChange({ ...data, hiddenSections: Array.from(current) });
  };

  const updateSeo = (field: keyof NonNullable<PortfolioData['seo']>, value: string) => {
    onChange({ ...data, seo: { ...(data.seo ?? {}), [field]: value } });
  };

  const updateAnalytics = (patch: Partial<NonNullable<PortfolioData['analytics']>>) => {
    onChange({
      ...data,
      analytics: { provider: 'none', ...(data.analytics ?? {}), ...patch },
    });
  };

  const clients = data.clients ?? [];
  const press = data.press ?? [];
  const setClients = (next: ClientItem[]) => onChange({ ...data, clients: next });
  const setPress = (next: PressItem[]) => onChange({ ...data, press: next });

  const handleImportCsv = () => {
    const rows = parseCsv(csvInput);
    if (rows.length === 0) {
      setCsvStatus('No valid CSV rows found. Make sure the first line is headers.');
      return;
    }

    if (csvModal.target === 'projects') {
      const mapped: ProjectItem[] = rows.map((r) => ({
        id: uid('pr'),
        title: r.title || r.name || 'Untitled Project',
        category: r.category || r.tag || 'General',
        summary: r.summary || r.description || '',
        details: r.details || '',
        impact: r.impact || r.metric || '',
        tech: r.tech || r.stack || r.skills || '',
        liveUrl: r.liveurl || r.live_url || r.url || '',
        repoUrl: r.repourl || r.repo_url || r.github || '',
        imageUrl: r.imageurl || r.image_url || '',
        featured: (r.featured || '').toLowerCase() === 'true' || r.featured === '1',
      }));
      onChange({ ...data, projects: [...data.projects, ...mapped] });
    } else if (csvModal.target === 'experience') {
      const mapped: ExperienceItem[] = rows.map((r) => ({
        id: uid('ex'),
        role: r.role || r.title || '',
        company: r.company || r.organization || '',
        period: r.period || r.dates || '',
        location: r.location || '',
        highlights: r.highlights || r.description || '',
      }));
      onChange({ ...data, experience: [...data.experience, ...mapped] });
    } else if (csvModal.target === 'skills') {
      const mapped: SkillGroup[] = rows.map((r) => ({
        id: uid('sk'),
        category: r.category || r.group || 'Skills',
        items: r.items || r.skills || '',
      }));
      onChange({ ...data, skills: [...data.skills, ...mapped] });
    }

    setCsvInput('');
    setCsvStatus('');
    setCsvModal({ ...csvModal, open: false });
  };

  const handleDownloadCsv = (target: 'projects' | 'experience' | 'skills') => {
    let csv = '';
    if (target === 'projects') {
      csv = toCsv(data.projects as unknown as Record<string, unknown>[], [
        'title',
        'category',
        'summary',
        'impact',
        'tech',
        'liveUrl',
        'repoUrl',
        'featured',
      ]);
    } else if (target === 'experience') {
      csv = toCsv(data.experience as unknown as Record<string, unknown>[], [
        'role',
        'company',
        'period',
        'location',
        'highlights',
      ]);
    } else {
      csv = toCsv(data.skills as unknown as Record<string, unknown>[], ['category', 'items']);
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-${target}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inputClass =
    'w-full rounded-[2px] border border-line bg-surface px-3 py-2 text-xs text-ink placeholder:text-faint transition-colors focus:border-accent';
  const cellInputClass =
    'w-full bg-transparent px-2.5 py-2 text-xs text-ink placeholder:text-faint focus:bg-paper focus:outline-none';
  const labelClass = 'mb-1 block text-[11px] text-muted';
  const sheetTabClass = (active: boolean) =>
    `inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 bg-transparent px-0.5 text-xs transition-colors ${
      active
        ? 'border-ink font-medium text-ink'
        : 'border-transparent text-muted hover:border-line-strong hover:text-ink'
    }`;
  const sheetActionClass =
    'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] text-xs text-muted transition-colors hover:text-ink';
  const sheetPrimaryClass =
    'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[3px] bg-accent px-3 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover';
  const sheetSecondaryClass =
    'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[3px] border border-line-strong bg-surface px-2.5 text-xs text-ink transition-colors hover:bg-paper-deep';
  const sectionTitleClass = 'font-display text-2xl leading-none text-ink';
  const avatarPreview = safeImageUrl(data.profile.avatarUrl);

  return (
    <div className="flex h-full flex-col bg-paper text-ink">
      <div className="shrink-0 border-b border-line bg-paper px-4 pt-4 md:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h2 className="font-display text-[28px] leading-none text-ink">Data sheet</h2>
            <span className="truncate text-[11px] text-muted">
              {data.profile.name || 'Untitled portfolio'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {(onUndo || onRedo) && (
              <div className="flex items-center gap-1 pr-1">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  aria-label="Undo last edit"
                  title="Undo"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onRedo}
                  disabled={!canRedo}
                  aria-label="Redo edit"
                  title="Redo"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            {onOpenPasteResume && (
              <button
                ref={pasteTriggerRef}
                type="button"
                onClick={onOpenPasteResume}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs font-medium text-accent underline decoration-accent/35 underline-offset-4 transition-colors hover:decoration-accent"
                title="Parse a resume or bio into the sheet"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Paste resume
              </button>
            )}
            <button
              type="button"
              onClick={onLoadSample}
              className={sheetActionClass}
              title="Replace the sheet with a filled-in sample"
            >
              Load sample
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className={sheetActionClass}
              title="Clear every field"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear sheet
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Data sheet sections"
          className="mx-auto mt-4 flex max-w-3xl gap-x-3 overflow-x-auto"
        >
          {TABS.map((tab, idx) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-tab={tab.id}
                ref={idx === 0 ? firstTabRef : undefined}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={sheetTabClass(active)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 md:px-6 md:py-8">
        {activeTab === 'profile' && (
          <div className="space-y-8">
            <div className="border-b border-line pb-5">
              <h2 className="font-display text-4xl leading-none text-ink">Profile</h2>
              <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-muted">
                Your name, role, and the first lines visitors read. Changes appear in the preview as
                you type.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className={sectionTitleClass}>Identity</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    className={inputClass}
                    value={data.profile.name}
                    onChange={(e) => updateProfile('name', e.target.value)}
                    placeholder="e.g., Hannah Osei"
                  />
                </div>
                <div>
                  <label className={labelClass}>Role / Title</label>
                  <input
                    className={inputClass}
                    value={data.profile.role}
                    onChange={(e) => updateProfile('role', e.target.value)}
                    placeholder="e.g., Full-Stack Engineer"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Hero Headline</label>
                <input
                  className={inputClass}
                  value={data.profile.headline}
                  onChange={(e) => updateProfile('headline', e.target.value)}
                  placeholder="e.g., I build fast, resilient web products."
                />
              </div>

              <div>
                <label className={labelClass}>Hero Tagline (1-2 lines)</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={data.profile.tagline}
                  onChange={(e) => updateProfile('tagline', e.target.value)}
                  placeholder="Short value proposition shown under the headline..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Location</label>
                  <input
                    className={inputClass}
                    value={data.profile.location}
                    onChange={(e) => updateProfile('location', e.target.value)}
                    placeholder="e.g., Bengaluru or Remote"
                  />
                </div>
                <div>
                  <label className={labelClass}>Availability Status (leave blank to hide)</label>
                  <input
                    className={inputClass}
                    value={data.profile.availability}
                    onChange={(e) => updateProfile('availability', e.target.value)}
                    placeholder="e.g., Open to Senior Roles"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Contact Email</label>
                  <input
                    type="email"
                    className={inputClass}
                    value={data.profile.email}
                    onChange={(e) => updateProfile('email', e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className={labelClass}>Resume / CV URL (optional)</label>
                  <input
                    className={inputClass}
                    value={data.profile.resumeUrl}
                    onChange={(e) => updateProfile('resumeUrl', e.target.value)}
                    placeholder="https://... or #contact"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Booking URL (Cal.com, Calendly, etc.)</label>
                  <input
                    className={inputClass}
                    value={data.profile.bookingUrl ?? ''}
                    onChange={(e) => updateProfile('bookingUrl', e.target.value)}
                    placeholder="https://cal.com/you/intro"
                  />
                </div>
                <div>
                  <label className={labelClass}>Showreel Video URL (.mp4 / .webm)</label>
                  <input
                    className={inputClass}
                    value={data.profile.reelUrl ?? ''}
                    onChange={(e) => updateProfile('reelUrl', e.target.value)}
                    placeholder="https://.../showreel.mp4"
                  />
                </div>
                <div>
                  <label className={labelClass}>Showreel Poster Image URL</label>
                  <input
                    className={inputClass}
                    value={data.profile.reelPosterUrl ?? ''}
                    onChange={(e) => updateProfile('reelPosterUrl', e.target.value)}
                    placeholder="https://.../reel-poster.jpg"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Portrait (drag and drop, upload, or URL)</label>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (!file) return;
                    try {
                      const dataUrl = await compressImageFile(file, 400, 400, 0.85);
                      updateProfile('avatarUrl', dataUrl);
                    } catch {
                      // Ignore non-image drops
                    }
                  }}
                  className="flex flex-wrap items-center gap-2.5 rounded-[2px] border border-dashed border-line-strong bg-surface p-2.5"
                >
                  {avatarPreview && (
                    <img
                      src={avatarPreview}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-[2px] border border-line object-cover"
                    />
                  )}
                  <label className={sheetSecondaryClass}>
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload or drop
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressImageFile(file, 400, 400, 0.85);
                          updateProfile('avatarUrl', dataUrl);
                        } catch {
                          // Ignore invalid image
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    className="min-w-[160px] flex-1 bg-transparent px-1 text-xs text-ink placeholder:text-faint focus:outline-none"
                    value={data.profile.avatarUrl.startsWith('data:') ? '(Uploaded local image)' : data.profile.avatarUrl}
                    onChange={(e) => updateProfile('avatarUrl', e.target.value)}
                    placeholder="Or paste an image URL"
                    aria-label="Portrait image URL"
                  />
                  {data.profile.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => updateProfile('avatarUrl', '')}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper-deep hover:text-accent"
                      title="Clear image"
                      aria-label="Clear portrait image"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="mt-2">
                  <label className={labelClass}>Avatar alt text (for screen readers)</label>
                  <input
                    className={inputClass}
                    value={data.profile.avatarAlt ?? ''}
                    onChange={(e) => updateProfile('avatarAlt', e.target.value)}
                    placeholder="Defaults to your full name"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Contact form key or endpoint (optional: Web3Forms key or Formspree URL)
                </label>
                <input
                  className={inputClass}
                  value={data.profile.contactFormEndpoint ?? ''}
                  onChange={(e) => updateProfile('contactFormEndpoint', e.target.value)}
                  placeholder="Paste a Web3Forms access key or https://formspree.io/f/..."
                />
              </div>

              <div>
                <label className={labelClass}>About</label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={data.profile.bio}
                  onChange={(e) => updateProfile('bio', e.target.value)}
                  placeholder="A short paragraph about your background, craft, and what you like building."
                />
              </div>
            </div>

            <div className="space-y-4 border-t border-line pt-6">
              <h3 className={sectionTitleClass}>Social links</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>GitHub URL</label>
                  <input
                    className={inputClass}
                    value={data.socials.github}
                    onChange={(e) => updateSocial('github', e.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>
                <div>
                  <label className={labelClass}>LinkedIn URL</label>
                  <input
                    className={inputClass}
                    value={data.socials.linkedin}
                    onChange={(e) => updateSocial('linkedin', e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
                <div>
                  <label className={labelClass}>X / Twitter URL</label>
                  <input
                    className={inputClass}
                    value={data.socials.twitter}
                    onChange={(e) => updateSocial('twitter', e.target.value)}
                    placeholder="https://x.com/username"
                  />
                </div>
                <div>
                  <label className={labelClass}>Personal Website / Blog</label>
                  <input
                    className={inputClass}
                    value={data.socials.website}
                    onChange={(e) => updateSocial('website', e.target.value)}
                    placeholder="https://yoursite.dev"
                  />
                </div>
                <div>
                  <label className={labelClass}>Dribbble URL</label>
                  <input
                    className={inputClass}
                    value={data.socials.dribbble}
                    onChange={(e) => updateSocial('dribbble', e.target.value)}
                    placeholder="https://dribbble.com/username"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-line pt-6">
              <div className="flex items-center gap-2">
                <Type className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3 className={sectionTitleClass}>Custom fonts (.woff2)</h3>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                Optional local `.woff2` fonts (max 500 KB each). Previewed live in the studio and
                embedded in exports; Google Fonts remain the default fallback.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['display', 'body'] as const).map((slot) => {
                  const asset = data.customFonts?.[slot];
                  return (
                    <div key={slot} className="rounded-[2px] border border-line bg-surface p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink">
                          {slot === 'display' ? 'Display font' : 'Body font'}
                        </span>
                        {asset && (
                          <button
                            type="button"
                            onClick={() => handleRemoveFont(slot)}
                            aria-label={`Remove ${slot} font`}
                            className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted hover:text-accent"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-muted">
                        {asset ? `${asset.name} (${Math.round(asset.sizeBytes / 1024)} KB)` : 'Using default font'}
                      </p>
                      <label className="mt-2.5 inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[2px] border border-line-strong bg-paper px-2.5 text-[11px] font-medium text-ink hover:bg-paper-deep">
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>{asset ? 'Replace .woff2' : 'Upload .woff2'}</span>
                        <input
                          type="file"
                          accept=".woff2,font/woff2"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            void handleFontUpload(slot, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
              {fontError && (
                <p role="alert" className="text-xs text-accent">
                  {fontError}
                </p>
              )}
            </div>

            <div className="space-y-4 border-t border-line pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-accent" aria-hidden="true" />
                  <h3 className={sectionTitleClass}>Named snapshots</h3>
                </div>
                {snapshots.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportSnapshotsBackup}
                    className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-[2px] border border-line bg-surface px-2.5 text-[11px] text-ink-soft hover:border-line-strong hover:text-ink"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    Export backup JSON
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  className={`${inputClass} min-w-[200px] flex-1`}
                  value={snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                  placeholder="e.g., Before Q1 rewrite…"
                  aria-label="Snapshot name"
                />
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3 text-xs font-medium text-accent-fg hover:bg-accent-hover"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Save snapshot
                </button>
              </div>
              {snapshotError && (
                <p role="alert" className="text-xs text-accent">
                  {snapshotError}
                </p>
              )}
              {snapshotNotice && (
                <p role="status" className="text-xs text-muted">
                  {snapshotNotice}
                </p>
              )}
              {snapshots.length > 0 ? (
                <ul className="divide-y divide-line rounded-[2px] border border-line bg-surface">
                  {snapshots.map((snap) => (
                    <li key={snap.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{snap.name}</p>
                        <p className="font-mono text-[10px] text-muted">
                          {new Date(snap.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onChange(JSON.parse(JSON.stringify(snap.data)));
                            setSnapshotNotice(`Restored "${snap.name}".`);
                          }}
                          className="cursor-pointer rounded-[2px] border border-line-strong px-2 py-1 text-[11px] text-ink hover:bg-paper"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSnapshot(snap.id)}
                          aria-label={`Delete snapshot ${snap.name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:bg-paper hover:text-accent"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted">No named snapshots saved in this browser yet.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="border-b border-line pb-5">
              <h2 className="font-display text-4xl leading-none text-ink">Projects</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
                Edit rows inline or bring in a CSV. Pin the projects you want visitors to see first.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Project list{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.projects.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">
                    Scroll the table sideways for links and cover uploads.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvStatus('');
                      setCsvModal({ open: true, target: 'projects' });
                    }}
                    className={sheetSecondaryClass}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Import CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadCsv('projects')}
                    className={sheetSecondaryClass}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: [
                          ...data.projects,
                          {
                            id: uid('pr'),
                            title: 'New project',
                            category: 'Web app',
                            summary: 'Describe what this project does and why it matters.',
                            details: '',
                            impact: '',
                            tech: 'TypeScript, React',
                            liveUrl: '',
                            repoUrl: '',
                            imageUrl: '',
                            featured: true,
                          },
                        ],
                      })
                    }
                    className={sheetPrimaryClass}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add project
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="w-8 px-2.5 py-2.5">#</th>
                      <th className="px-2.5 py-2.5">Title</th>
                      <th className="px-2.5 py-2.5">Category</th>
                      <th className="px-2.5 py-2.5">Summary</th>
                      <th className="px-2.5 py-2.5">Impact</th>
                      <th className="px-2.5 py-2.5">Stack (comma-separated)</th>
                      <th className="px-2.5 py-2.5">Live URL</th>
                      <th className="px-2.5 py-2.5">Repo URL</th>
                      <th className="px-2.5 py-2.5 text-center">Cover</th>
                      <th className="px-2.5 py-2.5 text-center">Feature</th>
                      <th className="w-9 px-2.5 py-2.5"></th>
                    </tr>
                  </thead>
                <tbody className="divide-y divide-line">
                  {data.projects.map((proj, idx) => (
                    <tr key={proj.id} className="hover:bg-paper-deep/60">
                      <td className="px-2.5 py-2 text-[11px] text-faint font-mono">{idx + 1}</td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.title}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { title: e.target.value })}
                          placeholder="Project title"
                        />
                      </td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.category}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { category: e.target.value })}
                          placeholder="Category"
                        />
                      </td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.summary}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { summary: e.target.value })}
                          placeholder="1-line summary"
                        />
                      </td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.impact}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { impact: e.target.value })}
                          placeholder="e.g., 2x faster"
                        />
                      </td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.tech}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { tech: e.target.value })}
                          placeholder="React, Node"
                        />
                      </td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.liveUrl}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { liveUrl: e.target.value })}
                          placeholder="https://..."
                        />
                      </td>
                      <td className="border-l border-line">
                        <input
                          className={cellInputClass}
                          value={proj.repoUrl}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { repoUrl: e.target.value })}
                          placeholder="https://github.com/..."
                        />
                      </td>
                      <td className="border-l border-line text-center px-1.5">
                        <div className="inline-flex items-center gap-1">
                          <label
                            className="cursor-pointer inline-flex items-center gap-1 rounded border border-line bg-paper-deep px-1.5 py-1 text-[10px] text-ink hover:bg-line"
                            title="Upload project cover image"
                          >
                            <ImagePlus className="w-3 h-3 text-accent" />
                            {proj.imageUrl ? 'Img' : 'Add'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const dataUrl = await compressImageFile(file, 960, 540, 0.82);
                                  updateRow<ProjectItem>('projects', proj.id, { imageUrl: dataUrl });
                                } catch {
                                  // Ignore invalid image
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {proj.imageUrl && (
                            <button
                              type="button"
                              onClick={() => updateRow<ProjectItem>('projects', proj.id, { imageUrl: '' })}
                              className="text-faint hover:text-accent"
                              title="Remove cover"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="border-l border-line text-center">
                        <input
                          type="checkbox"
                          checked={proj.featured}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { featured: e.target.checked })}
                          className="h-3.5 w-3.5 accent-accent"
                          title="Featured project"
                        />
                      </td>
                      <td className="border-l border-line text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => moveRow<ProjectItem>('projects', data.projects.indexOf(proj), -1)}
                          disabled={data.projects.indexOf(proj) === 0}
                          className="p-1 text-faint hover:text-ink disabled:opacity-30"
                          title="Move up"
                          aria-label="Move project up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRow<ProjectItem>('projects', data.projects.indexOf(proj), 1)}
                          disabled={data.projects.indexOf(proj) === data.projects.length - 1}
                          className="p-1 text-faint hover:text-ink disabled:opacity-30"
                          title="Move down"
                          aria-label="Move project down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRow<ProjectItem>('projects', proj.id)}
                          className="p-1.5 text-faint hover:text-accent"
                          title="Delete row"
                          aria-label="Delete project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {data.projects.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-xs text-faint">
                        No projects yet. Click "Add Row" or "Import CSV".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 pt-2">
              <div>
                <h3 className="text-xs font-semibold text-ink">Case Study Deep-Dive</h3>
                <p className="text-[11px] text-faint">
                  Metrics, challenge/process/outcome, gallery, and video power the full case study view and exported pages.
                </p>
              </div>
              {data.projects.length === 0 && (
                <p className="rounded-[3px] border border-dashed border-line bg-surface px-4 py-5 text-xs text-faint">
                  Add a project to write its case study.
                </p>
              )}
              {data.projects.map((proj) => {
                const metrics: ProjectMetric[] = proj.metrics ?? [];
                const gallery: ProjectGalleryItem[] = proj.gallery ?? [];
                const setProjectField = (patch: Partial<ProjectItem>) =>
                  updateRow<ProjectItem>('projects', proj.id, patch);
                return (
                  <details
                    key={proj.id}
                    className="rounded-[3px] border border-line bg-surface px-4 py-3"
                  >
                    <summary className="cursor-pointer text-xs font-semibold text-ink">
                      {proj.title || 'Untitled project'}
                      <span className="ml-2 text-[11px] font-normal text-faint">
                        {metrics.length} metric{metrics.length === 1 ? '' : 's'}, {gallery.length} gallery image
                        {gallery.length === 1 ? '' : 's'}
                      </span>
                    </summary>
                    <div className="mt-4 space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Your Role</label>
                          <input
                            className={inputClass}
                            value={proj.role ?? ''}
                            onChange={(e) => setProjectField({ role: e.target.value })}
                            placeholder="e.g., Lead Product Designer"
                          />
                        </div>
                        <div>
                          <label className={labelClass}>URL Slug (bundle export)</label>
                          <input
                            className={inputClass}
                            value={proj.slug ?? ''}
                            onChange={(e) => setProjectField({ slug: e.target.value })}
                            placeholder="Auto-generated from title"
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Cover Image Alt Text</label>
                          <input
                            className={inputClass}
                            value={proj.imageAlt ?? ''}
                            onChange={(e) => setProjectField({ imageAlt: e.target.value })}
                            placeholder="Describe the cover image"
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Video URL (.mp4 / .webm)</label>
                          <input
                            className={inputClass}
                            value={proj.videoUrl ?? ''}
                            onChange={(e) => setProjectField({ videoUrl: e.target.value })}
                            placeholder="https://.../demo.mp4"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Video Poster URL</label>
                          <input
                            className={inputClass}
                            value={proj.videoPosterUrl ?? ''}
                            onChange={(e) => setProjectField({ videoPosterUrl: e.target.value })}
                            placeholder="https://.../poster.jpg"
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Case study layout rhythm</label>
                          <select
                            className={inputClass}
                            value={proj.layoutStyle ?? 'editorial-split'}
                            onChange={(e) => setProjectField({ layoutStyle: e.target.value as CaseStudyLayoutStyle })}
                          >
                            <option value="editorial-split">Editorial split</option>
                            <option value="full-bleed-hero">Full-bleed hero</option>
                            <option value="gallery-grid">Gallery grid</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Live demo embed URL (optional HTTPS)</label>
                          <input
                            className={inputClass}
                            value={proj.demoEmbedUrl ?? ''}
                            onChange={(e) => setProjectField({ demoEmbedUrl: e.target.value })}
                            placeholder="https://codepen.io/... or https://stackblitz.com/..."
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <label className={labelClass}>Challenge</label>
                          <textarea
                            rows={2}
                            className={inputClass}
                            value={proj.challenge ?? ''}
                            onChange={(e) => setProjectField({ challenge: e.target.value })}
                            placeholder="What problem were you solving, and for whom?"
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Process</label>
                          <textarea
                            rows={2}
                            className={inputClass}
                            value={proj.process ?? ''}
                            onChange={(e) => setProjectField({ process: e.target.value })}
                            placeholder="How did you approach it? Separate paragraphs with a blank line."
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Outcome</label>
                          <textarea
                            rows={2}
                            className={inputClass}
                            value={proj.outcome ?? ''}
                            onChange={(e) => setProjectField({ outcome: e.target.value })}
                            placeholder="What changed after launch?"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-muted">Headline Metrics</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProjectField({
                                metrics: [...metrics, { id: uid('pm'), label: '', value: '' }],
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-[2px] border border-line bg-paper-deep px-2 py-1 text-[11px] font-medium text-ink hover:bg-line"
                          >
                            <Plus className="w-3 h-3" />
                            Add metric
                          </button>
                        </div>
                        {metrics.map((metric, index) => (
                          <div key={metric.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
                            <input
                              className={inputClass}
                              value={metric.value}
                              aria-label={`Metric ${index + 1} value`}
                              placeholder="Value, e.g., 2.4x"
                              onChange={(e) =>
                                setProjectField({
                                  metrics: metrics.map((m) =>
                                    m.id === metric.id ? { ...m, value: e.target.value } : m
                                  ),
                                })
                              }
                            />
                            <input
                              className={inputClass}
                              value={metric.label}
                              aria-label={`Metric ${index + 1} label`}
                              placeholder="Label, e.g., Conversion lift"
                              onChange={(e) =>
                                setProjectField({
                                  metrics: metrics.map((m) =>
                                    m.id === metric.id ? { ...m, label: e.target.value } : m
                                  ),
                                })
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setProjectField({ metrics: metrics.filter((m) => m.id !== metric.id) })
                              }
                              aria-label={`Remove metric ${index + 1}`}
                              title="Remove metric"
                              className="inline-flex items-center justify-center rounded-[2px] border border-line px-2 text-faint hover:text-accent"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {metrics.length === 0 && (
                          <p className="text-xs text-muted">No metrics yet. Add up to three for the best layout.</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-muted">Gallery Images</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProjectField({
                                gallery: [...gallery, { id: uid('pg'), url: '', alt: '' }],
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-[2px] border border-line bg-paper-deep px-2 py-1 text-[11px] font-medium text-ink hover:bg-line"
                          >
                            <Plus className="w-3 h-3" />
                            Add image
                          </button>
                        </div>
                        {gallery.map((item, index) => (
                          <div key={item.id} className="grid grid-cols-1 sm:grid-cols-[1.6fr_1fr_auto] gap-2">
                            <input
                              className={inputClass}
                              value={item.url}
                              aria-label={`Gallery image ${index + 1} URL`}
                              placeholder="https://.../screenshot.jpg"
                              onChange={(e) =>
                                setProjectField({
                                  gallery: gallery.map((g) =>
                                    g.id === item.id ? { ...g, url: e.target.value } : g
                                  ),
                                })
                              }
                            />
                            <input
                              className={inputClass}
                              value={item.alt}
                              aria-label={`Gallery image ${index + 1} alt text`}
                              placeholder="Alt text"
                              onChange={(e) =>
                                setProjectField({
                                  gallery: gallery.map((g) =>
                                    g.id === item.id ? { ...g, alt: e.target.value } : g
                                  ),
                                })
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setProjectField({ gallery: gallery.filter((g) => g.id !== item.id) })
                              }
                              aria-label={`Remove gallery image ${index + 1}`}
                              title="Remove image"
                              className="inline-flex items-center justify-center rounded-[2px] border border-line px-2 text-faint hover:text-accent"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {gallery.length === 0 && (
                          <p className="text-[11px] text-faint">No gallery images yet. Paste image URLs from your CDN or host.</p>
                        )}
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
          </div>
        )}

        {activeTab === 'proof' && (
          <div className="space-y-8">
            <div className="border-b border-line pb-5">
              <h2 className="font-display text-4xl leading-none text-ink">Clients &amp; press</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
                Names and mentions that back up your work. These appear as a quiet proof strip in
                previews and exported pages. Leave them empty to hide the strip.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Clients &amp; collaborators{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({clients.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">
                    Companies and teams you have shipped for.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setClients([...clients, { id: uid('cl'), name: '', url: '' }])}
                  className={sheetPrimaryClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add client
                </button>
              </div>
              {clients.length === 0 && (
                <p className="rounded-[2px] border border-dashed border-line-strong px-4 py-5 text-xs text-muted">
                  No clients yet. Add company names you have shipped for.
                </p>
              )}
              {clients.map((client, index) => (
                <div key={client.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
                  <input
                    className={inputClass}
                    value={client.name}
                    aria-label={`Client ${index + 1} name`}
                    placeholder="Client name, e.g., Acme Corp"
                    onChange={(e) =>
                      setClients(clients.map((c) => (c.id === client.id ? { ...c, name: e.target.value } : c)))
                    }
                  />
                  <input
                    className={inputClass}
                    value={client.url}
                    aria-label={`Client ${index + 1} URL`}
                    placeholder="https://client.com (optional)"
                    onChange={(e) =>
                      setClients(clients.map((c) => (c.id === client.id ? { ...c, url: e.target.value } : c)))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setClients(clients.filter((c) => c.id !== client.id))}
                    aria-label={`Remove client ${index + 1}`}
                    title="Remove client"
                    className="inline-flex items-center justify-center rounded-[2px] border border-line px-2 text-faint hover:text-accent"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-4 border-t border-line pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Press &amp; recognition{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({press.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">
                    Features, awards, or interviews with an optional link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPress([...press, { id: uid('ps'), outlet: '', title: '', url: '', year: '' }])}
                  className={sheetPrimaryClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add press item
                </button>
              </div>
              {press.length === 0 && (
                <p className="rounded-[2px] border border-dashed border-line-strong px-4 py-5 text-xs text-muted">
                  No press items yet. Add publications, awards, or podcast appearances.
                </p>
              )}
              {press.map((item, index) => (
                <div key={item.id} className="space-y-2 rounded-[2px] border border-line p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_0.6fr_auto] gap-2">
                    <input
                      className={inputClass}
                      value={item.outlet}
                      aria-label={`Press item ${index + 1} outlet`}
                      placeholder="Outlet, e.g., Smashing Magazine"
                      onChange={(e) =>
                        setPress(press.map((p) => (p.id === item.id ? { ...p, outlet: e.target.value } : p)))
                      }
                    />
                    <input
                      className={inputClass}
                      value={item.year}
                      aria-label={`Press item ${index + 1} year`}
                      placeholder="Year"
                      onChange={(e) =>
                        setPress(press.map((p) => (p.id === item.id ? { ...p, year: e.target.value } : p)))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setPress(press.filter((p) => p.id !== item.id))}
                      aria-label={`Remove press item ${index + 1}`}
                      title="Remove press item"
                      className="inline-flex items-center justify-center rounded-[2px] border border-line px-2 text-faint hover:text-accent"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      className={inputClass}
                      value={item.title}
                      aria-label={`Press item ${index + 1} title`}
                      placeholder="Article or award title"
                      onChange={(e) =>
                        setPress(press.map((p) => (p.id === item.id ? { ...p, title: e.target.value } : p)))
                      }
                    />
                    <input
                      className={inputClass}
                      value={item.url}
                      aria-label={`Press item ${index + 1} URL`}
                      placeholder="https://..."
                      onChange={(e) =>
                        setPress(press.map((p) => (p.id === item.id ? { ...p, url: e.target.value } : p)))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'experience' && (
          <div className="space-y-8">
            <div className="border-b border-line pb-5">
              <h2 className="font-display text-4xl leading-none text-ink">Experience</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
                Roles and study, newest first. Keep each highlight to one clear result visitors can
                scan in a few seconds.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Roles{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.experience.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">Drag order with the arrows, or edit any cell.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvStatus('');
                      setCsvModal({ open: true, target: 'experience' });
                    }}
                    className={sheetSecondaryClass}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Import CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: [
                          ...data.experience,
                          {
                            id: uid('ex'),
                            role: 'Software Engineer',
                            company: 'Company Name',
                            period: '2024 - Present',
                            location: 'Remote',
                            highlights: 'Key achievement or responsibility.',
                          },
                        ],
                      })
                    }
                    className={sheetPrimaryClass}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add role
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="px-2.5 py-2">Role</th>
                      <th className="px-2.5 py-2">Company</th>
                      <th className="px-2.5 py-2">Period</th>
                      <th className="px-2.5 py-2">Location</th>
                      <th className="px-2.5 py-2">Highlights</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.experience.map((exp) => (
                      <tr key={exp.id} className="hover:bg-paper-deep/60">
                        <td>
                          <input
                            className={cellInputClass}
                            value={exp.role}
                            onChange={(e) => updateRow<ExperienceItem>('experience', exp.id, { role: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={exp.company}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { company: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={exp.period}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { period: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={exp.location}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { location: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={exp.highlights}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { highlights: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-line text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<ExperienceItem>('experience', data.experience.indexOf(exp), -1)}
                            disabled={data.experience.indexOf(exp) === 0}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move experience up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<ExperienceItem>('experience', data.experience.indexOf(exp), 1)}
                            disabled={data.experience.indexOf(exp) === data.experience.length - 1}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move experience down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<ExperienceItem>('experience', exp.id)}
                            className="p-1.5 text-faint hover:text-accent"
                            aria-label="Delete experience"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3 border-t border-line pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Education{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.education.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">Degrees, programs, or relevant coursework.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      education: [
                        ...data.education,
                        { id: uid('ed'), degree: 'B.S. Computer Science', school: 'University', period: '2020 - 2024', details: '' },
                      ],
                    })
                  }
                  className={sheetSecondaryClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add education
                </button>
              </div>
              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="px-2.5 py-2">Degree</th>
                      <th className="px-2.5 py-2">School</th>
                      <th className="px-2.5 py-2">Period</th>
                      <th className="px-2.5 py-2">Details</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.education.map((edu) => (
                      <tr key={edu.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={edu.degree}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { degree: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={edu.school}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { school: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={edu.period}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { period: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={edu.details}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { details: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<EducationItem>('education', data.education.indexOf(edu), -1)}
                            disabled={data.education.indexOf(edu) === 0}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move education up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<EducationItem>('education', data.education.indexOf(edu), 1)}
                            disabled={data.education.indexOf(edu) === data.education.length - 1}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move education down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<EducationItem>('education', edu.id)}
                            className="p-1.5 text-faint hover:text-accent"
                            aria-label="Delete education"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="space-y-8">
            <div className="border-b border-line pb-5">
              <h2 className="font-display text-4xl leading-none text-ink">Skills &amp; numbers</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
                Group your tools the way you would explain them to a colleague. Add a few numbers
                only if you can point to where they came from.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Skills{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.skills.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">Comma-separate items within each group.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvStatus('');
                      setCsvModal({ open: true, target: 'skills' });
                    }}
                    className={sheetSecondaryClass}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Import CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        skills: [...data.skills, { id: uid('sk'), category: 'Tools', items: 'Git, Docker, Figma' }],
                      })
                    }
                    className={sheetPrimaryClass}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add group
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="px-2.5 py-2 w-44">Category</th>
                      <th className="px-2.5 py-2">Skills (comma-separated)</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.skills.map((sk) => (
                      <tr key={sk.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={sk.category}
                            onChange={(e) => updateRow<SkillGroup>('skills', sk.id, { category: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={sk.items}
                            onChange={(e) => updateRow<SkillGroup>('skills', sk.id, { items: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<SkillGroup>('skills', data.skills.indexOf(sk), -1)}
                            disabled={data.skills.indexOf(sk) === 0}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move skill group up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<SkillGroup>('skills', data.skills.indexOf(sk), 1)}
                            disabled={data.skills.indexOf(sk) === data.skills.length - 1}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move skill group down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<SkillGroup>('skills', sk.id)}
                            className="p-1.5 text-faint hover:text-accent"
                            aria-label="Delete skill group"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Key Stats Sheet */}
            <div className="space-y-3 border-t border-line pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Highlight metrics{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.stats.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">Short value and label pairs, shown as a stat row.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      stats: [...data.stats, { id: uid('st'), label: 'Projects shipped', value: '12+' }],
                    })
                  }
                  className={sheetSecondaryClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add metric
                </button>
              </div>
              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="px-2.5 py-2 w-32">Value</th>
                      <th className="px-2.5 py-2">Label</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.stats.map((st) => (
                      <tr key={st.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={st.value}
                            onChange={(e) => updateRow<StatItem>('stats', st.id, { value: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={st.label}
                            onChange={(e) => updateRow<StatItem>('stats', st.id, { label: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<StatItem>('stats', data.stats.indexOf(st), -1)}
                            disabled={data.stats.indexOf(st) === 0}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move stat up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<StatItem>('stats', data.stats.indexOf(st), 1)}
                            disabled={data.stats.indexOf(st) === data.stats.length - 1}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move stat down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<StatItem>('stats', st.id)}
                            className="p-1.5 text-faint hover:text-accent"
                            aria-label="Delete stat"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'extras' && (
          <div className="space-y-8">
            <div className="border-b border-line pb-5">
              <h2 className="font-display text-4xl leading-none text-ink">Quotes, credentials &amp; settings</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
                The supporting details: kind words from people you have worked with, certifications,
                and what ships in your exported site.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Testimonials{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.testimonials.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">Use real quotes, with permission and a full name.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      testimonials: [
                        ...data.testimonials,
                        { id: uid('ts'), quote: 'Great collaborator and fast builder.', author: 'Alex Rivera', role: 'CTO' },
                      ],
                    })
                  }
                  className={sheetPrimaryClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add quote
                </button>
              </div>
              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="px-2.5 py-2">Quote</th>
                      <th className="px-2.5 py-2 w-36">Author</th>
                      <th className="px-2.5 py-2 w-40">Role</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.testimonials.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={t.quote}
                            onChange={(e) => updateRow<TestimonialItem>('testimonials', t.id, { quote: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={t.author}
                            onChange={(e) =>
                              updateRow<TestimonialItem>('testimonials', t.id, { author: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={t.role}
                            onChange={(e) => updateRow<TestimonialItem>('testimonials', t.id, { role: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<TestimonialItem>('testimonials', data.testimonials.indexOf(t), -1)}
                            disabled={data.testimonials.indexOf(t) === 0}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move testimonial up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<TestimonialItem>('testimonials', data.testimonials.indexOf(t), 1)}
                            disabled={data.testimonials.indexOf(t) === data.testimonials.length - 1}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move testimonial down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<TestimonialItem>('testimonials', t.id)}
                            className="p-1.5 text-faint hover:text-accent"
                            aria-label="Delete testimonial"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Certifications */}
            <div className="space-y-3 border-t border-line pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className={sectionTitleClass}>
                    Certifications &amp; awards{' '}
                    <span className="font-sans text-base tabular-nums text-faint">
                      ({data.certifications.length})
                    </span>
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">Include the issuer and year so each credential is easy to verify.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      certifications: [
                        ...data.certifications,
                        { id: uid('ct'), name: 'Certification Name', issuer: 'Issuer', year: '2025', url: '' },
                      ],
                    })
                  }
                  className={sheetSecondaryClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add certification
                </button>
              </div>
              <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
                <table className="w-full min-w-[500px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep text-[11px] font-medium text-muted">
                      <th className="px-2.5 py-2">Name</th>
                      <th className="px-2.5 py-2">Issuer</th>
                      <th className="px-2.5 py-2 w-20">Year</th>
                      <th className="px-2.5 py-2">URL</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.certifications.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={c.name}
                            onChange={(e) => updateRow<CertificationItem>('certifications', c.id, { name: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={c.issuer}
                            onChange={(e) =>
                              updateRow<CertificationItem>('certifications', c.id, { issuer: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={c.year}
                            onChange={(e) => updateRow<CertificationItem>('certifications', c.id, { year: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line">
                          <input
                            className={cellInputClass}
                            value={c.url}
                            onChange={(e) => updateRow<CertificationItem>('certifications', c.id, { url: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-line text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<CertificationItem>('certifications', data.certifications.indexOf(c), -1)}
                            disabled={data.certifications.indexOf(c) === 0}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move certification up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<CertificationItem>('certifications', data.certifications.indexOf(c), 1)}
                            disabled={data.certifications.indexOf(c) === data.certifications.length - 1}
                            className="p-1 text-faint hover:text-ink disabled:opacity-30"
                            aria-label="Move certification down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<CertificationItem>('certifications', c.id)}
                            className="p-1.5 text-faint hover:text-accent"
                            aria-label="Delete certification"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Writing & Notes */}
            <div className="space-y-4 border-t border-line pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className={sectionTitleClass}>Writing &amp; notes</h3>
                  <p className="mt-1 text-xs text-muted">
                    Optional short notes, essays, or release write-ups.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next: NoteItem = {
                      id: uid('note'),
                      title: '',
                      date: '',
                      summary: '',
                      url: '',
                      tags: '',
                    };
                    onChange({ ...data, notes: [...(data.notes ?? []), next] });
                  }}
                  className={sheetActionClass}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add note
                </button>
              </div>
              {(data.notes ?? []).length > 0 && (
                <div className="space-y-3">
                  {(data.notes ?? []).map((note) => {
                    const updateNote = (patch: Partial<NoteItem>) => {
                      onChange({
                        ...data,
                        notes: (data.notes ?? []).map((n) => (n.id === note.id ? { ...n, ...patch } : n)),
                      });
                    };
                    return (
                      <div key={note.id} className="space-y-2 rounded-[2px] border border-line bg-surface p-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <input
                            className={`${inputClass} sm:col-span-2`}
                            value={note.title}
                            onChange={(e) => updateNote({ title: e.target.value })}
                            placeholder="Note title"
                            aria-label="Note title"
                          />
                          <input
                            className={inputClass}
                            value={note.date}
                            onChange={(e) => updateNote({ date: e.target.value })}
                            placeholder="2026-04"
                            aria-label="Note date"
                          />
                        </div>
                        <textarea
                          rows={2}
                          className={inputClass}
                          value={note.summary}
                          onChange={(e) => updateNote({ summary: e.target.value })}
                          placeholder="One or two lines summarizing the note…"
                          aria-label="Note summary"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            className={`${inputClass} flex-1 min-w-[160px]`}
                            value={note.url}
                            onChange={(e) => updateNote({ url: e.target.value })}
                            placeholder="https://..."
                            aria-label="Note URL"
                          />
                          <input
                            className={`${inputClass} flex-1 min-w-[120px]`}
                            value={note.tags}
                            onChange={(e) => updateNote({ tags: e.target.value })}
                            placeholder="css, typography"
                            aria-label="Note tags"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange({ ...data, notes: (data.notes ?? []).filter((n) => n.id !== note.id) })
                            }
                            aria-label="Delete note"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:bg-paper hover:text-accent"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section Visibility Toggles */}
            <div className="space-y-4 border-t border-line pt-6">
              <div>
                <h3 className={sectionTitleClass}>Section visibility</h3>
                <p className="mt-1.5 text-xs text-muted">
                  Turn off anything you do not want in the live preview or exported HTML.
                  Struck-through labels are hidden.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'stats', label: 'Stats' },
                    { id: 'projects', label: 'Projects' },
                    { id: 'skills', label: 'Skills' },
                    { id: 'experience', label: 'Experience' },
                    { id: 'education', label: 'Education' },
                    { id: 'certifications', label: 'Certifications' },
                    { id: 'testimonials', label: 'Testimonials' },
                    { id: 'notes', label: 'Writing & notes' },
                  ] as { id: PortfolioSectionId; label: string }[]
                ).map((sec) => {
                  const isHidden = (data.hiddenSections ?? []).includes(sec.id);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      aria-pressed={!isHidden}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center rounded-[2px] border px-3 text-xs transition-colors ${
                        !isHidden
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line bg-surface text-muted line-through hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SEO & OpenGraph Meta */}
            <div className="space-y-4 border-t border-line pt-6">
              <div>
                <h3 className={sectionTitleClass}>Search &amp; social cards</h3>
                <p className="mt-1.5 text-xs text-muted">
                  Optional overrides for your exported <code className="font-mono">index.html</code>{' '}
                  search and social metadata.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>SEO Title</label>
                  <input
                    className={inputClass}
                    value={data.seo?.title ?? ''}
                    onChange={(e) => updateSeo('title', e.target.value)}
                    placeholder="Defaults to your name and role"
                  />
                </div>
                <div>
                  <label className={labelClass}>Canonical URL</label>
                  <input
                    className={inputClass}
                    value={data.seo?.canonicalUrl ?? ''}
                    onChange={(e) => updateSeo('canonicalUrl', e.target.value)}
                    placeholder="https://yourdomain.com/"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Meta Description</label>
                  <input
                    className={inputClass}
                    value={data.seo?.description ?? ''}
                    onChange={(e) => updateSeo('description', e.target.value)}
                    placeholder="Defaults to your tagline or headline"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>OpenGraph Image URL</label>
                  <input
                    className={inputClass}
                    value={data.seo?.ogImageUrl ?? ''}
                    onChange={(e) => updateSeo('ogImageUrl', e.target.value)}
                    placeholder="https://yourdomain.com/og-preview.png"
                  />
                </div>
              </div>
            </div>

            {/* Privacy-friendly Analytics */}
            <div className="space-y-4 border-t border-line pt-6">
              <div>
                <h3 className={sectionTitleClass}>Privacy-friendly analytics</h3>
                <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-muted">
                  Optional cookieless tracking injected into exported portfolios only. Leave the
                  provider on None to ship zero trackers.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Provider</label>
                  <select
                    className={inputClass}
                    value={data.analytics?.provider ?? 'none'}
                    onChange={(e) =>
                      updateAnalytics({
                        provider: e.target.value as 'none' | 'plausible' | 'umami',
                      })
                    }
                  >
                    <option value="none">None (no scripts)</option>
                    <option value="plausible">Plausible</option>
                    <option value="umami">Umami</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Domain (or Umami Website ID)</label>
                  <input
                    className={`${inputClass} disabled:opacity-50`}
                    disabled={(data.analytics?.provider ?? 'none') === 'none'}
                    value={data.analytics?.domain ?? ''}
                    onChange={(e) => updateAnalytics({ domain: e.target.value })}
                    placeholder={
                      (data.analytics?.provider ?? 'none') === 'umami'
                        ? 'Umami website ID (UUID)'
                        : 'yourdomain.com'
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Umami Script URL</label>
                  <input
                    className={`${inputClass} disabled:opacity-50`}
                    disabled={(data.analytics?.provider ?? 'none') !== 'umami'}
                    value={data.analytics?.scriptUrl ?? ''}
                    onChange={(e) => updateAnalytics({ scriptUrl: e.target.value })}
                    placeholder="https://cloud.umami.is/script.js"
                  />
                </div>
              </div>
              {(data.analytics?.provider ?? 'none') !== 'none' && (
                <p className="text-[11px] text-faint">
                  {data.analytics?.provider === 'plausible'
                    ? 'Loads https://plausible.io/js/script.js with your domain when a domain is set.'
                    : 'Loads your Umami script URL with the website ID when both fields are set.'}
                </p>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* CSV Import Modal */}
      {csvModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="csv-import-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCsvModal({ ...csvModal, open: false });
          }}
        >
          <div className="w-full max-w-lg space-y-4 rounded-[3px] border border-line-strong bg-paper p-5 text-ink shadow-[0_24px_60px_rgb(27_25_21/0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
              <div>
                <h4 id="csv-import-title" className="font-display text-2xl leading-none capitalize text-ink">
                  Import {csvModal.target} from CSV
                </h4>
                <p className="mt-1.5 text-xs text-muted">Paste rows or choose a file, then append them to your sheet.</p>
              </div>
              <button
                type="button"
                onClick={() => setCsvModal({ ...csvModal, open: false })}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper-deep hover:text-ink"
                aria-label="Close CSV import"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="rounded-[2px] bg-surface px-3 py-2 font-mono text-[11px] leading-relaxed text-muted">
              {csvModal.target === 'projects' &&
                'Expected headers: title, category, summary, impact, tech, liveUrl, repoUrl, featured'}
              {csvModal.target === 'experience' &&
                'Expected headers: role, company, period, location, highlights'}
              {csvModal.target === 'skills' && 'Expected headers: category, items'}
            </p>
            <textarea
              rows={6}
              className={inputClass + ' font-mono leading-relaxed'}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Paste CSV text here..."
              aria-label="CSV text"
            />
            {csvStatus && (
              <p role="status" className="text-xs leading-relaxed text-accent">
                {csvStatus}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Choose a .csv file
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setCsvInput(String(reader.result ?? ''));
                    reader.readAsText(file);
                  }}
                />
              </label>
              <button
                type="button"
                onClick={handleImportCsv}
                className={sheetPrimaryClass}
              >
                Append rows
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
