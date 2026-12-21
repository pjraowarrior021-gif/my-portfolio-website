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
  Sparkles,
  RotateCcw,
  ImagePlus,
  Newspaper,
  X,
  FileText,
} from 'lucide-react';
import { compressImageFile } from '../utils/image';
import type {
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
}) => {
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
    'w-full rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-colors';
  const cellInputClass =
    'w-full bg-transparent px-2.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:bg-slate-800/80 focus:outline-none';
  const labelClass = 'block text-[11px] font-medium text-slate-400 mb-1';

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      {/* Data Sheet Top Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 px-4 py-2.5 bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((tab, idx) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-tab={tab.id}
                ref={idx === 0 ? firstTabRef : undefined}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[44px] sm:min-h-[30px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenPasteResume && (
            <button
              ref={pasteTriggerRef}
              type="button"
              onClick={onOpenPasteResume}
              className="inline-flex min-h-[44px] sm:min-h-[30px] items-center gap-1 rounded-lg border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 transition-colors"
              title="Paste resume or bio to auto-fill sheet"
            >
              <FileText className="w-3 h-3" />
              Paste Resume
            </button>
          )}
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700 transition-colors"
            title="Load rich sample portfolio data"
          >
            <Sparkles className="w-3 h-3 text-emerald-400" />
            Sample
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors"
            title="Clear all fields to start fresh"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        </div>
      </div>

      {/* Sheet Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'profile' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-200">Identity & Hero</h2>
                <span className="text-[11px] text-slate-500">Live updates preview</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    className={inputClass}
                    value={data.profile.name}
                    onChange={(e) => updateProfile('name', e.target.value)}
                    placeholder="e.g., Aarav Mehta"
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
                    placeholder="e.g., Bengaluru • Remote"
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
                  <label className={labelClass}>Booking URL (Cal.com, Calendly…)</label>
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
                <label className={labelClass}>Portrait / Avatar Image (Drag &amp; Drop or URL)</label>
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
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-2.5"
                >
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700 shrink-0">
                    <ImagePlus className="w-3.5 h-3.5 text-blue-400" />
                    Upload / Drop
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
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
                    className="flex-1 min-w-[160px] bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                    value={data.profile.avatarUrl.startsWith('data:') ? '(Uploaded local image)' : data.profile.avatarUrl}
                    onChange={(e) => updateProfile('avatarUrl', e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                  />
                  {data.profile.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => updateProfile('avatarUrl', '')}
                      className="p-1 text-slate-400 hover:text-rose-400"
                      title="Clear image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="mt-2">
                  <label className={labelClass}>Avatar Alt Text (accessibility)</label>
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
                  Free Contact Form Key / Endpoint (optional — Web3Forms key or Formspree URL)
                </label>
                <input
                  className={inputClass}
                  value={data.profile.contactFormEndpoint ?? ''}
                  onChange={(e) => updateProfile('contactFormEndpoint', e.target.value)}
                  placeholder="e.g., Web3Forms access key or https://formspree.io/f/..."
                />
              </div>

              <div>
                <label className={labelClass}>About Bio</label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={data.profile.bio}
                  onChange={(e) => updateProfile('bio', e.target.value)}
                  placeholder="Tell visitors about your background, craft, and what you love building..."
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-200">Social Links</h2>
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
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-slate-200">
                  Projects Data Sheet ({data.projects.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Edit cells inline like a spreadsheet or import/export CSV.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCsvStatus('');
                    setCsvModal({ open: true, target: 'projects' });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Upload className="w-3 h-3" />
                  Import CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('projects')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Download className="w-3 h-3" />
                  CSV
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
                          title: 'New Project',
                          category: 'Web App',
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
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Row
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                    <th className="px-2.5 py-2 w-8">#</th>
                    <th className="px-2.5 py-2">Title</th>
                    <th className="px-2.5 py-2">Category</th>
                    <th className="px-2.5 py-2">Summary</th>
                    <th className="px-2.5 py-2">Impact / Metric</th>
                    <th className="px-2.5 py-2">Tech (comma-sep)</th>
                    <th className="px-2.5 py-2">Live URL</th>
                    <th className="px-2.5 py-2">Repo URL</th>
                    <th className="px-2.5 py-2 text-center">Cover</th>
                    <th className="px-2.5 py-2 text-center">Star</th>
                    <th className="px-2.5 py-2 w-9"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {data.projects.map((proj, idx) => (
                    <tr key={proj.id} className="hover:bg-slate-800/30">
                      <td className="px-2.5 py-2 text-[11px] text-slate-500 font-mono">{idx + 1}</td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.title}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { title: e.target.value })}
                          placeholder="Project title"
                        />
                      </td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.category}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { category: e.target.value })}
                          placeholder="Category"
                        />
                      </td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.summary}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { summary: e.target.value })}
                          placeholder="1-line summary"
                        />
                      </td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.impact}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { impact: e.target.value })}
                          placeholder="e.g., 2x faster"
                        />
                      </td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.tech}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { tech: e.target.value })}
                          placeholder="React, Node"
                        />
                      </td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.liveUrl}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { liveUrl: e.target.value })}
                          placeholder="https://..."
                        />
                      </td>
                      <td className="border-l border-slate-800/60">
                        <input
                          className={cellInputClass}
                          value={proj.repoUrl}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { repoUrl: e.target.value })}
                          placeholder="https://github.com/..."
                        />
                      </td>
                      <td className="border-l border-slate-800/60 text-center px-1.5">
                        <div className="inline-flex items-center gap-1">
                          <label
                            className="cursor-pointer inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-1.5 py-1 text-[10px] text-slate-200 hover:bg-slate-700"
                            title="Upload project cover image"
                          >
                            <ImagePlus className="w-3 h-3 text-blue-400" />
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
                              className="text-slate-500 hover:text-rose-400"
                              title="Remove cover"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="border-l border-slate-800/60 text-center">
                        <input
                          type="checkbox"
                          checked={proj.featured}
                          onChange={(e) => updateRow<ProjectItem>('projects', proj.id, { featured: e.target.checked })}
                          className="h-3.5 w-3.5 accent-blue-500"
                          title="Featured project"
                        />
                      </td>
                      <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => moveRow<ProjectItem>('projects', data.projects.indexOf(proj), -1)}
                          disabled={data.projects.indexOf(proj) === 0}
                          className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                          title="Move up"
                          aria-label="Move project up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRow<ProjectItem>('projects', data.projects.indexOf(proj), 1)}
                          disabled={data.projects.indexOf(proj) === data.projects.length - 1}
                          className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                          title="Move down"
                          aria-label="Move project down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRow<ProjectItem>('projects', proj.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400"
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
                      <td colSpan={10} className="px-4 py-8 text-center text-xs text-slate-500">
                        No projects yet. Click "Add Row" or "Import CSV".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 pt-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-200">Case Study Deep-Dive</h3>
                <p className="text-[11px] text-slate-500">
                  Metrics, challenge/process/outcome, gallery, and video power the full case study view and exported pages.
                </p>
              </div>
              {data.projects.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-5 text-xs text-slate-500">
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
                    className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3"
                  >
                    <summary className="cursor-pointer text-xs font-semibold text-slate-200">
                      {proj.title || 'Untitled project'}
                      <span className="ml-2 text-[11px] font-normal text-slate-500">
                        {metrics.length} metric{metrics.length === 1 ? '' : 's'} · {gallery.length} gallery image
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
                          <span className="text-[11px] font-medium text-slate-400">Headline Metrics</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProjectField({
                                metrics: [...metrics, { id: uid('pm'), label: '', value: '' }],
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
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
                              className="inline-flex items-center justify-center rounded-lg border border-slate-800 px-2 text-slate-500 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {metrics.length === 0 && (
                          <p className="text-[11px] text-slate-500">No metrics yet — add up to three for the best layout.</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-400">Gallery Images</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProjectField({
                                gallery: [...gallery, { id: uid('pg'), url: '', alt: '' }],
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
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
                              className="inline-flex items-center justify-center rounded-lg border border-slate-800 px-2 text-slate-500 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {gallery.length === 0 && (
                          <p className="text-[11px] text-slate-500">No gallery images yet. Paste image URLs from your CDN or host.</p>
                        )}
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'proof' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold text-slate-200">Clients &amp; Collaborators ({clients.length})</h2>
                  <p className="text-[11px] text-slate-500">
                    Shown as a proof strip in previews and exported portfolios. Leave empty to hide.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setClients([...clients, { id: uid('cl'), name: '', url: '' }])}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add client
                </button>
              </div>
              {clients.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-800 px-3 py-4 text-xs text-slate-500">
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
                    className="inline-flex items-center justify-center rounded-lg border border-slate-800 px-2 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold text-slate-200">Press &amp; Recognition ({press.length})</h2>
                  <p className="text-[11px] text-slate-500">
                    Features, awards, or interviews with an optional link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPress([...press, { id: uid('ps'), outlet: '', title: '', url: '', year: '' }])}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add press item
                </button>
              </div>
              {press.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-800 px-3 py-4 text-xs text-slate-500">
                  No press items yet. Add publications, awards, or podcast appearances.
                </p>
              )}
              {press.map((item, index) => (
                <div key={item.id} className="space-y-2 rounded-lg border border-slate-800/80 p-3">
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
                      className="inline-flex items-center justify-center rounded-lg border border-slate-800 px-2 text-slate-500 hover:text-rose-400"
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
          <div className="space-y-6">
            {/* Experience Table */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-slate-200">
                  Experience Sheet ({data.experience.length})
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvStatus('');
                      setCsvModal({ open: true, target: 'experience' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <Upload className="w-3 h-3" />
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
                            period: '2024 — Present',
                            location: 'Remote',
                            highlights: 'Key achievement or responsibility.',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Role
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                      <th className="px-2.5 py-2">Role</th>
                      <th className="px-2.5 py-2">Company</th>
                      <th className="px-2.5 py-2">Period</th>
                      <th className="px-2.5 py-2">Location</th>
                      <th className="px-2.5 py-2">Highlights</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {data.experience.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-800/30">
                        <td>
                          <input
                            className={cellInputClass}
                            value={exp.role}
                            onChange={(e) => updateRow<ExperienceItem>('experience', exp.id, { role: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={exp.company}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { company: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={exp.period}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { period: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={exp.location}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { location: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={exp.highlights}
                            onChange={(e) =>
                              updateRow<ExperienceItem>('experience', exp.id, { highlights: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<ExperienceItem>('experience', data.experience.indexOf(exp), -1)}
                            disabled={data.experience.indexOf(exp) === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move experience up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<ExperienceItem>('experience', data.experience.indexOf(exp), 1)}
                            disabled={data.experience.indexOf(exp) === data.experience.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move experience down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<ExperienceItem>('experience', exp.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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

            {/* Education Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-200">Education ({data.education.length})</h2>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      education: [
                        ...data.education,
                        { id: uid('ed'), degree: 'B.S. Computer Science', school: 'University', period: '2020 — 2024', details: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Education
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                      <th className="px-2.5 py-2">Degree</th>
                      <th className="px-2.5 py-2">School</th>
                      <th className="px-2.5 py-2">Period</th>
                      <th className="px-2.5 py-2">Details</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {data.education.map((edu) => (
                      <tr key={edu.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={edu.degree}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { degree: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={edu.school}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { school: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={edu.period}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { period: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={edu.details}
                            onChange={(e) => updateRow<EducationItem>('education', edu.id, { details: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<EducationItem>('education', data.education.indexOf(edu), -1)}
                            disabled={data.education.indexOf(edu) === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move education up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<EducationItem>('education', data.education.indexOf(edu), 1)}
                            disabled={data.education.indexOf(edu) === data.education.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move education down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<EducationItem>('education', edu.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
          <div className="space-y-6">
            {/* Skills Sheet */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-slate-200">
                  Skills Matrix ({data.skills.length})
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvStatus('');
                      setCsvModal({ open: true, target: 'skills' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <Upload className="w-3 h-3" />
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
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Group
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                      <th className="px-2.5 py-2 w-44">Category</th>
                      <th className="px-2.5 py-2">Skills (comma-separated)</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {data.skills.map((sk) => (
                      <tr key={sk.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={sk.category}
                            onChange={(e) => updateRow<SkillGroup>('skills', sk.id, { category: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={sk.items}
                            onChange={(e) => updateRow<SkillGroup>('skills', sk.id, { items: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<SkillGroup>('skills', data.skills.indexOf(sk), -1)}
                            disabled={data.skills.indexOf(sk) === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move skill group up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<SkillGroup>('skills', data.skills.indexOf(sk), 1)}
                            disabled={data.skills.indexOf(sk) === data.skills.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move skill group down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<SkillGroup>('skills', sk.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-200">
                  Highlight Metrics ({data.stats.length})
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      stats: [...data.stats, { id: uid('st'), label: 'Projects Shipped', value: '12+' }],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Stat
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                      <th className="px-2.5 py-2 w-32">Value</th>
                      <th className="px-2.5 py-2">Label</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {data.stats.map((st) => (
                      <tr key={st.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={st.value}
                            onChange={(e) => updateRow<StatItem>('stats', st.id, { value: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={st.label}
                            onChange={(e) => updateRow<StatItem>('stats', st.id, { label: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<StatItem>('stats', data.stats.indexOf(st), -1)}
                            disabled={data.stats.indexOf(st) === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move stat up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<StatItem>('stats', data.stats.indexOf(st), 1)}
                            disabled={data.stats.indexOf(st) === data.stats.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move stat down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<StatItem>('stats', st.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
          <div className="space-y-6">
            {/* Testimonials */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-200">
                  Testimonials ({data.testimonials.length})
                </h2>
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
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Quote
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                      <th className="px-2.5 py-2">Quote</th>
                      <th className="px-2.5 py-2 w-36">Author</th>
                      <th className="px-2.5 py-2 w-40">Role</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {data.testimonials.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={t.quote}
                            onChange={(e) => updateRow<TestimonialItem>('testimonials', t.id, { quote: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={t.author}
                            onChange={(e) =>
                              updateRow<TestimonialItem>('testimonials', t.id, { author: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={t.role}
                            onChange={(e) => updateRow<TestimonialItem>('testimonials', t.id, { role: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<TestimonialItem>('testimonials', data.testimonials.indexOf(t), -1)}
                            disabled={data.testimonials.indexOf(t) === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move testimonial up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<TestimonialItem>('testimonials', data.testimonials.indexOf(t), 1)}
                            disabled={data.testimonials.indexOf(t) === data.testimonials.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move testimonial down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<TestimonialItem>('testimonials', t.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-200">
                  Certifications & Awards ({data.certifications.length})
                </h2>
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
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Cert
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                <table className="w-full min-w-[500px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-medium text-slate-400">
                      <th className="px-2.5 py-2">Name</th>
                      <th className="px-2.5 py-2">Issuer</th>
                      <th className="px-2.5 py-2 w-20">Year</th>
                      <th className="px-2.5 py-2">URL</th>
                      <th className="px-2.5 py-2 w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {data.certifications.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <input
                            className={cellInputClass}
                            value={c.name}
                            onChange={(e) => updateRow<CertificationItem>('certifications', c.id, { name: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={c.issuer}
                            onChange={(e) =>
                              updateRow<CertificationItem>('certifications', c.id, { issuer: e.target.value })
                            }
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={c.year}
                            onChange={(e) => updateRow<CertificationItem>('certifications', c.id, { year: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60">
                          <input
                            className={cellInputClass}
                            value={c.url}
                            onChange={(e) => updateRow<CertificationItem>('certifications', c.id, { url: e.target.value })}
                          />
                        </td>
                        <td className="border-l border-slate-800/60 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => moveRow<CertificationItem>('certifications', data.certifications.indexOf(c), -1)}
                            disabled={data.certifications.indexOf(c) === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move certification up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow<CertificationItem>('certifications', data.certifications.indexOf(c), 1)}
                            disabled={data.certifications.indexOf(c) === data.certifications.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                            aria-label="Move certification down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow<CertificationItem>('certifications', c.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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

            {/* Section Visibility Toggles */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <div>
                <h2 className="text-xs font-semibold text-slate-200">Section Visibility</h2>
                <p className="text-[11px] text-slate-500">
                  Hide sections you don&apos;t want in the live preview or exported HTML.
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
                  ] as { id: PortfolioSectionId; label: string }[]
                ).map((sec) => {
                  const isHidden = (data.hiddenSections ?? []).includes(sec.id);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      aria-pressed={!isHidden}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                        !isHidden
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-slate-700 bg-slate-950 text-slate-500 line-through'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SEO & OpenGraph Meta */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <div>
                <h2 className="text-xs font-semibold text-slate-200">SEO &amp; OpenGraph Metadata</h2>
                <p className="text-[11px] text-slate-500">
                  Optional overrides for your exported <code className="font-mono">index.html</code> social cards.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>SEO Title</label>
                  <input
                    className={inputClass}
                    value={data.seo?.title ?? ''}
                    onChange={(e) => updateSeo('title', e.target.value)}
                    placeholder="Defaults to Name — Role"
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
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <div>
                <h2 className="text-xs font-semibold text-slate-200">Privacy-Friendly Analytics</h2>
                <p className="text-[11px] text-slate-500">
                  Optional cookieless tracking injected into exported portfolios only. Keep on None to ship zero trackers.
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
                <p className="text-[11px] text-slate-500">
                  {data.analytics?.provider === 'plausible'
                    ? 'Loads https://plausible.io/js/script.js with your domain when a domain is set.'
                    : 'Loads your Umami script URL with the website ID when both fields are set.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CSV Import Modal */}
      {csvModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">
                Import {csvModal.target} from CSV
              </h4>
              <button
                type="button"
                onClick={() => setCsvModal({ ...csvModal, open: false })}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-400">
              {csvModal.target === 'projects' &&
                'Expected headers: title, category, summary, impact, tech, liveUrl, repoUrl, featured'}
              {csvModal.target === 'experience' &&
                'Expected headers: role, company, period, location, highlights'}
              {csvModal.target === 'skills' && 'Expected headers: category, items'}
            </p>
            <textarea
              rows={6}
              className={inputClass + ' font-mono'}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Paste CSV text here..."
            />
            {csvStatus && <p className="text-xs text-rose-400">{csvStatus}</p>}
            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300">
                <Upload className="w-3.5 h-3.5" />
                Upload .csv file
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Append Rows
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
