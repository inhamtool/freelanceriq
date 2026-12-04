import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractProfile} from '../extractor.js';
import {openStore} from '../storage.js';
const url='https://www.upwork.com/freelancers/~fixture';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const names=['Example A.','مریم','Zoë D.','李明','O’Connor','A & B'];
const descriptions=['Builds software.','RAG & automation','<script>alert(1)</script>','🤖 AI tools','Quotes: "yes" and apostrophes: it’s'];
for(const [ni,name] of names.entries()) for(const [di,description] of descriptions.entries()) for(let layout=0;layout<4;layout++) {
  test(`round-trip variant name=${ni} overview=${di} layout=${layout}`,()=>{
    const person={'@type':'Person',name,jobTitle:'Developer',description};
    const html=layout===0?`<script type="application/ld+json">${JSON.stringify(person).replaceAll('<','\\u003c')}</script>`:
      layout===1?`<script type="application/ld+json">${JSON.stringify({'@graph':[{'@type':'Organization',name:'Not the freelancer'},person]}).replaceAll('<','\\u003c')}</script>`:
      layout===2?`<h1>${escape(name)}</h1><p data-test="profile-overview">${escape(description)}</p>`:
      `<div data-test="identity-name">${escape(name)}</div><div data-test="description">\n ${escape(description)} \n</div>`;
    const record=extractProfile(html,url);
    assert.equal(record.data.name,name); assert.equal(record.data.overview,description);
    assert.equal(record.data.totalEarnings,null); assert.ok(record.missingFields.includes('totalEarnings'));
    const store=openStore(':memory:'); try { const id=store.save(record,html); assert.deepEqual(store.get(id).data,record.data); } finally {store.close();}
  });
}
test('current profile markup captures location, rate, badges, portfolio and incomplete counts',()=>{
  const html='<h3 data-test="identity-name">Test Person</h3><div data-test="description">Builds tools</div><span data-test="location-city">Abbottabad</span><span data-test="location-country">Pakistan</span><div class="overview-card">$10.00/hr <div>Rate</div></div><span class="air3-badge-tagline">Rising Talent</span><h3>Portfolio (3)</h3><div class="portfolio-v2-shelf-thumbnail"><div class="mt-3x"><div class="no-underline">Project A</div></div><span class="skill-name air3-token">Project skill</span></div><span data-test="skill">Python</span>';
  const record=extractProfile(html,url);
  assert.equal(record.data.location,'Abbottabad, Pakistan'); assert.equal(record.data.hourlyRate,'$10.00/hr');
  assert.deepEqual(record.data.badges,['Rising Talent']); assert.deepEqual(record.data.skills,['Python']);
  assert.equal(record.data.portfolio[0].title,'Project A'); assert.ok(record.warnings.some(w=>w.includes('only 1')));
});
