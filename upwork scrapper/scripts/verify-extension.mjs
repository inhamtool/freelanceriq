import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,cp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import https from 'node:https';
import {execFileSync} from 'node:child_process';
import {X509Certificate,createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
// Isolate the browser, key and database from any running development stack.
const server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',PROFILE_DB:':memory:'},stdio:['ignore','pipe','pipe']});
let context, fixtureServer;
try{
  const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout')),30000);server.once('exit',()=>{clearTimeout(timer);reject(Error('Test server could not start.'));});server.stdout.on('data',chunk=>{const match=chunk.toString().match(/localhost:(\d+)/);if(match){clearTimeout(timer);resolve(match[1]);}});});
  const origin='http://127.0.0.1:'+port;
  const dir=await mkdtemp(resolve(tmpdir(),'vault-e2e-'));const extension=resolve(dir,'connector');
  await cp(resolve('browser-extension'),extension,{recursive:true});
  for(const file of ['background.js','popup.js','manifest.json']){
    const path=resolve(extension,file);
    await writeFile(path,(await readFile(path,'utf8')).replaceAll(':3000',':'+port));
  }
  // Extension-created tabs can navigate before Playwright attaches its request route.
  // Serve both fixtures over loopback from the first navigation.
  const keyFile=resolve(dir,'fixture.key'), certFile=resolve(dir,'fixture.pem');
  execFileSync(process.env.OPENSSL_BIN || 'C:/Program Files/Git/usr/bin/openssl.exe',
    ['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',keyFile,'-out',certFile],{stdio:'ignore',windowsHide:true});
  const cert=await readFile(certFile);
  const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
  const fixtures=new Map();
  fixtureServer=https.createServer({cert,key:await readFile(keyFile)},(req,res)=>{
    const html=fixtures.get(req.headers.host+req.url);
    res.writeHead(html?200:404,{'Content-Type':'text/html; charset=utf-8'});res.end(html||'');
  });
  fixtureServer.listen(0,'127.0.0.1');await once(fixtureServer,'listening');
  const local='127.0.0.1:'+fixtureServer.address().port;
  context=await chromium.launchPersistentContext(resolve(dir,'profile'),{channel:'msedge',headless:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`, '--no-proxy-server', '--ignore-certificate-errors-spki-list='+pin,
    '--host-resolver-rules=MAP www.linkedin.com '+local+', MAP www.upwork.com '+local+', MAP www.fiverr.com '+local+', MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:10000});
  const profileUrl='https://www.linkedin.com/in/extension-fixture/';
  fixtures.set('www.linkedin.com/in/extension-fixture/','<html><head><title>(2) Extension Fixture | LinkedIn</title></head><body><main aria-busy="true"><section><h2>Extension Fixture</h2><p>Engineer</p></section><section><h2>Experience</h2><ul></ul></section><script>setTimeout(()=>{document.querySelector("ul").innerHTML="<li>Team Lead</li>"; document.querySelector("main").removeAttribute("aria-busy")},1800)</script><script type="application/json">{"secret":"must-not-be-sent"}</script><input value="private-form-value"></main></body></html>');
  const linkPath='www.linkedin.com/in/extension-fixture/';
  const lazyCard='<div style="height:2000px"></div><div componentkey="profileCardsBelowActivityPart1" style="min-height:100px"></div><script>const slot=document.querySelector("[componentkey]");new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))slot.innerHTML="<section><h2>Services</h2><p>Web development</p></section>"}).observe(slot)</script>';
  fixtures.set(linkPath,fixtures.get(linkPath).replace('</main>',lazyCard+'</main>'));
  const about='<section><h2>About</h2><p>Builds tools.</p><button onclick="this.previousElementSibling.textContent+=\' Tests them with users.\';this.remove()">…see more</button></section>';
  const photo='<div aria-label="Profile photo"><img alt="" srcset="https://media.licdn.com/example-small 100w, https://media.licdn.com/example-large 800w"></div>';
  // A capture with empty lower cards has no detail links. Known profile section URLs still work.
  const links='';
  fixtures.set(linkPath,fixtures.get(linkPath).replace('</h2><p>Engineer','</h2>'+photo+'<p class="text-body-medium">Engineer').replace('</main>',about+links+'</main>'));
  for(const [key,rows] of Object.entries({skills:['Testing','SQL'],education:['Computer Science, Example University'],experience:['Engineer, Example Co','Team Lead']})){
    const list=key==='skills'?rows.map((s,i)=>'<div componentkey="entity-collection-item-'+i+'"><p>'+s+'</p><p>2 endorsements</p></div>').join(''):'<ul>'+rows.map(s=>'<li>'+s+'</li>').join('')+'</ul>';
    fixtures.set(linkPath+'details/'+key+'/','<main><section><h1>'+key[0].toUpperCase()+key.slice(1)+'</h1>'+list+'</section></main>');
  }
  const response=await fetch(origin+'/api/extension/pairing');const {key}=await response.json();

  const openProfile=await context.newPage();
  await openProfile.goto(profileUrl);
  await openProfile.evaluate(()=>{
    const card=document.createElement('div');
    card.innerHTML='<h2>Top skills</h2><p>Interface design</p>';
    document.querySelector('main').append(card);
  });
  const originalScroll=await openProfile.evaluate(()=>scrollY);
  const popup=await context.newPage();
  await popup.goto(new URL('popup.html',worker.url()).href);
  await popup.locator('#key').fill(key);
  await popup.locator('#connect').click();
  await popup.getByText(/Connected\. Your pairing/).waitFor({timeout:5000});
  await popup.reload();
  await popup.getByText(/Connected\. Your pairing/).waitFor({timeout:5000});
  assert.ok(await popup.locator('#key').isHidden());
  const poll=()=>popup.evaluate(()=>chrome.runtime.sendMessage({type:'poll'}));
  await poll();
  const extraction=fetch(origin+'/api/extract',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:profileUrl})});
  for(let n=0;n<30;n++){const health=await (await fetch(origin+'/api/health')).json();if(health.busy.extraction)break;}
  let openedInactive=false;
  await worker.evaluate(()=>{globalThis.fixtureTabActive=null;chrome.tabs.onCreated.addListener(tab=>{if(tab.active===false)globalThis.fixtureTabActive=false;});});
  const result=await poll();assert.ok(!result.error,result.error);
  const extracted=await extraction;const record=await extracted.json();assert.equal(extracted.status,201,record.error);assert.equal(record.method,'browser-extension');assert.equal(record.data.name,'Extension Fixture');
  openedInactive=await worker.evaluate(()=>globalThis.fixtureTabActive===false);assert.equal(openedInactive,true);
  const tabs=await worker.evaluate(()=>chrome.tabs.query({url:'https://www.linkedin.com/*'}));assert.deepEqual(tabs.map(t=>t.url),[profileUrl]);
  assert.equal(await openProfile.evaluate(()=>scrollY),originalScroll);
  assert.equal(await openProfile.locator('button').count(),1);
  const saved=await (await fetch(`${origin}/api/profiles/${record.id}`)).json();assert.equal(saved.data.headline,'Engineer');
  assert.deepEqual(saved.data.experience.map(entry=>entry.text).toSorted(),['Engineer, Example Co','Team Lead']);
  assert.deepEqual(saved.data.education,[{text:'Computer Science, Example University'}]);
  assert.deepEqual(saved.data.skills.toSorted(),['Interface design','SQL','Testing']);
  assert.equal(saved.data.about,'Builds tools. Tests them with users.');
  assert.equal(saved.data.profileImageUrl,'https://media.licdn.com/example-large');
  assert.equal(saved.ragInputs.ready,true);
  assert.deepEqual(saved.profileInputs,{ready:true,missingFields:[]});
  assert.equal(saved.captureDiagnostics.openTabRead,true);
  assert.deepEqual(saved.captureDiagnostics.detailPages,{skills:'loaded',experience:'loaded',education:'loaded'});
  assert.deepEqual(saved.data.services,['Web development']);
  const reused=await (await fetch(origin+'/api/extract',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:profileUrl,reuse:true})})).json();
  assert.equal(reused.id,record.id);
  assert.equal(reused.captureSource,'recent');
  assert.ok(!JSON.stringify(saved).includes('must-not-be-sent'));assert.ok(!JSON.stringify(saved).includes('private-form-value'));
  const upUrl='https://www.upwork.com/freelancers/~fixture';
  const table=[['ShallowReactive',1],{vuex:2,path:3},{profileViewer:4},'/freelancers/~fixture',{profile:5},
    {profile:6,portfolios:7,stats:8},{name:9,title:10},[11],{totalPortfolioItems:12},'Fixture Freelancer',
    'Developer',{title:13,description:14},2,'Structured project','Available in the structured page data'];
  fixtures.set('www.upwork.com/freelancers/~fixture',
    '<script id="__NUXT_DATA__" type="application/json">'+JSON.stringify(table)+'</script><main><h1>Fixture Freelancer</h1><section id="work-history"><p>First contract</p><button data-test="next-page" onclick="this.previousElementSibling.textContent=\'Second contract\'; this.disabled=true"></button></section><section class="portfolio-v2-viewer-shelf"><div class="portfolio-v2-shelf-thumbnail"><div class="mt-3x"><span class="no-underline">Structured project</span></div></div><button data-test="next-page" onclick="this.parentNode.querySelector(\'.no-underline\').textContent=\'Another project\'; this.disabled=true"></button></section></main>');
  const started=await fetch(origin+'/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:upUrl,browser:true})});
  const {jobId}=await started.json();
  assert.ok(jobId);
  await poll();
  const job=await (await fetch(origin+'/api/jobs/'+jobId)).json();
  assert.equal(job.status,'succeeded',job.error?.message);
  assert.equal(job.result.data.portfolio.length,2);
  assert.deepEqual(job.result.sectionCounts.portfolio,{reported:2,loaded:2});
  assert.equal(job.result.data.portfolio[1].title,'Another project');
  assert.equal(job.result.data.portfolio[0].description,'Available in the structured page data');
  assert.equal(job.result.method,'browser-extension');
  assert.equal(job.result.renderedPages.workHistory.length,2);
  assert.match(job.result.renderedPages.workHistory[1],/Second contract/);
  const gigUrl='https://www.fiverr.com/fixture/sample';
  fixtures.set('www.fiverr.com/fixture/sample','<script id="perseus-initial-props" type="application/json">{"title":"Test service"}</script><input value="private-form-value">');
  const analyzer=await context.newPage();
  await analyzer.route('http://127.0.0.1:5173/**',route=>route.fulfill({contentType:'text/html',body:'<main>Fiverr fixture</main>'}));
  await analyzer.goto('http://127.0.0.1:5173/fiverr');
  const gigRequest=fetch(origin+'/api/fiverr/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:gigUrl})});
  await analyzer.evaluate(()=>{window.pulse=setInterval(()=>window.dispatchEvent(new Event('profile-vault-poll')),500);});
  const gig=await (await gigRequest).json();
  await analyzer.evaluate(()=>clearInterval(window.pulse));
  assert.ok(gig.html,gig.error);
  assert.match(gig.html,/Test service/);
  assert.ok(!gig.html.includes('private-form-value'));
  console.log('PASS: saved pairing, recent profile reuse and Fiverr analyzer wake-up.');
  console.log('PASS: Upwork job through actual connector, structured portfolio, storage and job result.');
  console.log('PASS: actual unpacked extension → inactive LinkedIn fixture tab → capture → local API → SQLite → tab cleanup. No real LinkedIn access or user-session validation claimed.');
}finally{await context?.close();fixtureServer?.close();server.kill();if(server.exitCode===null)await once(server,'exit');}


