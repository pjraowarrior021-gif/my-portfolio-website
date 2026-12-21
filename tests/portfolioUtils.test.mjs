import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { SAMPLE_PORTFOLIO } = require('../.test-dist/data/samplePortfolio.js');
const { getContrastForeground } = require('../.test-dist/utils/color.js');
const { parseCsv, toCsv } = require('../.test-dist/utils/csv.js');
const { generateStandaloneHtml } = require('../.test-dist/utils/exportHtml.js');
const { generateSiteBundle } = require('../.test-dist/utils/exportBundle.js');
const {
  assignProjectSlugs,
  buildJsonLd,
  buildRobots,
  buildSitemap,
  slugify,
} = require('../.test-dist/utils/exportSeo.js');
const { crc32, createZip } = require('../.test-dist/utils/zip.js');
const { buildSvgFaviconDataUrl } = require('../.test-dist/utils/image.js');
const { parseResume } = require('../.test-dist/utils/parseResume.js');
const { escapeHtml, safeAccentColor, safeImageUrl, safeUrl } = require('../.test-dist/utils/sanitize.js');

describe('sanitize utilities', () => {
  it('permits safe URLs and blocks javascript:/data: protocols', () => {
    assert.equal(safeUrl('https://example.com/path'), 'https://example.com/path');
    assert.equal(safeUrl('http://localhost:3000'), 'http://localhost:3000/');
    assert.equal(safeUrl('mailto:dev@example.com'), 'mailto:dev@example.com');
    assert.equal(safeUrl('#projects'), '#projects');
    assert.equal(safeUrl('javascript:alert(1)'), null);
    assert.equal(safeUrl('data:text/html,<script>alert(1)</script>'), null);
    assert.equal(safeUrl(''), null);
  });

  it('validates image URLs including safe raster data URLs', () => {
    assert.equal(safeImageUrl('https://cdn.example.com/img.png'), 'https://cdn.example.com/img.png');
    assert.equal(
      safeImageUrl('data:image/webp;base64,UklGRh4AAABXRUJQ'),
      'data:image/webp;base64,UklGRh4AAABXRUJQ'
    );
    assert.equal(safeImageUrl('data:image/svg+xml,<svg onload=alert(1)>'), null);
    assert.equal(safeImageUrl('javascript:alert(1)'), null);
  });

  it('validates hex accent colors with fallback', () => {
    assert.equal(safeAccentColor('#2DD4BF'), '#2DD4BF');
    assert.equal(safeAccentColor('red;background:url(x)', '#D97706'), '#D97706');
  });

  it('escapes HTML/XML characters', () => {
    assert.equal(
      escapeHtml(`<a href="x">&'test'</a>`),
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;test&#39;&lt;/a&gt;'
    );
  });
});

describe('color & favicon utilities', () => {
  it('computes WCAG contrast foreground', () => {
    assert.equal(getContrastForeground('#FFFFFF'), '#0B0B0D');
    assert.equal(getContrastForeground('#0B0B0D'), '#FFFFFF');
    assert.equal(getContrastForeground('#D97706'), '#0B0B0D');
  });

  it('escapes initials in SVG favicon data URL', () => {
    const url = buildSvgFaviconDataUrl('A & <B>', '#2563EB');
    const decoded = decodeURIComponent(url.replace('data:image/svg+xml,', ''));
    assert.ok(decoded.includes('A&lt;'));
    assert.ok(!decoded.includes('><B>'));
  });
});

describe('CSV utilities', () => {
  it('round-trips rows with commas and quotes', () => {
    const rows = [{ title: 'Alpha, Beta', summary: 'Built "fast" engine' }];
    const csv = toCsv(rows, ['title', 'summary']);
    const parsed = parseCsv(csv);
    assert.deepEqual(parsed, [{ title: 'Alpha, Beta', summary: 'Built "fast" engine' }]);
  });
});

describe('parseResume', () => {
  it('extracts name, email, socials, and sections from plain text', () => {
    const text = `
Jane Doe
Senior Frontend Engineer
jane@example.com
https://github.com/janedoe
https://linkedin.com/in/janedoe

SKILLS
Frontend: React, TypeScript, Three.js
`;
    const result = parseResume(text);
    assert.equal(result.profile?.name, 'Jane Doe');
    assert.equal(result.profile?.email, 'jane@example.com');
    assert.ok(result.socials?.github?.includes('github.com/janedoe'));
    assert.ok((result.skills?.length ?? 0) > 0);
  });
});

