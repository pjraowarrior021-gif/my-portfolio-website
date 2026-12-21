import type { PortfolioData } from '../types/portfolio';

export const ACCENT_PRESETS = [
  { name: 'Vermilion', hex: '#B33A1B' },
  { name: 'Ink', hex: '#1B1915' },
  { name: 'Cobalt', hex: '#1F4B8E' },
  { name: 'Moss', hex: '#4A6741' },
  { name: 'Ochre', hex: '#A8741A' },
  { name: 'Plum', hex: '#6F3B58' },
] as const;

export const SAMPLE_PORTFOLIO: PortfolioData = {
  theme: 'swiss',
  accentColor: '#B33A1B',
  profile: {
    name: 'Mara Ellison',
    role: 'Product Engineer',
    headline: 'I build web tools that stay out of the way.',
    tagline:
      'Frontend engineer with a newsroom background. I work on editing tools, data-heavy dashboards, and the quiet details that make software easier to use.',
    location: 'Lisbon, Portugal',
    availability: 'Open to contract work',
    avatarUrl: '',
    avatarAlt: '',
    resumeUrl: '',
    email: 'mara@example.com',
    contactFormEndpoint: '',
    bookingUrl: '',
    reelUrl: '',
    reelPosterUrl: '',
    bio: 'I am a product engineer with a background in newsroom software. Most of my work sits on the frontend: turning messy data into screens that people can read at a glance. I also write the backend when a feature needs it, and I prefer plain infrastructure that is easy for the next person to hand over.\n\nBefore moving into engineering full time, I spent two years as a local news reporter. That is where I learned to care about deadlines, accuracy, and interfaces that still work on a bad connection.',
  },
  socials: {
    github: 'https://github.com/example',
    linkedin: 'https://www.linkedin.com/in/example',
    twitter: '',
    website: '',
    dribbble: '',
  },
  stats: [],
  projects: [
    {
      id: 'pr-1',
      title: 'Ledger Review Queue',
      category: 'Editorial tools',
      summary:
        'A review queue for reporters and editors that keeps corrections, approvals, and publishing notes in one place.',
      details:
        'Built the editing view around keyboard shortcuts and inline diffs so editors can move through a story without reaching for the mouse. Drafts autosave locally and sync back once a connection returns.',
      impact: 'Replaced three separate review screens with one queue that works on laptops and tablets.',
      tech: 'TypeScript, React, TanStack Query, PostgreSQL',
      liveUrl: 'https://example.com/work/ledger-review',
      repoUrl: '',
      imageUrl: '',
      imageAlt: '',
      featured: true,
      role: 'Frontend lead',
      challenge:
        'Editors tracked story reviews in shared documents, chat threads, and a legacy tool that only worked on desktop. Handoffs were easy to miss, and most of the process broke down when someone was reporting from the field.',
      process:
        'I interviewed six editors, mapped the review steps that happened most often, and built a queue that shows one story at a time with its full history. The layout follows the order of a print edit: headline, lede, notes, then sign-off.',
      outcome:
        'Reviews now happen in a single screen on laptops and tablets. Drafts save locally when reporters lose signal and sync when they reconnect.',
      metrics: [],
      gallery: [],
      videoUrl: '',
      videoPosterUrl: '',
    },
    {
      id: 'pr-2',
      title: 'Shift Handover',
      category: 'Operations',
      summary:
        'A small handover log for a bike courier co-op, built to be used on a phone at the end of a shift.',
      details:
        'The whole app is one form: what happened, what needs a follow-up, and who is on next. Notes stay on the device until they are sent, and the back office can print the day as a single sheet.',
      impact: '',
      tech: 'SvelteKit, SQLite, Fly.io',
      liveUrl: '',
      repoUrl: 'https://github.com/example/shift-handover',
      imageUrl: '',
      imageAlt: '',
      featured: false,
      gallery: [],
    },
    {
      id: 'pr-3',
      title: 'Reading Room',
      category: 'Side project',
      summary: 'A quiet RSS reader for long essays, with keyboard navigation and no recommendation feed.',
      details:
        'Feeds are grouped by publication, not by algorithm. The reader keeps a local archive of everything saved so articles stay readable offline.',
      impact: '',
      tech: 'Astro, TypeScript, IndexedDB',
      liveUrl: 'https://example.com/work/reading-room',
      repoUrl: 'https://github.com/example/reading-room',
      imageUrl: '',
      imageAlt: '',
      featured: false,
      gallery: [],
    },
  ],
  experience: [
    {
      id: 'ex-1',
      role: 'Frontend Engineer',
      company: 'Northline Media',
      period: '2021 - Present',
      location: 'Lisbon (hybrid)',
      highlights:
        'Work on the newsroom tools reporters and editors use to file, edit, and publish stories.\nMaintain the shared component library and review accessibility on every new feature.\nPair with designers on layout experiments for long-form reading.',
    },
    {
      id: 'ex-2',
      role: 'Web Developer',
      company: 'Studio Kestrel',
      period: '2019 - 2021',
      location: 'Porto',
      highlights:
        'Built sites and small client portals for museums, theaters, and independent publishers.\nMoved the studio from hand-copied HTML templates to a static build step that non-developers could run.',
    },
  ],
  education: [
    {
      id: 'ed-1',
      degree: 'BSc Computer Science',
      school: 'University of Porto',
      period: '2015 - 2019',
      details:
        'Coursework in human-computer interaction and information retrieval. Thesis on typographic defaults for dense data tables.',
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Languages',
      items: 'TypeScript, JavaScript, HTML, CSS, SQL, a little Go',
    },
    {
      id: 'sk-2',
      category: 'Frontend',
      items: 'React, SvelteKit, Vite, Tailwind CSS, Playwright, Web Accessibility',
    },
    {
      id: 'sk-3',
      category: 'Tools and infrastructure',
      items: 'Node.js, PostgreSQL, SQLite, Docker, GitHub Actions, Cloudflare',
    },
  ],
  testimonials: [],
  certifications: [],
  clients: [],
  press: [],
  analytics: { provider: 'none', domain: '', scriptUrl: '' },
  seo: {
    canonicalUrl: 'https://portfolio-rho-blue-86f6wui9le.vercel.app/',
  },
};

