import {isMissingText} from './field-value.js';
const $ = id => document.getElementById(id);
let current;
async function refreshExtension(){
  const response=await fetch('/api/linkedin/status');const state=await response.json();if(!response.ok)throw new Error(state.error);
  $('linkedin-status').textContent=state.note;
}
$('linkedin-connect').onclick=async()=>{
  try{const response=await fetch('/api/extension/pairing');const result=await response.json();if(!response.ok)throw new Error(result.error);await navigator.clipboard.writeText(result.key);$('linkedin-status').textContent='Pairing code copied. Paste it into the Profile Vault Local Connector extension and click Connect.';}
  catch(error){$('linkedin-status').textContent='Could not copy the pairing code: '+error.message;}
};
$('extension-refresh').onclick=()=>{window.dispatchEvent(new Event('profile-vault-poll'));setTimeout(()=>refreshExtension().catch(()=>{}),1000);};
function checkConnection(){
  if(document.hidden)return;
  window.dispatchEvent(new Event('profile-vault-poll'));
  setTimeout(()=>refreshExtension().catch(()=>{$('linkedin-status').textContent='Waiting for the local Vault service…';}),500);
}
checkConnection();
setInterval(checkConnection,20000);
document.addEventListener('visibilitychange',checkConnection);
const text = (tag,value,cls) => { const el=document.createElement(tag); el.textContent=value; if(cls) el.className=cls; return el; };
const label = key => key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
function displayValue(value) {
  if (value == null || isMissingText(value)) return null;
  if (Array.isArray(value)) {
    const entries=value.map(displayValue).filter(v=>v!==null);
    return entries.length?entries:null;
  }
  if (typeof value==='object') {
    const entries=Object.entries(value).map(([k,v])=>[k,displayValue(v)]).filter(([,v])=>v!==null);
    return entries.length?Object.fromEntries(entries):null;
  }
  return value;
}
function appendValue(parent,value) {
  if(Array.isArray(value)) {
    const list=document.createElement('ul');
    for(const item of value) { const li=document.createElement('li'); appendValue(li,item); list.append(li); }
    parent.append(list);
  } else if(typeof value==='object') {
    const list=document.createElement('dl');
    const priority=['title','name','school','role','posted','text','description','dates','skills'];
    const ordered=[...priority.filter(k=>Object.hasOwn(value,k)),...Object.keys(value).filter(k=>!priority.includes(k))];
    for(const key of ordered) {
      const item=value[key];
      const dd=document.createElement('dd');appendValue(dd,item);
      list.append(text('dt',label(key)),dd);
    }
    parent.append(list);
  }
  else parent.append(text('span',String(value)));
}
function render(record) {
  current=record;
  if(record.id)window.history.replaceState(null,'','?profile='+record.id);
  $('result-title').textContent=record.data?.name || 'Extraction attempt';
  $('export').hidden=false;
  const result=$('result'); result.replaceChildren();
  result.append(text('p',[record.platform==='linkedin'?'LinkedIn':'Upwork',record.method||'Attempt',record.connectorVersion&&'Connector '+record.connectorVersion,new Date(record.extractedAt).toLocaleString()].filter(Boolean).join(' · ')));
  result.append(text('p',record.sourceUrl));
  if(record.error) {
    result.append(text('p',record.error === 'fetch failed' ? 'This earlier attempt failed to connect to Upwork. Retry to see the detailed connection error, or import saved HTML.' : record.error,'warning'));
    const open=text('a','Open profile in browser ↗'); open.href=record.sourceUrl; open.target='_blank'; open.rel='noopener noreferrer'; result.append(open);
    const help=text('p','Automatic extraction did not complete. You can retry later or import a saved HTML file.'); result.append(help);
    $('url').value=record.sourceUrl;
    document.querySelector('details').open=true;
    return;
  }
  const available=[],unavailable=[],empty=[];
  for(const [key,raw] of Object.entries(record.data)){
    if(key==='profileText' || key==='profileSections')continue;
    const value=displayValue(raw);
    if(value!==null)available.push([key,value]);
    else if(Array.isArray(raw) && !raw.length)empty.push(key);
    else unavailable.push(key);
  }
  const counts=[available.length+' populated fields',unavailable.length+' unavailable'];
  if(empty.length)counts.push(empty.length+' empty lists');
  result.append(text('p',counts.join(' · '),'warning'));
  if(record.profileInputs){
    const checks=document.createElement('section');checks.className='profile-section';
    checks.append(text('h3','Required profile fields'));
    const list=document.createElement('ul');list.className='field-checks';
    for(const key of ['name','headline','profileImageUrl','about','skills','experience','education']){
      const missing=record.profileInputs.missingFields.includes(key);
      list.append(text('li',(key==='profileImageUrl'?'Profile photo':label(key))+' — '+(missing?'Missing':'Captured'),missing?'missing':'captured'));
    }
    checks.append(list);result.append(checks);
  }
  if(record.captureDiagnostics){
    const diagnostic=document.createElement('details');
    diagnostic.append(text('summary','Capture details'));
    diagnostic.append(text('p',record.captureDiagnostics.openTabRead?'Read the matching open profile tab.':'Captured the temporary profile tab.'));
    for(const [field,state] of Object.entries(record.captureDiagnostics.detailPages||{}))diagnostic.append(text('p',label(field)+' page · '+state.replaceAll('_',' ')));
    result.append(diagnostic);
  }
  for(const warning of (record.warnings || []).slice(1)) result.append(text('p',warning,'warning'));
  if(typeof record.data.profileImageUrl==='string' && /^https:\/\//i.test(record.data.profileImageUrl)) {
    const image=document.createElement('img'); image.src=record.data.profileImageUrl; image.alt=`${record.data.name || 'Profile'} picture`; image.loading='lazy'; image.className='profile-image';
    result.append(image);
    const imageLink=text('a','Open profile picture ↗'); imageLink.href=record.data.profileImageUrl; imageLink.target='_blank'; imageLink.rel='noopener noreferrer'; result.append(imageLink);
  }
  const values=new Map(available);
  const groups=[
    ['Professional profile',['name','headline','title','location','affiliations','openToWork','hourlyRate','availability','about','overview']],
    ['Skills and services',['skills','services','languages','categories','specializedProfiles']],
    ['Experience and education',['experience','employment','workHistory','education','certifications','otherExperiences','volunteering','honors']],
    ['Work samples and activity',['portfolio','projects','featured','activity','publications','projectCatalog','consultations']],
    ['Profile statistics',['followers','connections','totalEarnings','totalJobs','totalHours','jobSuccess','badges','timeZone','memberSince']]
  ];
  const covered=new Set(groups.flatMap(([,keys])=>keys));
  groups.push(['Additional details',available.map(([key])=>key).filter(key=>!covered.has(key) && key!=='profileImageUrl')]);
  for(const [heading,keys] of groups){
    const populated=keys.filter(key=>values.has(key) && key!=='name');
    if(!populated.length)continue;
    const block=document.createElement('section'), dl=document.createElement('dl');
    block.className='profile-section';block.append(text('h3',heading),dl);
    for(const key of populated){
      const field=text('div','','field'),value=values.get(key);
      field.append(text('dt',label(key)));
      const definition=document.createElement('dd');field.append(definition);
      if(key==='skills'||key==='services')definition.className='tokens';
      appendValue(definition,value);dl.append(field);
    }
    result.append(block);
  }
  const sources=document.createElement('details');
  sources.append(text('summary','Field sources'));
  for(const [key] of available)if(record.provenance?.[key])sources.append(text('p',label(key)+' · '+record.provenance[key]));
  result.append(sources);
  for(const [caption,keys] of [['Unavailable fields',unavailable],['Lists returned empty',empty]]){
    if(!keys.length)continue;
    const group=document.createElement('details');
    group.append(text('summary',caption+' ('+keys.length+')'),text('p',keys.map(label).join(', ')));
    result.append(group);
  }
  for(const [section,pages] of Object.entries(record.renderedPages||{})){
    const block=document.createElement('details');
    block.append(text('summary',section+' · '+pages.length+' rendered page(s)'));
    for(const [index,content] of pages.entries())block.append(text('h4','Page '+(index+1)),text('p',content));
    result.append(block);
  }
  if(record.data.profileText) {
    const raw=document.createElement('details');
    raw.append(text('summary','Raw page text (audit source)'));
    raw.append(text('pre',record.data.profileText));
    result.append(raw);
  }
  const supplement=document.createElement('details');
  supplement.append(text('summary','Add information from a copied profile page'),text('p','Expand the descriptions on the profile, then paste the page text or select a .txt file. Include the profile header so the text can be matched to this record.'));
  const paste=document.createElement('textarea');paste.id='profile-paste';paste.rows=6;
  const pasteLabel=text('label','Paste profile page text');pasteLabel.htmlFor=paste.id;
  const upload=document.createElement('input');upload.type='file';upload.accept='.txt,text/plain';upload.setAttribute('aria-label','Copied profile text');
  const save=text('button','Import profile text','secondary'),status=text('p','');status.setAttribute('role','status');
  save.onclick=async()=>{
    const file=upload.files[0],draft=paste.value;
    if(file && draft.trim()){status.textContent='Choose one source. Clear the text box or the selected file.';return;}
    if(!(file || draft.trim())){status.textContent='Paste the profile page text or select a text file.';return;}
    if((file?.size??new Blob([draft]).size)>1024*1024){status.textContent='Profile text must fit within 1 MB.';return;}
    save.disabled=true;
    try{
      const response=await fetch('/api/profiles/'+record.id+'/supplement',{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:file?await file.text():draft});
      const enriched=await response.json();if(!response.ok)throw Error(enriched.error);
      render(enriched);await history();$('message').textContent='Supplemented profile saved.';
    }catch(error){status.textContent=error.message;}finally{save.disabled=false;}
  };
  supplement.append(pasteLabel,paste,upload,save,status);result.append(supplement);
}
async function history() {
  const response=await fetch('/api/profiles'); if(!response.ok) throw new Error('Could not load saved profiles.');
  const records=await response.json(); $('history').replaceChildren();
  if(!records.length) $('history').append(text('p','No profiles yet. Your imports will appear here.'));
  for(const record of records) {
    const button=text('button',record.name||'Unsuccessful attempt','history-item');
    button.append(text('small',`${record.platform==='linkedin'?'LinkedIn':'Upwork'} · ${record.status} · ${new Date(record.extractedAt).toLocaleString()}`));
    button.addEventListener('click',async()=>{ try { const r=await fetch(`/api/profiles/${record.id}`); if(!r.ok) throw new Error('Unable to load record.'); render(await r.json()); }catch(e){$('message').textContent=e.message;} });
    $('history').append(button);
  }
}
$('clear').onclick=()=>{$('html').value='';};
$('url').addEventListener('input',()=>{
  let label='Supports Upwork and LinkedIn · Platform detected automatically';
  try {const u=new URL($('url').value);if(['www.linkedin.com','linkedin.com'].includes(u.hostname))label='LinkedIn profile · Public fields only';else if(['www.upwork.com','upwork.com'].includes(u.hostname))label='Upwork freelancer profile · Public fields only';}catch{}
  $('platform-hint').textContent=label;
});
$('form').addEventListener('submit',async event=>{
  event.preventDefault(); $('submit').disabled=true; $('message').className=''; $('message').textContent='Extracting in the background and saving the result… This may take up to a minute.';
  try {
    const input={url:$('url').value.trim()}; const file=$('html').files[0];
    if(file) { if(file.size>5*1024*1024) throw new Error('Please select an HTML file smaller than 5 MB.'); input.html=await file.text(); }
    const response=await fetch('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
    const job=await response.json();
    if(!response.ok) throw new Error(job.error||'Could not start extraction.');
    window.dispatchEvent(new Event('profile-vault-poll'));
    const source=new EventSource(job.events);
    await new Promise((resolve,reject)=>{
      source.addEventListener('update',event=>{
        const update=JSON.parse(event.data);
        const labels={queued:'Queued',starting:'Starting',validating:'Validating URL',fetching_profile:'Fetching profile',opening_browser:'Opening browser',capturing_profile:'Capturing rendered page',waiting_for_extension:'Waiting for the connected browser extension',parsing_html:'Parsing imported HTML',parsing_profile:'Parsing profile data',complete:'Complete',failed:'Failed'};
        $('message').textContent=`${labels[update.stage]||update.stage}…`;
        if(update.stage==='waiting_for_extension')window.dispatchEvent(new Event('profile-vault-poll'));
        if(update.status==='succeeded'||update.status==='failed') {
          source.close();
          if(update.result) { render(update.result); history().catch(()=>{}); }
          if(update.status==='failed') reject(new Error(update.error?.message||update.result?.error||'Extraction failed.'));
          else resolve();
        }
      });
      source.onerror=()=>{source.close();reject(new Error('The live extraction connection was interrupted. Check Saved profiles for the result.'));};
    });
    $('message').textContent=current?.profileInputs?.missingFields.length
      ?'Partial snapshot saved. Required fields still missing — '+current.profileInputs.missingFields.map(label).join(', ')+'.'
      :'Profile snapshot saved. Review the available fields below.';
  }catch(error){$('message').textContent=error.message; $('message').className='error';}
  finally{$('submit').disabled=false;}
});
$('export').onclick=()=>{ const blob=new Blob([JSON.stringify(current,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`profile-${current.id}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); };
history().then(async()=>{
  const records=await (await fetch('/api/profiles')).json();
  const selected=new URLSearchParams(location.search).get('profile');
  const latest=records.find(record=>String(record.id)===selected)||records.find(record=>record.status!=='failed');
  if(latest && !current) { const record=await (await fetch(`/api/profiles/${latest.id}`)).json(); if(!current) render(record); }
}).catch(e=>{$('message').textContent=e.message;});



