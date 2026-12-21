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
  buildCaseStudyPage,
  buildJsonLd,
  buildRobots,
  buildSitemap,
  slugify,
} = require('../.test-dist/utils/exportSeo.js');
const {
  isShaderHeroTemplate,
  buildLiveShaderHeroScript,
} = require('../.test-dist/utils/exportShaderHero.js');
const { crc32, createZip } = require('../.test-dist/utils/zip.js');
const { buildSvgFaviconDataUrl } = require('../.test-dist/utils/image.js');
const { parseResume } = require('../.test-dist/utils/parseResume.js');
const {
  escapeHtml,
  safeAccentColor,
  safeDemoEmbedUrl,
  safeFilename,
  safeFontFamilyName,
  safeImageUrl,
  safeTransitionName,
  safeUrl,
  safeWoff2DataUrl,
} = require('../.test-dist/utils/sanitize.js');
const {
  MAX_WOFF2_BYTES,
  buildCustomFontExport,
  bytesToBase64,
  validateWoff2File,
} = require('../.test-dist/utils/fonts.js');
const {
  createSnapshotRecord,
  loadNamedSnapshots,
  pushHistoryState,
  redoHistoryState,
  saveNamedSnapshots,
  undoHistoryState,
} = require('../.test-dist/utils/portfolioSnapshots.js');
const {
  publishToCloudflarePages,
  publishToGitHubPages,
} = require('../.test-dist/utils/directPublish.js');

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

describe('custom woff2 font validation and export', () => {
  const validMagic = new Uint8Array([0x77, 0x4f, 0x46, 0x32, 0, 1, 0, 0]);
  const validDataUrl = `data:font/woff2;base64,${bytesToBase64(validMagic)}`;

  it('validates extension, MIME type, size limit, and wOF2 header magic', () => {
    assert.equal(
      validateWoff2File({ name: 'Display.woff2', type: 'font/woff2', size: validMagic.length, headerBytes: validMagic }).valid,
      true
    );
    assert.equal(
      validateWoff2File({ name: 'Display.ttf', type: 'font/ttf', size: 128 }).valid,
      false
    );
    assert.equal(
      validateWoff2File({ name: 'Huge.woff2', type: 'font/woff2', size: MAX_WOFF2_BYTES + 1 }).valid,
      false
    );
    assert.equal(
      validateWoff2File({
        name: 'Fake.woff2',
        type: 'font/woff2',
        size: 8,
        headerBytes: new Uint8Array([0x00, 0x00, 0x00, 0x00]),
      }).valid,
      false
    );
    assert.equal(safeFontFamilyName("Evil';}body{x.woff2"), 'Evilbodyx');
    assert.equal(safeFilename('../../Bad Font!.woff2'), 'bad-font');
    assert.equal(safeWoff2DataUrl('data:text/html;base64,AAAA'), null);
    assert.equal(safeWoff2DataUrl(validDataUrl), validDataUrl);
  });

  it('embeds @font-face data URI in single HTML and emits fonts/*.woff2 in ZIP bundle', async () => {
    const dataWithFont = {
      ...SAMPLE_PORTFOLIO,
      customFonts: {
        display: {
          name: 'MyDisplay',
          filename: 'my-display.woff2',
          dataUrl: validDataUrl,
          sizeBytes: validMagic.length,
        },
      },
    };
    const single = generateStandaloneHtml(dataWithFont);
    assert.ok(single.includes('@font-face'));
    assert.ok(single.includes(validDataUrl));
    assert.ok(single.includes("font-family: 'MyDisplay'"));

    const built = buildCustomFontExport(dataWithFont.customFonts, 'bundle');
    assert.equal(built.files.length, 1);
    assert.equal(built.files[0].zipPath, 'fonts/my-display.woff2');
    assert.ok(built.css.includes("./fonts/my-display.woff2"));

    const bundle = await generateSiteBundle(dataWithFont);
    assert.ok(bundle.files.some((f) => f.name === 'fonts/my-display.woff2'));
  });
});

describe('includeWorldSnapshot export behavior', () => {
  const pngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  it('embeds static snapshot in single HTML without Three.js runtime', () => {
    const html = generateStandaloneHtml(SAMPLE_PORTFOLIO, {
      includeWorldSnapshot: true,
      worldSnapshotDataUrl: pngDataUrl,
    });
    assert.ok(html.includes(pngDataUrl));
    assert.ok(html.includes('3D stage snapshot'));
    assert.ok(!html.includes('three-vendor'));
    assert.ok(!html.includes('WebGLRenderer'));
  });

  it('blocks malicious snapshot URLs and writes og/world.png in ZIP bundle', async () => {
    const bad = generateStandaloneHtml(SAMPLE_PORTFOLIO, {
      includeWorldSnapshot: true,
      worldSnapshotDataUrl: 'javascript:alert(1)',
    });
    assert.ok(!bad.includes('javascript:alert(1)'));

    const bundle = await generateSiteBundle(SAMPLE_PORTFOLIO, {
      includeWorldSnapshot: true,
      worldSnapshotDataUrl: pngDataUrl,
    });
    assert.ok(bundle.files.some((f) => f.name === 'og/world.png'));
    const indexHtml = String(bundle.files[0].data);
    assert.ok(indexHtml.includes('./og/world.png'));
  });
});

