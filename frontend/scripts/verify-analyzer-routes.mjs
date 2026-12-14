import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../upwork scrapper/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/v1/auth/me', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'test-fixture', full_name: 'Route Test', email: 'fixture@example.invalid', role: 'user' }) }));
  for (const route of ['/linkedin', '/fiverr', '/upwork', '/history', '/account', '/settings']) {
    await page.goto(`http://127.0.0.1:5173${route}`);
    await page.locator('main h1').waitFor();
    assert.equal(new URL(page.url()).pathname, route);
    console.log(`PASS authenticated route shell: ${route}`);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
