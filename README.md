# FolioForge 3D (`folioforge-studio`)

Editorial 3D portfolio builder and live studio with a split-pane Data Sheet editor, Three.js WebGL scenes (`Canvas3DBackdrop`, `ProjectsDeck3D`, `SkillsSphere3D`), standalone HTML export, and printable resume PDF export.

## Stack & Versions

From `package.json` (`folioforge-studio` v1.0.0):

- **React**: `^19.1.0` (`react`, `react-dom`)
- **TypeScript**: `~5.8.3`
- **Vite**: `^6.3.5` (`@vitejs/plugin-react` `^4.4.1`)
- **Tailwind CSS**: `^4.1.4` (`@tailwindcss/vite` `^4.1.4`)
- **Three.js**: `^0.187.0` (`@types/three` `^0.187.0`)
- **Icons**: `lucide-react` `^0.511.0`

## Scripts

Defined in `package.json`:

- `npm run dev` — Start the Vite development server (`vite`)
- `npm run build` — Type-check project references and build production bundle into `dist/` (`tsc -b && vite build`)
- `npm run preview` — Preview the production build locally (`vite preview`)

## Setup

```bash
npm ci
npm run dev
```

## Folder Structure

- `src/` — Application source (`App.tsx`, `components/`, `data/`, `types/`, `utils/`)
- `public/` — Static public assets (`favicon.svg`)
- `scripts/` — Verification and static backup server scripts (`verify_export.py`, `backup_server.mjs`)
- `dist/` — Generated production build output (produced by `npm run build`)
- `DESIGN.md` — Visual and motion specification (Obsidian `#0B0B0D`, Card `#141417`, Warm Paper `#F5F2EB`, deliberate accent presets)

## Design Reference

See [DESIGN.md](./DESIGN.md) for the Dark Editorial Obsidian & Warm Paper palette, typography, and `prefers-reduced-motion` rules.

## Verification

```bash
npm run build
npx tsc --noEmit
```
