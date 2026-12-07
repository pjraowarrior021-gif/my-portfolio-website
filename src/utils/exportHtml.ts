import type { PortfolioData } from '../types/portfolio';
import { getContrastForeground } from './color';
import { buildSvgFaviconDataUrl } from './image';
import { THEME_TOKENS } from './themeTokens';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function generateStandaloneHtml(data: PortfolioData): string {
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';
  const headline = data.profile.headline.trim() || `Hi, I'm ${name}.`;
  const accent = data.accentColor || '#2563eb';
  const initials = getInitials(name);
  const faviconUrl = buildSvgFaviconDataUrl(name, accent);
  const endpoint = (data.profile.contactFormEndpoint || '').trim();
  const tokens = THEME_TOKENS[data.theme] ?? THEME_TOKENS.obsidian;
  const accentFg = getContrastForeground(accent);
  const isSwiss = tokens.id === 'swiss';
  const isTerminal = tokens.isMono;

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

  const projectsJson = JSON.stringify(data.projects).replace(/</g, '\\u003c');
  const skillsJson = JSON.stringify(flatSkills).replace(/</g, '\\u003c');

  const statsHtml =
    data.stats.length > 0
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
    data.projects.length > 0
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
          <div class="grid-2" id="projectsGrid" style="display:none">
            ${data.projects
              .map((p, idx) => {
                const tags = p.tech
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .slice(0, 5);
                return `<article class="card tilt-card project-card" data-cat="${esc(p.category.trim())}" data-idx="${idx}" tabindex="0" role="button">
                  <div class="project-cover">
                    ${
                      p.imageUrl
                        ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" class="project-img" />`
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
                      ${p.liveUrl ? `<a href="${esc(p.liveUrl)}" target="_blank" rel="noreferrer" onclick="event.stopPropagation()">Live Demo</a>` : ''}
                      ${p.repoUrl ? `<a href="${esc(p.repoUrl)}" target="_blank" rel="noreferrer" onclick="event.stopPropagation()">Source Code</a>` : ''}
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
    data.profile.bio || data.skills.length > 0
      ? `<section id="skills" class="section about-grid">
          ${
            data.profile.bio
              ? `<div class="about-col"><h2>About</h2><p class="muted pre-line">${esc(data.profile.bio)}</p></div>`
              : ''
          }
          ${
            data.skills.length > 0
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
    data.experience.length > 0 || data.education.length > 0 || data.certifications.length > 0
      ? `<section id="experience" class="section">
          ${
            data.experience.length > 0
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
            data.education.length > 0 || data.certifications.length > 0
              ? `<div class="grid-2" style="margin-top:1.5rem">
                  ${data.education
                    .map(
                      (ed) =>
                        `<div class="card"><div class="skill-cat">Education</div><h3>${esc(
                          ed.degree
                        )}</h3><p class="muted">${esc(ed.school)} • ${esc(ed.period)}</p>${
                          ed.details ? `<p class="subtle">${esc(ed.details)}</p>` : ''
                        }</div>`
                    )
                    .join('')}
                  ${data.certifications
                    .map(
                      (c) =>
                        `<div class="card"><div class="skill-cat">Certification</div><h3>${esc(
                          c.name
                        )}</h3><p class="muted">${esc(c.issuer)} • ${esc(c.year)}</p></div>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </section>`
      : '';

  const testimonialsHtml =
    data.testimonials.length > 0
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
  <title>${esc(name)} — ${esc(role)}</title>
  <meta name="description" content="${esc(data.profile.tagline || headline)}" />
  <meta property="og:title" content="${esc(name)} — ${esc(role)}" />
  <meta property="og:description" content="${esc(data.profile.tagline || headline)}" />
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
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 50; display: none; align-items: center; justify-content: center;
      background: rgba(0,0,0,0.72); backdrop-filter: blur(4px); padding: 1rem;
    }
    .modal-backdrop.open { display: flex; }
    .modal-card { max-width: 560px; width: 100%; background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 1.5rem; }
    @media (max-width: 640px) {
      .nav-links a.hide-sm { display: none; }
      .mobile-pill-nav { display: flex; }
    }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
  </style>
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a href="#top" class="brand"><span class="monogram">${esc(initials)}</span><span>${esc(name)}</span></a>
      <nav class="nav-links">
        ${data.projects.length > 0 ? `<a href="#projects" class="hide-sm">Projects</a>` : ''}
        ${data.experience.length > 0 ? `<a href="#experience" class="hide-sm">Experience</a>` : ''}
        ${data.skills.length > 0 ? `<a href="#skills" class="hide-sm">Skills</a>` : ''}
        <button id="themeToggle" class="btn-secondary" style="padding:0.35rem 0.7rem;font-size:0.78rem" aria-label="Toggle color theme">Theme</button>
      </nav>
    </div>
  </header>

  <section id="top" class="hero-stage">
    <div class="container hero-content">
      <div class="hero-grid">
        <div class="hero-copy">
          ${
            data.profile.availability
              ? `<div class="badge"><span class="badge-dot"></span><span>${esc(data.profile.availability)}</span></div>`
              : ''
          }
          <p class="role-label">${esc(role)}</p>
          <h1>${esc(headline)}</h1>
          ${data.profile.tagline ? `<p class="muted">${esc(data.profile.tagline)}</p>` : ''}
          <div class="cta-row">
            ${data.projects.length > 0 ? `<a href="#projects" class="btn-primary">Explore Selected Work</a>` : ''}
            ${
              data.profile.email
                ? `<button id="copyEmailBtn" class="btn-secondary" data-email="${esc(data.profile.email)}">Copy Email</button>`
                : ''
            }
            <button id="printResumeBtn" type="button" class="btn-secondary">PDF Resume</button>
          </div>
          <div class="social-row">
            ${data.profile.location ? `<span>${esc(data.profile.location)}</span>` : ''}
            ${data.socials.github ? `<a href="${esc(data.socials.github)}" target="_blank" rel="noreferrer">GitHub</a>` : ''}
            ${data.socials.linkedin ? `<a href="${esc(data.socials.linkedin)}" target="_blank" rel="noreferrer">LinkedIn</a>` : ''}
            ${data.socials.twitter ? `<a href="${esc(data.socials.twitter)}" target="_blank" rel="noreferrer">X / Twitter</a>` : ''}
            ${data.socials.website ? `<a href="${esc(data.socials.website)}" target="_blank" rel="noreferrer">Website</a>` : ''}
          </div>
        </div>
        <div class="hero-canvas-box">
          <canvas id="heroCanvas" aria-hidden="true"></canvas>
        </div>
      </div>
      ${statsHtml}
    </div>
  </section>

  <main class="container">
    ${projectsHtml}
    ${skillsHtml}
    ${experienceHtml}
    ${testimonialsHtml}

    <footer id="contact" class="contact-box">
      <h2>Let’s work together.</h2>
      <p class="muted" style="max-width:440px;margin:0 auto 1.25rem">
        ${data.profile.email ? 'Send a message directly or reach out via email.' : 'Connect via the links above.'}
      </p>
      <form id="contactForm" style="max-width:460px;margin:0 auto 1.25rem;display:flex;flex-direction:column;gap:0.65rem;text-align:left">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem">
          <input id="cfName" required placeholder="Your Name" style="padding:0.6rem 0.75rem;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text);font:inherit;font-size:0.85rem" />
          <input id="cfEmail" required type="email" placeholder="Your Email" style="padding:0.6rem 0.75rem;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text);font:inherit;font-size:0.85rem" />
        </div>
        <textarea id="cfMsg" required rows="3" placeholder="Tell me about your project or role..." style="padding:0.6rem 0.75rem;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text);font:inherit;font-size:0.85rem;resize:vertical"></textarea>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.65rem">
          <button type="submit" class="btn-primary">Send Message</button>
          <span id="cfStatus" class="subtle"></span>
        </div>
      </form>
      ${
        data.profile.email
          ? `<a href="mailto:${esc(data.profile.email)}" class="btn-secondary">${esc(data.profile.email)}</a>`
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
      <div id="modalLinks" style="display:flex;gap:0.75rem"></div>
    </div>
  </div>

  <script>
    const PROJECTS = ${projectsJson};
    const SKILLS = ${skillsJson};
    const ACCENT = ${JSON.stringify(accent)};
    const FORM_ENDPOINT = ${JSON.stringify(endpoint)};
    const OWNER_EMAIL = ${JSON.stringify(data.profile.email || '')};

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
          '</span><span class="cover-badge">' + (p.category || 'BUILD').replace(/</g,'&lt;') + '</span></div></div>' +
          '<div class="project-body"><h3>' + (p.title || '').replace(/</g,'&lt;') + '</h3><p class="muted" style="font-size:0.82rem">' +
          (p.summary || '').replace(/</g,'&lt;') + '</p>' +
          (p.impact ? '<p class="impact-line">' + p.impact.replace(/</g,'&lt;') + '</p>' : '') + '</div>';
        el.addEventListener('click', () => {
          if (idx === active) openModal(idx);
          else { active = idx; layout(); }
        });
        stage.appendChild(el);
        const dot = document.createElement('button');
        dot.className = 'deck-dot';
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

    document.getElementById('btnProjGrid')?.addEventListener('click', () => {
      document.getElementById('projectsGrid').style.display = 'grid';
      document.getElementById('projectsDeckWrap').style.display = 'none';
      document.getElementById('btnProjGrid').classList.add('active');
      document.getElementById('btnProjDeck').classList.remove('active');
    });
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

    document.getElementById('filterBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      const cat = btn.getAttribute('data-cat');
      document.querySelectorAll('#filterBar .filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.project-card').forEach((card) => {
        const show = cat === 'All' || card.getAttribute('data-cat') === cat;
        card.style.display = show ? 'flex' : 'none';
      });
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
        .map(t => '<span class="pill">' + t.replace(/</g, '&lt;') + '</span>').join('');
      const linksEl = document.getElementById('modalLinks');
      linksEl.innerHTML =
        (p.liveUrl ? '<a class="btn-primary" target="_blank" rel="noreferrer" href="' + encodeURI(p.liveUrl) + '">Live Demo</a>' : '') +
        (p.repoUrl ? '<a class="btn-secondary" target="_blank" rel="noreferrer" href="' + encodeURI(p.repoUrl) + '">Source Code</a>' : '');
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      bgLandmarks.forEach((el) => el.setAttribute('aria-hidden', 'true'));
      modal.classList.add('open');
      setTimeout(() => document.getElementById('modalClose')?.focus(), 0);
    };

    document.getElementById('projectsGrid')?.addEventListener('click', (e) => {
      const card = e.target.closest('.project-card');
      if (card) openModal(Number(card.getAttribute('data-idx')));
    });
    document.getElementById('projectsGrid')?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.project-card');
      if (card) {
        e.preventDefault();
        openModal(Number(card.getAttribute('data-idx')));
      }
    });
    document.getElementById('modalClose')?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = Array.from(modal.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
          .filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  </script>
</body>
</html>`;
}
