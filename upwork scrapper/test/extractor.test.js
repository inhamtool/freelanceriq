import {test} from 'node:test';
import assert from 'node:assert/strict';
import {profileUrl,extractProfile,fetchProfile} from '../extractor.js';
import {openStore} from '../storage.js';
const url='https://www.upwork.com/freelancers/~abc123';
test('canonicalizes profile links and rejects unsafe destinations',()=>{
  assert.equal(profileUrl(`${url}/?tracking=1`),url);
  for(const input of ['http://upwork.com/freelancers/test','https://upwork.com.evil.test/freelancers/test','https://localhost/freelancers/test','https://www.upwork.com/jobs/test','https://user@upwork.com/freelancers/test','https://upwork.com:8443/freelancers/test']) assert.throws(()=>profileUrl(input));
});
test('extracts profile JSON without mixing unrelated organization fields',()=>{
  const html='<script type="application/ld+json">'+JSON.stringify({'@graph':[{'@type':'Organization',name:'Wrong company'},{'@type':'Person',name:'Sample Freelancer',jobTitle:'Developer',description:'Builds tools',knowsAbout:['Node.js']} ]})+'</script>';
  const result=extractProfile(html,url);
  assert.equal(result.data.name,'Sample Freelancer');
  assert.deepEqual(result.data.skills,['Node.js']);
  assert.ok(result.missingFields.includes('workHistory'));
  assert.equal(result.status,'partial');
});
test('supports visible markup and never executes embedded script',()=>{
  const result=extractProfile('<h1>Test Person</h1><div data-test="profile-overview">A &amp; B</div><script>throw Error("bad")</script>',url);
  assert.equal(result.data.overview,'A & B');
});
test('keeps the complete visible profile text and profile picture URL',()=>{
  const html='<meta property="og:image" content="https://cdn.example.test/avatar.jpg"><h1>Profile Person</h1><h2>Education</h2><p>Computer science 2027</p><div data-test="profile-overview">Private RAG systems and AI agents.</div>';
  const result=extractProfile(html,url);
  assert.equal(result.data.profileImageUrl,'https://cdn.example.test/avatar.jpg');
  assert.match(result.data.profileText,/Private RAG systems and AI agents/);
  assert.match(result.data.profileSections.Education,/Computer science 2027/);
});
test('does not treat script payloads as visible profile data',()=>{
  const result=extractProfile('<h1>Profile Person</h1><div data-test="profile-overview">Visible overview</div><script>{"education":"fake script payload","overview":"fake"}</script>',url);
  assert.equal(result.data.overview,'Visible overview');
  assert.doesNotMatch(result.data.profileText,/fake script payload/);
});
test('rejects challenges and unrelated pages',()=>{
  assert.throws(()=>extractProfile('<title>Just a moment...</title>',url),/challenge/);
  assert.throws(()=>extractProfile('<h1>Sign in</h1>',url),/No recognizable/);
});
test('blocks redirects to arbitrary hosts',async()=>{
  await assert.rejects(fetchProfile(url,async()=>new Response('',{status:302,headers:{location:'https://localhost/secret'}})),/Only https/);
});
test('classifies upstream blocks',async()=>{
  await assert.rejects(fetchProfile(url,async()=>new Response('',{status:403})),/HTTP 403/);
});
test('retries blocked responses with browser-like request headers',async()=>{
  let attempts=0;let seenHeaders=[];
  const html='<h1>Retry Freelancer</h1><div data-test="profile-overview">Builds tools</div>';
  const result=await fetchProfile(url,async(_url,options)=>{
    attempts++;seenHeaders.push(options.headers);
    if(attempts<3)return new Response('',{status:403});
    return new Response(html,{status:200,headers:{'content-type':'text/html'}});
  });
  assert.equal(attempts,3);
  assert.match(seenHeaders[0]['User-Agent'],/Mozilla/);
  assert.equal(result,html);
});
test('extracts profile fields from nested Upwork profile payloads',()=>{
  const html='<script type="application/json">'+JSON.stringify({profileData:{freelancer:{name:'Nested Freelancer',professionalHeadline:'Senior Engineer',overview:'Builds reliable systems',skills:['Node.js'],workExperiences:[{title:'Engineer'}]}}})+'</script>';
  const result=extractProfile(html,url);
  assert.equal(result.data.name,'Nested Freelancer');
  assert.equal(result.data.title,'Senior Engineer');
  assert.equal(result.data.overview,'Builds reliable systems');
  assert.deepEqual(result.data.skills,['Node.js']);
});
test('explains network restrictions instead of leaking fetch failed',async()=>{
  await assert.rejects(fetchProfile(url,async()=>{throw new TypeError('fetch failed',{cause:Object.assign(new Error('denied'),{code:'EACCES'})});}),error=>error.code==='EACCES' && /outbound connections/.test(error.message));
});
test('explains timeouts and DNS failures',async()=>{
  for(const [code,pattern] of [['ETIMEDOUT',/timed out/],['ENOTFOUND',/DNS/]]) {
    await assert.rejects(fetchProfile(url,async()=>{throw Object.assign(new Error('fetch failed'),{cause:{code}});}),pattern);
  }
});
test('stores successful records and failures independently',()=>{
  const store=openStore(':memory:');
  const record=extractProfile('<h1>Example</h1><p data-test="profile-overview">Example overview</p>',url);
  const id=store.save(record,'<html/>');
  assert.equal(store.get(id).data.name,'Example');
  store.save({sourceUrl:url,extractedAt:new Date().toISOString(),status:'failed',error:'Blocked'});
  assert.equal(store.list().length,2);
  assert.equal(store.list()[0].status,'failed');
  assert.equal(store.get(999),null);
  store.close();
});
