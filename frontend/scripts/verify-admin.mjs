// Read-only smoke test for the running local application and Control Center.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../upwork scrapper/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const dir = fileURLToPath(new URL('../verification/reviews/', import.meta.url));
const browser = await chromium.launch({channel: 'msedge', headless: true});

async function checkWidth(page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(extra <= 1, page.url() + ' overflow ' + extra + 'px at ' + page.viewportSize().width);
}
async function screenshot(page, name) {
  if (!process.env.REVIEW_SCREENSHOTS) return;
  await mkdir(dir, {recursive:true});
  await page.screenshot({path: dir + name + '-' + page.viewportSize().width + '.png', fullPage:true});
}
try {
  const errors = [];
  for (const width of [1366, 390, 320]) {
    const context = await browser.newContext({viewport:{width, height:960}, reducedMotion:'reduce'});
    context.on('weberror', event => errors.push(event.error().message));
    context.setDefaultTimeout(10000);
    const page = await context.newPage();
    const requests = [];
    page.on('request', req => requests.push(new URL(req.url()).pathname));
    await page.addInitScript(() => localStorage.setItem('theme','dark'));
    await page.goto('http://127.0.0.1:5173/upwork');
    await page.getByLabel('Profile or gig URL').fill('https://www.upwork.com/freelancers/~fixture');
    assert.equal(await page.getByText('Upwork example library').count(),0);
    await checkWidth(page);
    await screenshot(page,'analyzer-admin');
    const [admin] = await Promise.all([
      page.waitForEvent('popup'),
      page.getByRole('link',{name:'Admin',exact:true}).click(),
    ]);
    await admin.getByRole('heading',{name:'Upwork example library'}).waitFor();
    assert.equal(admin.url(),'http://127.0.0.1:5180/dashbord');
    await admin.getByRole('button',{name:'Refresh data'}).waitFor();
    const libraries = ['upwork','fiverr','linkedin'];
    const library = key => admin.locator('[data-platform="'+key+'"]');
    const selections = {};
    const counts = [];
    await checkWidth(admin);
    await screenshot(admin,'control-center');
    for (const key of libraries) {
      const card = library(key);
      const response = await context.request.get('http://127.0.0.1:5180/dashbord/api/'+key);
      assert.ok(response.ok(), key+' API failed');
      const totals = await response.json();
      assert.ok(totals.total > 0);
      for (const [field,value] of [['example',totals.total],['category',totals.category_count ?? totals.categories.length],['subskill',totals.subskill_count]]) {
        assert.equal(await card.locator('.'+field+'-count').textContent(),value.toLocaleString('en-US'));
      }
      const chart = card.locator('.example-chart');
      const more = card.locator('.library-more');
      if (totals.categories.length > 12) {
        await more.click();
        assert.equal(await chart.locator('button').count(),totals.categories.length);
        await more.click();
      }
      assert.equal(await chart.locator('button').count(),Math.min(12,totals.categories.length));
      const select = card.locator('select');
      assert.equal(await select.locator('option').count(),totals.categories.length+1);
      let count = 0;
      for (const group of totals.categories) {
        await select.selectOption(group.name);
        if (group.subskills.length > 12) await more.click();
        assert.equal(await chart.locator('summary').count(),group.subskills.length);
        assert.equal(group.count,group.subskills.reduce((sum,row)=>sum+row.count,0));
        count += group.count;
        await checkWidth(admin);
      }
      assert.equal(count,totals.total);
      counts.push(key+' '+count);
      await select.selectOption('');
      await chart.locator('button').first().click();
      const first = totals.categories[0];
      selections[key] = first.name;
      assert.equal(await select.inputValue(),first.name);
      await chart.locator('summary').first().click();
      assert.ok((await chart.locator('blockquote').first().innerText()).includes(first.subskills[0].example));
      await checkWidth(admin);
    }
    await screenshot(admin,'admin-subskills');
    const refresh = async () => {
      await admin.getByRole('button',{name:'Refresh data'}).click();
      await admin.getByRole('button',{name:'Refresh data'}).waitFor();
    };
    await refresh();
    for (const key of libraries) assert.equal(await library(key).locator('select').inputValue(),selections[key]);
    for (const view of ['datasets','users','health','activity','overview']) {
      await admin.locator('[data-view="'+view+'"]').click();
      await admin.locator('#'+view).waitFor();
      if (view==='users') await admin.getByText('Read-only totals from the app database').waitFor();
      await checkWidth(admin);
    }
    if (width===1366) {
      for (const key of libraries) {
        await admin.route('**/dashbord/api/'+key, route=>route.fulfill({status:503,json:{}}),{times:1});
        await refresh();
        assert.match(await library(key).locator('.library-status').innerText(),/temporarily unavailable/);
        for (const other of libraries.filter(k=>k!==key)) {
          assert.ok(await library(other).locator('select').isVisible());
        }
        await refresh();
        assert.equal(await library(key).locator('select').inputValue(),selections[key]);
        assert.ok(await library(key).locator('summary').first().isVisible());
      }
      for (const size of [360,381,420,768,959,960,1024]) {
        await page.setViewportSize({width:size,height:860});
        await checkWidth(page);
        assert.equal(await page.getByRole('link',{name:'Admin',exact:true}).count(),1);
      }
    }
    await admin.close();
    assert.equal(await page.getByLabel('Profile or gig URL').inputValue(),'https://www.upwork.com/freelancers/~fixture');
    assert.ok(!requests.includes('/api/upwork/dataset'));
    assert.deepEqual(errors,[]);
    console.log('PASS Admin navigation, '+counts.join(', ')+' at '+width+'px');
    await context.close();
  }
} finally {
  await browser.close();
}
