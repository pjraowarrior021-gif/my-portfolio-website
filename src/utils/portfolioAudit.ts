import type { PortfolioData } from '../types/portfolio';

export interface ReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  weight: number;
  hint: string;
}

export interface PortfolioReadiness {
  score: number;
  checks: ReadinessCheck[];
}

/**
 * Computes a deterministic 0-100 Portfolio & ATS Readiness score from live PortfolioData.
 */
export function computePortfolioReadiness(data: PortfolioData): PortfolioReadiness {
  const checks: ReadinessCheck[] = [
    {
      id: 'photo',
      label: '3D Hero Photo uploaded',
      passed: Boolean(data.profile.avatarUrl && data.profile.avatarUrl.trim().length > 0),
      weight: 15,
      hint: 'Click "Add Photo" under the 3D frame to animate your portrait.',
    },
    {
      id: 'identity',
      label: 'Name, role & headline set',
      passed: Boolean(
        data.profile.name.trim() && data.profile.role.trim() && data.profile.headline.trim()
      ),
      weight: 20,
      hint: 'Click any hero text inline or edit Profile in the Data Sheet.',
    },
    {
      id: 'bio',
      label: 'About bio (>= 40 chars)',
      passed: data.profile.bio.trim().length >= 40,
      weight: 15,
      hint: 'Add a concise 2-3 sentence summary in About.',
    },
    {
      id: 'projects',
      label: 'At least 2 projects with impact',
      passed:
        data.projects.length >= 2 &&
        data.projects.some((p) => Boolean(p.impact && p.impact.trim().length > 0)),
      weight: 20,
      hint: 'Include measurable outcomes on your top projects.',
    },
    {
      id: 'experience',
      label: 'Experience & Skills populated',
      passed: data.experience.length > 0 && data.skills.length > 0,
      weight: 15,
      hint: 'Add work history and skill groups (or use Paste Resume).',
    },
    {
      id: 'contact',
      label: 'Email & at least 1 social link',
      passed: Boolean(
        data.profile.email.trim() &&
          (data.socials.github || data.socials.linkedin || data.socials.website)
      ),
      weight: 15,
      hint: 'Add your email and GitHub/LinkedIn so recruiters can reach you.',
    },
  ];

  const score = checks.reduce((sum, c) => (c.passed ? sum + c.weight : sum), 0);
  return { score, checks };
}

/**
 * Generates and downloads a standard vCard 3.0 (.vcf) digital business card.
 */
export function downloadVCard(data: PortfolioData): void {
  const name = data.profile.name.trim() || 'Portfolio Owner';
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${name}`,
    data.profile.role ? `TITLE:${data.profile.role}` : '',
    data.profile.email ? `EMAIL;TYPE=INTERNET:${data.profile.email}` : '',
    data.socials.website ? `URL:${data.socials.website}` : '',
    data.profile.location ? `ADR;TYPE=WORK:;;${data.profile.location};;;;` : '',
    data.profile.tagline ? `NOTE:${data.profile.tagline}` : '',
    'END:VCARD',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'contact'}.vcf`;
  a.click();
  URL.revokeObjectURL(url);
}
