import {test} from 'node:test';
import assert from 'node:assert/strict';
import {profileUrl,extractProfile,fetchProfile} from '../platforms/linkedin.js';
import {platformFor} from '../platforms/index.js';
import {scrapeProfile} from '../scraper.js';
import {ProfileBrowser} from '../browser.js';
const url='https://www.linkedin.com/in/example-person/';
test('background renderer identifies LinkedIn authwall before parsing',async()=>{
  const page={isClosed:()=>false,goto:async()=>{},url:()=> 'https://www.linkedin.com/authwall'};
  const browser={isConnected:()=>true,newContext:async()=>({newPage:async()=>page}),close:async()=>{}};
  const helper=new ProfileBrowser({launch:async()=>browser},platformFor(url));
  await assert.rejects(helper.open(url),error=>error.code==='LINKEDIN_ACCESS_REQUIRED');await helper.close();
});
test('LinkedIn URLs canonicalize without permitting hosts, credentials or non-profile paths',()=>{
  assert.equal(profileUrl('https://linkedin.com/in/example-person?trk=test'),url);
  for(const value of ['https://linkedin.com.evil.test/in/example','https://www.linkedin.com/company/test/','https://user@linkedin.com/in/example/','http://linkedin.com/in/example/','https://linkedin.com:444/in/example/','https://linkedin.com/in/%2fadmin/','https://linkedin.com/in/%invalid/'])assert.throws(()=>profileUrl(value));
  assert.equal(platformFor(url).id,'linkedin');assert.equal(platformFor('https://www.upwork.com/freelancers/~abc').id,'upwork');
});
test('LinkedIn JSON-LD matches requested person instead of other people',()=>{
  const html=`<script type="application/ld+json">${JSON.stringify({'@graph':[{'@type':'Person',url:'https://www.linkedin.com/in/other/',name:'Wrong',jobTitle:'Wrong'},{'@type':'Person',url,name:'Example Person',jobTitle:'Engineer',description:'Builds things',knowsAbout:['JavaScript']}]})}</script>`;
  const record=extractProfile(html,url);assert.equal(record.data.name,'Example Person');assert.equal(record.platform,'linkedin');assert.equal(record.data.headline,'Engineer');assert.equal(record.data.experience,null);
});
test('LinkedIn public HTML sections parse without making up missing sections',()=>{
  const html='<div class="top-card-layout"><h1 class="top-card-layout__title">Example Person</h1><h2 class="top-card-layout__headline">Engineer</h2><span class="top-card__subline-item">Pakistan</span><span>1,200 followers · 500+ connections</span></div><section class="experience"><div class="profile-section-card"><h3 class="profile-section-card__title">Developer</h3><h4 class="profile-section-card__subtitle">Example Co</h4><span class="date-range">2021 – Present</span></div></section>';
  const record=extractProfile(html,url);assert.equal(record.data.experience[0].title,'Developer');assert.equal(record.data.location,'Pakistan');assert.equal(record.data.followers,'1,200');assert.ok(record.missingFields.includes('education'));
});
test('LinkedIn login, CAPTCHA and unrelated pages are never successful profiles',()=>{
  for(const html of ['<title>LinkedIn Login</title>','<title>Security Verification</title>','<h1>Join LinkedIn</h1>'])assert.throws(()=>extractProfile(html,url));
});
test('title-confirmed signed-in name and semantically headed sections ignore the sidebar',()=>{
  const html='<title>(4) Example Person | LinkedIn</title><main><aside><h2>Example Person</h2><p>Wrong headline</p></aside><section><h2>Example Person</h2><p>Engineer</p></section><section><h2>About</h2><p>Designs tools.</p></section><section><h2>Skills</h2><ul><li>Testing<span class="visually-hidden">Testing</span></li></ul></section></main>';
  const {data}=extractProfile(html,url);assert.equal(data.headline,'Engineer');assert.equal(data.about,'Designs tools.');assert.deepEqual(data.skills,['Testing']);assert.equal(data.projects,null);
  assert.throws(()=>extractProfile(html.replace('Example Person | LinkedIn','Home | LinkedIn'),url));
});
test('LinkedIn plain signed-in cards preserve About and Skills sections',()=>{
  const html='<title>Example Person | LinkedIn</title><main><div><h1>Example Person</h1><p>Engineer</p></div><div class="card"><div>About</div><div><p>Five years of finance experience.</p></div></div><div class="card"><div>Skills</div><div><span>Financial Analysis</span><span>Budgeting</span></div></div></main>';
  const {data}=extractProfile(html,url);
  assert.equal(data.about,'Five years of finance experience.');
  assert.deepEqual(data.skills,['Financial Analysis','Budgeting']);
});
test('LinkedIn fetch refuses external and login redirects',async()=>{
  for(const location of ['https://localhost/secret','https://www.linkedin.com/authwall'])await assert.rejects(fetchProfile(url,async()=>new Response('',{status:302,headers:{location}})),/redirected/);
});
test('LinkedIn automatic fallback selects its own parser and platform',async()=>{
  let closed=false;
  const html='<h1 class="top-card-layout__title">Example Person</h1><p class="top-card-layout__headline">Engineer</p>';
  const {record}=await scrapeProfile(url,{fetcher:async()=>{throw Error('blocked');},browserFactory:()=>({open:async()=>{},capture:async()=>({html}),close:async()=>{closed=true;}})});
  assert.equal(record.platform,'linkedin');assert.equal(record.data.headline,'Engineer');assert.equal(closed,true);
});
