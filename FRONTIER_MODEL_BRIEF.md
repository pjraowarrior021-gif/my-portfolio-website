# Frontier Model Engineering Brief — FolioSheet (`PORTFOLIO`)

## 1. Core Purpose & User Intent
Users come to this website to **turn their personal data in a spreadsheet-like Data Sheet into a high-craft, 3D-interactive portfolio website** that exports as a standalone `index.html` and hosts **100% free 24/7** (Cloudflare Pages, GitHub Pages, Vercel/Netlify) with zero backend and zero runtime cost.

Every improvement must optimize for:
1. **Immediate clarity & access:** A first-time visitor should understand in 5 seconds how to enter their info, preview it live, and export/publish it.
2. **Visual & 3D quality without clutter:** High-contrast typography, zero text/3D overlap, 60fps interactions on desktop (`1440px`) and mobile (`375px`).
3. **Standalone parity:** Everything interactive in the live preview must also work inside the exported single-file `index.html`.

---

## 2. Current Architecture Map

- **Studio Shell:** [src/App.tsx](src/App.tsx) — Split/Sheet/Preview layout, `Obsidian` / `Swiss Paper` / `Terminal` themes, accent color picker, `localStorage` persistence (`foliosheet_data_v1`), JSON import/export, dynamic SVG favicon, `Open Site`, `Export HTML`, `PDF`, and `Host Free 24/7`.
- **Schema & Sample Data:** [src/types/portfolio.ts](src/types/portfolio.ts), [src/data/samplePortfolio.ts](src/data/samplePortfolio.ts) — Typed `PortfolioData` (`profile`, `socials`, `stats`, `projects`, `experience`, `education`, `skills`, `testimonials`, `certifications`).
- **Data Sheet Editor:** [src/components/DataSheetEditor.tsx](src/components/DataSheetEditor.tsx) — Tabbed spreadsheet editor with inline cell editing, CSV import/export ([src/utils/csv.ts](src/utils/csv.ts)), drag-and-drop WebP-compressed image upload ([src/utils/image.ts](src/utils/image.ts)), and optional `contactFormEndpoint` (Web3Forms / Formspree).
- **Live Portfolio Renderer:** [src/components/PortfolioPreview.tsx](src/components/PortfolioPreview.tsx) — 12-column Hero (text left, dedicated 3D stage right), category-filtered Projects (`Grid` + `3D Deck`), `Skills` (`3D Orbit` + `Matrix`), `Experience`, `Education`, `Certifications`, `Testimonials`, interactive Project Detail Modal, `PDF Resume` button, and working Contact Form.
- **3D Visual Modules:**
  - [src/components/Canvas3DBackdrop.tsx](src/components/Canvas3DBackdrop.tsx) — Three.js WebGL icosahedron sculpture + fresnel shader + particle field.
  - [src/components/ProjectsDeck3D.tsx](src/components/ProjectsDeck3D.tsx) — 3D Coverflow project carousel with swipe/keyboard support.
  - [src/components/SkillsSphere3D.tsx](src/components/SkillsSphere3D.tsx) — Interactive 3D Fibonacci skill sphere.
- **Exporters & Deploy:**
  - [src/utils/exportHtml.ts](src/utils/exportHtml.ts) — Compiles `PortfolioData` into a zero-dependency standalone `index.html` with embedded CSS, JS, 3D visuals, SVG favicon, and contact form.
  - [src/utils/exportResumePdf.ts](src/utils/exportResumePdf.ts) — Hidden-iframe ATS-friendly print-to-PDF resume generator.
  - [src/components/DeployModal.tsx](src/components/DeployModal.tsx) — Free 24/7 hosting instructions for Cloudflare Pages & GitHub Pages.

---

## 3. Priority Areas for Frontier Model Improvement

### P0 — First-Time User Access & Onboarding Flow
- **Problem:** Users currently land directly in a dense Split View pre-filled with sample data (`Aarav Mehta`). It is not immediately obvious where to start, how to replace sample data without losing structure, or how the sheet maps to the exported site.
- **Improvement:**
  - Add a dismissible, ultra-compact **3-step Quick-Start Bar** (`1. Edit Sheet -> 2. Customize 3D Theme -> 3. Export & Host Free 24/7`) with a **"Replace Sample With My Info"** guided mode.
  - Add a **"Paste Resume / LinkedIn Text -> Auto-Fill Sheet"** parser (client-side heuristic or structured JSON prompt generator) so users don't have to type every field manually.

### P0 — Live Preview vs. Exported `index.html` Visual Parity
- **Problem:** `PortfolioPreview.tsx` uses Three.js (`Canvas3DBackdrop.tsx`) for the Hero 3D sculpture, whereas `exportHtml.ts` uses a lighter 2D-projected canvas polyhedron.
- **Improvement:**
  - Ensure `exportHtml.ts` matches the exact 12-column Hero layout (text left, 3D stage right — zero text overlap), color palette (`Obsidian`, `Swiss Paper`, `Terminal`), and typography (`font-editorial` / `font-mono`) of `PortfolioPreview.tsx`.
  - Add an **"Exported Site Preview"** verification test that opens the generated HTML string in a headless browser and checks mobile (`375px`) + desktop (`1440px`) rendering and zero console errors.

### P1 — Performance & Bundle Optimization
- **Problem:** `three-vendor` builds to `523.98 kB` (`130.43 kB` gzip), triggering Vite's chunk size warning and slowing initial mobile load.
- **Improvement:**
  - Replace full `three` import in `Canvas3DBackdrop.tsx` with specific tree-shakeable imports or a lightweight custom WebGL/2D-projected shader module (<15 kB) so initial JS drops by >75% with identical visual fidelity.

### P1 — Missing High-Value Portfolio Features
- **Project Case-Study Gallery:** Allow multiple screenshots/captions per project inside the Project Detail Modal instead of a single cover image.
- **Social Share (OG) Card Preview:** Add a live preview in the Profile tab showing how the portfolio link will appear on LinkedIn, X, and WhatsApp, plus a generated SVG/PNG OG image option.
- **Optional Blog / Writing Sheet Tab:** Add a `Writing` sheet (`title`, `date`, `summary`, `url` or Markdown body) for developers and designers who publish articles.
- **Analytics Hook:** Add an optional `Cloudflare Web Analytics` / `Plausible` token field in Profile so users can track visitors for free.

### P2 — Frictionless Publishing
- **1-Click Zip Bundle Export:** In addition to single-file `index.html`, offer a `portfolio-site.zip` export (with `index.html`, `robots.txt`, `sitemap.xml`, and `_headers` for Cloudflare Pages) ready for instant drag-and-drop deployment.

---

## 4. Non-Negotiable Engineering Constraints
1. **Zero Paid Backend:** Everything must run 100% client-side and export to static files hostable free 24/7.
2. **Zero Overlap & All-Device Responsiveness:** Verify `375x812` (mobile) and `1440x900` (desktop) with `scrollWidth <= innerWidth` and zero text/3D collisions.
3. **Accessibility & Motion Safety:** Maintain `:focus-visible` outlines, WCAG AA contrast across all 3 themes, and `prefers-reduced-motion: reduce` fallbacks on every 3D animation.
4. **No Fabricated Data:** Never render fake stats, testimonials, or placeholder metrics when a sheet array is empty.
