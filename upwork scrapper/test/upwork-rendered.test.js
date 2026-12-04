import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractProfile} from '../extractor.js';

test('reads labeled sidebar totals while preserving zero hours',()=>{
 const {data}=extractProfile('<main class="profile-container"><h1>Example</h1><p data-test="title">Developer</p><aside><div><div class="stat-amount">$1K+</div><div>Total earnings</div></div><div><div class="stat-amount">0</div><div>Total hours</div></div></aside></main>','https://www.upwork.com/freelancers/~test');
 assert.equal(data.totalEarnings,'$1K+');assert.equal(data.totalHours,'0');assert.equal(data.totalJobs,null);
});

test('signed-in Upwork cards yield scoped profile fields without structured scripts',()=>{
  const html=`<main class="profile-container"><h1 data-test="identity-name">Test Person</h1>
    <section><h3 class="h4">Similar freelancer</h3><h3 class="nowrap">$99/hr</h3></section>
    <aside><div><div><h5>Languages</h5></div><ul><li><strong>English: </strong><span class="text-light">Fluent</span></li></ul></div>
    <div><div><h5>Education</h5></div><ul><li><strong>University</strong><div class="text-light">BS</div><div class="text-light-on-inverse">2020–2024</div></li></ul></div></aside>
    <section class="air3-card-section"><h3 class="h4">Developer</h3><h3 class="nowrap">$7.00/hr</h3>
    <div class="air3-line-clamp"><span class="text-body text-pre-line">Builds websites.</span><button>more</button></div></section>
    <div class="profile-outer-card"><h3>Employment history</h3><div class="air3-card-section"><h4>Developer</h4><div class="text-light-on-inverse">2024 – Present</div></div></div>
    <div class="profile-outer-card"><h3>Certifications</h3><div class="certificate-details-column"><h4>Analytics</h4><div class="text-base">Provider: Example</div><div class="text-base">Issued: January 2025</div></div></div></main>`;
  const {data}=extractProfile(html,'https://www.upwork.com/freelancers/~test');
  assert.equal(data.title,'Developer');assert.equal(data.overview,'Builds websites.');assert.equal(data.hourlyRate,'$7.00/hr');
  assert.deepEqual(data.languages,[{language:'English',proficiency:'Fluent'}]);assert.equal(data.education[0].dates,'2020–2024');
  assert.equal(data.employment[0].dates,'2024 – Present');assert.equal(data.certifications[0].provider,'Example');
  assert.equal(data.workHistory,null);assert.equal(data.totalEarnings,null);
});
