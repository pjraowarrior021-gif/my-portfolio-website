import type { PortfolioData, PortfolioSectionId, ProjectItem } from '../types/portfolio';
import { escapeHtml, safeImageUrl, safeTransitionName, safeUrl } from './sanitize';

const esc = escapeHtml;

function icon(path: string, size = 16): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export const ICONS = {
  arrowUpRight: icon('<path d="M7 17 17 7"/><path d="M7 7h10v10"/>'),
  fileDown: icon('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>'),
  calendar: icon('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  play: icon('<path d="m6 3 14 9-14 9z"/>'),
  mapPin: icon('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>', 14),
  send: icon('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>', 14),
  github: icon('<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>', 13),
  linkedin: icon('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>', 13),
  globe: icon('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/>', 13),
  x: icon('<path d="M18 6 6 18M6 6l12 12"/>'),
  arrowLeft: icon('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', 14),
  arrowRight: icon('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 14),
  external: icon('<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>', 14),
};

export interface ExportRenderContext {
  data: PortfolioData;
  bundle: boolean;
  slugFor: (id: string, title: string) => string;
  accent: string;
  worldSnapshotSrc?: string | null;
  liveShaderHero?: boolean;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isHttp(value: string | null): value is string {
  return Boolean(value && /^https?:\/\//i.test(value));
}

export function splitList(value: string | undefined, limit?: number): string[] {
  const items = (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return typeof limit === 'number' ? items.slice(0, limit) : items;
}

export function hasFullCase(project: ProjectItem): boolean {
  return Boolean(
    (project.challenge || '').trim() || (project.process || '').trim() || (project.outcome || '').trim()
  );
}

function getHidden(data: PortfolioData): Set<PortfolioSectionId> {
  return new Set<PortfolioSectionId>(data.hiddenSections ?? []);
}

function getProof(data: PortfolioData) {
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
  return { clients, press, show: clients.length > 0 || press.length > 0 };
}

export interface SectionVisibility {
  proof: boolean;
  projects: boolean;
  skills: boolean;
  experience: boolean;
  education: boolean;
  certifications: boolean;
  testimonials: boolean;
}

export function getVisibility(data: PortfolioData): SectionVisibility {
  const hidden = getHidden(data);
  return {
    proof: getProof(data).show,
    projects: !hidden.has('projects') && data.projects.length > 0,
    skills: !hidden.has('skills') && data.skills.length > 0,
    experience: !hidden.has('experience') && data.experience.length > 0,
    education: !hidden.has('education') && data.education.length > 0,
    certifications: !hidden.has('certifications') && data.certifications.length > 0,
    testimonials: !hidden.has('testimonials') && data.testimonials.length > 0,
  };
}

export function buildSiteHeader(ctx: ExportRenderContext): string {
  const { data } = ctx;
  const name = data.profile.name.trim() || 'Your Name';
  const initials = getInitials(name);
  const visible = getVisibility(data);
  return `<header class="site-header">
  <div class="wrap nav-inner">
    <a href="#top" class="brand" aria-label="${esc(name)} home">
      <span class="brand-mark" aria-hidden="true">${esc(initials)}</span>
      <span class="brand-rule" aria-hidden="true"></span>
      <span class="brand-name">${esc(name)}</span>
    </a>
    <div class="nav-right">
      <nav class="nav-links" aria-label="Portfolio sections">
        ${visible.projects ? '<a href="#work">Work</a>' : ''}
        ${visible.experience || visible.education || visible.certifications ? '<a href="#experience">Experience</a>' : ''}
        ${visible.skills ? '<a href="#skills">Skills</a>' : ''}
        ${visible.proof ? '<a href="#proof">Clients</a>' : ''}
        <a href="#contact">Contact</a>
      </nav>
      <button id="themeToggle" class="theme-btn" type="button" aria-label="Toggle color theme">Theme</button>
    </div>
  </div>
</header>`;
}

export function buildHeroSection(ctx: ExportRenderContext): string {
  const { data } = ctx;
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';
  const headline = data.profile.headline.trim() || `Hi, I'm ${name}.`;
  const initials = getInitials(name);
  const hidden = getHidden(data);
  const showStats = !hidden.has('stats') && data.stats.length > 0;
  const showProjects = !hidden.has('projects') && data.projects.length > 0;

  const avatar = safeImageUrl(data.profile.avatarUrl);
  const avatarAlt = data.profile.avatarAlt?.trim() || name;
  const bookingRaw = safeUrl(data.profile.bookingUrl);
  const booking = isHttp(bookingRaw) ? bookingRaw : null;
  const reelRaw = safeUrl(data.profile.reelUrl);
  const reel = isHttp(reelRaw) ? reelRaw : null;
  const github = safeUrl(data.socials.github);
  const linkedin = safeUrl(data.socials.linkedin);
  const twitter = safeUrl(data.socials.twitter);
  const dribbble = safeUrl(data.socials.dribbble);
  const website = safeUrl(data.socials.website);

  const metaItems = [
    data.profile.location ? `<span>${ICONS.mapPin}${esc(data.profile.location)}</span>` : '',
    isHttp(github) ? `<a href="${esc(github)}" target="_blank" rel="noopener noreferrer">GitHub</a>` : '',
    isHttp(linkedin) ? `<a href="${esc(linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : '',
    isHttp(twitter) ? `<a href="${esc(twitter)}" target="_blank" rel="noopener noreferrer">X</a>` : '',
    isHttp(dribbble) ? `<a href="${esc(dribbble)}" target="_blank" rel="noopener noreferrer">Dribbble</a>` : '',
    isHttp(website) ? `<a href="${esc(website)}" target="_blank" rel="noopener noreferrer">Website</a>` : '',
  ]
    .filter(Boolean)
    .join('');

  const portraitCls = ctx.liveShaderHero ? 'portrait shader-hero' : 'portrait';
  const portraitId = ctx.liveShaderHero ? ' id="liveShaderHero"' : '';
  const portrait = ctx.worldSnapshotSrc
    ? `<div${portraitId} class="${portraitCls}"><img src="${esc(ctx.worldSnapshotSrc)}" alt="${esc(`${name} 3D stage snapshot`)}" width="480" height="600" /></div>`
    : avatar
      ? `<div${portraitId} class="${portraitCls}"><img src="${esc(avatar)}" alt="${esc(avatarAlt)}" width="480" height="380" /></div>`
    : `<div${portraitId} class="${portraitCls}">
        <div class="portrait-fallback">
          <p class="portrait-loc">${esc(data.profile.location || 'Portfolio')}</p>
          <span class="portrait-monogram" aria-hidden="true">${esc(initials)}</span>
          <div class="portrait-foot">
            <p class="portrait-name">${esc(name)}</p>
            <p class="portrait-role">${esc(role)}</p>
          </div>
        </div>
      </div>`;

  const statsHtml = showStats
    ? `<div class="stats-bar">${data.stats
        .map(
          (stat) =>
            `<div class="stat"><p class="stat-value">${esc(stat.value)}</p><p class="stat-label">${esc(stat.label)}</p></div>`
        )
        .join('')}</div>`
    : '';

  return `<section id="top" class="hero">
  <div class="wrap">
    <div class="hero-grid">
      <div>
        ${data.profile.availability ? `<p class="avail">${esc(data.profile.availability)}</p>` : ''}
        <p class="role">${esc(role)}</p>
        <h1 class="hero-title">${esc(headline)}</h1>
        ${data.profile.tagline ? `<p class="hero-lede">${esc(data.profile.tagline)}</p>` : ''}
        <div class="actions">
          ${showProjects ? `<a href="#work" class="btn-primary">View work${ICONS.arrowUpRight}</a>` : ''}
          <button id="printResumeBtn" type="button" class="link-action" data-track="resume-pdf">${ICONS.fileDown}Save resume</button>
          ${booking ? `<a href="${esc(booking)}" target="_blank" rel="noopener noreferrer" class="link-action" data-track="booking-click">${ICONS.calendar}Book a call</a>` : ''}
          ${reel ? `<button id="reelOpenBtn" type="button" class="link-action" data-track="reel-open">${ICONS.play}Watch reel</button>` : ''}
        </div>
        ${metaItems ? `<div class="meta-row">${metaItems}</div>` : ''}
      </div>
      ${portrait}
    </div>
    ${statsHtml}
  </div>
</section>`;
}

function buildProofSection(data: PortfolioData): string {
  const { clients, press, show } = getProof(data);
  if (!show) return '';
  return `<section id="proof" class="section reveal" aria-label="Clients and press">
  <div class="wrap section-inner">
    ${
      clients.length > 0
        ? `<div class="proof-grid">
            <div class="proof-head">
              <h2 class="proof-title">Clients &amp; collaborators</h2>
              <p class="proof-note">Teams and studios I have worked with.</p>
            </div>
            <ul class="client-list">${clients
              .map((client) => {
                const label = esc(client.name);
                const inner = isHttp(client.url)
                  ? `<a href="${esc(client.url)}" target="_blank" rel="noopener noreferrer">${label}${ICONS.arrowUpRight}</a>`
                  : `<span>${label}</span>`;
                return `<li>${inner}</li>`;
              })
              .join('')}</ul>
          </div>`
        : ''
    }
    ${
      press.length > 0
        ? `<div class="press-group">
            <div class="press-head">
              <h2 class="proof-title">Press &amp; recognition</h2>
              <span class="press-count">${press.length} ${press.length === 1 ? 'mention' : 'mentions'}</span>
            </div>
            <ul class="press-list">${press
              .map((item) => {
                const meta = [item.outlet, item.year].filter(Boolean).map(esc).join(', ');
                const title = esc(item.title || 'Feature');
                const inner = isHttp(item.url)
                  ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${title}${ICONS.arrowUpRight}</a>`
                  : title;
                return `<li><p class="press-meta">${meta}</p><p class="press-title">${inner}</p></li>`;
              })
              .join('')}</ul>
          </div>`
        : ''
    }
  </div>
</section>`;
}

function buildWorkSection(ctx: ExportRenderContext): string {
  const { data, bundle, slugFor } = ctx;
  if (!getVisibility(data).projects) return '';
  const categories = Array.from(new Set(data.projects.map((p) => p.category.trim()).filter(Boolean)));
  const filters =
    categories.length > 1
      ? `<div class="filters" id="filterBar" role="group" aria-label="Filter projects by category">
          <button type="button" class="filter-btn active" data-cat="All" aria-pressed="true">All</button>
          ${categories
            .map(
              (cat) =>
                `<button type="button" class="filter-btn" data-cat="${esc(cat)}" aria-pressed="false">${esc(cat)}</button>`
            )
            .join('')}
        </div>`
      : '';

  const cards = data.projects
    .map((project, idx) => {
      const cover = safeImageUrl(project.imageUrl);
      const tags = splitList(project.tech, 5);
      const slug = slugFor(project.id, project.title);
      const searchText = [project.title, project.category, project.summary, project.tech].join(' ').toLowerCase();
      const caseLabel = hasFullCase(project) ? 'Case study' : 'Details';
      const caseLink = bundle
        ? `<a class="project-case" href="./projects/${esc(slug)}.html" data-track="case-study-open">Case study</a>`
        : `<a class="project-case" href="#/work/${esc(slug)}" data-case="${idx}" data-track="case-study-open">${caseLabel}</a>`;
      const titleHtml = bundle
        ? esc(project.title)
        : `<button type="button" class="project-title-btn" data-modal="${idx}">${esc(project.title)}</button>`;
      const vtMedia = bundle ? ` style="view-transition-name:project-${esc(safeTransitionName(slug))}-media"` : '';
      const vtTitle = bundle ? ` style="view-transition-name:project-${esc(safeTransitionName(slug))}-title"` : '';
      return `<article class="project-card" data-cat="${esc(project.category.trim())}" data-idx="${idx}" data-slug="${esc(slug)}" data-search="${esc(searchText)}">
        <div class="project-head">
          <span class="project-meta"><span class="tabular-nums">${String(idx + 1).padStart(2, '0')}</span><span class="sep" aria-hidden="true">/</span><span class="project-cat">${esc(project.category || 'Project')}</span></span>
          ${caseLink}
        </div>
        ${cover ? `<div class="project-cover"${vtMedia}><img src="${esc(cover)}" alt="${esc(project.imageAlt?.trim() || project.title || 'Project cover')}" loading="lazy" decoding="async" width="800" height="500" /></div>` : ''}
        <div class="project-body${cover ? '' : ' no-cover'}">
          <h3 class="project-title"${vtTitle}>${titleHtml}</h3>
          ${project.summary ? `<p class="project-summary">${esc(project.summary)}</p>` : ''}
          ${project.impact ? `<p class="project-impact">${esc(project.impact)}</p>` : ''}
          ${tags.length > 0 ? `<p class="project-tags">${esc(tags.join(', '))}</p>` : ''}
        </div>
      </article>`;
    })
    .join('');

  return `<section id="work" class="section reveal">
  <div class="wrap section-inner">
    <div class="work-head">
      <h2 class="section-title">Selected work</h2>
      <div class="work-tools">
        ${filters}
        <input id="projectSearch" class="work-search" type="search" placeholder="Search projects" aria-label="Search projects" autocomplete="off" />
      </div>
    </div>
    <div class="work-grid" id="workGrid">${cards}</div>
    <p id="searchEmpty" class="empty-note" hidden>No projects match that search.</p>
  </div>
</section>`;
}

function buildSkillsSection(data: PortfolioData): string {
  if (!getVisibility(data).skills) return '';
  const rows = data.skills
    .map(
      (group) =>
        `<div class="skill-row"><p class="skill-cat">${esc(group.category)}</p><p class="skill-items">${esc(
          splitList(group.items).join(', ')
        )}</p></div>`
    )
    .join('');
  return `<section id="skills" class="section reveal">
  <div class="wrap section-inner split-grid">
    <div class="split-intro">
      <h2 class="section-title">Skills</h2>
      <p class="section-caption">Tools and practices I reach for most.</p>
    </div>
    <div class="split-main">${rows}</div>
  </div>
</section>`;
}

function buildExperienceSection(data: PortfolioData): string {
  const visible = getVisibility(data);
  const hasExperienceBlock = visible.experience || visible.education || visible.certifications;
  if (!hasExperienceBlock) return '';

  const experienceHtml = visible.experience
    ? data.experience
        .map((exp) => {
          const highlights = (exp.highlights || '')
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);
          return `<div class="exp-item">
            <div class="exp-head">
              <div>
                <h3 class="exp-role">${esc(exp.role)}</h3>
                <p class="exp-org"><span>${esc(exp.company)}</span>${
                  exp.location
                    ? `<span class="sep" aria-hidden="true">/</span><span class="loc">${esc(exp.location)}</span>`
                    : ''
                }</p>
              </div>
              <p class="exp-period">${esc(exp.period)}</p>
            </div>
            ${
              highlights.length > 0
                ? `<ul class="exp-list">${highlights.map((line) => `<li><span>${esc(line)}</span></li>`).join('')}</ul>`
                : ''
            }
          </div>`;
        })
        .join('')
    : '';

  const educationHtml = visible.education
    ? `<div>
        <h3 class="cred-heading">Education</h3>
        ${data.education
          .map(
            (ed) => `<div class="cred-item">
              <h4 class="cred-title">${esc(ed.degree)}</h4>
              <p class="cred-meta">${esc(ed.school)}${ed.period ? `, ${esc(ed.period)}` : ''}</p>
              ${ed.details ? `<p class="cred-detail">${esc(ed.details)}</p>` : ''}
            </div>`
          )
          .join('')}
      </div>`
    : '';

  const certsHtml = visible.certifications
    ? `<div>
        <h3 class="cred-heading">Certifications</h3>
        ${data.certifications
          .map((cert) => {
            const safeCert = safeUrl(cert.url);
            return `<div class="cred-item">
              <h4 class="cred-title">${esc(cert.name)}</h4>
              <p class="cred-meta">${esc(cert.issuer)}${cert.year ? `, ${esc(cert.year)}` : ''}</p>
              ${
                isHttp(safeCert)
                  ? `<a class="cred-link" href="${esc(safeCert)}" target="_blank" rel="noopener noreferrer">Verify credential${ICONS.arrowUpRight}</a>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </div>`
    : '';

  const credentialsHtml =
    educationHtml || certsHtml
      ? `<div class="credentials${visible.experience ? '' : ' standalone'}">${educationHtml}${certsHtml}</div>`
      : '';

  return `<section id="experience" class="section reveal">
  <div class="wrap section-inner split-grid">
    <div class="split-intro">
      <h2 class="section-title">Experience</h2>
      <p class="section-caption">Where I have worked and what I studied.</p>
    </div>
    <div class="split-main">${experienceHtml}${credentialsHtml}</div>
  </div>
</section>`;
}

function buildTestimonialsSection(data: PortfolioData): string {
  if (!getVisibility(data).testimonials) return '';
  const quotes = data.testimonials
    .map(
      (item) => `<blockquote class="quote">
        <p>${esc(item.quote)}</p>
        <footer>${esc(item.author)}${item.role ? `, ${esc(item.role)}` : ''}</footer>
      </blockquote>`
    )
    .join('');
  return `<section class="section reveal">
  <div class="wrap section-inner split-grid">
    <div class="split-intro">
      <h2 class="section-title">In their words</h2>
    </div>
    <div class="split-main quote-grid">${quotes}</div>
  </div>
</section>`;
}

function buildContactSection(ctx: ExportRenderContext): string {
  const { data } = ctx;
  const name = data.profile.name.trim() || 'Your Name';
  const email = data.profile.email.trim();
  const bookingRaw = safeUrl(data.profile.bookingUrl);
  const booking = isHttp(bookingRaw) ? bookingRaw : null;
  const resumeRaw = safeUrl(data.profile.resumeUrl);
  const resume = isHttp(resumeRaw) ? resumeRaw : null;
  const github = safeUrl(data.socials.github);
  const linkedin = safeUrl(data.socials.linkedin);
  const website = safeUrl(data.socials.website);

  const footerLinks = [
    isHttp(github)
      ? `<a href="${esc(github)}" target="_blank" rel="noopener noreferrer">${ICONS.github}GitHub</a>`
      : '',
    isHttp(linkedin)
      ? `<a href="${esc(linkedin)}" target="_blank" rel="noopener noreferrer">${ICONS.linkedin}LinkedIn</a>`
      : '',
    isHttp(website)
      ? `<a href="${esc(website)}" target="_blank" rel="noopener noreferrer">${ICONS.globe}Website</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  return `<footer id="contact" class="contact-section reveal">
  <div class="wrap">
    <div class="contact-grid">
      <div class="contact-info">
        <h2 class="contact-title">Say hello.</h2>
        <p class="contact-lede">Tell me what you are building and when you need it. I read every note that comes through.</p>
        ${
          email
            ? `<p class="email-label">Email</p>
               <div class="email-row">
                 <a class="email-link" href="mailto:${esc(email)}" data-track="email-click">${esc(email)}</a>
                 <button id="copyEmailBtn" type="button" class="copy-btn" data-email="${esc(email)}" data-track="copy-email">Copy email</button>
                 <span id="copyStatus" class="sr-only" role="status" aria-live="polite"></span>
               </div>`
            : ''
        }
        ${
          booking || resume
            ? `<div class="contact-links">
                ${booking ? `<a href="${esc(booking)}" target="_blank" rel="noopener noreferrer" class="text-link accent" data-track="booking-click">${ICONS.calendar}Book a call</a>` : ''}
                ${resume ? `<a href="${esc(resume)}" target="_blank" rel="noopener noreferrer" class="text-link" data-track="resume-link">${ICONS.fileDown}Resume</a>` : ''}
              </div>`
            : ''
        }
      </div>
      <form id="contactForm" class="contact-form form-stack">
        <div class="form-row">
          <label class="field" for="cfName">
            <span class="field-label">Name</span>
            <input id="cfName" class="field-input" name="name" required placeholder="Your name" autocomplete="name" />
          </label>
          <label class="field" for="cfEmail">
            <span class="field-label">Email</span>
            <input id="cfEmail" class="field-input" name="email" type="email" required placeholder="you@example.com" autocomplete="email" />
          </label>
        </div>
        <label class="field" for="cfMsg">
          <span class="field-label">Message</span>
          <textarea id="cfMsg" class="field-input" name="message" required rows="4" placeholder="A few lines about the project, timeline, and budget."></textarea>
        </label>
        <div class="form-actions">
          <button type="submit" class="btn-primary">${ICONS.send}Send message</button>
          <span id="cfStatus" class="form-status" role="status" aria-live="polite"></span>
        </div>
      </form>
    </div>
    <div class="footer-row">
      <p>&copy; ${new Date().getFullYear()} ${esc(name)}</p>
      ${footerLinks ? `<div class="footer-links">${footerLinks}</div>` : ''}
    </div>
  </div>
</footer>`;
}

function buildNotesSection(data: PortfolioData): string {
  const hidden = getHidden(data);
  const notes = (data.notes ?? []).filter((n) => n.title.trim());
  if (hidden.has('notes') || notes.length === 0) return '';
  const items = notes
    .map((note) => {
      const safe = safeUrl(note.url);
      const titleHtml = isHttp(safe)
        ? `<a href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(note.title)}</a>`
        : esc(note.title);
      const tags = splitList(note.tags).join(', ');
      return `<li>
        <p class="note-date">${esc(note.date || '')}</p>
        <div>
          <h3 class="note-title">${titleHtml}</h3>
          ${note.summary ? `<p class="note-summary">${esc(note.summary)}</p>` : ''}
          ${tags ? `<p class="note-tags">${esc(tags)}</p>` : ''}
        </div>
      </li>`;
    })
    .join('');
  return `<section id="notes" class="section reveal" aria-label="Writing and notes">
  <div class="wrap section-inner">
    <h2 class="section-title">Writing &amp; notes</h2>
    <ul class="notes-list">${items}</ul>
  </div>
</section>`;
}

export function buildMainContent(ctx: ExportRenderContext): string {
  const { data } = ctx;
  return `<main id="main-content" class="wrap" tabindex="-1">
  ${
    data.profile.bio
      ? `<section class="section reveal" aria-label="About">
          <div class="section-inner about-grid">
            <h2 class="label">About</h2>
            <p class="about-text">${esc(data.profile.bio)}</p>
          </div>
        </section>`
      : ''
  }
  ${buildProofSection(data)}
  ${buildWorkSection(ctx)}
  ${buildNotesSection(data)}
  ${buildSkillsSection(data)}
  ${buildExperienceSection(data)}
  ${buildTestimonialsSection(data)}
  ${buildContactSection(ctx)}
</main>`;
}

export function buildMobileNav(data: PortfolioData): string {
  const visible = getVisibility(data);
  return `<nav class="mobile-nav" aria-label="Mobile quick navigation">
  <a href="#top">Top</a>
  ${visible.projects ? '<a href="#work">Work</a>' : ''}
  ${visible.skills ? '<a href="#skills">Skills</a>' : ''}
  ${visible.experience || visible.education || visible.certifications ? '<a href="#experience">Experience</a>' : ''}
  <a href="#contact">Contact</a>
</nav>`;
}
