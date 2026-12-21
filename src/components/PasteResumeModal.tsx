import React, { useMemo, useRef, useState } from 'react';
import { Check, ClipboardCopy, FileText, Sparkles, Upload, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { PortfolioData } from '../types/portfolio';
import { extractResumeTextFromFile } from '../utils/extractResumeText';
import {
  MAX_RESUME_CHARS,
  buildPortfolioAiPrompt,
  parseResume,
} from '../utils/parseResume';

export type SheetTabId = 'profile' | 'projects' | 'experience' | 'skills' | 'extras';

interface PasteResumeModalProps {
  open: boolean;
  currentData: PortfolioData;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onApply: (nextData: PortfolioData, firstTab: SheetTabId, announcement: string) => void;
}

type SectionSelection = {
  profile: boolean;
  socials: boolean;
  projects: boolean;
  experience: boolean;
  education: boolean;
  skills: boolean;
  certifications: boolean;
};

const DEFAULT_SELECTION: SectionSelection = {
  profile: true,
  socials: true,
  projects: true,
  experience: true,
  education: true,
  skills: true,
  certifications: true,
};

export const PasteResumeModal: React.FC<PasteResumeModalProps> = ({
  open,
  currentData,
  triggerRef,
  onClose,
  onApply,
}) => {
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState<Partial<PortfolioData> | null>(null);
  const [selected, setSelected] = useState<SectionSelection>(DEFAULT_SELECTION);
  const [applyMode, setApplyMode] = useState<'fill_empty' | 'replace'>('fill_empty');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [readingFile, setReadingFile] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    onClose,
    triggerRef,
    initialFocusRef: textareaRef,
  });

  const counts = useMemo(() => {
    if (!parsed) return null;
    const profileCount = parsed.profile
      ? Object.values(parsed.profile).filter((v) => typeof v === 'string' && v.trim().length > 0).length
      : 0;
    const socialsCount = parsed.socials
      ? Object.values(parsed.socials).filter((v) => v.trim().length > 0).length
      : 0;
    return {
      profile: profileCount,
      socials: socialsCount,
      projects: parsed.projects?.length ?? 0,
      experience: parsed.experience?.length ?? 0,
      education: parsed.education?.length ?? 0,
      skills: parsed.skills?.length ?? 0,
      certifications: parsed.certifications?.length ?? 0,
    };
  }, [parsed]);

  if (!open) return null;

  const isAtCap = rawText.length >= MAX_RESUME_CHARS;

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRawText(e.target.value.slice(0, MAX_RESUME_CHARS));
    setFileError(null);
  };

  const handleResumeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReadingFile(true);
    setFileError(null);
    try {
      const extracted = await extractResumeTextFromFile(file);
      if (!extracted.trim()) {
        setFileError('No readable text found in this file (scanned image PDFs are not supported).');
      } else {
        setRawText(extracted.slice(0, MAX_RESUME_CHARS));
      }
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Failed to read resume file.');
    } finally {
      setReadingFile(false);
    }
  };

  const handleParse = () => {
    const result = parseResume(rawText);
    setParsed(result);
    setSelected({
      profile: Boolean(result.profile),
      socials: Boolean(result.socials),
      projects: Boolean(result.projects?.length),
      experience: Boolean(result.experience?.length),
      education: Boolean(result.education?.length),
      skills: Boolean(result.skills?.length),
      certifications: Boolean(result.certifications?.length),
    });
  };

  const handleCopyAiPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildPortfolioAiPrompt());
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleApply = () => {
    if (!parsed || !counts) return;

    const next: PortfolioData = {
      ...currentData,
      profile: { ...currentData.profile },
      socials: { ...currentData.socials },
    };

    const appliedParts: string[] = [];
    let firstTab: SheetTabId = 'profile';
    let foundFirstTab = false;

    const markTab = (tab: SheetTabId) => {
      if (!foundFirstTab) {
        firstTab = tab;
        foundFirstTab = true;
      }
    };

    if (selected.profile && parsed.profile) {
      const fields = Object.keys(parsed.profile) as (keyof PortfolioData['profile'])[];
      let changed = 0;
      for (const k of fields) {
        const incoming = parsed.profile[k] ?? '';
        if (!incoming) continue;
        const existing = next.profile[k] ?? '';
        if (applyMode === 'replace' || !existing.trim()) {
          next.profile[k] = incoming;
          changed++;
        }
      }
      if (changed > 0) {
        markTab('profile');
        appliedParts.push(`${changed} profile field(s)`);
      }
    }

    if (selected.socials && parsed.socials) {
      const fields = Object.keys(parsed.socials) as (keyof PortfolioData['socials'])[];
      let changed = 0;
      for (const k of fields) {
        const incoming = parsed.socials[k] ?? '';
        if (!incoming) continue;
        const existing = next.socials[k] ?? '';
        if (applyMode === 'replace' || !existing.trim()) {
          next.socials[k] = incoming;
          changed++;
        }
      }
      if (changed > 0) {
        markTab('profile');
        appliedParts.push(`${changed} social link(s)`);
      }
    }

    if (selected.projects && parsed.projects?.length) {
      if (applyMode === 'replace' || next.projects.length === 0) {
        next.projects = parsed.projects;
      } else {
        next.projects = [...next.projects, ...parsed.projects];
      }
      markTab('projects');
      appliedParts.push(`${parsed.projects.length} project(s)`);
    }

    if (selected.experience && parsed.experience?.length) {
      if (applyMode === 'replace' || next.experience.length === 0) {
        next.experience = parsed.experience;
      } else {
        next.experience = [...next.experience, ...parsed.experience];
      }
      markTab('experience');
      appliedParts.push(`${parsed.experience.length} experience row(s)`);
    }

    if (selected.education && parsed.education?.length) {
      if (applyMode === 'replace' || next.education.length === 0) {
        next.education = parsed.education;
      } else {
        next.education = [...next.education, ...parsed.education];
      }
      markTab('experience');
      appliedParts.push(`${parsed.education.length} education row(s)`);
    }

    if (selected.skills && parsed.skills?.length) {
      if (applyMode === 'replace' || next.skills.length === 0) {
        next.skills = parsed.skills;
      } else {
        next.skills = [...next.skills, ...parsed.skills];
      }
      markTab('skills');
      appliedParts.push(`${parsed.skills.length} skill group(s)`);
    }

    if (selected.certifications && parsed.certifications?.length) {
      if (applyMode === 'replace' || next.certifications.length === 0) {
        next.certifications = parsed.certifications;
      } else {
        next.certifications = [...next.certifications, ...parsed.certifications];
      }
      markTab('extras');
      appliedParts.push(`${parsed.certifications.length} certification(s)`);
    }

    const announcement =
      appliedParts.length > 0
        ? `Applied ${appliedParts.join(', ')} to the Data Sheet.`
        : 'No new fields applied.';

    onApply(next, firstTab, announcement);
    onClose();
  };

  const sectionRows: { key: keyof SectionSelection; label: string; count: number }[] = counts
    ? [
        { key: 'profile', label: 'Profile fields (name, role, email, bio)', count: counts.profile },
        { key: 'socials', label: 'Social URLs (GitHub, LinkedIn, X, Website)', count: counts.socials },
        { key: 'projects', label: 'Projects', count: counts.projects },
        { key: 'experience', label: 'Experience roles', count: counts.experience },
        { key: 'education', label: 'Education entries', count: counts.education },
        { key: 'skills', label: 'Skill groups', count: counts.skills },
        { key: 'certifications', label: 'Certifications', count: counts.certifications },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="paste-resume-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#27272A] bg-[#13161C] text-[#E8EAED] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h2 id="paste-resume-title" className="text-sm font-bold text-[#F5F2EB]">
              Paste Resume / Bio &rarr; Auto-Fill Sheet
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close paste resume dialog"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md text-[#9AA3AF] hover:bg-[#1E1E24] hover:text-[#F5F2EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[32px] sm:min-w-[32px]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="resume-paste-input" className="text-xs font-medium text-[#9AA3AF]">
                Paste your resume, LinkedIn profile text, or short bio (processed locally in browser)
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[#9AA3AF]">
                {rawText.length.toLocaleString()} / {MAX_RESUME_CHARS.toLocaleString()} chars
              </span>
            </div>
            <textarea
              id="resume-paste-input"
              ref={textareaRef}
              rows={7}
              value={rawText}
              onChange={handleTextChange}
              maxLength={MAX_RESUME_CHARS}
              placeholder="Paste plain text here (e.g., Name, Role, Email, GitHub/LinkedIn URLs, About, Experience, Projects, Skills, Education)..."
              className="w-full rounded-lg border border-[#27272A] bg-[#0B0D10] p-3 text-xs text-[#E8EAED] placeholder-[#6B7280] focus:border-[#2DD4BF] focus:outline-none"
            />
            {isAtCap && (
              <p role="status" className="text-xs font-medium text-amber-400">
                Input capped at 50,000 characters. Extra text was truncated.
              </p>
            )}
          </div>

          {/* Two Paths: Heuristic Parse vs Copy AI Prompt */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {fileError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {fileError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleParse}
                disabled={!rawText.trim() || readingFile}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md bg-[#2DD4BF] px-4 py-2 text-xs font-semibold text-[#04201C] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[36px]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Parse &amp; Review
              </button>

              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0B0D10] px-3 py-2 text-xs font-medium text-[#E8EAED] hover:bg-[#1E1E24] sm:min-h-[36px]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {readingFile ? 'Reading...' : 'Upload PDF / TXT'}
                <input
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                  className="sr-only"
                  onChange={handleResumeFileUpload}
                  disabled={readingFile}
                />
              </label>
            </div>

            {fileError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {fileError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAiPrompt}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#27272A] bg-[#0B0D10] px-3 py-2 text-xs font-medium text-[#E8EAED] hover:bg-[#1E1E24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[36px]"
              >
                {copiedPrompt ? (
                  <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedPrompt ? 'AI Prompt Copied — Paste JSON via Load' : 'Copy AI Prompt (JSON)'}
              </button>
            </div>
          </div>

          {/* Review Panel */}
          {parsed && counts && (
            <div className="space-y-3 rounded-xl border border-[#27272A] bg-[#0B0D10] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#F5F2EB]">
                  Review Extracted Data (Zero Fabrication)
                </h3>
                <div className="flex items-center gap-3 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="apply-mode"
                      checked={applyMode === 'fill_empty'}
                      onChange={() => setApplyMode('fill_empty')}
                      className="accent-[#2DD4BF]"
                    />
                    <span>Fill empty fields only</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="apply-mode"
                      checked={applyMode === 'replace'}
                      onChange={() => setApplyMode('replace')}
                      className="accent-[#2DD4BF]"
                    />
                    <span>Replace</span>
                  </label>
                </div>
              </div>

              <div className="divide-y divide-[#27272A] rounded-lg border border-[#27272A]">
                {sectionRows.map((row) => (
                  <label
                    key={row.key}
                    className="flex cursor-pointer items-center justify-between px-3 py-2 text-xs hover:bg-[#13161C]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selected[row.key]}
                        disabled={row.count === 0}
                        onChange={(e) =>
                          setSelected((prev) => ({ ...prev, [row.key]: e.target.checked }))
                        }
                        className="h-3.5 w-3.5 accent-[#2DD4BF]"
                      />
                      <span className={row.count === 0 ? 'text-[#6B7280]' : 'text-[#E8EAED]'}>
                        {row.label}
                      </span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#2DD4BF]">
                      {row.count}
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#9AA3AF] hover:text-[#F5F2EB] sm:min-h-[34px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md bg-[#2DD4BF] px-4 py-1.5 text-xs font-semibold text-[#04201C] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[34px]"
                >
                  Apply to Data Sheet
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
