<div align="center">

<img src="docs/images/banner.png" alt="FolioForge 3D — Editorial portfolio builder and interactive WebGL studio" width="100%" />

# FolioForge 3D

**Editorial portfolio builder and interactive WebGL studio.** Turn a structured resume datasheet into a polished 3D portfolio — edit on the left, watch the live preview update on the right, then export or host it for free.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_Site-7C3AED?style=for-the-badge&logo=githubpages&logoColor=white)](https://pjraowarrior021-gif.github.io/my-portfolio-website/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

[**Live Demo**](https://pjraowarrior021-gif.github.io/my-portfolio-website/) · [Screenshots](#screenshots) · [Features](#features) · [Tech Stack](#tech-stack) · [Project Structure](#project-structure) · [Getting Started](#getting-started)

</div>

---

## Screenshots

<table>
  <tr>
    <td width="74%" valign="top">
      <a href="docs/images/desktop-hero.png"><img src="docs/images/desktop-hero.png" alt="FolioForge 3D editor in split view: datasheet editor on the left and live editorial portfolio preview on the right" width="100%" /></a>
    </td>
    <td width="26%" valign="top">
      <a href="docs/images/mobile.png"><img src="docs/images/mobile.png" alt="FolioForge 3D responsive layout on a phone" width="100%" /></a>
    </td>
  </tr>
  <tr>
    <td align="center"><sub><b>Split-view studio</b> — structured datasheet editor on the left, live portfolio preview on the right</sub></td>
    <td align="center"><sub><b>Responsive</b> — works on phones too</sub></td>
  </tr>
</table>

<details>
<summary><b>Preview-only mode (visitor view)</b></summary>
<br />

<img src="docs/images/desktop-preview.png" alt="FolioForge 3D preview-only mode showing the finished portfolio without the editor panels" width="100%" />

</details>

## Overview

FolioForge 3D is a browser-based portfolio builder with an editorial design bent. Fill in a structured **datasheet** (identity, projects, experience, skills, quotes and certifications), pick a 3D theme, and watch the interactive Three.js-powered preview update live. When it looks right, paste your resume to auto-fill sections, replace the sample content with your own, and export or host the result — no backend required.

## Features

- **3D WebGL Scenes:** Interactive Three.js backdrop (`Canvas3DBackdrop`), 3D projects deck (`ProjectsDeck3D`), skills sphere (`SkillsSphere3D`), and 3D tilt cards (`TiltCard3D`).
- **Live Portfolio Editor:** Structured datasheet editor (`DataSheetEditor`) with instant preview (`PortfolioPreview`) and quick-start presets (`QuickStartBar`).
- **Resume Import & Export:** Paste resume text (`PasteResumeModal`) to populate portfolio sections and export/deploy (`DeployModal`).

## Tech Stack

| Layer | Technology |
| :-- | :-- |
| Framework | React 19, TypeScript 5.8, Vite 6 |
| 3D & Graphics | Three.js (`three`, `@types/three`) |
| Styling & Icons | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`) |
| Deployment | GitHub Pages via GitHub Actions |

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

## Deployment

The site is live at **https://pjraowarrior021-gif.github.io/my-portfolio-website/**. Pushes to `main` are built and deployed to GitHub Pages by the workflow in `.github/workflows/backup-pages.yml`.

## PR Artifacts

Assessment requires Node.js 22+ and an authenticated GitHub CLI. Edit `pr-notes.md` with the change summary and reviewer focus. Omit `--publish` for the local preview at `out/assessment.md`; append it to publish:

```bash
node recipes/assessment.mjs OWNER/REPO PR_NUMBER pr-notes.md
node recipes/assessment.mjs OWNER/REPO PR_NUMBER pr-notes.md --publish
```

Visual Diff builds and compares both PR commits in Chromium. Install Playwright and Chromium once, then omit `--publish` for `out/visual-diff.html` or append it to publish:

```bash
npm install --prefix . --no-save --package-lock=false playwright@1.60.0
npx playwright install chromium
node recipes/visual-diff.mjs OWNER/REPO PR_NUMBER
node recipes/visual-diff.mjs OWNER/REPO PR_NUMBER --publish
```
