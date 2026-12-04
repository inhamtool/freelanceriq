import { readUpworkState } from './browser-extension/upwork-state.js';
import {readRenderedCards} from './platforms/upwork-rendered.js';
import * as cheerio from 'cheerio';
import {isMissingText} from './public/field-value.js';

export const fields = ['name','title','overview','location','hourlyRate','skills','languages','education','employment','portfolio','certifications','workHistory','totalEarnings','totalHours','totalJobs','jobSuccess','badges','availability','profileImageUrl','profileText','profileSections','timeZone','memberSince','otherExperiences','categories','specializedProfiles','projectCatalog','consultations'];
const requestHeaders = [
  {
    'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept-Language':'en-US,en;q=0.9'
  },
  {
    'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
    'Accept-Language':'en-GB,en;q=0.9'
  },
  {
    'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Accept-Language':'en-US,en;q=0.8'
  }
];
const wait = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
export function explainFetchError(error) {
  const code = error.cause?.code || error.code || error.name;
  let message;
  if (['EACCES','EPERM'].includes(code)) message = 'This server cannot access the internet because its runtime or firewall restricts outbound connections. Run npm start in a normal local terminal, or import saved profile HTML.';
  else if (['TimeoutError','UND_ERR_CONNECT_TIMEOUT','ETIMEDOUT'].includes(code)) message = 'The connection to Upwork timed out. Try again or import saved profile HTML.';
  else if (['ENOTFOUND','EAI_AGAIN'].includes(code)) message = 'The server could not resolve Upwork’s address. Check your internet connection and DNS settings, or import saved profile HTML.';
  else if (['CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','SELF_SIGNED_CERT_IN_CHAIN','DEPTH_ZERO_SELF_SIGNED_CERT'].includes(code)) message = 'The server could not verify Upwork’s HTTPS certificate. Check your system certificate or proxy configuration; certificate verification has not been disabled.';
  else message = 'The server could not connect to Upwork. Check your connection or proxy settings, or import saved profile HTML.';
  return Object.assign(new Error(message,{cause:error}),{code:code || 'NETWORK_ERROR'});
}
export function profileUrl(input) {
  let u;
  try { u = new URL(input); } catch { throw new Error('Enter a valid HTTPS Upwork freelancer profile URL.'); }
  if (u.protocol !== 'https:' || !['www.upwork.com','upwork.com'].includes(u.hostname) || u.username || u.password || u.port || !/^\/freelancers\/(?:~[a-zA-Z0-9]+|[a-zA-Z0-9_-]+)\/?$/.test(u.pathname)) throw new Error('Only https://www.upwork.com/freelancers/… profile URLs are supported.');
  return `https://www.upwork.com${u.pathname.replace(/\/$/,'')}`;
}

export async function fetchProfile(url, fetcher = fetch) {
  let current = profileUrl(url);
  const signal = AbortSignal.timeout(20000);
  for (let redirects = 0; redirects < 4; redirects++) {
    let response;
    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
      const headers = {
        ...requestHeaders[attempt % requestHeaders.length],
        Accept:'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Cache-Control':'no-cache',
        Referer:'https://www.upwork.com/'
      };
      try {
        response = await fetcher(current, {redirect:'manual', signal, headers});
      } catch(error) {
        lastError = error;
        if (attempt === 2) throw explainFetchError(error);
        await wait(250 * 2 ** attempt);
        continue;
      }
      if (![403,408,425,429,500,502,503,504].includes(response.status) || attempt === 2) break;
      await response.body?.cancel();
      await wait(250 * 2 ** attempt);
    }
    if (!response) throw explainFetchError(lastError || new Error('No response from Upwork.'));
    if ([301,302,303,307,308].includes(response.status)) {
      await response.body?.cancel();
      current = profileUrl(new URL(response.headers.get('location'), current).href);
      continue;
    }
    if (!response.ok) { await response.body?.cancel(); throw Object.assign(new Error(response.status === 403 ? 'Upwork blocked this server request (HTTP 403). No profile data was retrieved. Open the profile in your browser and, if you can view it, save it as HTML and import the file below.' : `Upwork returned HTTP ${response.status}. The profile may be private or automated access may be blocked. You can import saved HTML instead.`),{code:`UPSTREAM_${response.status}`}); }
    if (!(response.headers.get('content-type') || '').includes('text/html')) { await response.body?.cancel(); throw new Error('Upwork did not return an HTML profile page.'); }
    const chunks = []; let size = 0;
    try { for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 5 * 1024 * 1024) throw new Error('Profile exceeds the 5 MB response limit.');
      chunks.push(chunk);
    } } catch(error) { if (size > 5 * 1024 * 1024) throw error; throw explainFetchError(error); }
    return Buffer.concat(chunks).toString('utf8');
  }
  throw new Error('Too many redirects.');
}

