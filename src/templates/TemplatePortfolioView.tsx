import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  CalendarClock,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  Github,
  Globe,
  GraduationCap,
  Layers,
  Linkedin,
  MapPin,
  Pause,
  Play,
  Send,
  Sliders,
  X,
} from 'lucide-react';
import { CaseStudyView, type CaseStudyTheme } from '../components/CaseStudyView';
import { EditorialIntroReveal } from '../components/EditorialIntroReveal';
import { InlineImageTrigger, InlineText } from '../components/InlineEdit';
import { ReelModal } from '../components/ReelModal';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useLenisScrollTrigger } from '../hooks/useLenisScrollTrigger';
import { useSectionReveal } from '../hooks/useSectionReveal';
import { useDeviceCapabilities } from '../hooks/useWebGLLifecycle';
import type { PortfolioData, ProjectItem } from '../types/portfolio';
import { openPrintableResume } from '../utils/exportResumePdf';
import { loadTemplateFont } from '../utils/fontLoader';
import { downloadVCard } from '../utils/portfolioAudit';
import { safeImageUrl, safeUrl } from '../utils/sanitize';
import { withViewTransition } from '../utils/viewTransition';
import { R3FStage } from './R3FStage';
import { getTemplateBySlug } from './registry';

class SceneErrorBoundary extends React.Component<
  { resetKey: string; accent: string; surface: string; border: string; muted: string; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex h-full w-full items-center justify-center rounded-xl border p-6 text-center text-xs"
          style={{ borderColor: this.props.border, backgroundColor: this.props.surface, color: this.props.muted }}
        >
          3D scene unavailable. Switch templates or reload to retry.
        </div>
      );
    }
    return this.props.children;
  }
}

interface TemplatePortfolioViewProps {
  data: PortfolioData;
  templateSlug: string;
  viewport?: 'desktop' | 'mobile';
  onOpenSwitcher: () => void;
  onPhotoChange?: (dataUrl: string) => void;
  onUpdateData?: (next: PortfolioData) => void;
}

