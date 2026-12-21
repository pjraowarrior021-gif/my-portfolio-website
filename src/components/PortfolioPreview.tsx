import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  Github,
  Globe,
  Linkedin,
  MapPin,
  Play,
  Send,
  X,
} from 'lucide-react';
import type { PortfolioData, PortfolioSectionId, ProjectItem } from '../types/portfolio';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useSectionReveal } from '../hooks/useSectionReveal';
import { useDeviceCapabilities } from '../hooks/useWebGLLifecycle';
import { CaseStudyView, type CaseStudyTheme } from './CaseStudyView';
import { EditorialIntroReveal } from './EditorialIntroReveal';
import { ReelModal, type ReelTheme } from './ReelModal';
import { openPrintableResume } from '../utils/exportResumePdf';
import { safeAccentColor, safeImageUrl, safeUrl } from '../utils/sanitize';
import { getContrastForeground } from '../utils/color';
import { withViewTransition } from '../utils/viewTransition';
import { THEME_TOKENS } from '../utils/themeTokens';

interface PortfolioPreviewProps {
  data: PortfolioData;
  viewport?: 'desktop' | 'mobile';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function isHttp(value: string | null): value is string {
  return Boolean(value && /^https?:\/\//i.test(value));
}

function hasFullCase(project: ProjectItem): boolean {
  return Boolean(
    (project.challenge || '').trim() ||
      (project.process || '').trim() ||
      (project.outcome || '').trim()
  );
}

function splitList(value: string | undefined, limit?: number): string[] {
  const items = (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return typeof limit === 'number' ? items.slice(0, limit) : items;
}

export const PortfolioPreview: React.FC<PortfolioPreviewProps> = ({
  data,
  viewport = 'desktop',
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [caseStudyProject, setCaseStudyProject] = useState<ProjectItem | null>(null);
  const [reelOpen, setReelOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const projectDialogRef = useRef<HTMLDivElement | null>(null);
  const [formState, setFormState] = useState<{
    name: string;
    email: string;
    message: string;
    status: 'idle' | 'sending' | 'sent' | 'error';
  }>({ name: '', email: '', message: '', status: 'idle' });

  useFocusTrap({
    open: Boolean(activeProject),
    containerRef: projectDialogRef,
    onClose: () => setActiveProject(null),
  });

  const categories = useMemo(() => {
    const set = new Set<string>();
    data.projects.forEach((p) => {
      if (p.category.trim()) set.add(p.category.trim());
    });
    return Array.from(set);
  }, [data.projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return data.projects;
    return data.projects.filter((p) => p.category.trim() === selectedCategory);
  }, [data.projects, selectedCategory]);

  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.swiss;
  const isMobile = viewport === 'mobile';
  const isMonoTheme = tokens.isMono;
  const displayFont = isMonoTheme ? 'var(--font-mono)' : 'var(--font-display)';
  const bodyFont = 'var(--font-sans)';
  const monoFont = 'var(--font-mono)';

  const accent = safeAccentColor(data.accentColor, '#B33A1B');
  const accentFg = getContrastForeground(accent);
  const displayName = data.profile.name || 'Your Name';
  const displayRole = data.profile.role || 'Your Role / Discipline';
  const initials = getInitials(displayName);

  const safeAvatarUrl = safeImageUrl(data.profile.avatarUrl);
  const safeResumeUrl = safeUrl(data.profile.resumeUrl);
  const safeGithub = safeUrl(data.socials.github);
  const safeLinkedin = safeUrl(data.socials.linkedin);
  const safeTwitter = safeUrl(data.socials.twitter);
  const safeDribbble = safeUrl(data.socials.dribbble);
  const safeWebsite = safeUrl(data.socials.website);
  const safeBookingUrl = safeUrl(data.profile.bookingUrl);
  const rawReelUrl = safeUrl(data.profile.reelUrl);
  const safeReelUrl = isHttp(rawReelUrl) ? rawReelUrl : null;
  const safeReelPosterUrl = safeImageUrl(data.profile.reelPosterUrl);
  const avatarAlt = data.profile.avatarAlt?.trim() || displayName;

  const clients = (data.clients ?? []).filter((c) => c.name.trim());
  const press = (data.press ?? []).filter((p) => p.outlet.trim() || p.title.trim());
  const showProof = clients.length > 0 || press.length > 0;

  const hidden = new Set<PortfolioSectionId>(data.hiddenSections ?? []);
  const showStats = !hidden.has('stats') && data.stats.length > 0;
  const showProjects = !hidden.has('projects') && data.projects.length > 0;
  const showSkills = !hidden.has('skills') && data.skills.length > 0;
  const showExperience = !hidden.has('experience') && data.experience.length > 0;
  const showEducation = !hidden.has('education') && data.education.length > 0;
  const showCertifications = !hidden.has('certifications') && data.certifications.length > 0;
  const showTestimonials = !hidden.has('testimonials') && data.testimonials.length > 0;
  const showNotes = !hidden.has('notes') && (data.notes ?? []).length > 0;
  const showExperienceBlock = showExperience || showEducation || showCertifications;
  const { reducedMotion } = useDeviceCapabilities();

  const caseTheme: CaseStudyTheme = {
    overlayBg: tokens.bg,
    surface: tokens.surface,
    border: tokens.border,
    text: tokens.text,
    muted: tokens.muted,
    accent,
    accentFg,
    displayFont,
    bodyFont,
    monoFont,
  };

  const reelTheme: ReelTheme = {
    overlayBg: tokens.bg,
    surface: tokens.surface,
    border: tokens.border,
    text: tokens.text,
    muted: tokens.muted,
    accent,
    bodyFont,
    monoFont,
  };

  useSectionReveal(
    rootRef,
    `${data.theme}|${selectedCategory}|${filteredProjects.length}`,
    { enabled: !reducedMotion }
  );

  const openCaseStudy = (project: ProjectItem) => {
    withViewTransition(() => {
      setActiveProject(null);
      setCaseStudyProject(project);
    });
  };

  const handleCopyEmail = async () => {
    if (!data.profile.email) return;
    try {
      await navigator.clipboard.writeText(data.profile.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard access can be blocked by the browser.
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = (data.profile.contactFormEndpoint || '').trim();
    if (!endpoint) {
      if (data.profile.email) {
        const subject = encodeURIComponent(`Portfolio inquiry from ${formState.name || 'a visitor'}`);
        const body = encodeURIComponent(`${formState.message}\n\nReply to: ${formState.email}`);
        window.location.href = `mailto:${data.profile.email}?subject=${subject}&body=${body}`;
        setFormState((s) => ({ ...s, status: 'sent' }));
      }
      return;
    }

    setFormState((s) => ({ ...s, status: 'sending' }));
    try {
      const isUrl = /^https?:\/\//i.test(endpoint);
      const targetUrl = isUrl ? endpoint : 'https://api.web3forms.com/submit';
      const payload = isUrl
        ? { name: formState.name, email: formState.email, message: formState.message }
        : {
            access_key: endpoint,
            name: formState.name,
            email: formState.email,
            message: formState.message,
          };

      const res = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Submission failed');
      setFormState({ name: '', email: '', message: '', status: 'sent' });
    } catch {
      setFormState((s) => ({ ...s, status: 'error' }));
    }
  };

  const rootVars = {
    '--pv-bg': tokens.bg,
    '--pv-surface': tokens.surface,
    '--pv-line': tokens.border,
    '--pv-text': tokens.text,
    '--pv-muted': tokens.muted,
    '--pv-accent': accent,
    '--pv-accent-fg': accentFg,
    fontFamily: bodyFont,
  } as React.CSSProperties;

  const statusCopy =
    formState.status === 'sending'
      ? 'Sending...'
      : formState.status === 'sent'
        ? 'Message sent.'
        : formState.status === 'error'
          ? 'Could not send. Please use the email link instead.'
          : '';

  const inputClass =
    'w-full border-b border-[color:var(--pv-line)] bg-transparent py-2.5 text-sm text-[var(--pv-text)] outline-none transition-colors focus:border-[color:var(--pv-accent)]';

  return (
    <div
      ref={rootRef}
      style={rootVars}
      className={`relative min-h-full bg-[var(--pv-bg)] text-[var(--pv-text)] ${
        isMobile ? 'mx-auto max-w-[390px] border-x border-[var(--pv-line)]' : 'w-full'
      }`}
    >
      <EditorialIntroReveal
        triggerKey={data.theme}
        name={displayName}
        role={displayRole}
        bg={tokens.bg}
        text={tokens.text}
        muted={tokens.muted}
        accent={accent}
        border={tokens.border}
        displayFont={displayFont}
        monoFont={monoFont}
        reducedMotion={reducedMotion}
      />

      <div aria-hidden={Boolean(activeProject || caseStudyProject) || undefined}>
        <nav
          aria-label="Portfolio sections"
          className="sticky top-0 z-20 border-b border-[var(--pv-line)] bg-[var(--pv-bg)]"
        >
          <div
            className={`mx-auto flex max-w-[1440px] items-center justify-between gap-3 ${
              isMobile ? 'px-4 py-3' : 'px-5 py-3 sm:px-6'
            }`}
          >
            <a href="#preview-top" className="flex min-w-0 items-center gap-2.5 text-sm">
              <span
                className="shrink-0 text-lg leading-none"
                aria-hidden="true"
                style={{ fontFamily: displayFont, color: accent }}
              >
                {initials}
              </span>
              <span
                className="hidden h-3.5 w-px sm:block"
                style={{ backgroundColor: tokens.border }}
                aria-hidden="true"
              />
              <span className="truncate" style={{ fontFamily: displayFont }}>
                {displayName}
              </span>
            </a>

            {!isMobile && (
              <div className="flex items-center gap-x-5 text-[13px] text-[var(--pv-muted)]">
                {showProjects && (
                  <a href="#work" className="underline-offset-4 hover:text-[var(--pv-text)] hover:underline">
                    Work
                  </a>
                )}
                {showExperienceBlock && (
                  <a href="#experience" className="underline-offset-4 hover:text-[var(--pv-text)] hover:underline">
                    Experience
                  </a>
                )}
                {showSkills && (
                  <a href="#skills" className="underline-offset-4 hover:text-[var(--pv-text)] hover:underline">
                    Skills
                  </a>
                )}
                {showProof && (
                  <a href="#proof" className="underline-offset-4 hover:text-[var(--pv-text)] hover:underline">
                    Clients
                  </a>
                )}
                <a href="#contact" className="underline-offset-4 hover:text-[var(--pv-text)] hover:underline">
                  Contact
                </a>
              </div>
            )}
          </div>
        </nav>

        <section id="preview-top" className="border-b border-[var(--pv-line)]">
          <div className={`mx-auto max-w-[1440px] ${isMobile ? 'px-4 py-8' : 'px-5 py-12 sm:px-6 sm:py-16'}`}>
            <div className={`grid grid-cols-1 items-center ${isMobile ? 'gap-6' : 'gap-8 lg:grid-cols-12'}`}>
              <div className={isMobile ? '' : 'lg:col-span-7 lg:pr-4'}>
                {data.profile.availability && (
                  <p
                    className="mb-5 text-xs text-[var(--pv-accent)]"
                    style={{ fontFamily: monoFont }}
                  >
                    {data.profile.availability}
                  </p>
                )}
                <p
                  className="mb-4 text-[13px] text-[var(--pv-accent)]"
                  style={{ fontFamily: monoFont }}
                >
                  {displayRole}
                </p>
                <h2
                  className={
                    isMobile
                      ? 'text-balance text-[2.25rem] leading-[1.06]'
                      : 'text-balance text-[2.6rem] leading-[1.05] sm:text-[3.5rem] lg:text-[4rem]'
                  }
                  style={{ fontFamily: displayFont, fontWeight: 400 }}
                >
                  {data.profile.headline || `Hi, I'm ${displayName}.`}
                </h2>
                {data.profile.tagline && (
                  <p
                    className={
                      isMobile
                        ? 'mt-5 max-w-[40ch] text-sm leading-relaxed text-[var(--pv-muted)]'
                        : 'mt-5 max-w-[48ch] text-base leading-relaxed text-[var(--pv-muted)] sm:text-lg'
                    }
                  >
                    {data.profile.tagline}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
                  {showProjects && (
                    <a
                      href="#work"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[2px] px-4 py-2 text-sm font-medium"
                      style={{ backgroundColor: accent, color: accentFg }}
                    >
                      View work
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openPrintableResume(data)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 bg-transparent px-0 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                    style={{ color: tokens.text }}
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    Save resume
                  </button>
                  {isHttp(safeBookingUrl) && (
                    <a
                      href={safeBookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: tokens.text }}
                    >
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                      Book a call
                    </a>
                  )}
                  {safeReelUrl && (
                    <button
                      type="button"
                      onClick={() => setReelOpen(true)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 bg-transparent px-0 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: tokens.text }}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Watch reel
                    </button>
                  )}
                </div>

                <div
                  className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--pv-muted)]"
                  style={{ fontFamily: monoFont }}
                >
                  {data.profile.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {data.profile.location}
                    </span>
                  )}
                  {isHttp(safeGithub) && (
                    <a href={safeGithub} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      GitHub
                    </a>
                  )}
                  {isHttp(safeLinkedin) && (
                    <a href={safeLinkedin} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      LinkedIn
                    </a>
                  )}
                  {isHttp(safeTwitter) && (
                    <a href={safeTwitter} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      X
                    </a>
                  )}
                  {isHttp(safeDribbble) && (
                    <a href={safeDribbble} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      Dribbble
                    </a>
                  )}
                  {isHttp(safeWebsite) && (
                    <a href={safeWebsite} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      Website
                    </a>
                  )}
                </div>
              </div>

              <div className={isMobile ? '' : 'lg:col-span-5'}>
                <div
                  className="relative w-full overflow-hidden rounded-[2px] border border-[var(--pv-line)] bg-[var(--pv-surface)]"
                  style={isMobile ? { aspectRatio: '4 / 3' } : { height: '380px' }}
                >
                  {safeAvatarUrl ? (
                    <img
                      src={safeAvatarUrl}
                      alt={avatarAlt}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between p-5 sm:p-6">
                      <span
                        className="text-[11px] text-[var(--pv-muted)]"
                        style={{ fontFamily: monoFont }}
                      >
                        {data.profile.location || 'Portfolio'}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-[5.5rem] leading-none sm:text-[7rem]"
                        style={{ fontFamily: displayFont, color: accent }}
                      >
                        {initials}
                      </span>
                      <div className="border-t border-[var(--pv-line)] pt-3">
                        <p className="text-xl leading-tight" style={{ fontFamily: displayFont }}>
                          {displayName}
                        </p>
                        <p
                          className="mt-0.5 text-[11px] text-[var(--pv-muted)]"
                          style={{ fontFamily: monoFont }}
                        >
                          {displayRole}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {showStats && (
              <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-[var(--pv-line)] pt-6 sm:grid-cols-4">
                {data.stats.map((stat) => (
                  <div key={stat.id}>
                    <dt
                      className="text-[11px] text-[var(--pv-muted)]"
                      style={{ fontFamily: monoFont }}
                    >
                      {stat.label}
                    </dt>
                    <dd
                      className="mt-1.5 text-[2rem] leading-none tabular-nums"
                      style={{ fontFamily: displayFont }}
                    >
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        {data.profile.bio && (
          <section className="reveal border-b border-[var(--pv-line)]">
            <div
              className={`mx-auto grid max-w-[1440px] grid-cols-1 gap-4 px-5 py-14 sm:px-6 sm:py-16 ${
                isMobile ? '' : 'md:grid-cols-12 md:gap-8'
              }`}
            >
              <h3
                className={`text-sm text-[var(--pv-muted)] ${isMobile ? '' : 'md:col-span-3'}`}
                style={{ fontFamily: monoFont }}
              >
                About
              </h3>
              <p
                className={`max-w-[62ch] whitespace-pre-line text-lg leading-[1.7] sm:text-xl ${
                  isMobile ? '' : 'md:col-span-9'
                }`}
              >
                {data.profile.bio}
              </p>
            </div>
          </section>
        )}

        {showProof && (
          <section id="proof" className="reveal border-b border-[var(--pv-line)]">
            <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-6 sm:py-16">
              {clients.length > 0 && (
                <div
                  className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}
                >
                  <div className={isMobile ? '' : 'md:col-span-3'}>
                    <h3 className="text-2xl leading-tight" style={{ fontFamily: displayFont, fontWeight: 400 }}>
                      Clients &amp; collaborators
                    </h3>
                    <p className="mt-2 max-w-[26ch] text-xs leading-relaxed text-[var(--pv-muted)]">
                      Teams and studios I have worked with.
                    </p>
                  </div>
                  <ul
                    className={`grid grid-cols-1 gap-x-8 sm:grid-cols-2 ${
                      isMobile ? '' : 'md:col-span-9'
                    }`}
                  >
                    {clients.map((client) => {
                      const safeClientUrl = safeUrl(client.url);
                      return (
                        <li
                          key={client.id}
                          className="border-t border-[var(--pv-line)] py-3.5 text-lg"
                          style={{ fontFamily: displayFont }}
                        >
                          {isHttp(safeClientUrl) ? (
                            <a
                              href={safeClientUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex w-full items-center justify-between gap-3 underline-offset-4 hover:underline"
                            >
                              {client.name}
                              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: accent }} />
                            </a>
                          ) : (
                            client.name
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {press.length > 0 && (
                <div className={clients.length > 0 ? 'mt-12' : ''}>
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--pv-line)] pb-3">
                    <h3 className="text-2xl leading-tight" style={{ fontFamily: displayFont, fontWeight: 400 }}>
                      Press &amp; recognition
                    </h3>
                    <span
                      className="text-[11px] text-[var(--pv-muted)]"
                      style={{ fontFamily: monoFont }}
                    >
                      {press.length} {press.length === 1 ? 'mention' : 'mentions'}
                    </span>
                  </div>
                  <ul>
                    {press.map((item) => {
                      const safePressUrl = safeUrl(item.url);
                      return (
                        <li
                          key={item.id}
                          className={`grid grid-cols-1 gap-x-6 gap-y-1 border-b border-[var(--pv-line)] py-4 ${
                            isMobile ? '' : 'sm:grid-cols-12'
                          }`}
                        >
                          <p
                            className="text-xs text-[var(--pv-muted)] sm:col-span-3"
                            style={{ fontFamily: monoFont }}
                          >
                            {item.outlet}
                            {item.year ? `, ${item.year}` : ''}
                          </p>
                          <p
                            className="text-base leading-snug sm:col-span-9"
                            style={{ fontFamily: displayFont }}
                          >
                            {isHttp(safePressUrl) ? (
                              <a
                                href={safePressUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-baseline gap-1.5 underline-offset-4 hover:underline"
                              >
                                {item.title}
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: accent }} />
                              </a>
                            ) : (
                              item.title
                            )}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {showProjects && (
          <section id="work" className="reveal border-b border-[var(--pv-line)]">
            <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-6 sm:py-16">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                <h3
                  className="text-3xl leading-none sm:text-4xl"
                  style={{ fontFamily: displayFont, fontWeight: 400 }}
                >
                  Selected work
                </h3>
                {categories.length > 1 && (
                  <div
                    className="flex flex-wrap items-center gap-x-5 gap-y-1"
                    role="group"
                    aria-label="Filter projects by category"
                  >
                    {['All', ...categories].map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          aria-pressed={active}
                          className="min-h-[36px] cursor-pointer bg-transparent px-0 pb-1 text-xs transition-opacity hover:opacity-70 sm:min-h-[30px]"
                          style={{
                            borderBottom: `2px solid ${active ? accent : 'transparent'}`,
                            color: active ? tokens.text : tokens.muted,
                          }}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {filteredProjects.length === 0 ? (
                <p className="border-t border-[var(--pv-line)] pt-5 text-sm text-[var(--pv-muted)]">
                  No projects in this category yet.
                </p>
              ) : (
                <div
                  className={`grid grid-cols-1 gap-x-8 gap-y-12 ${
                    isMobile ? '' : 'md:grid-cols-2'
                  }`}
                >
                  {filteredProjects.map((project, idx) => {
                    const coverUrl = safeImageUrl(project.imageUrl);
                    const tags = splitList(project.tech, 5);
                    return (
                      <article key={project.id} className="flex flex-col text-left">
                        <div
                          className="flex items-center justify-between gap-3 border-t border-[var(--pv-line)] pt-3 text-[11px]"
                          style={{ fontFamily: monoFont }}
                        >
                          <span className="flex min-w-0 items-center gap-1.5" style={{ color: accent }}>
                            <span className="tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                            <span aria-hidden="true" style={{ color: tokens.border }}>/</span>
                            <span className="truncate">{project.category || 'Project'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveProject(project)}
                            aria-label={`Open project details: ${project.title}`}
                            className="min-h-[32px] shrink-0 cursor-pointer bg-transparent px-0 underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                            style={{ color: accent }}
                          >
                            {hasFullCase(project) ? 'Case study' : 'Details'}
                          </button>
                        </div>

                        {coverUrl && (
                          <div className="mt-4 overflow-hidden rounded-[1px] border border-[var(--pv-line)]">
                            <img
                              src={coverUrl}
                              alt={project.imageAlt?.trim() || project.title || 'Project preview'}
                              loading="lazy"
                              decoding="async"
                              className="aspect-[16/10] w-full object-cover"
                            />
                          </div>
                        )}

                        <div className={coverUrl ? 'mt-4' : 'mt-6'}>
                          <h4
                            className={isMobile ? 'text-[1.8rem] leading-[1.12]' : 'text-[2rem] leading-[1.12]'}
                            style={{ fontFamily: displayFont, fontWeight: 400 }}
                          >
                            {project.title}
                          </h4>
                          <p className="mt-2.5 max-w-[52ch] text-sm leading-relaxed text-[var(--pv-muted)]">
                            {project.summary}
                          </p>
                          {project.impact && (
                            <p className="mt-3 text-sm leading-relaxed" style={{ color: accent }}>
                              {project.impact}
                            </p>
                          )}
                          {tags.length > 0 && (
                            <p
                              className="mt-4 border-t border-[var(--pv-line)] pt-3 text-[11px] leading-relaxed text-[var(--pv-muted)]"
                              style={{ fontFamily: monoFont }}
                            >
                              {tags.join(', ')}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {showSkills && (
          <section id="skills" className="reveal border-b border-[var(--pv-line)]">
            <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-6 sm:py-16">
              <div
                className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}
              >
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3
                    className="text-3xl leading-none sm:text-4xl"
                    style={{ fontFamily: displayFont, fontWeight: 400 }}
                  >
                    Skills
                  </h3>
                  <p className="mt-2 max-w-[24ch] text-xs leading-relaxed text-[var(--pv-muted)]">
                    Tools and practices I reach for most.
                  </p>
                </div>
                <div className={isMobile ? '' : 'md:col-span-9'}>
                  {data.skills.map((group) => (
                    <div
                      key={group.id}
                      className="grid grid-cols-1 gap-1.5 border-t border-[var(--pv-line)] py-4 first:border-t-0 first:pt-0 sm:grid-cols-12 sm:gap-4"
                    >
                      <p
                        className="text-sm sm:col-span-4"
                        style={{ color: accent, fontFamily: monoFont }}
                      >
                        {group.category}
                      </p>
                      <p className="text-sm leading-relaxed sm:col-span-8">
                        {splitList(group.items).join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {showExperienceBlock && (
          <section id="experience" className="reveal border-b border-[var(--pv-line)]">
            <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-6 sm:py-16">
              <div
                className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}
              >
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3
                    className="text-3xl leading-none sm:text-4xl"
                    style={{ fontFamily: displayFont, fontWeight: 400 }}
                  >
                    Experience
                  </h3>
                  <p className="mt-2 max-w-[24ch] text-xs leading-relaxed text-[var(--pv-muted)]">
                    Where I have worked and what I studied.
                  </p>
                </div>

                <div className={isMobile ? '' : 'md:col-span-9'}>
                  {showExperience && (
                    <div>
                      {data.experience.map((exp) => (
                        <div
                          key={exp.id}
                          className="border-t border-[var(--pv-line)] py-6 first:border-t-0 first:pt-0"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                            <div>
                              <h4
                                className="text-xl leading-tight"
                                style={{ fontFamily: displayFont, fontWeight: 400 }}
                              >
                                {exp.role}
                              </h4>
                              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span>{exp.company}</span>
                                {exp.location && (
                                  <>
                                    <span aria-hidden="true" style={{ color: tokens.border }}>
                                      /
                                    </span>
                                    <span className="text-[var(--pv-muted)]">{exp.location}</span>
                                  </>
                                )}
                              </p>
                            </div>
                            <span
                              className="text-[11px] text-[var(--pv-muted)]"
                              style={{ fontFamily: monoFont }}
                            >
                              {exp.period}
                            </span>
                          </div>
                          {exp.highlights && (
                            <ul className="mt-3 space-y-1.5">
                              {exp.highlights
                                .split('\n')
                                .map((line) => line.trim())
                                .filter(Boolean)
                                .map((line, i) => (
                                  <li
                                    key={i}
                                    className="flex gap-3 text-sm leading-relaxed text-[var(--pv-muted)]"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-[0.55rem] h-px w-2.5 shrink-0"
                                      style={{ backgroundColor: tokens.border }}
                                    />
                                    <span>{line}</span>
                                  </li>
                                ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {(showEducation || showCertifications) && (
                    <div
                      className={`grid grid-cols-1 gap-8 sm:grid-cols-2 ${
                        showExperience ? 'mt-10 border-t border-[var(--pv-line)] pt-8' : ''
                      }`}
                    >
                      {showEducation && (
                        <div>
                          <h4
                            className="mb-4 text-[11px] text-[var(--pv-muted)]"
                            style={{ fontFamily: monoFont }}
                          >
                            Education
                          </h4>
                          <div className="space-y-5">
                            {data.education.map((ed) => (
                              <div key={ed.id}>
                                <h5 className="text-lg leading-tight" style={{ fontFamily: displayFont, fontWeight: 400 }}>
                                  {ed.degree}
                                </h5>
                                <p className="mt-1.5 text-xs text-[var(--pv-muted)]">
                                  {ed.school}
                                  {ed.period ? `, ${ed.period}` : ''}
                                </p>
                                {ed.details && (
                                  <p className="mt-2 text-sm leading-relaxed text-[var(--pv-muted)]">
                                    {ed.details}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {showCertifications && (
                        <div>
                          <h4
                            className="mb-4 text-[11px] text-[var(--pv-muted)]"
                            style={{ fontFamily: monoFont }}
                          >
                            Certifications
                          </h4>
                          <div className="space-y-5">
                            {data.certifications.map((cert) => {
                              const safeCertUrl = safeUrl(cert.url);
                              return (
                                <div key={cert.id}>
                                  <h5 className="text-lg leading-tight" style={{ fontFamily: displayFont, fontWeight: 400 }}>
                                    {cert.name}
                                  </h5>
                                  <p className="mt-1.5 text-xs text-[var(--pv-muted)]">
                                    {cert.issuer}
                                    {cert.year ? `, ${cert.year}` : ''}
                                  </p>
                                  {isHttp(safeCertUrl) && (
                                    <a
                                      href={safeCertUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="mt-2 inline-flex items-center gap-1 text-xs underline decoration-1 underline-offset-4"
                                      style={{ color: accent }}
                                    >
                                      Verify credential
                                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {showTestimonials && (
          <section className="reveal border-b border-[var(--pv-line)]">
            <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-6 sm:py-16">
              <div
                className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}
              >
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3
                    className="text-3xl leading-none sm:text-4xl"
                    style={{ fontFamily: displayFont, fontWeight: 400 }}
                  >
                    In their words
                  </h3>
                </div>
                <div
                  className={`grid grid-cols-1 gap-x-8 gap-y-8 ${
                    isMobile ? '' : 'md:col-span-9 sm:grid-cols-2'
                  }`}
                >
                  {data.testimonials.map((item) => (
                    <blockquote
                      key={item.id}
                      className="border-t border-[var(--pv-line)] pt-4"
                    >
                      <p
                        className="text-lg leading-[1.55]"
                        style={{ fontFamily: displayFont, fontWeight: 400 }}
                      >
                        {item.quote}
                      </p>
                      <footer
                        className="mt-4 text-[11px] text-[var(--pv-muted)]"
                        style={{ fontFamily: monoFont }}
                      >
                        {item.author}
                        {item.role ? `, ${item.role}` : ''}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {showNotes && (
          <section id="notes" className="mx-auto max-w-[1440px] px-5 py-12 sm:px-6 sm:py-16">
            <div className="reveal border-t border-[var(--pv-line)] pt-8 sm:pt-10">
              <div
                className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}
              >
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3
                    className="text-3xl leading-none sm:text-4xl"
                    style={{ fontFamily: displayFont, fontWeight: 400 }}
                  >
                    Writing &amp; notes
                  </h3>
                </div>
                <div className={`divide-y divide-[var(--pv-line)] ${isMobile ? '' : 'md:col-span-9'}`}>
                  {(data.notes ?? []).map((note) => {
                    const href = safeUrl(note.url || '');
                    return (
                      <article key={note.id} className="py-5 first:pt-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4
                            className="text-xl leading-snug"
                            style={{ fontFamily: displayFont, fontWeight: 400 }}
                          >
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 underline decoration-1 underline-offset-4 hover:opacity-75"
                              >
                                {note.title}
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            ) : (
                              note.title
                            )}
                          </h4>
                          {note.date && (
                            <span
                              className="text-[11px] text-[var(--pv-muted)]"
                              style={{ fontFamily: monoFont }}
                            >
                              {note.date}
                            </span>
                          )}
                        </div>
                        {note.summary && (
                          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--pv-muted)]">
                            {note.summary}
                          </p>
                        )}
                        {note.tags && note.tags.trim() && (
                          <p
                            className="mt-2 text-[11px] text-[var(--pv-muted)]"
                            style={{ fontFamily: monoFont }}
                          >
                            {note.tags}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        <footer id="contact" className="mx-auto max-w-[1440px] px-5 py-14 sm:px-6 sm:py-20">
          <div className="reveal border-t border-[var(--pv-line)] pt-8 sm:pt-10">
            <div
              className={`grid grid-cols-1 gap-10 ${isMobile ? '' : 'md:grid-cols-12 md:gap-12'}`}
            >
              <div className={isMobile ? '' : 'md:col-span-5'}>
                <h3
                  className="text-4xl leading-[1.02] sm:text-5xl"
                  style={{ fontFamily: displayFont, fontWeight: 400 }}
                >
                  Say hello.
                </h3>
                <p className="mt-4 max-w-[36ch] text-sm leading-relaxed text-[var(--pv-muted)]">
                  Tell me what you are building and when you need it. I read every note that comes
                  through.
                </p>

                {data.profile.email && (
                  <div className="mt-7">
                    <p
                      className="text-[11px] text-[var(--pv-muted)]"
                      style={{ fontFamily: monoFont }}
                    >
                      Email
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="mt-1 inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-transparent px-0 text-left text-base underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: tokens.text }}
                      title="Copy email address"
                    >
                      {data.profile.email}
                      {copiedEmail ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <span className="sr-only" role="status" aria-live="polite">
                      {copiedEmail ? 'Email address copied' : ''}
                    </span>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                  {isHttp(safeBookingUrl) && (
                    <a
                      href={safeBookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: accent }}
                    >
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      Book a call
                    </a>
                  )}
                  {isHttp(safeResumeUrl) && (
                    <a
                      href={safeResumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-[var(--pv-muted)] underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Resume
                    </a>
                  )}
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className={`space-y-5 ${isMobile ? '' : 'md:col-span-7'}`}>
                <div className={`grid grid-cols-1 gap-5 ${isMobile ? '' : 'sm:grid-cols-2'}`}>
                  <label className="block">
                    <span
                      className="text-[11px] text-[var(--pv-muted)]"
                      style={{ fontFamily: monoFont }}
                    >
                      Name
                    </span>
                    <input
                      required
                      placeholder="Your name"
                      value={formState.name}
                      onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                      autoComplete="name"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span
                      className="text-[11px] text-[var(--pv-muted)]"
                      style={{ fontFamily: monoFont }}
                    >
                      Email
                    </span>
                    <input
                      required
                      type="email"
                      placeholder="you@example.com"
                      value={formState.email}
                      onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                      autoComplete="email"
                      className={inputClass}
                    />
                  </label>
                </div>
                <label className="block">
                  <span
                    className="text-[11px] text-[var(--pv-muted)]"
                    style={{ fontFamily: monoFont }}
                  >
                    Message
                  </span>
                  <textarea
                    required
                    rows={4}
                    placeholder="A few lines about the project, timeline, and budget."
                    value={formState.message}
                    onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                    className={`${inputClass} resize-y`}
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={formState.status === 'sending'}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[2px] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60"
                    style={{ backgroundColor: accent, color: accentFg }}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {formState.status === 'sending' ? 'Sending...' : 'Send message'}
                  </button>
                  <span
                    className="min-h-[1rem] text-xs text-[var(--pv-muted)]"
                    role="status"
                    aria-live="polite"
                  >
                    {statusCopy}
                  </span>
                </div>
              </form>
            </div>

            <div className="mt-12 flex flex-col gap-3 border-t border-[var(--pv-line)] pt-5 text-[11px] text-[var(--pv-muted)] sm:flex-row sm:items-center sm:justify-between">
              <p>
                &copy; {new Date().getFullYear()} {displayName}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                {isHttp(safeGithub) && (
                  <a href={safeGithub} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                    <Github className="h-3 w-3" aria-hidden="true" />
                    GitHub
                  </a>
                )}
                {isHttp(safeLinkedin) && (
                  <a href={safeLinkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                    <Linkedin className="h-3 w-3" aria-hidden="true" />
                    LinkedIn
                  </a>
                )}
                {isHttp(safeWebsite) && (
                  <a href={safeWebsite} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </div>
        </footer>
      </div>

      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(15,14,11,0.55)] p-4 sm:items-center"
          onClick={() => setActiveProject(null)}
        >
          <div
            ref={projectDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[3px] border bg-[var(--pv-surface)] p-6 sm:p-8"
            style={{ borderColor: tokens.border }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p
                  className="text-[11px]"
                  style={{ color: accent, fontFamily: monoFont }}
                >
                  {activeProject.category || 'Project'}
                </p>
                <h3
                  id="project-modal-title"
                  className="mt-2 text-3xl leading-[1.08] sm:text-4xl"
                  style={{ fontFamily: displayFont, fontWeight: 400 }}
                >
                  {activeProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close project details"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border bg-transparent transition-colors hover:bg-[var(--pv-bg)]"
                style={{ borderColor: tokens.border, color: tokens.text }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {activeProject.summary && (
              <p className="mt-5 text-base leading-relaxed sm:text-lg">{activeProject.summary}</p>
            )}
            {activeProject.details && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--pv-muted)]">
                {activeProject.details}
              </p>
            )}
            {activeProject.impact && (
              <p className="mt-4 text-sm leading-relaxed" style={{ color: accent }}>
                {activeProject.impact}
              </p>
            )}

            {(activeProject.role || splitList(activeProject.tech).length > 0) && (
              <dl className="mt-6 space-y-3 border-t pt-5 text-sm" style={{ borderColor: tokens.border }}>
                {activeProject.role && (
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:gap-4">
                    <dt
                      className="text-[11px] text-[var(--pv-muted)] sm:col-span-3"
                      style={{ fontFamily: monoFont }}
                    >
                      Role
                    </dt>
                    <dd className="sm:col-span-9">{activeProject.role}</dd>
                  </div>
                )}
                {splitList(activeProject.tech).length > 0 && (
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:gap-4">
                    <dt
                      className="text-[11px] text-[var(--pv-muted)] sm:col-span-3"
                      style={{ fontFamily: monoFont }}
                    >
                      Tools
                    </dt>
                    <dd className="text-[var(--pv-muted)] sm:col-span-9">
                      {splitList(activeProject.tech).join(', ')}
                    </dd>
                  </div>
                )}
              </dl>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-5" style={{ borderColor: tokens.border }}>
              {isHttp(safeUrl(activeProject.liveUrl)) && (
                <a
                  href={safeUrl(activeProject.liveUrl) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] px-3.5 py-2 text-sm font-medium"
                  style={{ backgroundColor: accent, color: accentFg }}
                >
                  Visit live
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {isHttp(safeUrl(activeProject.repoUrl)) && (
                <a
                  href={safeUrl(activeProject.repoUrl) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm underline decoration-1 underline-offset-4"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  Source
                </a>
              )}
              {hasFullCase(activeProject) && (
                <button
                  type="button"
                  onClick={() => openCaseStudy(activeProject)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 bg-transparent px-0 text-sm underline decoration-1 underline-offset-4"
                  style={{ color: accent }}
                >
                  Read the full case study
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {caseStudyProject && (
        <CaseStudyView
          data={data}
          project={caseStudyProject}
          theme={caseTheme}
          onClose={() => setCaseStudyProject(null)}
          onSelectProject={(project) => setCaseStudyProject(project)}
        />
      )}

      {reelOpen && safeReelUrl && (
        <ReelModal
          src={safeReelUrl}
          poster={safeReelPosterUrl ?? undefined}
          title={`${data.profile.name || 'Portfolio'} showreel`}
          theme={reelTheme}
          onClose={() => setReelOpen(false)}
        />
      )}
    </div>
  );
};
