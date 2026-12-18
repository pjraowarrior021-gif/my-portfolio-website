# FolioForge 3D

Editorial portfolio builder and interactive WebGL studio built with React, TypeScript, Three.js, and Tailwind CSS.

**Live Demo:** https://pjraowarrior021-gif.github.io/my-portfolio-website/

## Features

- **3D WebGL Scenes:** Interactive Three.js backdrop (`Canvas3DBackdrop`), 3D projects deck (`ProjectsDeck3D`), skills sphere (`SkillsSphere3D`), and 3D tilt cards (`TiltCard3D`).
- **Live Portfolio Editor:** Structured datasheet editor (`DataSheetEditor`) with instant preview (`PortfolioPreview`) and quick-start presets (`QuickStartBar`).
- **Resume Import & Export:** Paste resume text (`PasteResumeModal`) to populate portfolio sections and export/deploy (`DeployModal`).

## Tech Stack

- **Framework:** React 19, TypeScript 5.8, Vite 6
- **3D & Graphics:** Three.js (`three`, `@types/three`)
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`)
- **Deployment:** GitHub Pages via GitHub Actions

## Project Structure

```text
src/
├── components/
│   ├── Canvas3DBackdrop.tsx
│   ├── DataSheetEditor.tsx
│   ├── DeployModal.tsx
│   ├── PasteResumeModal.tsx
│   ├── PortfolioPreview.tsx
│   ├── ProjectsDeck3D.tsx
│   ├── QuickStartBar.tsx
│   ├── SkillsSphere3D.tsx
│   └── TiltCard3D.tsx
├── data/
├── types/
├── utils/
├── App.tsx
├── index.css
└── main.tsx
```

## Getting Started

```bash
npm install
npm run dev
```

### Build & Preview

```bash
npm run build
npm run preview
```