export function extractProfile(html, url) {
  const $ = cheerio.load(html);
  if (/just a moment|attention required|access denied|verify you are human/i.test($('title').text()) || $('#challenge-form, #cf-challenge-running').length) throw new Error('Upwork returned an access challenge. No profile was extracted. Import a saved profile HTML file instead.');
  const data = Object.fromEntries(fields.map(f => [f,null]));
  const provenance = {}; const payloads = [];
  const canonical = profileUrl(url);
  const sourceState = $('script#__NUXT_DATA__,script[data-nuxt-data]').first().text();
  const projected = $('#vault-upwork-profile').first().text();
  let state;
  try {
    state = sourceState ? readUpworkState(JSON.parse(sourceState),canonical) : projected ? JSON.parse(projected) : null;
  } catch { /* Unsupported structured state: use the other profile sources. */ }
  if(state?.sourceUrl!==canonical || !state.data || !state.provenance)state=null;
  if(state) for(const field of fields) {
    if(Object.hasOwn(state.data,field) && !isMissingText(state.data[field])) {data[field]=state.data[field]; provenance[field]=state.provenance[field];}
  }
  const present = v => v != null && !isMissingText(v) && (!Array.isArray(v) || v.length > 0) && (typeof v !== 'object' || Object.keys(v).length > 0);
  const put = (key,value,source) => {
    if (['name','title','overview','location','hourlyRate','jobSuccess','availability'].includes(key) && typeof value !== 'string') return;
    if (key === 'profileImageUrl' && value && typeof value === 'object') value = Array.isArray(value) ? value[0] : value.url || value.contentUrl || value.src;
    const emptyList=Array.isArray(data[key]) && !data[key].length && Array.isArray(value);
    if ((data[key]===null || emptyList) && !state?.hiddenFields?.includes(key) && present(value)) { data[key] = value; provenance[key] = source; }
  };
  $('script[type="application/ld+json"], script[type="application/json"], script#__NEXT_DATA__').not('#__NUXT_DATA__, [data-nuxt-data], #vault-upwork-profile, #vault-upwork-pages').each((i, el) => {
    try { payloads.push(JSON.parse($(el).text())); } catch { /* Non-JSON scripts are never executed. */ }
  });
  const aliases = {name:['name','fullName'],title:['title','jobTitle','professionalHeadline'],overview:['description','overview','profileOverview','bio'],location:['address','location'],hourlyRate:['hourlyRate','rate'],skills:['skills','skillNames','knowsAbout'],languages:['languages'],education:['education'],employment:['employment','employmentHistory'],portfolio:['portfolio','portfolioItems'],certifications:['certifications'],workHistory:['workHistory'],totalEarnings:['totalEarnings'],totalHours:['totalHours'],totalJobs:['totalJobs'],jobSuccess:['jobSuccess','jobSuccessScore'],badges:['badges'],availability:['availability'],profileImageUrl:['profileImageUrl','profileImage','image','imageUrl','avatar','avatarUrl']};
  const candidates=[];
  function walk(node, path, depth = 0) {
    if (!node || typeof node !== 'object' || depth > 30) return;
    const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
    // Only read fields from identifiable profile objects, not employers or reviews.
    const person = types.includes('Person');
    const profile = /\.(?:profile|freelancer|talentProfile|freelancerProfile|profileData)$/i.test(path) && (node.overview || node.description || node.hourlyRate || node.professionalHeadline || node.jobTitle || node.skills || node.activeStructuredSkills || node.workExperiences);
    if ((person || profile) && (node.name || node.fullName)) candidates.push({node,path});
    for (const [key,value] of Object.entries(node)) walk(value,`${path}.${key}`,depth+1);
  }
  payloads.forEach((p,i) => walk(p,`json[${i}]`));
  const primary=candidates.find(({node})=>node.url && String(node.url).replace(/\/$/,'')===canonical) ||
    candidates.find(({node})=>node.name===(data.name || $('[data-test="identity-name"],h1').first().text().trim())) ||
    (candidates.length===1 && !candidates[0].node.url ? candidates[0]:null);
  if(primary) for(const [key,names] of Object.entries(aliases)) for(const prop of names) put(key,primary.node[prop],primary.path+'.'+prop);
  const selectors = {name:'[data-test="identity-name"], [data-test="profile-name"], h1[itemprop="name"], h1',title:'[data-test="specialization-title"], [data-test="profile-title"], [data-test="title"], [data-test="profile-headline"], [itemprop="jobTitle"]',overview:'[data-test="description"], [data-test="profile-overview"], [data-test="overview"], [data-test="profile-description"], [data-test="profile-about"], [itemprop="description"]',location:'[itemprop="address"], [data-test="location"]',hourlyRate:'[data-test="hourly-rate"], [data-test="rate"]',jobSuccess:'[data-test="job-success-score"], [data-test="job-success"]'};
  for (const [key,selector] of Object.entries(selectors)) put(key,$(selector).first().text().replace(/\s+/g,' ').trim(),`html:${selector}`);
  const clean = value => value.replace(/\s+/g,' ').trim();
  readRenderedCards($, put);
  put('location', ['location-city','location-country'].map(key=>clean($(`[data-test="${key}"]`).first().text())).filter(Boolean).join(', '),'html:location-city,location-country');
  $('.overview-card').each((i,el)=>{
    const value=clean($(el).text());
    if (/\bRate\b/.test(value)) put('hourlyRate',value.match(/(?:US)?\$[\d,.]+\s*\/\s*hr\b/)?.[0],'html:.overview-card');
  });
  put('badges',[...new Set($('.air3-badge-tagline').map((i,e)=>clean($(e).text())).get().filter(Boolean))],'html:.air3-badge-tagline');
  const portfolio = $('.portfolio-v2-shelf-thumbnail').map((i,el)=>{
    const title=clean($(el).find('.mt-3x .no-underline').first().text());
    if(!title) return null;
    const skills=[...new Set($(el).find('.skill-name').map((j,e)=>clean($(e).text())).get().filter(Boolean))];
    return {title,skills};
  }).get();
  put('portfolio',portfolio,'html:.portfolio-v2-shelf-thumbnail');
  const skills = $('[data-test="skill"], .air3-token').filter((i,e)=>!$(e).closest('.portfolio-v2-shelf-thumbnail, [data-test="popper"]').length).map((i,e)=>$(e).text().trim()).get().filter(v=>v && !/^\+\d+$/.test(v));
  put('skills',[...new Set(skills)],'html:skill tokens');
  const image = $('meta[property="og:image"], meta[name="twitter:image"]').first().attr('content')
    || $('img[data-test*="profile"], img[alt*="profile" i], img[alt*="avatar" i]').first().attr('src');
  put('profileImageUrl',image,'html:profile image metadata');
  const visibleRoot = ($('main').length ? $('main').first() : $('body')).clone();
  visibleRoot.find('script,style,noscript,template,svg,header,footer,nav,[role="tooltip"],[data-test="popper"],[hidden]').remove();
  visibleRoot.find('br').replaceWith(' ');
  visibleRoot.find('div,p,h1,h2,h3,h4,li,section').append(' ');
  put('profileText',clean(visibleRoot.text()),'html:profile text');
  const profileSections = {};
  const labels={'languages':'languages','education':'education','employment history':'employment','work history':'workHistory','portfolio':'portfolio','certifications':'certifications','other experiences':'otherExperiences'};
  visibleRoot.find('h2,h3,h4').each((i,el)=>{
    const heading=clean($(el).text()), key=labels[heading.toLowerCase().replace(/\s*\(\d+\)$/,'')];
    if(!key)return;
    const siblings=$(el).nextUntil('h1,h2,h3,h4');
    const content=clean(siblings.map((_,e)=>$(e).text()).get().join(' '));
    if(content){profileSections[heading]=content;put(key,content,'html:siblings of '+heading);}
  });
  put('profileSections',profileSections,'html:profile section headings');
  if (!data.name || !['title','overview','hourlyRate','skills'].some(k=>present(data[k]))) throw new Error('No recognizable freelancer profile found. The page may be private, incomplete, or use an unsupported layout.');
  const warnings=['Only data present in this HTML is available. Work history, portfolio, and other sections may be paginated or loaded separately. No completeness guarantee.'];
  if($('.loading-min-height,[data-test="loader-live-region"]').length)warnings.push('A section still showed a loading indicator when the page was captured.');
  const portfolioHeading=$('h2,h3').map((i,e)=>clean($(e).text())).get().find(t=>/^Portfolio\s*\(\d+\)/.test(t));
  const declared=Number(portfolioHeading?.match(/\((\d+)\)/)?.[1]);
  const sectionCounts=state?.sectionCounts || {};
  const renderedPages={};
  try {
    const extra=JSON.parse($('#vault-upwork-pages').text());
    for(const key of ['portfolio','workHistory']){
      if(Array.isArray(extra.pages?.[key]))renderedPages[key]=extra.pages[key].filter(p=>typeof p==='string').slice(0,12);
      if(typeof extra.limits?.[key]==='string')warnings.push(key+': '+extra.limits[key]);
    }
    if(Array.isArray(extra.portfolioItems) && !state?.hiddenFields?.includes('portfolio') && (data.portfolio===null || Array.isArray(data.portfolio))){
      const items=[...(data.portfolio||[])], seen=new Set(items.map(item=>item?.title));
      for(const item of extra.portfolioItems){
        if(typeof item?.title!=='string' || !item.title.trim() || seen.has(item.title))continue;
        items.push({title:item.title,skills:Array.isArray(item.skills)?item.skills.filter(s=>typeof s==='string' && s.trim()):[]});
        seen.add(item.title);
      }
      if(items.length>(data.portfolio?.length||0)){
        data.portfolio=items;provenance.portfolio=[provenance.portfolio,'html:paginated portfolio cards'].filter(Boolean).join(' + ');
        if(sectionCounts.portfolio)sectionCounts.portfolio={...sectionCounts.portfolio,loaded:items.length};
      }
    }
  } catch { /* Static page imports may contain no additional rendered pages. */ }
  if(declared && Array.isArray(data.portfolio) && data.portfolio.length<declared) warnings.push(`The page lists ${declared} portfolio items, but only ${data.portfolio.length} are present in this snapshot.`);
  for(const [section,{loaded,reported}] of Object.entries(sectionCounts)){
    if(loaded<reported)warnings.push(`${section}: captured ${loaded} of ${reported} reported records.`);
  }
  return {renderedPages,sectionCounts,sourceUrl:canonical,extractedAt:new Date().toISOString(),status:'partial',data,provenance,missingFields:fields.filter(f=>data[f]===null),warnings,rawStructuredData:payloads};
}
