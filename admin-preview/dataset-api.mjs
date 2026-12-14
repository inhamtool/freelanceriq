import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const worker = fileURLToPath(new URL('./dataset_import.py', import.meta.url));
const staged = new Map();
const jobs = new Map();
const platforms = new Set(['linkedin', 'upwork', 'fiverr']);
const maxBody = 36 * 1024 * 1024;
const maxWorkerOutput = 64 * 1024 * 1024;
let running = false;
let validating = false;

function run(python, action, payload, timeout) {
  return new Promise((resolve, reject) => {
    const child = spawn(python, ['-u', worker, action], {
      windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], timeout,
    });
    let output = '';
    child.stdin.on('error', () => {});
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      output += chunk;
      if (output.length > maxWorkerOutput) child.kill();
    });
    child.on('error', reject);
    child.on('close', code => {
      if (code !== 0) return reject(new Error('Dataset worker did not finish.'));
      try { resolve(JSON.parse(output)); }
      catch { reject(new Error('Dataset worker did not return a result.')); }
    });
    child.stdin.end(JSON.stringify(payload), 'utf8');
  });
}

async function readJson(request) {
  const fragments = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBody) throw new Error('File exceeds the upload limit.');
    fragments.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(fragments).toString('utf8')); }
  catch { throw new Error('Invalid upload request.'); }
}

export async function datasetApi(request, response, path, python) {
  const send = (code, body) => {
    response.writeHead(code, {'Content-Type': 'application/json; charset=utf-8'});
    response.end(JSON.stringify(body));
  };
  for (const [id, entry] of staged) if (entry.expiresAt <= Date.now()) staged.delete(id);
  if (request.method === 'GET' && path.startsWith('/dashbord/api/dataset-jobs/')) {
    const job = jobs.get(path.split('/').pop());
    return send(job ? 200 : 404, job || {error: 'Import job not found.'});
  }
  if (request.method !== 'POST') return send(405, {error: 'Method not allowed.'});
  const origin = `http://${request.headers.host}`;
  if (request.headers.origin !== origin || !request.headers['content-type']?.startsWith('application/json')) {
    return send(403, {error: 'Submit imports from the local admin dashboard.'});
  }

  let input;
  try {
    input = await readJson(request);
    if (!input || typeof input !== 'object') throw new Error('Invalid upload request.');
  } catch (error) {
    return send(400, {error: error.message});
  }
  if (path === '/dashbord/api/datasets/stage') {
    const {platform, filename, data} = input;
    if (!platforms.has(platform) || typeof filename !== 'string' || filename.length > 260 || typeof data !== 'string') {
      return send(400, {error: 'Select a platform and dataset file.'});
    }
    if (validating) return send(409, {error: 'Another file is being validated. Try again shortly.'});
    validating = true;
    try {
      const {records, ...summary} = await run(python, 'stage', {platform, filename, data}, 60000);
      if (summary.error) return send(422, {error: summary.error});
      const ready = records.length > 0 && summary.errors.length === 0;
      const id = ready ? randomUUID() : null;
      if (id) {
        if (staged.size >= 4) staged.delete(staged.keys().next().value);
        staged.set(id, {platform, filename, records, expiresAt: Date.now() + 30 * 60 * 1000});
      }
      return send(200, {
        ...summary, id, valid: records.length,
        sample: records.slice(0, 5).map(row => ({title: row.title || row.full_name || row.headline || row.url, url: row.url})),
      });
    } catch {
      return send(503, {error: 'File validation did not finish. Try a smaller batch.'});
    } finally {
      validating = false;
    }
  }
  if (path === '/dashbord/api/datasets/import') {
    if (running) return send(409, {error: 'An import is already running.'});
    const entry = staged.get(input.id);
    if (!entry) return send(404, {error: 'The validation expired. Validate the file again.'});
    const id = randomUUID();
    const job = {status: 'running', platform: entry.platform, filename: entry.filename};
    if (jobs.size >= 20) jobs.delete(jobs.keys().next().value);
    jobs.set(id, job);
    running = true;
    run(python, 'import', {platform: entry.platform, records: entry.records}, 18 * 60 * 60 * 1000)
      .then(result => {
        if (result.error) Object.assign(job, {status: 'failed', error: result.error});
        else {
          staged.delete(input.id);
          Object.assign(job, {status: 'complete', inserted: result.inserted, skipped: result.skipped});
        }
      })
      .catch(() => Object.assign(job, {status: 'failed', error: 'The import worker stopped. Verify the destination before retrying.'}))
      .finally(() => { running = false; });
    return send(202, {id, ...job});
  }
  return send(404, {error: 'Unknown dataset action.'});
}
