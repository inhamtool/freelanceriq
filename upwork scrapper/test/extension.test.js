import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ExtensionBridge} from '../extension-bridge.js';
const url='https://www.linkedin.com/in/test-person/';
test('only a connector polling from the Fiverr analyzer can claim a Fiverr gig',async()=>{
  const bridge=new ExtensionBridge();
  const gig='https://www.fiverr.com/example/test-gig';
  const pending=bridge.request(gig,1000,'1.14.0',{fiverr:true});
  assert.equal(bridge.next('1.13.0',true),null);
  assert.equal(bridge.next('1.14.0'),null);
  const job=bridge.next('1.14.0',true);
  assert.equal(job.url,gig);
  assert.throws(()=>bridge.complete({id:job.id,url:gig+'-wrong',html:'<main>Wrong</main>'}),/does not match/);
  bridge.complete({id:job.id,url:gig+'?source=test',html:'<main>Gig</main>'});
  assert.equal((await pending).connectorVersion,'1.14.0');
});
test('LinkedIn capture requires the workspace connector version',async()=>{
  const bridge=new ExtensionBridge();
  bridge.next('1.9.0');
  assert.throws(()=>bridge.request(url,1000,'1.13.0'),{code:'EXTENSION_UPDATE_REQUIRED'});
  bridge.next('1.13.0');
  const pending=bridge.request(url,1000,'1.13.0');
  assert.equal(bridge.next('1.9.0'),null);
  const job=bridge.next('1.13.0');
  bridge.complete({id:job.id,url,html:'<main>Profile</main>'});
  assert.equal((await pending).connectorVersion,'1.13.0');
});
test('older browsers cannot claim a job while a newer connector is online',async()=>{
  const b=new ExtensionBridge();b.next('1.3.0');b.next('1.1.0');
  assert.deepEqual(b.status().versions,['1.3.0','1.1.0']);
  const pending=b.request(url);assert.equal(b.next('1.1.0'),null);
  const job=b.next('1.3.0');b.complete({id:job.id,url,html:'<main>Profile</main>'});
  assert.equal((await pending).connectorVersion,'1.3.0');
  b.versions.set('1.3.0',Date.now()-91000);
  b.next('1.1.0');assert.equal(b.status().version,'1.1.0');
});
test('extension rejects missing and incorrect pairing keys',()=>{const b=new ExtensionBridge();assert.equal(b.authorized(),false);assert.equal(b.authorized('x'),false);assert.equal(b.authorized(b.key),true);});
test('extension must connect before accepting an extraction',()=>{const b=new ExtensionBridge();assert.throws(()=>b.request(url),/Connect the Profile Vault extension/);});
test('extension job is claimed once and resolves only for the intended profile',async()=>{
  const b=new ExtensionBridge();b.next();const pending=b.request(url);const job=b.next();assert.equal(job.url,url);assert.equal(b.next(),null);
  assert.throws(()=>b.complete({id:job.id,url:'https://www.linkedin.com/in/other/',html:'<h1>wrong</h1>'}),/does not match/);
  b.complete({id:job.id,url,html:'<h1>correct</h1>'});assert.deepEqual(await pending,{html:'<h1>correct</h1>'});assert.equal(b.jobs.size,0);
});
test('failed extension jobs reject and remove pending work',async()=>{
  const b=new ExtensionBridge();b.next();const pending=b.request(url);const job=b.next();b.complete({id:job.id,error:'Sign in required'});await assert.rejects(pending,/Sign in required/);assert.equal(b.jobs.size,0);
});
test('extension timeouts clear jobs and reject late results',async()=>{
  const b=new ExtensionBridge();b.next();const pending=b.request(url,20);const job=b.next();await assert.rejects(pending,/did not return/);assert.throws(()=>b.complete({id:job.id,url,html:'late'}),/expired/);
});
test('extension bridge canonicalizes Upwork profiles for browser fallback',async()=>{
  const b=new ExtensionBridge();b.next();
  const pending=b.request('https://www.upwork.com/freelancers/~abc123?trk=test');
  const job=b.next();
  assert.equal(job.url,'https://www.upwork.com/freelancers/~abc123');
  b.complete({id:job.id,url:job.url,html:'<h1>Upwork profile</h1><div data-test="profile-overview">Builds tools</div>'});
  assert.equal((await pending).html.includes('Upwork profile'),true);
});