export const EMPTY_PORTFOLIO: PortfolioData = {
  theme: 'swiss',
  accentColor: '#B33A1B',
  profile: {
    name: '',
    role: '',
    headline: '',
    tagline: '',
    location: '',
    availability: '',
    avatarUrl: '',
    avatarAlt: '',
    resumeUrl: '',
    email: '',
    contactFormEndpoint: '',
    bookingUrl: '',
    reelUrl: '',
    reelPosterUrl: '',
    bio: '',
  },
  socials: {
    github: '',
    linkedin: '',
    twitter: '',
    website: '',
    dribbble: '',
  },
  stats: [],
  projects: [],
  experience: [],
  education: [],
  skills: [],
  testimonials: [],
  certifications: [],
};

export function emptyPortfolio(): PortfolioData {
  return {
    theme: 'swiss',
    accentColor: '#B33A1B',
    profile: {
      name: '',
      role: '',
      headline: '',
      tagline: '',
      location: '',
      availability: '',
      avatarUrl: '',
      avatarAlt: '',
      resumeUrl: '',
      email: '',
      contactFormEndpoint: '',
      bookingUrl: '',
      reelUrl: '',
      reelPosterUrl: '',
      bio: '',
    },
    socials: {
      github: '',
      linkedin: '',
      twitter: '',
      website: '',
      dribbble: '',
    },
    stats: [],
    projects: [],
    experience: [],
    education: [],
    skills: [],
    testimonials: [],
    certifications: [],
    clients: [],
    press: [],
    analytics: { provider: 'none', domain: '', scriptUrl: '' },
  };
}
