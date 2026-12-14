import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const require = createRequire(new URL('../../upwork scrapper/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const base = process.env.APP_URL || 'http://127.0.0.1:5173';
const output = new URL('../verification/architecture/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
try {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 1000 } });
  // No paid analysis calls; fixture auth keeps route checks independent of a user account.
  await context.route('**/api/v1/auth/me', route => route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const paidRequests = [];
  page.on('request', request => { if (/\/api\/analyze/.test(request.url())) paidRequests.push(request.url()); });
  await page.goto(base + '/architecture');
  await page.getByRole('heading', { name: /Inside the FreelancerIQ/ }).waitFor();
  const nodes = page.locator('.engine-lanes button, .engine-shared button');
  assert.equal(await nodes.count(), 26);
  for (let index = 0; index < await nodes.count(); index++) {
    const title = await nodes.nth(index).locator('strong').innerText();
    await nodes.nth(index).click();
    assert.equal(await page.locator('.engine-detail h3').innerText(), title);
    assert.equal(await page.locator('.engine-detail dt').count(), 9);
  }
  await page.getByRole('button', { name: 'Follow the complete journey' }).click();
  await page.getByRole('button', { name: 'Next stage', exact: true }).click();
  assert.equal(await page.locator('.engine-detail h3').innerText(), 'Capture the source');
  await page.getByRole('button', { name: 'Previous', exact: true }).click();
  assert.equal(await page.locator('.engine-detail h3').innerText(), 'Choose a platform');
  await page.getByLabel('Pipeline selector').getByRole('button', { name: 'Benchmark preparation' }).click();
  assert.equal(await page.locator('.engine-explorer aside button').count(), 8);
  await page.getByRole('button', { name: 'Planned: semantic chunks' }).click();
  await page.locator('.engine-section-buttons').getByRole('button', { name: /Portfolio/ }).click();
  assert.match(await page.locator('.engine-code-panel').innerText(), /Not created: missing evidence/);
  await page.locator('#retrieval').getByRole('button', { name: 'Upwork', exact: true }).click();
  await page.getByLabel('Example scenario').selectOption('unavailable');
  assert.match(await page.locator('.engine-example').innerText(), /capture-only review/);
  for (const input of await page.locator('.engine-context-inputs button').all()) await input.click();
  for (const step of await page.locator('.engine-lineage-nav button').all()) await step.click();
  assert.match(await page.locator('#lineage .engine-context-detail').innerText(), /not implemented/);
  await page.getByLabel('Inspect a failure boundary').selectOption('report');
  assert.match(await page.locator('#quality-gates').innerText(), /Refresh may lose results/);
  await page.locator('#glossary summary').filter({ hasText: 'Embedding' }).click();
  assert.equal(await page.locator('#glossary details[open]').count(), 1);
  // Validate the actual theme control and persistence, not just injected CSS.
  await page.getByRole('button', { name: 'Switch to dark mode' }).filter({ visible: true }).click();
  assert.equal(await page.evaluate(() => localStorage.getItem('theme')), 'dark');
  await page.reload();
  await page.locator('.engine-page').waitFor();
  assert.equal(await page.locator('html').getAttribute('class'), 'dark');
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => { localStorage.setItem('theme', theme); }, theme);
    await page.reload();
    await page.locator('.engine-page').waitFor();
    for (const width of [1440, 1280, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      const introWidth = await page.locator('.engine-benchmark-intro>div').evaluate(el => el.getBoundingClientRect().width);
      assert.ok(introWidth > 200, `Benchmark introduction too narrow at ${width}`);
      // Walk all sections to force layout of content-visibility sections.
      for (const section of await page.locator('.engine-section').all()) {
        await section.scrollIntoViewIfNeeded();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        assert.equal(overflow, false, `Horizontal overflow: ${theme} ${width}`);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: fileURLToPath(new URL(`${theme}-${width}.png`, output)), fullPage: true });
      if ([1440, 390, 320].includes(width)) {
        await page.screenshot({ path: fileURLToPath(new URL(`${theme}-${width}-hero.png`, output)) });
        await page.locator('#explorer').screenshot({ path: fileURLToPath(new URL(`${theme}-${width}-explorer.png`, output)) });
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  // Public routes and auth redirects; never submit forms or invoke analysis.
  for (const route of ['/', '/login', '/signup', '/about', '/upwork', '/guides/fiverr-account-setup', '/guides/linkedin-profile-setup']) {
    await page.goto(base + route);
    await page.locator('main h1').waitFor();
  }
  for (const route of ['/linkedin', '/fiverr', '/history', '/account', '/settings']) {
    await page.goto(base + route);
    await page.waitForURL('**/login');
  }
  await page.goto(base + '/');
  await page.getByRole('button', { name: 'How it works', exact: true }).filter({ visible: true }).click();
  await page.waitForURL('**/architecture');
  await page.goto(base + '/how-it-works');
  await page.waitForURL('**/architecture');
  // Keyboard reaches the page's controls with an explicit focus outline.
  await page.locator('.engine-hero .engine-primary').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.includes('View technical inventory')), true);
  assert.deepEqual(paidRequests, []);
  assert.deepEqual(errors, []);
  console.log('PASS: 26 nodes, journey navigation, pipeline filters, visualizers, lineage, failures, glossary, theme persistence, 12 viewport/theme combinations, public routes, auth redirects, keyboard focus, and no analysis calls.');
} finally { await browser.close(); }
