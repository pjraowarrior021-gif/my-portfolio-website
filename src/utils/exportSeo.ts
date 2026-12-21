import type { PortfolioData, ProjectItem } from '../types/portfolio';
import { getContrastForeground } from './color';
import { buildSvgFaviconDataUrl } from './image';
import { escapeHtml, safeAccentColor, safeDemoEmbedUrl, safeImageUrl, safeTransitionName, safeUrl } from './sanitize';
import { THEME_TOKENS } from './themeTokens';

const esc = escapeHtml;

export function slugify(input: string, fallback = 'project'): string {
  const base = (input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return base || fallback;
}

export function projectSlug(project: ProjectItem): string {
  return slugify(project.slug || project.title || '', project.id ? slugify(project.id, 'project') : 'project');
}

export function assignProjectSlugs(projects: ProjectItem[]): Map<string, string> {
  const used = new Set<string>();
  const map = new Map<string, string>();
  for (const project of projects) {
    const base = projectSlug(project);
    let candidate = base;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${base}-${n}`;
      n += 1;
    }
    used.add(candidate);
    map.set(project.id, candidate);
  }
  return map;
}

function normalizeSiteUrl(raw: string | undefined | null): string {
  const safe = safeUrl(raw);
  if (!safe || safe.startsWith('#') || safe.startsWith('mailto:')) return '';
  return safe.replace(/\/+$/, '');
}

function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function buildJsonLd(data: PortfolioData, siteUrl?: string): string {
  const base = normalizeSiteUrl(siteUrl || data.seo?.canonicalUrl);
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim();
  const personId = base ? `${base}/#person` : '#person';
  const sameAs = [
    safeUrl(data.socials.github),
    safeUrl(data.socials.linkedin),
    safeUrl(data.socials.twitter),
    safeUrl(data.socials.dribbble),
    safeUrl(data.socials.website),
  ].filter((v): v is string => Boolean(v && !v.startsWith('#')));

  const knowsAbout = data.skills
    .flatMap((group) => group.items.split(','))
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);

  const person: Record<string, unknown> = {
    '@type': 'Person',
    '@id': personId,
    name,
    jobTitle: role || undefined,
    description: (data.seo?.description || data.profile.headline || data.profile.tagline || '').trim() || undefined,
    url: base || undefined,
    image: safeImageUrl(data.profile.avatarUrl) || undefined,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    knowsAbout: knowsAbout.length > 0 ? knowsAbout : undefined,
  };

  const graph: Record<string, unknown>[] = [person];

  for (const project of data.projects) {
    const slug = projectSlug(project);
    const safeLive = safeUrl(project.liveUrl);
    const workUrl = base ? `${base}/projects/${slug}.html` : safeLive || undefined;
    graph.push({
      '@type': 'CreativeWork',
      name: project.title.trim() || 'Project',
      description: project.summary.trim() || undefined,
      url: workUrl,
      image: safeImageUrl(project.imageUrl) || undefined,
      keywords: project.tech.split(',').map((t) => t.trim()).filter(Boolean).join(', ') || undefined,
      creator: { '@id': personId },
    });
  }

  return jsonForScript({ '@context': 'https://schema.org', '@graph': graph });
}

export function buildSitemap(data: PortfolioData, siteUrl?: string): string {
  const base = normalizeSiteUrl(siteUrl || data.seo?.canonicalUrl);
  if (!base) return '';
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    `  <url><loc>${esc(`${base}/`)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    ...data.projects.map((project) => {
      const slug = projectSlug(project);
      return `  <url><loc>${esc(`${base}/projects/${slug}.html`)}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`;
    }),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function buildRobots(siteUrl?: string): string {
  const base = normalizeSiteUrl(siteUrl);
  const lines = ['User-agent: *', 'Allow: /'];
  if (base) lines.push('', `Sitemap: ${base}/sitemap.xml`);
  return `${lines.join('\n')}\n`;
}

export function buildMonogramSvg(name: string, accentColor: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length === 0
      ? 'FS'
      : parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  const accent = safeAccentColor(accentColor, '#B33A1B');
  const fg = getContrastForeground(accent);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="28" fill="${accent}"/><rect x="22" y="22" width="468" height="468" fill="none" stroke="${fg}" stroke-opacity="0.32" stroke-width="2"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="Georgia, 'Times New Roman', serif" font-size="230" font-weight="400">${esc(initials)}</text></svg>`;
}

export function buildManifest(data: PortfolioData): string {
  const name = data.profile.name.trim() || 'Portfolio';
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.swiss;
  const accent = safeAccentColor(data.accentColor, '#B33A1B');
  return JSON.stringify(
    {
      name: `${name} · ${data.profile.role.trim() || 'Portfolio'}`,
      short_name: name,
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: tokens.bg,
      theme_color: accent,
      icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
    },
    null,
    2
  );
}

export function buildServiceWorker(version: string): string {
  return `const CACHE = 'folioforge-${version}';
const CORE = ['./', './index.html', './404.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
`;
}

function pageHead(opts: {
  title: string;
  description: string;
  canonical?: string;
  image?: string;
  favicon: string;
  jsonLd?: string;
}): string {
  return `<meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="${opts.favicon}" />
  <title>${esc(opts.title)}</title>
  <meta name="description" content="${esc(opts.description)}" />
  ${opts.canonical ? `<link rel="canonical" href="${esc(opts.canonical)}" />` : ''}
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${esc(opts.title)}" />
  <meta property="og:description" content="${esc(opts.description)}" />
  ${opts.image ? `<meta property="og:image" content="${esc(opts.image)}" />` : ''}
  <meta name="twitter:card" content="${opts.image ? 'summary_large_image' : 'summary'}" />
  <meta name="twitter:title" content="${esc(opts.title)}" />
  <meta name="twitter:description" content="${esc(opts.description)}" />
  ${opts.jsonLd ? `<script type="application/ld+json">${opts.jsonLd}</script>` : ''}`;
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function sharedTokens(data: PortfolioData): {
  accent: string;
  accentFg: string;
  bg: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  isMono: boolean;
} {
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.swiss;
  const accent = safeAccentColor(data.accentColor, '#B33A1B');
  return {
    accent,
    accentFg: getContrastForeground(accent),
    bg: tokens.bg,
    surface: tokens.surface,
    border: tokens.border,
    text: tokens.text,
    muted: tokens.muted,
    isMono: tokens.isMono,
  };
}

const SEO_FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

export function build404Page(data: PortfolioData, siteUrl?: string): string {
  const t = sharedTokens(data);
  const name = data.profile.name.trim() || 'Portfolio';
  const base = normalizeSiteUrl(siteUrl);
  return `<!doctype html>
<html lang="en">
<head>
  ${pageHead({
    title: `Page not found · ${name}`,
    description: 'The page you requested does not exist.',
    canonical: base ? `${base}/404.html` : undefined,
    favicon: buildSvgFaviconDataUrl(name, t.accent),
  })}
  <meta name="robots" content="noindex" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${SEO_FONT_LINK}" />
  <style>
    :root {
      --accent: ${t.accent}; --accent-fg: ${t.accentFg}; --bg: ${t.bg}; --surface: ${t.surface};
      --border: ${t.border}; --text: ${t.text}; --muted: ${t.muted};
      --sans: 'Instrument Sans', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      --display: ${t.isMono ? "'JetBrains Mono', ui-monospace, monospace" : "'Instrument Serif', Georgia, 'Times New Roman', serif"};
      --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--bg); color: var(--text); font-family: var(--sans); line-height: 1.6; padding: 1.5rem; -webkit-font-smoothing: antialiased; }
    .card { width: 100%; max-width: 480px; padding: 2rem; border: 1px solid var(--border); border-radius: 3px; background: var(--surface); }
    .code { margin: 0 0 1rem; font-family: var(--mono); font-size: 12px; color: var(--accent); }
    h1 { margin: 0 0 0.75rem; font-family: var(--display); font-weight: 400; font-size: clamp(2rem, 6vw, 2.6rem); line-height: 1.05; letter-spacing: -0.01em; text-wrap: balance; }
    .lede { margin: 0 0 1.75rem; max-width: 36ch; font-size: 0.9375rem; line-height: 1.65; color: var(--muted); }
    a { display: inline-flex; align-items: center; min-height: 44px; padding: 0.55rem 1rem; border-radius: 2px; background: var(--accent); color: var(--accent-fg); font-size: 0.875rem; font-weight: 500; line-height: 1; text-decoration: none; transition: opacity 0.15s ease; }
    a:hover { opacity: 0.9; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  </style>
</head>
<body>
  <main class="card">
    <p class="code">404</p>
    <h1>This page is not here.</h1>
    <p class="lede">The address may have changed, or the page was never published. Head back to the portfolio to keep reading.</p>
    <a href="./index.html">Back to portfolio</a>
  </main>
</body>
</html>
`;
}

export interface CaseStudyPageOptions {
  siteUrl?: string;
  slug: string;
  prev?: { slug: string; title: string };
  next?: { slug: string; title: string };
}

export function buildCaseStudyPage(data: PortfolioData, project: ProjectItem, opts: CaseStudyPageOptions): string {
  const t = sharedTokens(data);
  const siteBase = normalizeSiteUrl(opts.siteUrl || data.seo?.canonicalUrl);
  const owner = data.profile.name.trim() || 'Your Name';
  const ownerRole = data.profile.role.trim();
  const initials = initialsFor(owner);
  const title = `${project.title.trim() || 'Project'} · ${owner}`;
  const description = (project.summary || project.details || '').trim().slice(0, 180);
  const canonical = siteBase ? `${siteBase}/projects/${opts.slug}.html` : undefined;
  const ogImage = siteBase ? `${siteBase}/og/${opts.slug}.png` : undefined;
  const avatar = safeImageUrl(project.imageUrl);
  const poster = safeImageUrl(project.videoPosterUrl) || avatar;
  const video = safeUrl(project.videoUrl);
  const videoOk = video && (video.startsWith('http://') || video.startsWith('https://')) ? video : '';
  const live = safeUrl(project.liveUrl);
  const repo = safeUrl(project.repoUrl);
  const metrics = (project.metrics ?? []).filter((m) => m.label.trim() || m.value.trim());
  const gallery = (project.gallery ?? [])
    .map((item) => ({ url: safeImageUrl(item.url), alt: item.alt.trim() || project.title }))
    .filter((item): item is { url: string; alt: string } => Boolean(item.url));
  const tech = project.tech.split(',').map((item) => item.trim()).filter(Boolean);
  const favicon = buildSvgFaviconDataUrl(owner, t.accent);
  const eyebrow = [project.category.trim() || 'Case study', (project.role || '').trim()].filter(Boolean).join(' / ');

  const arrowLeft =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>';
  const arrowRight =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
  const arrowUpRight =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';

  const jsonLd = jsonForScript({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title.trim() || 'Project',
    description: project.summary.trim() || undefined,
    url: canonical,
    image: avatar || undefined,
    keywords: tech.join(', ') || undefined,
    author: { '@type': 'Person', name: owner },
  });

  const paragraphs = (value: string | undefined, heading: string) => {
    const text = (value || '').trim();
    if (!text) return '';
    const body = text
      .split(/\n{2,}/)
      .map((chunk) => `<p>${esc(chunk).replace(/\n/g, '<br />')}</p>`)
      .join('');
    return `<section class="block"><h2>${esc(heading)}</h2><div class="block-body">${body}</div></section>`;
  };

  const metricsHtml =
    metrics.length > 0
      ? `<section class="metrics" aria-label="Outcomes">${metrics
          .map(
            (m) =>
              `<div class="metric"><p class="metric-value">${esc(m.value)}</p><p class="metric-label">${esc(m.label)}</p></div>`
          )
          .join('')}</section>`
      : '';

  const layoutStyle = project.layoutStyle || 'editorial-split';
  const vtSlug = safeTransitionName(opts.slug);
  const embedUrl = safeDemoEmbedUrl(project.demoEmbedUrl);
  const embedHtml = embedUrl
    ? `<section class="block"><h2>Interactive demo</h2><div class="block-body"><div class="demo-embed"><iframe src="${esc(embedUrl)}" title="${esc(project.title || 'Project')} live demo" loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation" referrerpolicy="no-referrer" allowfullscreen></iframe></div></div></section>`
    : '';

  const mediaHtml = videoOk
    ? `<section class="block"><h2>Walkthrough</h2><div class="block-body"><video class="video" controls muted loop playsinline preload="metadata"${poster ? ` poster="${esc(poster)}"` : ''}><source src="${esc(videoOk)}" type="video/mp4" />Your browser does not support embedded video.</video></div></section>`
    : '';

  const galleryHtml =
    gallery.length > 0
      ? `<section class="gallery-section"><h2>Gallery</h2><div class="gallery">${gallery
          .map(
            (item) =>
              `<figure><img src="${esc(item.url)}" alt="${esc(item.alt)}" loading="lazy" decoding="async" /></figure>`
          )
          .join('')}</div></section>`
      : '';

  const linksHtml =
    live || repo
      ? `<div class="links">${live ? `<a class="btn primary" href="${esc(live)}" target="_blank" rel="noopener noreferrer" data-track="live-demo">Visit live site${arrowUpRight}</a>` : ''}${repo ? `<a class="link-action" href="${esc(repo)}" target="_blank" rel="noopener noreferrer" data-track="source-code">Source code</a>` : ''}</div>`
      : '';

  const nextPrevHtml =
    opts.prev || opts.next
      ? `<nav class="pager" aria-label="More projects">${
          opts.prev
            ? `<a href="./${esc(opts.prev.slug)}.html"><span class="pager-label">${arrowLeft}Previous project</span><strong>${esc(opts.prev.title)}</strong></a>`
            : '<span></span>'
        }${
          opts.next
            ? `<a class="right" href="./${esc(opts.next.slug)}.html"><span class="pager-label">Next project${arrowRight}</span><strong>${esc(opts.next.title)}</strong></a>`
            : '<span></span>'
        }</nav>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
  ${pageHead({ title, description, canonical, image: ogImage, favicon, jsonLd })}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${SEO_FONT_LINK}" />
  <style>
    :root {
      --accent: ${t.accent}; --accent-fg: ${t.accentFg}; --bg: ${t.bg}; --surface: ${t.surface};
      --border: ${t.border}; --text: ${t.text}; --muted: ${t.muted};
      --display: ${t.isMono ? "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" : "'Instrument Serif', Georgia, 'Times New Roman', serif"};
      --sans: 'Instrument Sans', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
    body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--sans); line-height: 1.65; -webkit-font-smoothing: antialiased; overflow-x: clip; }
    img, svg, video { display: block; max-width: 100%; }
    a { color: inherit; text-decoration: none; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .skip-link { position: absolute; left: -9999px; top: 0; z-index: 100; padding: 0.65rem 1rem; background: var(--accent); color: var(--accent-fg); font-size: 0.8125rem; font-weight: 600; }
    .skip-link:focus { left: 0; }
    .wrap { width: 100%; max-width: 896px; margin: 0 auto; padding: 0 1.25rem; }
    @media (min-width: 640px) { .wrap { padding: 0 2rem; } }
    header.site { position: sticky; top: 0; z-index: 20; border-bottom: 1px solid var(--border); background: var(--bg); }
    .site-inner { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding-top: 0.8rem; padding-bottom: 0.8rem; }
    .brand { display: inline-flex; align-items: center; gap: 0.6rem; min-width: 0; }
    .brand-mark { flex: none; color: var(--accent); font-family: var(--display); font-size: 1.05rem; line-height: 1; }
    .brand-rule { flex: none; width: 1px; height: 0.8rem; background: var(--border); }
    .brand-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--display); font-size: 0.98rem; line-height: 1; }
    .back { display: inline-flex; align-items: center; gap: 0.4rem; flex: none; min-height: 36px; font-family: var(--mono); font-size: 11px; color: var(--text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; transition: opacity 0.15s ease; }
    .back:hover { opacity: 0.7; }
    .back svg { width: 13px; height: 13px; }
    main.wrap { padding-top: 2.5rem; padding-bottom: 4rem; }
    @media (min-width: 640px) { main.wrap { padding-top: 3.5rem; padding-bottom: 5rem; } }
    .eyebrow { margin: 0 0 1rem; font-family: var(--mono); font-size: 12px; color: var(--accent); }
    h1 { margin: 0 0 1.25rem; max-width: 18ch; font-family: var(--display); font-weight: 400; font-size: clamp(2.5rem, 6vw, 3.75rem); line-height: 1.02; letter-spacing: -0.015em; text-wrap: balance; }
    .lede { margin: 0 0 1.75rem; max-width: 60ch; font-size: clamp(1rem, 2vw, 1.125rem); line-height: 1.65; color: var(--muted); }
    .links { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.5rem; margin: 0 0 1.25rem; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; min-height: 44px; padding: 0.55rem 1rem; border-radius: 2px; font-size: 0.875rem; line-height: 1; text-decoration: none; transition: opacity 0.15s ease; }
    .btn.primary { background: var(--accent); color: var(--accent-fg); font-weight: 500; }
    .btn.primary:hover { opacity: 0.9; }
    .btn svg { width: 14px; height: 14px; flex: none; }
    .link-action { display: inline-flex; align-items: center; min-height: 44px; font-size: 0.875rem; color: var(--text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; transition: opacity 0.15s ease; }
    .link-action:hover { opacity: 0.7; }
    .tech { margin: 0 0 2rem; padding-top: 1rem; border-top: 1px solid var(--border); font-family: var(--mono); font-size: 11px; line-height: 1.6; color: var(--muted); }
    .cover { margin: 0 0 2.5rem; aspect-ratio: 16 / 9; overflow: hidden; border: 1px solid var(--border); border-radius: 2px; background: var(--surface); }
    .cover img { width: 100%; height: 100%; object-fit: cover; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1.5rem; margin: 0 0 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--border); }
    .metric-value { margin: 0; font-family: var(--display); font-size: 2rem; line-height: 1; font-variant-numeric: tabular-nums; color: var(--accent); }
    .metric-label { margin: 0.5rem 0 0; font-family: var(--mono); font-size: 11px; color: var(--muted); }
    .block { display: grid; grid-template-columns: 1fr; gap: 0.75rem 2rem; border-top: 1px solid var(--border); padding: 1.75rem 0; }
    @media (min-width: 768px) {
      .block { grid-template-columns: repeat(12, minmax(0, 1fr)); }
      .block h2 { grid-column: span 4; }
      .block-body { grid-column: span 8; }
    }
    .block h2 { margin: 0; font-family: var(--display); font-weight: 400; font-size: 1.5rem; line-height: 1.15; }
    .block-body p { margin: 0 0 0.75rem; max-width: 62ch; font-size: 1rem; line-height: 1.7; color: var(--muted); }
    .block-body p:last-child { margin-bottom: 0; }
    .video { width: 100%; margin: 0; border: 1px solid var(--border); border-radius: 2px; background: #000; }
    .demo-embed { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; border: 1px solid var(--border); border-radius: 2px; background: var(--surface); }
    .demo-embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
    main.layout-full-bleed-hero .cover { margin-left: -1.25rem; margin-right: -1.25rem; border-left: 0; border-right: 0; border-radius: 0; }
    @media (min-width: 640px) { main.layout-full-bleed-hero .cover { margin-left: -2rem; margin-right: -2rem; } }
    main.layout-gallery-grid .gallery { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
    @media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }
    .gallery-section { margin-top: 2.5rem; }
    .gallery-section h2 { margin: 0 0 1rem; font-family: var(--display); font-weight: 400; font-size: 1.5rem; line-height: 1.15; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; }
    .gallery figure { margin: 0; aspect-ratio: 4 / 3; overflow: hidden; border: 1px solid var(--border); border-radius: 2px; background: var(--surface); }
    .gallery img { width: 100%; height: 100%; object-fit: cover; }
    .pager { display: grid; grid-template-columns: 1fr; gap: 1rem; margin-top: 3.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border); }
    @media (min-width: 640px) { .pager { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; } }
    .pager a { display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem; min-width: 0; }
    @media (min-width: 640px) { .pager a.right { align-items: flex-end; text-align: right; margin-left: auto; } }
    .pager-label { display: inline-flex; align-items: center; gap: 0.4rem; font-family: var(--mono); font-size: 11px; color: var(--muted); }
    .pager-label svg { width: 12px; height: 12px; }
    .pager strong { font-family: var(--display); font-weight: 400; font-size: 1.25rem; line-height: 1.2; }
    .pager a:hover strong { text-decoration: underline; text-underline-offset: 4px; }
    footer.cta { border-top: 1px solid var(--border); padding: 1.5rem 0 3rem; }
    .cta-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
    .cta-inner p { margin: 0; font-size: 0.875rem; color: var(--muted); }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition: none !important; animation: none !important; }
      html { scroll-behavior: auto; }
    }
    @media print {
      header.site, .pager, .links, footer.cta, .skip-link { display: none !important; }
      body { background: #fff; color: #111; }
      .wrap { max-width: none; padding: 0; }
    }
  </style>
</head>
<body>
  <a class="skip-link" href="#case-main">Skip to case study</a>
  <header class="site">
    <div class="wrap site-inner">
      <a class="brand" href="../index.html" aria-label="${esc(owner)} portfolio">
        <span class="brand-mark" aria-hidden="true">${esc(initials)}</span>
        <span class="brand-rule" aria-hidden="true"></span>
        <span class="brand-name">${esc(owner)}</span>
      </a>
      <a class="back" href="../index.html">${arrowLeft}Back to portfolio</a>
    </div>
  </header>
  <main id="case-main" class="wrap layout-${esc(layoutStyle)}" tabindex="-1">
    <p class="eyebrow">${esc(eyebrow)}</p>
    <h1 style="view-transition-name:project-${esc(vtSlug)}-title">${esc(project.title || 'Project')}</h1>
    ${project.summary ? `<p class="lede">${esc(project.summary)}</p>` : ''}
    ${linksHtml}
    ${tech.length > 0 ? `<p class="tech">${tech.map((item) => esc(item)).join(', ')}</p>` : ''}
    ${avatar ? `<figure class="cover" style="view-transition-name:project-${esc(vtSlug)}-media"><img src="${esc(avatar)}" alt="${esc(project.imageAlt?.trim() || project.title || 'Project cover')}" /></figure>` : ''}
    ${metricsHtml}
    ${embedHtml}
    ${paragraphs(project.challenge, 'The challenge')}
    ${paragraphs(project.process, 'Process')}
    ${paragraphs(project.outcome, 'Outcome')}
    ${paragraphs(project.details, 'Technical notes')}
    ${mediaHtml}
    ${galleryHtml}
    ${nextPrevHtml}
  </main>
  <footer class="cta">
    <div class="wrap cta-inner">
      <p>${esc(owner)}${ownerRole ? ` · ${esc(ownerRole)}` : ''}</p>
      <a class="btn primary" href="../index.html#contact">Start a conversation</a>
    </div>
  </footer>
  <script>
    (function () {
      document.querySelectorAll('[data-track]').forEach(function (el) {
        el.addEventListener('click', function () {
          var name = el.getAttribute('data-track');
          try { if (window.plausible) window.plausible(name); } catch (e) {}
          try { if (window.umami && window.umami.track) window.umami.track(name); } catch (e) {}
        });
      });
    })();
  </script>
</body>
</html>
`;
}
