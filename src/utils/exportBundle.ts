import type { PortfolioData } from '../types/portfolio';
import {
  assignProjectSlugs,
  build404Page,
  buildCaseStudyPage,
  buildManifest,
  buildMonogramSvg,
  buildRobots,
  buildServiceWorker,
  buildSitemap,
  slugify,
} from './exportSeo';
import { generateStandaloneHtml } from './exportHtml';
import { buildCustomFontExport, dataUrlToBytes } from './fonts';
import { renderOgPng } from './ogImage';
import { safeAccentColor, safeImageUrl, safeUrl } from './sanitize';
import { createZip, type ZipEntry } from './zip';

export interface SiteBundle {
  blob: Blob;
  files: ZipEntry[];
  slugs: Map<string, string>;
  filename: string;
  siteUrl: string;
}

export interface GenerateSiteBundleOptions {
  siteUrl?: string;
  includeWorldSnapshot?: boolean;
  worldSnapshotDataUrl?: string | null;
  includeLiveShaderHero?: boolean;
  templateSlug?: string;
}

function normalizeSite(raw: string | undefined | null): string {
  const value = (raw || '').trim();
  if (!value) return '';
  const safe = safeUrl(value);
  if (!safe || safe.startsWith('#') || safe.startsWith('mailto:')) return '';
  return safe.replace(/\/+$/, '');
}

export async function generateSiteBundle(data: PortfolioData, options: GenerateSiteBundleOptions = {}): Promise<SiteBundle> {
  const siteUrl = normalizeSite(options.siteUrl || data.seo?.canonicalUrl);
  const owner = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';
  const accent = safeAccentColor(data.accentColor, '#B33A1B');
  const slugs = assignProjectSlugs(data.projects);

  const validSnapshot = options.includeWorldSnapshot ? safeImageUrl(options.worldSnapshotDataUrl) : null;
  const snapshotBytes = validSnapshot && validSnapshot.startsWith('data:image/') ? dataUrlToBytes(validSnapshot) : null;

  const indexHtml = generateStandaloneHtml(data, {
    mode: 'bundle',
    siteUrl: siteUrl || undefined,
    slugs,
    includeWorldSnapshot: Boolean(snapshotBytes),
    worldSnapshotDataUrl: validSnapshot,
    includeLiveShaderHero: options.includeLiveShaderHero,
    templateSlug: options.templateSlug,
  });

  const files: ZipEntry[] = [{ name: 'index.html', data: indexHtml }];

  if (snapshotBytes) {
    files.push({ name: 'og/world.png', data: snapshotBytes });
  }

  const fontExport = buildCustomFontExport(data.customFonts, 'bundle');
  for (const fontFile of fontExport.files) {
    files.push({ name: fontFile.zipPath, data: fontFile.bytes });
  }

  data.projects.forEach((project, index) => {
    const slug = slugs.get(project.id) ?? slugify(project.title, 'project');
    const prevProject = data.projects.length > 1 ? data.projects[(index - 1 + data.projects.length) % data.projects.length] : null;
    const nextProject = data.projects.length > 1 ? data.projects[(index + 1) % data.projects.length] : null;
    const prev = prevProject
      ? { slug: slugs.get(prevProject.id) ?? slugify(prevProject.title, 'project'), title: prevProject.title }
      : undefined;
    const next = nextProject
      ? { slug: slugs.get(nextProject.id) ?? slugify(nextProject.title, 'project'), title: nextProject.title }
      : undefined;
    files.push({
      name: `projects/${slug}.html`,
      data: buildCaseStudyPage(data, project, { siteUrl: siteUrl || undefined, slug, prev, next }),
    });
  });

  files.push({ name: '404.html', data: build404Page(data, siteUrl || undefined) });
  files.push({ name: 'robots.txt', data: buildRobots(siteUrl || undefined) });
  if (siteUrl) files.push({ name: 'sitemap.xml', data: buildSitemap(data, siteUrl) });
  files.push({ name: 'manifest.webmanifest', data: buildManifest(data) });
  files.push({ name: 'icon.svg', data: buildMonogramSvg(owner, accent) });
  files.push({ name: 'sw.js', data: buildServiceWorker(String(Date.now())) });

  const homeOg = await renderOgPng(data, {
    title: (data.seo?.title || '').trim() || `${owner} · ${role}`,
    subtitle: data.profile.tagline.trim() || data.profile.headline.trim(),
    accent,
    theme: data.theme,
  });
  if (homeOg) files.push({ name: 'og/og.png', data: homeOg });

  for (const project of data.projects) {
    const slug = slugs.get(project.id) ?? slugify(project.title, 'project');
    const png = await renderOgPng(data, {
      title: project.title.trim() || 'Project',
      subtitle: project.summary.trim(),
      accent,
      theme: data.theme,
    });
    if (png) files.push({ name: `og/${slug}.png`, data: png });
  }

  const zip = createZip(files);
  const blob = new Blob([zip as BlobPart], { type: 'application/zip' });
  return {
    blob,
    files,
    slugs,
    filename: `${slugify(owner, 'portfolio')}-site.zip`,
    siteUrl,
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
