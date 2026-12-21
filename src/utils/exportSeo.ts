import type { PortfolioData, ProjectItem } from '../types/portfolio';
import { getContrastForeground } from './color';
import { buildSvgFaviconDataUrl } from './image';
import { escapeHtml, safeAccentColor, safeImageUrl, safeUrl } from './sanitize';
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
  const accent = safeAccentColor(accentColor, '#2563eb');
  const fg = getContrastForeground(accent);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${accent}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="system-ui,-apple-system,sans-serif" font-size="220" font-weight="700">${esc(initials)}</text></svg>`;
}

export function buildManifest(data: PortfolioData): string {
  const name = data.profile.name.trim() || 'Portfolio';
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.obsidian;
  const accent = safeAccentColor(data.accentColor, '#2563eb');
  return JSON.stringify(
    {
      name: `${name} — ${data.profile.role.trim() || 'Portfolio'}`,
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

function sharedTokens(data: PortfolioData): { accent: string; accentFg: string; bg: string; surface: string; border: string; text: string; muted: string } {
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.obsidian;
  const accent = safeAccentColor(data.accentColor, '#2563eb');
  return {
    accent,
    accentFg: getContrastForeground(accent),
    bg: tokens.bg,
    surface: tokens.surface,
    border: tokens.border,
    text: tokens.text,
    muted: tokens.muted,
  };
}

export function build404Page(data: PortfolioData, siteUrl?: string): string {
  const t = sharedTokens(data);
  const name = data.profile.name.trim() || 'Portfolio';
  const base = normalizeSiteUrl(siteUrl);
  return `<!doctype html>
<html lang="en">
<head>
  ${pageHead({
    title: `Page not found — ${name}`,
    description: 'The page you requested does not exist.',
    canonical: base ? `${base}/404.html` : undefined,
    favicon: buildSvgFaviconDataUrl(name, t.accent),
  })}
  <meta name="robots" content="noindex" />
  <style>
    :root { --accent: ${t.accent}; --accent-fg: ${t.accentFg}; --bg: ${t.bg}; --surface: ${t.surface}; --border: ${t.border}; --text: ${t.text}; --muted: ${t.muted}; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--bg); color: var(--text); font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 1.5rem; }
    .card { max-width: 480px; width: 100%; background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 2rem; }
    .code { font-family: ui-monospace, monospace; color: var(--accent); font-size: 0.8rem; letter-spacing: 0.08em; }
    h1 { font-size: 1.75rem; line-height: 1.15; margin: 0.6rem 0 0.75rem; }
    p { color: var(--muted); line-height: 1.6; margin: 0 0 1.5rem; }
    a { display: inline-flex; align-items: center; padding: 0.65rem 1.1rem; border-radius: 8px; background: var(--accent); color: var(--accent-fg); font-weight: 600; font-size: 0.875rem; text-decoration: none; }
  </style>