describe('generateStandaloneHtml', () => {
  it('sanitizes malicious URLs, respects hiddenSections, and emits SEO tags', () => {
    const html = generateStandaloneHtml({
      ...SAMPLE_PORTFOLIO,
      accentColor: 'bad-color',
      hiddenSections: ['stats', 'testimonials'],
      seo: {
        title: 'Custom SEO Title',
        description: 'Custom SEO Description',
        canonicalUrl: 'https://portfolio.example.com/',
        ogImageUrl: 'https://portfolio.example.com/og.png',
      },
      socials: {
        ...SAMPLE_PORTFOLIO.socials,
        dribbble: 'https://dribbble.com/testuser',
      },
      projects: [
        {
          ...SAMPLE_PORTFOLIO.projects[0],
          liveUrl: 'javascript:alert(1)',
          repoUrl: 'https://github.com/example/repo',
        },
      ],
    });

    assert.ok(html.includes('<title>Custom SEO Title</title>'));
    assert.ok(html.includes('content="Custom SEO Description"'));
    assert.ok(html.includes('rel="canonical" href="https://portfolio.example.com/"'));
    assert.ok(html.includes('property="og:image" content="https://portfolio.example.com/og.png"'));
    assert.ok(html.includes('https://dribbble.com/testuser'));
    assert.ok(!html.includes('href="javascript:alert(1)"'));
    assert.ok(!html.includes('class="stats-grid"'));
    assert.ok(!html.includes('Kind Words'));
    assert.ok(html.includes('safeHref'));
  });

  it('emits skip link, JSON-LD, and keyed bundle project links', () => {
    const html = generateStandaloneHtml(
      { ...SAMPLE_PORTFOLIO, seo: { ...SAMPLE_PORTFOLIO.seo, canonicalUrl: 'https://portfolio.example.com/' } },
      { mode: 'bundle', siteUrl: 'https://portfolio.example.com/' }
    );
    assert.ok(html.includes('class="skip-link" href="#main-content"'));
    assert.ok(html.includes('<script type="application/ld+json">'));
    assert.ok(html.includes('"@type":"Person"'));
    assert.ok(html.includes('href="./projects/'));
    assert.ok(!html.includes('data-case="0"'));
  });

  it('gates analytics and contact endpoint config on safe values', () => {
    const base = { ...SAMPLE_PORTFOLIO, seo: { ...SAMPLE_PORTFOLIO.seo, canonicalUrl: 'https://portfolio.example.com/' } };

    const none = generateStandaloneHtml({ ...base, analytics: { provider: 'none', domain: '', scriptUrl: '' } });
    assert.ok(!none.includes('plausible.io'));
    assert.ok(!none.includes('data-website-id'));

    const plausible = generateStandaloneHtml({ ...base, analytics: { provider: 'plausible', domain: 'portfolio.example.com', scriptUrl: '' } });
    assert.ok(plausible.includes('data-domain="portfolio.example.com"'));
    assert.ok(plausible.includes('https://plausible.io/js/script.js'));

    const badUmami = generateStandaloneHtml({ ...base, analytics: { provider: 'umami', domain: 'site-123', scriptUrl: 'javascript:alert(1)' } });
    assert.ok(!badUmami.includes('data-website-id'));

    const umami = generateStandaloneHtml({ ...base, analytics: { provider: 'umami', domain: 'site-123', scriptUrl: 'https://cloud.umami.is/script.js' } });
    assert.ok(umami.includes('data-website-id="site-123"'));
    assert.ok(umami.includes('https://cloud.umami.is/script.js'));

    const accessKey = generateStandaloneHtml({
      ...base,
      profile: { ...base.profile, contactFormEndpoint: 'test-web3forms-key' },
    });
    assert.ok(accessKey.includes('const FORM_ENDPOINT = "test-web3forms-key";'));

    const badEndpoint = generateStandaloneHtml({
      ...base,
      profile: { ...base.profile, contactFormEndpoint: 'javascript:alert(1)' },
    });
    assert.ok(badEndpoint.includes('const FORM_ENDPOINT = "";'));
    assert.ok(!badEndpoint.includes('javascript:alert(1)'));
  });

  it('renders proof strip only when clients or press exist and sanitizes links', () => {
    const withProof = generateStandaloneHtml({
      ...SAMPLE_PORTFOLIO,
      clients: [{ id: 'c1', name: 'Acme <Labs>', url: 'javascript:alert(1)' }, { id: 'c2', name: 'Globex', url: 'https://globex.example' }],
      press: [{ id: 'p1', outlet: 'TechDaily', year: '2025', title: 'Top 10 portfolios', url: 'https://news.example/feature' }],
    });
    assert.ok(withProof.includes('id="proof"'));
    assert.ok(withProof.includes('Clients &amp; collaborators'));
    assert.ok(withProof.includes('Press &amp; recognition'));
    assert.ok(withProof.includes('Acme &lt;Labs&gt;'));
    assert.ok(!withProof.includes('javascript:alert(1)'));
    assert.ok(withProof.includes('https://globex.example'));

    const withoutProof = generateStandaloneHtml({ ...SAMPLE_PORTFOLIO, clients: [], press: [] });
    assert.ok(!withoutProof.includes('id="proof"'));
    assert.ok(!withoutProof.includes('Clients &amp; collaborators'));
  });
});

