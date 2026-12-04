import {isMissingText} from '../public/field-value.js';

// Apply to stored snapshots too, since the FYP can request records saved by earlier releases.
export function withSuggestionInputs(record) {
  if(record?.platform!=='linkedin')return record;
  const {about,skills}=record.data||{};
  const hasText=value=>typeof value==='string' && !isMissingText(value);
  const missingFields=[];
  if(!hasText(about))missingFields.push('about');
  if(!Array.isArray(skills) || !skills.some(hasText))missingFields.push('skills');
  const missingForRag=[...missingFields];
  for(const key of ['education','experience']){
    const entries=record.data?.[key];
    if(!Array.isArray(entries) || !entries.some(e=>hasText(e) || (e && typeof e==='object' && Object.values(e).some(hasText))))missingForRag.push(key);
  }
  const missingProfileFields=['name','headline','profileImageUrl'].filter(key=>!hasText(record.data?.[key]));
  missingProfileFields.push(...missingForRag);
  return {...record,suggestionInputs:{ready:!missingFields.length,missingFields},ragInputs:{ready:missingForRag.length===0,missingFields:missingForRag},profileInputs:{ready:missingProfileFields.length===0,missingFields:missingProfileFields}};
}
