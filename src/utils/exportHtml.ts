import type { PortfolioData, PortfolioSectionId } from '../types/portfolio';
import { getContrastForeground } from './color';
import { assignProjectSlugs, buildJsonLd, slugify } from './exportSeo';
import { buildSvgFaviconDataUrl } from './image';
import { escapeHtml, safeAccentColor, safeImageUrl, safeUrl } from './sanitize';
import { THEME_TOKENS } from './themeTokens';

const esc = escapeHtml;

export interface ExportOptions {
  mode?: 'single' | 'bundle';
  siteUrl?: string;
  slugs?: Map<string, string>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function isHttpUrl(value: string | null): value is string {
  return Boolean(value && (value.startsWith('http://') || value.startsWith('https://')));
}

export function generateStandaloneHtml(data: PortfolioData, options: ExportOptions = {}): string {
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';
  const headline = data.profile.headline.trim() || `Hi, I'm ${name}.`;
  const accent = safeAccentColor(data.accentColor, '#2563eb');
  const initials = getInitials(name);
  const faviconUrl = buildSvgFaviconDataUrl(name, accent);
  const endpoint = safeUrl(data.profile.contactFormEndpoint) ?? '';
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.obsidian;
  const accentFg = getContrastForeground(accent);
  const isSwiss = tokens.id === 'swiss';
  const isTerminal = tokens.isMono;
  const bundle = options.mode === 'bundle';
  const rawSite = (options.siteUrl || '').trim();
  const siteBase = rawSite ? (safeUrl(rawSite) || '').replace(/\/+$/, '') : '';
  const slugMap = options.slugs ?? assignProjectSlugs(data.projects);
  const slugFor = (id: string, title: string) => slugMap.get(id) ?? slugify(title || id, slugify(id, 'project'));

  const hidden = new Set<PortfolioSectionId>(data.hiddenSections ?? []);
  const showStats = !hidden.has('stats') && data.stats.length > 0;
  const showProjects = !hidden.has('projects') && data.projects.length > 0;
  const showSkills = !hidden.has('skills') && data.skills.length > 0;
  const showExperience = !hidden.has('experience') && data.experience.length > 0;
  const showEducation = !hidden.has('education') && data.education.length > 0;
  const showCertifications = !hidden.has('certifications') && data.certifications.length > 0;
  const showTestimonials = !hidden.has('testimonials') && data.testimonials.length > 0;

  const safeAvatarUrl = safeImageUrl(data.profile.avatarUrl);
  const safeResumeUrl = safeUrl(data.profile.resumeUrl);
  const safeGithub = safeUrl(data.socials.github);
  const safeLinkedin = safeUrl(data.socials.linkedin);
  const safeTwitter = safeUrl(data.socials.twitter);
  const safeDribbble = safeUrl(data.socials.dribbble);
  const safeWebsite = safeUrl(data.socials.website);
  const safeAvatarAlt = data.profile.avatarAlt?.trim() || name;

  const safeBookingRaw = safeUrl(data.profile.bookingUrl);
  const safeBooking = isHttpUrl(safeBookingRaw) ? safeBookingRaw : null;
  const safeReelRaw = safeUrl(data.profile.reelUrl);
  const safeReel = isHttpUrl(safeReelRaw) ? safeReelRaw : null;
  const safeReelPoster = safeImageUrl(data.profile.reelPosterUrl);

  const seoTitle = (data.seo?.title || '').trim() || `${name} — ${role}`;
  const seoDesc = (data.seo?.description || '').trim() || data.profile.tagline || headline;
  const safeOgImage =
    safeImageUrl(data.seo?.ogImageUrl) || (bundle && siteBase ? `${siteBase}/og/og.png` : null);
  const safeCanonical = safeUrl(data.seo?.canonicalUrl) || (bundle && siteBase ? `${siteBase}/` : null);
  const jsonLd = buildJsonLd(data, safeCanonical || undefined);

  const analyticsDomain = (data.analytics?.domain || '').trim();
  const showPlausible = data.analytics?.provider === 'plausible' && Boolean(analyticsDomain);
  const umamiRaw = data.analytics?.provider === 'umami' ? safeUrl(data.analytics?.scriptUrl) : null;
  const showUmami = isHttpUrl(umamiRaw) && Boolean(analyticsDomain);

  const clients = (data.clients ?? [])
    .map((c) => ({ name: c.name.trim(), url: safeUrl(c.url) }))
    .filter((c) => c.name);
  const press = (data.press ?? [])
    .map((p) => ({
      outlet: p.outlet.trim(),
      title: p.title.trim(),
      year: p.year.trim(),
      url: safeUrl(p.url),
    }))
    .filter((p) => p.outlet || p.title);

  const proofHtml =
    clients.length > 0 || press.length > 0
      ? `<section id="proof" class="section proof-strip" aria-label="Clients and press">
          ${
            clients.length > 0
              ? `<div class="proof-group">
                  <h2 class="proof-heading">Trusted by</h2>
                  <ul class="client-list">${clients
                    .map((c) => {
                      const label = esc(c.name);
                      const inner = isHttpUrl(c.url)
                        ? `<a href="${esc(c.url)}" target="_blank" rel="noreferrer">${label}</a>`
                        : `<span>${label}</span>`;
                      return `<li>${inner}</li>`;
                    })
                    .join('')}</ul>
                </div>`
              : ''
          }
          ${
            press.length > 0
              ? `<div class="proof-group">
                  <h2 class="proof-heading">Press &amp; features</h2>
                  <ul class="press-list">${press
                    .map((p) => {
                      const title = esc(p.title || 'Feature');
                      const meta = [p.outlet, p.year].filter(Boolean).map(esc).join(' · ');
                      const inner = isHttpUrl(p.url)
                        ? `<a href="${esc(p.url)}" target="_blank" rel="noreferrer">${title}<span aria-hidden="true"> ↗</span></a>`
                        : `<span>${title}</span>`;
                      return `<li>${inner}${meta ? `<span class="subtle">${meta}</span>` : ''}</li>`;
                    })
                    .join('')}</ul>
                </div>`
              : ''
          }
        </section>`
      : '';

  const categories = Array.from(
    new Set(data.projects.map((p) => p.category.trim()).filter(Boolean))
  );

  const flatSkills = data.skills.flatMap((g) =>
    g.items
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({ label, category: g.category }))
  );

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
      liveUrl: isHttpUrl(live) ? live : '',
      repoUrl: isHttpUrl(repo) ? repo : '',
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
      videoUrl: isHttpUrl(rawVideo) ? rawVideo : '',
      videoPosterUrl: safeImageUrl(p.videoPosterUrl) || '',
    };
  });
  const projectsJson = JSON.stringify(exportProjects)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const skillsJson = JSON.stringify(flatSkills)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const statsHtml =
    showStats
      ? `<div class="stats-grid">${data.stats
          .map(
            (s) =>
              `<div class="card tilt-card stat-item"><div class="stat-val">${esc(s.value)}</div><div class="stat-lbl">${esc(
                s.label
              )}</div></div>`
          )
          .join('')}</div>`
      : '';

  const projectsHtml =
    showProjects
      ? `<section id="projects" class="section">
          <div class="section-head">
            <div>
              <h2>Selected Projects</h2>
              <p class="muted">Switch between 3D Grid &amp; 3D Deck or click any project card to inspect.</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center">
              <div class="pill-toggle">
                <button id="btnProjDeck" class="filter-btn active" type="button">3D Stage</button>
                <button id="btnProjGrid" class="filter-btn" type="button">Grid</button>
              </div>
              ${
                categories.length > 1
                  ? `<div class="filter-bar" id="filterBar">
                      <button class="filter-btn active" data-cat="All">All</button>
                      ${categories
                        .map((c) => `<button class="filter-btn" data-cat="${esc(c)}">${esc(c)}</button>`)
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>
          <p id="searchEmpty" class="muted" hidden>No projects match that search.</p>
          <div class="grid-2" id="projectsGrid" style="display:none">
            ${data.projects
              .map((p, idx) => {
                const tags = p.tech
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .slice(0, 5);
                const safeImg = safeImageUrl(p.imageUrl);
                const safeLive = safeUrl(p.liveUrl);
                const safeRepo = safeUrl(p.repoUrl);
                const slug = slugFor(p.id, p.title);
                const searchText = [p.title, p.category, p.summary, p.tech].join(' ').toLowerCase();
                return `<article class="card tilt-card project-card" data-cat="${esc(p.category.trim())}" data-idx="${idx}" data-slug="${esc(slug)}" data-search="${esc(searchText)}" tabindex="0" role="button" aria-label="${esc(p.title)} — open project details">
                  <div class="project-cover">
                    ${
                      safeImg
                        ? `<img src="${esc(safeImg)}" alt="${esc(p.imageAlt?.trim() || p.title)}" class="project-img" loading="lazy" decoding="async" />`
                        : `<div class="project-cover-inner"><span class="cover-num">${String(idx + 1).padStart(
                            2,
                            '0'
                          )}</span><span class="cover-badge">${esc(p.category || 'BUILD')}</span></div>`
                    }
                  </div>
                  <div class="project-body">
                    <div class="card-top">
                      <span class="pill">${esc(p.category || 'Project')}</span>
                      ${p.featured ? `<span class="featured-tag">Featured</span>` : ''}
                    </div>
                    <h3>${esc(p.title)}</h3>
                    <p class="muted">${esc(p.summary)}</p>
                    ${p.impact ? `<p class="impact-line">${esc(p.impact)}</p>` : ''}
                    ${
                      tags.length > 0
                        ? `<div class="tag-row">${tags.map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div>`
                        : ''
                    }
                    <div class="card-links">
                      ${safeLive ? `<a href="${esc(safeLive)}" target="_blank" rel="noreferrer" data-track="live-demo">Live Demo</a>` : ''}
                      ${safeRepo ? `<a href="${esc(safeRepo)}" target="_blank" rel="noreferrer" data-track="source-code">Source Code</a>` : ''}
                      <a href="${bundle ? `./projects/${esc(slug)}.html` : `#/work/${esc(slug)}`}"${bundle ? '' : ` data-case="${idx}"`}>Case Study →</a>
                    </div>
                  </div>
                </article>`;
              })
              .join('')}
          </div>
          <div id="projectsDeckWrap">
            <div id="deckStage" class="deck-stage"></div>
            <div class="deck-controls">
              <button id="deckPrev" class="btn-secondary" style="padding:0.45rem 0.85rem" aria-label="Previous project">←</button>
              <div id="deckDots" class="deck-dots"></div>
              <button id="deckNext" class="btn-secondary" style="padding:0.45rem 0.85rem" aria-label="Next project">→</button>
            </div>
          </div>
        </section>`
      : '';

  const skillsHtml =
    data.profile.bio || showSkills
      ? `<section id="skills" class="section about-grid">
          ${
            data.profile.bio
              ? `<div class="about-col"><h2>About</h2><p class="muted pre-line">${esc(data.profile.bio)}</p></div>`
              : ''
          }
          ${
            showSkills
              ? `<div class="skills-col">
                  <div class="skills-head">
                    <h2>Skills &amp; Stack</h2>
                    <div class="pill-toggle">
                      <button id="btnOrbit" class="filter-btn active" type="button">3D Orbit</button>
                      <button id="btnMatrix" class="filter-btn" type="button">Matrix</button>
                    </div>
                  </div>
                  <div id="skillsOrbit" class="orbit-box">
                    <div class="orbit-ring orbit-ring-outer"></div>
                    <div class="orbit-ring orbit-ring-inner"></div>
                    <div id="orbitStage" class="orbit-stage"></div>
                    <div class="orbit-caption">3D Skill Orbit • Drag or hover</div>
                  </div>
                  <div id="skillsMatrix" class="grid-2" style="display:none">${data.skills
                    .map(
                      (g) =>
                        `<div class="card"><div class="skill-cat">${esc(g.category)}</div><div class="tag-row">${g.items
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((s) => `<span class="pill">${esc(s)}</span>`)
                          .join('')}</div></div>`
                    )
                    .join('')}</div>
                </div>`
              : ''
          }
        </section>`
      : '';

  const experienceHtml =
    showExperience || showEducation || showCertifications
      ? `<section id="experience" class="section">
          ${
            showExperience
              ? `<h2>Experience</h2>
                 <div class="timeline">${data.experience
                   .map(
                     (e) =>
                       `<div class="card tilt-card timeline-item">
                         <div class="exp-head">
                           <div><h3>${esc(e.role)}</h3><div class="exp-company">${esc(e.company)}</div></div>
                           <div class="subtle">${esc(e.period)}${e.location ? ` • ${esc(e.location)}` : ''}</div>
                         </div>
                         ${
                           e.highlights
                             ? `<ul class="exp-list muted">${e.highlights
                                 .split('\n')
                                 .map((l) => l.trim())
                                 .filter(Boolean)
                                 .map((l) => `<li>${esc(l)}</li>`)
                                 .join('')}</ul>`
                             : ''
                         }
                       </div>`
                   )
                   .join('')}</div>`
              : ''
          }
          ${
            showEducation || showCertifications
              ? `<div class="grid-2" style="margin-top:1.5rem">
                  ${
                    showEducation
                      ? data.education
                          .map(
                            (ed) =>
                              `<div class="card"><div class="skill-cat">Education</div><h3>${esc(
                                ed.degree
                              )}</h3><p class="muted">${esc(ed.school)} • ${esc(ed.period)}</p>${
                                ed.details ? `<p class="subtle">${esc(ed.details)}</p>` : ''
                              }</div>`
                          )
                          .join('')
                      : ''
                  }
                  ${
                    showCertifications
                      ? data.certifications
                          .map((c) => {
                            const safeCert = safeUrl(c.url);
                            return `<div class="card"><div class="skill-cat">Certification</div><h3>${esc(
                              c.name
                            )}</h3><p class="muted">${esc(c.issuer)} • ${esc(c.year)}</p>${
                              safeCert
                                ? `<p style="margin-top:0.5rem"><a href="${esc(safeCert)}" target="_blank" rel="noreferrer" style="color:var(--accent);font-size:0.8rem;font-weight:600">Verify Credential ↗</a></p>`
                                : ''
                            }</div>`;
                          })
                          .join('')
                      : ''
                  }
                </div>`
              : ''
          }
        </section>`
      : '';

  const testimonialsHtml =
    showTestimonials
      ? `<section class="section">
          <h2>Kind Words</h2>
          <div class="grid-2">${data.testimonials
            .map(
              (t) =>
                `<blockquote class="card"><p class="muted">“${esc(t.quote)}”</p><footer><strong>${esc(
                  t.author
                )}</strong>${t.role ? ` <span class="subtle">— ${esc(t.role)}</span>` : ''}</footer></blockquote>`
            )
            .join('')}</div>
        </section>`
      : '';

  return `<!doctype html>
<html lang="en" data-theme="${isSwiss ? 'light' : 'dark'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="${faviconUrl}" />
  <title>${esc(seoTitle)}</title>
  <meta name="description" content="${esc(seoDesc)}" />
  ${safeCanonical ? `<link rel="canonical" href="${esc(safeCanonical)}" />` : ''}
  <meta name="theme-color" content="${accent}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(seoTitle)}" />
  <meta property="og:description" content="${esc(seoDesc)}" />
  <meta property="og:site_name" content="${esc(name)}" />
  ${safeCanonical ? `<meta property="og:url" content="${esc(safeCanonical)}" />` : ''}
  ${safeOgImage ? `<meta property="og:image" content="${esc(safeOgImage)}" />` : ''}
  <meta name="twitter:card" content="${safeOgImage ? 'summary_large_image' : 'summary'}" />
  <meta name="twitter:title" content="${esc(seoTitle)}" />
  <meta name="twitter:description" content="${esc(seoDesc)}" />
  ${safeOgImage ? `<meta name="twitter:image" content="${esc(safeOgImage)}" />` : ''}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
  <script type="application/ld+json">${jsonLd}</script>
  ${
    showPlausible
      ? `<script defer data-domain="${esc(analyticsDomain)}" src="https://plausible.io/js/script.js"></script>`
      : ''
  }
  ${
    showUmami && umamiRaw
      ? `<script defer src="${esc(umamiRaw)}" data-website-id="${esc(analyticsDomain)}"></script>`
      : ''
  }
  <script>
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      document.documentElement.classList.add('js-reveal');
    }
  </script>
  <style>
    :root {
      --accent: ${accent};
      --accent-fg: ${accentFg};
      --bg: ${tokens.bg};
      --surface: ${tokens.surface};
      --nav-bg: ${tokens.navBg};
      --border: ${tokens.border};
      --text: ${tokens.text};
      --muted: ${tokens.muted};
      --subtle: ${tokens.subtle};
      --pill-bg: ${tokens.pillBg};
      --font-sans: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
      --font-display: ${isTerminal ? "'JetBrains Mono', ui-monospace, monospace" : "'Instrument Serif', Georgia, 'Times New Roman', serif"};
      --font-mono: ${isTerminal ? "'JetBrains Mono', ui-monospace, monospace" : 'var(--font-sans)'};
    }
    html[data-theme="light"] {
      --bg: ${THEME_TOKENS.swiss.bg};
      --surface: ${THEME_TOKENS.swiss.surface};
      --nav-bg: ${THEME_TOKENS.swiss.navBg};
      --border: ${THEME_TOKENS.swiss.border};
      --text: ${THEME_TOKENS.swiss.text};
      --muted: ${THEME_TOKENS.swiss.muted};
      --subtle: ${THEME_TOKENS.swiss.subtle};
      --pill-bg: ${THEME_TOKENS.swiss.pillBg};
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; overflow-x: clip;
      background: var(--bg); color: var(--text);
      font-family: var(--font-sans); line-height: 1.6;
      scroll-behavior: smooth; -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .container { max-width: 1024px; margin: 0 auto; padding: 0 1.25rem; }
    .nav {
      position: sticky; top: 0; z-index: 30;
      border-bottom: 1px solid var(--border);
      background: var(--nav-bg);
    }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; padding: 0.9rem 1.25rem; max-width: 1024px; margin: 0 auto; }
    .brand { display: flex; align-items: center; gap: 0.65rem; font-weight: 600; font-size: 0.95rem; font-family: ${isTerminal ? 'var(--font-mono)' : 'var(--font-display)'}; }
    .monogram {
      width: 28px; height: 28px; border-radius: 8px;
      background: var(--accent); color: var(--accent-fg);
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 0.75rem; font-weight: 700;
    }
    .nav-links { display: flex; align-items: center; gap: 1.25rem; font-size: 0.85rem; font-weight: 500; }
    .nav-links a { color: var(--muted); }
    .nav-links a:hover { color: var(--text); }
    .btn-primary {
      display: inline-flex; align-items: center; gap: 0.45rem;
      background: var(--accent); color: var(--accent-fg) !important;
      padding: 0.65rem 1.2rem; border-radius: 8px;
      font-weight: 600; font-size: 0.875rem;
      transition: opacity 0.15s ease;
    }
    .btn-primary:hover { opacity: 0.9; }
    .btn-secondary {
      display: inline-flex; align-items: center; gap: 0.45rem;
      background: var(--surface); border: 1px solid var(--border);
      padding: 0.65rem 1rem; border-radius: 8px;
      font-weight: 600; font-size: 0.875rem; color: var(--text);
    }
    .hero-stage { position: relative; border-bottom: 1px solid var(--border); padding: 3rem 0 2.75rem; }
    .hero-grid { display: grid; grid-template-columns: 1fr; gap: 2rem; align-items: center; }
    @media (min-width: 1024px) { .hero-grid { grid-template-columns: 7fr 5fr; } }
    .hero-canvas-box { position: relative; width: 100%; height: 260px; overflow: hidden; }
    @media (min-width: 640px) { .hero-canvas-box { height: 320px; } }
    #heroCanvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
    .hero-content { position: relative; z-index: 2; }
    main { padding: 2rem 0 5rem; }
    .hero-copy { max-width: 640px; }
    .badge {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.3rem 0.8rem; border-radius: 999px;
      background: var(--pill-bg); border: 1px solid var(--border);
      font-size: 0.75rem; font-weight: 500; margin-bottom: 1rem;
    }
    .badge-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
    .role-label { color: var(--accent); font-size: 0.9rem; font-weight: 600; font-family: var(--font-mono); margin: 0 0 0.5rem; }
    h1 {
      font-family: var(--font-display);
      font-size: clamp(2rem, 4.5vw, 3.4rem);
      line-height: 1.1; letter-spacing: -0.02em; margin: 0 0 1rem;
      font-weight: ${isSwiss ? '400' : '700'};
    }
    h2 { font-family: var(--font-display); font-size: 1.75rem; margin: 0 0 0.75rem; font-weight: ${isSwiss ? '400' : '700'}; }
    h3 { font-size: 1.05rem; margin: 0; font-weight: 600; }
    .muted { color: var(--muted); }
    .subtle { color: var(--subtle); font-size: 0.8rem; }
    .pre-line { white-space: pre-line; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1.5rem 0 1rem; }
    .social-row { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.82rem; color: var(--subtle); }
    .social-row a:hover { color: var(--text); text-decoration: underline; }
    .avatar-wrap { padding: 0.4rem; border-radius: 24px; background: var(--surface); border: 1px solid var(--border); }
    .avatar-box {
      width: 132px; height: 132px; border-radius: 18px;
      border: 1px dashed color-mix(in srgb, var(--accent) 45%, var(--border));
      background: radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 70%);
      color: var(--accent);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      font-size: 2.2rem; font-weight: 800; object-fit: cover;
    }
    .stats-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 0.9rem; margin-top: 2.25rem;
    }
    .stat-item { padding: 1rem 1.15rem; }
    .stat-val { font-size: 1.65rem; font-weight: 700; font-family: var(--font-mono); }
    .stat-lbl { font-size: 0.78rem; color: var(--muted); }
    .section { margin-top: 4.25rem; }
    .section-head, .skills-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 1.25rem; }
    .filter-bar, .pill-toggle { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .filter-btn {
      padding: 0.4rem 0.8rem; border-radius: 8px; font-size: 0.78rem; font-weight: 500;
      background: var(--pill-bg); border: 1px solid var(--border); color: var(--muted);
    }
    .filter-btn.active { background: var(--accent); color: var(--accent-fg); border-color: transparent; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.15rem; }
    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 16px; padding: 1.25rem;
      position: relative; overflow: hidden;
      transition: transform 0.18s cubic-bezier(0.22,1,0.36,1), border-color 0.18s ease;
    }
    .tilt-card { transform-style: preserve-3d; }
    .project-card { cursor: pointer; padding: 0; display: flex; flex-direction: column; }
    .project-cover {
      height: 120px; width: 100%; border-bottom: 1px solid var(--border);
      background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 16%, transparent), transparent 65%),
                  radial-gradient(circle at 85% 20%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 55%);
      overflow: hidden;
    }
    .project-img { width: 100%; height: 100%; object-fit: cover; }
    .project-cover-inner { height: 100%; display: flex; align-items: flex-end; justify-content: space-between; padding: 1rem; }
    .cover-num { font-family: var(--font-mono); font-size: 2rem; font-weight: 700; color: var(--accent); opacity: 0.25; }
    .cover-badge {
      padding: 0.35rem 0.75rem; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
      color: var(--accent); font-family: var(--font-mono); font-size: 0.68rem;
    }
    .project-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.65rem; flex: 1; }
    .card-top { display: flex; justify-content: space-between; align-items: center; }
    .pill {
      display: inline-block; padding: 0.2rem 0.55rem; border-radius: 6px;
      background: var(--pill-bg); border: 1px solid var(--border);
      font-size: 0.72rem; font-weight: 500; color: var(--muted);
    }
    .featured-tag { color: var(--accent); font-size: 0.72rem; font-weight: 600; }
    .impact-line { color: var(--accent); font-size: 0.8rem; font-weight: 600; margin: 0; }
    .tag-row { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .card-links { display: flex; gap: 1rem; font-size: 0.8rem; color: var(--subtle); margin-top: auto; padding-top: 0.4rem; }
    .card-links a:hover { color: var(--text); text-decoration: underline; }
    .deck-stage {
      position: relative; height: 370px; width: 100%; display: flex;
      align-items: center; justify-content: center; overflow: hidden; perspective: 1200px;
    }
    .deck-card {
      position: absolute; width: 84%; max-width: 380px; cursor: pointer;
      transition: transform 0.38s cubic-bezier(0.22,1,0.36,1), opacity 0.3s ease;
      box-shadow: 0 24px 48px -12px rgba(0,0,0,0.45);
    }
    .deck-controls { display: flex; align-items: center; justify-content: center; gap: 0.75rem; margin-top: 0.75rem; }
    .deck-dots { display: flex; gap: 0.4rem; align-items: center; }
    .deck-dot { height: 8px; width: 8px; border-radius: 999px; background: var(--border); transition: width 0.2s ease; }
    .deck-dot.active { width: 20px; background: var(--accent); }
    .about-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 2rem; align-items: start; }
    .skill-cat { color: var(--accent); font-size: 0.78rem; font-weight: 600; margin-bottom: 0.65rem; }
    .orbit-box {
      position: relative; height: 300px; width: 100%; overflow: hidden;
      border-radius: 18px; border: 1px solid var(--border); background: var(--surface);
      display: flex; align-items: center; justify-content: center; cursor: grab; user-select: none; touch-action: none;
    }
    .orbit-ring { position: absolute; border-radius: 50%; pointer-events: none; }
    .orbit-ring-outer { width: 220px; height: 220px; border: 1px dashed color-mix(in srgb, var(--accent) 25%, transparent); }
    .orbit-ring-inner { width: 150px; height: 150px; border: 1px solid color-mix(in srgb, var(--accent) 18%, transparent); }
    .orbit-stage { position: relative; width: 0; height: 0; }
    .orbit-tag {
      position: absolute; white-space: nowrap; padding: 0.28rem 0.6rem;
      border-radius: 8px; border: 1px solid var(--border); background: var(--pill-bg);
      font-size: 0.74rem; font-weight: 500; pointer-events: auto;
    }
    .orbit-caption { position: absolute; bottom: 0.75rem; left: 0.9rem; font-size: 0.7rem; color: var(--subtle); pointer-events: none; }
    .timeline { display: flex; flex-direction: column; gap: 1rem; border-left: 2px solid var(--border); padding-left: 1.15rem; }
    .exp-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; }
    .exp-company { color: var(--accent); font-size: 0.88rem; font-weight: 600; }
    .exp-list { margin: 0.75rem 0 0; padding-left: 1.1rem; font-size: 0.88rem; }
    blockquote.card { margin: 0; display: flex; flex-direction: column; gap: 0.75rem; }
    .contact-box {
      margin-top: 4.25rem; text-align: center; padding: 2.5rem 1.25rem;
      border-radius: 24px; background: var(--surface); border: 1px solid var(--border);
    }
    .mobile-pill-nav {
      display: none; position: sticky; bottom: 0.75rem; z-index: 25;
      margin: 0 auto 0.75rem; width: fit-content; padding: 0.35rem 0.5rem;
      border-radius: 999px; border: 1px solid var(--border);
      background: color-mix(in srgb, var(--bg) 90%, transparent);
      backdrop-filter: blur(12px); gap: 0.25rem; font-size: 0.72rem; font-weight: 500;
      box-shadow: 0 10px 30px rgba(0,0,0,0.35);
    }
    .mobile-pill-nav a { padding: 0.3rem 0.65rem; border-radius: 999px; }
    .skip-link {
      position: absolute; left: -9999px; top: 0; z-index: 100;
      padding: 0.65rem 1rem; border-radius: 0 0 8px 0;
      background: var(--accent); color: var(--accent-fg);
      font-size: 0.82rem; font-weight: 600;
    }
    .skip-link:focus { left: 0; }
    main:focus { outline: none; }
    .nav-search {
      width: 150px; padding: 0.35rem 0.6rem; border-radius: 8px;
      border: 1px solid var(--border); background: var(--pill-bg); color: var(--text);
      font: inherit; font-size: 0.78rem;
    }
    .nav-search::placeholder { color: var(--subtle); }
    .js-reveal .reveal {
      opacity: 0; transform: translateY(16px);
      transition: opacity 0.55s cubic-bezier(0.22,1,0.36,1), transform 0.55s cubic-bezier(0.22,1,0.36,1);
    }
    .js-reveal .reveal.is-visible { opacity: 1; transform: none; }
    .proof-strip {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.5rem; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
      padding: 2rem 0;
    }
    .proof-heading {
      font-family: var(--font-mono); font-size: 0.72rem; text-transform: uppercase;
      letter-spacing: 0.12em; color: var(--subtle); margin: 0 0 0.9rem;
    }
    .client-list {
      list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap;
      gap: 0.5rem 1.25rem; font-weight: 600; font-size: 0.95rem; color: var(--muted);
    }
    .client-list a:hover, .press-list a:hover { color: var(--text); text-decoration: underline; }
    .press-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.7rem; }
    .press-list li { display: flex; flex-direction: column; gap: 0.1rem; font-size: 0.9rem; font-weight: 500; }
    .case-backdrop {
      position: fixed; inset: 0; z-index: 60; overflow-y: auto;
      background: var(--bg); display: none; overscroll-behavior: contain;
    }
    .case-backdrop.open { display: block; }
    .case-shell { max-width: 900px; margin: 0 auto; padding: 1.25rem 1.25rem 4rem; }
    .case-top {
      position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between;
      gap: 1rem; padding: 0.85rem 0; margin-bottom: 2rem;
      background: color-mix(in srgb, var(--bg) 92%, transparent);
      backdrop-filter: blur(10px); border-bottom: 1px solid var(--border);
    }
    .case-eyebrow {
      font-family: var(--font-mono); font-size: 0.72rem; text-transform: uppercase;
      letter-spacing: 0.12em; color: var(--accent); margin: 0 0 0.75rem;
    }
    .case-title {
      font-family: var(--font-display); font-size: clamp(2.1rem, 6vw, 3.4rem);
      line-height: 1.05; letter-spacing: -0.02em; margin: 0 0 1rem; font-weight: ${isSwiss ? '400' : '700'};
    }
    .case-lede { color: var(--muted); font-size: 1.05rem; max-width: 62ch; margin: 0 0 1.25rem; }
    .case-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0 0 1.1rem; }
    .case-meta { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0 0 1.75rem; }
    .case-cover {
      width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 18px;
      border: 1px solid var(--border); background: var(--surface); display: block; margin: 0 0 2rem;
    }
    .case-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.8rem; margin: 0 0 2.25rem; }
    .case-metric { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 1rem 1.1rem; }
    .case-metric-val { font-family: var(--font-mono); font-size: 1.55rem; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--accent); line-height: 1.1; }
    .case-metric-lbl { font-size: 0.76rem; color: var(--muted); margin-top: 0.2rem; }
    .case-block { margin: 0 0 2rem; }
    .case-block h3 { font-family: var(--font-display); font-size: 1.6rem; font-weight: ${isSwiss ? '400' : '700'}; margin: 0 0 0.6rem; }
    .case-block p { color: var(--muted); white-space: pre-line; margin: 0 0 0.75rem; max-width: 68ch; }
    .case-video { width: 100%; border-radius: 16px; border: 1px solid var(--border); background: #000; display: block; margin: 0 0 2rem; }
    .case-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.8rem; margin: 0 0 2rem; }
    .case-gallery img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 14px; border: 1px solid var(--border); background: var(--surface); display: block; }
    .case-pager { display: flex; justify-content: space-between; gap: 0.75rem; border-top: 1px solid var(--border); padding-top: 1.25rem; margin-top: 2.5rem; flex-wrap: wrap; }
    .case-pager button { max-width: 48%; text-align: left; }
    .case-pager button.next { margin-left: auto; text-align: right; }
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 50; display: none; align-items: center; justify-content: center;
      background: rgba(0,0,0,0.72); backdrop-filter: blur(4px); padding: 1rem;
    }
    .modal-backdrop.open { display: flex; }
    .modal-card { max-width: 560px; width: 100%; background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 1.5rem; }
    @media (max-width: 900px) {
      .nav-search { display: none; }
    }
    @media (max-width: 640px) {
      .nav-links a.hide-sm { display: none; }
      .mobile-pill-nav { display: flex; }
      .case-pager button { max-width: 100%; }
    }
    @media print {
      .skip-link, .mobile-pill-nav, .nav-search, #themeToggle, .case-backdrop, .modal-backdrop { display: none !important; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition: none !important; animation: none !important; }
      html, body { scroll-behavior: auto; }
      .js-reveal .reveal { opacity: 1; transform: none; }
    }
  </style>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header id="siteHeader" class="nav">
    <div class="nav-inner">
      <a href="#top" class="brand"><span class="monogram" aria-hidden="true">${esc(initials)}</span><span>${esc(name)}</span></a>
      <nav class="nav-links" aria-label="Primary">
        ${showProjects ? `<a href="#projects" class="hide-sm">Projects</a>` : ''}
        ${proofHtml ? `<a href="#proof" class="hide-sm">Clients</a>` : ''}
        ${showExperience || showEducation || showCertifications ? `<a href="#experience" class="hide-sm">Experience</a>` : ''}
        ${showSkills ? `<a href="#skills" class="hide-sm">Skills</a>` : ''}
        ${showProjects ? `<input id="projectSearch" class="nav-search" type="search" placeholder="Search projects…" aria-label="Search projects" autocomplete="off" />` : ''}
        <button id="themeToggle" class="btn-secondary" style="padding:0.35rem 0.7rem;font-size:0.78rem" aria-label="Toggle color theme">Theme</button>
      </nav>
    </div>
  </header>

  <section id="top" class="hero-stage">
    <div class="container hero-content">
      <div class="hero-grid">
        <div class="hero-copy">
          <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
            ${
              safeAvatarUrl
                ? `<img src="${esc(safeAvatarUrl)}" alt="${esc(safeAvatarAlt)}" width="52" height="52" style="width:52px;height:52px;border-radius:999px;object-fit:cover;border:1px solid var(--border)" />`
                : ''
            }
            ${
              data.profile.availability
                ? `<div class="badge"><span class="badge-dot"></span><span>${esc(data.profile.availability)}</span></div>`
                : ''
            }
          </div>
          <p class="role-label">${esc(role)}</p>
          <h1>${esc(headline)}</h1>
          ${data.profile.tagline ? `<p class="muted">${esc(data.profile.tagline)}</p>` : ''}
          <div class="cta-row">
            ${showProjects ? `<a href="#projects" class="btn-primary">Explore Selected Work</a>` : ''}
            ${safeBooking ? `<a href="${esc(safeBooking)}" target="_blank" rel="noreferrer" class="btn-primary" data-track="booking-click">Book a call ↗</a>` : ''}
            ${
              data.profile.email
                ? `<button id="copyEmailBtn" class="btn-secondary" data-email="${esc(data.profile.email)}" data-track="copy-email">Copy Email</button>`
                : ''
            }
            <button id="printResumeBtn" type="button" class="btn-secondary" data-track="resume-pdf">PDF Resume</button>
            ${safeResumeUrl ? `<a href="${esc(safeResumeUrl)}" target="_blank" rel="noreferrer" class="btn-secondary" data-track="resume-link">Resume Link</a>` : ''}
            ${safeReel ? `<button id="reelOpenBtn" type="button" class="btn-secondary" data-track="reel-open">Watch Reel</button>` : ''}
          </div>
          <div class="social-row">
            ${data.profile.location ? `<span>${esc(data.profile.location)}</span>` : ''}
            ${safeGithub ? `<a href="${esc(safeGithub)}" target="_blank" rel="noreferrer">GitHub</a>` : ''}
            ${safeLinkedin ? `<a href="${esc(safeLinkedin)}" target="_blank" rel="noreferrer">LinkedIn</a>` : ''}
            ${safeTwitter ? `<a href="${esc(safeTwitter)}" target="_blank" rel="noreferrer">X / Twitter</a>` : ''}
            ${safeDribbble ? `<a href="${esc(safeDribbble)}" target="_blank" rel="noreferrer">Dribbble</a>` : ''}
            ${safeWebsite ? `<a href="${esc(safeWebsite)}" target="_blank" rel="noreferrer">Website</a>` : ''}
          </div>
        </div>
        <div class="hero-canvas-box">
          <canvas id="heroCanvas" aria-hidden="true"></canvas>
        </div>
      </div>
      ${statsHtml}
    </div>
  </section>

  <main id="main-content" class="container" tabindex="-1">
    ${projectsHtml}
    ${skillsHtml}
    ${experienceHtml}
    ${testimonialsHtml}
    ${proofHtml}

    <footer id="contact" class="contact-box">
      <h2>Let’s work together.</h2>
      <p class="muted" style="max-width:440px;margin:0 auto 1.25rem">
        ${data.profile.email ? 'Send a message directly or reach out via email.' : 'Connect via the links above.'}
      </p>
      ${
        safeBooking
          ? `<div style="margin:0 auto 1.25rem"><a href="${esc(safeBooking)}" target="_blank" rel="noreferrer" class="btn-primary" data-track="booking-click">Book a call ↗</a></div>`
          : ''
      }
      <form id="contactForm" style="max-width:460px;margin:0 auto 1.25rem;display:flex;flex-direction:column;gap:0.65rem;text-align:left">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem">
          <input id="cfName" required placeholder="Your Name" aria-label="Your name" autocomplete="name" style="padding:0.6rem 0.75rem;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text);font:inherit;font-size:0.85rem" />
          <input id="cfEmail" required type="email" placeholder="Your Email" aria-label="Your email" autocomplete="email" style="padding:0.6rem 0.75rem;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text);font:inherit;font-size:0.85rem" />
        </div>
        <textarea id="cfMsg" required rows="3" placeholder="Tell me about your project or role..." aria-label="Message" style="padding:0.6rem 0.75rem;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text);font:inherit;font-size:0.85rem;resize:vertical"></textarea>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.65rem">
          <button type="submit" class="btn-primary">Send Message</button>
          <span id="cfStatus" class="subtle" role="status" aria-live="polite"></span>
        </div>
      </form>
      ${
        data.profile.email
          ? `<a href="mailto:${esc(data.profile.email)}" class="btn-secondary" data-track="email-click">${esc(data.profile.email)}</a>`
          : ''
      }
      <p class="subtle" style="margin-top:1.75rem">© ${new Date().getFullYear()} ${esc(name)}</p>
    </footer>
  </main>

  <nav class="mobile-pill-nav" aria-label="Mobile quick navigation">
    <a href="#top">Top</a>
    ${data.projects.length > 0 ? `<a href="#projects">Projects</a>` : ''}
    ${data.skills.length > 0 ? `<a href="#skills">Skills</a>` : ''}
    ${data.experience.length > 0 ? `<a href="#experience">Exp</a>` : ''}
    <a href="#contact">Contact</a>
  </nav>

  <div id="projectModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-card">
      <div style="display:flex;justify-content:space-between;align-items:start;gap:1rem">
        <div>
          <span id="modalCat" class="pill"></span>
          <h2 id="modalTitle" style="font-size:1.35rem;margin-top:0.4rem"></h2>
        </div>
        <button id="modalClose" type="button" class="btn-secondary" style="padding:0.3rem 0.65rem" aria-label="Close project details">Close</button>
      </div>
      <p id="modalSummary" class="muted" style="margin-top:0.75rem"></p>
      <p id="modalDetails" class="muted"></p>
      <p id="modalImpact" class="impact-line"></p>
      <div id="modalTags" class="tag-row" style="margin:1rem 0"></div>
      <div id="modalLinks" style="display:flex;gap:0.75rem;flex-wrap:wrap"></div>
    </div>
  </div>

  <div id="caseStudy" class="case-backdrop" role="dialog" aria-modal="true" aria-labelledby="caseTitle" aria-hidden="true">
    <div class="case-shell">
      <div class="case-top">
        <button id="caseBack" type="button" class="btn-secondary" style="padding:0.35rem 0.75rem">← Back</button>
        <button id="caseClose" type="button" class="btn-secondary" style="padding:0.35rem 0.75rem" aria-label="Close case study">Close</button>
      </div>
      <div id="caseBody"></div>
    </div>
  </div>
  ${
    safeReel
      ? `<div id="reelModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Showreel">
    <div class="modal-card" style="max-width:760px">
      <div style="display:flex;justify-content:flex-end;margin-bottom:0.5rem"><button id="reelClose" type="button" class="btn-secondary" style="padding:0.3rem 0.65rem" aria-label="Close showreel">Close</button></div>
      <video id="reelVideo" controls playsinline preload="metadata" style="width:100%;border-radius:14px;border:1px solid var(--border);background:#000;display:block;margin:0"${safeReelPoster ? ` poster="${esc(safeReelPoster)}"` : ''}><source src="${esc(safeReel)}" type="video/mp4" />Your browser does not support embedded video.</video>
    </div>
  </div>`
      : ''
  }

  <script>
    const PROJECTS = ${projectsJson};
    const SKILLS = ${skillsJson};
    const ACCENT = ${JSON.stringify(accent)};
    const FORM_ENDPOINT = ${JSON.stringify(endpoint)};
    const OWNER_EMAIL = ${JSON.stringify(data.profile.email || '')};

    const track = (name, props) => {
      try { if (typeof window.plausible === 'function') window.plausible(name, props ? { props } : undefined); } catch (e) {}
      try { if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, props); } catch (e) {}
    };
    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target.closest('[data-track]') : null;
      if (el) track(el.getAttribute('data-track'));
    });

    document.getElementById('contactForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('cfName').value;
      const email = document.getElementById('cfEmail').value;
      const message = document.getElementById('cfMsg').value;
      const statusEl = document.getElementById('cfStatus');
      if (!FORM_ENDPOINT) {
        if (OWNER_EMAIL) {
          window.location.href = 'mailto:' + OWNER_EMAIL + '?subject=' + encodeURIComponent('Portfolio Inquiry from ' + name) + '&body=' + encodeURIComponent(message + '\\n\\nReply to: ' + email);
          statusEl.textContent = 'Opened email draft.';
          track('contact-email-draft');
        }
        return;
      }
      statusEl.textContent = 'Sending...';
      try {
        const isUrl = FORM_ENDPOINT.startsWith('http://') || FORM_ENDPOINT.startsWith('https://');
        const target = isUrl ? FORM_ENDPOINT : 'https://api.web3forms.com/submit';
        const body = isUrl ? { name, email, message } : { access_key: FORM_ENDPOINT, name, email, message };
        const res = await fetch(target, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error();
        e.target.reset();
        statusEl.textContent = 'Message sent!';
        track('contact-submit');
      } catch {
        statusEl.textContent = 'Failed to send. Use email button below.';
      }
    });
    const root = document.documentElement;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const savedTheme = localStorage.getItem('folio-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') root.setAttribute('data-theme', savedTheme);

    document.getElementById('printResumeBtn')?.addEventListener('click', () => {
      window.print();
    });

    document.getElementById('themeToggle')?.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('folio-theme', next);
    });

    // 3D Hero Canvas: Perspective Grid + Rotating Icosahedron + Constellation
    (function initHeroCanvas() {
      const canvas = document.getElementById('heroCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const PHI = (1 + Math.sqrt(5)) / 2;
      const ICO_V = [[-1,PHI,0],[1,PHI,0],[-1,-PHI,0],[1,-PHI,0],[0,-1,PHI],[0,1,PHI],[0,-1,-PHI],[0,1,-PHI],[PHI,0,-1],[PHI,0,1],[-PHI,0,-1],[-PHI,0,1]]
        .map(([x,y,z]) => { const l = Math.hypot(x,y,z); return [x/l,y/l,z/l]; });
      const ICO_E = [[0,1],[0,5],[0,7],[0,10],[0,11],[1,5],[1,7],[1,8],[1,9],[2,3],[2,4],[2,6],[2,10],[2,11],[3,4],[3,6],[3,8],[3,9],[4,5],[4,9],[4,11],[5,9],[5,11],[6,7],[6,8],[6,10],[7,8],[7,10],[8,9],[10,11]];
      let w = 0, h = 0, ay = 0, ax = 0, spin = 0, px = 0, py = 0, tx = 0, ty = 0;
      const pts = Array.from({ length: 52 }, () => ({
        x: (Math.random() - 0.5) * 900, y: (Math.random() - 0.5) * 480, z: (Math.random() - 0.5) * 560,
        vx: (Math.random() - 0.5) * 0.24, vy: (Math.random() - 0.5) * 0.24, vz: (Math.random() - 0.5) * 0.24
      }));
      const resize = () => {
        w = canvas.parentElement.clientWidth; h = canvas.parentElement.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize(); window.addEventListener('resize', resize);
      window.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6; ty = ((e.clientY - r.top) / r.height - 0.5) * 0.45;
      }, { passive: true });
      const render = () => {
        ctx.clearRect(0, 0, w, h);
        px += (tx - px) * 0.06; py += (ty - py) * 0.06;
        if (!prefersReduced) { ay += 0.0016; spin += 0.0055; ax = py * 0.6; }
        const horizonY = h * 0.62;
        ctx.strokeStyle = ACCENT; ctx.lineWidth = 1;
        for (let i = -6; i <= 6; i++) {
          ctx.globalAlpha = 0.1; ctx.beginPath();
          ctx.moveTo(w * 0.5 + i * 28 + px * 30, horizonY); ctx.lineTo(w * 0.5 + i * 165, h + 20); ctx.stroke();
        }
        for (let r = 1; r <= 5; r++) {
          const t = (r / 5) * (r / 5);
          ctx.globalAlpha = 0.1 * t; ctx.beginPath();
          ctx.moveTo(0, horizonY + t * (h - horizonY)); ctx.lineTo(w, horizonY + t * (h - horizonY)); ctx.stroke();
        }
        const icX = w * 0.5, icY = h * 0.5;
        const icR = Math.min(w, h) * 0.34;
        const icy = Math.cos(spin + px), isy = Math.sin(spin + px), icx = Math.cos(spin * 0.6 + py), isx = Math.sin(spin * 0.6 + py);
        const icoP = ICO_V.map(([vx,vy,vz]) => {
          const x1 = vx * icy - vz * isy, z1 = vz * icy + vx * isy;
          const y2 = vy * icx - z1 * isx, z2 = z1 * icx + vy * isx;
          const sc = 3.2 / (3.2 - z2);
          return { x: icX + x1 * icR * sc, y: icY + y2 * icR * sc, z: z2 };
        });
        ctx.lineWidth = 1.15;
        for (const [aI, bI] of ICO_E) {
          const a = icoP[aI], b = icoP[bI];
          ctx.globalAlpha = Math.max(0.06, Math.min(0.32, ((a.z + b.z) * 0.5 + 1.2) * 0.15));
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        const ry = ay + px * 0.8, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(ax), sx = Math.sin(ax);
        const proj = [];
        for (const p of pts) {
          if (!prefersReduced) {
            p.x += p.vx; p.y += p.vy; p.z += p.vz;
            if (Math.abs(p.x) > 460) p.vx *= -1;
            if (Math.abs(p.y) > 260) p.vy *= -1;
            if (Math.abs(p.z) > 300) p.vz *= -1;
          }
          const x1 = p.x * cy - p.z * sy, z1 = p.z * cy + p.x * sy;
          const y2 = p.y * cx - z1 * sx, z2 = z1 * cx + p.y * sx;
          const depth = 480 + z2 + 240;
          if (depth <= 40) continue;
          const sc = 480 / depth;
          proj.push({ x: w * 0.5 + x1 * sc, y: h * 0.5 + y2 * sc, z: depth, a: Math.max(0.15, Math.min(0.85, sc * 0.85)) });
        }
        ctx.lineWidth = 1;
        for (let i = 0; i < proj.length; i++) {
          for (let j = i + 1; j < proj.length; j++) {
            const dx = proj[i].x - proj[j].x, dy = proj[i].y - proj[j].y, d = dx * dx + dy * dy;
            if (d < 14500) {
              ctx.globalAlpha = (1 - d / 14500) * 0.22;
              ctx.beginPath(); ctx.moveTo(proj[i].x, proj[i].y); ctx.lineTo(proj[j].x, proj[j].y); ctx.stroke();
            }
          }
        }
        for (const pt of proj) {
          ctx.globalAlpha = pt.a; ctx.fillStyle = ACCENT;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(1.2, Math.min(3.4, (480 / pt.z) * 2.2)), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (!prefersReduced) requestAnimationFrame(render);
      };
      render();
    })();

    // 3D Tilt Cards
    if (!prefersReduced) {
      document.querySelectorAll('.tilt-card').forEach((card) => {
        card.addEventListener('mousemove', (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          card.style.transform = 'perspective(1000px) rotateX(' + (-py * 12).toFixed(2) + 'deg) rotateY(' + (px * 12).toFixed(2) + 'deg) scale3d(1.015,1.015,1.015)';
        });
        card.addEventListener('mouseleave', () => {
          card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)';
        });
      });
    }

    function escHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
    function safeHref(raw) {
      if (!raw) return null;
      var t = String(raw).trim();
      if (!t) return null;
      if (t.charAt(0) === '#') return t;
      try {
        var parsed = new URL(t);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
          return parsed.href;
        }
      } catch (e) {}
      return null;
    }

    // 3D Coverflow Deck for Projects
    (function initDeck() {
      const stage = document.getElementById('deckStage');
      const dotsEl = document.getElementById('deckDots');
      if (!stage || !dotsEl || PROJECTS.length === 0) return;
      let active = 0;
      const cards = PROJECTS.map((p, idx) => {
        const el = document.createElement('div');
        el.className = 'card project-card deck-card';
        el.innerHTML =
          '<div class="project-cover"><div class="project-cover-inner"><span class="cover-num">' + String(idx+1).padStart(2,'0') +
          '</span><span class="cover-badge">' + escHtml(p.category || 'BUILD') + '</span></div></div>' +
          '<div class="project-body"><h3>' + escHtml(p.title || '') + '</h3><p class="muted" style="font-size:0.82rem">' +
          escHtml(p.summary || '') + '</p>' +
          (p.impact ? '<p class="impact-line">' + escHtml(p.impact) + '</p>' : '') + '</div>';
        el.addEventListener('click', () => {
          if (idx === active) openModal(idx);
          else { active = idx; layout(); }
        });
        stage.appendChild(el);
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'deck-dot';
        dot.setAttribute('aria-label', 'Project ' + (idx + 1) + ' of ' + PROJECTS.length);
        dot.addEventListener('click', () => { active = idx; layout(); });
        dotsEl.appendChild(dot);
        return el;
      });
      const dots = Array.from(dotsEl.children);
      function layout() {
        cards.forEach((el, idx) => {
          let off = idx - active;
          if (PROJECTS.length > 2) {
            if (off > PROJECTS.length / 2) off -= PROJECTS.length;
            if (off < -PROJECTS.length / 2) off += PROJECTS.length;
          }
          const abs = Math.abs(off);
          if (abs > 2) { el.style.display = 'none'; return; }
          el.style.display = 'flex';
          const tx = off * 58, tz = off === 0 ? 40 : -abs * 110, ry = off * -24, sc = off === 0 ? 1 : Math.max(0.76, 1 - abs * 0.14);
          el.style.transform = 'translate3d(' + tx + '%,0,' + tz + 'px) rotateY(' + ry + 'deg) scale(' + sc + ')';
          el.style.opacity = off === 0 ? '1' : String(Math.max(0.35, 1 - abs * 0.32));
          el.style.zIndex = String(20 - abs);
        });
        dots.forEach((d, i) => d.classList.toggle('active', i === active));
      }
      layout();
      document.getElementById('deckPrev')?.addEventListener('click', () => { active = (active - 1 + PROJECTS.length) % PROJECTS.length; layout(); });
      document.getElementById('deckNext')?.addEventListener('click', () => { active = (active + 1) % PROJECTS.length; layout(); });
    })();

    const showGrid = () => {
      const grid = document.getElementById('projectsGrid');
      const deckWrap = document.getElementById('projectsDeckWrap');
      if (grid) grid.style.display = 'grid';
      if (deckWrap) deckWrap.style.display = 'none';
      document.getElementById('btnProjGrid')?.classList.add('active');
      document.getElementById('btnProjDeck')?.classList.remove('active');
    };
    document.getElementById('btnProjGrid')?.addEventListener('click', showGrid);
    document.getElementById('btnProjDeck')?.addEventListener('click', () => {
      document.getElementById('projectsGrid').style.display = 'none';
      document.getElementById('projectsDeckWrap').style.display = 'block';
      document.getElementById('btnProjDeck').classList.add('active');
      document.getElementById('btnProjGrid').classList.remove('active');
    });

    // Responsive 3D Skills Orbit Sphere
    (function initOrbit() {
      const stage = document.getElementById('orbitStage');
      const box = document.getElementById('skillsOrbit');
      if (!stage || !box || SKILLS.length === 0) return;
      const golden = Math.PI * (3 - Math.sqrt(5));
      const nodes = SKILLS.map((s, i) => {
        const y = SKILLS.length === 1 ? 0 : 1 - (i / (SKILLS.length - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const th = golden * i;
        const el = document.createElement('div');
        el.className = 'orbit-tag';
        el.textContent = s.label;
        stage.appendChild(el);
        return { x: Math.cos(th) * r, y, z: Math.sin(th) * r, el };
      });
      let rx = 0.2, ry = 0.3, vx = 0.002, vy = 0.0045;
      box.addEventListener('mousemove', (e) => {
        const r = box.getBoundingClientRect();
        vy = ((e.clientX - r.left) / r.width - 0.5) * 0.025;
        vx = -((e.clientY - r.top) / r.height - 0.5) * 0.02;
      });
      const tick = () => {
        if (!prefersReduced) { ry += vy; rx += vx; vx += (0.0018 - vx) * 0.02; vy += (0.0045 - vy) * 0.02; }
        const rad = Math.min(126, Math.max(80, (box.clientWidth || 320) * 0.32));
        const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
        for (const n of nodes) {
          const x1 = n.x * cy - n.z * sy, z1 = n.z * cy + n.x * sy;
          const y2 = n.y * cx - z1 * sx, z2 = z1 * cx + n.y * sx;
          const p = 320 / (320 - z2 * rad);
          n.el.style.transform = 'translate3d(' + (x1 * rad * p).toFixed(1) + 'px,' + (y2 * rad * p).toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + Math.max(0.68, Math.min(1.16, p * 0.88)).toFixed(2) + ')';
          n.el.style.opacity = Math.max(0.22, Math.min(1, (z2 + 1.25) / 2.1)).toFixed(2);
          n.el.style.zIndex = String(Math.round((z2 + 2) * 100));
        }
        if (!prefersReduced) requestAnimationFrame(tick);
      };
      tick();
    })();

    document.getElementById('btnOrbit')?.addEventListener('click', () => {
      document.getElementById('skillsOrbit').style.display = 'flex';
      document.getElementById('skillsMatrix').style.display = 'none';
      document.getElementById('btnOrbit').classList.add('active');
      document.getElementById('btnMatrix').classList.remove('active');
    });
    document.getElementById('btnMatrix')?.addEventListener('click', () => {
      document.getElementById('skillsOrbit').style.display = 'none';
      document.getElementById('skillsMatrix').style.display = 'grid';
      document.getElementById('btnMatrix').classList.add('active');
      document.getElementById('btnOrbit').classList.remove('active');
    });

    document.getElementById('copyEmailBtn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const email = btn.getAttribute('data-email');
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        btn.textContent = 'Email Copied!';
        setTimeout(() => (btn.textContent = 'Copy Email'), 2000);
      } catch {}
    });

    let activeCategory = 'All';
    const applyProjectFilter = () => {
      const input = document.getElementById('projectSearch');
      const q = (input ? input.value : '').trim().toLowerCase();
      const cards = Array.from(document.querySelectorAll('#projectsGrid .project-card'));
      let visibleCount = 0;
      cards.forEach((card) => {
        const cat = card.getAttribute('data-cat') || '';
        const hay = card.getAttribute('data-search') || '';
        const show = (activeCategory === 'All' || cat === activeCategory) && (!q || hay.indexOf(q) !== -1);
        card.style.display = show ? 'flex' : 'none';
        if (show) visibleCount += 1;
      });
      const empty = document.getElementById('searchEmpty');
      if (empty) empty.hidden = visibleCount > 0 || cards.length === 0;
      return visibleCount;
    };
    document.getElementById('filterBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      activeCategory = btn.getAttribute('data-cat') || 'All';
      document.querySelectorAll('#filterBar .filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyProjectFilter();
    });
    const jumpToSearch = () => {
      showGrid();
      applyProjectFilter();
      document.getElementById('projects')?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    };
    document.getElementById('projectSearch')?.addEventListener('input', () => {
      showGrid();
      applyProjectFilter();
    });
    document.getElementById('projectSearch')?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      jumpToSearch();
    });

    const modal = document.getElementById('projectModal');
    const bgLandmarks = Array.from(document.querySelectorAll('body > header, body > section, body > main, body > nav'));
    let lastModalTrigger = null;
    let prevBodyOverflow = '';

    const closeModal = () => {
      if (!modal || !modal.classList.contains('open')) return;
      modal.classList.remove('open');
      document.body.style.overflow = prevBodyOverflow;
      bgLandmarks.forEach((el) => el.removeAttribute('aria-hidden'));
      if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
        lastModalTrigger.focus();
      }
      lastModalTrigger = null;
    };

    const openModal = (idx) => {
      const p = PROJECTS[idx];
      if (!p || !modal) return;
      lastModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.getElementById('modalCat').textContent = p.category || 'Project';
      document.getElementById('modalTitle').textContent = p.title || '';
      document.getElementById('modalSummary').textContent = p.summary || '';
      document.getElementById('modalDetails').textContent = p.details || '';
      document.getElementById('modalImpact').textContent = p.impact ? 'Impact: ' + p.impact : '';
      const tagsEl = document.getElementById('modalTags');
      tagsEl.innerHTML = (p.tech || '').split(',').map(t => t.trim()).filter(Boolean)
        .map(t => '<span class="pill">' + escHtml(t) + '</span>').join('');
      const linksEl = document.getElementById('modalLinks');
      const safeLive = safeHref(p.liveUrl);
      const safeRepo = safeHref(p.repoUrl);
      linksEl.innerHTML =
        (safeLive ? '<a class="btn-primary" target="_blank" rel="noreferrer" data-track="live-demo" href="' + escHtml(safeLive) + '">Live Demo</a>' : '') +
        (safeRepo ? '<a class="btn-secondary" target="_blank" rel="noreferrer" data-track="source-code" href="' + escHtml(safeRepo) + '">Source Code</a>' : '');
      linksEl.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => closeModal()));
      const caseBtn = document.createElement('button');
      caseBtn.type = 'button';
      caseBtn.className = 'btn-secondary';
      caseBtn.setAttribute('data-track', 'case-study-open');
      caseBtn.textContent = 'Full case study →';
      caseBtn.addEventListener('click', () => { closeModal(); openCaseStudy(idx, { push: true }); });
      linksEl.appendChild(caseBtn);
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      bgLandmarks.forEach((el) => el.setAttribute('aria-hidden', 'true'));
      modal.classList.add('open');
      setTimeout(() => document.getElementById('modalClose')?.focus(), 0);
    };

    document.getElementById('projectsGrid')?.addEventListener('click', (e) => {
      const caseLink = e.target.closest('[data-case]');
      if (caseLink) {
        e.preventDefault();
        openCaseStudy(Number(caseLink.getAttribute('data-case')), { push: true });
        return;
      }
      if (e.target.closest('a')) return;
      const card = e.target.closest('.project-card');
      if (card) openModal(Number(card.getAttribute('data-idx')));
    });
    document.getElementById('projectsGrid')?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('a')) return;
      const card = e.target.closest('.project-card');
      if (card) {
        e.preventDefault();
        openModal(Number(card.getAttribute('data-idx')));
      }
    });
    document.getElementById('modalClose')?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    const reelModal = document.getElementById('reelModal');
    const reelVideo = document.getElementById('reelVideo');
    const openReel = () => {
      if (!reelModal) return;
      reelModal.classList.add('open');
      bgLandmarks.forEach((el) => el.setAttribute('aria-hidden', 'true'));
      if (reelVideo && typeof reelVideo.play === 'function') {
        try { const pr = reelVideo.play(); if (pr && typeof pr.catch === 'function') pr.catch(() => {}); } catch (e) {}
      }
      track('reel-open');
      setTimeout(() => document.getElementById('reelClose')?.focus(), 0);
    };
    const closeReel = () => {
      if (!reelModal || !reelModal.classList.contains('open')) return;
      reelModal.classList.remove('open');
      bgLandmarks.forEach((el) => el.removeAttribute('aria-hidden'));
      if (reelVideo) { try { reelVideo.pause(); reelVideo.currentTime = 0; } catch (e) {} }
      document.getElementById('reelOpenBtn')?.focus();
    };
    document.getElementById('reelOpenBtn')?.addEventListener('click', openReel);
    document.getElementById('reelClose')?.addEventListener('click', closeReel);
    reelModal?.addEventListener('click', (e) => { if (e.target === reelModal) closeReel(); });

    const caseEl = document.getElementById('caseStudy');
    const caseBody = document.getElementById('caseBody');
    let caseIndex = -1;
    let casePushed = false;
    let lastCaseTrigger = null;

    const makeEl = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    };

    const appendCaseBlock = (title, value) => {
      const text = String(value || '').trim();
      if (!text) return;
      const block = makeEl('section', 'case-block');
      block.appendChild(makeEl('h3', '', title));
      text.split(/\n{2,}/).forEach((chunk) => block.appendChild(makeEl('p', '', chunk)));
      caseBody.appendChild(block);
    };

    const renderCaseStudy = (p) => {
      if (!caseBody) return;
      caseBody.innerHTML = '';
      caseBody.appendChild(makeEl('p', 'case-eyebrow', p.category || 'Selected Work'));
      const title = makeEl('h1', 'case-title', p.title || 'Project');
      title.id = 'caseTitle';
      caseBody.appendChild(title);
      if (p.summary) caseBody.appendChild(makeEl('p', 'case-lede', p.summary));
      const actions = makeEl('div', 'case-actions');
      const live = safeHref(p.liveUrl);
      const repo = safeHref(p.repoUrl);
      if (live) {
        const a = makeEl('a', 'btn-primary', 'Live demo ↗');
        a.href = live; a.target = '_blank'; a.rel = 'noreferrer'; a.setAttribute('data-track', 'live-demo');
        actions.appendChild(a);
      }
      if (repo) {
        const a = makeEl('a', 'btn-secondary', 'Source code ↗');
        a.href = repo; a.target = '_blank'; a.rel = 'noreferrer'; a.setAttribute('data-track', 'source-code');
        actions.appendChild(a);
      }
      if (actions.childElementCount > 0) caseBody.appendChild(actions);
      const meta = makeEl('div', 'case-meta');
      if (p.role) meta.appendChild(makeEl('span', 'pill', 'Role: ' + p.role));
      (p.tech || '').split(',').map((t) => t.trim()).filter(Boolean).forEach((t) => meta.appendChild(makeEl('span', 'pill', t)));
      if (meta.childElementCount > 0) caseBody.appendChild(meta);
      if (p.imageUrl) {
        const cover = document.createElement('img');
        cover.className = 'case-cover';
        cover.src = p.imageUrl;
        cover.alt = p.imageAlt || p.title || 'Project cover';
        caseBody.appendChild(cover);
      }
      const metrics = Array.isArray(p.metrics) ? p.metrics.filter((m) => m && (m.label || m.value)) : [];
      if (metrics.length > 0) {
        const grid = makeEl('div', 'case-metrics');
        metrics.forEach((m) => {
          const item = makeEl('div', 'case-metric');
          item.appendChild(makeEl('div', 'case-metric-val', m.value || ''));
          item.appendChild(makeEl('div', 'case-metric-lbl', m.label || ''));
          grid.appendChild(item);
        });
        caseBody.appendChild(grid);
      }
      appendCaseBlock('The challenge', p.challenge);
      appendCaseBlock('Process', p.process);
      appendCaseBlock('Outcome', p.outcome);
      appendCaseBlock('Technical notes', p.details);
      const video = safeHref(p.videoUrl);
      if (video && /^https?:/i.test(video)) {
        const vid = document.createElement('video');
        vid.className = 'case-video';
        vid.controls = true; vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'metadata';
        if (p.videoPosterUrl) vid.poster = p.videoPosterUrl;
        const src = document.createElement('source');
        src.src = video; src.type = 'video/mp4';
        vid.appendChild(src);
        vid.appendChild(document.createTextNode('Your browser does not support embedded video.'));
        caseBody.appendChild(vid);
      }
      const gallery = Array.isArray(p.gallery) ? p.gallery.filter((g) => g && g.url) : [];
      if (gallery.length > 0) {
        const grid = makeEl('div', 'case-gallery');
        gallery.forEach((g) => {
          const img = document.createElement('img');
          img.src = g.url; img.alt = g.alt || p.title || 'Project image'; img.loading = 'lazy'; img.decoding = 'async';
          grid.appendChild(img);
        });
        caseBody.appendChild(grid);
      }
      if (PROJECTS.length > 1) {
        const pager = makeEl('nav', 'case-pager');
        pager.setAttribute('aria-label', 'More projects');
        const prev = makeEl('button', 'btn-secondary', '← ' + (PROJECTS[(caseIndex - 1 + PROJECTS.length) % PROJECTS.length].title || 'Previous'));
        prev.type = 'button';
        prev.addEventListener('click', () => openCaseStudy((caseIndex - 1 + PROJECTS.length) % PROJECTS.length, { push: true }));
        const next = makeEl('button', 'btn-secondary next', (PROJECTS[(caseIndex + 1) % PROJECTS.length].title || 'Next') + ' →');
        next.type = 'button';
        next.addEventListener('click', () => openCaseStudy((caseIndex + 1) % PROJECTS.length, { push: true }));
        pager.appendChild(prev);
        pager.appendChild(next);
        caseBody.appendChild(pager);
      }
    };

    const openCaseStudy = (idx, opts) => {
      const p = PROJECTS[idx];
      if (!p || !caseEl || !caseBody) return;
      if (caseIndex === -1) {
        lastCaseTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        caseEl.classList.add('open');
        caseEl.setAttribute('aria-hidden', 'false');
        bgLandmarks.forEach((el) => el.setAttribute('aria-hidden', 'true'));
        document.body.style.overflow = 'hidden';
      }
      caseIndex = idx;
      renderCaseStudy(p);
      caseEl.scrollTop = 0;
      if (opts && opts.push) {
        const targetHash = '#/work/' + p.slug;
        if (location.hash !== targetHash) {
          if (casePushed) history.replaceState({ caseSlug: p.slug }, '', targetHash);
          else { history.pushState({ caseSlug: p.slug }, '', targetHash); casePushed = true; }
        }
      }
      track('case-study-view', { project: p.slug });
      setTimeout(() => document.getElementById('caseBack')?.focus(), 0);
    };

    const closeCaseStudy = (fromHistory) => {
      if (!caseEl || caseIndex === -1) return;
      caseIndex = -1;
      caseEl.classList.remove('open');
      caseEl.setAttribute('aria-hidden', 'true');
      if (caseBody) caseBody.innerHTML = '';
      bgLandmarks.forEach((el) => el.removeAttribute('aria-hidden'));
      document.body.style.overflow = '';
      if (!fromHistory && location.hash.indexOf('#/work/') === 0) {
        if (casePushed) { casePushed = false; history.back(); }
        else history.replaceState(null, '', location.pathname + location.search);
      }
      casePushed = false;
      if (lastCaseTrigger && typeof lastCaseTrigger.focus === 'function') lastCaseTrigger.focus();
      lastCaseTrigger = null;
    };

    const syncRouteFromLocation = () => {
      const match = /^#\\/work\\/([^/?#]+)$/.exec(location.hash);
      if (match) {
        let slug = match[1];
        try { slug = decodeURIComponent(slug); } catch (e) {}
        const idx = PROJECTS.findIndex((p) => p.slug === slug);
        if (idx >= 0) { openCaseStudy(idx, { push: false }); return; }
      }
      closeCaseStudy(true);
    };
    window.addEventListener('popstate', syncRouteFromLocation);
    document.getElementById('caseBack')?.addEventListener('click', () => closeCaseStudy(false));
    document.getElementById('caseClose')?.addEventListener('click', () => closeCaseStudy(false));

    const trapFocus = (container, e) => {
      const focusables = Array.from(container.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
        .filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    document.addEventListener('keydown', (e) => {
      if (reelModal && reelModal.classList.contains('open')) {
        if (e.key === 'Escape') { e.preventDefault(); closeReel(); return; }
        if (e.key === 'Tab') { trapFocus(reelModal, e); return; }
      }
      if (caseIndex !== -1) {
        if (e.key === 'Escape') { e.preventDefault(); closeCaseStudy(false); return; }
        if (e.key === 'Tab') { trapFocus(caseEl, e); return; }
        if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && PROJECTS.length > 1) {
          const tag = (document.activeElement && document.activeElement.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          e.preventDefault();
          const step = e.key === 'ArrowRight' ? 1 : -1;
          openCaseStudy((caseIndex + step + PROJECTS.length) % PROJECTS.length, { push: true });
        }
        return;
      }
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') trapFocus(modal, e);
    });

    (function initReveal() {
      if (!root.classList.contains('js-reveal')) return;
      const targets = Array.from(document.querySelectorAll('.section, .contact-box'));
      targets.forEach((el) => el.classList.add('reveal'));
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      targets.forEach((el) => io.observe(el));
    })();

    syncRouteFromLocation();
  </script>
</body>
</html>`;
}
