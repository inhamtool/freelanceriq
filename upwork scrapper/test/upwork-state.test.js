import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readUpworkState} from '../browser-extension/upwork-state.js';
import {extractProfile} from '../extractor.js';

const url='https://www.upwork.com/freelancers/~sample';
function payload() {
  const person={profile:{name:'Sample Person',description:'Builds tools.',title:'Developer',skills:[{prettyName:'Python'}]},
    profileUrl:url,stats:{hourlyRate:{amount:12.5,currencyCode:'USD'},totalHours:0,totalJobsWorked:0,totalEarnings:42,totalPortfolioItems:2},
    portfolios:[{title:'Project',description:'Complete project description',published:true,tags:[]},{title:'Draft',published:false}],
    education:[{school:'Sample University',degree:'BSc'}],employmentHistory:null};
  const root={path:'/freelancers/~sample',vuex:{profileViewer:{profile:person,options:{isHideEarnings:true},workHistory:{assignmentsCompleted:{totalItems:2,pageItems:[{contract:{title:'A contract'}}]}}}}};
  const table=[];
  function encode(value){const index=table.length;table.push(null);if(Array.isArray(value))table[index]=value.map(encode);
    else if(value!==null && typeof value==='object')table[index]=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,encode(v)]));
    else table[index]=value;return index;}
  table.push(null);table[0]=['ShallowReactive',encode(root)];return table;
}
test('indexed Nuxt profile resolves rates, explicit zeros, projects, jobs and visibility',()=>{
  const html='<script type="application/json" id="__NUXT_DATA__">'+JSON.stringify(payload())+'</script>';
  const record=extractProfile(html,url);
  assert.equal(record.data.hourlyRate,'$12.50/hr');assert.equal(record.data.totalHours,0);
  assert.equal(record.data.totalEarnings,null);assert.equal(record.data.employment,null);
  assert.deepEqual(record.data.education,[{school:'Sample University',degree:'BSc'}]);
  assert.equal(record.data.portfolio.length,1);assert.equal(record.data.portfolio[0].description,'Complete project description');
  assert.deepEqual(record.data.workHistory,[{title:'A contract',status:'completed'}]);
  assert.deepEqual(record.sectionCounts.assignmentsCompleted,{reported:2,loaded:1});
  assert.equal(record.rawStructuredData.length,0);assert.ok(record.warnings.some(w=>w.includes('1 of 2')));
});
test('only the requested profile is projected and an invalid reference never executes code',()=>{
  assert.equal(readUpworkState(payload(),url+'other'),null);
  assert.equal(readUpworkState([['Reactive',0]],url),null);
});
test('fields cannot leak from a reviewer, site navigation, or a neighboring section',()=>{
  const graph={'@graph':[{'@type':'Person',name:'Reviewer',jobTitle:'Wrong',description:'Wrong bio'},{'@type':'Person',url,name:'Owner',jobTitle:'Editor'}]};
  const html='<script type="application/ld+json">'+JSON.stringify(graph)+'</script><nav>Education Harvard Languages French</nav><main><h1>Owner</h1><h3>Education</h3><p>Example school</p><h3>Languages</h3><p>English</p></main>';
  const record=extractProfile(html,url);assert.equal(record.data.name,'Owner');assert.equal(record.data.overview,null);assert.equal(record.data.education,'Example school');assert.equal(record.data.languages,'English');assert.doesNotMatch(record.data.profileText,/Harvard/);
});
