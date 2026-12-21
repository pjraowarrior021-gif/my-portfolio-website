import type { PortfolioData } from '../types/portfolio';

export const ACCENT_PRESETS = [
  { name: 'Cobalt', hex: '#2563eb' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Rose', hex: '#e11d48' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Violet', hex: '#7c3aed' },
] as const;

export const SAMPLE_PORTFOLIO: PortfolioData = {
  theme: 'obsidian',
  accentColor: '#10b981',
  profile: {
    name: 'Aarav Mehta',
    role: 'Full-Stack Engineer & Product Architect',
    headline: 'I engineer fast, resilient web products from zero to scale.',
    tagline:
      'Specialized in TypeScript, distributed backends, and tactile user interfaces that feel effortless at 60fps.',
    location: 'Bengaluru, India | Remote Worldwide',
    availability: 'Open to Senior / Staff Roles & Select Advisory',
    avatarUrl: '',
    avatarAlt: '',
    resumeUrl: '#contact',
    email: 'aarav.mehta@example.com',
    contactFormEndpoint: '',
    bookingUrl: '',
    reelUrl: '',
    reelPosterUrl: '',
    bio: 'Over the last 6+ years I have designed and shipped high-throughput developer tools, fintech dashboards, and real-time collaborative apps. I care deeply about clean architecture, sub-100ms interactions, and bridging systems engineering with thoughtful visual craft.',
  },
  socials: {
    github: 'https://github.com/aaravmehta',
    linkedin: 'https://linkedin.com/in/aaravmehta',
    twitter: 'https://x.com/aaravmehta',
    website: 'https://aaravmehta.dev',
    dribbble: '',
  },
  stats: [
    { id: 'st-1', label: 'Years Experience', value: '6+' },
    { id: 'st-2', label: 'Production Launches', value: '24' },
    { id: 'st-3', label: 'P99 API Latency', value: '38ms' },
    { id: 'st-4', label: 'Open-Source Stars', value: '4.2k' },
  ],
  projects: [
    {
      id: 'pr-1',
      title: 'PulseGrid Observability',
      category: 'Systems & Data',
      summary: 'Real-time distributed tracing and log explorer handling 120k events/sec in the browser.',
      details:
        'Built a custom WebGL canvas timeline and virtualized log table capable of scrubbing millions of spans without frame drops. Reduced client memory footprint by 64% using typed-array ring buffers.',
      impact: 'Adopted by 45+ engineering teams; cut incident triage time by 52%.',
      tech: 'TypeScript, React, WebGL, Rust, ClickHouse',
      liveUrl: 'https://example.com/pulsegrid',
      repoUrl: 'https://github.com/example/pulsegrid',
      imageUrl: '',
      imageAlt: 'PulseGrid distributed tracing dashboard',
      featured: true,
      role: 'Lead Frontend & Systems Engineer',
      challenge:
        'Engineers debugged incidents across three separate tools, and the existing trace viewer stalled above 50k spans per query.',
      process:
        'Profiled the rendering pipeline, moved trace storage into typed-array ring buffers, and built a virtualized span table with a WebGL timeline scrubber.',
      outcome:
        'Incident triage is now a single-tab workflow, and the viewer holds 60fps while scrubbing a full day of spans.',
      metrics: [
        { id: 'm-1', label: 'Events per second', value: '120k' },
        { id: 'm-2', label: 'Client memory cut', value: '64%' },
        { id: 'm-3', label: 'Teams onboarded', value: '45+' },
      ],
      gallery: [],
      videoUrl: '',
      videoPosterUrl: '',
    },
    {
      id: 'pr-2',
      title: 'Kinetix Design System',
      category: 'Frontend & UI',
      summary: 'Accessible multi-brand component library and token pipeline powering 14 web apps.',
      details:
        'Authored 48 WCAG AA-compliant primitives with keyboard-first navigation, automated visual regression tests, and zero-runtime CSS token compilation.',
      impact: 'Eliminated 30% duplicated UI code across 4 product squads.',
      tech: 'TypeScript, Tailwind CSS, Radix, Playwright, Storybook',
      liveUrl: 'https://example.com/kinetix',
      repoUrl: 'https://github.com/example/kinetix',
      imageUrl: '',
      imageAlt: '',
      featured: true,
      role: 'Design Systems Lead',
      challenge:
        'Four product squads maintained separate UI kits, producing inconsistent keyboard behavior and duplicated CSS.',
      process:
        'Defined a three-tier token pipeline, shipped 48 accessible primitives, and added automated visual regression checks to every pull request.',
      outcome:
        'One shared library now powers 14 apps, with documented focus behavior and a single upgrade path.',
      metrics: [
        { id: 'm-1', label: 'Accessible primitives', value: '48' },
        { id: 'm-2', label: 'Duplicated UI removed', value: '30%' },
        { id: 'm-3', label: 'Apps powered', value: '14' },
      ],
      gallery: [],
    },
    {
      id: 'pr-3',
      title: 'EdgeCache KV Studio',
      category: 'Developer Tools',
      summary: 'Local-first edge worker debugger and key-value inspector with time-travel snapshots.',
      details:
        'Created an interactive SQLite-backed emulator for Cloudflare Workers KV and Durable Objects with instant diffing and request replay.',
      impact: '4,200+ GitHub stars and featured in JavaScript Weekly.',
      tech: 'Node.js, Vite, Cloudflare Workers, SQLite',
      liveUrl: 'https://example.com/edgecache',
      repoUrl: 'https://github.com/example/edgecache',
      imageUrl: '',
      featured: false,
    },
    {
      id: 'pr-4',
      title: 'FinLedger Core API',
      category: 'Systems & Data',
      summary: 'Double-entry ledger engine with idempotent webhook processing and audit trails.',
      details:
        'Designed strict serializable Postgres transactions, automated reconciliation workers, and HMAC-signed webhook delivery with exponential backoff.',
      impact: 'Processed $18M+ monthly volume with 99.995% uptime.',
      tech: 'Go, PostgreSQL, Redis, Docker',
      liveUrl: '',
      repoUrl: 'https://github.com/example/finledger',
      imageUrl: '',
      featured: true,
    },
  ],
  experience: [
    {
      id: 'ex-1',
      role: 'Staff Frontend & Systems Engineer',
      company: 'Veridian Cloud',
      period: '2023 - Present',
      location: 'Bengaluru / Remote',
      highlights:
        'Led architecture of the real-time telemetry console serving 80k daily active developers.\nCut initial bundle size by 48% and improved Interaction to Next Paint (INP) from 240ms to 42ms.',
    },
    {
      id: 'ex-2',
      role: 'Senior Full-Stack Engineer',
      company: 'NovaPay Fintech',
      period: '2021 - 2023',
      location: 'Bengaluru',
      highlights:
        'Built merchant settlement dashboard and automated payout reconciliation pipeline.\nMentored 6 engineers and introduced contract testing across 12 microservices.',
    },
    {
      id: 'ex-3',
      role: 'Software Engineer',
      company: 'PixelCraft Labs',
      period: '2019 - 2021',
      location: 'Pune',
      highlights:
        'Shipped interactive SaaS analytics portals and custom rich-text collaboration editors.',
    },
  ],
  education: [
    {
      id: 'ed-1',
      degree: 'B.Tech in Computer Science & Engineering',
      school: 'National Institute of Technology',
      period: '2015 - 2019',
      details: 'Graduated with Distinction; Focus on Distributed Systems & Human-Computer Interaction.',
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Languages & Core',
      items: 'TypeScript, JavaScript, Go, Rust, Python, SQL',
    },
    {
      id: 'sk-2',
      category: 'Frontend & Motion',
      items: 'React, Next.js, Astro, Tailwind CSS, WebGL, Accessibility (WCAG)',
    },
    {
      id: 'sk-3',
      category: 'Backend & Infra',
      items: 'Node.js, PostgreSQL, Redis, Cloudflare Workers, Docker, GitHub Actions',
    },
  ],
  testimonials: [
    {
      id: 'ts-1',
      quote:
        'Aarav has a rare ability to debug a gnarly database lock in the morning and refine a micro-interaction until it feels native by afternoon.',
      author: 'Maya Lin',
      role: 'VP of Engineering, Veridian Cloud',
    },
    {
      id: 'ts-2',
      quote:
        'Every product Aarav touches gets measurably faster and cleaner. His design system cut our feature delivery time in half.',
      author: 'Rohan Kapoor',
      role: 'Head of Product, NovaPay',
    },
  ],
  certifications: [
    {
      id: 'ct-1',
      name: 'AWS Certified Solutions Architect',
      issuer: 'Amazon Web Services',
      year: '2024',
      url: '',
    },
  ],
  clients: [
    { id: 'cl-1', name: 'Veridian Cloud', url: 'https://example.com' },
    { id: 'cl-2', name: 'NovaPay', url: 'https://example.com' },
    { id: 'cl-3', name: 'PixelCraft Labs', url: 'https://example.com' },
  ],
  press: [
    {
      id: 'ps-1',
      outlet: 'JavaScript Weekly',
      title: 'EdgeCache KV Studio: a local-first worker debugger',
      url: 'https://example.com/press/edgecache',
      year: '2025',
    },
    {
      id: 'ps-2',
      outlet: 'Systems Interface',
      title: 'How PulseGrid keeps 120k events per second at 60fps',
      url: 'https://example.com/press/pulsegrid',
      year: '2025',
    },
  ],
  analytics: { provider: 'none', domain: '', scriptUrl: '' },
  seo: {
    canonicalUrl: 'https://portfolio-rho-blue-86f6wui9le.vercel.app/',
  },
};

export const EMPTY_PORTFOLIO: PortfolioData = {
  theme: 'obsidian',
  accentColor: '#2563eb',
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
    theme: 'obsidian',
    accentColor: '#2563eb',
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
