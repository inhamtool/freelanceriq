import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scrapeProfile} from '../scraper.js';
import {ProfileBrowser} from '../browser.js';
const url='https://www.upwork.com/freelancers/~fixture';
const html='<h1>Background Test</h1><div data-test="profile-overview">Builds tools</div>';
test('direct HTML succeeds without launching a browser',async()=>{
  const result=await scrapeProfile(url,{fetcher:async()=>html,browserFactory:()=>{throw Error('Should not launch');}});
  assert.equal(result.record.method,'public-fetch');
});
test('blocked direct fetch automatically renders, extracts, and closes browser',async()=>{
  let closed=false,opened;
  const result=await scrapeProfile(url,{fetcher:async()=>{throw Error('403');},browserFactory:()=>({open:async u=>{opened=u;},capture:async()=>({html}),close:async()=>{closed=true;}})});
  assert.equal(opened,url); assert.equal(closed,true);assert.equal(result.record.method,'background-render');assert.equal(result.record.data.name,'Background Test');
});
test('background access challenge fails honestly and closes resources',async()=>{
  let closed=false;
  await assert.rejects(scrapeProfile(url,{fetcher:async()=>{throw Error('403');},browserFactory:()=>({open:async()=>{},capture:async()=>({html:'<title>Attention Required!</title>'}),close:async()=>{closed=true;}})}),/No new profile data was saved/);
  assert.equal(closed,true);
});
test('every browser launch is headless, including Chrome fallback',async()=>{
  const launches=[];
  const helper=new ProfileBrowser({launch:async options=>{launches.push(options);throw Error('Browser missing');}});
  await assert.rejects(helper.open(url));
  assert.equal(launches.length,2);assert.ok(launches.every(options=>options.headless===true));
});
