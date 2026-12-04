import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractProfile} from '../platforms/linkedin.js';
import {supplementFromText} from '../platforms/visible-sections.js';
import {withSuggestionInputs} from '../platforms/linkedin-inputs.js';

const url='https://www.linkedin.com/in/example/';
const html='<title>Example Person | LinkedIn</title><main><div componentkey="profile.card.Topcard"><div><div><h2>Example Person</h2><a>Verify</a></div><p>Software Engineer</p><p>Example Co · University</p><div><p>City, Country</p><p>·</p><p><a href="/in/example/overlay/contact-info/">Contact info</a></p></div></div></div></main>';
test('all seven required profile fields are checked on both current and legacy snapshots',()=>{
  const data={name:'Example Person',headline:'Engineer',profileImageUrl:'https://media.licdn.com/portrait',about:'Builds tools.',skills:['SQL'],experience:[{text:'Engineer at Example'}],education:[{text:'Example University, BSc'}]};
  assert.equal(withSuggestionInputs({platform:'linkedin',data}).profileInputs.ready,true);
  for(const field of Object.keys(data)){
    const record=withSuggestionInputs({platform:'linkedin',data:{...data,[field]:null}});
    assert.deepEqual(record.profileInputs,{ready:false,missingFields:[field]});
  }
  assert.deepEqual(withSuggestionInputs(extractProfile(html,url)).profileInputs.missingFields,['profileImageUrl','about','skills','education','experience']);
});
test('About and Skills distinguish unloaded cards from usable suggestion input',()=>{
  const unloaded=html.replace('</main>','<div componentkey="profileCardsBelowActivityPart1"></div></main>');
  assert.deepEqual(withSuggestionInputs(extractProfile(unloaded,url)).suggestionInputs,{ready:false,missingFields:['about','skills']});
  const sections='<section><h2>About</h2><div>We build <b>accessible</b> websites.</div></section><section><h2>Skills</h2><ul><li><p>Accessibility</p><p>2 endorsements</p></li><li><b class="t-bold">SEO</b><span>Endorse</span></li></ul></section>';
  const captured=html.replace('</main>',sections+'</main>').replace('<main>','<script id="vault-linkedin-sections" type="application/json">{"Top skills":"Top skills\\nseo • Testing\\nShow all 12 skills"}</script><main>');
  const record=withSuggestionInputs(extractProfile(captured,url));
  assert.equal(record.data.about,'We build accessible websites.');
  assert.deepEqual(record.data.skills,['Accessibility','SEO','Testing']);
  assert.deepEqual(record.suggestionInputs,{ready:true,missingFields:[]});
  assert.deepEqual(withSuggestionInputs({platform:'linkedin',data:{about:'  ',skills:['N/A']}}).suggestionInputs.missingFields,['about','skills']);
});
test('LinkedIn component top card keeps headline, location and affiliations distinct',()=>{
  const {data}=extractProfile(html,url);
  assert.equal(data.headline,'Software Engineer');assert.equal(data.location,'City, Country');
  assert.deepEqual(data.affiliations,['Example Co','University']);assert.equal(data.education,null);
});
test('foreground page without a printed URL preserves paragraphs, posts and skills of the matching member',()=>{
  const page=['Example Person','Software Engineer','City, Country','About','First paragraph.','','Second paragraph.… more','Top skills','Testing • SQL','Featured','Post','A featured title','','Complete opening.','','Closing line.','20 reactions · 5 comments20 · 5 comments','Activity','View Example Person’s profile','Example Person','2h','A post.','','Second paragraph.','1','More profiles for you','About','Another member'].join('\n');
  const saved=supplementFromText(extractProfile(html,url),page);
  assert.equal(saved.data.about,'First paragraph.\n\nSecond paragraph.');
  assert.deepEqual(saved.data.skills,['Testing','SQL']);
  assert.deepEqual(saved.data.featured,[{type:'Post',title:'A featured title',description:'Complete opening.\n\nClosing line.'}]);
  assert.deepEqual(saved.data.activity,[{posted:'2h',text:'A post.\n\nSecond paragraph.'}]);
  assert.deepEqual(withSuggestionInputs(saved).ragInputs.missingFields,['education','experience']);
  for(const other of [page.replace('City, Country','Different city'),page+'\nwww.linkedin.com/in/different']){
    assert.throws(()=>supplementFromText(extractProfile(html,url),other),/matching LinkedIn/);
  }
});
test('LinkedIn retained sections from a scrolled card are parsed after the card disappears',()=>{
  const saved=html.replace('<main>','<script id="vault-linkedin-sections" type="application/json">'+JSON.stringify({About:'About\nBuilds websites.\nTop skills\nJavaScript • SQL',Services:'Services\nConsulting\nShow all',Education:'Education\nExample University\nBS Computer Science'})+'</script><main>');
  const {data}=extractProfile(saved,url);
  assert.equal(data.about,'Builds websites.');assert.deepEqual(data.skills,['JavaScript','SQL']);assert.deepEqual(data.services,['Consulting']);assert.match(data.education[0].text,/BS Computer Science/);
});
test('new LinkedIn entity cards and incomplete detail lists retain main-page experience',()=>{
  const main=html.replace('</main>','<section><h2>Experience</h2><div componentkey="entity-collection-item-current"><p>Current engineer</p><p>Example employer · 2025–Present</p></div></section><section><h2>Education</h2><div componentkey="entity-collection-item-school"><p>Example University</p><p>BSc · 2020–2024</p></div></section><section><h2>Skills</h2><div componentkey="entity-collection-item-skill"><p>SQL</p><p>2 endorsements</p></div></section></main>');
  const captured=main+'<script id="vault-linkedin-details" type="application/json">'+JSON.stringify({experience:['Earlier role\nOther employer','Intern\nFirst employer']})+'</script>';
  const record=extractProfile(captured,url);
  assert.deepEqual(record.data.skills,['SQL']);
  assert.match(record.data.education[0].text,/Example University.*BSc/);
  assert.equal(record.data.experience.length,3);
  assert.match(record.data.experience[0].text,/Current engineer/);
});
test('copied LinkedIn sections are tied to the same profile and stop before recommendations',()=>{
  const copied=['Example Person','About','Builds tools.','Top skills','TypeScript • SQL','Services','Consulting','Profile language','English','About','Another profile','www.linkedin.com/in/example'].join('\n');
  assert.throws(()=>supplementFromText(extractProfile(html,url),copied.replace('/in/example','/in/unrelated')),/matching LinkedIn/);
  const record=supplementFromText(extractProfile(html,url),copied);
  assert.equal(record.data.about,'Builds tools.');assert.deepEqual(record.data.services,['Consulting']);assert.deepEqual(record.data.skills,['TypeScript','SQL']);
  assert.equal(record.data.experience,null);assert.equal(record.provenance.about,'user-provided page text: About');
  const skills=supplementFromText(extractProfile(html,url),'Example Person\nSkills\nTesting\nwww.linkedin.com/in/example');
  assert.deepEqual(skills.data.skills,['Testing']);
});
