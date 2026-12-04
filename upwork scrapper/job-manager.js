import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';

const terminal = new Set(['succeeded', 'failed']);

export class JobManager {
  constructor({limit = 100} = {}) {
    this.jobs = new Map();
    this.limit = limit;
  }

  create(input, runner) {
    const id = randomUUID();
    const now = new Date().toISOString();
    const job = {
      id,
      input,
      status: 'queued',
      stage: 'queued',
      createdAt: now,
      updatedAt: now,
      result: null,
      error: null,
      events: new EventEmitter()
    };
    this.jobs.set(id, job);
    this.trim();
    queueMicrotask(async () => {
      this.update(job, {status: 'running', stage: 'starting'});
      try {
        const result = await runner((stage, detail = null) => this.update(job, {stage, detail}));
        this.update(job, {status: 'succeeded', stage: 'complete', result});
      } catch (error) {
        this.update(job, {
          status: 'failed',
          stage: 'failed',
          result: error.record || null,
          error: {message: error.message, code: error.code || 'EXTRACTION_FAILED'}
        });
      }
    });
    return this.snapshot(job);
  }

  get(id) {
    const job = this.jobs.get(id);
    return job ? this.snapshot(job) : null;
  }

  subscribe(id, response) {
    const job = this.jobs.get(id);
    if (!job) return false;
    const send = () => {
      response.write(`event: update\ndata: ${JSON.stringify(this.snapshot(job))}\n\n`);
      if (terminal.has(job.status)) {
        job.events.off('update', send);
        response.end();
      }
    };
    send();
    if (!terminal.has(job.status)) job.events.on('update', send);
    return true;
  }

  update(job, changes) {
    Object.assign(job, changes, {updatedAt: new Date().toISOString()});
    job.events.emit('update');
  }

  snapshot(job) {
    const {events, input, ...publicJob} = job;
    return publicJob;
  }

  trim() {
    if (this.jobs.size <= this.limit) return;
    for (const [id, job] of this.jobs) {
      if (terminal.has(job.status)) {
        this.jobs.delete(id);
        if (this.jobs.size <= this.limit) break;
      }
    }
  }
}
