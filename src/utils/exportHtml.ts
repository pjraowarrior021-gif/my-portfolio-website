import type { PortfolioData } from '../types/portfolio';
import { getContrastForeground } from './color';
import { assignProjectSlugs, buildJsonLd, slugify } from './exportSeo';
import { buildExportScript } from './exportScript';
import { buildMobileNav, buildHeroSection, buildMainContent, buildSiteHeader, isHttp, type ExportRenderContext } from './exportSections';
import { buildExportCss } from './exportStyles';
import { buildLiveShaderHeroScript, isShaderHeroTemplate } from './exportShaderHero';
import { buildCustomFontExport } from './fonts';
import { buildOverlays } from './exportModals';
import { buildSvgFaviconDataUrl } from './image';
import { escapeHtml as escapeText, safeAccentColor, safeImageUrl, safeUrl } from './sanitize';
import { THEME_TOKENS } from './themeTokens';

export interface ExportOptions {
  mode?: 'single' | 'bundle';
  siteUrl?: string;
  slugs?: Map<string, string>;
  includeWorldSnapshot?: boolean;
  worldSnapshotDataUrl?: string | null;
  includeLiveShaderHero?: boolean;
  templateSlug?: string;
}

export function generateStandaloneHtml(data: PortfolioData, options: ExportOptions = {}): string {
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';
  const headline = data.profile.headline.trim() || `Hi, I'm ${name}.`;
  const accent = safeAccentColor(data.accentColor, '#B33A1B');
  const faviconUrl = buildSvgFaviconDataUrl(name, accent);
  const rawEndpoint = (data.profile.contactFormEndpoint || '').trim();
  const safeEndpointUrl = safeUrl(rawEndpoint);
  const endpoint = isHttp(safeEndpointUrl)
    ? safeEndpointUrl
    : /^[A-Za-z0-9_-]{4,80}$/.test(rawEndpoint)
      ? rawEndpoint
      : '';
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.swiss;
  const accentFg = getContrastForeground(accent);
  const isTerminal = tokens.isMono;
  const bundle = options.mode === 'bundle';
  const rawSite = (options.siteUrl || '').trim();
  const siteBase = rawSite ? (safeUrl(rawSite) || '').replace(/\/+$/, '') : '';
  const slugMap = options.slugs ?? assignProjectSlugs(data.projects);
  const slugFor = (id: string, title: string) => slugMap.get(id) ?? slugify(title || id, slugify(id, 'project'));

  const seoTitle = (data.seo?.title || '').trim() || `${name} · ${role}`;
  const seoDesc = (data.seo?.description || '').trim() || data.profile.tagline || headline;
  const safeOgImage =
    safeImageUrl(data.seo?.ogImageUrl) || (bundle && siteBase ? `${siteBase}/og/og.png` : null);
  const safeCanonical = safeUrl(data.seo?.canonicalUrl) || (bundle && siteBase ? `${siteBase}/` : null);
  const jsonLd = buildJsonLd(data, safeCanonical || undefined);

  const analyticsDomain = (data.analytics?.domain || '').trim();
  const showPlausible = data.analytics?.provider === 'plausible' && Boolean(analyticsDomain);
  const umamiRaw = data.analytics?.provider === 'umami' ? safeUrl(data.analytics?.scriptUrl) : null;
  const showUmami = isHttp(umamiRaw) && Boolean(analyticsDomain);

  const safeWorldSnapshot = options.includeWorldSnapshot
    ? bundle
      ? './og/world.png'
      : safeImageUrl(options.worldSnapshotDataUrl)
    : null;

  const liveShaderHero = Boolean(options.includeLiveShaderHero && isShaderHeroTemplate(options.templateSlug));
  const shaderScript = liveShaderHero && options.templateSlug
    ? buildLiveShaderHeroScript({ slug: options.templateSlug, bg: tokens.bg, accent })
    : '';

  const customFontExport = buildCustomFontExport(data.customFonts, bundle ? 'bundle' : 'single');

  const ctx: ExportRenderContext = {
    data,
    bundle,
    slugFor,
    accent,
    worldSnapshotSrc: safeWorldSnapshot,
    liveShaderHero,
  };

  const exportProjects = data.projects.map((p) => {
    const rawVideo = safeUrl(p.videoUrl);
    const live = safeUrl(p.liveUrl);
    const repo = safeUrl(p.repoUrl);
    return {
      id: p.id,
      slug: slugFor(p.id, p.title),
      title: p.title,
      category: p.category,
      summary: p.summary,
      details: p.details,
      impact: p.impact,
      tech: p.tech,
      liveUrl: isHttp(live) ? live : '',
      repoUrl: isHttp(repo) ? repo : '',
      imageUrl: safeImageUrl(p.imageUrl) || '',
      imageAlt: p.imageAlt?.trim() || p.title,
      featured: p.featured,
      role: (p.role || '').trim(),
      challenge: (p.challenge || '').trim(),
      process: (p.process || '').trim(),
      outcome: (p.outcome || '').trim(),
      metrics: (p.metrics ?? [])
        .map((m) => ({ id: m.id, label: m.label.trim(), value: m.value.trim() }))
        .filter((m) => m.label || m.value),
      gallery: (p.gallery ?? [])
        .map((g) => ({ id: g.id, url: safeImageUrl(g.url) || '', alt: g.alt.trim() || p.title }))
        .filter((g) => g.url),
      videoUrl: isHttp(rawVideo) ? rawVideo : '',
      videoPosterUrl: safeImageUrl(p.videoPosterUrl) || '',
    };
  });
  const projectsJson = JSON.stringify(exportProjects)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const css = buildExportCss({ accent, accentFg, tokens, isTerminal });
  const script = buildExportScript({
    projectsJson,
    accentJson: JSON.stringify(accent),
    endpointJson: JSON.stringify(endpoint),
    ownerEmailJson: JSON.stringify(data.profile.email || ''),
    bundle,
  });

  return `<!doctype html>
<html lang="en" data-theme="${tokens.mode}" data-base-theme="${tokens.id}" data-mono="${isTerminal ? 'true' : 'false'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="${faviconUrl}" />
  <title>${escapeText(seoTitle)}</title>
  <meta name="description" content="${escapeText(seoDesc)}" />
  ${safeCanonical ? `<link rel="canonical" href="${escapeText(safeCanonical)}" />` : ''}
  <meta name="theme-color" content="${accent}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeText(seoTitle)}" />
  <meta property="og:description" content="${escapeText(seoDesc)}" />
  <meta property="og:site_name" content="${escapeText(name)}" />
  ${safeCanonical ? `<meta property="og:url" content="${escapeText(safeCanonical)}" />` : ''}
  ${safeOgImage ? `<meta property="og:image" content="${escapeText(safeOgImage)}" />` : ''}
  <meta name="twitter:card" content="${safeOgImage ? 'summary_large_image' : 'summary'}" />
  <meta name="twitter:title" content="${escapeText(seoTitle)}" />
  <meta name="twitter:description" content="${escapeText(seoDesc)}" />
  ${safeOgImage ? `<meta name="twitter:image" content="${escapeText(safeOgImage)}" />` : ''}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" />
  <script type="application/ld+json">${jsonLd}</script>
  ${
    showPlausible
      ? `<script defer data-domain="${escapeText(analyticsDomain)}" src="https://plausible.io/js/script.js"></script>`
      : ''
  }
  ${
    showUmami && umamiRaw
      ? `<script defer src="${escapeText(umamiRaw)}" data-website-id="${escapeText(analyticsDomain)}"></script>`
      : ''
  }
  <script>
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      document.documentElement.classList.add('js-reveal');
    }
  </script>
  <style>
${css}
${customFontExport.css ? `\n${customFontExport.css}` : ''}
  </style>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
${buildSiteHeader(ctx)}

${buildHeroSection(ctx)}

${buildMainContent(ctx)}

${buildMobileNav(data)}

${buildOverlays(ctx)}

  <script>
${script}
${shaderScript ? `\n${shaderScript}` : ''}
  </script>
</body>
</html>`;
}
