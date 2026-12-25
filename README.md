<div align="center">

<img src="docs/images/hero-banner.jpg" alt="FolioForge 3D: Datasheet-to-WebGL Portfolio Studio" width="100%" />

# FolioForge 3D

**Browser-based 3D portfolio studio.** Fill one structured datasheet, preview with 32 WebGL templates, and export a self-contained HTML site, multi-page ZIP, or printable resume PDF. Zero backend required.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_FolioForge-B33A1B?style=for-the-badge&logo=githubpages&logoColor=white)](https://pjraowarrior021-gif.github.io/my-portfolio-website/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Rust WASM](https://img.shields.io/badge/Rust-WASM-DEA584?style=for-the-badge&logo=rust&logoColor=black)](crates/folio-wasm)

[**Live Demo**](https://pjraowarrior021-gif.github.io/my-portfolio-website/) · [Screenshots](#screenshots) · [Features](#features) · [Quick Start](#quick-start) · [Design Reference](DESIGN.md)

</div>

---

## Screenshots

<table>
  <tr>
    <td width="42%"><a href="docs/images/desktop-hero.png"><img src="docs/images/desktop-hero.png" alt="FolioForge 3D hero view" width="100%" /></a><br /><p align="center"><sub><b>Hero</b>: live 3D canvas &amp; editorial type</sub></p></td>
    <td width="42%"><a href="docs/images/desktop-preview.png"><img src="docs/images/desktop-preview.png" alt="FolioForge 3D preview" width="100%" /></a><br /><p align="center"><sub><b>Studio</b>: datasheet editor &amp; templates</sub></p></td>
    <td width="16%"><a href="docs/images/mobile.png"><img src="docs/images/mobile.png" alt="FolioForge 3D mobile view" width="100%" /></a><br /><p align="center"><sub><b>Mobile</b></sub></p></td>
  </tr>
</table>

## Features

- **32 WebGL templates & classic preview:** Built with React Three Fiber, Three.js, GSAP, Lenis, and lazy-loaded 3D scenes with `webglcontextlost` recovery.
- **One-tap inline editing:** Edit tech stack, cover images, skills, experience details, notes, and portrait uploads directly on desktop or mobile.
- **Editorial typography & UX:** Fraunces, Schibsted Grotesk, and IBM Plex Mono paired with an interactive first-visit guide, `Cmd+K` command palette, view transitions, and case study layouts.
- **Export & publish:** Self-contained HTML, shader hero export, 3D snapshot export, multi-page ZIP, resume PDF, and BYO-token publishing.
- **Multi-host ready:** Preconfigured for GitHub Pages (`.github/workflows/backup-pages.yml`), Vercel (`vercel.json`), Netlify (`netlify.toml`), Railway (`railway.json`), and Cloudflare Pages.

## Quick Start

```bash
npm ci
npm run dev      # Start Vite dev server
npm test         # Run Node unit tests
npm run build    # Type-check & build to dist/
```

**Additional checks:** `npm run verify:export`, `npm run backup:serve`, and `python scripts/audit_templates.py`.

## Project Layout

```text
src/                 React 19 UI, components, hooks, templates, data & utils
crates/folio-wasm/   #![no_std] Rust WASM crate compiled to public/folio_wasm.wasm
public/              Static assets, woff2 fonts, og.png, favicon, sitemap
scripts/             Test runner, template audit, export verifier, backup server
tests/               Node unit tests (portfolioUtils.test.mjs)
```

See [DESIGN.md](DESIGN.md) for the paper-and-ink design system notes.
