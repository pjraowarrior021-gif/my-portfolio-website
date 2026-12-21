import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, '.test-dist');
const tscBin = path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc');

try {
  fs.rmSync(outDir, { recursive: true, force: true });
  execFileSync(
    process.execPath,
    [
      tscBin,
      '--outDir',
      outDir,
      '--rootDir',
      path.join(rootDir, 'src'),
      '--module',
      'commonjs',
      '--target',
      'ES2022',
      '--moduleResolution',
      'node',
      '--esModuleInterop',
      '--skipLibCheck',
      path.join(rootDir, 'src', 'utils', 'exportHtml.ts'),
      path.join(rootDir, 'src', 'utils', 'exportShaderHero.ts'),
      path.join(rootDir, 'src', 'utils', 'exportSeo.ts'),
      path.join(rootDir, 'src', 'utils', 'exportBundle.ts'),
      path.join(rootDir, 'src', 'utils', 'zip.ts'),
      path.join(rootDir, 'src', 'utils', 'parseResume.ts'),
      path.join(rootDir, 'src', 'utils', 'csv.ts'),
      path.join(rootDir, 'src', 'utils', 'sanitize.ts'),
      path.join(rootDir, 'src', 'utils', 'fonts.ts'),
      path.join(rootDir, 'src', 'utils', 'portfolioSnapshots.ts'),
      path.join(rootDir, 'src', 'utils', 'directPublish.ts'),
      path.join(rootDir, 'src', 'utils', 'color.ts'),
      path.join(rootDir, 'src', 'utils', 'image.ts'),
      path.join(rootDir, 'src', 'data', 'samplePortfolio.ts'),
    ],
    { stdio: 'inherit' }
  );

  fs.writeFileSync(path.join(outDir, 'package.json'), '{"type":"commonjs"}\n');

  execFileSync(
    process.execPath,
    ['--test', path.join(rootDir, 'tests', 'portfolioUtils.test.mjs')],
    { stdio: 'inherit' }
  );
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
