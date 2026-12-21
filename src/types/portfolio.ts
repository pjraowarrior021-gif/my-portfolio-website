export type ThemeId = 'obsidian' | 'swiss' | 'terminal';

export type PortfolioSectionId =
  | 'stats'
  | 'projects'
  | 'skills'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'testimonials'
  | 'notes';

export type CaseStudyLayoutStyle = 'editorial-split' | 'full-bleed-hero' | 'gallery-grid';

export interface NoteItem {
  id: string;
  title: string;
  date: string;
  summary: string;
  url: string;
  tags: string;
}

export interface SeoSettings {
  title?: string;
  description?: string;
  ogImageUrl?: string;
  canonicalUrl?: string;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
}

export interface ProjectMetric {
  id: string;
  label: string;
  value: string;
}

export interface ProjectGalleryItem {
  id: string;
  url: string;
  alt: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  details: string;
  impact: string;
  tech: string;
  liveUrl: string;
  repoUrl: string;
  imageUrl: string;
  imageAlt?: string;
  imageSrcSet?: string;
  featured: boolean;
  slug?: string;
  challenge?: string;
  role?: string;
  process?: string;
  outcome?: string;
  metrics?: ProjectMetric[];
  gallery?: ProjectGalleryItem[];
  videoUrl?: string;
  videoPosterUrl?: string;
  layoutStyle?: CaseStudyLayoutStyle;
  demoEmbedUrl?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  period: string;
  details: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
  url: string;
}

export interface ClientItem {
  id: string;
  name: string;
  url: string;
}

export interface PressItem {
  id: string;
  outlet: string;
  title: string;
  url: string;
  year: string;
}

export interface CustomFontAsset {
  name: string;
  filename: string;
  dataUrl: string;
  sizeBytes: number;
}

export interface CustomFontsSettings {
  display?: CustomFontAsset;
  body?: CustomFontAsset;
}

export interface AnalyticsSettings {
  provider: 'none' | 'plausible' | 'umami';
  domain?: string;
  scriptUrl?: string;
}

export interface PortfolioData {
  theme: ThemeId;
  accentColor: string;
  profile: {
    name: string;
    role: string;
    headline: string;
    tagline: string;
    location: string;
    availability: string;
    avatarUrl: string;
    avatarAlt?: string;
    resumeUrl: string;
    email: string;
    contactFormEndpoint?: string;
    bookingUrl?: string;
    reelUrl?: string;
    reelPosterUrl?: string;
    bio: string;
  };
  socials: {
    github: string;
    linkedin: string;
    twitter: string;
    website: string;
    dribbble: string;
  };
  stats: StatItem[];
  projects: ProjectItem[];
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  testimonials: TestimonialItem[];
  certifications: CertificationItem[];
  clients?: ClientItem[];
  press?: PressItem[];
  notes?: NoteItem[];
  analytics?: AnalyticsSettings;
  hiddenSections?: PortfolioSectionId[];
  seo?: SeoSettings;
  customFonts?: CustomFontsSettings;
}