describe('snapshot history and named localStorage snapshots', () => {
  it('supports push, undo, and redo history transitions', () => {
    let stack = { past: [], present: { ...SAMPLE_PORTFOLIO }, future: [] };
    const next1 = { ...SAMPLE_PORTFOLIO, accentColor: '#111111' };
    const next2 = { ...SAMPLE_PORTFOLIO, accentColor: '#222222' };
    stack = pushHistoryState(stack, next1);
    stack = pushHistoryState(stack, next2);
    assert.equal(stack.present.accentColor, '#222222');
    assert.equal(stack.past.length, 2);

    stack = undoHistoryState(stack);
    assert.equal(stack.present.accentColor, '#111111');
    stack = redoHistoryState(stack);
    assert.equal(stack.present.accentColor, '#222222');
  });

  it('saves, loads, and gracefully reports quota errors', () => {
    const mem = new Map();
    const storage = {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => mem.set(k, v),
    };
    const snap = createSnapshotRecord('Before redesign', SAMPLE_PORTFOLIO);
    assert.equal(saveNamedSnapshots([snap], storage).ok, true);
    const loaded = loadNamedSnapshots(storage);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].name, 'Before redesign');

    const fullStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const failed = saveNamedSnapshots([snap], fullStorage);
    assert.equal(failed.ok, false);
    assert.ok(failed.error.includes('Storage quota exceeded'));
  });
});

describe('BYO-token direct publish (mocked fetch)', () => {
  it('validates inputs and publishes to GitHub Pages with GET sha then PUT', async () => {
    const bad = await publishToGitHubPages({
      owner: 'bad owner!',
      repo: 'site',
      token: 'tok',
      html: '<h1>hi</h1>',
    });
    assert.equal(bad.ok, false);

    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, method: init?.method, auth: init?.headers?.Authorization });
      if (init?.method === 'GET') {
        return { ok: true, status: 200, json: async () => ({ sha: 'abc123' }) };
      }
      return { ok: true, status: 200, json: async () => ({ content: { path: 'index.html' } }) };
    };

    const res = await publishToGitHubPages(
      {
        owner: 'octocat',
        repo: 'octocat.github.io',
        branch: 'main',
        token: 'ghp_testtoken',
        html: '<h1>Hello</h1>',
      },
      mockFetch
    );
    assert.equal(res.ok, true);
    assert.equal(res.url, 'https://octocat.github.io/');
    assert.equal(calls.length, 2);
    assert.equal(calls[0].method, 'GET');
    assert.equal(calls[1].method, 'PUT');
    assert.equal(calls[1].auth, 'Bearer ghp_testtoken');
  });

  it('publishes to Cloudflare Pages via mocked FormData POST and surfaces API errors', async () => {
    const mockOk = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true, result: { url: 'https://demo.pages.dev' } }),
    });
    const okRes = await publishToCloudflarePages(
      {
        accountId: '0123456789abcdef0123456789abcdef',
        projectName: 'my-portfolio',
        token: 'cf_test',
        html: '<h1>Hi</h1>',
      },
      mockOk
    );
    assert.equal(okRes.ok, true);
    assert.equal(okRes.url, 'https://demo.pages.dev');

    const mockErr = async () => ({
      ok: false,
      status: 403,
      json: async () => ({ success: false, errors: [{ message: 'Authentication error' }] }),
    });
    const errRes = await publishToCloudflarePages(
      {
        accountId: '0123456789abcdef0123456789abcdef',
        projectName: 'my-portfolio',
        token: 'cf_bad',
        html: '<h1>Hi</h1>',
      },
      mockErr
    );
    assert.equal(errRes.ok, false);
    assert.equal(errRes.error, 'Authentication error');
  });
});

