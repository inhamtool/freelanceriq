import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import http from 'node:http';
// Isolated database: test fixtures never appear in the user's saved profiles.
const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',PROFILE_DB:':memory:',FYP_ORIGINS:'http://localhost:5173'},stdio:['ignore','pipe','pipe']});
let browser;
try {
  const origin=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Test server startup timed out')),30000);
    server.once('exit',code=>{clearTimeout(timer);reject(Error(`Test server exited ${code}`));});
    server.stdout.on('data',chunk=>{const match=chunk.toString().match(/http:\/\/localhost:\d+/);if(match){clearTimeout(timer);resolve(match[0]);}});
  });
  browser=await chromium.launch({channel:'msedge',headless:true});
  const page=await browser.newPage({acceptDownloads:true}); const errors=[];
  page.on('pageerror',e=>errors.push(e.message)); await page.goto(origin);
  await page.locator('#url').fill('https://www.upwork.com/freelancers/~fixture');
  assert.equal(await page.locator('#linkedin-connect').count(),1);
  const health=await page.request.get(origin+'/api/health');assert.equal((await health.json()).ok,true);
  // Hold a request body open to deterministically occupy the extraction lane,
  // without a live scrape, while exercising the independent connection lane.
  const held=http.request(origin+'/api/extract',{method:'POST',headers:{'Content-Type':'application/json'}},response=>response.resume());held.on('error',()=>{});held.write('{');
  try{
    let occupied=false;
    for(let attempt=0;attempt<30;attempt++){if((await (await page.request.get(origin+'/api/health')).json()).busy.extraction){occupied=true;break;}}
    assert.equal(occupied,true);
    assert.equal((await page.request.post(origin+'/api/extract',{data:{}})).status(),429);
    assert.equal((await page.request.post(origin+'/api/linkedin/cancel',{data:{}})).status(),200);
    assert.equal((await page.request.get(origin+'/api/linkedin/status')).status(),200);
  }finally{held.end('}');}
  for(let attempt=0;attempt<30;attempt++){if(!(await (await page.request.get(origin+'/api/health')).json()).busy.extraction)break;}
  const preflight=await page.request.fetch(origin+'/api/extract',{method:'OPTIONS',headers:{Origin:'http://localhost:5173','Access-Control-Request-Method':'POST'}});assert.equal(preflight.status(),204);assert.equal(preflight.headers()['access-control-allow-origin'],'http://localhost:5173');
  assert.equal((await page.request.get(origin+'/api/linkedin/status',{headers:{Origin:'http://localhost:5173'}})).status(),403);
  await page.locator('#form summary').click();
  const html='<main class="profile-container"><h1>UI Fixture</h1><div data-test="profile-overview">&lt;script&gt;alert(1)&lt;/script&gt; 🤖</div><div data-test="hourly-rate">$25/hr</div><div data-test="location">Unknown</div><aside><div class="stat-amount">0</div><div>Total hours</div></aside></main>';
  await page.locator('#html').setInputFiles({name:'fixture.html',mimeType:'text/html',buffer:Buffer.from(html)});
  await page.locator('#submit').click();
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('snapshot saved'));
  assert.equal(await page.locator('#result-title').textContent(),'UI Fixture');
  assert.ok((await page.locator('#result').textContent()).includes('<script>alert(1)</script> 🤖'));
  assert.equal(await page.locator('#result script').count(),0);
  assert.ok(await page.locator('#result details summary').filter({hasText:'Unavailable fields'}).count());
  assert.equal(await page.locator('#result .field').filter({hasText:'Not available in source'}).count(),0);
  assert.equal(await page.locator('#result .field').filter({has:page.getByText(/^Total hours$/i)}).locator('dd').textContent(),'0');
  assert.equal(await page.locator('#result .field dt').filter({hasText:/^Location$/}).count(),0);
  const downloadEvent=page.waitForEvent('download'); await page.locator('#export').click();
  const download=await downloadEvent; const stream=await download.createReadStream(); const chunks=[];
  for await(const chunk of stream) chunks.push(chunk);
  const exported=JSON.parse(Buffer.concat(chunks).toString()); assert.equal(exported.data.name,'UI Fixture');
  assert.equal(exported.data.hourlyRate,'$25/hr');
  assert.equal(exported.data.location,null);
  await page.reload(); await page.waitForFunction(()=>document.querySelector('#result-title').textContent==='UI Fixture');
  assert.equal((await (await page.request.get(origin+'/api/profiles')).json()).length,1);
  assert.equal((await page.request.post(origin+'/api/browser/capture',{data:{}})).status(),404);
  assert.equal((await page.request.post(origin+'/api/extract',{data:{url:'https://localhost/secret'}})).status(),400);
  assert.equal((await page.request.post(origin+'/api/extract',{headers:{Origin:'https://untrusted.example'},data:{}})).status(),403);
  await page.locator('#url').fill('https://www.linkedin.com/in/ui-fixture/');
  assert.ok((await page.locator('#platform-hint').textContent()).includes('LinkedIn'));
  await page.locator('#form summary').click();
  const linkedHtml='<h1 class="top-card-layout__title">LinkedIn Fixture</h1><p class="top-card-layout__headline">Software Engineer</p><section class="education"><div class="profile-section-card"><h3 class="profile-section-card__title">Example University</h3></div></section>';
  await page.locator('#html').setInputFiles({name:'linkedin.html',mimeType:'text/html',buffer:Buffer.from(linkedHtml)});
  await page.locator('#submit').click();
  await page.waitForFunction(()=>document.querySelector('#result-title').textContent==='LinkedIn Fixture');
  assert.ok((await page.locator('#result').textContent()).includes('Software Engineer'));
  const linkedinDownloadEvent=page.waitForEvent('download');await page.locator('#export').click();
  const linkedinDownload=await linkedinDownloadEvent;const linkedinStream=await linkedinDownload.createReadStream();const linkedinChunks=[];
  for await(const chunk of linkedinStream)linkedinChunks.push(chunk);
  const linkedinExport=JSON.parse(Buffer.concat(linkedinChunks).toString());assert.equal(linkedinExport.platform,'linkedin');assert.equal(linkedinExport.data.education[0].title,'Example University');
  assert.deepEqual(linkedinExport.suggestionInputs,{ready:false,missingFields:['about','skills']});
  await page.reload();await page.waitForFunction(()=>document.querySelector('#result-title').textContent==='LinkedIn Fixture');
  const records=await (await page.request.get(origin+'/api/profiles')).json();assert.equal(records.length,2);assert.deepEqual(records.map(r=>r.platform),['linkedin','upwork']);
  assert.equal((await page.request.get(origin+'/api/extension/next')).status(),401);
  assert.equal((await page.request.get(origin+'/api/extension/pairing',{headers:{Origin:'http://localhost:5173'}})).status(),403);
  const pairing=await (await page.request.get(origin+'/api/extension/pairing')).json();
  const extensionHeaders={'X-Profile-Vault-Key':pairing.key,Origin:'chrome-extension://'+'a'.repeat(32)};
  const version=(await (await page.request.get(origin+'/api/linkedin/status')).json()).expectedVersion;
  const next=origin+'/api/extension/next?v='+version;
  assert.equal((await page.request.get(next,{headers:extensionHeaders})).status(),200);
  const queued=page.request.post(origin+'/api/extract',{data:{url:'https://www.linkedin.com/in/ui-fixture/'}});
  let job;
  for(let attempt=0;attempt<30;attempt++){job=(await (await page.request.get(next,{headers:extensionHeaders})).json()).job;if(job)break;}
  assert.ok(job);
  assert.equal((await page.request.post(origin+'/api/extension/result',{headers:extensionHeaders,data:{id:job.id,url:job.url,html:linkedHtml}})).status(),200);
  const queuedResponse=await queued;assert.equal(queuedResponse.status(),201);const extensionRecord=await queuedResponse.json();assert.equal(extensionRecord.method,'browser-extension');assert.equal(extensionRecord.data.name,'LinkedIn Fixture');
  assert.equal((await page.request.post(origin+'/api/linkedin/connect',{data:{}})).status(),410);
  await page.locator('#history button').filter({hasText:'LinkedIn Fixture'}).first().click();
  await page.locator('#result summary').filter({hasText:'Add information from a copied profile page'}).click();
  const copied='LinkedIn Fixture\nAbout\nBuilds tools for teams.\nServices\nConsulting\nProfile language\nEnglish\nwww.linkedin.com/in/ui-fixture';
  await page.getByLabel('Copied profile text').setInputFiles({name:'profile.txt',mimeType:'text/plain',buffer:Buffer.from(copied)});
  await page.getByRole('button',{name:'Import profile text'}).click();
  await page.getByText('Supplemented profile saved.').waitFor();
  assert.equal(await page.locator('#result .field dd').filter({hasText:'Builds tools for teams.'}).count(),1);
  assert.equal(await page.locator('#result h3').filter({hasText:'Skills and services'}).count(),1);
  await page.locator('#result summary').filter({hasText:'Add information from a copied profile page'}).click();
  await page.getByLabel('Paste profile page text').fill('LinkedIn Fixture\nTop skills\nTesting • Frontend\nwww.linkedin.com/in/ui-fixture');
  await page.getByRole('button',{name:'Import profile text'}).click();
  await page.locator('.tokens').getByText('Frontend',{exact:true}).waitFor();
  const enrichedId=new URL(page.url()).searchParams.get('profile');
  const enriched=await (await page.request.get(origin+'/api/profiles/'+enrichedId)).json();
  assert.deepEqual(enriched.data.skills,['Testing','Frontend']);
  assert.equal(enriched.suggestionInputs.ready,true);
  assert.deepEqual(errors,[]);
  console.log('PASS: Upwork and LinkedIn UI import → extraction → SQLite → platform history → reload → JSON export; Unicode, XSS, invalid URL, origin protection. Test data isolated.');
} finally { await browser?.close();server.kill(); if(server.exitCode===null) await once(server,'exit'); }

