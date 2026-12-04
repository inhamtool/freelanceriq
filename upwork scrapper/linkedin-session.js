import {chromium} from 'playwright-core';
import {execFile} from 'node:child_process';
import {readFile,writeFile,unlink,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';

// Windows DPAPI binds saved credentials to the current Windows user.
export function protect(value, decrypt=false) {
  if(process.platform!=='win32')throw new Error('Saved LinkedIn sessions currently require Windows DPAPI.');
  const operation=decrypt?'Unprotect':'Protect';
  const script=`Add-Type -AssemblyName System.Security; $inputText=[Console]::In.ReadToEnd(); $bytes=[Convert]::FromBase64String($inputText); $result=[Security.Cryptography.ProtectedData]::${operation}($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($result))`;
  return new Promise((resolve,reject)=>{
    const child=execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:15000,maxBuffer:2*1024*1024},(error,stdout)=>error?reject(new Error('Could not access the encrypted LinkedIn session. Reconnect LinkedIn.')):resolve(Buffer.from(stdout.trim(),'base64')));
    child.stdin.end(Buffer.from(value).toString('base64'));
  });
}
export class LinkedInSession {
  constructor(path,launcher=chromium){this.path=path;this.launcher=launcher;}
  async state(){try{return JSON.parse((await protect(await readFile(this.path),true)).toString('utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
  async storageState(){const state=await this.state();if(!state)return undefined;const auth=state.cookies.find(c=>c.name==='li_at');if(!auth || (auth.expires>0 && auth.expires<Date.now()/1000))return undefined;return {cookies:state.cookies,origins:[]};}
  async status(){const state=await this.state();const auth=state?.cookies.find(c=>c.name==='li_at');const usable=Boolean(auth && (auth.expires<=0 || auth.expires>Date.now()/1000));return {sessionSaved:usable,savedAt:state?.savedAt||null,loginOpen:Boolean(this.browser?.isConnected()),note:usable?'Session saved locally. LinkedIn may still require reauthentication.':'Connect LinkedIn to save a local session.'};}
  async connect(){
    if(this.browser?.isConnected() && this.page && !this.page.isClosed())return {loginOpen:true,note:'The LinkedIn sign-in window is already open. Finish signing in, then click Save connection.'};
    await this.close();
    try{this.browser=await this.launcher.launch({channel:'msedge',headless:false});}catch{this.browser=await this.launcher.launch({channel:'chrome',headless:false});}
    this.context=await this.browser.newContext({acceptDownloads:false});this.page=await this.context.newPage();
    try{await this.page.goto('https://www.linkedin.com/login',{waitUntil:'domcontentloaded',timeout:30000});}
    catch(error){if(error.name!=='TimeoutError'){await this.close();throw new Error('Could not load LinkedIn sign-in. Check your connection and try again.');}}
    return {loginOpen:true,note:'Sign in directly in the LinkedIn window, then click Save connection.'};
  }
  async save(){
    if(!this.browser?.isConnected() || this.page.isClosed())throw new Error('Open Connect LinkedIn first.');
    const u=new URL(this.page.url());
    if(u.hostname!=='www.linkedin.com' || !/^\/(feed|in|mynetwork)(\/|$)/.test(u.pathname))throw new Error('Finish signing in to LinkedIn and reach your feed before saving.');
    const cookies=(await this.context.cookies()).filter(c=>c.domain==='linkedin.com'||c.domain==='.linkedin.com'||c.domain.endsWith('.linkedin.com'));
    if(!cookies.some(c=>c.name==='li_at'))throw new Error('No signed-in LinkedIn session found. Complete sign-in first.');
    const encrypted=await protect(Buffer.from(JSON.stringify({cookies,savedAt:new Date().toISOString()})));
    await mkdir(dirname(this.path),{recursive:true});await writeFile(this.path,encrypted);await this.close();return this.status();
  }
  async close(){await this.browser?.close();this.browser=null;this.page=null;this.context=null;}
  async disconnect(){await this.close();try{await unlink(this.path);}catch(e){if(e.code!=='ENOENT')throw e;}return {sessionSaved:false,loginOpen:false,note:'Local session removed. This does not revoke sessions on LinkedIn.'};}
}
