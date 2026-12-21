# FolioForge 3D (`folioforge-studio`)

A browser-based portfolio studio: fill in one structured data sheet, review the result through an editorial live preview or one of 32 layouts, and export a self-contained HTML site, a multi-page site bundle, or a printable resume PDF. Everything runs in the browser; no account and no backend.

## Stack & Versions

From `package.json` (`folioforge-studio` v1.0.0):

- **React**: `^19.1.0` (`react`, `react-dom`)
- **TypeScript**: `~5.8.3`
- **Vite**: `^6.3.5` (`@vitejs/plugin-react` `^4.4.1`)
- **Tailwind CSS**: `^4.1.4` (`@tailwindcss/vite` `^4.1.4`)
- **Three.js**: `^0.187.0` (`@types/three` `^0.187.0`)
- **GSAP**: `^3.12.7` and **Lenis**: `^1.1.18` for preview motion
- **Icons**: `lucide-react` `^0.511.0`

## Scripts

Defined in `package.json`:

- `npm run dev`: Start the Vite development server (`vite`)
- `npm run build`: Type-check project references and build the production bundle into `dist/` (`tsc -b && vite build`)
- `npm run preview`: Preview the production build locally (`vite preview`)
- `npm test`: Compile the utility modules and run the Node test suite

## Setup

```bash
npm ci
npm run dev
```

## Folder Structure

- `src/`: Application source (`App.tsx`, `components/`, `templates/`, `data/`, `types/`, `utils/`)
- `public/`: Static public assets (`favicon.svg`, `og.png`, `robots.txt`, `sitemap.xml`)
- `scripts/`: Test runner, template audit, export verification, and backup server scripts
- `dist/`: Generated production build output (produced by `npm run build`)

## Design Reference

See [DESIGN.md](./DESIGN.md) for the warm paper palette, Instrument Serif and Instrument Sans typography, spacing, copy voice, template behavior, and `prefers-reduced-motion` rules.

## Verification

```bash
npm test
npm run build
python scripts/audit_templates.py
```