describe('Awwwards export & craft upgrades', () => {
  it('enforces strict https allowlist for live demo embeds and sanitizes transition names', () => {
    assert.equal(
      safeDemoEmbedUrl('https://codepen.io/team/codepen/embed/preview/abc'),
      'https://codepen.io/team/codepen/embed/preview/abc'
    );
    assert.equal(
      safeDemoEmbedUrl('https://stackblitz.com/edit/vite-react?embed=1'),
      'https://stackblitz.com/edit/vite-react?embed=1'
    );
    assert.equal(
      safeDemoEmbedUrl('https://www.youtube.com/embed/dQw4w9WgXcQ'),
      'https://www.youtube.com/embed/dQw4w9WgXcQ'
    );
    assert.equal(safeDemoEmbedUrl('http://codepen.io/team/pen'), null);
    assert.equal(safeDemoEmbedUrl('https://evil.example.com/embed'), null);
    assert.equal(safeDemoEmbedUrl('javascript:alert(1)'), null);
    assert.equal(safeTransitionName('project-My App!-title'), 'project-my-app-title');
  });

  it('renders distinct layoutStyle classes and sandboxed demo embeds in case study pages', () => {
    for (const style of ['editorial-split', 'full-bleed-hero', 'gallery-grid']) {
      const project = {
        ...SAMPLE_PORTFOLIO.projects[0],
        layoutStyle: style,
        demoEmbedUrl: 'https://codesandbox.io/embed/test-123',
      };
      const html = buildCaseStudyPage(SAMPLE_PORTFOLIO, project, { slug: 'sample-proj' });
      assert.ok(html.includes(`layout-${style}`), `expected layout-${style}`);
      assert.ok(html.includes('@view-transition'), 'expected @view-transition rule');
      assert.ok(html.includes('view-transition-name:project-sample-proj-title'));
      assert.ok(html.includes('sandbox="allow-scripts allow-same-origin allow-presentation"'));
      assert.ok(html.includes('referrerpolicy="no-referrer"'));
      assert.ok(html.includes('loading="lazy"'));
    }

    const blockedProject = {
      ...SAMPLE_PORTFOLIO.projects[0],
      demoEmbedUrl: 'https://untrusted.example/widget',
    };
    const blockedHtml = buildCaseStudyPage(SAMPLE_PORTFOLIO, blockedProject, { slug: 'blocked' });
    assert.equal(blockedHtml.includes('<iframe'), false);
  });

  it('emits View Transition hooks, Writing & notes section, and respects hiddenSections', () => {
    const withNotes = {
      ...SAMPLE_PORTFOLIO,
      notes: [
        {
          id: 'n1',
          title: 'Designing calm interfaces',
          date: '2026-02',
          summary: 'Notes on restraint and motion.',
          url: 'https://example.com/calm',
          tags: 'design, motion',
        },
      ],
    };
    const html = generateStandaloneHtml(withNotes, {
      mode: 'bundle',
      slugs: assignProjectSlugs(withNotes.projects),
    });
    assert.ok(html.includes('@view-transition'));
    assert.ok(html.includes('view-transition-name:project-'));
    assert.ok(html.includes('id="notes"'));
    assert.ok(html.includes('Designing calm interfaces'));
    assert.ok(html.includes('id="cmdPalette"'));
    assert.ok(html.includes('@media (hover: hover) and (pointer: fine)'));

    const hiddenHtml = generateStandaloneHtml({
      ...withNotes,
      hiddenSections: ['notes'],
    });
    assert.equal(hiddenHtml.includes('id="notes"'), false);
  });

  it('emits optional vanilla GLSL shader hero only for shader templates with reduced-motion guard', () => {
    assert.equal(isShaderHeroTemplate('simplex-ocean'), true);
    assert.equal(isShaderHeroTemplate('aurora-field'), true);
    assert.equal(isShaderHeroTemplate('broadsheet-ribbons'), false);

    const script = buildLiveShaderHeroScript({
      slug: 'simplex-ocean',
      bg: '#0E1726',
      accent: '#38BDF8',
    });
    assert.ok(script.includes('prefers-reduced-motion: reduce'));
    assert.ok(script.includes('IntersectionObserver'));
    assert.ok(script.includes("getContext('webgl'"));
    assert.ok(script.includes('webglcontextlost'));
    assert.ok(script.includes('if(reduced) renderFrame(start);'));

    const shaderHtml = generateStandaloneHtml(SAMPLE_PORTFOLIO, {
      includeLiveShaderHero: true,
      templateSlug: 'aurora-field',
    });
    assert.ok(shaderHtml.includes('id="liveShaderHero"'));
    assert.ok(shaderHtml.includes('prefers-reduced-motion: reduce'));

    const nonShaderHtml = generateStandaloneHtml(SAMPLE_PORTFOLIO, {
      includeLiveShaderHero: true,
      templateSlug: 'broadsheet-ribbons',
    });
    assert.equal(nonShaderHtml.includes('id="liveShaderHero"'), false);
  });
});
