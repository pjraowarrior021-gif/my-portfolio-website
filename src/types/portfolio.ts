export type ThemeId = 'obsidian' | 'swiss' | 'terminal';

export interface StatItem {
  id: string;
  label: string;
  value: string;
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
  featured: boolean;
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
    resumeUrl: string;
    email: string;
    contactFormEndpoint?: string;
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
}
