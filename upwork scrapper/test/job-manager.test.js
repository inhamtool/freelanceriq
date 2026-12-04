import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JobManager} from '../job-manager.js';

test('job manager publishes progress and keeps the final result',async()=>{
  const manager=new JobManager();
  const created=manager.create({url:'fixture'},async update=>{
    update('fetching_profile');
    update('parsing_profile');
    return {id:7,status:'partial'};
  });
  await new Promise(resolve=>setImmediate(resolve));
  const job=manager.get(created.id);
  assert.equal(job.status,'succeeded');
  assert.equal(job.stage,'complete');
  assert.deepEqual(job.result,{id:7,status:'partial'});
});

test('job manager exposes structured failures without leaking input',async()=>{
  const manager=new JobManager();
  const created=manager.create({url:'https://example.test/secret'},async()=>{
    throw Object.assign(new Error('Profile blocked'),{code:'UPSTREAM_403',record:{id:8,status:'failed',error:'Profile blocked'}});
  });
  await new Promise(resolve=>setImmediate(resolve));
  const job=manager.get(created.id);
  assert.equal(job.status,'failed');
  assert.deepEqual(job.result,{id:8,status:'failed',error:'Profile blocked'});
  assert.equal(job.input,undefined);
  assert.equal(job.error.code,'UPSTREAM_403');
});
