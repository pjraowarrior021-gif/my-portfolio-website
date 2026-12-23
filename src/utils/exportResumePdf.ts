import type { PortfolioData } from '../types/portfolio';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Open a clean, ATS-friendly, print-optimized resume window and trigger PDF print dialog.
 */
export function openPrintableResume(data: PortfolioData): void {
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || '';
  const contactParts = [
    data.profile.location,
    data.profile.email,
    data.socials.website,
    data.socials.github,
    data.socials.linkedin,
  ].filter(Boolean);

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(name)} · Resume</title>
  <style>
    @page { size: A4; margin: 14mm 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Schibsted Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif;
      color: #1B1915; background: #fff; margin: 0; padding: 24px;
      font-size: 10.5pt; line-height: 1.48; max-width: 800px; margin-inline: auto;
      -webkit-font-smoothing: antialiased;
    }
    h1 { font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-weight: 500; font-size: 24pt; margin: 0 0 2px; letter-spacing: -0.025em; line-height: 1.08; }
    .role { font-size: 10.5pt; font-weight: 500; color: #4A453B; margin: 0 0 6px; }
    .contact { font-size: 9pt; color: #5E574B; margin-bottom: 16px; display: flex; flex-wrap: wrap; gap: 4px 10px; }
    h2 {
      font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-weight: 500; font-size: 13pt; line-height: 1.2;
      border-bottom: 1px solid #1B1915; padding-bottom: 3px; margin: 16px 0 8px;
    }
    .entry { margin-bottom: 10px; }
    .entry-head { display: flex; justify-content: space-between; gap: 12px; font-weight: 600; }
    .entry-sub { color: #5E574B; font-size: 9.5pt; margin-bottom: 3px; }
    ul { margin: 4px 0 0; padding-left: 16px; }
    li { margin-bottom: 2px; }
    .skill-row { margin-bottom: 4px; }
    .print-bar {
      display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 16px;
      padding-bottom: 12px; border-bottom: 1px solid #D8D0C0;
    }
    .print-btn {
      background: #1B1915; color: #fff; border: 0; border-radius: 2px;
      padding: 7px 14px; font: inherit; font-size: 9.5pt; font-weight: 500; cursor: pointer;
    }
    .print-btn:hover { opacity: 0.9; }
    .print-btn:focus-visible { outline: 2px solid #B33A1B; outline-offset: 2px; }
    @media print { .print-bar { display: none; } body { padding: 0; max-width: none; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="print-btn" onclick="window.print()">Save as PDF or print</button>
  </div>
  <h1>${esc(name)}</h1>
  ${role ? `<div class="role">${esc(role)}</div>` : ''}
  <div class="contact">${contactParts.map((p) => `<span>${esc(p)}</span>`).join(' · ')}</div>

  ${data.profile.bio ? `<h2>Summary</h2><p>${esc(data.profile.bio)}</p>` : ''}

  ${
    data.experience.length > 0
      ? `<h2>Experience</h2>${data.experience
          .map(
            (e) => `<div class="entry">
              <div class="entry-head"><span>${esc(e.role)} · ${esc(e.company)}</span><span>${esc(e.period)}</span></div>
              ${e.location ? `<div class="entry-sub">${esc(e.location)}</div>` : ''}
              ${
                e.highlights
                  ? `<ul>${e.highlights
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .map((l) => `<li>${esc(l)}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`
          )
          .join('')}`
      : ''
  }

  ${
    data.projects.length > 0
      ? `<h2>Selected work</h2>${data.projects
          .map(
            (p) => `<div class="entry">
              <div class="entry-head"><span>${esc(p.title)}</span><span>${esc(p.tech)}</span></div>
              <div>${esc(p.summary)}${p.impact ? ` <strong>${esc(p.impact)}</strong>` : ''}</div>
            </div>`
          )
          .join('')}`
      : ''
  }

  ${
    data.skills.length > 0
      ? `<h2>Skills</h2>${data.skills
          .map((s) => `<div class="skill-row"><strong>${esc(s.category)}:</strong> ${esc(s.items)}</div>`)
          .join('')}`
      : ''
  }

  ${
    data.education.length > 0
      ? `<h2>Education</h2>${data.education
          .map(
            (ed) => `<div class="entry">
              <div class="entry-head"><span>${esc(ed.degree)} · ${esc(ed.school)}</span><span>${esc(ed.period)}</span></div>
              ${ed.details ? `<div>${esc(ed.details)}</div>` : ''}
            </div>`
          )
          .join('')}`
      : ''
  }

  ${
    data.certifications.length > 0
      ? `<h2>Certifications</h2>${data.certifications
          .map((c) => `<div class="skill-row"><strong>${esc(c.name)}</strong> · ${esc(c.issuer)} (${esc(c.year)})</div>`)
          .join('')}`
      : ''
  }
  </body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 1000);
  };

  iframe.contentWindow.onafterprint = cleanup;
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(cleanup, 60000);
  }, 200);
}