describe('export SEO utilities', () => {
  it('slugifies accents/punctuation and dedupes project slugs', () => {
    assert.equal(slugify('Café Déjà Vu: 3D Studio!'), 'cafe-deja-vu-3d-studio');
    assert.equal(slugify('!!!'), 'project');
    const projects = [
      { ...SAMPLE_PORTFOLIO.projects[0], id: 'a', title: 'Same Title', slug: '' },
      { ...SAMPLE_PORTFOLIO.projects[0], id: 'b', title: 'Same Title', slug: '' },
      { ...SAMPLE_PORTFOLIO.projects[0], id: 'c', title: 'Ignored', slug: 'custom-slug' },
    ];
    const slugs = assignProjectSlugs(projects);
    assert.equal(slugs.get('a'), 'same-title');
    assert.equal(slugs.get('b'), 'same-title-2');
    assert.equal(slugs.get('c'), 'custom-slug');
  });

  it('builds parseable JSON-LD with escaped script breakouts and safe URLs', () => {
    const json = buildJsonLd(
      {
        ...SAMPLE_PORTFOLIO,
        projects: [{ ...SAMPLE_PORTFOLIO.projects[0], title: 'Evil </script><script>x</script>', liveUrl: 'javascript:alert(1)' }],
      },
      'https://portfolio.example.com/'
    );
    assert.ok(!json.includes('</script>'));
    const parsed = JSON.parse(json);
    assert.equal(parsed['@context'], 'https://schema.org');
    assert.equal(parsed['@graph'][0]['@type'], 'Person');
    assert.equal(parsed['@graph'][1]['@type'], 'CreativeWork');
    assert.ok(parsed['@graph'][1].url.startsWith('https://portfolio.example.com/projects/'));
  });

  it('generates sitemap and robots only with a valid site URL', () => {
    const sitemap = buildSitemap(SAMPLE_PORTFOLIO, 'https://portfolio.example.com/');
    assert.ok(sitemap.includes('<loc>https://portfolio.example.com/</loc>'));
    assert.ok(sitemap.includes('/projects/'));
    assert.equal(buildSitemap(SAMPLE_PORTFOLIO, 'javascript:alert(1)'), '');

    const robots = buildRobots('https://portfolio.example.com/');
    assert.ok(robots.includes('Sitemap: https://portfolio.example.com/sitemap.xml'));
    assert.ok(!buildRobots('').includes('Sitemap:'));
  });
});

describe('zip utilities', () => {
  it('computes CRC32 and writes a valid local/central/EOCD archive', () => {
    assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);

    const zip = createZip(
      [
        { name: 'index.html', data: '<h1>hello</h1>' },
        { name: 'projects\\demo.html', data: new TextEncoder().encode('raw-bytes') },
      ],
      new Date(2026, 0, 2, 3, 4, 6)
    );
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    assert.equal(view.getUint32(0, true), 0x04034b50);
    assert.equal(view.getUint32(zip.byteLength - 22, true), 0x06054b50);
    assert.equal(view.getUint16(zip.byteLength - 12, true), 2);
    const text = new TextDecoder('latin1').decode(zip);
    assert.ok(text.includes('index.html'));
    assert.ok(text.includes('projects/demo.html'));
    assert.ok(!text.includes('projects\\demo.html'));
  });
});

describe('generateSiteBundle', () => {
  it('assembles index, per-project case studies, 404, robots, sitemap, manifest, icon and sw', async () => {
    const data = {
      ...SAMPLE_PORTFOLIO,
      profile: { ...SAMPLE_PORTFOLIO.profile, name: 'Ada Lovelace' },
      seo: { ...SAMPLE_PORTFOLIO.seo, canonicalUrl: 'https://portfolio.example.com/' },
    };
    const bundle = await generateSiteBundle(data);
    const names = bundle.files.map((f) => f.name);
    assert.equal(names[0], 'index.html');
    assert.ok(names.includes('404.html'));
    assert.ok(names.includes('robots.txt'));
    assert.ok(names.includes('sitemap.xml'));
    assert.ok(names.includes('manifest.webmanifest'));
    assert.ok(names.includes('icon.svg'));
    assert.ok(names.includes('sw.js'));
    assert.ok(names.some((n) => /^projects\/.+\.html$/.test(n)));
    assert.equal(bundle.filename, 'ada-lovelace-site.zip');
    assert.equal(bundle.siteUrl, 'https://portfolio.example.com');
    assert.ok(bundle.blob.size > 1000);

    const casePage = bundle.files.find((f) => /^projects\/.+\.html$/.test(f.name));
    assert.ok(String(casePage.data).includes('Ada Lovelace'));
  });

  it('omits sitemap and uses the safe canonical host only', async () => {
    const bundle = await generateSiteBundle(
      { ...SAMPLE_PORTFOLIO, seo: { ...SAMPLE_PORTFOLIO.seo, canonicalUrl: '' } },
      { siteUrl: 'javascript:alert(1)' }
    );
    assert.ok(!bundle.files.some((f) => f.name === 'sitemap.xml'));
    assert.equal(bundle.siteUrl, '');
    assert.ok(bundle.blob.size > 1000);
  });
});
