# DESIGN.md · FolioForge 3D

## What this is

A browser-based portfolio studio. A person fills in one structured sheet, looks at it through a chosen layout, and exports a self-contained HTML file or a PDF. The interface should feel like working at a quiet editing desk: paper, ink, rules, and one accent color. Nothing decorative competes with the work.

## Palette

All studio colors come from tokens in `src/index.css`.

| Token | Value | Role |
| --- | --- | --- |
| `paper` | `#F4F0E8` | App background |
| `paper-deep` | `#EAE4D8` | Secondary bands, hover surfaces |
| `surface` | `#FBF8F2` | Modals, cards, inputs |
| `surface-2` | `#F0EAE0` | Recessed controls |
| `ink` | `#1B1915` | Primary text |
| `ink-soft` | `#37332B` | Body copy |
| `muted` | `#665F52` | Secondary copy, labels |
| `faint` | `#8A8170` | Placeholders, disabled text |
| `line` | `#D8D0C0` | Hairline rules and borders |
| `line-strong` | `#B9AE9A` | Emphasized borders |
| `accent` | `#B33A1B` | Primary actions, active marks, links |
| `accent-hover` | `#962F15` | Accent hover |
| `accent-fg` | `#FFF9F2` | Text on accent |
| `accent-soft` | `#F2E0D5` | Selected rows, soft accent fills |
| `scrim` | `rgb(27 25 21 / 0.5)` | Modal backdrop |

Template palettes live in `src/templates/catalog.ts` and are applied inline to the preview; they are separate from the studio shell.

## Typography

- **Display:** Instrument Serif 400, tight leading. Used for page titles, template names, section headings, and large numbers.
- **UI:** Instrument Sans 400 to 600. Used for labels, buttons, body copy, and navigation.
- **Meta:** JetBrains Mono 400 to 500. Used for keyboard hints, counts, and step numbers only.
- Headings stay sentence case. No tracked-out uppercase eyebrows. No two-line headline gymnastics.

## Form and space

- Radii: 2 to 6px. Avoid large rounded cards and pill-shaped controls.
- Borders do the structural work. Prefer a hairline rule or a 1px outline over a drop shadow.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px.
- Layout uses a max width around 1440px in the studio and 1180px inside portfolio previews.
- Buttons are solid accent (one primary per area), outlined, or plain text. No gradient buttons, icon bubbles, or decorative dots.

## Motion

- Motion explains a change: a modal enters, a panel opens, a 3D scene settles.
- Animate transform and opacity only. Never animate layout properties or use `transition: all`.
- Respect `prefers-reduced-motion: reduce`. Portfolio templates render their content immediately, without scroll-reveal choreography.

## Templates

Every template renders the same complete portfolio: profile and image, selected work with thumbnails, skills, experience, education, testimonials, contact, 3D scene, case studies, and analytics hooks. Layouts differ in typography, palette, and composition, not in what they can display.

New templates should choose a deliberate type pair, a restrained palette, and a clear grid. Avoid generic dark SaaS gradients and glass cards.

## Copy

Write plainly and in a human voice. Short sentences, real nouns, no hype. No invented metrics, testimonials, client logos, or awards in sample content. No emoji. No exclamation marks in interface copy. Use one ellipsis character where text loads or is cut off.

## Accessibility

- Contrast at least 4.5:1 for body text and 3:1 for large text and controls.
- Keyboard focus is always visible: 2px ink outline with offset.
- Modals trap focus, close on Escape, and restore focus to their trigger.
- Icon-only buttons have an accessible name. Decorative icons use `aria-hidden`.
- Inputs have visible labels, not just placeholders. Errors are specific and announced.
- Touch targets are at least 44px where practical and never below 32px.
