import type { ThemeTokenSet } from './themeTokens';
import { THEME_TOKENS } from './themeTokens';

export interface ExportStyleOptions {
  accent: string;
  accentFg: string;
  tokens: ThemeTokenSet;
  isTerminal: boolean;
}

/**
 * Editorial print-inspired stylesheet for standalone exports.
 * Mirrors the paper/ink system in the studio preview while honouring the
 * chosen Classic theme (paper, ink, or mono) and its light/dark toggle.
 */
export function buildExportCss({ accent, accentFg, tokens, isTerminal }: ExportStyleOptions): string {
  const light = THEME_TOKENS.swiss;
  return `:root {
  --accent: ${accent};
  --accent-fg: ${accentFg};
  --bg: ${tokens.bg};
  --surface: ${tokens.surface};
  --border: ${tokens.border};
  --text: ${tokens.text};
  --muted: ${tokens.muted};
  --subtle: ${tokens.subtle};
  --font-sans: 'Schibsted Grotesk', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-display: ${isTerminal ? "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" : "'Fraunces', Georgia, 'Times New Roman', serif"};
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color-scheme: ${tokens.mode === 'dark' ? 'dark' : 'light'};
}
html[data-theme="light"] {
  --bg: ${light.bg};
  --surface: ${light.surface};
  --border: ${light.border};
  --text: ${light.text};
  --muted: ${light.muted};
  --subtle: ${light.subtle};
  color-scheme: light;
}
html[data-theme="dark"] {
  --bg: ${THEME_TOKENS.obsidian.bg};
  --surface: ${THEME_TOKENS.obsidian.surface};
  --border: ${THEME_TOKENS.obsidian.border};
  --text: ${THEME_TOKENS.obsidian.text};
  --muted: ${THEME_TOKENS.obsidian.muted};
  --subtle: ${THEME_TOKENS.obsidian.subtle};
  color-scheme: dark;
}
html[data-theme="dark"][data-base-theme="terminal"] {
  --bg: ${THEME_TOKENS.terminal.bg};
  --surface: ${THEME_TOKENS.terminal.surface};
  --border: ${THEME_TOKENS.terminal.border};
  --text: ${THEME_TOKENS.terminal.text};
  --muted: ${THEME_TOKENS.terminal.muted};
  --subtle: ${THEME_TOKENS.terminal.subtle};
  color-scheme: dark;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  overflow-x: clip;
}
img, svg, video { display: block; max-width: 100%; }
a { color: inherit; text-decoration: none; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; background: none; border: 0; padding: 0; }
::selection { background: var(--accent); color: var(--accent-fg); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
.wrap { width: 100%; max-width: 1024px; margin: 0 auto; padding: 0 1.25rem; }
@media (min-width: 640px) { .wrap { padding: 0 1.5rem; } }

.skip-link {
  position: absolute; left: -9999px; top: 0; z-index: 100;
  padding: 0.65rem 1rem; background: var(--accent); color: var(--accent-fg);
  font-size: 0.8125rem; font-weight: 600;
}
.skip-link:focus { left: 0; }

.site-header { position: sticky; top: 0; z-index: 30; border-bottom: 1px solid var(--border); background: var(--bg); }
.nav-inner { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding-top: 0.75rem; padding-bottom: 0.75rem; }
.brand { display: inline-flex; align-items: center; gap: 0.625rem; min-width: 0; font-family: var(--font-display); font-size: 1rem; line-height: 1; }
.brand-mark { flex: none; color: var(--accent); font-size: 1.125rem; line-height: 1; }
.brand-rule { flex: none; width: 1px; height: 0.875rem; background: var(--border); }
.brand-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nav-right { display: flex; flex: none; align-items: center; gap: 1.25rem; }
.nav-links { display: none; align-items: center; gap: 1.25rem; font-size: 13px; color: var(--muted); }
@media (min-width: 640px) { .nav-links { display: flex; } }
.nav-links a:hover { color: var(--text); text-decoration: underline; text-underline-offset: 4px; }
.theme-btn {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 34px; padding: 0.25rem 0.625rem;
  border: 1px solid var(--border); border-radius: 2px;
  color: var(--text); font-family: var(--font-mono); font-size: 11px;
  transition: opacity 0.15s ease;
}
.theme-btn:hover { opacity: 0.7; }

.btn-primary {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;
  min-height: 44px; padding: 0.55rem 1rem;
  border-radius: 2px; background: var(--accent); color: var(--accent-fg);
  font-size: 0.875rem; font-weight: 500; line-height: 1;
  transition: opacity 0.15s ease;
}
.btn-primary:hover { opacity: 0.9; }
.btn-primary:disabled { opacity: 0.6; cursor: default; }
.btn-primary svg { width: 16px; height: 16px; flex: none; }
.btn-secondary {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;
  min-height: 40px; padding: 0.45rem 0.85rem;
  border: 1px solid var(--border); border-radius: 2px;
  background: transparent; color: var(--text);
  font-size: 0.8125rem; line-height: 1;
  transition: background-color 0.15s ease;
}
.btn-secondary:hover { background: var(--surface); }
.link-action {
  display: inline-flex; align-items: center; gap: 0.4rem;
  min-height: 44px; padding: 0;
  font-size: 0.875rem; color: var(--text);
  text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px;
  transition: opacity 0.15s ease;
}
.link-action:hover { opacity: 0.7; }
.link-action svg { width: 16px; height: 16px; flex: none; }
.link-action.accent { color: var(--accent); }
.icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; flex: none;
  border: 1px solid var(--border); border-radius: 2px;
  background: transparent; color: var(--text);
}
.icon-btn:hover { background: var(--bg); }
.icon-btn svg { width: 16px; height: 16px; }

.hero { border-bottom: 1px solid var(--border); }
.hero-grid { display: grid; grid-template-columns: 1fr; gap: 2rem; align-items: center; padding: 2.5rem 0 2.25rem; }
@media (min-width: 1024px) { .hero-grid { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 2.5rem; padding: 4rem 0; } }
.avail { display: block; margin: 0 0 1.1rem; font-family: var(--font-mono); font-size: 12px; color: var(--accent); }
.role { margin: 0 0 1rem; font-family: var(--font-mono); font-size: 13px; color: var(--accent); }
.hero-title {
  margin: 0; max-width: 18ch;
  font-family: var(--font-display); font-weight: 500;
  font-variation-settings: 'opsz' 72, 'SOFT' 45;
  font-size: clamp(2.4rem, 5.6vw, 4.25rem); line-height: 1.03; letter-spacing: -0.028em;
  text-wrap: balance;
}
html[data-mono="true"] .hero-title { font-size: clamp(2rem, 4.4vw, 3.25rem); letter-spacing: -0.035em; font-variation-settings: normal; }
html[data-mono="true"] .section-title,
html[data-mono="true"] .project-title,
html[data-mono="true"] .case-title,
html[data-mono="true"] .contact-title { letter-spacing: -0.03em; }
.hero-lede { margin: 1.25rem 0 0; max-width: 48ch; font-size: 1rem; line-height: 1.65; color: var(--muted); }
@media (min-width: 640px) { .hero-lede { font-size: 1.125rem; } }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; margin-top: 2rem; }
.meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 1.25rem; margin-top: 2rem; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.meta-row span, .meta-row a { display: inline-flex; align-items: center; gap: 0.35rem; }
.meta-row svg { width: 14px; height: 14px; }
.meta-row a:hover { color: var(--text); text-decoration: underline; text-underline-offset: 4px; }
.portrait {
  position: relative; width: 100%; aspect-ratio: 4 / 3; overflow: hidden;
  border: 1px solid var(--border); border-radius: 2px; background: var(--surface);
}
@media (min-width: 1024px) { .portrait { aspect-ratio: auto; height: 380px; } }
.portrait img { width: 100%; height: 100%; object-fit: cover; }
.portrait-fallback { display: flex; height: 100%; flex-direction: column; justify-content: space-between; padding: 1.25rem; }
@media (min-width: 640px) { .portrait-fallback { padding: 1.5rem; } }
.portrait-loc { margin: 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.portrait-monogram { font-family: var(--font-display); font-size: clamp(4.5rem, 10vw, 7rem); line-height: 0.85; color: var(--accent); }
.portrait-foot { border-top: 1px solid var(--border); padding-top: 0.75rem; }
.portrait-name { margin: 0; font-family: var(--font-display); font-size: 1.25rem; line-height: 1.15; }
.portrait-role { margin: 0.25rem 0 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.stats-bar { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; padding: 0 0 2.5rem; }
@media (min-width: 640px) { .stats-bar { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.stat { border-top: 1px solid var(--border); padding: 1rem 0.5rem 0 0; }
.stat-value { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 2rem; line-height: 1; font-variant-numeric: tabular-nums; }
.stat-label { margin: 0.5rem 0 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.5; color: var(--muted); }

.section { border-bottom: 1px solid var(--border); }
.section-inner { padding: 3.5rem 0; }
@media (min-width: 640px) { .section-inner { padding: 4rem 0; } }
.section-title {
  margin: 0; font-family: var(--font-display); font-weight: 400;
  font-size: clamp(1.9rem, 3.2vw, 2.25rem); line-height: 1.05; letter-spacing: -0.01em;
}
.section-caption { margin: 0.5rem 0 0; max-width: 26ch; font-size: 12px; line-height: 1.6; color: var(--muted); }
.label { margin: 0; font-family: var(--font-mono); font-size: 13px; color: var(--muted); }
.about-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }
@media (min-width: 768px) {
  .about-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2rem; }
  .about-grid > .label { grid-column: span 3; }
  .about-grid > .about-text { grid-column: span 9; }
}
.about-text { margin: 0; max-width: 62ch; font-size: 1.125rem; line-height: 1.7; white-space: pre-line; }
@media (min-width: 640px) { .about-text { font-size: 1.25rem; } }

.proof-grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; }
@media (min-width: 768px) {
  .proof-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2rem; }
  .proof-head { grid-column: span 3; }
  .proof-head + .client-list { grid-column: span 9; }
}
.proof-title { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 1.5rem; line-height: 1.15; }
.proof-note { margin: 0.5rem 0 0; max-width: 26ch; font-size: 12px; line-height: 1.6; color: var(--muted); }
.client-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; column-gap: 2rem; }
@media (min-width: 640px) { .client-list { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.client-list li { border-top: 1px solid var(--border); padding: 0.85rem 0; font-family: var(--font-display); font-size: 1.125rem; line-height: 1.3; }
.client-list a { display: inline-flex; width: 100%; align-items: center; justify-content: space-between; gap: 0.75rem; }
.client-list a:hover { text-decoration: underline; text-underline-offset: 4px; }
.client-list svg { width: 16px; height: 16px; flex: none; color: var(--accent); }
.press-group { margin-top: 3rem; }
.press-head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; border-bottom: 1px solid var(--border); padding-bottom: 0.75rem; }
.press-count { flex: none; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.press-list { list-style: none; margin: 0; padding: 0; }
.press-list li { display: grid; grid-template-columns: 1fr; gap: 0.25rem 1.5rem; border-bottom: 1px solid var(--border); padding: 1rem 0; }
@media (min-width: 640px) {
  .press-list li { grid-template-columns: repeat(12, minmax(0, 1fr)); }
  .press-meta { grid-column: span 3; }
  .press-title { grid-column: span 9; }
}
.press-meta { margin: 0; font-family: var(--font-mono); font-size: 12px; color: var(--muted); }
.press-title { margin: 0; font-family: var(--font-display); font-size: 1rem; line-height: 1.35; }
.press-title a { display: inline-flex; align-items: baseline; gap: 0.35rem; }
.press-title a:hover { text-decoration: underline; text-underline-offset: 4px; }
.press-title svg { width: 14px; height: 14px; flex: none; color: var(--accent); }

.work-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 0.75rem 1.5rem; margin-bottom: 2rem; }
.work-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.25rem; }
.filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1.25rem; }
.filter-btn {
  min-height: 34px; padding: 0 0 0.25rem;
  font-size: 12px; color: var(--muted);
  border-bottom: 2px solid transparent;
  transition: opacity 0.15s ease;
}
.filter-btn:hover { opacity: 0.7; }
.filter-btn.active { color: var(--text); border-bottom-color: var(--accent); }
.work-search {
  width: 150px; padding: 0.35rem 0;
  border: 0; border-bottom: 1px solid var(--border); border-radius: 0;
  background: transparent; font-size: 12px; color: var(--text);
}
.work-search::placeholder { color: var(--subtle); }
.work-search:focus { border-bottom-color: var(--accent); }
.work-grid { display: grid; grid-template-columns: 1fr; gap: 3rem 2rem; }
@media (min-width: 768px) { .work-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.project-card { display: flex; flex-direction: column; align-items: stretch; }
.project-head {
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
  border-top: 1px solid var(--border); padding-top: 0.75rem;
  font-family: var(--font-mono); font-size: 11px;
}
.project-meta { display: flex; align-items: center; gap: 0.4rem; min-width: 0; color: var(--accent); }
.project-meta .sep { color: var(--border); }
.project-cat { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.project-case {
  flex: none; display: inline-flex; align-items: center; min-height: 28px;
  color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px;
  transition: opacity 0.15s ease;
}
.project-case:hover { opacity: 0.7; }
.project-cover { margin-top: 1rem; border: 1px solid var(--border); border-radius: 1px; overflow: hidden; background: var(--surface); }
.project-cover img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.project-body { margin-top: 1.25rem; }
.project-body.no-cover { margin-top: 1.75rem; }
.project-title { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 1.8rem; line-height: 1.12; letter-spacing: -0.005em; }
@media (min-width: 640px) { .project-title { font-size: 2rem; } }
.project-title-btn { display: inline; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; }
.project-title-btn:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.project-summary { margin: 0.65rem 0 0; max-width: 52ch; font-size: 0.875rem; line-height: 1.65; color: var(--muted); }
.project-impact { margin: 0.75rem 0 0; font-size: 0.875rem; line-height: 1.6; color: var(--accent); }
.project-tags { margin: 1rem 0 0; border-top: 1px solid var(--border); padding-top: 0.75rem; font-family: var(--font-mono); font-size: 11px; line-height: 1.6; color: var(--muted); }
.empty-note { margin: 0; border-top: 1px solid var(--border); padding-top: 1.25rem; font-size: 0.875rem; color: var(--muted); }

.split-grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; }
@media (min-width: 768px) {
  .split-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2rem; }
  .split-intro { grid-column: span 3; }
  .split-main { grid-column: span 9; }
}
.skill-row { display: grid; grid-template-columns: 1fr; gap: 0.35rem; border-top: 1px solid var(--border); padding: 1rem 0; }
.skill-row:first-child { border-top: 0; padding-top: 0; }
@media (min-width: 640px) {
  .skill-row { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 1rem; }
  .skill-cat { grid-column: span 4; }
  .skill-items { grid-column: span 8; }
}
.skill-cat { margin: 0; font-family: var(--font-mono); font-size: 13px; color: var(--accent); }
.skill-items { margin: 0; font-size: 0.875rem; line-height: 1.65; }

.exp-item { border-top: 1px solid var(--border); padding: 1.5rem 0; }
.exp-item:first-child { border-top: 0; padding-top: 0; }
.exp-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.25rem 1.5rem; }
.exp-role { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 1.25rem; line-height: 1.2; }
.exp-org { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin: 0.4rem 0 0; font-size: 12px; }
.exp-org .sep { color: var(--border); }
.exp-org .loc { color: var(--muted); }
.exp-period { margin: 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.exp-list { list-style: none; margin: 0.85rem 0 0; padding: 0; display: flex; flex-direction: column; gap: 0.45rem; }
.exp-list li { display: flex; gap: 0.75rem; font-size: 0.875rem; line-height: 1.65; color: var(--muted); }
.exp-list li::before { content: ""; flex: none; width: 10px; height: 1px; margin-top: 0.68rem; background: var(--border); }
.credentials { display: grid; grid-template-columns: 1fr; gap: 2rem; margin-top: 2.5rem; border-top: 1px solid var(--border); padding-top: 2rem; }
@media (min-width: 640px) { .credentials { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.credentials.standalone { margin-top: 0; border-top: 0; padding-top: 0; }
.cred-heading { margin: 0 0 1rem; font-family: var(--font-mono); font-size: 11px; font-weight: 400; color: var(--muted); }
.cred-item + .cred-item { margin-top: 1.25rem; }
.cred-title { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 1.125rem; line-height: 1.2; }
.cred-meta { margin: 0.35rem 0 0; font-size: 12px; color: var(--muted); }
.cred-detail { margin: 0.5rem 0 0; font-size: 0.875rem; line-height: 1.6; color: var(--muted); }
.cred-link { display: inline-flex; align-items: center; gap: 0.35rem; min-height: 32px; margin-top: 0.35rem; font-size: 12px; color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.cred-link svg { width: 13px; height: 13px; }
.cred-link:hover { opacity: 0.7; }

.quote-grid { display: grid; grid-template-columns: 1fr; gap: 2rem; }
@media (min-width: 640px) { .quote-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 2rem; } }
.quote { margin: 0; border-top: 1px solid var(--border); padding-top: 1rem; }
.quote p { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 1.125rem; line-height: 1.55; }
.quote footer { margin-top: 1rem; font-family: var(--font-mono); font-size: 11px; line-height: 1.5; color: var(--muted); }

.contact-section { padding: 3.5rem 0 4rem; }
@media (min-width: 640px) { .contact-section { padding: 5rem 0; } }
.contact-grid { display: grid; grid-template-columns: 1fr; gap: 2.5rem; }
@media (min-width: 768px) {
  .contact-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 3rem; }
  .contact-info { grid-column: span 5; }
  .contact-form { grid-column: span 7; }
}
.contact-title { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: clamp(2.25rem, 5vw, 3rem); line-height: 1.02; letter-spacing: -0.01em; }
.contact-lede { margin: 1rem 0 0; max-width: 36ch; font-size: 0.875rem; line-height: 1.65; color: var(--muted); }
.email-label { margin: 1.75rem 0 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.email-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1rem; margin-top: 0.25rem; }
.email-link { display: inline-flex; align-items: center; min-height: 40px; font-size: 1rem; color: var(--text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; word-break: break-word; }
.email-link:hover { opacity: 0.7; }
.copy-btn { display: inline-flex; align-items: center; min-height: 36px; font-family: var(--font-mono); font-size: 11px; color: var(--accent); text-decoration: underline; text-underline-offset: 4px; }
.copy-btn:hover { opacity: 0.7; }
.contact-links { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1.5rem; margin-top: 1.5rem; font-size: 12px; }
.text-link { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 36px; color: var(--text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.text-link:hover { opacity: 0.7; }
.text-link svg { width: 14px; height: 14px; }
.text-link.accent { color: var(--accent); }
.form-stack { display: flex; flex-direction: column; gap: 1.25rem; }
.form-row { display: grid; grid-template-columns: 1fr; gap: 1.25rem; }
@media (min-width: 640px) { .form-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.field { display: block; }
.field-label { display: block; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.field-input {
  display: block; width: 100%; padding: 0.65rem 0;
  border: 0; border-bottom: 1px solid var(--border); border-radius: 0;
  background: transparent; font-size: 0.9rem; color: var(--text);
  transition: border-color 0.15s ease;
}
.field-input::placeholder { color: var(--subtle); }
.field-input:focus { border-bottom-color: var(--accent); }
.field-input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
textarea.field-input { min-height: 6.5rem; resize: vertical; }
.form-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: 0.25rem; }
.form-actions .btn-primary svg { width: 14px; height: 14px; }
.form-status { min-height: 1rem; font-size: 12px; color: var(--muted); }
.form-status.error { color: var(--accent); }
.footer-row {
  display: flex; flex-direction: column; gap: 0.75rem;
  margin-top: 3rem; border-top: 1px solid var(--border); padding-top: 1.25rem;
  font-family: var(--font-mono); font-size: 11px; color: var(--muted);
}
@media (min-width: 640px) { .footer-row { flex-direction: row; align-items: center; justify-content: space-between; } }
.footer-links { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1.25rem; }
.footer-links a { display: inline-flex; align-items: center; gap: 0.35rem; min-height: 32px; }
.footer-links a:hover { color: var(--text); text-decoration: underline; text-underline-offset: 4px; }
.footer-links svg { width: 13px; height: 13px; }

.modal-backdrop {
  position: fixed; inset: 0; z-index: 50; display: none; align-items: center; justify-content: center;
  padding: 1rem; background: rgba(15, 14, 11, 0.55);
}
.modal-backdrop.open { display: flex; }
.modal-card {
  width: 100%; max-width: 640px; max-height: 88vh; overflow-y: auto;
  padding: 1.5rem; border: 1px solid var(--border); border-radius: 3px;
  background: var(--surface); color: var(--text);
}
@media (min-width: 640px) { .modal-card { padding: 2rem; } }
.modal-card.wide { max-width: 760px; }
.modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.modal-eyebrow { margin: 0; font-family: var(--font-mono); font-size: 11px; color: var(--accent); }
.modal-title { margin: 0.5rem 0 0; font-family: var(--font-display); font-weight: 400; font-size: 1.875rem; line-height: 1.08; text-wrap: balance; }
@media (min-width: 640px) { .modal-title { font-size: 2.25rem; } }
.modal-body { margin-top: 1.25rem; }
.modal-summary { margin: 0; font-size: 1rem; line-height: 1.65; }
.modal-details { margin: 0.85rem 0 0; font-size: 0.875rem; line-height: 1.65; color: var(--muted); white-space: pre-line; }
.modal-impact { margin: 0.85rem 0 0; font-size: 0.875rem; line-height: 1.6; color: var(--accent); }
.modal-meta { margin: 1.25rem 0 0; padding-top: 1.25rem; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.875rem; }
.modal-meta-row { display: grid; grid-template-columns: 1fr; gap: 0.25rem; }
@media (min-width: 640px) {
  .modal-meta-row { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 1rem; }
  .modal-meta-row dt { grid-column: span 3; }
  .modal-meta-row dd { grid-column: span 9; }
}
.modal-meta dt { margin: 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.modal-meta dd { margin: 0; }
.modal-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1.25rem; margin-top: 1.75rem; padding-top: 1.25rem; border-top: 1px solid var(--border); }
.modal-link { display: inline-flex; align-items: center; gap: 0.35rem; min-height: 40px; font-size: 0.875rem; color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.modal-link:hover { opacity: 0.7; }
.modal-link svg { width: 14px; height: 14px; }
.modal-fallback { margin: 1.25rem 0 0; font-size: 0.875rem; color: var(--muted); }

.case-backdrop { position: fixed; inset: 0; z-index: 60; display: none; overflow-y: auto; overscroll-behavior: contain; background: var(--bg); color: var(--text); }
.case-backdrop.open { display: block; }
.case-top { position: sticky; top: 0; z-index: 2; border-bottom: 1px solid var(--border); background: var(--bg); }
.case-top-inner { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; max-width: 896px; margin: 0 auto; padding: 0.7rem 1.25rem; }
@media (min-width: 640px) { .case-top-inner { padding: 0.7rem 2rem; } }
.case-back { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 40px; font-size: 12px; color: var(--text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.case-back:hover { opacity: 0.7; }
.case-back svg { width: 14px; height: 14px; }
.case-shell { max-width: 896px; margin: 0 auto; padding: 2.5rem 1.25rem 6rem; }
@media (min-width: 640px) { .case-shell { padding: 3.5rem 2rem 6rem; } }
.case-eyebrow { margin: 0 0 1rem; font-family: var(--font-mono); font-size: 12px; color: var(--accent); }
.case-title { margin: 0 0 1.25rem; max-width: 18ch; font-family: var(--font-display); font-weight: 400; font-size: clamp(2.5rem, 6vw, 3.75rem); line-height: 1.02; letter-spacing: -0.015em; text-wrap: balance; }
.case-lede { margin: 0 0 1.75rem; max-width: 60ch; font-size: 1.125rem; line-height: 1.65; color: var(--muted); }
.case-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.5rem; margin: 0 0 1.25rem; }
.case-tech { margin: 0 0 2rem; padding-top: 1rem; border-top: 1px solid var(--border); font-family: var(--font-mono); font-size: 11px; line-height: 1.6; color: var(--muted); }
.case-cover { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; margin: 0 0 2.5rem; border: 1px solid var(--border); border-radius: 2px; background: var(--surface); }
.case-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1.5rem; margin: 0 0 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--border); }
.case-metric-value { margin: 0; font-family: var(--font-display); font-size: 2rem; line-height: 1; font-variant-numeric: tabular-nums; color: var(--accent); }
.case-metric-label { margin: 0.5rem 0 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.case-block { display: grid; grid-template-columns: 1fr; gap: 0.75rem 2rem; border-top: 1px solid var(--border); padding: 1.75rem 0; }
@media (min-width: 768px) {
  .case-block { grid-template-columns: repeat(12, minmax(0, 1fr)); }
  .case-block h3 { grid-column: span 4; }
  .case-block-body { grid-column: span 8; }
}
.case-block h3 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 1.5rem; line-height: 1.15; }
.case-block-body p { margin: 0 0 0.75rem; max-width: 62ch; font-size: 1rem; line-height: 1.7; color: var(--muted); white-space: pre-line; }
.case-block-body p:last-child { margin-bottom: 0; }
.case-video { width: 100%; margin: 1.5rem 0 0; border: 1px solid var(--border); border-radius: 2px; background: #000; }
.case-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; margin: 2rem 0 0; }
.case-gallery img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border: 1px solid var(--border); border-radius: 2px; background: var(--surface); }
.case-pager { display: grid; grid-template-columns: 1fr; gap: 1rem; margin-top: 3.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border); }
@media (min-width: 640px) { .case-pager { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; } }
.case-pager-btn { display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem; padding: 0; border: 0; background: transparent; color: var(--text); text-align: left; }
@media (min-width: 640px) { .case-pager-btn.next { align-items: flex-end; text-align: right; margin-left: auto; } }
.case-pager-label { font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.case-pager-title { font-family: var(--font-display); font-size: 1.25rem; line-height: 1.2; }
.case-pager-btn:hover .case-pager-title { text-decoration: underline; text-underline-offset: 4px; }
.case-cta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border); }
.case-cta p { margin: 0; font-size: 0.875rem; color: var(--muted); }
.reel-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.75rem; }
.reel-title { margin: 0; font-family: var(--font-mono); font-size: 12px; color: var(--muted); }
.reel-video { width: 100%; aspect-ratio: 16 / 9; border: 1px solid var(--border); border-radius: 2px; background: #000; }

.mobile-nav {
  position: sticky; bottom: 0; z-index: 25; display: flex; justify-content: space-around; gap: 0.25rem;
  padding: 0.35rem 0.5rem; border-top: 1px solid var(--border); background: var(--bg);
  font-family: var(--font-mono); font-size: 11px;
}
.mobile-nav a { display: inline-flex; align-items: center; justify-content: center; min-height: 38px; padding: 0 0.5rem; color: var(--muted); }
.mobile-nav a:hover { color: var(--text); }
@media (min-width: 640px) { .mobile-nav { display: none; } }

/* Progressive cross-document View Transitions (0 KB JS) */
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}

/* Optional vanilla WebGL shader hero canvas */
.portrait.shader-hero { position: relative; overflow: hidden; }
.shader-hero-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
.portrait.shader-hero > img,
.portrait.shader-hero > .portrait-fallback { position: relative; z-index: 1; background: transparent; }

/* Notes / Writing list */
.notes-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--border); }
.notes-list li { display: grid; grid-template-columns: 1fr; gap: 0.35rem 1.5rem; padding: 1.1rem 0; border-bottom: 1px solid var(--border); }
@media (min-width: 640px) { .notes-list li { grid-template-columns: 120px 1fr; } }
.note-date { margin: 0; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
.note-title { margin: 0; font-family: var(--font-display); font-size: 1.35rem; font-weight: 400; line-height: 1.2; }
.note-title a:hover { text-decoration: underline; text-underline-offset: 4px; }
.note-summary { margin: 0.35rem 0 0; font-size: 0.92rem; color: var(--muted); max-width: 60ch; }
.note-tags { margin: 0.4rem 0 0; font-family: var(--font-mono); font-size: 11px; color: var(--subtle); }

/* Exported Cmd+K quick-jump palette */
.cmd-backdrop { position: fixed; inset: 0; z-index: 80; display: none; align-items: flex-start; justify-content: center; padding: 10vh 1rem 1rem; background: rgb(27 25 21 / 0.5); }
.cmd-backdrop.open { display: flex; }
.cmd-card { width: 100%; max-width: 520px; border: 1px solid var(--border); border-radius: 4px; background: var(--surface); color: var(--text); overflow: hidden; box-shadow: 0 24px 60px -20px rgb(0 0 0 / 0.35); }
.cmd-head { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; border-bottom: 1px solid var(--border); }
.cmd-input { flex: 1; border: 0; background: transparent; color: var(--text); font-size: 0.9rem; outline: none; }
.cmd-list { list-style: none; margin: 0; padding: 0.4rem; max-height: 320px; overflow-y: auto; }
.cmd-item { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 0.55rem 0.75rem; border-radius: 2px; font-size: 0.85rem; text-align: left; color: var(--text); }
.cmd-item[aria-selected="true"], .cmd-item:hover { background: var(--bg); color: var(--accent); }
.cmd-group { font-family: var(--font-mono); font-size: 10px; color: var(--muted); }
.cmd-foot { display: flex; justify-content: space-between; padding: 0.5rem 1rem; border-top: 1px solid var(--border); font-family: var(--font-mono); font-size: 10px; color: var(--muted); }

/* Tactile desktop-pointer micro-interactions (never transition: all) */
.project-card { transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease; }
.btn-primary, .link-action { transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease; }
@media (hover: hover) and (pointer: fine) {
  .project-card:hover { transform: translateY(-2px); }
  .btn-primary:hover { opacity: 0.92; transform: translateY(-1px); }
  .btn-primary:active { transform: scale(0.98); }
  .link-action:hover { opacity: 0.72; }
}

.js-reveal .reveal { opacity: 0; transform: translateY(14px); transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1); }
.js-reveal .reveal.is-visible { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
  html { scroll-behavior: auto; }
  .js-reveal .reveal { opacity: 1; transform: none; }
}
@media print {
  body { background: #fff; color: #111; }
  .skip-link, .site-header, .mobile-nav, .modal-backdrop, .case-backdrop, .cmd-backdrop, .work-tools, .contact-form, .actions, .meta-row, .shader-hero-canvas { display: none !important; }
  .section, .contact-section { break-inside: avoid; }
  .wrap { padding: 0; max-width: none; }
}`;
}
