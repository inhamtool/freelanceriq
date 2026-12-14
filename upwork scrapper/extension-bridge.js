import {randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {platformFor} from './platforms/index.js';

const compareVersions=(a,b)=>a.localeCompare(b,'en',{numeric:true});

export function fiverrGigUrl(value) {
  const url = new URL(value);
  if (url.origin !== 'https://www.fiverr.com' || url.username || url.password ||
      !/^\/[a-z0-9_-]+\/[a-z0-9_-]+\/?$/i.test(url.pathname)) {
    throw new Error('Enter a valid Fiverr gig URL.');
  }
  return url.origin + url.pathname.replace(/\/$/, '');
}

export class ExtensionBridge {
  constructor(keyPath=null){
    this.key=keyPath && existsSync(keyPath)?readFileSync(keyPath,'utf8').trim():randomBytes(32).toString('hex');
    if(keyPath && !existsSync(keyPath))writeFileSync(keyPath,this.key,{mode:0o600});
    this.jobs=new Map();this.versions=new Map();
  }
  authorized(value){const a=Buffer.from(value||'');const b=Buffer.from(this.key);return a.length===b.length && timingSafeEqual(a,b);}
  status(){
    const now=Date.now();
    for(const [version,time] of this.versions)if(now-time>=90000)this.versions.delete(version);
    const versions=[...this.versions.keys()].sort((a,b)=>compareVersions(b,a));
    return {connected:versions.length>0,lastSeen:versions.length?new Date(Math.max(...this.versions.values())).toISOString():null,version:versions[0]||null,versions:versions.filter(Boolean)};
  }
  next(version,canCaptureFiverr=false){
    const reported=/^\d{1,5}(?:\.\d{1,5}){1,3}$/.test(version)?version:'';
    this.versions.set(reported,Date.now());
    if((this.status().version||'')!==reported)return null;
    const job=[...this.jobs.values()].find(j=>!j.claimed && (!j.fiverr || canCaptureFiverr) && (!j.minimumVersion || compareVersions(reported,j.minimumVersion)>=0));
    if(!job)return null;
    job.claimed=true;job.version=reported;clearTimeout(job.claimTimer);
    return {id:job.id,url:job.url};
  }
  request(url,timeout=90000,minimumVersion,{fiverr=false,waitForPoll=false}={}){
    const canonical=fiverr?fiverrGigUrl(url):platformFor(url).profileUrl(url);
    const state=this.status();
    if(!fiverr && !waitForPoll && !state.connected)throw Object.assign(new Error('Connect the Profile Vault extension in your signed-in browser first. No new browser window will be opened.'),{code:'EXTENSION_NOT_CONNECTED'});
    if(!fiverr && !waitForPoll && minimumVersion && compareVersions(state.version||'',minimumVersion)<0){
      throw Object.assign(new Error(`Profile Vault received a connection from connector ${state.version||'with unknown version'}. In the browser where LinkedIn is open, reload the unpacked connector from the project's upwork scrapper/browser-extension folder. Confirm version ${minimumVersion} or newer, then retry.`),{code:'EXTENSION_UPDATE_REQUIRED'});
    }
    return new Promise((resolve,reject)=>{
      const id=randomUUID();
      const fail=(message,code)=>{
        const job=this.jobs.get(id);
        if(job){this.jobs.delete(id);job.reject(Object.assign(new Error(message),{code}));}
      };
      const timer=setTimeout(()=>fail(fiverr
        ? 'The connector opened the Fiverr tab but did not finish reading it.'
        : 'The browser extension did not return the profile in time. Keep your browser open and check the extension connection.'),timeout);
      const claimTimer=(fiverr || waitForPoll)?setTimeout(()=>{
        const version=this.status().version;
        if(version && minimumVersion && compareVersions(version,minimumVersion)<0){
          fail('Update the Profile Vault connector in your paired browser and refresh the analyzer tab.','EXTENSION_UPDATE_REQUIRED');
        }else{
          fail(fiverr
            ? 'The Fiverr tab did not answer. Open the analyzer in the paired browser and check Fiverr site access.'
            : 'The connector did not answer. Open the paired browser and refresh the analyzer tab.',
          'EXTENSION_NOT_CONNECTED');
        }
      },Math.min(fiverr?12000:6500,timeout)):undefined;
      const finish=()=>{clearTimeout(timer);clearTimeout(claimTimer);};
      this.jobs.set(id,{id,url:canonical,minimumVersion,fiverr,claimed:false,claimTimer,resolve:value=>{finish();resolve(value);},reject:error=>{finish();reject(error);}});
    });
  }
  complete(input){
    const job=this.jobs.get(input.id);if(!job || !job.claimed)throw new Error('Unknown or expired extraction job.');
    if(input.error){this.jobs.delete(job.id);job.reject(new Error(String(input.error).slice(0,500)));return;}
    if((job.fiverr?fiverrGigUrl(input.url):platformFor(input.url).profileUrl(input.url))!==job.url)throw new Error('Returned profile does not match the requested URL.');
    if(typeof input.html!=='string'||!input.html.trim()||Buffer.byteLength(input.html)>5*1024*1024)throw new Error('Invalid or oversized profile HTML.');
    this.jobs.delete(job.id);job.resolve(job.version?{html:input.html,connectorVersion:job.version}:{html:input.html});
  }
}
