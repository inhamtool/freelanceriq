import { chromium } from 'playwright-core';
import { profileUrl, extractProfile } from './extractor.js';
import {collectUpworkPages} from './browser-extension/upwork-pages.js';

// A separate, temporary browser session. Never attaches to the user's regular profile.
export class ProfileBrowser {
  constructor(launcher = chromium, adapter = {profileUrl,extractProfile,label:'Upwork',readySelector:'[data-test="identity-name"], h1[itemprop="name"], [data-test="profile-overview"]'}) { this.launcher = launcher; this.adapter=adapter; }
  async open(url) {
    const sourceUrl = this.adapter.profileUrl(url);
    this.ready = false;
    if (!this.browser?.isConnected()) {
      try { this.browser = await this.launcher.launch({channel:'msedge',headless:true}); }
      catch { this.browser = await this.launcher.launch({channel:'chrome',headless:true}); }
      const options = {acceptDownloads:false};
      if(this.sessionState)options.storageState=this.sessionState;
      // Some public pages reject the HeadlessChrome user-agent before serving HTML.
      // Use the installed browser's standard UA; no cookies or user session are reused.
      if(this.browser.newPage) {
        const probe=await this.browser.newPage();
        try { options.userAgent=(await probe.evaluate(()=>navigator.userAgent)).replace('HeadlessChrome/','Chrome/'); }
        finally { await probe.close(); }
      }
      this.context = await this.browser.newContext(options);
    }
    if (!this.page || this.page.isClosed()) this.page = await this.context.newPage();
    this.sourceUrl = sourceUrl;
    try { await this.page.goto(sourceUrl,{waitUntil:'domcontentloaded',timeout:25000}); }
    catch(error) { if (error.name !== 'TimeoutError') throw new Error(`The background renderer could not open ${this.adapter.label}. Check your internet connection and try again.`); }
    if(this.adapter.id==='linkedin' && /^\/(authwall|login|checkpoint|uas|signup)(\/|$)/.test(new URL(this.page.url()).pathname)) {
      throw Object.assign(new Error('LinkedIn redirected this profile to its sign-in/access gate. Public background extraction is unavailable for this request.'),{code:'LINKEDIN_ACCESS_REQUIRED'});
    }
    if(this.page.waitForSelector) {
      try { await this.page.waitForSelector(this.adapter.readySelector,{timeout:12000}); } catch { /* Capture will report an unavailable or blocked page. */ }
    }
    try { this.adapter.extractProfile(await this.page.content(),sourceUrl); this.ready=true; } catch { this.ready=false; }
    return this.status();
  }
  status() { return {open:Boolean(this.browser?.isConnected() && this.page && !this.page.isClosed()),sourceUrl:this.sourceUrl || null,ready:Boolean(this.ready)}; }
  async capture() {
    if (!this.status().open) throw new Error('Open the profile browser first.');
    let actual;
    try { actual = this.adapter.profileUrl(this.page.url()); } catch { throw new Error(`The browser is not on a freelancer profile or supported personal profile. ${this.adapter.label} may require sign-in or an access check.`); }
    if(actual !== this.sourceUrl) throw new Error('The browser is on a different profile. Open the intended profile again before importing.');
    let html = await this.page.content();
    if(this.adapter.id==='upwork'){
      const sections=await this.page.evaluate(collectUpworkPages);
      if(Object.keys(sections.pages).length){
        const json=JSON.stringify(sections).replaceAll('<','\\u003c');
        html=html.replace('</head>',()=>'<script id="vault-upwork-pages" type="application/json">'+json+'</script></head>');
      }
    }
    if(Buffer.byteLength(html)>5*1024*1024) throw new Error('The rendered page exceeds the 5 MB import limit.');
    return {sourceUrl:this.sourceUrl,html};
  }
  async close() { await this.browser?.close(); this.browser=null; this.page=null; this.sourceUrl=null; }
}