</head>
<body>
  <main class="card">
    <div class="code">404</div>
    <h1>This page slipped out of the grid.</h1>
    <p>The link may be outdated. Head back to ${esc(name)}’s portfolio to keep exploring.</p>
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
  const title = `${project.title.trim() || 'Project'} — ${owner}`;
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
    return `<section class="block"><h2>${esc(heading)}</h2>${body}</section>`;
  };

  const metricsHtml =
    metrics.length > 0
      ? `<section class="metrics" aria-label="Outcomes">${metrics
          .map(
            (m) =>
              `<div class="metric"><div class="metric-value">${esc(m.value)}</div><div class="metric-label">${esc(m.label)}</div></div>`
          )
          .join('')}</section>`
      : '';

  const mediaHtml = videoOk
    ? `<section class="block"><h2>Walkthrough</h2><video class="video" controls muted loop playsinline preload="metadata"${poster ? ` poster="${esc(poster)}"` : ''}><source src="${esc(videoOk)}" type="video/mp4" />Your browser does not support embedded video.</video></section>`
    : '';

  const galleryHtml =
    gallery.length > 0
      ? `<section class="block"><h2>Gallery</h2><div class="gallery">${gallery
          .map(
            (item) =>
              `<figure><img src="${esc(item.url)}" alt="${esc(item.alt)}" loading="lazy" decoding="async" /></figure>`
          )
          .join('')}</div></section>`
      : '';

  const linksHtml =
    live || repo
      ? `<div class="links">${live ? `<a class="btn primary" href="${esc(live)}" target="_blank" rel="noreferrer" data-track="live-demo">Live demo</a>` : ''}${repo ? `<a class="btn" href="${esc(repo)}" target="_blank" rel="noreferrer" data-track="source-code">Source code</a>` : ''}</div>`
      : '';

  const nextPrevHtml =
    opts.prev || opts.next
      ? `<nav class="pager" aria-label="More projects">${
          opts.prev
            ? `<a href="./${esc(opts.prev.slug)}.html"><span>Previous</span><strong>${esc(opts.prev.title)}</strong></a>`
            : '<span></span>'
        }${
          opts.next
            ? `<a class="right" href="./${esc(opts.next.slug)}.html"><span>Next</span><strong>${esc(opts.next.title)}</strong></a>`
            : '<span></span>'
        }</nav>`
      : '';

  return `<!doctype html>
<html lang="en" data-theme="${data.theme === 'swiss' ? 'light' : 'dark'}">
<head>
  ${pageHead({ title, description, canonical, image: ogImage, favicon, jsonLd })}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
  <style>
    :root { --accent: ${t.accent}; --accent-fg: ${t.accentFg}; --bg: ${t.bg}; --surface: ${t.surface}; --border: ${t.border}; --text: ${t.text}; --muted: ${t.muted}; --display: 'Instrument Serif', Georgia, serif; --sans: 'Plus Jakarta Sans', system-ui, sans-serif; --mono: 'JetBrains Mono', ui-monospace, monospace; }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--sans); line-height: 1.65; -webkit-font-smoothing: antialiased; }
    a { color: inherit; text-decoration: none; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
    .skip-link { position: absolute; left: -9999px; top: 0; padding: 0.6rem 1rem; background: var(--accent); color: var(--accent-fg); z-index: 50; border-radius: 0 0 8px 0; font-weight: 600; font-size: 0.8rem; }
    .skip-link:focus { left: 0; }
    .wrap { max-width: 920px; margin: 0 auto; padding: 0 1.25rem; }
    header.site { position: sticky; top: 0; z-index: 20; border-bottom: 1px solid var(--border); background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(10px); }
    .site-inner { display: flex; align-items: center; justify-content: space-between; padding: 0.85rem 0; font-size: 0.82rem; }
    .back { color: var(--muted); font-weight: 500; }
    .back:hover { color: var(--text); }
    .owner { font-family: var(--display); font-size: 0.95rem; font-weight: 600; }
    main { padding: 3.5rem 0 4rem; }
    .eyebrow { display: inline-flex; align-items: center; gap: 0.5rem; font-family: var(--mono); font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.12em; color: var(--accent); margin: 0 0 1rem; }
    h1 { font-family: var(--display); font-weight: 400; font-size: clamp(2.4rem, 7vw, 4.4rem); line-height: 1.02; letter-spacing: -0.02em; margin: 0 0 1.1rem; max-width: 18ch; }
    .lede { font-size: clamp(1rem, 2vw, 1.2rem); color: var(--muted); max-width: 62ch; margin: 0 0 1.6rem; }
    .links { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 1.5rem; }
    .btn { display: inline-flex; align-items: center; padding: 0.65rem 1.1rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; font-weight: 600; }
    .btn.primary { background: var(--accent); color: var(--accent-fg); border-color: transparent; }
    .meta { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0 0 2.2rem; }
    .pill { padding: 0.25rem 0.6rem; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--muted); font-family: var(--mono); font-size: 0.72rem; }
    .cover { margin: 0 0 2.5rem; border: 1px solid var(--border); border-radius: 18px; overflow: hidden; background: var(--surface); aspect-ratio: 16 / 9; }
    .cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.9rem; margin: 0 0 3rem; }
    .metric { border: 1px solid var(--border); background: var(--surface); border-radius: 14px; padding: 1.1rem 1.2rem; }
    .metric-value { font-family: var(--mono); font-size: 1.7rem; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; color: var(--accent); }
    .metric-label { font-size: 0.78rem; color: var(--muted); margin-top: 0.2rem; }
    .block { margin: 0 0 2.6rem; }
    .block h2 { font-family: var(--display); font-weight: 400; font-size: 1.9rem; line-height: 1.1; margin: 0 0 0.9rem; }
    .block p { color: var(--muted); max-width: 68ch; margin: 0 0 0.9rem; }
    .video { width: 100%; border-radius: 16px; border: 1px solid var(--border); background: #000; display: block; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.9rem; }
    .gallery figure { margin: 0; border: 1px solid var(--border); border-radius: 14px; overflow: hidden; background: var(--surface); aspect-ratio: 4 / 3; }
    .gallery img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pager { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; margin-top: 3.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border); }
    .pager a { display: flex; flex-direction: column; gap: 0.25rem; padding: 1rem 1.1rem; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); }
    .pager a:hover { border-color: var(--accent); }
    .pager a.right { text-align: right; }
    .pager span { font-family: var(--mono); font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); }
    .pager strong { font-size: 0.92rem; font-weight: 600; }
    footer.cta { border-top: 1px solid var(--border); padding: 2.2rem 0 3rem; text-align: center; }
    footer.cta p { color: var(--muted); margin: 0 0 1rem; }
    @media (max-width: 560px) { .pager { grid-template-columns: 1fr; } }
    @media print { header.site, .pager, .links, footer.cta { display: none; } body { background: #fff; color: #111; } }
  </style>
</head>
<body>
  <a class="skip-link" href="#case-main">Skip to case study</a>
  <header class="site">
    <div class="wrap site-inner">
      <a class="back" href="../index.html">← ${esc(owner)}</a>
      <span class="owner">Case Study</span>
    </div>
  </header>
  <main id="case-main" class="wrap">
    <p class="eyebrow">${esc(project.category || 'Selected Work')}</p>
    <h1>${esc(project.title || 'Project')}</h1>
    ${project.summary ? `<p class="lede">${esc(project.summary)}</p>` : ''}
    ${linksHtml}
    <div class="meta">
      ${project.role ? `<span class="pill">Role: ${esc(project.role)}</span>` : ''}
      ${tech.map((item) => `<span class="pill">${esc(item)}</span>`).join('')}
    </div>
    ${avatar ? `<figure class="cover"><img src="${esc(avatar)}" alt="${esc(project.imageAlt || project.title || 'Project cover')}" /></figure>` : ''}
    ${metricsHtml}
    ${paragraphs(project.challenge, 'The challenge')}
    ${paragraphs(project.process, 'Process')}
    ${paragraphs(project.outcome, 'Outcome')}
    ${paragraphs(project.details, 'Technical notes')}
    ${mediaHtml}
    ${galleryHtml}
    ${nextPrevHtml}
  </main>
  <footer class="cta">
    <div class="wrap">
      <p>${esc(owner)}${data.profile.role ? ` · ${esc(data.profile.role)}` : ''}</p>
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
