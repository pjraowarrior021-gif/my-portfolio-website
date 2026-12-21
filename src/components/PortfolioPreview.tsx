import React, { Suspense, lazy, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  GalleryHorizontalEnd,
  Github,
  Globe,
  GraduationCap,
  LayoutGrid,
  Linkedin,
  Mail,
  MapPin,
  Orbit,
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
import { ReelModal } from './ReelModal';
import { openPrintableResume } from '../utils/exportResumePdf';
import { safeAccentColor, safeImageUrl, safeUrl } from '../utils/sanitize';
import { getContrastForeground } from '../utils/color';
import { withViewTransition } from '../utils/viewTransition';

const Canvas3DBackdrop = lazy(() =>
  import('./Canvas3DBackdrop').then((m) => ({ default: m.Canvas3DBackdrop })),
);
const ProjectsDeck3D = lazy(() =>
  import('./ProjectsDeck3D').then((m) => ({ default: m.ProjectsDeck3D })),
);
const SkillsSphere3D = lazy(() =>
  import('./SkillsSphere3D').then((m) => ({ default: m.SkillsSphere3D })),
);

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
  const [skillsMode, setSkillsMode] = useState<'3d' | 'matrix'>('3d');
  const [projectsMode, setProjectsMode] = useState<'grid' | 'deck'>('deck');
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
    return ['All', ...Array.from(set)];
  }, [data.projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return data.projects;
    return data.projects.filter((p) => p.category.trim() === selectedCategory);
  }, [data.projects, selectedCategory]);

  const isSwiss = data.theme === 'swiss';
  const isTerminal = data.theme === 'terminal';
  const isMobile = viewport === 'mobile';

  const palette = {
    root: isSwiss
      ? 'bg-[#FAF8F5] text-[#18181B]'
      : isTerminal
        ? 'bg-[#070A0E] text-[#E4E4E7]'
        : 'bg-[#0B0B0D] text-[#F5F2EB]',
    nav: isSwiss
      ? 'bg-[#FAF8F5] border-[#E5E0D8] text-[#18181B]'
      : isTerminal
        ? 'bg-[#070A0E] border-[#1F2937] text-[#E4E4E7]'
        : 'bg-[#0B0B0D] border-[#27272A] text-[#F5F2EB]',
    card: isSwiss
      ? 'bg-white border-[#E5E0D8] hover:border-[#A8A29E]'
      : isTerminal
        ? 'bg-[#0E131B] border-[#1F2937] hover:border-[#374151]'
        : 'bg-[#141417] border-[#27272A] hover:border-[#3F3F46]',
    muted: isSwiss ? 'text-[#52525B]' : isTerminal ? 'text-[#A1A1AA]' : 'text-[#B5B0A6]',
    pill: isSwiss
      ? 'bg-[#FAF8F5] text-[#18181B] border-[#E5E0D8]'
      : isTerminal
        ? 'bg-[#070A0E] text-[#E4E4E7] border-[#1F2937] font-mono'
        : 'bg-[#0B0B0D] text-[#F5F2EB] border-[#27272A]',
    divider: isSwiss ? 'border-[#E5E0D8]' : isTerminal ? 'border-[#1F2937]' : 'border-[#27272A]',
  };

  const handleCopyEmail = async () => {
    if (!data.profile.email) return;
    try {
      await navigator.clipboard.writeText(data.profile.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = (data.profile.contactFormEndpoint || '').trim();
    if (!endpoint) {
      if (data.profile.email) {
        const subject = encodeURIComponent(`Portfolio Inquiry from ${formState.name || 'Visitor'}`);
        const body = encodeURIComponent(`${formState.message}\n\nReply to: ${formState.email}`);
        window.location.href = `mailto:${data.profile.email}?subject=${subject}&body=${body}`;
        setFormState((s) => ({ ...s, status: 'sent' }));
      }
      return;
    }

    setFormState((s) => ({ ...s, status: 'sending' }));
    try {
      const isUrl = endpoint.startsWith('http://') || endpoint.startsWith('https://');
      const targetUrl = isUrl ? endpoint : 'https://api.web3forms.com/submit';
      const payload = isUrl
        ? { name: formState.name, email: formState.email, message: formState.message }
        : { access_key: endpoint, name: formState.name, email: formState.email, message: formState.message };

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

  const accent = safeAccentColor(data.accentColor, '#D97706');
  const accentFg = getContrastForeground(accent);
  const displayName = data.profile.name || 'Your Name';
  const displayRole = data.profile.role || 'Your Role / Discipline';
  const safeAvatarUrl = safeImageUrl(data.profile.avatarUrl);
  const safeResumeUrl = safeUrl(data.profile.resumeUrl);
  const safeGithub = safeUrl(data.socials.github);
  const safeLinkedin = safeUrl(data.socials.linkedin);
  const safeTwitter = safeUrl(data.socials.twitter);
  const safeDribbble = safeUrl(data.socials.dribbble);
  const safeWebsite = safeUrl(data.socials.website);
  const safeActiveLiveUrl = safeUrl(activeProject?.liveUrl);
  const safeActiveRepoUrl = safeUrl(activeProject?.repoUrl);
  const safeActiveImageUrl = safeImageUrl(activeProject?.imageUrl);
  const safeBookingUrl = safeUrl(data.profile.bookingUrl);
  const rawReelUrl = safeUrl(data.profile.reelUrl);
  const safeReelUrl = rawReelUrl && /^https?:\/\//i.test(rawReelUrl) ? rawReelUrl : null;
  const safeReelPosterUrl = safeImageUrl(data.profile.reelPosterUrl);
  const avatarAlt = data.profile.avatarAlt?.trim() || displayName;
  const clients = data.clients ?? [];
  const press = data.press ?? [];
  const showProof = clients.length > 0 || press.length > 0;
  const hidden = new Set<PortfolioSectionId>(data.hiddenSections ?? []);
  const showStats = !hidden.has('stats') && data.stats.length > 0;
  const showProjects = !hidden.has('projects') && data.projects.length > 0;
  const showSkills = !hidden.has('skills') && data.skills.length > 0;
  const showExperience = !hidden.has('experience') && data.experience.length > 0;
  const showEducation = !hidden.has('education') && data.education.length > 0;
  const showCertifications = !hidden.has('certifications') && data.certifications.length > 0;
  const showTestimonials = !hidden.has('testimonials') && data.testimonials.length > 0;
  const { reducedMotion } = useDeviceCapabilities();

  const themeBg = isSwiss ? '#FAF8F5' : isTerminal ? '#070A0E' : '#0B0B0D';
  const themeSurface = isSwiss ? '#FFFFFF' : isTerminal ? '#0E131B' : '#141417';
  const themeText = isSwiss ? '#18181B' : isTerminal ? '#E4E4E7' : '#F5F2EB';
  const themeMuted = isSwiss ? '#52525B' : isTerminal ? '#A1A1AA' : '#B5B0A6';
  const themeBorder = isSwiss ? '#E5E0D8' : isTerminal ? '#1F2937' : '#27272A';
  const caseTheme: CaseStudyTheme = {
    overlayBg: themeBg,
    surface: themeSurface,
    border: themeBorder,
    text: themeText,
    muted: themeMuted,
    accent,
    accentFg,
    displayFont: isTerminal ? 'ui-monospace, monospace' : 'Georgia, "Times New Roman", Times, serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    monoFont: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  };

  useSectionReveal(
    rootRef,
    `${data.theme}|${projectsMode}|${skillsMode}|${selectedCategory}|${filteredProjects.length}`,
    { enabled: !reducedMotion }
  );

  const openCaseStudy = (project: ProjectItem) => {
    withViewTransition(() => {
      setActiveProject(null);
      setCaseStudyProject(project);
    });
  };

  return (
    <div
      ref={rootRef}
      className={`relative min-h-full transition-colors duration-200 ${palette.root} ${
        viewport === 'mobile'
          ? `mx-auto max-w-[390px] border-x ${palette.divider}`
          : 'w-full'
      }`}
    >
      <EditorialIntroReveal
        triggerKey={data.theme}
        name={displayName}
        role={displayRole}
        bg={isSwiss ? '#FAF8F5' : isTerminal ? '#070A0E' : '#0B0B0D'}
        text={isSwiss ? '#18181B' : isTerminal ? '#E4E4E7' : '#F5F2EB'}
        muted={isSwiss ? '#52525B' : isTerminal ? '#A1A1AA' : '#B5B0A6'}
        accent={accent}
        border={isSwiss ? '#E5E0D8' : isTerminal ? '#1F2937' : '#27272A'}
        displayFont={isTerminal ? 'ui-monospace, monospace' : 'Georgia, serif'}
        monoFont="ui-monospace, monospace"
        reducedMotion={reducedMotion}
      />
      <div aria-hidden={Boolean(activeProject || caseStudyProject) || undefined}>
      {/* Solid Editorial Navigation (R-10, R-24) */}
      <nav
        aria-label="Portfolio sections"
        className={`sticky top-0 z-20 border-b ${palette.nav}`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5 sm:px-6">
          <a
            href="#preview-top"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2"
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold"
              style={{ backgroundColor: accent, color: accentFg }}
            >
              {getInitials(displayName)}
            </span>
            <span className={isTerminal ? 'font-mono' : 'font-editorial text-base'}>
              {displayName}
            </span>
          </a>

          {!isMobile && (
            <div className={`hidden items-center gap-5 text-xs font-medium sm:flex ${palette.muted}`}>
              {showProjects && (
                <a href="#work" className="transition hover:opacity-100">
                  Work
                </a>
              )}
              {(showExperience || showEducation || showCertifications) && (
                <a href="#experience" className="transition hover:opacity-100">
                  Experience
                </a>
              )}
              {showSkills && (
                <a href="#skills" className="transition hover:opacity-100">
                  Skills
                </a>
              )}
              {showProof && (
                <a href="#proof" className="transition hover:opacity-100">
                  Clients
                </a>
              )}
              <a href="#contact" className="transition hover:opacity-100">
                Contact
              </a>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Stage with Dedicated 3D WebGL Sculpture Column (Zero Text Overlap) */}
      <section
        id="preview-top"
        className={`relative overflow-hidden border-b ${palette.divider}`}
      >
        <div className="relative z-10 mx-auto max-w-5xl px-5 py-12 sm:px-6 sm:py-16">
          <div className={`grid grid-cols-1 items-center ${isMobile ? 'gap-6' : 'gap-8 lg:grid-cols-12'}`}>
            <div className={isMobile ? '' : 'lg:col-span-7'}>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              {safeAvatarUrl && (
                <img
                  src={safeAvatarUrl}
                  alt={avatarAlt}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full border object-cover"
                  style={{ borderColor: `${accent}66` }}
                />
              )}
              {data.profile.availability && (
                <p
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-1 text-xs font-semibold"
                  style={{
                    borderColor: `${accent}66`,
                    color: isSwiss ? '#18181B' : '#F5F2EB',
                    backgroundColor: isSwiss ? '#FFFFFF' : '#141417',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                  {data.profile.availability}
                </p>
              )}
            </div>

            <p className={`mb-2 text-xs font-semibold uppercase tracking-widest ${palette.muted}`}>
              {displayRole}
            </p>

            <h2
              className={`text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1] ${
                isTerminal ? 'font-mono' : 'font-editorial'
              }`}
            >
              {data.profile.headline || 'Add a headline in the Data Sheet to introduce your work.'}
            </h2>

            {data.profile.tagline && (
              <p className={`mt-4 text-base leading-relaxed sm:text-lg ${palette.muted}`}>
                {data.profile.tagline}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {data.projects.length > 0 && (
                <a
                  href="#work"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2"
                  style={{ backgroundColor: accent, color: accentFg }}
                >
                  Explore Selected Work
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {data.profile.email && (
                <a
                  href={`mailto:${data.profile.email}`}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-5 py-2.5 text-sm font-semibold transition ${palette.card}`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Contact {displayName.split(' ')[0]}
                </a>
              )}
              <button
                type="button"
                onClick={() => openPrintableResume(data)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition ${palette.card}`}
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                PDF Resume
              </button>
              {safeResumeUrl && (
                <a
                  href={safeResumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition ${palette.card}`}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Resume Link
                </a>
              )}
              {safeBookingUrl && (
                <a
                  href={safeBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition ${palette.card}`}
                  style={{ borderColor: `${accent}80`, color: accent }}
                >
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  Book a call
                </a>
              )}
              {safeReelUrl && (
                <button
                  type="button"
                  onClick={() => setReelOpen(true)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition ${palette.card}`}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Watch showreel
                </button>
              )}
            </div>

            {data.profile.location && (
              <p className={`mt-6 flex items-center gap-1.5 text-xs ${palette.muted}`}>
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {data.profile.location}
              </p>
            )}
            </div>

            <div className={`relative h-[260px] w-full ${isMobile ? '' : 'sm:h-[320px] lg:col-span-5'}`}>
              <Suspense fallback={null}>
                <Canvas3DBackdrop accentColor={accent} isLight={isSwiss} />
              </Suspense>
            </div>
          </div>

          {showStats && (
            <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {data.stats.map((st) => (
                <div
                  key={st.id}
                  className={`rounded-lg border p-4 ${palette.card}`}
                >
                  <p className="font-editorial text-2xl font-bold tabular-nums">{st.value}</p>
                  <p className={`mt-1 text-xs ${palette.muted}`}>{st.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* About / Bio */}
      {data.profile.bio && (
        <section className={`reveal border-b ${palette.divider}`}>
          <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
            <h3 className={`mb-3 text-xs font-bold uppercase tracking-widest ${palette.muted}`}>
              About
            </h3>
            <p className="max-w-3xl text-base leading-relaxed">{data.profile.bio}</p>
          </div>
        </section>
      )}

      {showProof && (
        <section id="proof" className={`reveal border-b ${palette.divider}`}>
          <div className="mx-auto max-w-5xl space-y-8 px-5 py-12 sm:px-6">
            {clients.length > 0 && (
              <div>
                <h3 className={`mb-4 text-xs font-bold uppercase tracking-widest ${palette.muted}`}>
                  Selected clients & collaborators
                </h3>
                <ul className="flex flex-wrap gap-x-8 gap-y-3">
                  {clients.map((client) => {
                    const safeClientUrl = safeUrl(client.url);
                    return (
                      <li key={client.id} className="text-base font-semibold tracking-tight">
                        {safeClientUrl ? (
                          <a
                            href={safeClientUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            {client.name}
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" style={{ color: accent }} />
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
              <div>
                <h3 className={`mb-4 text-xs font-bold uppercase tracking-widest ${palette.muted}`}>
                  Press & recognition
                </h3>
                <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {press.map((item) => {
                    const safePressUrl = safeUrl(item.url);
                    return (
                      <li key={item.id} className={`rounded-xl border p-4 ${palette.card}`}>
                        <p className={`text-[11px] font-semibold uppercase tracking-wider ${palette.muted}`}>
                          {item.outlet}
                          {item.year ? ` · ${item.year}` : ''}
                        </p>
                        <p className="mt-1.5 text-sm font-semibold leading-snug">
                          {safePressUrl ? (
                            <a
                              href={safePressUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline"
                            >
                              {item.title}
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

      {/* Selected Work (Three.js 3D Stage + Grid) */}
      {showProjects && (
        <section id="work" className={`reveal border-b ${palette.divider}`}>
          <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-2xl font-bold tracking-tight">Selected Work</h3>
                <p className={`mt-1 text-xs ${palette.muted}`}>
                  Switch between the interactive Three.js stage and the full project index
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label="Project layout mode"
                  className={`inline-flex rounded-md border p-0.5 ${palette.pill}`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={projectsMode === 'deck'}
                    onClick={() => setProjectsMode('deck')}
                    className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold sm:min-h-[32px] ${
                      projectsMode === 'deck' ? '' : palette.muted
                    }`}
                    style={projectsMode === 'deck' ? { backgroundColor: accent, color: accentFg } : undefined}
                  >
                    <GalleryHorizontalEnd className="h-3.5 w-3.5" aria-hidden="true" />
                    3D Stage
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={projectsMode === 'grid'}
                    onClick={() => setProjectsMode('grid')}
                    className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold sm:min-h-[32px] ${
                      projectsMode === 'grid' ? '' : palette.muted
                    }`}
                    style={projectsMode === 'grid' ? { backgroundColor: accent, color: accentFg } : undefined}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    Grid
                  </button>
                </div>
              </div>
            </div>

            {categories.length > 1 && (
              <div className="mb-6 flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[44px] cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition sm:min-h-[32px] ${
                        active ? 'border-transparent' : palette.pill
                      }`}
                      style={active ? { backgroundColor: accent, color: accentFg } : undefined}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {projectsMode === 'deck' ? (
              <Suspense
                fallback={
                  <div className={`h-[260px] rounded-xl border ${palette.card}`} />
                }
              >
                <ProjectsDeck3D
                  projects={filteredProjects}
                  accentColor={accent}
                  isLight={isSwiss}
                  onInspect={setActiveProject}
                />
              </Suspense>
            ) : (
              <div className={`grid grid-cols-1 gap-4 ${isMobile ? '' : 'md:grid-cols-2'}`}>
                {filteredProjects.map((proj) => {
                  const safeProjImg = safeImageUrl(proj.imageUrl);
                  return (
                  <article
                    key={proj.id}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition ${palette.card}`}
                  >
                    <div>
                      {safeProjImg && (
                        <div className="mb-3 overflow-hidden rounded-lg border border-inherit">
                          <img
                            src={safeProjImg}
                            alt={proj.imageAlt?.trim() || proj.title || 'Project preview'}
                            className="h-40 w-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                      )}
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-semibold uppercase tracking-wider ${palette.muted}`}>
                          {proj.category || 'Project'}
                        </span>
                      </div>
                      <h4 className="font-editorial text-xl font-bold tracking-tight">
                        {proj.title}
                      </h4>
                      <p className={`mt-2 text-xs leading-relaxed ${palette.muted}`}>
                        {proj.summary}
                      </p>
                      {proj.impact && (
                        <p className="mt-2.5 text-xs font-semibold" style={{ color: accent }}>
                          {proj.impact}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-inherit">
                      <span className={`text-[11px] ${palette.muted}`}>{proj.tech}</span>
                      <button
                        type="button"
                        onClick={() => setActiveProject(proj)}
                        aria-label={`Open case study: ${proj.title}`}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 text-xs font-semibold hover:underline sm:min-h-[32px]"
                        style={{ color: accent }}
                      >
                        Case Study
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Skills Constellation (Three.js 3D Sphere + Matrix) */}
      {showSkills && (
        <section id="skills" className={`reveal border-b ${palette.divider}`}>
          <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-editorial text-2xl font-bold tracking-tight">
                Technical Capabilities
              </h3>
              <div
                role="tablist"
                aria-label="Skills view mode"
                className={`inline-flex rounded-md border p-0.5 ${palette.pill}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={skillsMode === '3d'}
                  onClick={() => setSkillsMode('3d')}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold sm:min-h-[32px] ${
                    skillsMode === '3d' ? '' : palette.muted
                  }`}
                  style={skillsMode === '3d' ? { backgroundColor: accent, color: accentFg } : undefined}
                >
                  <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                  3D Lattice
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={skillsMode === 'matrix'}
                  onClick={() => setSkillsMode('matrix')}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold sm:min-h-[32px] ${
                    skillsMode === 'matrix' ? '' : palette.muted
                  }`}
                  style={skillsMode === 'matrix' ? { backgroundColor: accent, color: accentFg } : undefined}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  Matrix
                </button>
              </div>
            </div>

            {skillsMode === '3d' ? (
              <Suspense
                fallback={
                  <div className={`h-[340px] rounded-xl border ${palette.card}`} />
                }
              >
                <SkillsSphere3D skills={data.skills} accentColor={accent} isLight={isSwiss} />
              </Suspense>
            ) : (
              <div className={`grid grid-cols-1 gap-4 ${isMobile ? '' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {data.skills.map((grp) => (
                  <div key={grp.id} className={`rounded-xl border p-4 ${palette.card}`}>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: accent }}>
                      {grp.category}
                    </h4>
                    <p className={`text-xs leading-relaxed ${palette.muted}`}>{grp.items}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Experience, Education, Certifications & Testimonials */}
      {(showExperience || showEducation || showCertifications || showTestimonials) && (
        <section id="experience" className={`reveal border-b ${palette.divider}`}>
          <div className="mx-auto max-w-5xl space-y-10 px-5 py-12 sm:px-6">
            {showExperience && (
              <div>
                <h3 className="font-editorial mb-6 text-2xl font-bold tracking-tight">
                  Experience
                </h3>
                <div className="space-y-4">
                  {data.experience.map((exp) => (
                    <div key={exp.id} className={`rounded-xl border p-5 ${palette.card}`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <h4 className="text-base font-bold">{exp.role}</h4>
                          <p className="text-xs font-semibold" style={{ color: accent }}>
                            {exp.company}
                          </p>
                        </div>
                        <p className={`text-xs tabular-nums ${palette.muted}`}>
                          {exp.period}
                          {exp.location ? ` | ${exp.location}` : ''}
                        </p>
                      </div>
                      {exp.highlights && (
                        <ul className={`mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed ${palette.muted}`}>
                          {exp.highlights
                            .split('\n')
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showEducation && (
              <div>
                <h3 className="mb-4 flex items-center gap-2 font-editorial text-xl font-bold">
                  <GraduationCap className="h-5 w-5" style={{ color: accent }} aria-hidden="true" />
                  Education
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {data.education.map((edu) => (
                    <div key={edu.id} className={`rounded-xl border p-4 ${palette.card}`}>
                      <p className="text-sm font-bold">{edu.degree}</p>
                      <p className={`mt-0.5 text-xs ${palette.muted}`}>
                        {edu.school} ({edu.period})
                      </p>
                      {edu.details && (
                        <p className={`mt-2 text-xs ${palette.muted}`}>{edu.details}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showCertifications && (
              <div>
                <h3 className="mb-4 flex items-center gap-2 font-editorial text-xl font-bold">
                  <Award className="h-5 w-5" style={{ color: accent }} aria-hidden="true" />
                  Certifications
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {data.certifications.map((cert) => {
                    const safeCertUrl = safeUrl(cert.url);
                    return (
                      <div key={cert.id} className={`rounded-xl border p-4 ${palette.card}`}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold">{cert.name}</p>
                          {safeCertUrl && (
                            <a
                              href={safeCertUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View credential for ${cert.name}`}
                              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold hover:underline"
                              style={{ color: accent }}
                            >
                              Verify
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <p className={`mt-0.5 text-xs ${palette.muted}`}>
                          {cert.issuer} ({cert.year})
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {showTestimonials && (
              <div>
                <h3 className="mb-4 font-editorial text-xl font-bold">Testimonials</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {data.testimonials.map((t) => (
                    <blockquote key={t.id} className={`rounded-xl border p-5 ${palette.card}`}>
                      <p className="text-sm italic leading-relaxed">“{t.quote}”</p>
                      <footer className={`mt-3 text-xs font-semibold ${palette.muted}`}>
                        — {t.author}
                        {t.role ? `, ${t.role}` : ''}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Contact Footer & Interactive Form */}
      <footer id="contact" className="mx-auto max-w-5xl px-5 py-12 sm:px-6 space-y-8">
        <div className={`reveal rounded-2xl border p-6 sm:p-8 ${palette.card}`}>
          <div className={`grid grid-cols-1 gap-8 ${isMobile ? '' : 'md:grid-cols-12'}`}>
            <div className={`space-y-3 ${isMobile ? '' : 'md:col-span-5'}`}>
              <h3 className="font-editorial text-2xl font-bold tracking-tight">Get in Touch</h3>
              <p className={`text-xs leading-relaxed ${palette.muted}`}>
                Send a message directly or reach out via email and social channels below.
              </p>
              {data.profile.email && (
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold ${palette.pill}`}
                >
                  {copiedEmail ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copiedEmail ? 'Copied Email' : data.profile.email}
                </button>
              )}
              {safeBookingUrl && (
                <a
                  href={safeBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
                  style={{ backgroundColor: accent, color: accentFg }}
                >
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  Book a call
                </a>
              )}
            </div>

            <form onSubmit={handleContactSubmit} className={`space-y-3 ${isMobile ? '' : 'md:col-span-7'}`}>
              <div className={`grid grid-cols-1 gap-3 ${isMobile ? '' : 'sm:grid-cols-2'}`}>
                <input
                  required
                  aria-label="Your Name"
                  placeholder="Your Name"
                  value={formState.name}
                  onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none ${palette.pill}`}
                />
                <input
                  required
                  type="email"
                  aria-label="Your Email"
                  placeholder="Your Email"
                  value={formState.email}
                  onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none ${palette.pill}`}
                />
              </div>
              <textarea
                required
                rows={3}
                aria-label="Project or opportunity message"
                placeholder="Tell me about your project or opportunity..."
                value={formState.message}
                onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none ${palette.pill}`}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={formState.status === 'sending'}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: accent, color: accentFg }}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {formState.status === 'sending' ? 'Sending...' : 'Send Message'}
                </button>
                {formState.status === 'sent' && (
                  <span className="text-xs font-medium text-emerald-500">
                    {data.profile.contactFormEndpoint ? 'Message sent!' : 'Opened email draft.'}
                  </span>
                )}
                {formState.status === 'error' && (
                  <span className="text-xs font-medium text-rose-400">
                    Delivery failed — try copying the email.
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className={`text-xs ${palette.muted}`}>© {new Date().getFullYear()} {displayName}</p>
          <div className="flex flex-wrap items-center gap-2.5">

            {safeGithub && (
              <a
                href={safeGithub}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub profile"
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border ${palette.card}`}
              >
                <Github className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {safeLinkedin && (
              <a
                href={safeLinkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn profile"
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border ${palette.card}`}
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {safeWebsite && (
              <a
                href={safeWebsite}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Personal website"
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border ${palette.card}`}
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {safeTwitter && (
              <a
                href={safeTwitter}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X / Twitter profile"
                className={`inline-flex min-h-[44px] items-center justify-center rounded-md border px-3 text-xs font-semibold ${palette.card}`}
              >
                X
              </a>
            )}
            {safeDribbble && (
              <a
                href={safeDribbble}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Dribbble profile"
                className={`inline-flex min-h-[44px] items-center justify-center rounded-md border px-3 text-xs font-semibold ${palette.card}`}
              >
                Dribbble
              </a>
            )}
          </div>
        </div>
      </footer>
      </div>

      {/* Case Study Modal (Escape-closable + Focus-Trapped) */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setActiveProject(null)}
        >
          <div
            ref={projectDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            className={`max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border p-6 ${palette.card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: accent }}>
                  {activeProject.category || 'Case Study'}
                </p>
                <h4 id="project-modal-title" className="font-editorial mt-1 text-2xl font-bold">{activeProject.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close case study"
                className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md border ${palette.pill}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {safeActiveImageUrl && (
              <div className="mt-4 overflow-hidden rounded-lg border border-inherit">
                <img
                  src={safeActiveImageUrl}
                  alt={activeProject.imageAlt?.trim() || activeProject.title}
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}

            <p className={`mt-4 text-sm leading-relaxed ${palette.muted}`}>
              {activeProject.details || activeProject.summary}
            </p>

            {activeProject.impact && (
              <p className="mt-4 text-xs font-semibold" style={{ color: accent }}>
                Impact: {activeProject.impact}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openCaseStudy(activeProject)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition hover:opacity-90"
                style={{ backgroundColor: accent, color: accentFg }}
              >
                Full case study
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {safeActiveLiveUrl && (
                <a
                  href={safeActiveLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold ${palette.pill}`}
                >
                  Visit Live
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {safeActiveRepoUrl && (
                <a
                  href={safeActiveRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold ${palette.pill}`}
                >
                  Source Code
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {reelOpen && safeReelUrl && (
        <ReelModal
          src={safeReelUrl}
          poster={safeReelPosterUrl || undefined}
          title={`${displayName} — Showreel`}
          theme={caseTheme}
          onClose={() => setReelOpen(false)}
        />
      )}

      {caseStudyProject && (
        <CaseStudyView
          data={data}
          project={caseStudyProject}
          theme={caseTheme}
          onClose={() => withViewTransition(() => setCaseStudyProject(null))}
          onSelectProject={(project) => withViewTransition(() => setCaseStudyProject(project))}
        />
      )}
    </div>
  );
};
