import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');
const projectRoot = path.resolve(backendRoot, '..');
const repoRoot = path.resolve(projectRoot, '..');

const results = [];
function record(label, passed, detail) {
  results.push({ label, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${label} | ${detail}`);
}

async function run() {
  console.log('=== EXP 10 – Cloud Deployment Readiness Verification ===');

  // 1. Validate production env rejection when secrets are missing/placeholder
  const missingEnv = spawnSync(
    process.execPath,
    ['-e', "import('./src/config/env.js').then(m => m.validateEnv())"],
    {
      cwd: backendRoot,
      env: { PATH: process.env.PATH, NODE_ENV: 'production' },
      encoding: 'utf8',
    }
  );
  record(
    'Production rejects missing MONGODB_URI & JWT_SECRET',
    missingEnv.status !== 0 && missingEnv.stderr.includes('MONGODB_URI') && missingEnv.stderr.includes('JWT_SECRET'),
    missingEnv.status !== 0 ? 'Exited cleanly with validation error' : 'UNEXPECTED PASS'
  );

  const placeholderEnv = spawnSync(
    process.execPath,
    ['-e', "import('./src/config/env.js').then(m => m.validateEnv())"],
    {
      cwd: backendRoot,
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/mern_programming_lab',
        JWT_SECRET: 'replace_with_a_strong_random_secret_at_least_32_characters',
        CLIENT_ORIGIN: 'https://dnbs-demo.vercel.app',
      },
      encoding: 'utf8',
    }
  );
  record(
    'Production rejects placeholder JWT_SECRET',
    placeholderEnv.status !== 0 && placeholderEnv.stderr.includes('placeholder'),
    placeholderEnv.status !== 0 ? 'Rejected placeholder secret' : 'UNEXPECTED PASS'
  );

  const shortSecretEnv = spawnSync(
    process.execPath,
    ['-e', "import('./src/config/env.js').then(m => m.validateEnv())"],
    {
      cwd: backendRoot,
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/mern_programming_lab',
        JWT_SECRET: 'too_short_secret',
        CLIENT_ORIGIN: 'https://dnbs-demo.vercel.app',
      },
      encoding: 'utf8',
    }
  );
  record(
    'Production rejects short JWT_SECRET (<32 chars)',
    shortSecretEnv.status !== 0 && shortSecretEnv.stderr.includes('32 characters'),
    shortSecretEnv.status !== 0 ? 'Rejected weak secret' : 'UNEXPECTED PASS'
  );

  // 2. Test Express app in production mode (CORS, health, readiness, error sanitization)
  process.env.NODE_ENV = 'production';
  process.env.MONGODB_URI = 'mongodb+srv://sample:sample@cluster.example.mongodb.net/mern_programming_lab';
  process.env.JWT_SECRET = 'a'.repeat(48);
  process.env.CLIENT_ORIGIN = 'https://dnbs-campus.vercel.app,https://admin-dnbs.vercel.app/';

  const { validateEnv } = await import('../config/env.js');
  const warnings = validateEnv();
  record('Valid production env passes validation', Array.isArray(warnings) && warnings.length === 0, `warnings=${warnings.length}`);

  const { default: app } = await import('../app.js');
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${base}/api/health`);
    const health = await healthRes.json();
    record(
      'GET /api/health returns production metadata & masked URI',
      healthRes.status === 200 &&
        health.status === 'ok' &&
        health.environment === 'production' &&
        !String(health.database?.uriPreview).includes('sample:sample') &&
        !String(health.database?.uriPreview).includes('?'),
      `status=${health.status} env=${health.environment} uri=${health.database?.uriPreview}`
    );

    const readyRes = await fetch(`${base}/api/health/ready`);
    const ready = await readyRes.json();
    record(
      'GET /api/health/ready returns 503 when DB disconnected',
      readyRes.status === 503 && ready.status === 'unavailable',
      `HTTP ${readyRes.status} status=${ready.status}`
    );

    const allowedCors = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://dnbs-campus.vercel.app' },
    });
    record(
      'CORS allows configured CLIENT_ORIGIN',
      allowedCors.headers.get('access-control-allow-origin') === 'https://dnbs-campus.vercel.app',
      `ACAO=${allowedCors.headers.get('access-control-allow-origin')}`
    );

    const normalizedCors = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://admin-dnbs.vercel.app' },
    });
    record(
      'CORS normalizes trailing slash in CLIENT_ORIGIN',
      normalizedCors.headers.get('access-control-allow-origin') === 'https://admin-dnbs.vercel.app',
      `ACAO=${normalizedCors.headers.get('access-control-allow-origin')}`
    );

    const blockedCors = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://evil-site.example.com' },
    });
    record(
      'CORS blocks unauthorized origins',
      blockedCors.headers.get('access-control-allow-origin') === null,
      `ACAO=${blockedCors.headers.get('access-control-allow-origin')}`
    );

    const notFound = await fetch(`${base}/api/nonexistent-route`);
    const nfJson = await notFound.json();
    record(
      'Production error handler returns clean JSON without stack trace',
      notFound.status === 404 && nfJson.success === false && !('stack' in nfJson),
      `HTTP ${notFound.status} code=${nfJson.code}`
    );

    const helmetHeader = healthRes.headers.get('x-content-type-options');
    record(
      'Helmet security headers active',
      helmetHeader === 'nosniff',
      `x-content-type-options=${helmetHeader}`
    );
  } finally {
    await new Promise((r) => server.close(r));
  }

  // 3. Deployment config files check
  const vercelPath = path.join(projectRoot, 'frontend', 'vercel.json');
  const redirectsPath = path.join(projectRoot, 'frontend', 'public', '_redirects');
  const renderPath = path.join(repoRoot, 'render.yaml');
  const deployDocPath = path.join(projectRoot, 'DEPLOYMENT.md');
  const backendProdEnv = path.join(backendRoot, '.env.production.example');
  const frontendProdEnv = path.join(projectRoot, 'frontend', '.env.production.example');

  const vercelJson = fs.existsSync(vercelPath) ? JSON.parse(fs.readFileSync(vercelPath, 'utf8')) : null;
  record(
    'vercel.json configures SPA rewrite rule',
    Boolean(vercelJson?.rewrites?.some((r) => r.destination === '/index.html')),
    vercelJson ? 'rewrites -> /index.html present' : 'MISSING'
  );
  record(
    'Deployment config & guide files exist',
    fs.existsSync(redirectsPath) &&
      fs.existsSync(renderPath) &&
      fs.existsSync(deployDocPath) &&
      fs.existsSync(backendProdEnv) &&
      fs.existsSync(frontendProdEnv),
    'render.yaml, _redirects, DEPLOYMENT.md, .env.production.example checked'
  );

  // 4. Verify no tracked .env files in Git
  const gitCheck = spawnSync('git', ['-C', repoRoot, 'ls-files', '*.env', '**/.env'], { encoding: 'utf8' });
  const trackedEnvs = (gitCheck.stdout || '').trim();
  record(
    'No .env files tracked in Git',
    trackedEnvs === '',
    trackedEnvs === '' ? 'Clean (0 tracked .env files)' : `FOUND: ${trackedEnvs}`
  );

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed (total ${results.length})`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Deployment verification failed:', err);
  process.exit(1);
});
