# FolioForge 3D (`folioforge-studio`)

A browser-based portfolio studio: fill in one structured data sheet, review the result through a classic preview or one of 32 WebGL templates, and export a self-contained HTML site, a multi-page ZIP bundle, or a printable resume PDF. Everything runs in the browser with no backend.

## Stack & Versions

From `package.json` (`folioforge-studio` v1.0.0):

- **React**: `^19.1.0` (`react`, `react-dom`)
- **TypeScript**: `~5.8.3`
- **Vite**: `^6.3.5` (`@vitejs/plugin-react` `^4.4.1`)
- **Tailwind CSS**: `^4.1.4` (`@tailwindcss/vite` `^4.1.4`)
- **React Three Fiber**: `@react-three/fiber` `^9.8.2`
- **Three.js**: `^0.187.0` (`@types/three` `^0.187.0`)
- **GSAP**: `^3.15.1` and **Lenis**: `^1.3.30`
- **Icons**: `lucide-react` `^0.511.0`
- **Rust WASM**: `#![no_std]` crate in `crates/folio-wasm` compiled to `public/folio_wasm.wasm`

## Scripts

- `npm run dev`: Start the Vite dev server
- `npm run build`: Type-check and build production assets into `dist/`
- `npm run preview`: Preview the built `dist/` bundle locally
- `npm test`: Compile utility modules and run the Node unit test suite
- `npm run verify:export`: Run Playwright export verification (`scripts/verify_export.py`)
- `npm run backup:serve`: Serve `dist/` locally via `scripts/backup_server.mjs`

## Setup

```bash
npm ci
npm run dev
```

## Hosting Configs

Four static hosting setups are included:

- **Vercel**: `vercel.json` (SPA routing and security headers)
- **Netlify**: `netlify.toml` (build command, publish dir, redirects, headers)
- **Railway**: `railway.json` (build/start config with `backup:serve` health check)
- **Cloudflare Pages**: Direct Upload supported from the Deploy modal (manual ZIP/HTML upload or optional BYO-token publish)

GitHub Pages is also supported via `.github/workflows/backup-pages.yml` and the Deploy modal.

## Folder Structure

- `src/`: Application source (`App.tsx`, `components/`, `hooks/`, `templates/`, `data/`, `types/`, `utils/`)
- `crates/folio-wasm/`: `#![no_std]` Rust WASM source (`src/lib.rs`)
- `public/`: Static assets (`favicon.svg`, `folio_wasm.wasm`, `og.png`, `robots.txt`, `sitemap.xml`)
- `scripts/`: Test runner, template audit, export verifier, and local backup server
- `tests/`: Node unit tests (`portfolioUtils.test.mjs`)

## Design Reference

See [DESIGN.md](./DESIGN.md) for the warm paper palette (`#F4F0E8` paper, `#1B1915` ink, `#B33A1B` accent), Instrument Serif / Instrument Sans / JetBrains Mono typography, hairline rules, sentence-case UI copy, and motion rules.

## Verification

```bash
npm test
npm run build
python scripts/audit_templates.py
python scripts/verify_export.py
```
