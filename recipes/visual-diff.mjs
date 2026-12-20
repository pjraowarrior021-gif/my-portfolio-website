import {spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp, rm, stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {tmpdir} from 'node:os';
import {extname, join, resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {parseTarget, readPull, saveArtifact} from './github.mjs';
import {renderHtml} from './visual-diff-report/render-html.mjs';

const args = process.argv.slice(2);
const publish = args.at(-1) === '--publish';
if (publish) args.pop();
if (args.length !== 2) {
  throw new Error('Usage: node recipes/visual-diff.mjs OWNER/REPO PR_NUMBER [--publish]');
}

const endpoint = parseTarget(args);
const pull = readPull(endpoint);
const temp = await mkdtemp(join(tmpdir(), 'pr-artifacts-'));
const revisions = {};
const servers = [];
const browser = await chromium.launch();
const viewports = {
  desktop: {width: 1280, height: 900, label: 'Desktop · 1280×900'},
  mobile: {width: 390, height: 844, label: 'Mobile · 390×844'},
};

function run(command, commandArgs, cwd) {
  const result = spawnSync(command, commandArgs, {cwd, stdio: 'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${commandArgs.join(' ')} failed with ${result.status}`);
}

async function appDirectory(worktree) {
  return await exists(join(worktree, 'frontend', 'package.json'))
    ? join(worktree, 'frontend')
    : await exists(join(worktree, 'package.json'))
      ? worktree
      : null;
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function buildRevision(name, sha) {
  const worktree = join(temp, name);
  run('git', ['worktree', 'add', '--detach', worktree, sha], process.cwd());
  const app = await appDirectory(worktree);
  let siteRoot = worktree;
  if (app) {
    if (await exists(join(app, 'package-lock.json'))) run('npm', ['ci'], app);
    run('npm', ['run', 'build'], app);
    siteRoot = join(app, 'dist');
  }
  revisions[name] = await startServer(siteRoot);
}

async function startServer(root) {
  const mime = {
    '.css': 'text/css',
    '.html': 'text/html',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
  };
  const server = createServer(async (request, response) => {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.startsWith('/my-portfolio-website/')) {
      pathname = pathname.slice('/my-portfolio-website'.length);
    }
    const candidate = resolve(root, `.${pathname}`);
    if (candidate !== root && !candidate.startsWith(`${resolve(root)}${sep}`)) {
      response.writeHead(403).end();
      return;
    }
    let file = candidate;
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    } catch {
      if (!extname(pathname)) file = join(root, 'index.html');
    }
    try {
      const info = await stat(file);
      if (!info.isFile()) throw new Error('not a file');
      response.writeHead(200, {'content-type': mime[extname(file)] ?? 'application/octet-stream'});
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}/`;
}

async function capture(url, viewport, label) {
  const page = await browser.newPage({viewport});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 30000});
  await page.waitForTimeout(1000);
  const image = await page.screenshot({type: 'jpeg', quality: 60, animations: 'disabled'});
  await page.close();
  return {
    image: {data_uri: `data:image/jpeg;base64,${image.toString('base64')}`, alt: label},
    errors,
  };
}

const consoleErrors = {base: [], head: []};
const shots = {};
try {
  await buildRevision('base', pull.base.sha);
  await buildRevision('head', pull.head.sha);
  for (const [id, viewport] of Object.entries(viewports)) {
    const label = id === 'desktop' ? 'Desktop' : 'Mobile';
    const base = await capture(revisions.base, viewport, `${label} view at base commit`);
    const head = await capture(revisions.head, viewport, `${label} view at pull request head`);
    shots[id] = {...viewport, base_image: base.image, head_image: head.image};
    consoleErrors.base.push(...base.errors);
    consoleErrors.head.push(...head.errors);
  }
} finally {
  await browser.close();
  for (const server of servers) await new Promise(resolveClose => server.close(resolveClose));
  for (const name of ['base', 'head']) {
    const worktree = join(temp, name);
    if (await exists(worktree)) {
      spawnSync('git', ['worktree', 'remove', '--force', worktree], {cwd: process.cwd(), stdio: 'ignore'});
    }
  }
  await rm(temp, {recursive: true, force: true});
}

const report = {
  schema_version: '1.0',
  repository: pull.base.repo.full_name,
  pull_request: pull.number,
  pr_title: pull.title,
  base_ref: pull.base.ref,
  head_ref: pull.head.ref,
  base_sha: pull.base.sha,
  head_sha: pull.head.sha,
  viewports: shots,
  checks: {
    console: {
      base_errors: consoleErrors.base.length,
      head_errors: consoleErrors.head.length,
      head_warnings: 0,
      entries: [...consoleErrors.base.map(text => ({env: 'base', level: 'error', text})),
        ...consoleErrors.head.map(text => ({env: 'head', level: 'error', text}))],
    },
  },
  status: consoleErrors.head.length ? 'issues' : 'passed',
  summary: `Desktop and mobile captures compare the built application at base ${pull.base.sha.slice(0, 7)} and head ${pull.head.sha.slice(0, 7)}.`,
  walkthrough: {
    flow_title: 'Compare the application at both commits',
    steps: [
      {index: 1, title: 'Render desktop and mobile layouts', action: 'Built and opened both revisions in Chromium.',
        expected: 'Both commits render at desktop and mobile sizes.',
        actual: consoleErrors.head.length ? `${consoleErrors.head.length} browser error(s) in the head.` : 'Both revisions rendered without browser errors.',
        status: consoleErrors.head.length ? 'failed' : 'passed'},
    ],
    video: null,
  },
  callouts: [{
    id: 'app-surface', viewport: 'both', x: 50, y: 50, title: 'Application surface',
    description: 'Compare the before and after application render for this pull request.', severity: 'changed',
  }],
};

await saveArtifact({
  endpoint,
  pull,
  output: 'out/visual-diff.html',
  body: renderHtml(report),
  name: 'Visual Diff',
  type: 'embedded_html',
  publish,
});
