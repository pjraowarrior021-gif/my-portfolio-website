import React, { useState } from 'react';
import {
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
  X,
  FileText,
} from 'lucide-react';
import { compressImageFile } from '../utils/image';
import type {
  PortfolioData,
  ProjectItem,
  ExperienceItem,
  EducationItem,
  SkillGroup,
  StatItem,
  TestimonialItem,
  CertificationItem,
} from '../types/portfolio';
import { parseCsv, toCsv } from '../utils/csv';

export type SheetTab = 'profile' | 'projects' | 'experience' | 'skills' | 'extras';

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
        <div className="flex items-center gap-1.5 overflow-x-auto">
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
                      <td className="border-l border-slate-800/60 text-center">
                        <button
                          type="button"
                          onClick={() => removeRow<ProjectItem>('projects', proj.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400"
                          title="Delete row"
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
                        <td className="border-l border-slate-800/60 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow<ExperienceItem>('experience', exp.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
                        <td className="border-l border-slate-800/60 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow<EducationItem>('education', edu.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
                        <td className="border-l border-slate-800/60 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow<SkillGroup>('skills', sk.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
                        <td className="border-l border-slate-800/60 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow<StatItem>('stats', st.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
                        <td className="border-l border-slate-800/60 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow<TestimonialItem>('testimonials', t.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
                        <td className="border-l border-slate-800/60 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow<CertificationItem>('certifications', c.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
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
