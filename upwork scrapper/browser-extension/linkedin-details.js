// Read the ordinary section page linked from the profile. Never use another person's page.
export function readLinkedInDetail(expected,field){
  const here=new URL(location.href),target=new URL(expected);
  if(here.origin!==target.origin || here.pathname.replace(/\/$/,'')!==target.pathname.replace(/\/$/,''))return null;
  const main=document.querySelector('main,[role="main"]');
  if(!main || main.querySelector('input[type="password"],#captcha-internal'))return null;
  const label=field[0].toUpperCase()+field.slice(1);
  const heading=[...main.querySelectorAll('h1,h2,h3,[role="heading"],p')].find(el=>!el.closest('aside,nav,[role="complementary"]') && el.innerText.trim().toLowerCase()===label.toLowerCase());
  const rows='li,[role="listitem"],[data-view-name="profile-component-entity"],[componentkey^="entity-collection-item"]';
  const region=heading?.closest('section,[componentkey*="profile.card."]');
  const scope=region?.querySelector(rows)?region:main;
  const entries=[];
  for(const row of scope.querySelectorAll(rows)){
    if(row.closest('aside,nav,[role="complementary"]') || row.parentElement?.closest(rows) || !row.getClientRects().length)continue;
    const lines=row.innerText.split(/\r?\n/).map(line=>line.trim()).filter(line=>line && line!==label && !/^(?:endorse|show all|see more|more|\d+[+]? endorsements?)$/i.test(line));
    if(!lines.length)continue;
    const value=field==='skills'?lines[0]:lines.join('\n');
    if(!entries.includes(value))entries.push(value);
  }
  if(field==='skills' && heading){
    for(const node of scope.querySelectorAll('[data-field="skill_card_skill_topic"],[data-view-name="profile-skill"],a[href*="/skill-assessments/"]')){
      if(node.closest('aside,nav,footer,[role="complementary"]') || !node.getClientRects().length)continue;
      const name=node.innerText.trim().split(/\r?\n/)[0];
      if(name && name.length<=100 && !entries.includes(name))entries.push(name);
    }
  }
  return entries.length?entries:null;
}

export async function collectLinkedInDetails(tabId,profileUrl,links,{fields=['skills','experience','education'],scroll=true,foreground=scroll,timeout=12000}={}){
  const profile=new URL(profileUrl), paths={};
  for(const field of fields){
    const path=profile.pathname.replace(/\/$/,'')+'/details/'+field+'/';
    paths[field]=profile.origin+path;
    if(!links?.[field])continue;
    const u=new URL(links[field]);
    if(u.origin===profile.origin && u.pathname.replace(/\/$/,'')===path.replace(/\/$/,''))paths[field]=u.href;
  }
  const sections={},diagnostics={};
  for(const [field,url] of Object.entries(paths)){
    let found=false;
    try{
      await chrome.tabs.update(tabId,{url,active:foreground});
      const deadline=Date.now()+timeout;
      const entries=new Set();
      let stable=0;
      diagnostics[field]='timed_out';
      while(Date.now()<deadline){
        await new Promise(resolve=>setTimeout(resolve,350));
        const tab=await chrome.tabs.get(tabId);
        if(tab.pendingUrl || !tab.url || tab.url==='about:blank')continue;
        const here=new URL(tab.url),expected=new URL(url);
        if(here.origin!==expected.origin || here.pathname.replace(/\/$/,'')!==expected.pathname.replace(/\/$/,'')){diagnostics[field]='redirected';break;}
        const [{result}]=await chrome.scripting.executeScript({target:{tabId},func:readLinkedInDetail,args:[url,field]});
        const previous=entries.size;
        for(const entry of result||[])entries.add(entry);
        if(entries.size){
          found=true;
          sections[field]=[...entries];
          if(!scroll){
            stable=entries.size===previous?stable+1:0;
            if(stable>=2){diagnostics[field]='loaded';break;}
            continue;
          }
          const [{result:atEnd}]=await chrome.scripting.executeScript({target:{tabId},func:scrollLinkedInDetail,args:[url]});
          stable=entries.size===previous && atEnd?stable+1:0;
          if(stable>=3){diagnostics[field]='loaded';break;}
        }
      }
      if(found && diagnostics[field]==='timed_out')diagnostics[field]='partial';
    }catch{diagnostics[field]=found?'partial':'unavailable';}
  }
  return {sections,diagnostics};
}

function scrollLinkedInDetail(expected){
  if(location.href.split('?')[0]!==expected.split('?')[0])return false;
  const main=document.querySelector('main,[role="main"]');
  if(!main)return false;
  // Scroll both the document and a nested content viewport when the layout uses one.
  let viewport=main;
  while(viewport && (viewport.scrollHeight<=viewport.clientHeight+2 || !/(auto|scroll)/.test(getComputedStyle(viewport).overflowY)))viewport=viewport.parentElement;
  viewport=viewport||document.scrollingElement;
  if(!viewport)return true;
  const end=viewport.scrollTop+viewport.clientHeight>=viewport.scrollHeight-2;
  viewport.scrollBy({top:Math.max(400,viewport.clientHeight*.8),behavior:'instant'});
  return end;
}
