import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ExtensionBridge} from '../extension-bridge.js';
import {openStore} from '../storage.js';

const url='https://www.linkedin.com/in/test-person/';
test('a saved pairing claims the first queued job after a Vault restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'vault-test-'));
  const path=join(dir,'extension-key');
  try{
    const saved=new ExtensionBridge(path);
    const restarted=new ExtensionBridge(path);
    assert.ok(restarted.authorized(saved.key));
    assert.equal(restarted.status().connected,false);
    const pending=restarted.request(url,2000,'1.15.0',{waitForPoll:true});
    assert.equal(restarted.next('1.12.0'),null);
    const job=restarted.next('1.15.0');
    assert.equal(job.url,url);
    restarted.complete({...job,html:'<h1>Fixture</h1>'});
    assert.equal((await pending).connectorVersion,'1.15.0');
    assert.equal(restarted.jobs.size,0);
  }finally{unlinkSync(path);rmdirSync(dir);}
});

test('recent captures are URL and platform bound, with an explicit age and completeness limit',()=>{
  const store=openStore(':memory:');
  try {
    const time=Date.now();
    const record={platform:'linkedin',sourceUrl:url,extractedAt:new Date(time).toISOString(),status:'partial',method:'browser-extension',data:{skills:['SQL']}};
    const id=store.save(record);
    store.save({...record,status:'failed'});
    store.save({...record,method:'html-import'});
    store.save({...record,data:{skills:[]}});
    assert.equal(store.recent(url,'linkedin',time).id,id);
    assert.equal(store.recent(url,'linkedin',time).captureSource,'recent');
    assert.equal(store.recent(url,'linkedin',time+1800001).captureSource,'fallback');
    assert.equal(store.recent(url,'linkedin',time+86400000),null);
    assert.equal(store.recent(url,'upwork',time),null);
    assert.equal(store.recent(url+'other','linkedin',time),null);
    const upwork='https://www.upwork.com/freelancers/~test';
    const uid=store.save({...record,sourceUrl:upwork,platform:'upwork',data:{title:'Developer',overview:'Builds web apps.'}});
    assert.equal(store.recent(upwork,'upwork',time).id,uid);
  }finally{store.close();}
});
