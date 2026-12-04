import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LinkedInSession,protect} from '../linkedin-session.js';
test('Windows session encryption round-trips without plaintext output',{skip:process.platform!=='win32'},async()=>{
  const raw=Buffer.from('{"synthetic":"not-a-real-cookie"}');const encrypted=await protect(raw);assert.notDeepEqual(encrypted,raw);assert.deepEqual(await protect(encrypted,true),raw);
});
test('session status never exposes cookies and expired sessions are not reused',async()=>{
  const session=new LinkedInSession('unused');
  session.state=async()=>({cookies:[{name:'li_at',value:'sensitive-fixture',expires:Date.now()/1000+600}],savedAt:'fixture'});
  assert.equal((await session.status()).sessionSaved,true);assert.ok(!JSON.stringify(await session.status()).includes('sensitive-fixture'));
  assert.equal((await session.storageState()).cookies.length,1);
  session.state=async()=>({cookies:[{name:'li_at',value:'fixture',expires:1}]});
  assert.equal(await session.storageState(),undefined);assert.equal((await session.status()).sessionSaved,false);
});
test('cannot save an unfinished login or a session without an auth cookie',async()=>{
  const session=new LinkedInSession('unused');session.browser={isConnected:()=>true};session.page={isClosed:()=>false,url:()=> 'https://www.linkedin.com/login'};
  await assert.rejects(session.save(),/Finish signing in/);
  session.page.url=()=> 'https://www.linkedin.com/feed/';session.context={cookies:async()=>[]};
  await assert.rejects(session.save(),/No signed-in/);
});
test('connect preserves an already-open login window',async()=>{
  const session=new LinkedInSession('unused',{launch:async()=>{throw Error('Must not relaunch');}});
  session.browser={isConnected:()=>true};session.page={isClosed:()=>false};
  assert.equal((await session.connect()).loginOpen,true);
});
test('sign-in navigation failure closes its browser',async()=>{
  let closed=false;
  const page={goto:async()=>{throw Error('offline');}};
  const browser={newContext:async()=>({newPage:async()=>page}),close:async()=>{closed=true;}};
  const session=new LinkedInSession('unused',{launch:async()=>browser});
  await assert.rejects(session.connect(),/Could not load/);assert.equal(closed,true);assert.equal(session.browser,null);
});
