/**
 * Project only the requested freelancer's fields from Nuxt's indexed JSON table.
 * This function also runs in Chrome's isolated scripting world. Keep it self-contained.
 */
export function readUpworkState(table, sourceUrl) {
  if (table === null) {
    const script = document.querySelector('script#__NUXT_DATA__, script[data-nuxt-data]');
    if (!script) return null;
    try { table = JSON.parse(script.textContent); } catch { return null; }
  }
  if (!Array.isArray(table) || table.length > 200000) return null;

  // Edges in the table are indexes. A number at a resolved index is a scalar.
  function node(index) {
    for (let depth = 0; depth < 16; depth++) {
      if (!Number.isInteger(index) || index < 0 || index >= table.length) return undefined;
      const value = table[index];
      if (!Array.isArray(value) || !['Reactive','ShallowReactive','Ref','ShallowRef'].includes(value[0])) return value;
      index = value[1];
    }
  }
  const child = (object, key) => node(object?.[key]);
  const scalar = value => typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);
  const text = (o, key) => { const v = child(o,key); return typeof v === 'string' ? v.trim() : undefined; };
  const pick = (o, keys) => Object.fromEntries(keys.split(' ').map(k => [k,child(o,k)]).filter(([,v])=>scalar(v) && v!==''));
  const list = (refs, map) => Array.isArray(refs) ? refs.map(i=>map(node(i))).filter(v=>v != null && v!=='' && (typeof v!=='object'||Object.keys(v).length)) : undefined;
  const path = node(0);
  const store = child(path,'vuex');
  const viewer = child(store,'profileViewer');
  const item = child(viewer,'profile');
  const bio = child(item,'profile');
  if (!bio || child(store,'isPrivateProfile')===true) return null;
  const urls = [text(item,'profileUrl'),text(path,'path'),text(child(item,'talentVanityUrl'),'vanityUrl')].filter(Boolean);
  const slug = new URL(sourceUrl).pathname.replace(/\/$/,'');
  const matches = value => {
    try { const u=new URL(value,'https://www.upwork.com'); return ['www.upwork.com','upwork.com'].includes(u.hostname) && u.pathname.replace(/\/$/,'')===slug; } catch { return false; }
  };
  if (!urls.some(matches) && '/freelancers/'+text(child(item,'identity'),'ciphertext')!==slug) return null;
  const data = {}, provenance = {}, sectionCounts = {}, hiddenFields = [];
  function put(key,value,from) {
    if (value==null || value==='' || (typeof value==='object' && !Array.isArray(value) && !Object.keys(value).length)) return;
    data[key]=value;
    provenance[key]='nuxt:vuex.'+from;
  }
  const profile = 'profileViewer.profile.';
  for(const [key,field] of [['name','name'],['title','title'],['overview','description']]) put(key,text(bio,field),profile+'profile.'+field);
  const loc=child(bio,'location');
  put('location',[text(loc,'city'),text(loc,'country')].filter(Boolean).join(', '),profile+'profile.location');
  put('timeZone',text(loc,'countryTimezone'),profile+'profile.location.countryTimezone');
  const portrait=child(bio,'portrait');
  put('profileImageUrl',text(portrait,'portrait500')||text(portrait,'bigPortrait')||text(portrait,'portrait'),profile+'profile.portrait');
  put('skills',list(child(bio,'skills'),s=>text(s,'prettyName')||text(s,'name')),profile+'profile.skills');
  const stats=child(item,'stats');
  const rate=child(stats,'hourlyRate');
  const amount=child(rate,'amount'), currency=text(rate,'currencyCode');
  if(child(viewer,'isHideHourlyRate')===true) hiddenFields.push('hourlyRate');
  else if(Number.isFinite(amount) && currency) put('hourlyRate',(currency==='USD'?'$':currency+' ')+amount.toFixed(2)+'/hr',profile+'stats.hourlyRate');
  for(const [key,field] of [['totalJobs','totalJobsWorked'],['totalHours','totalHours'],['memberSince','memberSince']]) {
    const v=child(stats,field); if(scalar(v)) put(key,v,profile+'stats.'+field);
  }
  if(child(item,'hideEarnings')===true || child(child(viewer,'options'),'isHideEarnings')===true || child(bio,'exposeBillings')===false) hiddenFields.push('totalEarnings');
  else if(Number.isFinite(child(stats,'totalEarnings'))) put('totalEarnings',child(stats,'totalEarnings'),profile+'stats.totalEarnings');
  if(child(bio,'hideJss')===true) hiddenFields.push('jobSuccess');
  put('availability',text(child(child(item,'availability'),'capacity'),'name'),profile+'availability.capacity.name');

  const flat = keys => o => typeof o==='string'?o:pick(o,keys);
  const sections = {
    education:['education','school schoolName institution degree degreeName areaOfStudy fieldOfStudy fromYear toYear startDate endDate description'],
    employment:['employmentHistory','company companyName title position role startDate endDate fromDate toDate currentJob description city country'],
    certifications:['certificates','name title certificationName issuer organization dateEarned description'],
    languages:['languages','language name englishName proficiency level'],
    otherExperiences:['otherExperiences','subject title name description'],
    specializedProfiles:['specializedProfilesInfo','title name description uid'],
    categories:['jobCategoriesV2','groupName name'],
  };
  for(const [key,[field,keys]] of Object.entries(sections)){
    const refs=child(item,field);
    const entries=list(refs,flat(keys));
    if(entries && (!refs.length || entries.length)) put(key,entries,profile+field);
  }

  const projects=list(child(item,'portfolios'),o=>{
    if(child(o,'published')===false || child(o,'isPublic')===false || !text(o,'title'))return null;
    const p=pick(o,'title description role completionDate projectUrl videoUrl thumbnail projectGoal solution');
    p.skills=list(child(o,'tags'),t=>text(child(t,'ontologySkill'),'prefLabel')||text(t,'freeText'))||[];
    const media=list(child(o,'attachments'),flat('title type description link attachmentName'));
    if(media?.length)p.attachments=media;
    return p;
  });
  put('portfolio',projects,profile+'portfolios');
  const portfolioTotal=child(stats,'totalPortfolioItems');
  if(Number.isInteger(portfolioTotal)) sectionCounts.portfolio={reported:portfolioTotal,loaded:projects?.length||0};

  const contracts=[];
  let haveWork=false;
  const work=child(viewer,'workHistory');
  for(const [field,status] of [['assignmentsCompleted','completed'],['assignmentsInProgress','in progress']]){
    const page=child(work,field), total=child(page,'totalItems');
    const rows=list(child(page,'pageItems'),o=>{
      const contract=child(o,'contract');
      const entry={...pick(contract,'title startDate endDate totalHours'),...pick(o,'title jobTitle contractTitle startDate endDate totalHours feedbackDescription')};
      if(!entry.title)entry.title=text(child(o,'job'),'title')||entry.contractTitle||entry.jobTitle;
      return entry.title?{...entry,status}:null;
    });
    if(!rows || !Number.isInteger(total))continue;
    sectionCounts[field]={loaded:rows.length,reported:total};
    haveWork=true;contracts.push(...rows);
  }
  if(haveWork)put('workHistory',contracts,'profileViewer.workHistory');
  const uid=text(child(item,'identity'),'uid');
  for(const [key,section,field] of [['projectCatalog','popularProjects','products'],['consultations','consultations','projects']]){
    const module=child(store,section);
    if(!uid || text(module,'profileUid')!==uid)continue;
    const parent=key==='projectCatalog'?child(module,'popularProjects'):module;
    put(key,list(child(parent,field),o=>child(o,'showOnProfile')===true?pick(o,'name slug priceStart deliveryDays thumbnailUrl'):null),section+'.'+field);
  }
  return {sourceUrl,data,provenance,sectionCounts,hiddenFields};
}
