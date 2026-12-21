import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Github, X } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../types/portfolio';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { safeDemoEmbedUrl, safeImageUrl, safeUrl } from '../utils/sanitize';

export interface CaseStudyTheme {
  overlayBg: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentFg: string;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
}

interface CaseStudyViewProps {
  data: PortfolioData;
  project: ProjectItem;
  theme: CaseStudyTheme;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

function splitParagraphs(value: string | undefined): string[] {
  return (value || '')
    .trim()
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
}

function isHttpUrl(value: string | null): value is string {
  return Boolean(value && /^https?:\/\//i.test(value));
}

export const CaseStudyView: React.FC<CaseStudyViewProps> = ({
  data,
  project,
  theme,
  onClose,
  onSelectProject,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({ open: true, containerRef: dialogRef, onClose });

  const projects = data.projects;
  const currentIndex = projects.findIndex((item) => item.id === project.id);
  const hasPager = projects.length > 1 && currentIndex !== -1;
  const prevProject = hasPager ? projects[(currentIndex - 1 + projects.length) % projects.length] : null;
  const nextProject = hasPager ? projects[(currentIndex + 1) % projects.length] : null;

  const goPrev = useCallback(() => {
    if (prevProject) onSelectProject(prevProject);
  }, [prevProject, onSelectProject]);

  const goNext = useCallback(() => {
    if (nextProject) onSelectProject(nextProject);
  }, [nextProject, onSelectProject]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goPrev, goNext]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [project.id]);

  const liveUrl = safeUrl(project.liveUrl);
  const repoUrl = safeUrl(project.repoUrl);
  const coverUrl = safeImageUrl(project.imageUrl);
  const demoEmbedUrl = safeDemoEmbedUrl(project.demoEmbedUrl);
  const layoutStyle = project.layoutStyle || 'editorial-split';
  const rawVideo = safeUrl(project.videoUrl);
  const videoUrl = isHttpUrl(rawVideo) ? rawVideo : null;
  const videoPoster = safeImageUrl(project.videoPosterUrl);

  const metrics = useMemo(
    () => (project.metrics ?? []).filter((m) => m.label.trim() || m.value.trim()),
    [project.metrics]
  );
  const gallery = useMemo(
    () =>
      (project.gallery ?? [])
        .map((item) => ({ url: safeImageUrl(item.url), alt: item.alt.trim() || project.title }))
        .filter((item): item is { url: string; alt: string } => Boolean(item.url)),
    [project.gallery, project.title]
  );
  const tech = project.tech
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const blocks: { title: string; body: string }[] = [
    { title: 'The challenge', body: project.challenge || '' },
    { title: 'Process', body: project.process || '' },
    { title: 'Outcome', body: project.outcome || '' },
    { title: 'Technical notes', body: project.details || '' },
  ].filter((block) => block.body.trim().length > 0);

  const safeEmail = data.profile.email.trim();
  const roleLabel = project.role?.trim();

  return (
    <div
      ref={scrollRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain"
      style={{ backgroundColor: theme.overlayBg, color: theme.text, fontFamily: theme.bodyFont }}
    >
      <div
        className="sticky top-0 z-10 border-b"
        style={{ borderColor: theme.border, backgroundColor: theme.overlayBg }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-transparent px-0 text-xs underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
            style={{ color: theme.text }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to portfolio
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border bg-transparent transition-colors"
            style={{ borderColor: theme.border, color: theme.text }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={dialogRef}
        className={`mx-auto px-5 pb-24 pt-10 sm:px-8 sm:pt-14 ${
          layoutStyle === 'full-bleed-hero' ? 'max-w-5xl' : 'max-w-4xl'
        }`}
      >
        <p
          className="mb-4 text-xs"
          style={{ color: theme.accent, fontFamily: theme.monoFont }}
        >
          {project.category || 'Case study'}
          {roleLabel ? ` / ${roleLabel}` : ''}
        </p>
        <h2
          id="case-study-title"
          className="mb-5 max-w-[18ch] text-[2.6rem] leading-[1.02] sm:text-6xl"
          style={{ fontFamily: theme.displayFont, fontWeight: 400 }}
        >
          {project.title || 'Project'}
        </h2>
        {project.summary && (
          <p className="mb-7 max-w-[60ch] text-lg leading-[1.65]" style={{ color: theme.muted }}>
            {project.summary}
          </p>
        )}

        {(isHttpUrl(liveUrl) || isHttpUrl(repoUrl)) && (
          <div className="mb-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            {isHttpUrl(liveUrl) && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: theme.accent, color: theme.accentFg }}
              >
                Visit live site
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {isHttpUrl(repoUrl) && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
                style={{ color: theme.text }}
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                Source code
              </a>
            )}
          </div>
        )}

        {tech.length > 0 && (
          <p
            className="mb-8 border-t pt-4 text-[11px] leading-relaxed"
            style={{ borderColor: theme.border, color: theme.muted, fontFamily: theme.monoFont }}
          >
            {tech.join(', ')}
          </p>
        )}

        {coverUrl && (
          <img
            src={coverUrl}
            alt={project.imageAlt?.trim() || project.title || 'Project cover'}
            className={
              layoutStyle === 'full-bleed-hero'
                ? 'mb-10 aspect-[16/8] w-full rounded-none border-y object-cover'
                : layoutStyle === 'gallery-grid'
                  ? 'mb-10 aspect-[4/3] max-h-[420px] w-full rounded-[2px] border object-cover'
                  : 'mb-10 aspect-video w-full rounded-[2px] border object-cover'
            }
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
          />
        )}

        {demoEmbedUrl && (
          <section className="mb-10 border-t pt-6" style={{ borderColor: theme.border }}>
            <h3 className="mb-3 text-xl" style={{ fontFamily: theme.displayFont, fontWeight: 400 }}>
              Interactive demo
            </h3>
            <div
              className="relative aspect-video w-full overflow-hidden rounded-[2px] border"
              style={{ borderColor: theme.border, backgroundColor: theme.surface }}
            >
              <iframe
                src={demoEmbedUrl}
                title={`${project.title || 'Project'} live demo`}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin allow-presentation"
                referrerPolicy="no-referrer"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </section>
        )}

        {metrics.length > 0 && (
          <dl
            className="mb-12 grid gap-x-8 gap-y-6 border-t pt-5"
            style={{
              borderColor: theme.border,
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            }}
            aria-label="Outcomes"
          >
            {metrics.map((metric) => (
              <div key={metric.id}>
                <dd
                  className="text-[2rem] leading-none tabular-nums"
                  style={{ color: theme.accent, fontFamily: theme.displayFont }}
                >
                  {metric.value}
                </dd>
                <dt
                  className="mt-2 text-[11px]"
                  style={{ color: theme.muted, fontFamily: theme.monoFont }}
                >
                  {metric.label}
                </dt>
              </div>
            ))}
          </dl>
        )}

        <div>
          {blocks.map((block) => (
            <section
              key={block.title}
              className="grid grid-cols-1 gap-x-8 gap-y-3 border-t py-7 md:grid-cols-12"
              style={{ borderColor: theme.border }}
            >
              <h3
                className="text-2xl leading-tight md:col-span-4"
                style={{ fontFamily: theme.displayFont, fontWeight: 400 }}
              >
                {block.title}
              </h3>
              <div className="md:col-span-8">
                {splitParagraphs(block.body).map((paragraph, index) => (
                  <p
                    key={index}
                    className="mb-3 max-w-[62ch] whitespace-pre-line text-base leading-[1.7] last:mb-0"
                    style={{ color: theme.muted }}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {videoUrl && (
          <video
            controls
            muted
            loop
            playsInline
            preload="metadata"
            poster={videoPoster || undefined}
            className="mt-6 w-full rounded-[2px] border bg-black"
            style={{ borderColor: theme.border }}
          >
            <source src={videoUrl} type="video/mp4" />
            Your browser does not support embedded video.
          </video>
        )}

        {gallery.length > 0 && (
          <div
            className="mt-8 grid gap-3"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}
          >
            {gallery.map((item, index) => (
              <img
                key={`${item.url}-${index}`}
                src={item.url}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-[2px] border object-cover"
                style={{ borderColor: theme.border, backgroundColor: theme.surface }}
              />
            ))}
          </div>
        )}

        {hasPager && (
          <nav
            aria-label="More projects"
            className="mt-16 grid grid-cols-1 gap-6 border-t pt-6 sm:grid-cols-2"
            style={{ borderColor: theme.border }}
          >
            {prevProject && (
              <button
                type="button"
                onClick={goPrev}
                className="group flex cursor-pointer flex-col items-start gap-1.5 bg-transparent p-0 text-left"
              >
                <span
                  className="inline-flex items-center gap-1.5 text-[11px]"
                  style={{ color: theme.muted, fontFamily: theme.monoFont }}
                >
                  <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                  Previous project
                </span>
                <span
                  className="text-xl leading-tight underline-offset-4 group-hover:underline"
                  style={{ fontFamily: theme.displayFont }}
                >
                  {prevProject.title}
                </span>
              </button>
            )}
            {nextProject && (
              <button
                type="button"
                onClick={goNext}
                className="group flex cursor-pointer flex-col items-start gap-1.5 bg-transparent p-0 text-left sm:items-end"
              >
                <span
                  className="inline-flex items-center gap-1.5 text-[11px]"
                  style={{ color: theme.muted, fontFamily: theme.monoFont }}
                >
                  Next project
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
                <span
                  className="text-xl leading-tight underline-offset-4 group-hover:underline sm:text-right"
                  style={{ fontFamily: theme.displayFont }}
                >
                  {nextProject.title}
                </span>
              </button>
            )}
          </nav>
        )}

        {safeEmail && (
          <div
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6"
            style={{ borderColor: theme.border }}
          >
            <p className="text-sm" style={{ color: theme.muted }}>
              Have a similar problem in mind?
            </p>
            <a
              href={`mailto:${safeEmail}`}
              className="inline-flex min-h-[40px] items-center rounded-[2px] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.accent, color: theme.accentFg }}
            >
              Send an email
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
