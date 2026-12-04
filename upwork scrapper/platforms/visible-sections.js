// English section labels on the profile page. Unrelated dashboard and feed text is discarded.
const linkedLabels=['About','Top skills','Services','Featured','Activity','Experience','Education','Skills','Licenses & certifications','Projects','Publications','Honors & awards','Volunteering','Languages'];
const upworkLabels=['Languages','Education','Certifications','Employment history','Other experiences','Work history'];
const controls=/^(?:(?:show|see) all(?: \d+[+]?(?: skills)?)?(?: skills)?|(?:see |show )?more|less|… more|show details|self-reported|edit|add section)$/i;
const linkedProfileLink=/^(?:https:\/\/)?(?:www\.)?linkedin\.com\/in\/[\p{L}\p{N}_%-]+\/?(?:\?\S*)?$/iu;
function linesOf(text){
  return text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
}
function stripControl(line){return line.replace(/(?:…|\.\.\.)\s*(?:see )?more$/i,'').trim();}
function splitSections(lines,labels,stops){
  const sections=new Map();
  let current=null;
  for(const line of lines){
    if(stops.includes(line)){current=null;continue;}
    if(labels.includes(line)){
      current=sections.has(line)?null:[];
      if(current)sections.set(line,current);
    }else if(current && !controls.test(line))current.push(stripControl(line));
  }
  return sections;
}
function featuredItems(lines){
  const entries=[];let entry;
  for(const line of lines){
    if(/^(Post|Media|Link|Article|Document|Image|Newsletter)$/i.test(line)){
      entry={type:line,lines:[]};entries.push(entry);
    }else if(entry && (line || entry.lines.length) && !/^\d+ reactions?(?:\d+|\s*·\s*\d+ comments?.*)?$/i.test(line))entry.lines.push(line);
  }
  return entries.filter(e=>e.lines.length).map(e=>{const description=e.lines.slice(1).join('\n').trim();return {type:e.type,title:e.lines[0],...(description?{description}:{})};});
}
function authoredPosts(lines,name){
  const posts=[];let start=-1;
  for(let i=0;i<=lines.length;i++){
    if(i!==lines.length && !/^View .+[’']s profile\b/.test(lines[i]))continue;
    if(start>=0){
      const block=lines.slice(start+1,i);
      if(block.find(line=>line)!==name){start=i;continue;}
      const time=block.findIndex(s=>/^\d+\s*(?:m|h|d|w|mo|yr|y)(?:\s+•.*)?$/i.test(s));
      const end=block.findIndex((s,n)=>n>time && /^(?:View image|View video|View document|\d+ impressions|View analytics|\d+ reactions?|Show all)$/i.test(s));
      if(time>=0){
        const body=block.slice(time+1,end<0?block.length:end);
        while(body.length && (!body.at(-1) || /^(?:[\d,]+|[\d,]+ impressions|View analytics.*)$/i.test(body.at(-1))))body.pop();
        const text=body.join('\n').trim();
        if(text)posts.push({posted:block[time],text});
      }
    }
    start=i;
  }
  return posts;
}
export function linkedSectionValue(label,lines,name,preserveLines=false) {
  const formatted=lines.filter(s=>!controls.test(s)).map(stripControl);
  const content=formatted.filter(Boolean);
  if(label==='About')return ['about',preserveLines?formatted.join('\n').trim():content.join('\n\n')];
  if(label==='Skills'||label==='Top skills'){
    const names=content.flatMap(s=>s.split(/\s*[•·]\s*/)).map(s=>s.trim()).filter(s=>s && !/^(?:\d+[+]? endorsements?|endorsed by\b.*|endorse|skills|top skills)$/i.test(s));
    return ['skills',[...new Set(names)]];
  }
  if(label==='Services')return ['services',[...new Set(content.flatMap(s=>s.split(/\s+[•·]\s+/)))]];
  if(label==='Featured')return ['featured',featuredItems(preserveLines?formatted:content)];
  if(label==='Activity')return ['activity',authoredPosts(preserveLines?formatted:content,name)];
  const histories={'Experience':'experience','Education':'education','Licenses & certifications':'certifications','Projects':'projects','Publications':'publications','Honors & awards':'honors','Volunteering':'volunteering','Languages':'languages'};
  if(histories[label])return [histories[label],content.length?[{text:content.join('\n')}]:[]];
  return [];
}
export const linkedSectionLabels=linkedLabels;
function upworkSectionValue(label,lines){
  const cleaned=lines.filter(s=>!/^•?View certification link$/i.test(s));
  if(label==='Languages')return ['languages',cleaned.flatMap(s=>{const m=s.match(/^([^:]{1,45}):\s*(.+)$/);return m?[{language:m[1],proficiency:m[2]}]:[];})];
  if(label==='Education'){
    const rows=[];let group=[];
    for(const line of cleaned){group.push(line);if(/^\d{4}\s*[-–]\s*(?:\d{4}|present)$/i.test(line)){rows.push({school:group[0],degree:group.slice(1,-1).join(' '),dates:line});group=[];}}
    if(group.length)rows.push({school:group[0],degree:group.slice(1).join(' ')});
    return ['education',rows];
  }
  if(label==='Certifications'){
    const rows=[];let entry;
    for(const line of cleaned){
      const detail=line.match(/^(Provider|Issued):\s*(.+)$/i);
      if(detail && entry)entry[detail[1].toLowerCase()]=detail[2];
      else if(/^(?:pending verification|verified)$/i.test(line) && entry)entry.status=line;
      else if(!detail){entry={title:line};rows.push(entry);}
    }
    return ['certifications',rows];
  }
  if(label==='Employment history'){
    const rows=[];let row;
    for(let i=0;i<cleaned.length;i++){
      if(i+1<cleaned.length && /^(?:[a-z]+\s+)?\d{4}\s*[-–]\s*(?:present|(?:[a-z]+\s+)?\d{4})$/i.test(cleaned[i+1])){
        row={title:cleaned[i],dates:cleaned[++i],description:''};rows.push(row);
      }else if(row)row.description+=(row.description?'\n':'')+cleaned[i];
    }
    return ['employment',rows];
  }
  if(label==='Other experiences' && cleaned.length)return ['otherExperiences',[{title:cleaned[0],description:cleaned.slice(1).join('\n')}]];
  return [];
}
// A pasted page supplements a specific captured profile. Require identifying text from both sources.
export function supplementFromText(record,text){
  const lines=linesOf(text);
  const {name,title}=record.data;
  const linked=record.platform==='linkedin';
  const marker=lines.findIndex(line=>line===name);
  if(marker<0 || marker>80)throw Error('The copied page must include the saved profile name near the top.');
  if(linked){
    const profileLinks=lines.filter(s=>linkedProfileLink.test(s));
    const top=lines.slice(marker,marker+15);
    const sameHeader=record.data.headline && record.data.location && top.includes(record.data.headline) && top.includes(record.data.location);
    const urlMatches=profileLinks.some(s=>new URL(s.startsWith('https://')?s:'https://'+s).pathname.replace(/\/$/,'')===new URL(record.sourceUrl).pathname.replace(/\/$/,''));
    if(profileLinks.length?!urlMatches:!sameHeader)throw Error('Include the matching LinkedIn public profile URL or the exact name, headline and location from its header.');
  }else if(!title || !lines.slice(0,140).some(line=>line===title) || !lines.some(line=>line.includes(record.data.location||'\0'))){
    throw Error('The copied Upwork page must match the saved headline and location.');
  }
  const pageLines=linked?text.split(/\r?\n/).map(line=>line.trim()).filter(line=>!linkedProfileLink.test(line)):lines;
  const start=pageLines.indexOf(name);
  const end=pageLines.findIndex((line,i)=>i>start && (linked?['Profile language','Who your viewers also viewed','People you may know','More profiles for you','Explore Premium profiles','You might like'].includes(line):line==='Footer navigation'));
  const body=pageLines.slice(start,end<0?undefined:end);
  const stop=linked?['Suggested for you','Analytics','Recommendations','Interests','Resources']:['Verifications','Military veteran','Licenses','Linked accounts','Portfolio','Skills','Working style','Your project catalog'];
  const sections=splitSections(body,linked?linkedLabels:upworkLabels,stop);
  let changed=false;
  for(const [label,content] of sections){
    const [key,value]=linked?linkedSectionValue(label,content,name,true):upworkSectionValue(label,content);
    if(!key || !value?.length)continue;
    const existing=record.data[key];
    let result=value;
    if(typeof existing==='string'){
      const normalize=s=>s.replace(/\s+/g,' ').replace(/(?:…|\.\.\.)\s*(more)?$/i,'').trim();
      if(typeof value!=='string' || normalize(value).length<=normalize(existing).length || !normalize(value).startsWith(normalize(existing)))continue;
    }else if(Array.isArray(existing) && existing.length){
      const compact=s=>(s||'').replace(/\s+/g,'').toLowerCase();
      const identity=item=>key==='activity'?item.posted+' '+compact(item.text).slice(0,96):compact(typeof item==='string'?item:item.title||item.school||item.language||item.text);
      const byId=new Map(existing.map(item=>[identity(item),item]));
      let improved=false;
      for(const item of value){
        const id=identity(item), old=byId.get(id);
        if(!id)continue;
        if(!old){byId.set(id,item);improved=true;continue;}
        const prop=key==='activity'?'text':'description';
        if(typeof item[prop]!=='string')continue;
        const before=compact(old[prop]), after=compact(item[prop]);
        const restoredParagraphs=after===before && item[prop].split(/\n\s*\n/).length>(old[prop]||'').split(/\n\s*\n/).length;
        if((after.length>before.length && after.startsWith(before)) || restoredParagraphs){
          byId.set(id,{...old,[prop]:item[prop]});improved=true;
        }
      }
      if(!improved)continue;
      result=[...byId.values()];
    }
    record.data[key]=result;record.provenance[key]='user-provided page text: '+label+(existing?.length?' + '+record.provenance[key]:'');changed=true;
  }
  if(!changed)throw Error('No additional professional fields were found in this text for the selected profile.');
  record.missingFields=Object.keys(record.data).filter(k=>record.data[k]==null);
  return record;
}
