import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  PortfolioData,
  ProjectItem,
  SkillGroup,
} from '../types/portfolio';

export const MAX_RESUME_CHARS = 50_000;

type SectionKey =
  | 'about'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications';

const SECTION_PATTERNS: { key: SectionKey; pattern: RegExp }[] = [
  {
    key: 'about',
    pattern: /^(?:#+\s*)?(?:about(?:\s+me)?|summary|professional\s+summary|profile|bio|objective)\s*:?\s*$/i,
  },
  {
    key: 'experience',
    pattern:
      /^(?:#+\s*)?(?:experience|work\s+experience|employment(?:\s+history)?|career(?:\s+history)?|work\s+history)\s*:?\s*$/i,
  },
  {
    key: 'education',
    pattern: /^(?:#+\s*)?(?:education|academic(?:\s+background)?|qualifications)\s*:?\s*$/i,
  },
  {
    key: 'skills',
    pattern:
      /^(?:#+\s*)?(?:skills|technical\s+skills|tech\s+stack|core\s+competencies|technologies|tools)\s*:?\s*$/i,
  },
  {
    key: 'projects',
    pattern: /^(?:#+\s*)?(?:projects|selected\s+projects|key\s+projects|portfolio|personal\s+projects)\s*:?\s*$/i,
  },
  {
    key: 'certifications',
    pattern: /^(?:#+\s*)?(?:certifications|certificates|licenses(?:\s+&\s+certifications)?|awards)\s*:?\s*$/i,
  },
];

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/;
const URL_RE = /(?:https?:\/\/|www\.)[^\s,;)>\]"']+|(?:github\.com|linkedin\.com|x\.com|twitter\.com|dribbble\.com)\/[^\s,;)>\]"']+/gi;

const DATE_RANGE_RE =
  /((?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*(?:-|–|—|to)\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|Present|Current|Now))/i;

const uid = (prefix: string, idx: number) => `${prefix}-parsed-${idx + 1}`;

function normalizeUrl(raw: string): string {
  const trimmed = raw.replace(/[.,;]+$/, '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function detectSectionHeading(line: string): SectionKey | null {
  const clean = line.trim();
  if (!clean || clean.length > 60) return null;
  for (const { key, pattern } of SECTION_PATTERNS) {
    if (pattern.test(clean)) return key;
  }
  return null;
}

function stripBullet(line: string): string {
  return line.replace(/^\s*(?:[-*•▪◦‣]|\d+[.)])\s*/, '').trim();
}

function parseExperienceLines(lines: string[]): ExperienceItem[] {
  const items: ExperienceItem[] = [];
  let current: ExperienceItem | null = null;
  const highlightLines: string[] = [];

  const flush = () => {
    if (!current) return;
    current.highlights = highlightLines.join('\n').trim();
    if (current.role || current.company || current.highlights) {
      items.push(current);
    }
    highlightLines.length = 0;
    current = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const isBullet = /^\s*[-*•▪◦‣]\s+/.test(rawLine);
    const dateMatch = trimmed.match(DATE_RANGE_RE);

    if (!isBullet && (dateMatch || /(?:\s+at\s+|\s+[|—–-]\s+)/.test(trimmed)) && trimmed.length < 130) {
      // Heuristic: start a new experience entry if this looks like a role/company/date header
      if (current && (dateMatch || highlightLines.length > 0)) {
        flush();
      }

      if (!current) {
        const period = dateMatch ? dateMatch[1].trim() : '';
        const withoutDate = dateMatch
          ? trimmed.replace(dateMatch[0], '').replace(/[|,()[\]\s-]+$/g, '').trim()
          : trimmed;

        let role = withoutDate;
        let company = '';
        const atParts = withoutDate.split(/\s+at\s+/i);
        if (atParts.length === 2) {
          role = atParts[0].trim();
          company = atParts[1].trim();
        } else {
          const sepParts = withoutDate.split(/\s*[|—–-]\s*/);
          if (sepParts.length >= 2) {
            role = sepParts[0].trim();
            company = sepParts.slice(1).join(' — ').trim();
          }
        }

        current = {
          id: uid('ex', items.length),
          role,
          company,
          period,
          location: '',
          highlights: '',
        };
        continue;
      }
    }

    if (!current) {
      current = {
        id: uid('ex', items.length),
        role: stripBullet(trimmed),
        company: '',
        period: dateMatch ? dateMatch[1].trim() : '',
        location: '',
        highlights: '',
      };
      continue;
    }

    // If company is still empty and this non-bullet line is short with optional date
    if (!current.company && !isBullet && trimmed.length < 80 && highlightLines.length === 0) {
      const period = dateMatch ? dateMatch[1].trim() : '';
      const cleaned = dateMatch
        ? trimmed.replace(dateMatch[0], '').replace(/[|,()[\]\s-]+$/g, '').trim()
        : trimmed;
      if (period && !current.period) current.period = period;
      if (cleaned) {
        current.company = cleaned;
        continue;
      }
    }

    highlightLines.push(stripBullet(trimmed));
  }

  flush();
  return items;
}

function parseEducationLines(lines: string[]): EducationItem[] {
  const items: EducationItem[] = [];
  let current: EducationItem | null = null;

  const flush = () => {
    if (current && (current.degree || current.school)) {
      items.push(current);
    }
    current = null;
  };

  for (const rawLine of lines) {
    const trimmed = stripBullet(rawLine);
    if (!trimmed) continue;

    const dateMatch = trimmed.match(DATE_RANGE_RE) || trimmed.match(/\b((?:19|20)\d{2})\b/);
    const period = dateMatch ? dateMatch[1].trim() : '';
    const withoutDate = dateMatch
      ? trimmed.replace(dateMatch[0], '').replace(/[|,()[\]\s-]+$/g, '').trim()
      : trimmed;

    if (!current || dateMatch) {
      flush();
      const parts = withoutDate.split(/\s*(?:,|—|–|-|\||at)\s+/);
      current = {
        id: uid('ed', items.length),
        degree: parts[0]?.trim() || withoutDate,
        school: parts.slice(1).join(', ').trim(),
        period,
        details: '',
      };
    } else if (!current.school) {
      current.school = withoutDate;
    } else {
      current.details = current.details ? `${current.details} ${trimmed}` : trimmed;
    }
  }

  flush();
  return items;
}

function parseSkillLines(lines: string[]): SkillGroup[] {
  const groups: SkillGroup[] = [];
  const uncategorized: string[] = [];

  for (const rawLine of lines) {
    const trimmed = stripBullet(rawLine);
    if (!trimmed) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 1 && colonIdx < 36) {
      const category = trimmed.slice(0, colonIdx).trim();
      const rest = trimmed.slice(colonIdx + 1).trim();
      const tokens = rest
        .split(/[,|•;/]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (tokens.length > 0) {
        groups.push({
          id: uid('sk', groups.length),
          category,
          items: tokens.join(', '),
        });
        continue;
      }
    }

    const tokens = trimmed
      .split(/[,|•;/]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    uncategorized.push(...tokens);
  }

  if (uncategorized.length > 0) {
    const unique = Array.from(new Set(uncategorized));
    groups.push({
      id: uid('sk', groups.length),
      category: groups.length > 0 ? 'Additional Skills' : 'Skills',
      items: unique.join(', '),
    });
  }

  return groups;
}

function parseProjectLines(lines: string[]): ProjectItem[] {
  const items: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  const flush = () => {
    if (current && (current.title || current.summary)) {
      items.push(current);
    }
    current = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flush();
      continue;
    }

    const isBullet = /^\s*[-*•▪◦‣]\s+/.test(rawLine);
    const urls = (trimmed.match(URL_RE) || []).map(normalizeUrl);
    const lineNoUrls = trimmed.replace(URL_RE, '').replace(/[()[\]]+\s*$/g, '').trim();

    if (!current || (!isBullet && lineNoUrls.length < 90 && !/^(?:tech|stack|tools)\s*:/i.test(lineNoUrls))) {
      if (current && (current.summary || isBullet === false)) {
        flush();
      }
      if (!current) {
        const cleanTitle = stripBullet(lineNoUrls).split(/\s*[—–|:]\s*/);
        const title = cleanTitle[0]?.trim() || 'Project';
        const inlineSummary = cleanTitle.slice(1).join(' — ').trim();
        const repoUrl = urls.find((u) => /github\.com|gitlab\.com/i.test(u)) || '';
        const liveUrl = urls.find((u) => u !== repoUrl) || '';

        current = {
          id: uid('pr', items.length),
          title,
          category: 'Project',
          summary: inlineSummary,
          details: '',
          impact: '',
          tech: '',
          liveUrl,
          repoUrl,
          imageUrl: '',
          featured: items.length < 3,
        };
        continue;
      }
    }

    const clean = stripBullet(lineNoUrls);
    if (/^(?:tech|stack|tools|built with)\s*:/i.test(clean)) {
      current.tech = clean.replace(/^(?:tech|stack|tools|built with)\s*:/i, '').trim();
    } else if (clean) {
      current.summary = current.summary ? `${current.summary} ${clean}` : clean;
    }

    for (const u of urls) {
      if (/github\.com|gitlab\.com/i.test(u) && !current.repoUrl) current.repoUrl = u;
      else if (!current.liveUrl) current.liveUrl = u;
    }
  }

  flush();
  return items;
}

function parseCertificationLines(lines: string[]): CertificationItem[] {
  const items: CertificationItem[] = [];
  for (const rawLine of lines) {
    const trimmed = stripBullet(rawLine);
    if (!trimmed) continue;

    const yearMatch = trimmed.match(/\b((?:19|20)\d{2})\b/);
    const year = yearMatch ? yearMatch[1] : '';
    const urls = (trimmed.match(URL_RE) || []).map(normalizeUrl);
    const cleaned = trimmed
      .replace(URL_RE, '')
      .replace(/\b(?:19|20)\d{2}\b/, '')
      .replace(/[|,()[\]\s—–-]+$/g, '')
      .trim();

    const parts = cleaned.split(/\s*[—–|-]\s*/);
    items.push({
      id: uid('ct', items.length),
      name: parts[0]?.trim() || cleaned,
      issuer: parts.slice(1).map((p) => p.trim()).filter(Boolean).join(' — '),
      year,
      url: urls[0] || '',
    });
  }
  return items;
}

/**
 * Deterministic, zero-fabrication heuristic parser that extracts PortfolioData fields
 * strictly from the provided resume or bio text.
 */
export function parseResume(rawText: string): Partial<PortfolioData> {
  const text = rawText.slice(0, MAX_RESUME_CHARS).trim();
  if (!text) return {};

  const lines = text.split(/\r?\n/);

  // 1. Extract email & social URLs across full text
  const emailMatch = text.match(EMAIL_RE);
  const email = emailMatch ? emailMatch[0].trim() : '';

  const allUrls = Array.from(new Set((text.match(URL_RE) || []).map(normalizeUrl)));
  const socials: PortfolioData['socials'] = {
    github: '',
    linkedin: '',
    twitter: '',
    website: '',
    dribbble: '',
  };

  for (const url of allUrls) {
    const lower = url.toLowerCase();
    if (lower.includes('github.com/')) {
      if (!socials.github) socials.github = url;
    } else if (lower.includes('linkedin.com/')) {
      if (!socials.linkedin) socials.linkedin = url;
    } else if (lower.includes('x.com/') || lower.includes('twitter.com/')) {
      if (!socials.twitter) socials.twitter = url;
    } else if (lower.includes('dribbble.com/')) {
      if (!socials.dribbble) socials.dribbble = url;
    } else if (!socials.website) {
      socials.website = url;
    }
  }

  // 2. Partition lines into header preamble and named sections
  const preamble: string[] = [];
  const sections: Record<SectionKey, string[]> = {
    about: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
  };

  let activeSection: SectionKey | null = null;
  for (const line of lines) {
    const detected = detectSectionHeading(line);
    if (detected) {
      activeSection = detected;
      continue;
    }
    if (activeSection) {
      sections[activeSection].push(line);
    } else {
      preamble.push(line);
    }
  }

  // 3. Extract name, role, or short bio from preamble
  const cleanPreamble = preamble
    .map((l) => {
      const stripped = l
        .replace(EMAIL_RE, '')
        .replace(URL_RE, '')
        .replace(PHONE_RE, '')
        .replace(/[|•·,]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      // Skip lines that are just leftover connector words like "Reach me at or"
      if (/^(?:reach\s+me\s+at|contact(?:\s+me)?(?:\s+at)?|email|or|and)$/i.test(stripped)) {
        return '';
      }
      // Require at least two alphabetic words so symbol/number garbage is ignored
      const alphaWords = stripped.match(/[a-zA-Z]{2,}/g) || [];
      return alphaWords.length >= 2 ? stripped : '';
    })
    .filter(Boolean);

  let name = '';
  let role = '';
  let bioFromPreamble = '';

  if (cleanPreamble.length > 0) {
    const first = cleanPreamble[0];
    if (first.split(/\s+/).length <= 5 && first.length <= 50 && !/[.!?]$/.test(first)) {
      name = first;
      if (cleanPreamble.length > 1) {
        const second = cleanPreamble[1];
        if (second.split(/\s+/).length <= 10 && second.length <= 80 && !/[.!?]$/.test(second)) {
          role = second;
          if (cleanPreamble.length > 2) {
            bioFromPreamble = cleanPreamble.slice(2).join(' ');
          }
        } else {
          bioFromPreamble = cleanPreamble.slice(1).join(' ');
        }
      }
    } else {
      // Looks like a pure bio snippet
      bioFromPreamble = cleanPreamble.join(' ');
    }
  }

  const aboutText = sections.about.map((l) => l.trim()).filter(Boolean).join('\n').trim();
  const bio = aboutText || bioFromPreamble;

  const experience = parseExperienceLines(sections.experience);
  const education = parseEducationLines(sections.education);
  const skills = parseSkillLines(sections.skills);
  const projects = parseProjectLines(sections.projects);
  const certifications = parseCertificationLines(sections.certifications);

  const result: Partial<PortfolioData> = {};

  if (name || role || email || bio) {
    result.profile = {
      name,
      role,
      headline: '',
      tagline: '',
      location: '',
      availability: '',
      avatarUrl: '',
      resumeUrl: '',
      email,
      contactFormEndpoint: '',
      bio,
    };
  }

  if (socials.github || socials.linkedin || socials.twitter || socials.website || socials.dribbble) {
    result.socials = socials;
  }

  if (projects.length > 0) result.projects = projects;
  if (experience.length > 0) result.experience = experience;
  if (education.length > 0) result.education = education;
  if (skills.length > 0) result.skills = skills;
  if (certifications.length > 0) result.certifications = certifications;

  return result;
}

/**
 * Generates a copyable AI prompt aligned to the exact PortfolioData TypeScript contract
 * in src/types/portfolio.ts so users can convert any resume/bio into valid importable JSON.
 */
export function buildPortfolioAiPrompt(): string {
  return `Convert my resume or bio below into a single valid JSON object matching this exact TypeScript interface (output ONLY raw JSON with no markdown fences or commentary):

interface PortfolioData {
  theme: 'obsidian' | 'swiss' | 'terminal';
  accentColor: string; // hex e.g. "#D97706"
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
  stats: Array<{ id: string; label: string; value: string }>;
  projects: Array<{
    id: string;
    title: string;
    category: string;
    summary: string;
    details: string;
    impact: string;
    tech: string; // comma-separated
    liveUrl: string;
    repoUrl: string;
    imageUrl: string;
    featured: boolean;
  }>;
  experience: Array<{
    id: string;
    role: string;
    company: string;
    period: string;
    location: string;
    highlights: string; // newline-separated bullets
  }>;
  education: Array<{
    id: string;
    degree: string;
    school: string;
    period: string;
    details: string;
  }>;
  skills: Array<{
    id: string;
    category: string;
    items: string; // comma-separated
  }>;
  testimonials: Array<{
    id: string;
    quote: string;
    author: string;
    role: string;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    year: string;
    url: string;
  }>;
}

Rules:
- Use only facts present in my text. Never invent metrics, stats, testimonials, dates, or URLs.
- Leave unknown string fields as "" and unknown arrays as [].
- Generate unique string ids (e.g. "pr-1", "ex-1", "sk-1").

My resume / bio:
[PASTE YOUR RESUME OR BIO HERE]`;
}
