import * as cheerio from 'cheerio';
import {isMissingText} from '../public/field-value.js';
import {linkedSectionLabels,linkedSectionValue} from './visible-sections.js';

export function profileUrl(input) {
  let u; try {u=new URL(input);} catch {throw new Error('Enter a valid LinkedIn profile URL.');}
  if(u.protocol!=='https:' || !['linkedin.com','www.linkedin.com'].includes(u.hostname) || u.username || u.password || u.port || !/^\/in\/[\p{L}\p{N}_%-]+\/?$/u.test(u.pathname)) throw new Error('Use an HTTPS LinkedIn personal profile URL: https://www.linkedin.com/in/your-name/');
  let slug; try {slug=decodeURIComponent(u.pathname.split('/')[2]);} catch {throw new Error('Invalid LinkedIn profile URL encoding.');}
  if(!/^[\p{L}\p{N}_-]+$/u.test(slug)) throw new Error('Invalid LinkedIn profile identifier.');
  return `https://www.linkedin.com/in/${encodeURIComponent(slug)}/`;
}

export async function fetchProfile(url,fetcher=fetch) {
  let current=profileUrl(url);const signal=AbortSignal.timeout(20000);
  for(let i=0;i<4;i++) {
    const response=await fetcher(current,{redirect:'manual',signal,headers:{Accept:'text/html','User-Agent':'ProfileVault/1.0 (public profile reader)'}});
    if([301,302,303,307,308].includes(response.status)) {
      await response.body?.cancel();const location=response.headers.get('location');
      if(!location) throw new Error('LinkedIn returned a redirect without a destination.');
      try{current=profileUrl(new URL(location,current).href);}catch{throw new Error('LinkedIn redirected to a sign-in page or an unsupported destination.');}continue;
    }
    if(!response.ok) {await response.body?.cancel();throw Object.assign(new Error(`LinkedIn denied the public request (HTTP ${response.status}).`),{code:`UPSTREAM_${response.status}`});}
    if(!(response.headers.get('content-type')||'').includes('text/html')) {await response.body?.cancel();throw new Error('LinkedIn did not return HTML.');}
    const chunks=[];let size=0;
    for await(const chunk of response.body) {size+=chunk.length;if(size>5*1024*1024)throw new Error('LinkedIn response exceeds 5 MB.');chunks.push(chunk);}
    return Buffer.concat(chunks).toString('utf8');
  }
  throw new Error('Too many LinkedIn redirects.');
}

