// Trigger ordinary, viewport-driven rendering in the profile tab before serializing its DOM.
export async function prepareProfile(expectedUrl,readOnly=false, expandAbout=false) {
  const target=new URL(expectedUrl);
  const samePage=()=>location.origin===target.origin && location.pathname.replace(/\/$/,'')===target.pathname.replace(/\/$/,'');
  if(!samePage())return;
  const main=document.querySelector('main,[role="main"],.profile-container')||document.body;
  const linked=target.hostname==='www.linkedin.com';
  const selector=linked?'[data-testid="lazy-column"],[componentkey^="profileCards"],[componentkey*="_lazy_anchor_"],[componentkey*="profile.card."]':'.scroll-placeholder,.loading-min-height';
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const labels=new Set(['About','Top skills','Skills','Services','Featured','Activity','Experience','Education','Licenses & certifications','Projects','Publications','Honors & awards','Volunteering','Languages']);
  const sections={}, detailLinks={};
  const expanded=new WeakSet();
  function remember(){
    if(!linked)return;
    for(const link of main.querySelectorAll('a[href]')){
      if(link.closest('aside,nav,[role="complementary"]'))continue;
      const url=new URL(link.href), profilePath=target.pathname.replace(/\/$/,'');
      for(const key of ['experience','education','skills']){
        if(url.origin===target.origin && url.pathname.replace(/\/$/,'')===profilePath+'/details/'+key)detailLinks[key]=url.origin+url.pathname;
      }
    }
    const containers='section,[role="region"],[componentkey*="profile.card."]';
    for(const heading of main.querySelectorAll('h2,h3,[role="heading"],p')){
      if(heading.closest('aside,nav,footer,[role="complementary"]'))continue;
      const label=heading.innerText.trim();
      if(!labels.has(label))continue;
      let card=heading.closest(containers);
      if(!card){
        // Some layouts wrap a standalone heading and its body in ordinary divs.
        card=heading.parentElement;
        while(card && card!==main && card.innerText.trim()===label)card=card.parentElement;
        if(!card || card===main || card.querySelector('aside,nav,[role="complementary"]'))continue;
      }
      if(label==='About' && (!readOnly || expandAbout)){
        for(const button of card.querySelectorAll('button,[role="button"]')){
          const action=(button.innerText||button.getAttribute('aria-label')||'').trim();
          if(!expanded.has(button) && !button.closest('a[href]') && /^(?:(?:…|\.{3})\s*)?(?:see more|show more|more)(?: about .+)?$/i.test(action) && button.getClientRects().length){
            expanded.add(button);button.click();
          }
        }
      }
      const lines=card.innerText.split(/\r?\n/).map(line=>line.trim());
      const first=lines.indexOf(label);
      if(first<0 || !lines.slice(first+1).some(Boolean))continue;
      const next=lines.findIndex((line,i)=>i>first && labels.has(line) && line!==label);
      const value=lines.slice(first,next<0?undefined:next).join('\n').trim();
      if(value.length>(sections[label]?.length||0))sections[label]=value;
    }
  }
  const visited=new WeakSet();
  const deadline=performance.now()+ (linked?(expandAbout?6000:45000):15000);
  remember();
  if(readOnly){
    if(expandAbout){await wait(250);remember();}
    const needsExpansion=Boolean(main.querySelector(selector) || sections.About?.match(/(?:see more|show more)\s*$/i));
    return samePage()?{sections,detailLinks,needsExpansion}:{sections:{},detailLinks:{}};
  }
  for(let step=0;step<32 && samePage() && performance.now()<deadline;step++){
    const next=[...main.querySelectorAll(selector)].find(el=>!visited.has(el) && el.getClientRects().length);
    if(!next)break;
    visited.add(next);
    next.scrollIntoView({block:'center',behavior:'instant'});
    await wait(350);
    for(let n=0;n<3 && next.isConnected && !next.innerText.trim() && performance.now()<deadline;n++)await wait(200);
    remember();
  }
  // A profile can lazy-load on viewport movement even without placeholder elements.
  if(linked && !expandAbout){
    let viewport=main;
    while(viewport && (viewport.scrollHeight<=viewport.clientHeight+2 || !/(auto|scroll)/.test(getComputedStyle(viewport).overflowY)))viewport=viewport.parentElement;
    viewport=viewport||document.scrollingElement;
    if(viewport){
      for(let pass=0;pass<3 && samePage() && performance.now()<deadline;pass++){
        viewport.scrollTo({top:0,behavior:'instant'});
        await wait(700);
        for(let top=0;top<viewport.scrollHeight && samePage() && performance.now()<deadline;top+=Math.max(240,Math.floor(viewport.clientHeight*.65))){
          viewport.scrollTo({top,behavior:'instant'});
          await wait(700);
          remember();
        }
        viewport.scrollTo({top:viewport.scrollHeight,behavior:'instant'});
        await wait(700);
        remember();
      }
    }
  }
  if((main.querySelector(selector) || linked) && samePage())await wait(500);
  remember();
  return samePage()?{sections,detailLinks}:{sections:{},detailLinks:{}};
}
