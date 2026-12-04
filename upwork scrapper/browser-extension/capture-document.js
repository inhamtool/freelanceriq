// Runs inside the requested profile tab, after navigation has committed.
export function captureDocument(expectedUrl, allowPartial) {
  const here = new URL(location.href);
  const target = new URL(expectedUrl);
  const isLinkedIn = target.hostname.endsWith('.linkedin.com');
  if (here.href === 'about:blank' || (!isLinkedIn && document.readyState === 'loading')) return {ready:false};
  if (isLinkedIn && (/^\/(?:authwall|login|checkpoint|uas|signup|challenge)(?:\/|$)/.test(here.pathname)
    || /^(?:LinkedIn Login|Sign In \| LinkedIn|Security Verification)/i.test(document.title)
    || [...document.querySelectorAll('input[type="password"], #captcha-internal, form[action*="checkpoint"]')].some(el=>el.getClientRects().length && getComputedStyle(el).visibility!=='hidden'))) {
    return {error:'LinkedIn is asking for sign-in or verification. Open the profile in the paired browser and complete the prompt there.'};
  }
  if (here.origin !== target.origin || decodeURI(here.pathname).replace(/\/$/,'') !== decodeURI(target.pathname).replace(/\/$/,'')) {
    return {error:'The tab redirected away from the requested profile. Open the profile in the paired browser and use its final profile link.'};
  }
  const root = document.querySelector('main, [role="main"]') || document.body;
  if (!root) return {ready:false};
  const head = document.createElement('head');
  head.append(document.createElement('title'));
  head.firstChild.textContent = document.title;
  let personFound = false;
  if (isLinkedIn) {
    // Keep only profile schema for the requested person, never application state or other people.
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      let json;
      try { json=JSON.parse(script.textContent); } catch { continue; }
      const roots=Array.isArray(json)?json:[json];
      const nodes=roots.flatMap(o=>[o,...(Array.isArray(o?.['@graph'])?o['@graph']:[]),o?.mainEntity]);
      const person=nodes.find(o=>[o?.['@type']].flat().includes('Person') && [o.url,o['@id']].some(value=>{
        if(typeof value!=='string')return false;
        try{const u=new URL(value,here);return u.origin===here.origin && u.pathname.replace(/\/$/,'')===here.pathname.replace(/\/$/,'');}catch{return false;}
      }));
      if (!person?.name) continue;
      const safe = Object.fromEntries(['@type','name','jobTitle','description','address','knowsAbout'].filter(k=>person[k]!=null).map(k=>[k,person[k]]));
      safe.url=target.href;
      const element=document.createElement('script');element.type='application/ld+json';element.textContent=JSON.stringify(safe).replaceAll('<','\\u003c');head.append(element);personFound=true;break;
    }
  }
  const compact = s => s.replace(/\s+/g,' ').trim();
  const profileTitle = value => compact(value).replace(/^\(\d+\)\s*/,'').match(/^(.+?)\s*(?:\||–| - )\s*LinkedIn\s*$/i)?.[1];
  const titleName = profileTitle(document.title);
  const intro = isLinkedIn && root.querySelector('[componentkey$="topcard" i], .pv-top-card, .top-card-layout');
  const headings = 'h1,h2,[role="heading"],p';
  const matchesName = value => value && [...root.querySelectorAll(headings)].find(
    el => !el.closest('nav,aside,footer,[role="complementary"]') && compact(el.textContent) === value
  );
  const nameMatch = isLinkedIn && matchesName(titleName);
  const metadataName = isLinkedIn && document.querySelector('meta[property="og:title"]')?.content;
  const domName = !nameMatch && isLinkedIn && (
    matchesName(metadataName && (profileTitle(metadataName) || compact(metadataName))) ||
    intro?.querySelector?.('h1,[role="heading"][aria-level="1"],[itemprop="name"]')
  );
  if (!personFound && domName) {
    const text = compact(domName.textContent);
    if (text && /\p{L}/u.test(text) && !/^(?:linkedin|profile|page not found|something went wrong|sign in|join linkedin)$/i.test(text)) {
      const headline = intro?.querySelector?.('[itemprop="jobTitle"],.text-body-medium,.top-card-layout__headline');
      const schema = {'@type':'Person',name:text,url:target.href};
      if (headline && headline !== domName) schema.jobTitle = compact(headline.textContent);
      const element = document.createElement('script');
      element.type = 'application/ld+json';
      element.textContent = JSON.stringify(schema).replaceAll('<','\\u003c');
      head.append(element);
      personFound = true;
    }
  }
  const name=root.querySelector(isLinkedIn?'h1.text-heading-xlarge,.top-card-layout__title,.top-card-layout h1':'[data-test="identity-name"],h1');
  if (!personFound && !nameMatch && !name?.textContent.trim()) return {ready:false,reason:isLinkedIn?'profile_header_missing':undefined};
  if (isLinkedIn && !personFound && !allowPartial && !root.querySelector('.top-card-layout__headline,.text-body-medium,[itemprop="jobTitle"],li,[role="listitem"]') && !nameMatch?.nextElementSibling?.matches('p')) return {ready:false};
  const loadingSelector='[aria-busy="true"],[role="progressbar"],.artdeco-loader,.loading-min-height';
  const busy = root.matches(loadingSelector)?root:root.querySelector(loadingSelector);
  if (busy && !allowPartial) {
    busy.scrollIntoView({block:'nearest'});
    return {ready:false};
  }
  const clone=root.cloneNode(true);
  clone.querySelectorAll('script,style,input,textarea,iframe,form,nav,footer').forEach(e=>e.remove());
  if(isLinkedIn)clone.querySelectorAll('aside,[role="complementary"]').forEach(e=>e.remove());
  return {ready:true,url:here.href,html:'<!doctype html><html>'+head.outerHTML+'<body>'+clone.outerHTML+'</body></html>'};
}
