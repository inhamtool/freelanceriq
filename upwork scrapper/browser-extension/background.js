import {readUpworkState} from './upwork-state.js';
import {collectUpworkPages} from './upwork-pages.js';
import {captureDocument} from './capture-document.js';
import {prepareProfile} from './prepare-profile.js';
import {collectLinkedInDetails,readLinkedInDetail} from './linkedin-details.js';
const BASE='http://127.0.0.1:3000';
let working=false;
async function api(path,key,body){
  const response=await fetch(BASE+path,{method:body?'POST':'GET',headers:{'X-Profile-Vault-Key':key,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Local app unavailable');return result;
}
function validateProfile(value){
  const u=new URL(value);
  const linkedin=['linkedin.com','www.linkedin.com'].includes(u.hostname) && /^\/in\/[\p{L}\p{N}_%\-]+\/?$/u.test(u.pathname);
  const upwork=['www.upwork.com','upwork.com'].includes(u.hostname) && /^\/freelancers\/(?:~[a-zA-Z0-9]+|[a-zA-Z0-9_-]+)\/?$/.test(u.pathname);
  if(u.protocol!=='https:'||u.port||u.username||u.password||(!linkedin&&!upwork))throw new Error('Only a LinkedIn or Upwork profile may be opened.');
  return u;
}
async function snapshotLinkedIn(tabId,url,openTabRead){
  const target={tabId};
  const [{result:capture}]=await chrome.scripting.executeScript({target,func:captureDocument,args:[url,true]});
  if(!capture?.ready)return capture||{ready:false};
  const [{result}]=await chrome.scripting.executeScript({target,func:prepareProfile,args:[url,openTabRead,!openTabRead]});
  const sections=result?.sections||{};
  // Expand and scroll only a temporary copy, never a profile the user is reading.
  if(openTabRead && result?.needsExpansion){
    let copy;
    try{
      copy=await chrome.tabs.create({url,active:false});
      const deadline=Date.now()+8000;
      while(Date.now()<deadline){
        await new Promise(resolve=>setTimeout(resolve,350));
        const tab=await chrome.tabs.get(copy.id);
        if(tab.pendingUrl || tab.status!=='complete')continue;
        const [extra]=await chrome.scripting.executeScript({target:{tabId:copy.id},func:prepareProfile,args:[url,false,true]});
        Object.assign(sections,extra?.result?.sections);
        break;
      }
    }catch{ /* Preserve the open tab's capture when the optional copy fails. */ }
    finally{if(copy)await chrome.tabs.remove(copy.id).catch(()=>{});}
  }
  const append=(id,value)=>{
    const json=JSON.stringify(value).replaceAll('<','\\u003c');
    capture.html=capture.html.replace('</head>',()=>'<script id="'+id+'" type="application/json">'+json+'</script></head>');
  };
  if(Object.keys(sections).length)append('vault-linkedin-sections',sections);
  const links=result?.detailLinks;
  const fields=[];
  if(!sections.Skills || links?.skills)fields.push('skills');
  if(!sections.Experience || links?.experience)fields.push('experience');
  if(!sections.Education || links?.education)fields.push('education');
  const details=await Promise.all(fields.map(field=>snapshotLinkedInDetail(url,links,field)));
  const detailSections=Object.assign({},...details.map(item=>item.sections));
  const detailPages=Object.assign({},...details.map(item=>item.diagnostics));
  if(Object.keys(detailSections).length)append('vault-linkedin-details',detailSections);
  append('vault-linkedin-capture',{openTabRead,retainedSections:Object.keys(sections),detailPages});
  return capture;
}
async function snapshotLinkedInDetail(url,links,field){
  const detailUrl=url.replace(/\/$/,'')+'/details/'+field+'/';
  let tabId;
  try{
    const tabs=await chrome.tabs.query({url:detailUrl.slice(0,-1)+'*'});
    for(const tab of tabs){
      if(tab.discarded || tab.pendingUrl)continue;
      const [injection]=await chrome.scripting.executeScript({
        target:{tabId:tab.id},func:readLinkedInDetail,args:[detailUrl,field],
      }).catch(()=>[]);
      if(injection?.result?.length)return {sections:{[field]:injection.result},diagnostics:{[field]:'loaded'}};
    }
    const tab=await chrome.tabs.create({active:false});
    tabId=tab.id;
    return await collectLinkedInDetails(tabId,url,links,{fields:[field],scroll:false,foreground:false,timeout:9000});
  }catch{
    return {sections:{},diagnostics:{[field]:'unavailable'}};
  }finally{
    if(tabId!==undefined)await chrome.tabs.remove(tabId).catch(()=>{});
  }
}
function captureFiverrDocument(expectedUrl){
  if(location.href==='about:blank' || document.readyState==='loading')return null;
  const expected=new URL(expectedUrl);
  if(location.origin!==expected.origin || location.pathname.replace(/\/$/,'')!==expected.pathname){
    return {error:'Fiverr opened a different page in the browser tab.'};
  }
  const data=document.querySelector('script#perseus-initial-props');
  if(!data?.textContent)return null;
  const safe=document.createElement('html');
  const head=document.createElement('head');
  const canonical=document.createElement('link');
  canonical.rel='canonical';
  canonical.href=expected.href;
  head.append(canonical,data.cloneNode(true));
  safe.append(head);
  return {url:location.href,html:safe.outerHTML};
}

async function poll(fiverrWindowId){
  if(working)return {};working=true;
  let tabId;
  try{
    const {key}=await chrome.storage.local.get('key');if(!key)return {error:'Paste a pairing code first.'};
    const {job}=await api('/api/extension/next?v='+chrome.runtime.getManifest().version+(Number.isInteger(fiverrWindowId)?'&fiverr=1':''),key);if(!job)return {};
    try{
      const target=new URL(job.url);
      if(target.origin==='https://www.fiverr.com' && Number.isInteger(fiverrWindowId)){
        const tab=await chrome.tabs.create({url:target.href,windowId:fiverrWindowId,active:false});
        tabId=tab.id;
        const deadline=Date.now()+16000;
        while(Date.now()<deadline){
          await new Promise(resolve=>setTimeout(resolve,400));
          const current=await chrome.tabs.get(tabId);
          if(current.pendingUrl || !current.url || current.url==='about:blank')continue;
          const [{result}]=await chrome.scripting.executeScript({
            target:{tabId},func:captureFiverrDocument,args:[target.href],
          }).catch(()=>{
            throw new Error('The connector cannot read this Fiverr tab. Check that its Fiverr site access is allowed and that the gig page opens normally.');
          });
          if(result?.error)throw new Error(result.error);
          if(result?.html){
            await api('/api/extension/result',key,{id:job.id,...result});
            return {};
          }
        }
        throw new Error('Fiverr did not show the gig in the browser tab.');
      }
      const profile=validateProfile(job.url);
      let html,url;
      if(profile.hostname==='www.linkedin.com'){
        const path=profile.pathname.replace(/\/$/,'');
        const tabs=await chrome.tabs.query({url:profile.origin+path+'*'});
        for(const tab of tabs){
          if(tab.discarded || tab.pendingUrl || !tab.url || new URL(tab.url).pathname.replace(/\/$/,'')!==path)continue;
          const capture=await snapshotLinkedIn(tab.id,job.url,true).catch(()=>null);
          if(capture?.ready){({html,url}=capture);break;}
        }
        if(!html){
          const tab=await chrome.tabs.create({url:job.url,active:false});
          tabId=tab.id;
          const deadline=Date.now()+15000;
          while(Date.now()<deadline){
            await new Promise(resolve=>setTimeout(resolve,350));
            const current=await chrome.tabs.get(tabId);
            if(current.pendingUrl || !current.url || current.url==='about:blank')continue;
            const capture=await snapshotLinkedIn(tabId,job.url,false);
            if(capture.error)throw new Error(capture.error);
            if(capture.ready){({html,url}=capture);break;}
          }
        }
      }else{
        const tab=await chrome.tabs.create({url:job.url,active:false});
        tabId=tab.id;
        for(let attempt=0;attempt<40;attempt++){
          await new Promise(resolve=>setTimeout(resolve,1000));
          const current=await chrome.tabs.get(tabId);
          if(current.pendingUrl || !current.url || current.url==='about:blank')continue;
          let [{result}]=await chrome.scripting.executeScript({target:{tabId},func:captureDocument,args:[job.url,attempt>=12]});
          if(result.error)throw new Error(result.error);
          if(!result.ready)continue;
          await chrome.scripting.executeScript({target:{tabId},func:prepareProfile,args:[job.url]});
          [{result}]=await chrome.scripting.executeScript({target:{tabId},func:captureDocument,args:[job.url,true]});
          if(result.error)throw new Error(result.error);
          if(!result.ready)continue;
          validateProfile(result.url);
          ({html,url}=result);
          const [{result:profile}]=await chrome.scripting.executeScript({
            target:{tabId},func:readUpworkState,args:[null,job.url]
          });
          if(profile){
            // Only the selected freelancer fields leave this browser context.
            const json=JSON.stringify(profile).replaceAll('<','\\u003c');
            html=html.replace('</head>',()=>'<script id="vault-upwork-profile" type="application/json">'+json+'</script></head>');
          }
          const [{result:sections}]=await chrome.scripting.executeScript({target:{tabId},func:collectUpworkPages});
          if(Object.keys(sections.pages).length){
            const json=JSON.stringify(sections).replaceAll('<','\\u003c');
            html=html.replace('</head>',()=>'<script id="vault-upwork-pages" type="application/json">'+json+'</script></head>');
          }
          break;
        }
      }
      if(!html)throw new Error(profile.hostname==='www.linkedin.com'
        ? 'LinkedIn did not show a recognizable profile header in the paired browser. Check that the profile opens and shows the person’s name, or import its saved HTML.'
        : 'The paired tab did not expose a recognizable profile before the capture timed out. Open the link in that browser to check what the site displays.');
      await api('/api/extension/result',key,{id:job.id,url,html});
    }catch(error){await api('/api/extension/result',key,{id:job.id,error:error.message});}
    return {};
  }catch(error){return {error:error.message};}
  finally{if(tabId!==undefined)await chrome.tabs.remove(tabId).catch(()=>{});working=false;}
}
async function resume(){
  if(!await chrome.alarms.get('profile-vault')){
    await chrome.alarms.create('profile-vault',{periodInMinutes:0.5});
  }
  await poll();
}
chrome.runtime.onStartup.addListener(resume);
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==='profile-vault')poll();});
chrome.runtime.onMessage.addListener((message,sender,reply)=>{if(message.type==='poll'){
  const source=sender.url?new URL(sender.url):null;
  const analyzer=source && ['http://127.0.0.1:5173','http://localhost:5173'].includes(source.origin)
    && /^\/fiverr\/?$/.test(source.pathname);
  const windowId=message.fiverr && analyzer?sender.tab?.windowId:undefined;
  poll(windowId).then(reply);return true;
}});
chrome.runtime.onInstalled.addListener(async()=>{
  const tabs=await chrome.tabs.query({url:['http://127.0.0.1:5173/*','http://localhost:5173/*','http://127.0.0.1:3000/*','http://localhost:3000/*']});
  await Promise.allSettled(tabs.filter(tab=>Number.isInteger(tab.id)).map(tab=>
    chrome.scripting.executeScript({target:{tabId:tab.id},files:['bridge.js']})
  ));
  await resume();
});