export const TemplatePortfolioView: React.FC<TemplatePortfolioViewProps> = ({
  data,
  templateSlug,
  viewport = 'desktop',
  onOpenSwitcher,
  onPhotoChange,
  onUpdateData,
}) => {
  const updateProfile = (patch: Partial<PortfolioData['profile']>) => {
    if (!onUpdateData) return;
    onUpdateData({ ...data, profile: { ...data.profile, ...patch } });
  };
  const template = useMemo(() => getTemplateBySlug(templateSlug), [templateSlug]);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion, lowPower } = useDeviceCapabilities();
  const [motionOverride, setMotionOverride] = useState<'play' | 'pause' | null>(null);
  const effectiveReducedMotion =
    motionOverride === 'play' ? false : motionOverride === 'pause' ? true : reducedMotion;
  const scrollProgress = useLenisScrollTrigger(scrollContainerRef, template.slug, effectiveReducedMotion);

  const [featureActive, setFeatureActive] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [caseStudyProject, setCaseStudyProject] = useState<ProjectItem | null>(null);
  const [reelOpen, setReelOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    message: '',
    status: 'idle' as 'idle' | 'sending' | 'sent' | 'error',
  });

  const projectDialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap({
    open: Boolean(activeProject),
    containerRef: projectDialogRef,
    onClose: () => setActiveProject(null),
  });

  useEffect(() => {
    loadTemplateFont(template.typography.googleFontsQuery);
    setFeatureActive(false);
    setSelectedCategory('All');
    setCaseStudyProject(null);
    setReelOpen(false);
  }, [template]);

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

  const { palette, typography } = template;
  const displayName = data.profile.name || 'Your Name';
  const displayRole = data.profile.role || 'Your Role / Discipline';
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'YN';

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

  const safeGithub = safeUrl(data.socials.github);
  const safeLinkedin = safeUrl(data.socials.linkedin);
  const safeWebsite = safeUrl(data.socials.website);
  const safeActiveLiveUrl = safeUrl(activeProject?.liveUrl);
  const safeActiveRepoUrl = safeUrl(activeProject?.repoUrl);
  const safeBookingUrl = safeUrl(data.profile.bookingUrl);
  const rawReelUrl = safeUrl(data.profile.reelUrl);
  const safeReelUrl = rawReelUrl && /^https?:\/\//i.test(rawReelUrl) ? rawReelUrl : null;
  const safeReelPosterUrl = safeImageUrl(data.profile.reelPosterUrl);
  const clients = data.clients ?? [];
  const press = data.press ?? [];
  const showProof = clients.length > 0 || press.length > 0;
  const caseTheme: CaseStudyTheme = {
    overlayBg: palette.bg,
    surface: palette.surface,
    border: palette.border,
    text: palette.text,
    muted: palette.muted,
    accent: palette.accent,
    accentFg: palette.accentFg,
    displayFont: typography.display,
    bodyFont: typography.body,
    monoFont: typography.mono,
  };

  useSectionReveal(
    scrollContainerRef,
    `${template.slug}|${selectedCategory}|${filteredProjects.length}|${data.projects.length}`,
    { enabled: !effectiveReducedMotion }
  );

  const openCaseStudy = (project: ProjectItem) => {
    withViewTransition(() => {
      setActiveProject(null);
      setCaseStudyProject(project);
    });
  };

  const SceneComponent = template.Component;
  const isMobile = viewport === 'mobile';

  return (
    <div className="relative h-full w-full overflow-hidden">
      <EditorialIntroReveal
        triggerKey={template.slug}
        name={displayName}
        role={displayRole}
        bg={palette.bg}
        text={palette.text}
        muted={palette.muted}
        accent={palette.accent}
        border={palette.border}
        displayFont={typography.display}
        monoFont={typography.mono}
        reducedMotion={effectiveReducedMotion}
      />
      <div
        ref={scrollContainerRef}
        className="relative h-full w-full overflow-y-auto"
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          fontFamily: typography.body,
        }}
      >
      <div
        aria-hidden={Boolean(activeProject || caseStudyProject) || undefined}
        className={`min-h-full overflow-x-hidden ${isMobile ? 'mx-auto max-w-[390px] border-x' : 'w-full'}`}
        style={{ borderColor: palette.border }}
      >
        {/* Top Navigation */}
        <nav
          aria-label="Portfolio sections"
          className="sticky top-0 z-20 border-b backdrop-blur-md"
          style={{ borderColor: palette.border, backgroundColor: `${palette.bg}E6` }}
        >
          <div className={`mx-auto flex max-w-5xl items-center justify-between gap-2 ${isMobile ? 'px-4 py-3' : 'px-5 py-3 sm:px-6'}`}>
            <a href="#tpl-top" className="flex min-w-0 items-center gap-2 text-sm font-semibold">
              <span
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold"
                style={{ backgroundColor: palette.accent, color: palette.accentFg }}
              >
                {initials}
              </span>
              <InlineText
                value={displayName}
                onSave={onUpdateData ? (name) => updateProfile({ name }) : undefined}
                className="truncate"
                style={{ fontFamily: typography.display }}
              />
            </a>

            <div className="flex shrink-0 items-center gap-4 text-xs font-medium">
              {!isMobile && (
                <div className="hidden items-center gap-4 sm:flex" style={{ color: palette.muted }}>
                  {data.projects.length > 0 && <a href="#tpl-work">Work</a>}
                  {data.experience.length > 0 && <a href="#tpl-experience">Experience</a>}
                  {data.skills.length > 0 && <a href="#tpl-skills">Skills</a>}
                  {showProof && <a href="#tpl-proof">Clients</a>}
                  <a href="#tpl-contact">Contact</a>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenSwitcher}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  borderColor: palette.border,
                  backgroundColor: palette.surface,
                  color: palette.text,
                  fontFamily: typography.mono,
                }}
                title="Switch 3D Template (Ctrl+K)"
              >
                <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: palette.accent }} aria-hidden="true" />
                {isMobile ? (
                  <span>Templates</span>
                ) : (
                  <>
                    <span className="hidden sm:inline">{template.name}</span>
                    <span className="sm:hidden">Templates</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </nav>

        {/* Hero with Lazy-Loaded R3F 3D Scene */}
        <section id="tpl-top" className="border-b" style={{ borderColor: palette.border }}>
          <div className={`mx-auto max-w-5xl ${isMobile ? 'px-4 py-8' : 'px-5 py-12 sm:px-6 sm:py-16'}`}>
            <div className={`grid grid-cols-1 items-center ${isMobile ? 'gap-6' : 'gap-8 lg:grid-cols-12'}`}>
              <div className={`space-y-4 ${isMobile ? '' : 'lg:col-span-7'}`}>
                {data.profile.availability && (
                  <p
                    className="inline-flex items-center gap-2 rounded-md border px-3 py-1 text-xs font-semibold"
                    style={{
                      borderColor: palette.border,
                      backgroundColor: palette.surface,
                      color: palette.text,
                    }}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.accent }} />
                    <InlineText
                      value={data.profile.availability}
                      onSave={onUpdateData ? (availability) => updateProfile({ availability }) : undefined}
                    />
                  </p>
                )}

                <InlineText
                  as="p"
                  value={displayRole}
                  onSave={onUpdateData ? (role) => updateProfile({ role }) : undefined}
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: palette.accent, fontFamily: typography.mono }}
                />

                <InlineText
                  as="h2"
                  value={data.profile.headline || `Hi, I'm ${displayName}.`}
                  onSave={onUpdateData ? (headline) => updateProfile({ headline }) : undefined}
                  className={isMobile ? 'text-3xl font-bold leading-[1.12] tracking-tight' : 'text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]'}
                  style={{ fontFamily: typography.display }}
                />

                {data.profile.tagline && (
                  <InlineText
                    as="p"
                    multiline
                    value={data.profile.tagline}
                    onSave={onUpdateData ? (tagline) => updateProfile({ tagline }) : undefined}
                    className={isMobile ? 'text-sm leading-relaxed' : 'text-base leading-relaxed sm:text-lg'}
                    style={{ color: palette.muted }}
                  />
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {data.projects.length > 0 && (
                    <a
                      href="#tpl-work"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold"
                      style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                    >
                      Explore Work
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openPrintableResume(data)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold"
                    style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    PDF Resume
                  </button>
                  {safeBookingUrl && (
                    <a
                      href={safeBookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold"
                      style={{ borderColor: palette.accent, color: palette.accent, backgroundColor: palette.surface }}
                    >
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                      Book a call
                    </a>
                  )}
                  {safeReelUrl && (
                    <button
                      type="button"
                      onClick={() => setReelOpen(true)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold"
                      style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Watch showreel
                    </button>
                  )}
                </div>

                {data.profile.location && (
                  <p className="flex items-center gap-1.5 pt-2 text-xs" style={{ color: palette.muted }}>
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <InlineText
                      value={data.profile.location}
                      onSave={onUpdateData ? (location) => updateProfile({ location }) : undefined}
                    />
                  </p>
                )}
              </div>

              {/* Dedicated 3D R3F Stage + Signature Interactive Control */}
              <div className={`space-y-2.5 ${isMobile ? '' : 'lg:col-span-5'}`}>
                <div
                  className={`relative w-full overflow-hidden rounded-xl border ${
                    viewport === 'mobile'
                      ? 'aspect-[4/3]'
                      : 'aspect-[4/3] sm:aspect-auto sm:h-[340px] lg:h-[360px]'
                  }`}
                  style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                >
                  <SceneErrorBoundary
                    resetKey={template.slug}
                    accent={palette.accent}
                    surface={palette.surface}
                    border={palette.border}
                    muted={palette.muted}
                  >
                    <R3FStage template={template} reducedMotion={effectiveReducedMotion} lowPower={lowPower}>
                      <Suspense fallback={null}>
                        <SceneComponent
                          data={data}
                          template={template}
                          scrollProgress={scrollProgress}
                          reducedMotion={effectiveReducedMotion}
                          lowPower={lowPower}
                          interactiveState={{ featureActive }}
                          onSelectProject={setActiveProject}
                        />
                      </Suspense>
                    </R3FStage>
                  </SceneErrorBoundary>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span style={{ color: palette.muted, fontFamily: typography.mono }}>
                    {template.category}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMotionOverride((prev) =>
                          prev === 'pause' ? 'play' : prev === 'play' ? 'pause' : reducedMotion ? 'play' : 'pause'
                        )
                      }
                      aria-pressed={!effectiveReducedMotion}
                      className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border px-2 py-1 font-semibold transition-colors hover:opacity-90"
                      style={{
                        borderColor: palette.border,
                        backgroundColor: palette.surface,
                        color: palette.text,
                        fontFamily: typography.mono,
                      }}
                      title={effectiveReducedMotion ? 'Play 3D animation' : 'Pause 3D animation'}
                    >
                      {effectiveReducedMotion ? (
                        <>
                          <Play className="h-3 w-3" style={{ color: palette.accent }} aria-hidden="true" />
                          <span>Play</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3 w-3" style={{ color: palette.accent }} aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                    {onPhotoChange && (
                      <label
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-semibold transition-colors hover:opacity-90"
                        style={{
                          borderColor: palette.border,
                          backgroundColor: palette.surface,
                          color: palette.text,
                          fontFamily: typography.mono,
                        }}
                      >
                        <Camera className="h-3 w-3" style={{ color: palette.accent }} aria-hidden="true" />
                        <span>{data.profile.avatarUrl ? 'Change Photo' : 'Add Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                onPhotoChange(reader.result);
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => setFeatureActive((v) => !v)}
                      aria-pressed={featureActive}
                      className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-semibold transition-colors"
                      style={{
                        borderColor: featureActive ? palette.accent : palette.border,
                        backgroundColor: featureActive ? palette.accent : palette.surface,
                        color: featureActive ? palette.accentFg : palette.text,
                        fontFamily: typography.mono,
                      }}
                    >
                      <Sliders className="h-3 w-3" aria-hidden="true" />
                      {template.controlLabel}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {data.stats.length > 0 && (
              <div className={`mt-12 grid grid-cols-2 gap-3 ${isMobile ? '' : 'sm:grid-cols-4'}`}>
                {data.stats.map((st) => (
                  <div
                    key={st.id}
                    className="rounded-lg border p-4"
                    style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                  >
                    <InlineText
                      as="p"
                      value={st.value}
                      onSave={
                        onUpdateData
                          ? (value) =>
                              onUpdateData({
                                ...data,
                                stats: data.stats.map((item) =>
                                  item.id === st.id ? { ...item, value } : item
                                ),
                              })
                          : undefined
                      }
                      className="text-2xl font-bold tabular-nums"
                      style={{ fontFamily: typography.display }}
                    />
                    <InlineText
                      as="p"
                      value={st.label}
                      onSave={
                        onUpdateData
                          ? (label) =>
                              onUpdateData({
                                ...data,
                                stats: data.stats.map((item) =>
                                  item.id === st.id ? { ...item, label } : item
                                ),
                              })
                          : undefined
                      }
                      className="mt-1 text-xs"
                      style={{ color: palette.muted }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* About */}
        {data.profile.bio && (
          <section className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
              <h3
                className="mb-3 text-xs font-bold uppercase tracking-widest"
                style={{ color: palette.muted, fontFamily: typography.mono }}
              >
                About
              </h3>
              <InlineText
                as="p"
                multiline
                value={data.profile.bio}
                onSave={onUpdateData ? (bio) => updateProfile({ bio }) : undefined}
                className="max-w-3xl text-base leading-relaxed"
              />
            </div>
          </section>
        )}

        {/* Clients & Press Proof */}
        {showProof && (
          <section id="tpl-proof" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-5xl space-y-8 px-5 py-12 sm:px-6">
              {clients.length > 0 && (
                <div>
                  <h3
                    className="mb-4 text-xs font-bold uppercase tracking-widest"
                    style={{ color: palette.muted, fontFamily: typography.mono }}
                  >
                    Selected clients &amp; collaborators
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
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" style={{ color: palette.accent }} />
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
                  <h3
                    className="mb-4 text-xs font-bold uppercase tracking-widest"
                    style={{ color: palette.muted, fontFamily: typography.mono }}
                  >
                    Press &amp; recognition
                  </h3>
                  <ul className={`grid grid-cols-1 gap-3 ${isMobile ? '' : 'md:grid-cols-2'}`}>
                    {press.map((item) => {
                      const safePressUrl = safeUrl(item.url);
                      return (
                        <li
                          key={item.id}
                          className="rounded-xl border p-4"
                          style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                        >
                          <p
                            className="text-[11px] font-semibold uppercase tracking-wider"
                            style={{ color: palette.muted, fontFamily: typography.mono }}
                          >
                            {item.outlet}
                            {item.year ? ` · ${item.year}` : ''}
                          </p>
                          <p className="mt-1.5 text-sm font-semibold leading-snug" style={{ fontFamily: typography.display }}>
                            {safePressUrl ? (
                              <a href={safePressUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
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

        {/* Projects */}
        {data.projects.length > 0 && (
          <section id="tpl-work" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-2xl font-bold" style={{ fontFamily: typography.display }}>
                  Selected Work
                </h3>
                {categories.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className="min-h-[36px] cursor-pointer rounded-md border px-3 py-1 text-xs font-semibold sm:min-h-[30px]"
                          style={{
                            borderColor: active ? palette.accent : palette.border,
                            backgroundColor: active ? palette.accent : palette.surface,
                            color: active ? palette.accentFg : palette.text,
                          }}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className={`grid grid-cols-1 gap-4 ${isMobile ? '' : 'md:grid-cols-2'}`}>
                {filteredProjects.map((project, idx) => (
                  <div
                    key={project.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border p-5 text-left transition-transform hover:-translate-y-0.5"
                    style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                  >
                    <div className="space-y-2">
                      {project.imageUrl && (
                        <div className="relative overflow-hidden rounded-lg border" style={{ borderColor: palette.border }}>
                          <img
                            src={project.imageUrl}
                            alt={project.imageAlt?.trim() || project.title || 'Project preview'}
                            loading="lazy"
                            decoding="async"
                            className="h-36 w-full object-cover"
                          />
                          {onUpdateData && (
                            <InlineImageTrigger
                              label="Change Cover"
                              onSelectImage={(imageUrl) =>
                                onUpdateData({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === project.id ? { ...p, imageUrl } : p
                                  ),
                                })
                              }
                              className="absolute right-2 top-2 backdrop-blur-sm"
                              style={{
                                borderColor: palette.border,
                                backgroundColor: `${palette.bg}CC`,
                                color: palette.text,
                              }}
                            />
                          )}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span style={{ color: palette.accent, fontFamily: typography.mono }}>
                          {String(idx + 1).padStart(2, '0')} ·{' '}
                          <InlineText
                            value={project.category || 'Project'}
                            onSave={
                              onUpdateData
                                ? (category) =>
                                    onUpdateData({
                                      ...data,
                                      projects: data.projects.map((p) =>
                                        p.id === project.id ? { ...p, category } : p
                                      ),
                                    })
                                : undefined
                            }
                          />
                        </span>
                        <div className="flex items-center gap-1.5">
                          {onUpdateData && !project.imageUrl && (
                            <InlineImageTrigger
                              label="Add Cover"
                              onSelectImage={(imageUrl) =>
                                onUpdateData({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === project.id ? { ...p, imageUrl } : p
                                  ),
                                })
                              }
                              style={{ borderColor: palette.border, color: palette.muted }}
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveProject(project)}
                            aria-label={`Open case study: ${project.title}`}
                            className="cursor-pointer rounded border px-2 py-0.5 text-[11px] font-semibold hover:opacity-85"
                            style={{ borderColor: palette.border, color: palette.accent }}
                          >
                            Case Study
                          </button>
                        </div>
                      </div>
                      <InlineText
                        as="h4"
                        value={project.title}
                        onSave={
                          onUpdateData
                            ? (title) =>
                                onUpdateData({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === project.id ? { ...p, title } : p
                                  ),
                                })
                            : undefined
                        }
                        className="text-lg font-bold"
                        style={{ fontFamily: typography.display }}
                      />
                      <InlineText
                        as="p"
                        multiline
                        value={project.summary}
                        onSave={
                          onUpdateData
                            ? (summary) =>
                                onUpdateData({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === project.id ? { ...p, summary } : p
                                  ),
                                })
                            : undefined
                        }
                        className="text-xs leading-relaxed"
                        style={{ color: palette.muted }}
                      />
                      {project.impact && (
                        <InlineText
                          as="p"
                          value={project.impact}
                          onSave={
                            onUpdateData
                              ? (impact) =>
                                  onUpdateData({
                                    ...data,
                                    projects: data.projects.map((p) =>
                                      p.id === project.id ? { ...p, impact } : p
                                    ),
                                  })
                              : undefined
                          }
                          className="text-xs font-semibold"
                          style={{ color: palette.accent }}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {project.tech
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .slice(0, 5)
                        .map((t) => (
                          <span
                            key={t}
                            className="rounded border px-2 py-0.5 text-[11px]"
                            style={{ borderColor: palette.border, color: palette.muted, fontFamily: typography.mono }}
                          >
                            {t}
                          </span>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Skills */}
        {data.skills.length > 0 && (
          <section id="tpl-skills" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
              <h3 className="mb-6 text-2xl font-bold" style={{ fontFamily: typography.display }}>
                Skills &amp; Stack
              </h3>
              <div className={`grid grid-cols-1 gap-4 ${isMobile ? '' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {data.skills.map((group) => (
                  <div
                    key={group.id}
                    className="rounded-xl border p-4"
                    style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                  >
                    <InlineText
                      as="p"
                      value={group.category}
                      onSave={
                        onUpdateData
                          ? (category) =>
                              onUpdateData({
                                ...data,
                                skills: data.skills.map((g) =>
                                  g.id === group.id ? { ...g, category } : g
                                ),
                              })
                          : undefined
                      }
                      className="mb-2.5 text-xs font-bold uppercase tracking-wider"
                      style={{ color: palette.accent, fontFamily: typography.mono }}
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {group.items
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((item) => (
                          <span
                            key={item}
                            className="rounded border px-2 py-1 text-xs"
                            style={{ borderColor: palette.border, color: palette.text }}
                          >
                            {item}
                          </span>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Experience, Education, Certifications */}
        {(data.experience.length > 0 || data.education.length > 0 || data.certifications.length > 0) && (
          <section id="tpl-experience" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-5xl space-y-8 px-5 py-12 sm:px-6">
              {data.experience.length > 0 && (
                <div>
                  <h3 className="mb-5 text-2xl font-bold" style={{ fontFamily: typography.display }}>
                    Experience
                  </h3>
                  <div className="space-y-3">
                    {data.experience.map((exp) => (
                      <div
                        key={exp.id}
                        className="rounded-xl border p-5"
                        style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <InlineText
                              as="h4"
                              value={exp.role}
                              onSave={
                                onUpdateData
                                  ? (role) =>
                                      onUpdateData({
                                        ...data,
                                        experience: data.experience.map((item) =>
                                          item.id === exp.id ? { ...item, role } : item
                                        ),
                                      })
                                  : undefined
                              }
                              className="text-base font-bold"
                            />
                            <InlineText
                              as="p"
                              value={exp.company}
                              onSave={
                                onUpdateData
                                  ? (company) =>
                                      onUpdateData({
                                        ...data,
                                        experience: data.experience.map((item) =>
                                          item.id === exp.id ? { ...item, company } : item
                                        ),
                                      })
                                  : undefined
                              }
                              className="text-xs font-semibold"
                              style={{ color: palette.accent }}
                            />
                          </div>
                          <InlineText
                            value={exp.period}
                            onSave={
                              onUpdateData
                                ? (period) =>
                                    onUpdateData({
                                      ...data,
                                      experience: data.experience.map((item) =>
                                        item.id === exp.id ? { ...item, period } : item
                                      ),
                                    })
                                : undefined
                            }
                            className="text-xs tabular-nums"
                            style={{ color: palette.muted, fontFamily: typography.mono }}
                          />
                        </div>
                        {exp.highlights && (
                          <ul className="mt-3 list-disc space-y-1 pl-4 text-xs leading-relaxed" style={{ color: palette.muted }}>
                            {exp.highlights
                              .split('\n')
                              .map((l) => l.trim())
                              .filter(Boolean)
                              .map((l, i) => (
                                <li key={i}>{l}</li>
                              ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(data.education.length > 0 || data.certifications.length > 0) && (
                <div className={`grid grid-cols-1 gap-4 ${isMobile ? '' : 'sm:grid-cols-2'}`}>
                  {data.education.map((edu) => (
                    <div
                      key={edu.id}
                      className="rounded-xl border p-4"
                      style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                    >
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: palette.accent }}>
                        <GraduationCap className="h-4 w-4" aria-hidden="true" />
                        Education
                      </p>
                      <InlineText
                        as="p"
                        value={edu.degree}
                        onSave={
                          onUpdateData
                            ? (degree) =>
                                onUpdateData({
                                  ...data,
                                  education: data.education.map((item) =>
                                    item.id === edu.id ? { ...item, degree } : item
                                  ),
                                })
                            : undefined
                        }
                        className="text-sm font-bold"
                      />
                      <InlineText
                        as="p"
                        value={edu.school}
                        onSave={
                          onUpdateData
                            ? (school) =>
                                onUpdateData({
                                  ...data,
                                  education: data.education.map((item) =>
                                    item.id === edu.id ? { ...item, school } : item
                                  ),
                                })
                            : undefined
                        }
                        className="text-xs"
                        style={{ color: palette.muted }}
                      />
                    </div>
                  ))}
                  {data.certifications.map((cert) => (
                    <div
                      key={cert.id}
                      className="rounded-xl border p-4"
                      style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                    >
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: palette.accent }}>
                        <Award className="h-4 w-4" aria-hidden="true" />
                        Certification
                      </p>
                      <InlineText
                        as="p"
                        value={cert.name}
                        onSave={
                          onUpdateData
                            ? (name) =>
                                onUpdateData({
                                  ...data,
                                  certifications: data.certifications.map((item) =>
                                    item.id === cert.id ? { ...item, name } : item
                                  ),
                                })
                            : undefined
                        }
                        className="text-sm font-bold"
                      />
                      <InlineText
                        as="p"
                        value={cert.issuer}
                        onSave={
                          onUpdateData
                            ? (issuer) =>
                                onUpdateData({
                                  ...data,
                                  certifications: data.certifications.map((item) =>
                                    item.id === cert.id ? { ...item, issuer } : item
                                  ),
                                })
                            : undefined
                        }
                        className="text-xs"
                        style={{ color: palette.muted }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Testimonials */}
        {data.testimonials.length > 0 && (
          <section className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6">
              <h3 className="mb-5 text-2xl font-bold" style={{ fontFamily: typography.display }}>
                Kind Words
              </h3>
              <div className={`grid grid-cols-1 gap-4 ${isMobile ? '' : 'md:grid-cols-2'}`}>
                {data.testimonials.map((t) => (
                  <blockquote
                    key={t.id}
                    className="rounded-xl border p-5"
                    style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                  >
                    <InlineText
                      as="p"
                      multiline
                      value={t.quote}
                      onSave={
                        onUpdateData
                          ? (quote) =>
                              onUpdateData({
                                ...data,
                                testimonials: data.testimonials.map((item) =>
                                  item.id === t.id ? { ...item, quote } : item
                                ),
                              })
                          : undefined
                      }
                      className="text-sm leading-relaxed"
                      style={{ color: palette.muted }}
                    />
                    <footer className="mt-3 text-xs font-semibold">
                      <InlineText
                        value={t.author}
                        onSave={
                          onUpdateData
                            ? (author) =>
                                onUpdateData({
                                  ...data,
                                  testimonials: data.testimonials.map((item) =>
                                    item.id === t.id ? { ...item, author } : item
                                  ),
                                })
                            : undefined
                        }
                      />
                      {t.role && (
                        <>
                          {' — '}
                          <InlineText
                            value={t.role}
                            onSave={
                              onUpdateData
                                ? (role) =>
                                    onUpdateData({
                                      ...data,
                                      testimonials: data.testimonials.map((item) =>
                                        item.id === t.id ? { ...item, role } : item
                                      ),
                                    })
                                : undefined
                            }
                            style={{ color: palette.muted }}
                          />
                        </>
                      )}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Contact Footer */}
        <footer id="tpl-contact" className="mx-auto max-w-5xl space-y-6 px-5 py-12 sm:px-6">
          <div className="reveal rounded-2xl border p-6 sm:p-8" style={{ borderColor: palette.border, backgroundColor: palette.surface }}>
            <div className={`grid grid-cols-1 gap-8 ${isMobile ? '' : 'md:grid-cols-12'}`}>
              <div className={`space-y-3 ${isMobile ? '' : 'md:col-span-5'}`}>
                <h3 className="text-2xl font-bold" style={{ fontFamily: typography.display }}>
                  Get in Touch
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
                  Send a message directly or reach out via email and social channels.
                </p>
                {data.profile.email && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold"
                      style={{ borderColor: palette.border }}
                    >
                      {copiedEmail ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedEmail ? 'Copied Email' : data.profile.email}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadVCard(data)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold hover:opacity-90"
                      style={{ borderColor: palette.border, color: palette.accent }}
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Save vCard
                    </button>
                  </div>
                )}
                {safeBookingUrl && (
                  <a
                    href={safeBookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold"
                    style={{ backgroundColor: palette.accent, color: palette.accentFg }}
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
                    placeholder="Your Name"
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{ borderColor: palette.border, backgroundColor: palette.bg }}
                  />
                  <input
                    required
                    type="email"
                    placeholder="Your Email"
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{ borderColor: palette.border, backgroundColor: palette.bg }}
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Tell me about your project or opportunity..."
                  value={formState.message}
                  onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                  className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                  style={{ borderColor: palette.border, backgroundColor: palette.bg }}
                />
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={formState.status === 'sending'}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                    style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {formState.status === 'sending' ? 'Sending...' : 'Send Message'}
                  </button>
                  {formState.status === 'sent' && (
                    <span className="text-xs font-medium" style={{ color: palette.accent }}>
                      {data.profile.contactFormEndpoint ? 'Message sent!' : 'Opened email draft.'}
                    </span>
                  )}
                </div>
              </form>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs" style={{ color: palette.muted }}>
            <p>© {new Date().getFullYear()} {displayName}</p>
            <div className="flex items-center gap-3">
              {safeGithub && (
                <a href={safeGithub} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
                  <Github className="h-4 w-4" />
                </a>
              )}
              {safeLinkedin && (
                <a href={safeLinkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile">
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
              {safeWebsite && (
                <a href={safeWebsite} target="_blank" rel="noopener noreferrer" aria-label="Personal website">
                  <Globe className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* Case Study Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setActiveProject(null)}
        >
          <div
            ref={projectDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tpl-project-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border p-6"
            style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.text }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: palette.accent }}>
                  {activeProject.category || 'Case Study'}
                </p>
                <h4 id="tpl-project-modal-title" className="mt-1 text-2xl font-bold" style={{ fontFamily: typography.display }}>
                  {activeProject.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close case study"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md border"
                style={{ borderColor: palette.border }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed" style={{ color: palette.muted }}>
              {activeProject.details || activeProject.summary}
            </p>
            {activeProject.impact && (
              <p className="mt-3 text-xs font-semibold" style={{ color: palette.accent }}>
                Impact: {activeProject.impact}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openCaseStudy(activeProject)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: palette.accent, color: palette.accentFg }}
              >
                Full case study <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {safeActiveLiveUrl && (
                <a
                  href={safeActiveLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: palette.border }}
                >
                  Visit Live <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {safeActiveRepoUrl && (
                <a
                  href={safeActiveRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: palette.border }}
                >
                  Source Code <Github className="h-3.5 w-3.5" aria-hidden="true" />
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
    </div>
  );
};
