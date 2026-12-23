import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  Github,
  Globe,
  Layers,
  Linkedin,
  MapPin,
  Play,
  Send,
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
import { getTemplateBySlug } from './registry';

const LazyR3FStage = React.lazy(() => import('./R3FStage'));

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
          className="flex h-full w-full items-center justify-center rounded-[2px] border p-6 text-center text-xs"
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
  const { lowPower } = useDeviceCapabilities();
  const effectiveReducedMotion = false;
  const scrollProgress = useLenisScrollTrigger(scrollContainerRef, template.slug, effectiveReducedMotion);

  const featureActive = false;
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
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [stageVisible, setStageVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (stageVisible || typeof IntersectionObserver === 'undefined') return;
    const node = stageContainerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStageVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [stageVisible]);
  const openPhotoPicker = () => {
    if (!onPhotoChange) return;
    photoInputRef.current?.click();
  };
  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onPhotoChange) return;
    if (!file.type.startsWith('image/')) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };
  useFocusTrap({
    open: Boolean(activeProject),
    containerRef: projectDialogRef,
    onClose: () => setActiveProject(null),
  });

  useEffect(() => {
    loadTemplateFont(template.typography.googleFontsQuery);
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
  const heroVariant: 'editorial' | 'technical' | 'gallery' =
    template.category === 'Kinetic Editorial 3D' || template.category === 'Minimalist Brutalist 3D'
      ? 'editorial'
      : template.category === 'GLSL Shaders & Particles' || template.category === 'Data & Network Topology'
        ? 'technical'
        : 'gallery';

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
        className="@container relative h-full w-full overflow-y-auto"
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
          className="sticky top-0 z-20 border-b"
          style={{ borderColor: palette.border, backgroundColor: palette.bg }}
        >
          <div className={`mx-auto flex max-w-[1440px] items-center justify-between gap-4 ${isMobile ? 'px-4 py-3' : 'px-5 py-3 @2xl:px-8 @4xl:px-12'}`}>
            <a href="#tpl-top" className="flex min-w-0 items-center text-sm">
              <InlineText
                value={displayName}
                onSave={onUpdateData ? (name) => updateProfile({ name }) : undefined}
                className="truncate text-base"
                style={{ fontFamily: typography.display }}
              />
            </a>

            <div className="flex shrink-0 items-center gap-5 text-[13px]">
              {!isMobile && (
                <div className="hidden items-center gap-x-5 @3xl:flex" style={{ color: palette.muted }}>
                  {data.projects.length > 0 && <a href="#tpl-work" className="underline-offset-4 hover:text-current hover:underline">Work</a>}
                  {data.experience.length > 0 && <a href="#tpl-experience" className="underline-offset-4 hover:text-current hover:underline">Experience</a>}
                  {data.skills.length > 0 && <a href="#tpl-skills" className="underline-offset-4 hover:text-current hover:underline">Skills</a>}
                  {showProof && <a href="#tpl-proof" className="underline-offset-4 hover:text-current hover:underline">Clients</a>}
                  <a href="#tpl-contact" className="underline-offset-4 hover:text-current hover:underline">Contact</a>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenSwitcher}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[2px] border bg-transparent px-2.5 py-1 text-[11px] transition-colors hover:opacity-70 sm:min-h-[32px]"
                style={{
                  borderColor: palette.border,
                  color: palette.text,
                  fontFamily: typography.mono,
                }}
                title="Switch 3D template (Ctrl+K)"
              >
                <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: palette.accent }} aria-hidden="true" />
                <span className={isMobile ? '' : 'hidden sm:inline'}>{template.name}</span>
                {!isMobile && <span className="sm:hidden">Templates</span>}
              </button>
            </div>
          </div>
        </nav>

        {/* Hero with Lazy-Loaded R3F 3D Scene (layout varies by category) */}
        <section id="tpl-top" className="border-b" style={{ borderColor: palette.border }}>
          <div className={`mx-auto max-w-[1440px] ${isMobile ? 'px-4 py-8' : 'px-5 py-8 @2xl:px-8 @2xl:py-10 @4xl:px-12 @4xl:py-12'}`}>
            {heroVariant === 'editorial' && (
              <div className="mb-8 border-b pb-8" style={{ borderColor: palette.border }}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: palette.muted, fontFamily: typography.mono }}>
                  <InlineText
                    value={displayRole}
                    onSave={onUpdateData ? (role) => updateProfile({ role }) : undefined}
                    style={{ color: palette.accent }}
                  />
                  {data.profile.availability && (
                    <InlineText
                      value={data.profile.availability}
                      onSave={onUpdateData ? (availability) => updateProfile({ availability }) : undefined}
                    />
                  )}
                </div>
                <InlineText
                  as="h2"
                  value={data.profile.headline || `Hi, I'm ${displayName}.`}
                  onSave={onUpdateData ? (headline) => updateProfile({ headline }) : undefined}
                  className={
                    isMobile
                      ? 'text-balance text-[2.35rem] leading-[1.03] tracking-[-0.025em]'
                      : 'max-w-[18ch] text-balance text-[2.6rem] leading-[1.01] tracking-[-0.025em] @2xl:text-[3.8rem] @4xl:text-[4.6rem]'
                  }
                  style={{ fontFamily: typography.display, fontWeight: 400 }}
                />
              </div>
            )}

            <div className={`grid grid-cols-1 items-start ${isMobile ? 'gap-6' : 'gap-8 @4xl:grid-cols-12 @4xl:items-center'}`}>
              <div className={isMobile ? '' : '@4xl:col-span-7 @4xl:pr-4'}>
                {heroVariant === 'technical' && (
                  <dl
                    className="mb-6 grid grid-cols-2 gap-x-4 gap-y-2 border-y py-3 text-[11px] @2xl:grid-cols-3"
                    style={{ borderColor: palette.border, fontFamily: typography.mono }}
                  >
                    <div>
                      <dt style={{ color: palette.muted }}>Role</dt>
                      <dd className="mt-0.5 leading-snug" style={{ color: palette.accent }}>
                        <InlineText
                          value={displayRole}
                          onSave={onUpdateData ? (role) => updateProfile({ role }) : undefined}
                        />
                      </dd>
                    </div>
                    {data.profile.location && (
                      <div>
                        <dt style={{ color: palette.muted }}>Location</dt>
                        <dd className="mt-0.5 leading-snug" style={{ color: palette.text }}>
                          <InlineText
                            value={data.profile.location}
                            onSave={onUpdateData ? (location) => updateProfile({ location }) : undefined}
                          />
                        </dd>
                      </div>
                    )}
                    {data.profile.availability && (
                      <div>
                        <dt style={{ color: palette.muted }}>Status</dt>
                        <dd className="mt-0.5 leading-snug" style={{ color: palette.text }}>
                          <InlineText
                            value={data.profile.availability}
                            onSave={onUpdateData ? (availability) => updateProfile({ availability }) : undefined}
                          />
                        </dd>
                      </div>
                    )}
                  </dl>
                )}

                {heroVariant === 'gallery' && (
                  <>
                    {data.profile.availability && (
                      <p className="mb-5 flex items-center gap-2 text-xs" style={{ color: palette.muted }}>
                        <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: palette.accent }} aria-hidden="true" />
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
                      className="mb-4 text-[13px]"
                      style={{ color: palette.accent, fontFamily: typography.mono }}
                    />
                  </>
                )}

                {heroVariant !== 'editorial' && (
                  <InlineText
                    as="h2"
                    value={data.profile.headline || `Hi, I'm ${displayName}.`}
                    onSave={onUpdateData ? (headline) => updateProfile({ headline }) : undefined}
                    className={
                      isMobile
                        ? 'text-balance text-[2.25rem] leading-[1.04] tracking-[-0.025em]'
                        : 'text-balance text-[2.5rem] leading-[1.03] tracking-[-0.025em] @2xl:text-[3.4rem] @4xl:text-[4.25rem]'
                    }
                    style={{ fontFamily: typography.display, fontWeight: 400 }}
                  />
                )}

                {data.profile.tagline && (
                  <InlineText
                    as="p"
                    multiline
                    value={data.profile.tagline}
                    onSave={onUpdateData ? (tagline) => updateProfile({ tagline }) : undefined}
                    className={
                      isMobile
                        ? 'mt-5 max-w-[40ch] text-sm leading-relaxed'
                        : 'mt-5 max-w-[48ch] text-base leading-relaxed sm:text-lg'
                    }
                    style={{ color: palette.muted }}
                  />
                )}

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
                  {data.projects.length > 0 && (
                    <a
                      href="#tpl-work"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] px-5 py-2.5 text-sm font-medium tracking-[-0.01em] transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
                      style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                    >
                      View work
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openPrintableResume(data)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 bg-transparent px-0 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                    style={{ color: palette.text }}
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    Save resume
                  </button>
                  {safeBookingUrl && (
                    <a
                      href={safeBookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: palette.text }}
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
                      style={{ color: palette.text }}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Watch reel
                    </button>
                  )}
                </div>

                {heroVariant !== 'technical' && data.profile.location && (
                  <p className="mt-8 flex items-center gap-1.5 text-xs" style={{ color: palette.muted, fontFamily: typography.mono }}>
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <InlineText
                      value={data.profile.location}
                      onSave={onUpdateData ? (location) => updateProfile({ location }) : undefined}
                    />
                  </p>
                )}
              </div>

              {/* Dedicated 3D R3F Stage + One-Click Photo Upload */}
              <div className={`mx-auto w-full max-w-[300px] space-y-2.5 sm:max-w-[350px] ${isMobile ? '' : '@4xl:col-span-5 @4xl:mx-0 @4xl:max-w-[400px] @4xl:justify-self-end'}`}>
                {onPhotoChange && (
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    aria-label={data.profile.avatarUrl ? 'Change portrait photo' : 'Add portrait photo'}
                    onChange={handlePhotoFileChange}
                  />
                )}
                <div
                  ref={stageContainerRef}
                  data-world-stage="true"
                  className={`group relative aspect-[4/5] w-full max-h-[430px] overflow-visible ${onPhotoChange ? 'cursor-pointer' : ''}`}
                  role={onPhotoChange ? 'button' : undefined}
                  tabIndex={onPhotoChange ? 0 : undefined}
                  aria-label={onPhotoChange ? (data.profile.avatarUrl ? 'Click to change portrait photo' : 'Click to add portrait photo') : undefined}
                  title={onPhotoChange ? (data.profile.avatarUrl ? 'Click to change photo' : 'Click to add photo') : undefined}
                  onClick={onPhotoChange ? openPhotoPicker : undefined}
                  onKeyDown={
                    onPhotoChange
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openPhotoPicker();
                          }
                        }
                      : undefined
                  }
                >
                  <SceneErrorBoundary
                    resetKey={template.slug}
                    accent={palette.accent}
                    surface={palette.surface}
                    border={palette.border}
                    muted={palette.muted}
                  >
                    {stageVisible ? (
                      <Suspense
                        fallback={
                          <div
                            className="flex h-full w-full items-center justify-center rounded-[2px] border text-xs"
                            style={{
                              borderColor: palette.border,
                              backgroundColor: palette.surface,
                              color: palette.muted,
                              fontFamily: typography.mono,
                            }}
                          >
                            Loading 3D stage…
                          </div>
                        }
                      >
                        <LazyR3FStage template={template} reducedMotion={effectiveReducedMotion} lowPower={lowPower}>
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
                        </LazyR3FStage>
                      </Suspense>
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center rounded-[2px] border text-xs"
                        style={{
                          borderColor: palette.border,
                          backgroundColor: palette.surface,
                          color: palette.muted,
                          fontFamily: typography.mono,
                        }}
                      >
                        {template.name}
                      </div>
                    )}
                  </SceneErrorBoundary>
                  {onPhotoChange && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11px] font-medium opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                      style={{
                        borderColor: palette.border,
                        backgroundColor: `${palette.bg}cc`,
                        color: palette.text,
                        fontFamily: typography.mono,
                      }}
                    >
                      <Camera className="h-3 w-3" style={{ color: palette.accent }} />
                      {data.profile.avatarUrl ? 'Change photo' : 'Click to add'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {data.stats.length > 0 && (
              <div className={`mt-12 grid grid-cols-2 gap-x-6 ${isMobile ? '' : 'sm:grid-cols-4'}`}>
                {data.stats.map((st) => (
                  <div
                    key={st.id}
                    className="border-t py-4 pr-2"
                    style={{ borderColor: palette.border }}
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
                      className="text-[2rem] leading-none tabular-nums"
                      style={{ fontFamily: typography.display, fontWeight: 400 }}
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
                      className="mt-2 text-xs"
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
            <div className={`mx-auto grid max-w-[1440px] grid-cols-1 gap-4 px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-14 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}>
              <h3
                className="text-sm md:col-span-3"
                style={{ color: palette.muted, fontFamily: typography.mono }}
              >
                About
              </h3>
              <InlineText
                as="p"
                multiline
                value={data.profile.bio}
                onSave={onUpdateData ? (bio) => updateProfile({ bio }) : undefined}
                className={`max-w-[62ch] text-lg leading-[1.7] sm:text-xl ${isMobile ? '' : 'md:col-span-9'}`}
              />
            </div>
          </section>
        )}

        {/* Clients & Press Proof */}
        {showProof && (
          <section id="tpl-proof" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-14">
              {clients.length > 0 && (
                <div className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}>
                  <div className={isMobile ? '' : 'md:col-span-3'}>
                    <h3 className="text-2xl leading-tight" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                      Clients &amp; collaborators
                    </h3>
                    <p className="mt-2 max-w-[26ch] text-xs leading-relaxed" style={{ color: palette.muted }}>
                      Teams and studios I have worked with.
                    </p>
                  </div>
                  <ul className={`grid grid-cols-1 gap-x-8 sm:grid-cols-2 ${isMobile ? '' : 'md:col-span-9'}`}>
                    {clients.map((client) => {
                      const safeClientUrl = safeUrl(client.url);
                      return (
                        <li
                          key={client.id}
                          className="border-t py-3.5 text-lg"
                          style={{ borderColor: palette.border, fontFamily: typography.display }}
                        >
                          {safeClientUrl ? (
                            <a
                              href={safeClientUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex w-full items-center justify-between gap-3 underline-offset-4 hover:underline"
                            >
                              {client.name}
                              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: palette.accent }} />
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
                  <div className="flex items-baseline justify-between gap-4 border-b pb-3" style={{ borderColor: palette.border }}>
                    <h3 className="text-2xl leading-tight" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                      Press &amp; recognition
                    </h3>
                    <span className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                      {press.length} {press.length === 1 ? 'mention' : 'mentions'}
                    </span>
                  </div>
                  <ul>
                    {press.map((item) => {
                      const safePressUrl = safeUrl(item.url);
                      return (
                        <li
                          key={item.id}
                          className={`grid grid-cols-1 gap-x-6 gap-y-1 border-b py-4 ${isMobile ? '' : 'sm:grid-cols-12'}`}
                          style={{ borderColor: palette.border }}
                        >
                          <p
                            className="text-xs sm:col-span-3"
                            style={{ color: palette.muted, fontFamily: typography.mono }}
                          >
                            {item.outlet}{item.year ? `, ${item.year}` : ''}
                          </p>
                          <p
                            className="text-base leading-snug sm:col-span-9"
                            style={{ fontFamily: typography.display }}
                          >
                            {safePressUrl ? (
                              <a
                                href={safePressUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-baseline gap-1.5 underline-offset-4 hover:underline"
                              >
                                {item.title}
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: palette.accent }} />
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
            <div className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-14">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                <h3 className="text-3xl leading-none sm:text-4xl" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                  Selected work
                </h3>
                {categories.length > 1 && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1" role="group" aria-label="Filter projects by category">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          aria-pressed={active}
                          className="min-h-[36px] cursor-pointer bg-transparent px-0 pb-1 text-xs transition-opacity hover:opacity-70 sm:min-h-[30px]"
                          style={{
                            borderBottom: `2px solid ${active ? palette.accent : 'transparent'}`,
                            color: active ? palette.text : palette.muted,
                          }}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className={`grid grid-cols-1 gap-x-8 gap-y-12 ${isMobile ? '' : 'md:grid-cols-2'}`}>
                {filteredProjects.map((project, idx) => {
                  const coverUrl = safeImageUrl(project.imageUrl);
                  return (
                    <article key={project.id} className="flex flex-col text-left">
                      <div
                        className="flex items-center justify-between gap-3 border-t pt-3 text-[11px]"
                        style={{ borderColor: palette.border, fontFamily: typography.mono }}
                      >
                        <span className="flex min-w-0 items-center gap-1.5" style={{ color: palette.accent }}>
                          <span className="tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                          <span aria-hidden="true" style={{ color: palette.border }}>/</span>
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
                        <div className="flex shrink-0 items-center gap-3">
                          {onUpdateData && !coverUrl && (
                            <InlineImageTrigger
                              label="Add cover"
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
                            className="min-h-[32px] cursor-pointer bg-transparent px-0 underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                            style={{ color: palette.accent }}
                          >
                            Case study
                          </button>
                        </div>
                      </div>

                      {coverUrl && (
                        onUpdateData ? (
                          <InlineImageTrigger
                            label={`Replace cover image for ${project.title || 'project'}`}
                            onSelectImage={(imageUrl) =>
                              onUpdateData({
                                ...data,
                                projects: data.projects.map((p) =>
                                  p.id === project.id ? { ...p, imageUrl } : p
                                ),
                              })
                            }
                            className="group relative mt-4 block overflow-hidden rounded-[2px] border"
                            style={{ borderColor: palette.border }}
                          >
                            <img
                              src={coverUrl}
                              alt={project.imageAlt?.trim() || project.title || 'Project preview'}
                              loading="lazy"
                              decoding="async"
                              className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                            />
                            <span
                              className="pointer-events-none absolute right-2 top-2 inline-flex min-h-[32px] items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11px] font-medium opacity-85 transition-opacity group-hover:opacity-100"
                              style={{
                                borderColor: palette.border,
                                backgroundColor: `${palette.bg}E6`,
                                color: palette.text,
                              }}
                              aria-hidden="true"
                            >
                              <Camera className="h-3 w-3" />
                              Change cover
                            </span>
                          </InlineImageTrigger>
                        ) : (
                          <div className="relative mt-4 overflow-hidden rounded-[2px] border" style={{ borderColor: palette.border }}>
                            <img
                              src={coverUrl}
                              alt={project.imageAlt?.trim() || project.title || 'Project preview'}
                              loading="lazy"
                              decoding="async"
                              className="aspect-[16/10] w-full object-cover"
                            />
                          </div>
                        )
                      )}

                      <div className={coverUrl ? 'mt-4' : 'mt-6'}>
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
                          className={isMobile ? 'text-[1.8rem] leading-[1.12]' : 'text-[2rem] leading-[1.12]'}
                          style={{ fontFamily: typography.display, fontWeight: 400 }}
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
                          className="mt-2.5 max-w-[52ch] text-sm leading-relaxed"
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
                            className="mt-3 text-sm leading-relaxed"
                            style={{ color: palette.accent }}
                          />
                        )}
                        {(project.tech.trim() || onUpdateData) && (
                          <div
                            className="mt-4 border-t pt-3 text-[11px] leading-relaxed"
                            style={{ borderColor: palette.border, color: palette.muted, fontFamily: typography.mono }}
                          >
                            <InlineText
                              value={project.tech}
                              placeholder="Add stack (e.g. React, TypeScript)"
                              onSave={
                                onUpdateData
                                  ? (tech) =>
                                      onUpdateData({
                                        ...data,
                                        projects: data.projects.map((p) =>
                                          p.id === project.id ? { ...p, tech } : p
                                        ),
                                      })
                                  : undefined
                              }
                            />
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Skills */}
        {data.skills.length > 0 && (
          <section id="tpl-skills" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-14">
              <div className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}>
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3 className="text-3xl leading-none sm:text-4xl" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                    Skills
                  </h3>
                  <p className="mt-2 max-w-[24ch] text-xs leading-relaxed" style={{ color: palette.muted }}>
                    Tools and practices I reach for most.
                  </p>
                </div>
                <div className={isMobile ? '' : 'md:col-span-9'}>
                  {data.skills.map((group) => (
                    <div
                      key={group.id}
                      className="grid grid-cols-1 gap-1.5 border-t py-4 first:border-t-0 first:pt-0 sm:grid-cols-12 sm:gap-4"
                      style={{ borderColor: palette.border }}
                    >
                      <div className="sm:col-span-4">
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
                          className="text-sm"
                          style={{ color: palette.accent, fontFamily: typography.mono }}
                        />
                      </div>
                      <div className="sm:col-span-8">
                        <InlineText
                          as="p"
                          multiline
                          value={group.items}
                          placeholder="Add skills, comma-separated"
                          onSave={
                            onUpdateData
                              ? (items) =>
                                  onUpdateData({
                                    ...data,
                                    skills: data.skills.map((g) =>
                                      g.id === group.id ? { ...g, items } : g
                                    ),
                                  })
                              : undefined
                          }
                          className="text-sm leading-relaxed"
                          style={{ color: palette.text }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Experience, Education, Certifications */}
        {(data.experience.length > 0 || data.education.length > 0 || data.certifications.length > 0) && (
          <section id="tpl-experience" className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-14">
              <div className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}>
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3 className="text-3xl leading-none sm:text-4xl" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                    Experience
                  </h3>
                  <p className="mt-2 max-w-[24ch] text-xs leading-relaxed" style={{ color: palette.muted }}>
                    Where I have worked and what I studied.
                  </p>
                </div>

                <div className={isMobile ? '' : 'md:col-span-9'}>
                  {data.experience.length > 0 && (
                    <div>
                      {data.experience.map((exp) => (
                        <div
                          key={exp.id}
                          className="border-t py-6 first:border-t-0 first:pt-0"
                          style={{ borderColor: palette.border }}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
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
                                className="text-xl leading-tight"
                                style={{ fontFamily: typography.display, fontWeight: 400 }}
                              />
                              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <InlineText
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
                                  style={{ color: palette.accent }}
                                />
                                {exp.location && (
                                  <>
                                    <span aria-hidden="true" style={{ color: palette.border }}>/</span>
                                    <InlineText
                                      value={exp.location}
                                      onSave={
                                        onUpdateData
                                          ? (location) =>
                                              onUpdateData({
                                                ...data,
                                                experience: data.experience.map((item) =>
                                                  item.id === exp.id ? { ...item, location } : item
                                                ),
                                              })
                                          : undefined
                                      }
                                      style={{ color: palette.muted }}
                                    />
                                  </>
                                )}
                              </p>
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
                              className="text-[11px] tabular-nums"
                              style={{ color: palette.muted, fontFamily: typography.mono }}
                            />
                          </div>
                          {exp.highlights && (
                            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed" style={{ color: palette.muted }}>
                              {exp.highlights
                                .split('\n')
                                .map((raw, rawIdx) => ({ text: raw.trim(), rawIdx }))
                                .filter((entry) => Boolean(entry.text))
                                .map((entry) => (
                                  <li key={entry.rawIdx} className="flex gap-2">
                                    <span className="mt-[0.55rem] h-px w-2.5 shrink-0" style={{ backgroundColor: palette.border }} aria-hidden="true" />
                                    <InlineText
                                      value={entry.text}
                                      onSave={
                                        onUpdateData
                                          ? (nextLine) => {
                                              const lines = exp.highlights.split('\n');
                                              lines[entry.rawIdx] = nextLine;
                                              onUpdateData({
                                                ...data,
                                                experience: data.experience.map((item) =>
                                                  item.id === exp.id
                                                    ? { ...item, highlights: lines.join('\n') }
                                                    : item
                                                ),
                                              });
                                            }
                                          : undefined
                                      }
                                    />
                                  </li>
                                ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {(data.education.length > 0 || data.certifications.length > 0) && (
                    <div
                      className={`grid grid-cols-1 gap-8 sm:grid-cols-2 ${data.experience.length > 0 ? 'mt-10 border-t pt-8' : ''}`}
                      style={{ borderColor: palette.border }}
                    >
                      {data.education.length > 0 && (
                        <div>
                          <p className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                            Education
                          </p>
                          <div className="mt-3 space-y-4">
                            {data.education.map((edu) => (
                              <div key={edu.id}>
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
                                  className="text-base leading-snug"
                                  style={{ fontFamily: typography.display, fontWeight: 400 }}
                                />
                                <p className="mt-1 text-xs" style={{ color: palette.muted }}>
                                  <InlineText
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
                                  />
                                  {edu.period && (
                                    <>
                                      {', '}
                                      <InlineText
                                        value={edu.period}
                                        onSave={
                                          onUpdateData
                                            ? (period) =>
                                                onUpdateData({
                                                  ...data,
                                                  education: data.education.map((item) =>
                                                    item.id === edu.id ? { ...item, period } : item
                                                  ),
                                                })
                                            : undefined
                                        }
                                      />
                                    </>
                                  )}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {data.certifications.length > 0 && (
                        <div>
                          <p className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                            Certifications
                          </p>
                          <div className="mt-3 space-y-4">
                            {data.certifications.map((cert) => (
                              <div key={cert.id}>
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
                                  className="text-base leading-snug"
                                  style={{ fontFamily: typography.display, fontWeight: 400 }}
                                />
                                <p className="mt-1 text-xs" style={{ color: palette.muted }}>
                                  <InlineText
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
                                  />
                                  {cert.year && (
                                    <>
                                      {', '}
                                      <InlineText
                                        value={cert.year}
                                        onSave={
                                          onUpdateData
                                            ? (year) =>
                                                onUpdateData({
                                                  ...data,
                                                  certifications: data.certifications.map((item) =>
                                                    item.id === cert.id ? { ...item, year } : item
                                                  ),
                                                })
                                            : undefined
                                        }
                                      />
                                    </>
                                  )}
                                </p>
                              </div>
                            ))}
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

        {/* Testimonials */}
        {data.testimonials.length > 0 && (
          <section className="reveal border-b" style={{ borderColor: palette.border }}>
            <div className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-14">
              <div className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}>
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3 className="text-3xl leading-none sm:text-4xl" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                    In their words
                  </h3>
                </div>
                <div className={`grid grid-cols-1 gap-x-8 gap-y-8 ${isMobile ? '' : 'md:col-span-9 sm:grid-cols-2'}`}>
                  {data.testimonials.map((t) => (
                    <blockquote
                      key={t.id}
                      className="border-t pt-4"
                      style={{ borderColor: palette.border }}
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
                        className="text-lg leading-[1.55]"
                        style={{ fontFamily: typography.display, fontWeight: 400, color: palette.text }}
                      />
                      <footer className="mt-4 text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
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
                          style={{ color: palette.text }}
                        />
                        {t.role && (
                          <>
                            {', '}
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
                            />
                          </>
                        )}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Writing & Notes */}
        {!(data.hiddenSections ?? []).includes('notes') && (data.notes ?? []).length > 0 && (
          <section id="tpl-notes" className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-16">
            <div className="reveal border-t pt-8 sm:pt-10" style={{ borderColor: palette.border }}>
              <div className={`grid grid-cols-1 gap-6 ${isMobile ? '' : 'md:grid-cols-12 md:gap-8'}`}>
                <div className={isMobile ? '' : 'md:col-span-3'}>
                  <h3 className="text-3xl leading-none sm:text-4xl" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                    Writing &amp; notes
                  </h3>
                </div>
                <div className={`divide-y ${isMobile ? '' : 'md:col-span-9'}`} style={{ borderColor: palette.border }}>
                  {(data.notes ?? []).map((note) => {
                    const href = safeUrl(note.url || '');
                    return (
                      <article key={note.id} className="py-5 first:pt-0" style={{ borderColor: palette.border }}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="inline-flex items-center gap-1.5 text-xl leading-snug" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                            {onUpdateData ? (
                              <>
                                <InlineText
                                  value={note.title}
                                  onSave={(title) =>
                                    onUpdateData({
                                      ...data,
                                      notes: (data.notes ?? []).map((item) =>
                                        item.id === note.id ? { ...item, title } : item
                                      ),
                                    })
                                  }
                                />
                                {href && (
                                  <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Open note: ${note.title}`}
                                    className="inline-flex items-center hover:opacity-75"
                                    style={{ color: palette.accent }}
                                  >
                                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  </a>
                                )}
                              </>
                            ) : href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 underline decoration-1 underline-offset-4 hover:opacity-75"
                                style={{ color: palette.text }}
                              >
                                {note.title}
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            ) : (
                              note.title
                            )}
                          </h4>
                          {(note.date || onUpdateData) && (
                            <InlineText
                              value={note.date || ''}
                              placeholder="Date"
                              onSave={
                                onUpdateData
                                  ? (date) =>
                                      onUpdateData({
                                        ...data,
                                        notes: (data.notes ?? []).map((item) =>
                                          item.id === note.id ? { ...item, date } : item
                                        ),
                                      })
                                  : undefined
                              }
                              className="text-[11px]"
                              style={{ color: palette.muted, fontFamily: typography.mono }}
                            />
                          )}
                        </div>
                        {(note.summary || onUpdateData) && (
                          <InlineText
                            as="p"
                            multiline
                            value={note.summary || ''}
                            placeholder="Add a short summary"
                            onSave={
                              onUpdateData
                                ? (summary) =>
                                    onUpdateData({
                                      ...data,
                                      notes: (data.notes ?? []).map((item) =>
                                        item.id === note.id ? { ...item, summary } : item
                                      ),
                                    })
                                : undefined
                            }
                            className="mt-2 max-w-[68ch] text-sm leading-relaxed"
                            style={{ color: palette.muted }}
                          />
                        )}
                        {((note.tags && note.tags.trim()) || onUpdateData) && (
                          <div className="mt-2 text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                            <InlineText
                              value={note.tags || ''}
                              placeholder="Add tags"
                              onSave={
                                onUpdateData
                                  ? (tags) =>
                                      onUpdateData({
                                        ...data,
                                        notes: (data.notes ?? []).map((item) =>
                                          item.id === note.id ? { ...item, tags } : item
                                        ),
                                      })
                                  : undefined
                              }
                            />
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Contact Footer */}
        <footer id="tpl-contact" className="mx-auto max-w-[1440px] px-5 py-12 @2xl:px-8 @4xl:px-12 sm:py-16">
          <div className="reveal border-t pt-8 sm:pt-10" style={{ borderColor: palette.border }}>
            <div className={`grid grid-cols-1 gap-10 ${isMobile ? '' : 'md:grid-cols-12 md:gap-12'}`}>
              <div className={isMobile ? '' : 'md:col-span-5'}>
                <h3 className="text-4xl leading-[1.02] sm:text-5xl" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                  Say hello.
                </h3>
                <p className="mt-4 max-w-[36ch] text-sm leading-relaxed" style={{ color: palette.muted }}>
                  Tell me what you are building and when you need it. I read every note that comes through.
                </p>

                {data.profile.email && (
                  <div className="mt-7">
                    <p className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                      Email
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="mt-1 inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-transparent px-0 text-left text-base underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: palette.text }}
                      title="Copy email address"
                    >
                      {data.profile.email}
                      {copiedEmail ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                    <span className="sr-only" role="status" aria-live="polite">
                      {copiedEmail ? 'Email address copied' : ''}
                    </span>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => downloadVCard(data)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 bg-transparent px-0 underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                    style={{ color: palette.muted }}
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Save contact
                  </button>
                  {safeBookingUrl && (
                    <a
                      href={safeBookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                      style={{ color: palette.accent }}
                    >
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      Book a call
                    </a>
                  )}
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className={`space-y-5 ${isMobile ? '' : 'md:col-span-7'}`}>
                <div className={`grid grid-cols-1 gap-5 ${isMobile ? '' : 'sm:grid-cols-2'}`}>
                  <label className="block">
                    <span className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                      Name
                    </span>
                    <input
                      required
                      placeholder="Your name"
                      value={formState.name}
                      onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                      className="mt-1.5 w-full rounded-none border-0 border-b bg-transparent px-0 py-2 text-sm placeholder:opacity-50"
                      style={{ borderColor: palette.border, color: palette.text }}
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                      Email
                    </span>
                    <input
                      required
                      type="email"
                      placeholder="you@example.com"
                      value={formState.email}
                      onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                      className="mt-1.5 w-full rounded-none border-0 border-b bg-transparent px-0 py-2 text-sm placeholder:opacity-50"
                      style={{ borderColor: palette.border, color: palette.text }}
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                    Message
                  </span>
                  <textarea
                    required
                    rows={4}
                    placeholder="A little about the project, the timeline, and what you need."
                    value={formState.message}
                    onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                    className="mt-1.5 w-full resize-y rounded-none border-0 border-b bg-transparent px-0 py-2 text-sm leading-relaxed placeholder:opacity-50"
                    style={{ borderColor: palette.border, color: palette.text }}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    disabled={formState.status === 'sending'}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[2px] px-4 py-2 text-sm font-medium disabled:opacity-60"
                    style={{ backgroundColor: palette.accent, color: palette.accentFg }}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {formState.status === 'sending' ? 'Sending...' : 'Send message'}
                  </button>
                  {formState.status === 'sent' && (
                    <span className="text-xs" role="status" aria-live="polite" style={{ color: palette.accent }}>
                      {data.profile.contactFormEndpoint ? 'Message sent.' : 'Email draft opened.'}
                    </span>
                  )}
                  {formState.status === 'error' && (
                    <span className="text-xs" role="alert" style={{ color: palette.accent }}>
                      Could not send. Try email instead.
                    </span>
                  )}
                </div>
              </form>
            </div>
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t pt-5 text-xs" style={{ borderColor: palette.border, color: palette.muted }}>
            <p>&copy; {new Date().getFullYear()} {displayName}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {safeGithub && (
                <a
                  href={safeGithub}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  GitHub
                </a>
              )}
              {safeLinkedin && (
                <a
                  href={safeLinkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  LinkedIn
                </a>
              )}
              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  Website
                </a>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* Case Study Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgb(0 0 0 / 0.6)' }}
          onClick={() => setActiveProject(null)}
        >
          <div
            ref={projectDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tpl-project-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[3px] border p-6 sm:p-8"
            style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.text }}
          >
            <div className="flex items-start justify-between gap-6 border-b pb-4" style={{ borderColor: palette.border }}>
              <div>
                <p className="text-[11px]" style={{ color: palette.accent, fontFamily: typography.mono }}>
                  {activeProject.category || 'Project'}
                </p>
                <h4 id="tpl-project-modal-title" className="mt-1.5 text-3xl leading-tight" style={{ fontFamily: typography.display, fontWeight: 400 }}>
                  {activeProject.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close case study"
                className="inline-flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[2px] border bg-transparent transition-opacity hover:opacity-60"
                style={{ borderColor: palette.border }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 py-5">
              <p className="text-base leading-relaxed" style={{ color: palette.muted }}>
                {activeProject.details || activeProject.summary}
              </p>
              {activeProject.impact && (
                <div className="border-l-2 pl-3" style={{ borderColor: palette.accent }}>
                  <p className="text-[11px]" style={{ color: palette.muted, fontFamily: typography.mono }}>
                    Result
                  </p>
                  <p className="mt-1 text-sm leading-relaxed" style={{ color: palette.text }}>
                    {activeProject.impact}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-5" style={{ borderColor: palette.border }}>
              <button
                type="button"
                onClick={() => openCaseStudy(activeProject)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[2px] px-4 py-2 text-sm font-medium"
                style={{ backgroundColor: palette.accent, color: palette.accentFg }}
              >
                Read the case study <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {safeActiveLiveUrl && (
                <a
                  href={safeActiveLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                  style={{ color: palette.text }}
                >
                  Visit live <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {safeActiveRepoUrl && (
                <a
                  href={safeActiveRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                  style={{ color: palette.text }}
                >
                  Source <Github className="h-3.5 w-3.5" aria-hidden="true" />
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
          title={`${displayName} showreel`}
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
