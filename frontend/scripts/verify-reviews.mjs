// Run after npm run build. All analyzer and auth responses are local fixtures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
const require = createRequire(new URL('../../upwork scrapper/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const root = fileURLToPath(new URL('../', import.meta.url));
const app = await preview({root, preview:{host:'127.0.0.1', port:0, open:false}});
const origin = 'http://127.0.0.1:' + app.httpServer.address().port;
const errors = [];
const profile = {
  platform:'upwork', capture_source:'recent', captured_at:'2026-12-14T07:00:00Z',
  full_name:'Example Developer', headline:'Python Developer | Inventory Apps and Reporting',
  summary:'I build inventory apps for small businesses. My projects include a stock reporting tool.\n\n'.repeat(20),
  skills:['Python','SQL','React','JavaScript','TypeScript','PostgreSQL'], total_jobs:0, hourly_rate:'$20/hr',
  raw_json:{data:{portfolio:[{title:'Stock reporting dashboard',description:'Inventory reporting in Python.'}], totalHours:0}},
};
const criteria = Object.fromEntries(['headline','overview','skills','work_history','portfolio'].map((key,i)=>
  [key,{weight:[20,25,20,20,15][i],score:[80,60,100,null,67][i],reason:['The headline includes Python.','Shorten the introduction.','The tags match the service.','No completed jobs reported.','Describe your role in the reporting project.'][i]}]));
const report = {mode:'local',score:76,score_coverage:80,criteria,benchmark_count:0, strengths:['Focus on Python.'], improvements:['Edit the opening.'],
  portfolio_review:[{title:'Stock reporting dashboard',skills:['Python'],tip:'Explain your role in delivery.'}],
  recommendations:[{rank:1,action:'Tighten the introduction',current:'Long opening',target:'One short paragraph',impact:'High',justification:'Lead with the inventory problem.'}],
  suggested_skills:[{name:'FastAPI', reason:'Used in the dashboard project.'}], rewrites:{headline:'Python Developer | Inventory Reports',overview:''}};
const requests = [];
const examples = [{main_skill:'Web Development',subskill:'Back-End Development',headline:'Python APIs for inventory tools',
  shared_skills:['Python'],opening:'I connect stock reports to ordering systems'}];
let browser;
try {
  browser = await chromium.launch({channel:'msedge',headless:true});
  for (const [width,theme] of [[1366,'light'],[360,'dark'],[320,'light']]) {
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    page.setDefaultTimeout(7000);
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(value=>{
      localStorage.setItem('theme',value);
      window.wakes = 0;
      addEventListener('profile-vault-poll',()=>window.wakes++);
    }, theme);
    await page.route('**/api/**', async route=>{
      const request=route.request();
      const path=new URL(request.url()).pathname;
      const body=request.postDataJSON() ?? {};
      requests.push({path,body});
      if(path==='/api/load-gig' && width===360 && !body.html){
        return route.fulfill({status:422,json:{error:'The gig page did not load.'}});
      }
      const payloads={
        '/api/v1/auth/me':{id:'fixture',full_name:'Example User',email:'test@example.invalid',role:'user'},
        '/api/load-upwork':{success:true,profile:body.refresh?{...profile,capture_source:'browser-extension'}:profile},
        '/api/analyze-upwork':body.local_only?report:{...report,mode:'ai',benchmark_count:3,synthetic_examples:examples,swot:{strengths:['Clear service.'],weaknesses:['Long copy.'],opportunities:['Add proof.'],threats:['Opening is hard to scan.']}},
        '/api/load-linkedin':{success:true,profile:{...profile,platform:'linkedin',capture_id:4,followers:3336,connections:500}},
        '/api/analyze-linkedin':{analysis:{mode:'local',score_breakdown:{headline:80},overall_score:null,score_coverage:25,criteria:{headline:criteria.headline}}},
        '/api/load-gig':{success:true,gig:{title:'Inventory report',capture_id:'gig-a',tags:['Python'],capture_source:body.html?'html-import':'browser'}},
        '/api/analyze':{type:'gig',analysis:{mode:'local',score:70,strengths:['Has a tag'],improvements:['Add detail']}},
      };
      if (!payloads[path]) errors.push(path);
      await route.fulfill({json:payloads[path]??{}});
    });
    const visit = async (path,url) => {
      await page.goto(origin+path);
      if (path === '/upwork') {
        const admin=page.getByRole('link',{name:'Admin',exact:true});
        await admin.waitFor();
        assert.equal(await admin.getAttribute('href'),'http://127.0.0.1:5180/dashbord');
        assert.equal(await admin.getAttribute('target'),'_blank');
        assert.equal(await page.getByText('Upwork example library').count(),0);
        await checkWidth();
      }
      await page.getByLabel('Profile or gig URL').fill(url);
      await page.locator('main button[type=submit]').click();
    };
    const checkWidth = async () => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Overflow at '+width);
    await visit('/upwork','https://www.upwork.com/freelancers/~fixture');
    await page.getByText(/Saved profile ·/).waitFor();
    assert.ok(await page.evaluate(()=>window.wakes>0));
    await page.getByText('Total jobs').waitFor();
    await page.getByText(/Portfolio \(1\)/).click();
    await page.getByText('Stock reporting dashboard').waitFor();
    await page.getByText('Refresh from source').click();
    await page.getByText(/Captured in your browser/).waitFor();
    assert.ok(requests.some(r=>r.path==='/api/load-upwork' && r.body.refresh===true));
    await page.getByRole('button',{name:'Local review'}).click();
    await page.getByText(/Local review based/).waitFor();
    await page.getByText('Tighten the introduction').waitFor();
    await page.getByText('Explain your role in delivery.').waitFor();
    assert.equal(await page.getByText('Related Writing Examples').count(),0);
    await checkWidth();
    await page.getByRole('button',{name:'Analyze & Suggest'}).click();
    await page.getByText(/Compared with 3 reference/).waitFor();
    await page.getByText('SWOT Matrix').waitFor();
    await page.getByText('Sample opening').click();
    await page.getByText(/I connect stock reports/).waitFor();
    assert.equal(await page.getByText('Upwork example library').count(),0);
    assert.equal(requests.some(r=>r.path==='/api/upwork/dataset'),false);
    await checkWidth();
    if (process.env.REVIEW_SCREENSHOTS) {
      await mkdir(root+'verification/reviews',{recursive:true});
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:root+'verification/reviews/upwork-'+width+'.png'});
      await page.getByText('Upwork Optimization Dashboard').evaluate(el=>el.closest('section').scrollIntoView());
      await page.screenshot({path:root+'verification/reviews/report-'+width+'.png'});
    }
    await visit('/linkedin','https://www.linkedin.com/in/fixture/');
    await page.getByText('Generate AI Optimization').click();
    await page.getByText(/This local review scores/).waitFor();
    assert.equal(requests.findLast(r=>r.path==='/api/analyze-linkedin').body.capture_id,4);
    await visit('/fiverr','https://www.fiverr.com/fixture/example');
    if(width===360){
      await page.getByLabel('Use a saved gig page').setInputFiles({name:'gig.html',mimeType:'text/html',buffer:Buffer.from('<html>Fixture</html>')});
      await page.getByText('Imported from your saved gig page').waitFor();
    }
    await page.getByText('Analyze & Suggest').click();
    await page.getByText('Local Gig Review').waitFor();
    assert.equal(requests.findLast(r=>r.path==='/api/analyze').body.capture_id,'gig-a');
    assert.deepEqual(errors,[]);
    console.log('PASS: review flows, '+width+'px '+theme);
    await page.close();
  }
} finally {
  await browser?.close();
  await app.close();
}
