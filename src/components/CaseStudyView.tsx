import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Github, X } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../types/portfolio';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { safeImageUrl, safeUrl } from '../utils/sanitize';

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
  const rawVideo = safeUrl(project.videoUrl);
  const videoUrl = rawVideo && /^https?:\/\//i.test(rawVideo) ? rawVideo : null;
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
        className="sticky top-0 z-10 border-b backdrop-blur-md"
        style={{ borderColor: theme.border, backgroundColor: `${theme.overlayBg}EE` }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to portfolio
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={dialogRef} className="mx-auto max-w-4xl px-5 pb-24 pt-10 sm:px-8">
        <p
          className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: theme.accent, fontFamily: theme.monoFont }}
        >
          {project.category || 'Selected Work'}
        </p>
        <h2
          id="case-study-title"
          className="mb-4 max-w-[18ch] text-4xl font-bold leading-[1.04] tracking-[-0.02em] sm:text-6xl"
          style={{ fontFamily: theme.displayFont }}
        >
          {project.title || 'Project'}
        </h2>
        {project.summary && (
          <p className="mb-6 max-w-[62ch] text-base leading-relaxed sm:text-lg" style={{ color: theme.muted }}>
            {project.summary}
          </p>
        )}

        {(liveUrl || repoUrl) && (
          <div className="mb-5 flex flex-wrap gap-2.5">
            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ backgroundColor: theme.accent, color: theme.accentFg }}
              >
                Live demo
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-4 py-2.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ borderColor: theme.border, backgroundColor: theme.surface }}
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                Source code
              </a>
            )}
          </div>
        )}

        {(project.role?.trim() || tech.length > 0) && (
          <div className="mb-8 flex flex-wrap gap-2">
            {project.role?.trim() && (
              <span
                className="rounded-md border px-2.5 py-1 text-[11px] font-medium"
                style={{ borderColor: theme.border, backgroundColor: theme.surface, color: theme.muted, fontFamily: theme.monoFont }}
              >
                Role: {project.role.trim()}
              </span>
            )}
            {tech.map((item) => (
              <span
                key={item}
                className="rounded-md border px-2.5 py-1 text-[11px] font-medium"
                style={{ borderColor: theme.border, backgroundColor: theme.surface, color: theme.muted, fontFamily: theme.monoFont }}
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {coverUrl && (
          <img
            src={coverUrl}
            alt={project.imageAlt?.trim() || project.title || 'Project cover'}
            className="mb-9 aspect-video w-full rounded-2xl border object-cover"
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
          />
        )}

        {metrics.length > 0 && (
          <div
            className="mb-10 grid gap-3"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}
            aria-label="Outcomes"
          >
            {metrics.map((metric) => (
              <div
                key={metric.id}
                className="rounded-xl border p-4"
                style={{ borderColor: theme.border, backgroundColor: theme.surface }}
              >
                <div
                  className="text-2xl font-bold leading-tight tabular-nums"
                  style={{ color: theme.accent, fontFamily: theme.monoFont }}
                >
                  {metric.value}
                </div>
                <div className="mt-1 text-[11px]" style={{ color: theme.muted }}>
                  {metric.label}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-9">
          {blocks.map((block) => (
            <section key={block.title}>
              <h3 className="mb-3 text-2xl font-bold leading-tight" style={{ fontFamily: theme.displayFont }}>
                {block.title}
              </h3>
              {splitParagraphs(block.body).map((paragraph, index) => (
                <p
                  key={index}
                  className="mb-3 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed"
                  style={{ color: theme.muted }}
                >
                  {paragraph}
                </p>
              ))}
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
            className="mt-10 w-full rounded-2xl border bg-black"
            style={{ borderColor: theme.border }}
          >
            <source src={videoUrl} type="video/mp4" />
            Your browser does not support embedded video.
          </video>
        )}

        {gallery.length > 0 && (
          <div
            className="mt-10 grid gap-3"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}
          >
            {gallery.map((item, index) => (
              <img
                key={`${item.url}-${index}`}
                src={item.url}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-xl border object-cover"
                style={{ borderColor: theme.border, backgroundColor: theme.surface }}
              />
            ))}
          </div>
        )}

        {hasPager && (
          <nav aria-label="More projects" className="mt-14 grid grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-2" style={{ borderColor: theme.border }}>
            {prevProject && (
              <button
                type="button"
                onClick={goPrev}
                className="group flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ borderColor: theme.border, backgroundColor: theme.surface }}
              >
                <span
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: theme.muted, fontFamily: theme.monoFont }}
                >
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  Previous
                </span>
                <span className="text-sm font-semibold" style={{ fontFamily: theme.displayFont }}>
                  {prevProject.title}
                </span>
              </button>
            )}
            {nextProject && (
              <button
                type="button"
                onClick={goNext}
                className="group flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:col-start-2"
                style={{ borderColor: theme.border, backgroundColor: theme.surface }}
              >
                <span
                  className="inline-flex items-center justify-end gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: theme.muted, fontFamily: theme.monoFont }}
                >
                  Next
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold" style={{ fontFamily: theme.displayFont }}>
                  {nextProject.title}
                </span>
              </button>
            )}
          </nav>
        )}

        {(safeEmail || safeUrl(data.profile.bookingUrl)) && (
          <div className="mt-12 flex flex-wrap items-center gap-3 border-t pt-8" style={{ borderColor: theme.border }}>
            <p className="text-sm" style={{ color: theme.muted }}>
              Interested in similar work?
            </p>
            {safeEmail && (
              <a
                href={`mailto:${safeEmail}`}
                className="inline-flex min-h-[40px] items-center rounded-lg px-4 py-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ backgroundColor: theme.accent, color: theme.accentFg }}
              >
                Start a conversation
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
