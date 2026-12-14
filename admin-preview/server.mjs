import { datasetApi } from './dataset-api.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.ADMIN_PREVIEW_PORT || 5180);
const run = promisify(execFile);
const python = fileURLToPath(new URL(
  process.platform === 'win32' ? '../.venv/Scripts/python.exe' : '../.venv/bin/python', import.meta.url,
));
const metricsScript = fileURLToPath(new URL('./account_metrics.py', import.meta.url));
const libraryScript = fileURLToPath(new URL('./library_metrics.py', import.meta.url));
const libraryRequests = new Map();

// Share concurrent reads but let an explicit refresh see the latest imported rows.
function libraryMetrics(platform) {
  if (!libraryRequests.has(platform)) {
    const pending = run(python, [libraryScript, platform], {
      timeout: 8000, maxBuffer: 2 * 1024 * 1024, windowsHide: true,
    }).then(({stdout}) => JSON.parse(stdout))
      .finally(() => libraryRequests.delete(platform));
    libraryRequests.set(platform, pending);
  }
  return libraryRequests.get(platform);
}
let accountRequest;
let cachedAccounts;
let checkedAt = 0;

async function accountMetrics() {
  if (cachedAccounts && Date.now() - checkedAt < 15000) return cachedAccounts;
  accountRequest ??= run(python, [metricsScript], { timeout: 6500, maxBuffer: 8192, windowsHide: true })
    .then(({ stdout }) => {
      cachedAccounts = JSON.parse(stdout);
      checkedAt = Date.now();
      return cachedAccounts;
    })
    .finally(() => { accountRequest = undefined; });
  return accountRequest;
}

const targets = [
  { name: 'Frontend', port: 5173, path: '/' },
  { name: 'FastAPI engine', port: 8000, path: '/api/v1/health' },
  { name: 'Flask analyzer', port: 5000, path: '/api/health' },
  { name: 'Profile Vault', port: 3000, path: '/api/health' },
];

async function check(target) {
  const started = performance.now();
  const result = { name: target.name, port: target.port };
  try {
    const response = await fetch(`http://127.0.0.1:${target.port}${target.path}`, {
      signal: AbortSignal.timeout(2500), redirect: 'error',
    });
    const body = target.path === '/' ? null : await response.json();
    if (!body) await response.body?.cancel();
    return {
      ...result, status: !response.ok ? 'offline' : body?.status === 'degraded' ? 'degraded' : 'online',
      latency: Math.round(performance.now() - started),
      ...(target.port === 8000 && body && {
        connected: body.database_connected === true,
        indexed: Number.isSafeInteger(body.total_gigs_indexed) ? body.total_gigs_indexed : null,
      }),
      ...(target.port === 3000 && body && {
        busy: body.busy?.extraction === true,
        platforms: Array.isArray(body.platforms) ? body.platforms.filter(p => p === 'linkedin' || p === 'upwork') : [],
      }),
    };
  } catch {
    return { ...result, status: 'offline', latency: null };
  }
}

const assets = new Map([
  ['/dashbord', ['index.html', 'text/html; charset=utf-8']],
  ['/dashbord/', ['index.html', 'text/html; charset=utf-8']],
  ['/dashbord/users.js', ['users.js', 'text/javascript; charset=utf-8']],
  ['/dashbord/datasets.js', ['datasets.js', 'text/javascript; charset=utf-8']],
  ['/dashbord/libraries.js', ['libraries.js', 'text/javascript; charset=utf-8']],
  ['/dashbord/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/dashbord/style.css', ['style.css', 'text/css; charset=utf-8']],
]);

createServer(async (request, response) => {
  const path = request.url?.split('?')[0];
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'");
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(request.headers.host)) {
    response.writeHead(403).end();
    return;
  }
  if (path?.startsWith('/dashbord/api/datasets/') || path?.startsWith('/dashbord/api/dataset-jobs/')) {
    await datasetApi(request, response, path, python);
    return;
  }
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' }).end();
    return;
  }
  if (path === '/') {
    response.writeHead(302, { Location: '/dashbord' }).end();
    return;
  }
  if (path === '/dashbord/api/fiverr' || path === '/dashbord/api/linkedin') {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      response.end(JSON.stringify(await libraryMetrics(path.split('/').pop())));
    } catch {
      response.writeHead(503).end(JSON.stringify({error: 'Library data unavailable.'}));
    }
    return;
  }
  if (path === '/dashbord/api/upwork') {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      const result = await fetch('http://127.0.0.1:5000/api/upwork/dataset', {
        signal: AbortSignal.timeout(5000), redirect: 'error',
      });
      if (!result.ok) throw new Error('Library unavailable');
      response.end(JSON.stringify(await result.json()));
    } catch {
      response.writeHead(503).end(JSON.stringify({error: 'Upwork example library unavailable.'}));
    }
    return;
  }
  if (path === '/dashbord/api/overview') {
    const services = await Promise.all(targets.map(check));
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ services, checkedAt: new Date().toISOString() }));
    return;
  }
  if (path === '/dashbord/api/accounts') {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      response.end(JSON.stringify(await accountMetrics()));
    } catch {
      response.writeHead(503).end(JSON.stringify({ error: 'Account totals unavailable.' }));
    }
    return;
  }
  const asset = assets.get(path);
  if (!asset) {
    response.writeHead(404).end('Page not found');
    return;
  }
  try {
    const content = await readFile(new URL(`./public/${asset[0]}`, import.meta.url));
    response.writeHead(200, { 'Content-Type': asset[1] }).end(content);
  } catch {
    response.writeHead(500).end('Preview asset unavailable');
  }
}).listen(port, '127.0.0.1', () => console.log(`Control Center: http://127.0.0.1:${port}/dashbord`));
