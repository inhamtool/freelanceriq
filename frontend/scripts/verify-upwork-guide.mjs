// Build the frontend first. This exercises the public guide without an account or a running backend.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';

const require = createRequire(new URL('../../upwork scrapper/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const root = fileURLToPath(new URL('../', import.meta.url));
const app = await preview({ root, preview: { host: '127.0.0.1', port: 0, open: false } });
const origin = 'http://127.0.0.1:' + app.httpServer.address().port;
const guidePath = '/guides/upwork-profile-setup';
const guideLink = 'a[href="' + guidePath + '"]';
const errors = [];
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const [width, height, theme] of [[1366, 900, 'light'], [390, 844, 'dark'], [320, 568, 'light']]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(7000);
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(value => localStorage.setItem('theme', value), theme);
    await page.route('**/api/v1/auth/me', route => route.fulfill({ status: 401, json: {} }));
    const heading = page.getByRole('heading', { level: 1, name: 'How to Set Up Your Upwork Freelancer Profile' });
    const verifyGuide = async () => {
      await heading.waitFor();
      assert.equal(new URL(page.url()).pathname, guidePath);
      assert.equal(await page.evaluate(() => scrollY), 0);
      assert.equal(await page.locator('article section[id]').count(), 8);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    };
    await page.goto(origin);
    await page.locator('main ' + guideLink).click();
    await verifyGuide();
    if (process.env.REVIEW_SCREENSHOTS) {
      await mkdir(root + 'verification/reviews', { recursive: true });
      await page.screenshot({ path: root + 'verification/reviews/upwork-guide-' + width + '.png' });
    }
    if (width < 768) await page.getByRole('button', { name: /Contents \(8 sections\)/ }).click();
    await page.getByRole('link', { name: /Overview preview/ }).click();
    await page.waitForURL(origin + guidePath + '#overview');
    assert.equal(new URL(page.url()).hash, '#overview');
    const editor = page.getByLabel('Try your own overview');
    await page.getByRole('button', { name: 'Clear example' }).click();
    assert.equal(await editor.inputValue(), '');
    await editor.fill('a'.repeat(249) + '🚀x');
    await page.getByText('250 of 251 characters shown').waitFor();
    await page.getByText(/🚀…$/u).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const item = page.getByRole('checkbox').first();
    await item.click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('upwork_guide_checklist'))?.basics === true);
    await page.reload();
    await item.waitFor();
    assert.equal(await item.getAttribute('aria-checked'), 'true');
    assert.ok((await editor.inputValue()).startsWith('I build document search'));
    await page.getByRole('button', { name: 'Reset checklist' }).click();
    assert.equal(await item.getAttribute('aria-checked'), 'false');
    await page.getByRole('button', { name: 'What does Local review measure?' }).click();
    await page.getByText(/The score is an editing aid/).waitFor();
    await page.locator('article').getByRole('link', { name: 'Open Upwork Analyzer' }).click();
    await page.getByLabel('Profile or gig URL').waitFor();
    assert.equal(new URL(page.url()).pathname, '/upwork');
    assert.equal(await page.evaluate(() => scrollY), 0);
    await page.locator('main ' + guideLink).click();
    await verifyGuide();
    await page.goto(origin);
    await page.locator('footer ' + guideLink).click();
    await verifyGuide();
    await page.goto(origin);
    await page.getByRole('button', { name: width < 960 ? 'Open navigation menu' : 'Guides', exact: true }).click();
    await page.locator('header nav ' + guideLink).click();
    await verifyGuide();
    assert.deepEqual(errors, []);
    console.log('PASS Upwork guide, ' + width + 'px ' + theme);
    await page.close();
  }
} finally {
  await browser?.close();
  await app.close();
}