export const fields=['name','headline','about','profileImageUrl','location','affiliations','openToWork','experience','education','skills','services','featured','activity','certifications','languages','projects','publications','honors','volunteering','followers','connections'];
function portraitUrl($,scope){
  const image=scope.find('[aria-label="Profile photo" i] img, img[alt="Profile photo" i], img.pv-top-card-profile-picture__image, img.top-card-layout__entity-image').first();
  if(!image.length)return null;
  const media=value=>{try{const u=new URL(value);return u.protocol==='https:' && (u.hostname==='licdn.com'||u.hostname.endsWith('.licdn.com'))?u.href:null;}catch{return null;}};
  const sizes=(image.attr('srcset')||'').split(',').map(entry=>entry.trim().match(/^(\S+)\s+(\d+)w$/)).filter(Boolean)
    .map(([,src,width])=>({url:media(src),width:Number(width)})).filter(item=>item.url).sort((a,b)=>b.width-a.width);
  return sizes[0]?.url||media(image.attr('src'))||media(image.attr('data-delayed-url'));
}
export function extractProfile(html,url) {
  const sourceUrl=profileUrl(url);const $=cheerio.load(html);
  if(/security verification|authwall|sign in.*linkedin|linkedin.*login|just a moment|attention required|access denied/i.test($('title').text()) || $('#challenge-form, form[action*="checkpoint"], #captcha-internal').length) throw Object.assign(new Error('LinkedIn requires sign-in or an access check. No public profile was available to extract.'),{code:'LINKEDIN_ACCESS_REQUIRED'});
  const data=Object.fromEntries(fields.map(f=>[f,null]));const provenance={};const rawStructuredData=[];
  const clean=s=>s.replace(/\s+/g,' ').trim();
  const put=(key,value,source)=>{
    if(key==='skills'){
      const entries=[value].flat().map(v=>typeof v==='string'?v:v?.['@type']==='DefinedTerm'?v.name:null).filter(v=>typeof v==='string' && !isMissingText(v));
      const [,names]=linkedSectionValue('Skills',entries);
      const existing=data.skills||[], seen=new Set(existing.map(s=>s.toLowerCase()));
      const added=names.filter(name=>{const key=name.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});
      if(added.length){data.skills=[...existing,...added];provenance.skills=[provenance.skills,source].filter(Boolean).join(' + ');}
      return;
    }
    if(key==='about'){
      if(typeof value!=='string')return;
      const normalize=s=>s.replace(/(?:…|\.{3})\s*(?:(?:see )?more)?\s*$/i,'').replace(/\s+/g,' ').trim();
      if(typeof data.about==='string'){
        const before=normalize(data.about), after=normalize(value);
        if((after.length>before.length && after.startsWith(before)) || (after===before && value.split('\n').length>data.about.split('\n').length)){
          data.about=value;provenance.about=source;return;
        }
      }
    }
    if(data[key]===null && value!=null && !isMissingText(value) && (!Array.isArray(value)||value.length)) {data[key]=value;provenance[key]=source;}
  };
  const people=[];
  function walk(node,path,depth=0){
    if(!node || typeof node!=='object' || depth>30)return;
    if([node['@type']].flat().includes('Person'))people.push({node,path});
    for(const [k,v] of Object.entries(node))walk(v,`${path}.${k}`,depth+1);
  }
  $('script[type="application/ld+json"]').each((i,e)=>{try{const value=JSON.parse($(e).text());rawStructuredData.push(value);walk(value,`json[${i}]`);}catch{}});
  const sameProfile=value=>{try{return profileUrl(value)===sourceUrl;}catch{return false;}};
  const match=people.find(({node})=>sameProfile(node.url)||sameProfile(node['@id'])) || (people.length===1 && !people[0].node.url && !people[0].node['@id'] ? people[0]:null);
  if(match) {
    const {node,path}=match;
    for(const [field,prop] of Object.entries({name:'name',headline:'jobTitle',about:'description',location:'address',skills:'knowsAbout'}))put(field,node[prop],`${path}.${prop}`);
    // A school or employer name alone is not a complete education or experience history.
  }
  const selectors={name:'.top-card-layout__title, .top-card-layout h1, h1.text-heading-xlarge',headline:'.top-card-layout__headline, .top-card-layout__entity-info .text-body-medium',location:'.top-card__subline-item',about:'.summary .core-section-container__content, section[data-section="summary"] .core-section-container__content'};
  for(const [field,selector] of Object.entries(selectors))put(field,clean($(selector).first().text()),`html:${selector}`);
  const main=$('main, [role="main"]').first();
  const titleName=clean($('title').text()).replace(/^\(\d+\)\s*/,'').match(/^(.+?)\s*(?:\||–| - )\s*LinkedIn\s*$/i)?.[1];
  const nameNode=main.find('h1,h2,[role="heading"],p').filter((_,el)=>!$(el).closest('aside,nav').length && clean($(el).text())===(data.name||titleName)).first();
  if(nameNode.length)put('name',clean(nameNode.text()),'html:profile name matches document title');
  const nameElement=nameNode.length?nameNode:$('.top-card-layout__title,h1.text-heading-xlarge').first();
  const card=nameElement.closest('section,.top-card,.top-card-layout');
  const intro=card.length?card:nameElement.parent().parent();
  const topCard=nameElement.closest('[componentkey$="Topcard"]');
  put('profileImageUrl',portraitUrl($,topCard.length?topCard:(card.length?card:intro)),'html:top card profile photo');
  if(topCard.length){
    const info=topCard.find('a[href*="/overlay/contact-info"]').first().closest('p');
    const location=info.prevAll('p').filter((_,p)=>/[\p{L}]/u.test($(p).text())).first();
    put('location',clean(location.text()),'html:top card contact row');
    const block=location.parent().parent();
    const nameBranch=block.children().filter((_,el)=>el===nameElement[0] || $(el).find(nameElement).length).first();
    const paragraphs=nameBranch.nextAll('p');
    put('headline',clean(paragraphs.first().text()),'html:top card headline');
    if(paragraphs.length>1)put('affiliations',clean(paragraphs.eq(1).text()).split(/\s+·\s+/).filter(Boolean),'html:top card affiliations');
    const open=topCard.find('p').filter((_,el)=>/^Open to work\b/i.test(clean($(el).text()))).first();
    if(open.length){const details=open.closest('a').find('p').map((_,p)=>clean($(p).text())).get().filter(t=>t && !/^show details$/i.test(t));put('openToWork',details.join('\n'),'html:top card availability');}
  }
  put('headline',clean(intro.find('.text-body-medium,[itemprop="jobTitle"]').first().text()),'html:profile intro headline');
  if(nameNode.length) {
    const adjacent=nameNode.next('p');
    const line=clean(adjacent.text());
    if(line && !/followers|connections|contact info|degree connection|^[•·]/i.test(line))put('headline',line,'html:paragraph after profile name');
  }
  put('location',clean(intro.find('.text-body-small.inline').first().text()),'html:profile intro location');
  const sectionText=element=>{const copy=$(element).clone();copy.find('.visually-hidden, button, [hidden]').remove();copy.find('br').replaceWith(' ');copy.find('p,div,li').append(' ');return clean(copy.text());};
  function sectionFor(id,labels) {
    const anchored=$('#'+id).filter((_,el)=>!$(el).closest('aside,nav,[role="complementary"]').length).closest('section');
    if(anchored.length)return anchored;
    const semantic=main.find('section').filter((_,el)=>{
      if($(el).closest('aside,nav,[role="complementary"]').length)return false;
      const heading=$(el).find('h2,h3,[role="heading"]').filter((_,h)=>$(h).closest('section')[0]===el).first();
      return labels.includes(clean($(el).attr('aria-label')||'').toLowerCase()) || labels.includes(sectionText(heading).toLowerCase());
    }).first();
    if(semantic.length)return semantic;
    const components=main.find('[componentkey*="profile.card."]').filter((_,el)=>!$(el).closest('aside,nav').length);
    const component=components.filter((_,el)=>{
      const heading=$(el).find('h2,h3,[role="heading"],p').first();
      return labels.includes(clean(heading.text()).toLowerCase());
    }).first();
    if(component.length)return component;

    // LinkedIn's signed-in profile markup sometimes renders cards as plain divs
    // without a section, componentkey, or heading role. Find the exact label and
    // use the smallest non-navigation ancestor that contains meaningful content.
    const labelNode=main.find('*').filter((_,el)=>{
      if($(el).children().length || $(el).closest('aside,nav,[role="complementary"]').length)return false;
      return labels.includes(clean($(el).text()).toLowerCase());
    }).first();
    if(labelNode.length){
      let card=labelNode.parent();
      while(card.length && card[0]!==main[0] && clean(card.text()).length<=clean(labelNode.text()).length)card=card.parent();
      if(card.length && card[0]!==main[0] && !card.closest('aside,nav,[role="complementary"]').length)return card;
    }
    return $();
  }
  const about=sectionFor('about',['about']);
  const activity=sectionFor('activity',['activity']);
  const followers=activity.find('p').map((_,el)=>clean($(el).text())).get().find(s=>/^[\d,.]+\+? followers$/i.test(s));
  if(followers)put('followers',followers.split(' ')[0],'html:Activity follower count');
  const posts=[];
  for(const el of activity.find('[componentkey^="update-card-focus"]')){
    const card=$(el),paragraphs=card.find('p');
    const author=paragraphs.first();
    if(clean(author.text())!==data.name || !sameProfile(author.closest('a').attr('href')))continue;
    const time=paragraphs.toArray().findIndex(p=>/^\d+(?:h|d|w|mo|y|m)$/i.test(clean($(p).text())));
    if(time<0 || time+1>=paragraphs.length)continue;
    const body=paragraphs.eq(time+1).clone();
    body.find('button,.visually-hidden,[hidden]').remove();body.find('br').replaceWith('\n');
    const postText=body.text().trim().replace(/(?:…|\.\.\.)\s*more$/i,'').trim();
    if(postText)posts.push({posted:clean(paragraphs.eq(time).text()),text:postText});
  }
  put('activity',posts,'html:Activity posts linked to the profile author');
  const aboutBody=about.find('.inline-show-more-text').first();
  if(aboutBody.length)put('about',sectionText(aboutBody),'html:profile About section');
  if(!data.about){
    const aboutHeading=main.find('h2,h3,[role="heading"],p').filter((_,el)=>{
      if($(el).closest('aside,nav,[role="complementary"]').length)return false;
      return clean($(el).text()).toLowerCase()=== 'about';
    }).first();
    if(aboutHeading.length){
      const aboutCard=aboutHeading.closest('section,[componentkey*="profile.card."], [data-view-name]');
      if(aboutCard.length){
        const aboutCopy=aboutCard.clone();
        aboutCopy.find('h2,h3,[role="heading"]').filter((_,el)=>clean($(el).text()).toLowerCase()==='about').remove();
        put('about',sectionText(aboutCopy),'html:profile About card');
      }
    }
  }
  const sections={experience:'.experience',education:'.education',certifications:'.certifications',languages:'.languages',projects:'.projects',publications:'.publications',honors:'.awards',volunteering:'.volunteering'};
  for(const [field,selector] of Object.entries(sections)) {
    const rows=$(selector).find('.profile-section-card, .experience-item, .education-item').map((i,e)=>{
      const row=$(e);const title=clean(row.find('.profile-section-card__title').first().text());
      if(!title)return null;
      const detail={title};
      for(const [key,sel] of Object.entries({subtitle:'.profile-section-card__subtitle',dates:'.date-range',description:'.show-more-less-text__text--less, .show-more-less-text__text--more',location:'.experience-item__location'})) {const value=clean(row.find(sel).first().text());if(value)detail[key]=value;}
      return detail;
    }).get();put(field,rows,`html:${selector}`);
    const id={certifications:'licenses_and_certifications',honors:'honors_and_awards',volunteering:'volunteering_experience'}[field]||field;
    const section=sectionFor(id,[field,id.replaceAll('_',' ').replace(' and ',' & '),id.replaceAll('_',' ')]);
    const entrySelector='li,[role="listitem"],[componentkey^="entity-collection-item"]';
    const entries=section.find(entrySelector).filter((i,e)=>!$(e).parentsUntil(section,entrySelector).length).map((i,e)=>({text:sectionText(e)})).get().filter(e=>e.text);
    put(field,entries,`html:signed-in section ${id}`);
  }
  for(const label of ['Education','Skills']){
    if((label==='Education' && data.education) || (label==='Skills' && data.skills))continue;
    const heading=main.find('h2,h3,[role="heading"],p').filter((_,el)=>{
      if($(el).closest('aside,nav,[role="complementary"]').length)return false;
      return clean($(el).text()).toLowerCase()===label.toLowerCase();
    }).first();
    if(!heading.length)continue;
    const card=heading.closest('section,[componentkey*="profile.card."],[data-view-name]');
    if(!card.length)continue;
    const lines=card.find('li,p,[role="listitem"]').map((_,el)=>{
      if($(el).closest('button,[hidden],nav,aside').length)return null;
      return sectionText(el);
    }).get().filter(Boolean).filter(line=>line && line.toLowerCase()!==label.toLowerCase()).map(line=>{
      if(label==='Skills'){
        return line
          .replace(/\s+\d+\+?\s+endorsements?.*$/i,'')
          .replace(/Endorse$/i,'')
          .trim();
      }
      return line;
    }).filter(Boolean);
    const [key,value]=linkedSectionValue(label,[...new Set(lines)],data.name,true);
    if(key)put(key,value,`html:profile ${label} card`);
  }
  put('skills',[...new Set($('.skills .skill-name, .skills .profile-section-card__title').map((i,e)=>clean($(e).text())).get().filter(Boolean))],'html:.skills');
  const skillSection=sectionFor('skills',['skills']);
  const rows='li,[role="listitem"],[componentkey^="entity-collection-item"]';
  const skillRows=skillSection.find(rows).filter((_,e)=>!$(e).parentsUntil(skillSection,rows).length);
  const skillNames=skillRows.map((_,e)=>{
    const row=$(e);
    const name=row.find('.skill-name,.t-bold,[data-field="skill-name"],[role="heading"],p,span[aria-hidden="true"]').first();
    return sectionText(name.length?name:row);
  }).get();
  put('skills',skillNames,'html:profile Skills list');
  let rendered={};
  try{rendered=JSON.parse($('#vault-linkedin-sections').text())||{};}catch{/* Static captures use the DOM below. */}
  for(const label of linkedSectionLabels){
    const section=sectionFor(label.toLowerCase().replaceAll(' ','_'),[label.toLowerCase()]);
    const captured=typeof rendered[label]==='string'?rendered[label].split(/\r?\n/).map(s=>s.trim()):[];
    let rowSelector='p,li,[role="listitem"]';
    if(!section.find(rowSelector).length && ['Skills','Top skills'].includes(label))rowSelector='span';
    let lines=captured[0]===label ? captured.slice(1) : section.find(rowSelector).filter((_,el)=>!$(el).find(rowSelector).length && !$(el).closest('button,[hidden],nav,.visually-hidden,h2,h3,[role="heading"]').length)
      .map((_,el)=>sectionText(el)).get().filter(s=>s && s!==label);
    if(label==='Skills' && skillNames.length)continue;
    if(label==='About' && !lines.length && section.length){
      const body=section.clone();body.find('h1,h2,h3,h4,[role="heading"],button,nav,aside,[hidden],.visually-hidden').remove();
      const description=sectionText(body);
      if(description && description.toLowerCase()!=='about')lines=[description];
    }
    const skillsAt=lines.indexOf('Top skills');
    if(label==='About' && skillsAt>=0){const [key,value]=linkedSectionValue('Top skills',lines.splice(skillsAt).slice(1),data.name);put(key,value,'html:About top skills');}
    const [key,value]=linkedSectionValue(label,lines,data.name,captured[0]===label);
    if(key)put(key,value,'html:profile '+label);
    else {
      const field={'Licenses & certifications':'certifications','Honors & awards':'honors'}[label]||label.toLowerCase();
      if(fields.includes(field) && lines.length)put(field,[{text:lines.join('\n')}],'html:profile '+label);
    }
  }
  let details={};
  try{details=JSON.parse($('#vault-linkedin-details').text())||{};}catch{/* The primary page remains valid. */}
  for(const key of ['experience','education','skills']){
    if(!Array.isArray(details[key]))continue;
    const entries=[...new Set(details[key].filter(v=>typeof v==='string' && !isMissingText(v)).map(v=>v.trim()))];
    if(!entries.length)continue;
    if(key==='skills')put(key,entries,'html:linked Skills page');
    else {
      // A detail page may render only part of its list. Retain entries from the main page.
      const combined=[...(data[key]||[])];
      for(const text of entries){
        const normalized=clean(text);
        const header=clean(text.split(/\r?\n/).filter(Boolean).slice(0,3).join(' '));
        // A company group can already contain this dated role and its description.
        const grouped=combined.some(item=>{
          const current=clean(item.text||'');
          return header.length>32 && /\b(?:19|20)\d{2}\b/.test(header) && current.includes(header) &&
            text.split(/\r?\n/).slice(3).filter(line=>line && !/^Skills:/i.test(line)).every(line=>current.includes(clean(line)));
        });
        if(grouped)continue;
        const index=combined.findIndex(item=>{
          const current=clean(item.text||item.title||'');
          return current===normalized || (Math.min(current.length,normalized.length)>32 && (current.includes(normalized)||normalized.includes(current)));
        });
        if(index<0)combined.push({text});
        else if(normalized.length>clean(combined[index].text||combined[index].title||'').length)combined[index]={text};
      }
      data[key]=combined;
      provenance[key]=[provenance[key],'html:linked '+key+' page'].filter(Boolean).join(' + ');
    }
  }
  const top=sectionText(intro.length?intro:$('.top-card-layout, .top-card').first());
  put('followers',top.match(/([\d,.]+\+?)\s+followers/i)?.[1],'html:top-card followers');
  put('connections',top.match(/([\d,.]+\+?)\s+connections/i)?.[1],'html:top-card connections');
  if(!data.name || !fields.some(f=>f!=='name' && f!=='profileImageUrl' && data[f]!==null))throw new Error('No recognizable LinkedIn profile details were found. Check that the profile name and details are visible in the paired browser.');
  const warnings=['Coverage reflects the sections available in this capture.'];
  if(main.find('[componentkey^="profileCards"]').filter((_,el)=>!clean($(el).text())).length)warnings.push('Some LinkedIn profile sections had empty placeholders at capture time.');
  let captureDiagnostics;
  try{
    const capture=JSON.parse($('#vault-linkedin-capture').text());
    const detailPages=Object.fromEntries(Object.entries(capture.detailPages||{}).filter(([field,status])=>['skills','education','experience'].includes(field) && ['loaded','partial','redirected','unavailable','timed_out'].includes(status)));
    captureDiagnostics={openTabRead:capture.openTabRead===true,retainedSections:(Array.isArray(capture.retainedSections)?capture.retainedSections:[]).filter(label=>linkedSectionLabels.includes(label)),detailPages};
  }catch{/* Earlier captures did not include diagnostics. */}
  return {platform:'linkedin',sourceUrl,extractedAt:new Date().toISOString(),status:'partial',data,provenance,missingFields:fields.filter(f=>data[f]===null),warnings,rawStructuredData,...(captureDiagnostics?{captureDiagnostics}:{})};
}
