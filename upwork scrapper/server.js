import http from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { platformFor } from './platforms/index.js';
import { openStore } from './storage.js';
import { scrapeProfile } from './scraper.js';
import { LinkedInSession } from './linkedin-session.js';
import { ExtensionBridge } from './extension-bridge.js';
import {JobManager} from './job-manager.js';
import {supplementFromText} from './platforms/visible-sections.js';
import {withSuggestionInputs} from './platforms/linkedin-inputs.js';
const root = new URL('./',import.meta.url);
const expectedConnector=JSON.parse(readFileSync(new URL('./browser-extension/manifest.json',root),'utf8')).version;
// Existing pairings support the same capture protocol.
const minimumConnector='1.15.0';
mkdirSync(new URL('./data/',root),{recursive:true});
const store = openStore(process.env.PROFILE_DB || fileURLToPath(new URL('./data/profiles.sqlite',root)));
let port = Number(process.env.PORT || 3000);
const busy = {extraction:false,connection:false};
const linkedinSession=new LinkedInSession(fileURLToPath(new URL('./data/linkedin-session.dpapi',root)));
const extension=new ExtensionBridge(process.env.PROFILE_DB===':memory:'?null:fileURLToPath(new URL('./data/extension-key',root)));
const jobs=new JobManager();
const fypOrigins=(process.env.FYP_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
for(const origin of fypOrigins){const u=new URL(origin);if(!['localhost','127.0.0.1'].includes(u.hostname)||!['http:','https:'].includes(u.protocol)||u.origin!==origin)throw new Error('FYP_ORIGINS must contain exact localhost origins.');}
async function extractRemote(adapter,sourceUrl,update=()=>{},browserOnly=false) {
  async function viaConnector(timeout) {
    update('waiting_for_extension');
    const {html,connectorVersion}=await extension.request(sourceUrl,timeout,minimumConnector,{waitForPoll:true});
    update('parsing_profile');
    return {html,record:{...adapter.extractProfile(html,sourceUrl),platform:adapter.id,method:'browser-extension',connectorVersion}};
  }
  if(browserOnly)return viaConnector(80000);
  // Queue before the first heartbeat, including immediately after a Vault restart.
  if(adapter.id==='linkedin') {
    try { return await viaConnector(65000); }
    catch(error) { if(error.code!=='EXTENSION_NOT_CONNECTED')throw error; }
  }
  try {
    return await scrapeProfile(sourceUrl,{onStage:update});
  } catch(directError) {
    if(adapter.id==='linkedin') {
      throw new Error('Open FreelancerIQ in your paired browser and check that LinkedIn is signed in. You can also import saved HTML.',{cause:directError});
    }
    return viaConnector(70000);
  }
}
const server = http.createServer(async(req,res)=>{
  const send = (status,value) => { res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(value)); };
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host)) return send(403,{error:'Invalid host.'});
  const url = new URL(req.url,`http://127.0.0.1:${port}`);
  const ownOrigins=[`http://localhost:${port}`,`http://127.0.0.1:${port}`];
  if(['/api/extension/next','/api/extension/result','/api/extension/check'].includes(url.pathname)){
    const origin=req.headers.origin;
    if(origin && !/^chrome-extension:\/\/[a-p]{32}$/.test(origin))return send(403,{error:'Only the paired browser extension can use this endpoint.'});
    if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
    if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Profile-Vault-Key');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.writeHead(204);return res.end();}
    if(!extension.authorized(req.headers['x-profile-vault-key']))return send(401,{error:'Invalid pairing code. Copy the current code from Profile Vault.'});
    if(req.method==='GET' && url.pathname.endsWith('/check'))return send(200,{ok:true});
    try{
      if(req.method==='GET' && url.pathname.endsWith('/next'))return send(200,{job:extension.next(url.searchParams.get('v'),url.searchParams.get('fiverr')==='1')});
      if(req.method==='POST' && url.pathname.endsWith('/result')){
        const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>6*1024*1024)return send(413,{error:'Profile exceeds upload limit.'});chunks.push(chunk);}
        extension.complete(JSON.parse(Buffer.concat(chunks).toString('utf8')));return send(200,{ok:true});
      }
      return send(405,{error:'Method not allowed.'});
    }catch(error){return send(400,{error:error.message});}
  }
  const allowedOrigins=url.pathname.startsWith('/api/linkedin/')||url.pathname.startsWith('/api/extension/')?ownOrigins:[...ownOrigins,...fypOrigins];
  if(req.headers.origin && !allowedOrigins.includes(req.headers.origin))return send(403,{error:'Origin is not allowed. Configure FYP_ORIGINS for your local frontend.'});
  if(req.headers.origin){res.setHeader('Access-Control-Allow-Origin',req.headers.origin);res.setHeader('Vary','Origin');}
  if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.writeHead(204);return res.end();}
  try {
    if(req.method==='GET' && url.pathname==='/api/health')return send(200,{ok:true,platforms:['upwork','linkedin'],busy:{...busy}});
    if(req.method==='GET' && /^\/api\/jobs\/[^/]+$/.test(url.pathname)) {
      const job=jobs.get(url.pathname.split('/').pop());
      return send(job?200:404,job||{error:'Job not found.'});
    }
    if(req.method==='GET' && /^\/api\/jobs\/[^/]+\/events$/.test(url.pathname)) {
      const id=url.pathname.split('/')[3];
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});
      if(!jobs.subscribe(id,res)) { res.write(`event: error\ndata: ${JSON.stringify({error:'Job not found.'})}\n\n`); res.end(); }
      return;
    }
    if(req.method==='GET' && url.pathname==='/api/linkedin/status'){
      const state=extension.status();
      let note='Waiting for the paired browser. An existing pairing resumes automatically when you open that browser.';
      if(state.connected)note=state.version && state.version.localeCompare(minimumConnector,'en',{numeric:true})>=0
        ? 'Browser connector '+state.version+' connected. Pairing is saved.'
        : 'Reload Profile Vault Local Connector in your paired browser to update it.';
      return send(200,{...state,expectedVersion:expectedConnector,note});
    }
    if(req.method==='GET' && url.pathname==='/api/extension/pairing')return send(200,{key:extension.key});
    if(req.method==='POST' && /^\/api\/profiles\/\d+\/supplement$/.test(url.pathname)){
      if(!req.headers['content-type']?.startsWith('text/plain'))return send(415,{error:'Send copied profile text as text/plain.'});
      const id=Number(url.pathname.split('/')[3]), saved=store.get(id), html=store.capture(id);
      if(!saved?.data || !html)return send(404,{error:'Select a saved profile with a captured page.'});
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>1024*1024)return send(413,{error:'Select up to 1 MB of profile text.'});chunks.push(chunk);}
      const adapter=platformFor(saved.sourceUrl), record=adapter.extractProfile(html,saved.sourceUrl);
      for(const [field,value] of Object.entries(saved.data)){
        if(saved.provenance?.[field]?.startsWith('user-provided page text:')){record.data[field]=value;record.provenance[field]=saved.provenance[field];}
      }
      record.platform=adapter.id;
      supplementFromText(record,Buffer.concat(chunks).toString('utf8'));
      record.method='supplemented-capture';record.sourceRecordId=id;record.sourceCapturedAt=saved.sourceCapturedAt||saved.extractedAt;
      if(saved.connectorVersion)record.connectorVersion=saved.connectorVersion;
      const newId=store.save(record,html);
      return send(201,withSuggestionInputs({id:newId,...record}));
    }
    if (req.method === 'GET' && ['/','/app.js','/field-value.js','/style.css'].includes(url.pathname)) {
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      res.setHeader('Content-Type',file.endsWith('html')?'text/html':file.endsWith('js')?'text/javascript':'text/css');
      return res.end(readFileSync(new URL(`public/${file}`,root)));
    }
    if (req.method === 'GET' && url.pathname === '/api/profiles') return send(200,store.list());
    if (req.method === 'GET' && /^\/api\/profiles\/\d+$/.test(url.pathname)) {
      const record = store.get(Number(url.pathname.split('/').pop()));
      return send(record?200:404,record||{error:'Record not found.'});
    }
    if(req.method==='POST' && url.pathname==='/api/fiverr/browser'){
      if(req.headers.origin || !req.headers['content-type']?.startsWith('application/json'))return send(403,{error:'This endpoint is for the local analyzer.'});
      const chunks=[];let size=0;
      for await(const chunk of req){
        size+=chunk.length;
        if(size>4096)return send(413,{error:'Request too large.'});
        chunks.push(chunk);
      }
      try{
        const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
        return send(200,await extension.request(input.url,34000,minimumConnector,{fiverr:true}));
      }catch(error){
        return send(422,{error:error.message});
      }
    }
    if (req.method === 'POST' && ['/api/extract','/api/linkedin/connect','/api/linkedin/save','/api/linkedin/disconnect','/api/linkedin/cancel'].includes(url.pathname)) {
      if (!(req.headers['content-type']||'').startsWith('application/json')) return send(415,{error:'JSON required.'});
      const operation=url.pathname==='/api/extract'?'extraction':'connection';
      if (busy[operation]) return send(429,{error:operation==='extraction'?'An extraction is in progress. Please try again shortly.':'A LinkedIn connection update is in progress. Please wait for it to finish.'});
      busy[operation] = true;
      try {
        const chunks = []; let size = 0;
        for await(const chunk of req) { size += chunk.length; if(size>6*1024*1024) { send(413,{error:'Upload exceeds 6 MB.'}); return; } chunks.push(chunk); }
        const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if(url.pathname==='/api/jobs') return send(405,{error:'Use POST /api/jobs.'});
        if(url.pathname==='/api/linkedin/connect'||url.pathname==='/api/linkedin/save')return send(410,{error:'Use the browser extension instead. This app no longer opens a separate LinkedIn window.'});
        if(url.pathname==='/api/linkedin/disconnect')return send(200,await linkedinSession.disconnect());
        if(url.pathname==='/api/linkedin/cancel'){await linkedinSession.close();return send(200,await linkedinSession.status());}
        const adapter = platformFor(input.url);
        const sourceUrl = adapter.profileUrl(input.url);
        if (input.html !== undefined && (typeof input.html !== 'string' || !input.html.trim())) return send(400,{error:'Select a non-empty HTML file.'});
        const saved = input.reuse===true && input.html===undefined && !req.headers.origin
          ? store.recent(sourceUrl,adapter.id) : null;
        if(saved?.captureSource==='recent')return send(200,saved);
        try {
          const {html,record} = input.html!==undefined
            ? {html:input.html,record:{...adapter.extractProfile(input.html,sourceUrl),platform:adapter.id,method:'html-import'}}
            : await extractRemote(adapter,sourceUrl);
          if(saved && adapter.id==='linkedin' && withSuggestionInputs(record).suggestionInputs.missingFields.includes('skills'))return send(200,{...saved,captureSource:'fallback'});
          const id = store.save(record,html);
          return send(201,withSuggestionInputs({id,...record}));
        } catch(error) {
          if(saved)return send(200,saved);
          const record = {sourceUrl,platform:adapter.id,extractedAt:new Date().toISOString(),status:'failed',method:input.html!==undefined?'html-import':'automatic',error:error.message,errorCode:error.code || 'EXTRACTION_FAILED'};
          const id = store.save(record);
          return send(422,withSuggestionInputs({id,...record}));
        }
      } finally { busy[operation] = false; }
    }
    if(req.method==='POST' && url.pathname==='/api/jobs') {
      if (!(req.headers['content-type']||'').startsWith('application/json')) return send(415,{error:'JSON required.'});
      if (busy.extraction) return send(429,{error:'An extraction is already in progress. Please try again shortly.'});
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>6*1024*1024)return send(413,{error:'Upload exceeds 6 MB.'});chunks.push(chunk);}
      const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const adapter=platformFor(input.url);
      const sourceUrl=adapter.profileUrl(input.url);
      if(input.html!==undefined && (typeof input.html!=='string'||!input.html.trim()))return send(400,{error:'Select a non-empty HTML file.'});
      busy.extraction=true;
      const job=jobs.create({url:sourceUrl,platform:adapter.id},async update=>{
        update('validating');
        try {
          update(input.html!==undefined?'parsing_html':adapter.id==='linkedin'?'waiting_for_extension':'fetching_profile');
          const extracted=input.html!==undefined
            ? {html:input.html,record:{...adapter.extractProfile(input.html,sourceUrl),platform:adapter.id,method:'html-import'}}
            : await extractRemote(adapter,sourceUrl,update,input.browser===true);
          const id=store.save(extracted.record,extracted.html);
          return withSuggestionInputs({id,...extracted.record});
        } catch(error) {
          const record={sourceUrl,platform:adapter.id,extractedAt:new Date().toISOString(),status:'failed',method:input.html!==undefined?'html-import':'automatic',error:error.message,errorCode:error.code||'EXTRACTION_FAILED'};
          const id=store.save(record);
          throw Object.assign(error,{record:withSuggestionInputs({id,...record})});
        } finally {busy.extraction=false;}
      });
      return send(202,{jobId:job.id,status:job.status,createdAt:job.createdAt,events:`/api/jobs/${job.id}/events`});
    }
    send(404,{error:'Not found.'});
  } catch(error) { send(400,{error:error instanceof SyntaxError?'Invalid JSON request.':error.message}); }
});
server.requestTimeout=120000;
server.listen(port,'127.0.0.1',()=>{port=server.address().port; console.log(`Profile Vault: http://localhost:${port}`);});
