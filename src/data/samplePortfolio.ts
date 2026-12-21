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
    name: 'Hannah Osei',
    role: 'Software Engineer',
    headline: 'Frontend systems, forms, and fast web apps.',
    tagline:
      'Eight years shipping production React and TypeScript for publishing teams, municipal transit tools, and billing software.',
    location: 'Toronto, Canada',
    availability: 'Available for Q1 contracts',
    avatarUrl: '',
    avatarAlt: '',
    resumeUrl: '',
    email: 'hannah@example.com',
    contactFormEndpoint: '',
    bookingUrl: '',
    reelUrl: '',
    reelPosterUrl: '',
    bio: 'I work on web applications where reliability matters more than novelty: complex forms, internal queues, and customer-facing tools that have to load fast on older laptops.\n\nMost recently I led frontend work for a regional news platform. Before that I built client sites and reporting tools for small Canadian nonprofits.',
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
      title: 'Copy Desk Queue',
      category: 'Editorial tools',
      summary:
        'A single review screen where reporters and editors track corrections, sign-offs, and publish times.',
      details:
        'Keyboard navigation and inline diffs let editors approve stories without switching tabs. Unsent drafts save to IndexedDB and sync when the connection recovers.',
      impact: 'Cut three legacy screens down to one workflow used on both laptops and tablets.',
      tech: 'TypeScript, React, TanStack Query, PostgreSQL',
      liveUrl: 'https://example.com/work/copy-desk',
      repoUrl: '',
      imageUrl: '',
      imageAlt: '',
      featured: true,
      role: 'Frontend lead',
      challenge:
        'Editors tracked approvals across shared docs, chat messages, and an aging desktop-only CMS. Field reporters regularly lost notes on patchy mobile connections.',
      process:
        'Sat with six desk editors to map every handoff, then prototyped a single-column queue ordered around the actual edit pass: headline, body, notes, approve.',
      outcome:
        'Every desk adopted the queue in six weeks. Draft autosave eliminated lost field edits during weekend coverage.',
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
        'An end-of-shift log for a bike courier co-op, designed for one-handed phone entry.',
      details:
        'One short form records incidents, open deliveries, and the next rider on shift. The office can print the entire day as a single letter-sized sheet.',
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
      title: 'Transit Map Archive',
      category: 'Side project',
      summary: 'A searchable archive of scanned regional transit maps with keyboard zoom and offline caching.',
      details:
        'Indexes maps by decade and route number with zero tracking scripts. High-res scans tile cleanly in the browser for fast panning.',
      impact: '',
      tech: 'Astro, TypeScript, IndexedDB',
      liveUrl: 'https://example.com/work/transit-archive',
      repoUrl: 'https://github.com/example/transit-archive',
      imageUrl: '',
      imageAlt: '',
      featured: false,
      gallery: [],
    },
  ],
  experience: [
    {
      id: 'ex-1',
      role: 'Senior Frontend Engineer',
      company: 'Globe Press Systems',
      period: '2021 - Present',
      location: 'Toronto (hybrid)',
      highlights:
        'Build and maintain the browser tools editors use to file, copy-edit, and publish articles.\nOwn the shared component library and run accessibility reviews before every release.\nPair with backend engineers on offline draft sync and caching.',
    },
    {
      id: 'ex-2',
      role: 'Web Developer',
      company: 'Harbour Digital Co-op',
      period: '2019 - 2021',
      location: 'Montreal',
      highlights:
        'Delivered public websites and member portals for libraries, theaters, and civic groups.\nReplaced hand-edited HTML templates with a simple static build that staff could publish themselves.',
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
